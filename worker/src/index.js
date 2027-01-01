// 철수 바로 정리 · 판정서 서버 (Cloudflare Worker)
// 흐름: 고객 접수 → AI 초안 → 사장님 검토 → 업체 확인 → 확정 → 고객에게 판정서 링크 발송
//
// 설정: ANTHROPIC_API_KEY, ADMIN_TOKEN (secret) · ALLOWED_ORIGINS, PHONE (vars) · DB (KV 바인딩)
import { computeEstimate, summarize, marketCheck, setUpperCut, calibrateArea } from "./calc.js";
import { costCalc } from "./cost.js";
import { LABOR, WASTE } from "./refdata.js";
import { RATES, RULES } from "./rates.js";
import { assessPhotos } from "./ai.js";
import { buildQuote } from "./quote.js";
import { businessFor, QUOTE_TERMS, CONTRACTOR_TERMS } from "./biz.js";
import * as S from "./store.js";
import { firestoreStore, fsBump } from "./fstore.js";
import { adminPage } from "./pages/admin.js";
import { trackerPage } from "./pages/tracker.js";
import { testPage } from "./pages/test.js";
import { calcPage } from "./pages/calc.js";
import { interiorPage } from "./pages/interior.js";
import { interiorQuote } from "./interior.js";
import { quickQuote } from "./quick.js";
import { simulate, batchSample } from "./sim.js";
import { loadConfig } from "./config.js";
import { contractorPage } from "./pages/contractor.js";
import { reportPage } from "./pages/report.js";
import { quotePage } from "./pages/quote.js";
import { LANDING_HTML, LANDING_PRIVACY, LANDING_TERMS, LANDING_CSS, LANDING_POLISH_TYPO, LANDING_POLISH_DETAIL, LANDING_POLISH_HERO, LANDING_JS, LANDING_PAGES } from "./landing/site.js";

const MAX_PHOTOS = 12;
const MAX_BYTES = 5 * 1024 * 1024;
const DAILY_LIMIT = 5;          // 같은 IP 하루 상한
const DEFAULT_DAILY_LIMIT = 14;  // 전체 하루 상한 기본값 (관리자 막대로 바꿈)

// 판정서 상한 절삭률 (%) — 관리자 화면 사이드 조절에서 바꾸면 KV에 저장된다
const UPPER_CUT_KEY = "cfg:upperCut";
async function applyUpperCut(db) {
  const raw = await db.get(UPPER_CUT_KEY);
  return setUpperCut(raw === null || raw === undefined || raw === "" ? RULES.totalCut : Number(raw));
}

// 관리자 화면은 검색·추측이 안 되는 비공개 주소로만 연다 (구 주소 /admin 은 404)
import { CSH_JS } from "./landing/csh.js";
import { injectStats } from "./landing/stats.js";

// 관리자 주소는 코드에 적지 않고 Cloudflare 시크릿 ADMIN_PATH 에서만 읽는다.
// 값이 없거나 형식이 틀리면 관리자 화면은 열리지 않는다 (옛 주소로 돌아가지 않음).
// 형식: 영문·숫자·-·_ 12~64자 (앞의 / 는 있어도 없어도 됨)
const ADMIN_RESERVED = /^(api|c|r|q|img|estimate|interior|admin|login|index|csh|assess|style|privacy|terms|cost|info)(\b|[-_.]|$)/i;
function adminPath(env) {
  const v = String((env && env.ADMIN_PATH) || "").trim().replace(/^\/+/, "").replace(/\/+$/, "");
  if (!/^[A-Za-z0-9_-]{12,64}$/.test(v) || ADMIN_RESERVED.test(v)) return "";
  return "/" + v;
}
// 누구나 기억하기 쉬운 고정 관리자 입구. 화면(HTML)만 열리고, 자료는 전부
// 구글 로그인(ADMIN_EMAILS 허용 계정) 뒤 받는 토큰이 있어야 /api/admin/* 에서 내려온다.
const LOGIN_PATH = "/login";
// 관리자 화면 HTML에만 주소를 넣어 공통 메뉴(csh.js)가 관리자 메뉴를 그리게 한다.
const adminHtml = (body, base) =>
  html(typeof body === "string" ? body.replace("</body>", "<script>window.__CSH_ADMIN=" + JSON.stringify(base) + ";</script></body>") : body);

