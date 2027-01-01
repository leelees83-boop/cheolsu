// Firestore 저장소 (서비스 계정 → OAuth 토큰 캐시) — 기존 KV 인터페이스 호환 어댑터
// · 접수 건·설정·토큰·인덱스는 Firestore
// · 사진·레이트리밋 카운터는 그대로 Cloudflare KV (env.DB)
const SCOPE = "https://www.googleapis.com/auth/datastore";
const KEEP_SECONDS = 60 * 24 * 3600;

let cache = { token: "", exp: 0 };

function b64u(bytesOrStr) {
  const bytes = typeof bytesOrStr === "string" ? new TextEncoder().encode(bytesOrStr) : new Uint8Array(bytesOrStr);
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function accessToken(env) {
  const now = Math.floor(Date.now() / 1000);
  if (cache.token && cache.exp > now + 90) return cache.token;
  const sa = JSON.parse(env.FIREBASE_SA);
  const signing = b64u(JSON.stringify({ alg: "RS256", typ: "JWT", kid: sa.private_key_id })) + "." +
    b64u(JSON.stringify({
      iss: sa.client_email, scope: SCOPE, aud: sa.token_uri,
      iat: now, exp: now + 3600,
    }));
  const pem = sa.private_key.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(signing));
  const res = await fetch(sa.token_uri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: signing + "." + b64u(sig) }),
  });
  const j = await res.json();
  if (!j.access_token) throw new Error("firestore token 실패: " + JSON.stringify(j).slice(0, 200));
  cache = { token: j.access_token, exp: now + 3500 };
  return cache.token;
}

const base = (env) => `https://firestore.googleapis.com/v1/projects/${JSON.parse(env.FIREBASE_SA).project_id}/databases/(default)/documents`;

