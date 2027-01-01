// Cloudflare KV 한 곳(DB)에 접수 건·사진·링크 토큰을 모두 저장한다.
const KEEP_SECONDS = 60 * 24 * 3600; // 60일 뒤 자동 삭제

export const newToken = () => crypto.randomUUID().replace(/-/g, "");

export function newCaseId(now = new Date()) {
  const kst = new Date(now.getTime() + 9 * 3600 * 1000);
  const md = kst.toISOString().slice(5, 10).replace("-", "");
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `C${md}-${rand}`;
}

// 견적서 번호: Q-YYYYMMDD-0001 (한국 날짜 기준 하루 단위 일련번호)
export async function newQuoteNo(db) {
  const day = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10).replace(/-/g, "");
  const key = `qseq:${day}`;
  for (let i = 0; i < 5; i++) {
    const n = Number((await db.get(key)) || 0) + 1;
    await db.put(key, String(n));
    if (Number((await db.get(key)) || 0) === n) return `Q-${day}-${String(n).padStart(4, "0")}`;
  }
  return `Q-${day}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
}

export async function getCase(db, id) {
  const v = await db.get(`case:${id}`);
  return v ? JSON.parse(v) : null;
}

export async function putCase(db, c) {
  c.updatedAt = new Date().toISOString();
  await db.put(`case:${c.id}`, JSON.stringify(c), { expirationTtl: KEEP_SECONDS });
}

export async function addToIndex(db, id) {
  const list = JSON.parse((await db.get("idx:cases")) || "[]");
  list.unshift(id);
  await db.put("idx:cases", JSON.stringify(list.slice(0, 500)));
}

export async function listCases(db) {
  const ids = JSON.parse((await db.get("idx:cases")) || "[]");
  const out = [];
  for (const id of ids) {
    const c = await getCase(db, id);
    if (c) out.push({ id: c.id, createdAt: c.createdAt, status: c.status, suspect: !!c.suspect, meta: c.meta, total: c.final?.total || c.draft?.total || null,
      reviews: c.reviews.length, answered: c.reviews.filter((r) => r.respondedAt).length });
  }
  return out;
}

export const putPhoto = (db, id, n, buf, type) =>
  db.put(`photo:${id}:${n}`, buf, { expirationTtl: KEEP_SECONDS, metadata: { type } });

export async function getPhoto(db, id, n) {
  const r = await db.getWithMetadata(`photo:${id}:${n}`, { type: "arrayBuffer" });
  return r.value ? { buf: r.value, type: r.metadata?.type || "image/jpeg" } : null;
}

export const putToken = (db, kind, token, data) =>
  db.put(`tok:${kind}:${token}`, JSON.stringify(data), { expirationTtl: KEEP_SECONDS });

export async function getToken(db, kind, token) {
  if (!/^[a-f0-9]{32}$/.test(token || "")) return null;
  const v = await db.get(`tok:${kind}:${token}`);
  return v ? JSON.parse(v) : null;
}