// ── 익명 방문 통계 — stats/{YYYY-MM-DD}(KST 하루) · stats/total(누적). IP·UA·쿠키·개인정보 저장 없음
const STAT_PAGES = ["home", "estimate", "interior", "cost", "info", "legal"];
const BOT_UA = /bot|crawl|spider|slurp|bingpreview|applebot|facebookexternalhit|kakaotalk|daum|yeti|headless|phantomjs|python|curl|wget|node-fetch|go-http|java\/|okhttp|httpclient/i;
const kstDay = (ms = Date.now()) => new Date(ms + 9 * 3600 * 1000).toISOString().slice(0, 10);
const statNum = (v) => Math.max(0, Math.round(Number(v) || 0));
// 같은 워커 인스턴스 메모리에서만 쓰는 초단위 폭주 방지 (어디에도 저장하지 않음)
const statHits = new Map();
function statFlood(ip) {
  const now = Date.now();
  const h = statHits.get(ip) || { t: now, n: 0 };
  if (now - h.t > 10000) { h.t = now; h.n = 0; }
  h.n++;
  if (statHits.size > 2000) statHits.clear();
  statHits.set(ip, h);
  return h.n > 40;
}
// Firestore 어댑터는 객체, KV 는 JSON 문자열을 돌려준다
async function statRead(db, key) {
  const v = await db.get(key);
  if (!v) return null;
  if (typeof v === "string") { try { return JSON.parse(v); } catch (e) { return null; } }
  return typeof v === "object" ? v : null;
}
async function statBump(env, d, page, uv) {
  const inc = { "value.pv": 1, ["value.pages." + page]: 1 };
  if (uv) inc["value.uv"] = 1;
  if (env.FIREBASE_SA) {
    const total = await statRead(env.DB, "stat:total");
    await fsBump(env, [
      { path: "stats/" + d, inc },
      { path: "stats/total", inc, set: total && total.startedAt ? null : { "value.startedAt": d } },
    ]);
    return;
  }
  // KV 폴백: 읽고 고쳐 쓰기
  for (const [key, extra] of [["stat:" + d, null], ["stat:total", "startedAt"]]) {
    const cur = (await statRead(env.DB, key)) || {};
    const pg = { ...(cur.pages || {}) };
    pg[page] = statNum(pg[page]) + 1;
    const nxt = { ...cur, pv: statNum(cur.pv) + 1, uv: statNum(cur.uv) + (uv ? 1 : 0), pages: pg };
    if (extra === "startedAt" && !nxt.startedAt) nxt.startedAt = d;
    await env.DB.put(key, JSON.stringify(nxt));
  }
}
async function statPost(req, env) {
  const origin = req.headers.get("Origin") || "";
  const { ok, headers: h } = cors(origin, env);
  if (origin && !ok) return json({ error: "origin_not_allowed" }, 403, h);
  const ua = req.headers.get("User-Agent") || "";
  if (!ua || BOT_UA.test(ua)) return json({ ok: false, skipped: "bot" }, 200, { ...h, "Cache-Control": "no-store" });
  const ref = req.headers.get("Referer") || "";
  const adm = adminPath(env);
  let refPath = ""; try { refPath = new URL(ref).pathname; } catch (e) {}
  if ((adm && ref.indexOf(adm) >= 0) || refPath === LOGIN_PATH || refPath.indexOf(LOGIN_PATH + "/") === 0 || ref.indexOf("noTrack=1") >= 0) return json({ ok: false, skipped: "noTrack" }, 200, { ...h, "Cache-Control": "no-store" });
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return json({ error: "bad_body" }, 400, h);
  const page = String(b.page || "").toLowerCase();
  if (!STAT_PAGES.includes(page)) return json({ error: "page" }, 400, h);
  const uv = b.uv === true || b.uv === 1 || b.uv === "true";
  if (statFlood(req.headers.get("CF-Connecting-IP") || "-")) return json({ ok: false, skipped: "flood" }, 200, { ...h, "Cache-Control": "no-store" });
  await statBump(env, kstDay(), page, uv);
  return json({ ok: true }, 200, { ...h, "Cache-Control": "no-store" });
}
async function statGet(req, env) {
  const db = env.DB;
  const today = kstDay();
  const dayKeys = [];
  for (let i = 13; i >= 0; i--) dayKeys.push(kstDay(Date.now() - i * 86400000));
  const [totalRaw, casesRaw, ...dayRaw] = await Promise.all([
    statRead(db, "stat:total"),
    db.get("idx:cases").catch(() => null),
    ...dayKeys.map((k) => statRead(db, "stat:" + k).catch(() => null)),
  ]);
  let cases = 0;
  try { const a = typeof casesRaw === "string" ? JSON.parse(casesRaw) : casesRaw; cases = Array.isArray(a) ? a.length : 0; } catch (e) {}
  const days = dayKeys.map((d, i) => { const v = dayRaw[i] || {}; return { d, pv: statNum(v.pv), uv: statNum(v.uv) }; });
  const pages = {};
  for (const k of STAT_PAGES) pages[k] = statNum(totalRaw?.pages?.[k]);
  const t = days[days.length - 1];
  const headers = { "Cache-Control": "public, max-age=30", "Access-Control-Allow-Origin": "*" };
  if (req.method === "HEAD") return new Response(null, { headers });
  return json({
    today: { d: today, pv: t.pv, uv: t.uv },
    total: { pv: statNum(totalRaw?.pv), uv: statNum(totalRaw?.uv) },
    days, pages, cases,
    startedAt: (totalRaw && typeof totalRaw.startedAt === "string" && totalRaw.startedAt) || today,
  }, 200, headers);
}

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { ...headers, "Content-Type": "application/json; charset=utf-8" } });
const navify = (b) => (typeof b === "string" && b.indexOf("</body>") > 0 && b.indexOf("/csh.js") < 0 ? b.replace("</body>", "<script src=\"/csh.js\" defer></script></body>") : b);
const html = (body) =>
  new Response(navify(body), { headers: { "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex", "Referrer-Policy": "strict-origin-when-cross-origin", "Cache-Control": "no-store" } });