// ── 임의 문서 읽기 (config 등) — 서버(서비스 계정) 전용. 없으면 null, 실패면 throw.
// timeoutMs: Firestore 가 늦을 때 요청이 묶이지 않도록 기본 4초에서 끊는다(호출부는 캐시로 실패를 기억).
export async function fsGetDoc(env, path, timeoutMs = 4000) {
  const res = await fetch(`${base(env)}/${path}`, { headers: { Authorization: "Bearer " + (await accessToken(env)) }, signal: AbortSignal.timeout(timeoutMs) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("firestore get " + res.status);
  const j = await res.json();
  const out = {};
  for (const [k, f] of Object.entries(j.fields || {})) out[k] = dec(f);
  return out;
}

// ── 값 인코딩/디코딩 (REST JSON ↔ JS)
export function enc(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === "string") return { stringValue: v };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (v instanceof Uint8Array || v instanceof ArrayBuffer) return { bytesValue: b64u(v) };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(enc) } };
  const fields = {};
  for (const [k, x] of Object.entries(v)) fields[k] = enc(x);
  return { mapValue: { fields } };
}
function dec(f) {
  if (!f) return null;
  if ("nullValue" in f) return null;
  if ("stringValue" in f) return f.stringValue;
  if ("booleanValue" in f) return f.booleanValue;
  if ("integerValue" in f) return Number(f.integerValue);
  if ("doubleValue" in f) return Number(f.doubleValue);
  if ("timestampValue" in f) return f.timestampValue;
  if ("bytesValue" in f) {
    const bin = atob(f.bytesValue.replace(/-/g, "+").replace(/_/g, "/"));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  if ("arrayValue" in f) return (f.arrayValue.values || []).map(dec);
  if ("mapValue" in f) {
    const o = {};
    for (const [k, x] of Object.entries(f.mapValue.fields || {})) o[k] = dec(x);
    return o;
  }
  return null;
}

// ── 키 → 문서 경로 매핑
// case:{id} → cases/{id} · idx:cases → meta/case_index · cfg:* → settings/* · tok:{kind}:{token} → tokens/{token}
const docSafe = (s) => String(s).replace(/[^A-Za-z0-9_-]/g, "_");

function route(key) {
  if (key.startsWith("case:")) return { path: "cases/" + key.slice(5) };
  if (key === "idx:cases") return { path: "meta/case_index" };
  if (key.startsWith("stat:")) return { path: "stats/" + docSafe(key.slice(5)) };
  if (key.startsWith("cfg:")) return { path: "settings/" + key.slice(4) };
  if (key.startsWith("qseq:")) return { path: "settings/qseq_" + key.slice(5) };
  if (key.startsWith("tracker:")) return { path: "tracker/" + docSafe(key.slice(8)) };
  if (key.startsWith("rl:") || key.startsWith("rlp:")) {
    const i = key.indexOf(":");
    return { path: "ratelimit/" + docSafe(key.slice(0, i) + "_" + key.slice(i + 1)) };
  }
  if (key.startsWith("tok:")) {
    const rest = key.slice(4);
    const i = rest.indexOf(":");
    const kind = i >= 0 ? rest.slice(0, i) : "x";
    const token = i >= 0 ? rest.slice(i + 1) : rest;
    return { path: "tokens/" + token, kind };
  }
  return null; // KV로 넘김
}

// ── 통계 카운터 원자적 증가 (FieldTransform — 동시 요청에도 유실 없음, 문서가 없으면 만든다)
// docs: [{ path: "stats/2026-12-21", inc: { "value.pv": 1 }, set: { "value.startedAt": "2026-12-21" }? }]
export async function fsBump(env, docs) {
  const pid = JSON.parse(env.FIREBASE_SA).project_id;
  const pre = `projects/${pid}/databases/(default)/documents/`;
  const writes = [];
  for (const d of docs) {
    const transforms = Object.entries(d.inc || {})
      .map(([k, v]) => [k, Math.round(Number(v))])
      .filter(([, v]) => v !== 0 && !Number.isNaN(v))
      .map(([k, v]) => ({ fieldPath: k, increment: { integerValue: String(v) } }));
    const sets = Object.entries(d.set || {});
    if (sets.length) {
      const fields = {};
      const paths = [];
      for (const [k, v] of sets) {
        const parts = k.split(".");
        let node = fields;
        for (let i = 0; i < parts.length - 1; i++) {
          node[parts[i]] = node[parts[i]] || { mapValue: { fields: {} } };
          node = node[parts[i]].mapValue.fields;
        }
        node[parts[parts.length - 1]] = enc(v);
        paths.push(k);
      }
      writes.push({ update: { name: pre + d.path, fields }, updateMask: { fieldPaths: paths }, updateTransforms: transforms });
    } else if (transforms.length) {
      writes.push({ transform: { document: pre + d.path, fieldTransforms: transforms } });
    }
  }
  if (!writes.length) return;
  const res = await fetch(`${base(env)}:commit`, {
    method: "POST",
    headers: { Authorization: "Bearer " + (await accessToken(env)), "Content-Type": "application/json" },
    body: JSON.stringify({ writes }),
  });
  if (!res.ok) throw new Error("firestore commit " + res.status + " " + (await res.text()).slice(0, 150));
}

export function firestoreStore(env) {
  const docUrl = (path) => `${base(env)}/${path}`;
  const auth = async () => ({ Authorization: "Bearer " + (await accessToken(env)) });

  async function fsGet(key) {
    const r = route(key);
    if (!r) return env.DB ? env.DB.get(key) : null;
    const res = await fetch(docUrl(r.path), { headers: await auth() });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error("firestore get " + res.status);
    const j = await res.json();
    const val = dec(j.fields?.value);
    const exp = dec(j.fields?._exp);
    if (exp && Number(exp) * 1000 < Date.now()) return null;
    return val;
  }

  async function fsPut(key, value, opts = {}) {
    const r = route(key);
    if (!r) {
      if (!env.DB) throw new Error("KV 없음");
      return env.DB.put(key, value, opts);
    }
    const fields = { value: enc(value) };
    if (opts.expirationTtl) fields._exp = enc(Math.floor(Date.now() / 1000) + Number(opts.expirationTtl));
    if (r.kind) fields.kind = enc(r.kind);
    const res = await fetch(docUrl(r.path), {
      method: "PATCH",
      headers: { ...(await auth()), "Content-Type": "application/json" },
      body: JSON.stringify({ fields }),
    });
    if (!res.ok) throw new Error("firestore put " + res.status + " " + (await res.text()).slice(0, 150));
    return undefined;
  }

  return {
    async get(key, opts) {
      const r = route(key);
      if (r && opts && opts.type === "arrayBuffer") return null;
      return fsGet(key);
    },
    async put(key, value, opts) {
      return fsPut(key, typeof value === "string" || !(value instanceof ArrayBuffer || value instanceof Uint8Array) ? value : value, opts);
    },
    async delete(key) {
      const r = route(key);
      if (!r) return env.DB ? env.DB.delete(key) : undefined;
      const res = await fetch(docUrl(r.path), { method: "DELETE", headers: await auth() });
      if (!res.ok && res.status !== 404) throw new Error("firestore delete " + res.status);
    },
    async getWithMetadata(key, opts = {}) {
      const r = route(key);
      if (!r) return env.DB ? env.DB.getWithMetadata(key, opts) : { value: null, metadata: null };
      const v = await fsGet(key);
      return { value: v, metadata: null };
    },
    async list({ prefix = "" } = {}) {
      return { keys: [], list_complete: true, cursor: null };
    },
    // 바이너리(사진)는 KV 유지
    _kv: env.DB,
  };
}