function cors(origin, env) {
  const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const ok = allowed.length === 0 || allowed.includes(origin);
  return { ok, headers: { "Access-Control-Allow-Origin": ok ? origin || "*" : "null", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", Vary: "Origin" } };
}

// 구글 로그인 확인 — 허용된 구글 계정만 관리자 토큰을 받는다.
async function googleLogin(req, env) {
  const b = await req.json().catch(() => ({}));
  const cred = String(b.credential || "");
  if (!cred) return json({ error: "no_credential" }, 400);
  const r = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(cred));
  if (!r.ok) return json({ error: "invalid_token" }, 401);
  const t = await r.json().catch(() => ({}));
  const email = String(t.email || "").toLowerCase();
  const audOk = String(t.aud || "") === String(env.GOOGLE_CLIENT_ID || "");
  const verified = t.email_verified === true || t.email_verified === "true";
  const allow = (env.ADMIN_EMAILS || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (!audOk || !verified) return json({ error: "invalid_token" }, 401);
  if (!allow.includes(email)) return json({ error: "not_allowed", email }, 403);
  return json({ ok: true, email, token: env.ADMIN_TOKEN || "" });
}

function isAdmin(req, env) {
  const got = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
  const want = env.ADMIN_TOKEN || "";
  if (!want || got.length !== want.length) return false;
  let d = 0;
  for (let i = 0; i < want.length; i++) d |= got.charCodeAt(i) ^ want.charCodeAt(i);
  return d === 0;
}

const cleanItems = (items) =>
  (Array.isArray(items) ? items : []).slice(0, 30).map((i) => ({
    code: String(i.code || "custom").slice(0, 40),
    name: String(i.name || RATES[i.code]?.name || "기타").slice(0, 60),
    low: Math.max(0, Math.round(Number(i.low) || 0)),
    high: Math.max(0, Math.round(Number(i.high) || 0)),
    evidence: String(i.evidence || "").slice(0, 200),
    grade: ["S", "A", "B", "C", "D", "E"].includes(i.grade) ? i.grade : (RATES[i.code]?.grade || "C"),
  })).map((i) => (i.high < i.low ? { ...i, high: i.low } : i));

async function runDraft(env, c) {
  const photos = [];
  for (let n = 0; n < c.photoCount; n++) { const p = await S.getPhoto(env.DB, c.id, n); if (p) photos.push(p); }
  try {
    const a = photos.length < RULES.minViews
      ? { photo_check: { usable_count: photos.length, missing_views: [] } }
      : await assessPhotos(env, photos, c.meta);
    c.ai = a;
    await applyUpperCut(env.DB);
    c.draft = computeEstimate(a, c.meta);
    c.items = c.draft.items.map(({ code, name, low, high, evidence, grade }) => ({ code, name, low, high, evidence, grade }));
    c.aiError = null;
  } catch (e) {
    c.aiError = String(e.message || e);
  }
  if (c.status === "접수") c.status = "초안";
}

// 견적서 발급: 고객용(q) 토큰과 번호, 업체 확인 링크마다 업체용 번호를 붙인다(이미 있으면 그대로).
async function ensureQuotes(db, c) {
  if (!c.quote || !c.quote.token) {
    const token = c.quote?.token || S.newToken();
    c.quote = { no: c.quote?.no || (await S.newQuoteNo(db)), token, at: c.quote?.at || new Date().toISOString() };
    await S.putToken(db, "q", token, { caseId: c.id });
  }
  for (const r of c.reviews) if (!r.quoteNo) r.quoteNo = await S.newQuoteNo(db);
  return c.quote;
}

// 고객 접수
async function submit(req, env) {
  const origin = req.headers.get("Origin") || "";
  const { ok, headers: h } = cors(origin, env);
  if (!ok) return json({ error: "origin_not_allowed" }, 403, h);

  const ip = req.headers.get("CF-Connecting-IP") || "unknown";
  const today = new Date().toISOString().slice(0, 10);
  const rlKey = `rl:${ip}:${today}`;
  const n = Number((await env.DB.get(rlKey)) || 0);

  const form = await req.formData();
  const area = Number(form.get("area"));
  const businessType = String(form.get("businessType") || "").slice(0, 20);
  const phone = String(form.get("phone") || "").replace(/[^0-9]/g, "");
  const name = String(form.get("name") || "").slice(0, 20);
  const tenantPhone = String(form.get("tenantPhone") || "").replace(/[^0-9]/g, "").slice(0, 11);
  const consent = form.get("consent") === "yes";
  const pick = (v, list, d) => (list.includes(String(v)) ? String(v) : d);
  const floor = pick(form.get("floor"), ["1층", "2층 이상", "지하"], "1층");
  const elevator = pick(form.get("elevator"), ["있음", "없음"], "없음");
  const scope = pick(form.get("scope"), ["철거", "원상복구"], "철거");
  // 유입 경로 추적 코드 (중개사·세무사 배포 링크의 ?ref= 값). 영문·숫자·하이픈·밑줄 20자까지만
  const ref = String(form.get("ref") || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 20);
  const photos = form.getAll("photos").filter((f) => typeof f === "object" && f.size > 0);

  if (!consent) return json({ error: "consent", message: "개인정보 수집·이용에 동의해 주세요." }, 400, h);
  if (!/^01[016789][0-9]{7,8}$/.test(phone)) return json({ error: "phone", message: "휴대폰 번호를 확인해 주세요." }, 400, h);
  if (!(area >= RULES.minArea && area <= RULES.maxArea)) return json({ error: "area", message: "평수를 3~200 사이로 입력해 주세요." }, 400, h);
  if (photos.length < 1) return json({ error: "photos", message: "사진을 올려 주세요." }, 400, h);
  if (photos.length > MAX_PHOTOS) return json({ error: "too_many", message: `사진은 ${MAX_PHOTOS}장까지 올릴 수 있습니다.` }, 400, h);
  for (const p of photos) {
    if (p.size > MAX_BYTES) return json({ error: "too_large", message: "사진 한 장이 5MB를 넘습니다." }, 400, h);
    if (!/^image\/(jpeg|png|webp)$/.test(p.type)) return json({ error: "bad_type", message: "JPG·PNG·WEBP 사진만 받습니다." }, 400, h);
  }
  await env.DB.put(rlKey, String(n + 1), { expirationTtl: 90000 });
  const phoneKey = `rlp:${phone}:${today}`;
  const phoneCount = Number((await env.DB.get(phoneKey)) || 0);
  await env.DB.put(phoneKey, String(phoneCount + 1), { expirationTtl: 90000 });
  const gKey = `rl:all:${today}`;
  const gCount = Number((await env.DB.get(gKey)) || 0);
  await env.DB.put(gKey, String(gCount + 1), { expirationTtl: 90000 });
  const limit = Math.max(0, Math.min(50, Number((await env.DB.get("cfg:dailyLimit")) ?? DEFAULT_DAILY_LIMIT)));
  // 전체 하루 상한이나 IP 상한을 넘거나, 같은 번호로 하루에 두 번 올라오거나, 함정 칸을 채우면 의심 고객 — 접수는 하되 AI 초안은 돌리지 않는다
  const honeypot = String(form.get("website") || "").trim();
  const suspect = honeypot.length > 0 || gCount >= limit || n >= DAILY_LIMIT || phoneCount >= 1;

  const c = {
    id: S.newCaseId(), createdAt: new Date().toISOString(), status: "접수", suspect,
    customer: { name, phone }, meta: { area, businessType, floor, elevator, scope, tenantPhone, ref },
    photoCount: photos.length, ai: null, draft: null, aiError: null, items: [],
    reviews: [], final: null, customerToken: null, sentAt: null, adminNote: "", costing: null, settlement: null,
  };
  for (let i = 0; i < photos.length; i++) await S.putPhoto(env.DB, c.id, i, await photos[i].arrayBuffer(), photos[i].type);
  if (!suspect) await runDraft(env, c);
  await S.putCase(env.DB, c);
  await S.addToIndex(env.DB, c.id);
  return json({ ok: true, id: c.id }, 200, h);
}

// 관리자 API
async function admin(req, env, path) {
  if (!isAdmin(req, env)) return json({ error: "unauthorized" }, 401);
  const db = env.DB;
  if (path === "/api/admin/cases" && req.method === "GET") return json(await S.listCases(db));
  if (path === "/api/admin/settings") {
    if (req.method === "POST") {
      const b = await req.json().catch(() => ({}));
      if (b.upperCut !== undefined) {
        const cut = Math.max(0, Math.min(80, Math.round(Number(b.upperCut) || 0)));
        await db.put(UPPER_CUT_KEY, String(cut));
        await applyUpperCut(db);
        return json({ upperCut: cut });
      }
      const v = Math.max(0, Math.min(50, Math.round(Number(b.dailyLimit) || 0)));
      await db.put("cfg:dailyLimit", String(v));
      return json({ dailyLimit: v });
    }
    const limit = Math.max(0, Math.min(50, Number((await db.get("cfg:dailyLimit")) ?? DEFAULT_DAILY_LIMIT)));
    const today = new Date().toISOString().slice(0, 10);
    const cutPct = Math.round((await applyUpperCut(db)) * 100);
    return json({ dailyLimit: limit, todayCount: Number((await db.get(`rl:all:${today}`)) || 0), upperCut: cutPct });
  }
  if (path === "/api/admin/rates") return json({ rates: RATES, rules: RULES, labor: LABOR, waste: WASTE });
  // 업종별 견적 테스트 (내부용)
  if (path === "/api/admin/sim" && req.method === "POST") {
    const b = await req.json().catch(() => ({}));
    return json(simulate(b));
  }
  if (path === "/api/admin/sim/batch" && req.method === "POST") {
    return json({ rows: batchSample() });
  }
  // 군산 상가 매물 DB (비밀 경로 · 관리자 토큰)
  if (path === "/api/admin/tracker" && req.method === "GET") {
    const raw = await db.get("tracker:data");
    const data = raw ? JSON.parse(raw) : { listings: [], meta: {} };
    const ov = JSON.parse((await db.get("tracker:over")) || "{}");
    return json({ listings: data.listings || [], meta: data.meta || {}, overrides: ov });
  }
  if (path === "/api/admin/tracker/import" && req.method === "POST") {
    const b = await req.json().catch(() => ({}));
    const listings = Array.isArray(b.listings) ? b.listings : [];
    await db.put("tracker:data", JSON.stringify({ listings, meta: b.meta || {}, updatedAt: new Date().toISOString() }));
    return json({ ok: true, count: listings.length });
  }
  if (path === "/api/admin/tracker/override" && req.method === "POST") {
    const b = await req.json().catch(() => ({}));
    const id = String(b.id || "").slice(0, 80);
    if (!id) return json({ error: "id" }, 400);
    const ov = JSON.parse((await db.get("tracker:over")) || "{}");
    const op = ["todo", "done", "hold"].includes(b.op) ? b.op : "todo";
    const memo = String(b.memo || "").slice(0, 200);
    if (op === "todo" && !memo) delete ov[id]; else ov[id] = { op, memo };
    await db.put("tracker:over", JSON.stringify(ov));
    return json({ ok: true });
  }
  if (path === "/api/admin/export.csv") { // 실제 정산 → 단가 보정용 CSV
    const lines = ["date,code,area,scale,amount"];
    for (const k of await S.listCases(db)) {
      const c = await S.getCase(db, k.id);
      if (!c?.settlement) continue;
      for (const [code, amount] of Object.entries(c.settlement.items || {})) {
        if (RATES[code] && Number(amount) > 0) lines.push([c.settlement.date, code, c.meta.area, "중", Number(amount)].join(","));
      }
    }
    return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=gunsan-quotes.csv" } });
  }

  const m = path.match(/^\/api\/admin\/case\/([A-Z0-9-]{6,20})(?:\/([a-z-]+))?(?:\/(\d+))?$/);
  if (!m) return json({ error: "not_found" }, 404);
  const [, id, action, num] = m;
  const c = await S.getCase(db, id);
  if (!c) return json({ error: "not_found" }, 404);
  const base = new URL(req.url).origin;

  if (action === "photo") {
    const p = await S.getPhoto(db, id, Number(num));
    return p ? new Response(p.buf, { headers: { "Content-Type": p.type, "Cache-Control": "private, max-age=3600" } }) : json({ error: "not_found" }, 404);
  }
  if (!action && req.method === "GET") {
    await applyUpperCut(db);
    const s = c.items.length ? summarize(c.items, c.meta, { risks: c.draft?.risks || [] }) : null;
    const cal = s ? calibrateArea(s.total, c.meta) : null; // 평수별 평당 단가 보정 (판정서 초안과 같은 식)
    return json({ ...c, market: s ? marketCheck(cal ? cal.total : s.total, c.meta) : null });
  }

  const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
  if (action === "settle") { // 실제 정산 기록 (S등급 자료)
    if (!c.final) return json({ error: "not_final", message: "확정된 판정서에만 정산을 기록할 수 있습니다." }, 400);
    const items = {};
    for (const [code, v] of Object.entries(body.items || {})) if (Number(v) > 0) items[String(code).slice(0, 40)] = Math.round(Number(v));
    c.settlement = { items, total: Math.round(Number(body.total) || Object.values(items).reduce((a, b) => a + b, 0)),
      date: String(body.date || new Date().toISOString().slice(0, 10)).slice(0, 10), note: String(body.note || "").slice(0, 500), recordedAt: new Date().toISOString() };
    await S.putCase(db, c);
    return json(c);
  }
  if (c.status === "발송" && !["sent", "quotes"].includes(action)) return json({ error: "locked", message: "이미 발송된 판정서입니다." }, 409);

  if (!action && req.method === "POST") { // 초안 수정 저장
    c.items = cleanItems(body.items);
    c.adminNote = String(body.adminNote || "").slice(0, 1000);
    c.customerNote = String(body.customerNote || "").slice(0, 1000);
    if (body.costing) { const ci = body.costing; c.costing = { input: ci, result: costCalc(ci, LABOR, WASTE) }; }
    await S.putCase(db, c);
    return json(c);
  }
  if (action === "redraft") { await runDraft(env, c); await S.putCase(db, c); return json(c); }
  if (action === "review") { // 업체 확인 요청 링크 만들기
    const name = String(body.name || "").trim().slice(0, 30);
    if (!name) return json({ error: "name", message: "업체 이름을 적어 주세요." }, 400);
    const token = S.newToken();
    c.reviews.push({ id: token.slice(0, 8), name, token, quoteNo: await S.newQuoteNo(db), createdAt: new Date().toISOString(), respondedAt: null, response: null });
    if (c.status === "초안" || c.status === "접수") c.status = "업체확인중";
    await S.putToken(db, "c", token, { caseId: c.id });
    await S.putCase(db, c);
    return json({ case: c, link: `${base}/c/${token}` });
  }
  if (action === "finalize") { // 확정 → 고객 링크 생성
    c.items = cleanItems(body.items ?? c.items);
    c.customerNote = String(body.customerNote ?? c.customerNote ?? "").slice(0, 1000);
    if (!c.items.length) return json({ error: "empty", message: "항목이 하나도 없습니다." }, 400);
    await applyUpperCut(db);
    const s = summarize(c.items, c.meta, { risks: c.draft?.risks || [] });
    const cal = calibrateArea(s.total, c.meta); // 고객 확정 금액도 판정서 초안과 같은 평수 보정 식
    if (cal) s.total = cal.total;
    if (c.items.some((i) => ["D", "E"].includes(i.grade)) && !c.reviews.some((r) => r.respondedAt)) {
      s.flags.push("일부 단가는 군산 실측 전 값입니다. 현장 확인 후 확정됩니다.");
    }
    c.final = { items: c.items.map(({ grade, ...i }) => i), total: s.total, flags: s.flags, note: c.customerNote, finalizedAt: new Date().toISOString(),
      scope: c.meta.scope || "철거", unverified: c.draft?.unverified || [],
      confirmedBy: c.reviews.filter((r) => r.respondedAt).map((r) => r.name) };
    if (!c.customerToken) { c.customerToken = S.newToken(); await S.putToken(db, "r", c.customerToken, { caseId: c.id }); }
    await ensureQuotes(db, c);
    c.status = "확정";
    await S.putCase(db, c);
    return json({ case: c, link: `${base}/r/${c.customerToken}`, quoteLink: `${base}/q/${c.quote.token}`, quoteNo: c.quote.no });
  }
  if (action === "quotes") { // 예전에 확정된 건에 견적서만 따로 발급
    if (!c.final) return json({ error: "not_final", message: "먼저 확정해 주세요." }, 400);
    await ensureQuotes(db, c);
    await S.putCase(db, c);
    return json({ case: c, quoteLink: `${base}/q/${c.quote.token}`, quoteNo: c.quote.no });
  }
  if (action === "sent") { c.status = "발송"; c.sentAt = new Date().toISOString(); await S.putCase(db, c); return json(c); }
  return json({ error: "not_found" }, 404);
}

// 업체 확인 페이지 API (고객 이름·연락처는 보여주지 않는다)
async function contractorApi(req, env, token, rest) {
  const t = await S.getToken(env.DB, "c", token);
  if (!t) return json({ error: "not_found" }, 404);
  const c = await S.getCase(env.DB, t.caseId);
  const rv = c?.reviews.find((r) => r.token === token);
  if (!c || !rv) return json({ error: "not_found" }, 404);
  if (rest.startsWith("/photo/")) {
    const p = await S.getPhoto(env.DB, c.id, Number(rest.slice(7)));
    return p ? new Response(p.buf, { headers: { "Content-Type": p.type, "Cache-Control": "private, max-age=3600" } }) : json({ error: "not_found" }, 404);
  }
  const locked = c.status === "확정" || c.status === "발송";
  if (req.method === "GET") {
    return json({ id: c.id, reviewer: rv.name, quoteNo: rv.quoteNo || "", issuedAt: rv.createdAt,
      meta: c.meta, scope: c.meta.scope || "철거", photoCount: c.photoCount, items: c.items,
      ...buildQuote(c.items, c.meta, null),
      risks: c.draft?.risks || [], unverified: c.draft?.unverified || [], response: rv.response, locked,
      business: businessFor(env), terms: CONTRACTOR_TERMS });
  }
  if (locked) return json({ error: "locked", message: "이미 확정된 건입니다." }, 409);
  const b = await req.json().catch(() => ({}));
  const items = {};
  for (const it of c.items) {
    const r = b.items?.[it.code] || {};
    const action = ["ok", "edit", "exclude", "no"].includes(r.action) ? r.action : "ok";
    items[it.code] = { action, low: Math.max(0, Math.round(Number(r.low) || 0)), high: Math.max(0, Math.round(Number(r.high) || 0)), note: String(r.note || "").slice(0, 200) };
  }
  rv.response = { items, canDo: ["가능", "불가", "현장확인필요"].includes(b.canDo) ? b.canDo : "현장확인필요", memo: String(b.memo || "").slice(0, 1000) };
  rv.respondedAt = new Date().toISOString();
  await S.putCase(env.DB, c);
  return json({ ok: true });
}

// 고객 판정서 API
async function reportPhoto(env, token, n) {
  const t = await S.getToken(env.DB, "r", token);
  const c = t && (await S.getCase(env.DB, t.caseId));
  if (!c) return json({ error: "not_found" }, 404);
  const ph = await S.getPhoto(env.DB, c.id, n);
  return ph ? new Response(ph.buf, { headers: { "Content-Type": ph.type, "Cache-Control": "private, max-age=3600" } }) : json({ error: "not_found" }, 404);
}
async function reportApi(env, token) {
  const t = await S.getToken(env.DB, "r", token);
  const c = t && (await S.getCase(env.DB, t.caseId));
  if (!c || !c.final) return json({ error: "not_ready" }, 404);
  return json({ id: c.id, meta: c.meta, final: c.final, photoCount: c.photoCount || 0, phone: env.PHONE || "", quoteToken: c.quote?.token || "", quoteNo: c.quote?.no || "" });
}

// 고객용 견적서 API — 업체 이름·원가·마진·내부 메모는 담지 않는다.
async function quoteApi(env, token) {
  const t = await S.getToken(env.DB, "q", token);
  const c = t && (await S.getCase(env.DB, t.caseId));
  if (!c || !c.final) return json({ error: "not_ready" }, 404);
  const total = c.final.total || { low: 0, high: 0, center: 0 };
  const bq = buildQuote(c.final.items, c.meta, total);
  return json({ id: c.id, no: c.quote?.no || "", issuedAt: c.final.finalizedAt, scope: c.final.scope || c.meta.scope || "철거",
    meta: { area: c.meta.area, businessType: c.meta.businessType, floor: c.meta.floor, elevator: c.meta.elevator },
    groups: bq.groups, sum: bq.sum, adjust: bq.adjust, total: bq.total, note: c.final.note || "",
    flags: c.final.flags || [], customerName: c.customer?.name || "",
    business: businessFor(env), terms: QUOTE_TERMS });
}


// ── 홈페이지(랜딩)를 같은 주소에서 서비스 ─────────────────────────────
const staticRes = (body, type, maxAge = 300) =>
  new Response(String(type).indexOf("text/html") >= 0 ? navify(body) : body, {
    headers: {
      "Content-Type": type,
      "Cache-Control": "public, max-age=" + maxAge,
      "X-Content-Type-Options": "nosniff",
    },
  });

async function landingAsset(p) {
  if (p === "/" || p === "/index.html") return staticRes(injectStats(LANDING_HTML), "text/html; charset=utf-8", 300);
  if (p === "/privacy.html") return staticRes(LANDING_PRIVACY, "text/html; charset=utf-8", 300);
  if (p === "/terms.html") return staticRes(LANDING_TERMS, "text/html; charset=utf-8", 300);
  const sub = LANDING_PAGES[p.replace(/^\//, "")];
  if (sub) return staticRes(sub, "text/html; charset=utf-8", 300);
  if (p === "/csh.js") return staticRes(CSH_JS, "application/javascript; charset=utf-8", 60);
  if (p === "/style.css") return staticRes(LANDING_CSS, "text/css; charset=utf-8", 300);
  if (p === "/polish-typo.css") return staticRes(LANDING_POLISH_TYPO, "text/css; charset=utf-8", 300);
  if (p === "/polish-detail.css") return staticRes(LANDING_POLISH_DETAIL, "text/css; charset=utf-8", 300);
  if (p === "/polish-hero.css") return staticRes(LANDING_POLISH_HERO, "text/css; charset=utf-8", 300);
  if (p === "/estimate") return html(calcPage());
  if (p === "/interior") return html(interiorPage());
  if (p === "/assess.js") return staticRes(LANDING_JS, "application/javascript; charset=utf-8", 300);
  if (p.startsWith("/img/")) {
    const raw = p.slice(1);
    if (!/^img\/[A-Za-z0-9._-]+$/.test(raw)) return null;
    const r = await fetch("https://leelees83-boop.github.io/cheolsu/" + raw, { cf: { cacheEverything: true, cacheTtl: 86400 } });
    if (!r.ok) return null;
    const h = new Headers(r.headers);
    h.set("Cache-Control", "public, max-age=86400");
    return new Response(r.body, { status: 200, headers: h });
  }
  return null;
}

export default {
  async fetch(req, env) {
    // FIREBASE_SA 시크릿이 있으면 접수·설정·토큰 저장을 Firestore로, 없으면 기존 KV로
    if (env.FIREBASE_SA) env = { ...env, DB: firestoreStore(env) };
    const url = new URL(req.url);
    const p = url.pathname;
    try {
      // 단가·참고자료 설정(Firestore config/cheolsu-data) — 계산·API 경로만 읽는다. 랜딩 정적 파일은 대기 없음.
      if (p.startsWith("/api/") || p === "/estimate" || p === "/interior") {
        try { await loadConfig(env); } catch (e) {}
      }
      if (p === "/api/interior" && req.method === "POST") {
        const bi = await req.json().catch(() => ({}));
        return json(interiorQuote(bi));
      }
      if (p === "/api/quick" && req.method === "POST") {
        const b = await req.json().catch(() => ({}));
        return json(quickQuote(b));
      }
      if (p === "/api/submit") {
        if (req.method === "OPTIONS") return new Response(null, { headers: cors(req.headers.get("Origin") || "", env).headers });
        if (req.method === "POST") return await submit(req, env);
      }
      if (p === "/api/google-login" && req.method === "POST") return await googleLogin(req, env);
      if (p === "/api/stat") {
        if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req.headers.get("Origin") || "", env).headers });
        if (req.method === "POST") return await statPost(req, env);
        return json({ error: "method" }, 405);
      }
      if (p === "/api/stats" && (req.method === "GET" || req.method === "HEAD")) return await statGet(req, env);
      if (req.method === "GET" || req.method === "HEAD") {
        const a = await landingAsset(p);
        if (a) return a;
      }
      // 관리자 화면: 고정 입구 /login (구글 로그인) + 선택으로 비밀 주소 ADMIN_PATH
      for (const ADMIN of [LOGIN_PATH, adminPath(env)]) {
        if (!ADMIN) continue;
        if (p === ADMIN || p === ADMIN + "/") return adminHtml(adminPage(env.GOOGLE_CLIENT_ID || ""), ADMIN);
        if (p === ADMIN + "/tracker") return adminHtml(trackerPage(env.GOOGLE_CLIENT_ID || ""), ADMIN);
        if (p === ADMIN + "/test") return adminHtml(testPage(), ADMIN);
      }
      if (p.startsWith("/api/admin/")) return await admin(req, env, p);
      let m = p.match(/^\/c\/([a-f0-9]{32})$/);
      if (m) return html(contractorPage());
      m = p.match(/^\/api\/c\/([a-f0-9]{32})(\/photo\/\d+)?$/);
      if (m) return await contractorApi(req, env, m[1], m[2] || "");
      m = p.match(/^\/r\/([a-f0-9]{32})$/);
      if (m) return html(reportPage());
      m = p.match(/^\/api\/r\/([a-f0-9]{32})(\/photo\/\d+)?$/);
      if (m) return m[2] ? await reportPhoto(env, m[1], Number(m[2].slice(7))) : await reportApi(env, m[1]);
      m = p.match(/^\/q\/([a-f0-9]{32})$/);
      if (m) return html(quotePage());
      m = p.match(/^\/api\/q\/([a-f0-9]{32})$/);
      if (m) return await quoteApi(env, m[1]);
      return json({ error: "not_found" }, 404);
    } catch (e) {
      return json({ error: "server", message: "오류가 났습니다. 잠시 후 다시 시도해 주세요." }, 500);
    }
  },
};
