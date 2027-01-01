// 견적 계산기 (고객용 · 사진 없이 조건만으로)
// 참고 5곳의 장점을 섞었다:
//  - 철거마켓: 업종·평수·범위 3가지만으로 즉시 범위, 범위 3택(전체철거+원상복구/철거만/부분철거)
//  - 다다철거: 실제 견적과 같은 단가로 옵션(보양·간판·덕트) 항목 추가
//  - 유리지갑: 항목별 금액 표 + 공급가액/부가세 분리 + 점포철거비 지원금 차감 + 보증금 정산
//  - 소중함인사이트: 인건·폐기물·운반·마감복구·특수해체·예비비 6분해
//  - 인트리: 업종 카테고리 + 공정 체크박스
import { RATES, RULES, REGION } from "./rates.js";
import { summarize, stabilize } from "./calc.js";
import { INDUSTRY_SETS, INDUSTRIES, SCALES, FIXED_SCALE } from "./sim.js";

// 옵션 단가 (군산 개발 단가 D등급 · 실제 견적이 쌓이면 보정)
const DEFAULT_EXTRAS = {
  protect:  { name: "엘리베이터·복도 보양",           low: 12, high: 18, kind: "fixed" },
  sky:      { name: "사다리차·스카이 작업(간판)",      low: 25, high: 45, kind: "fixed" },
  asbestos: { name: "석면 조사·처리(해당 시)",        low: 30, high: 80, kind: "fixed" },
  night:    { name: "야간·심야 할증(인건비 30%)",      low: 0,  high: 0,  kind: "rate", rate: 0.3 },
};

// 현장 조건 — 단위까지 계산기에 직접 입력 (2026-12-20 지시)
const DEFAULT_FIELD = {
  carry_m:      { label: "반출 거리",       unit: "m",  per: 10, rate: 0.03, cap: 0.30 },
  stairs:       { label: "계단 반출",       unit: "층", per: 1,  rate: 0.02, cap: 0.10 },
  layers:       { label: "마감 겹 수",      unit: "겹", per: 1,  rate: 0.25, cap: 0.50 },
  night_days:   { label: "야간·주말 작업",  unit: "일", per: 1,  rate: 0.30, cap: 0.90 },
  sky_lift:     { label: "사다리차",        unit: "대", price: [25, 45] },
  protect_m:    { label: "보양 구간",       unit: "m",  per: 10, price: [4, 7] },
  asbestos_sqm: { label: "석면 처리 면적",  unit: "㎡", price: [3, 7] },
  fit_restore:  { label: "소방·급배수 원복", unit: "건", price: [20, 60] },
};

// FIXED_SCALE 은 sim.js 의 것을 그대로 쓴다(Firestore config.sim.fixedScale 로 관리).

// 공정 이름(체크박스 표시용)
const DEFAULT_PROCESS_OPTIONS = [
  { code: "demo_interior", label: "내부 철거(칸막이·천장·벽)" },
  { code: "demo_floor",    label: "바닥재 철거" },
  { code: "kitchen",       label: "주방 설비·후드·덕트" },
  { code: "restroom",      label: "내부 화장실" },
  { code: "sign",          label: "간판" },
  { code: "utility",       label: "전기·설비 정리" },
  { code: "plumbing",      label: "수도·배관·수전" },
  { code: "furniture",     label: "집기·가구 처분" },
  { code: "rack",          label: "선반·랙 해체" },
];

const n = (v, d) => {
  const x = Number(v);
  return Number.isFinite(x) && x > 0 ? Math.round(x) : d;
};
const r10 = (v) => Math.round(v / 10) * 10;

export function quickQuote(input = {}) {
  const businessType = INDUSTRIES.includes(input.businessType) ? input.businessType : "식당";
  const area = Math.min(RULES.maxArea, Math.max(RULES.minArea, n(input.area, 20)));
  const scopeKey = input.scope === "restore" ? "restore" : input.scope === "partial" ? "partial" : "demo";
  const scale = SCALES.includes(input.scale) ? input.scale : "중";
  const floor = input.floor === "2층 이상" ? "2층 이상" : input.floor === "지하" ? "지하" : "1층";
  const elevator = input.elevator === "있음" ? "있음" : "없음";

  // 고객이 고른 공정 (없으면 업종 기본 세트)
  const base = INDUSTRY_SETS[businessType] || INDUSTRY_SETS.기타;
  let codes = Array.isArray(input.processes) && input.processes.length
    ? PROCESS_OPTIONS.map((p) => p.code).filter((c) => input.processes.includes(c))
    : base.slice();
  if (scopeKey === "partial") codes = codes.filter((c) => c !== "kitchen" || input.processes?.includes("kitchen"));
  if (scopeKey === "restore" && !codes.includes("finish_restore")) codes.push("finish_restore");

  const fscale = FIXED_SCALE[businessType] || {};
  const rows = [];
  let laborLow = 0, laborHigh = 0, wasteLow = 0, wasteHigh = 0;
  for (const code of codes) {
    const r = RATES[code];
    if (!r) continue;
    if (scopeKey !== "restore" && r.scope === "restore") continue;
    if (scopeKey === "partial" && !["demo_interior", "demo_floor", "sign", "kitchen", "restroom", "plumbing", "furniture", "rack"].includes(code)) continue;
    const mult = r.unit === "per_pyeong" ? area : (RULES.scale[fscale[code] || scale] ?? 1) * (scopeKey === "partial" ? 0.5 : 1);
    const low = r10(r.low * mult);
    const high = r10(r.high * mult);
    rows.push({ code, name: r.name, calc: r.unit === "per_pyeong" ? `${area}평 × ${r.low}~${r.high}만` : `고정 ${r.low}~${r.high}만`, low, high, grade: r.grade });
    if (code === "waste") { wasteLow += low; wasteHigh += high; } else { laborLow += low; laborHigh += high; }
  }
  // 철거 항목이 있으면 폐기물 자동 포함
  if (laborLow > 0 && !rows.some((x) => x.code === "waste")) {
    const r = RATES.waste;
    const low = r10(r.low * area), high = r10(r.high * area);
    rows.push({ code: "waste", name: r.name, calc: `${area}평 × ${r.low}~${r.high}만`, low, high, grade: r.grade });
    wasteLow += low; wasteHigh += high;
  }

  // 옵션
  const opts = input.options || {};
  const extraRows = [];
  for (const key of ["protect", "sky", "asbestos"]) {
    if (!opts[key]) continue;
    const e = EXTRAS[key];
    extraRows.push({ code: key, name: e.name, calc: "옵션", low: e.low, high: e.high });
  }
  let nightLow = 0, nightHigh = 0;
  if (opts.night) {
    nightLow = r10(laborLow * EXTRAS.night.rate);
    nightHigh = r10(laborHigh * EXTRAS.night.rate);
    extraRows.push({ code: "night", name: EXTRAS.night.name, calc: `인건비 ${Math.round(EXTRAS.night.rate * 100)}%`, low: nightLow, high: nightHigh });
  }

  // 현장 조건 (단위 입력 → 금액에 반영)
  const fld = input.field || {};
  const qty = (k) => {
    const v = Number(fld[k]);
    return Number.isFinite(v) && v > 0 ? Math.round(v * 10) / 10 : 0;
  };
  const fieldRows = [];
  const rateParts = [];
  const carryOver = qty("carry_m") - 10;
  if (carryOver > 0) rateParts.push({ code: "carry_m", units: Math.ceil(carryOver / 10), rate: FIELD.carry_m.rate, cap: FIELD.carry_m.cap, note: "반출 " + qty("carry_m") + "m (10m 초과분)" });
  if (qty("stairs") > 0) rateParts.push({ code: "stairs", units: Math.ceil(qty("stairs")), rate: FIELD.stairs.rate, cap: FIELD.stairs.cap, note: "계단 " + qty("stairs") + "층" });
  if (qty("layers") > 1) rateParts.push({ code: "layers", units: Math.round(qty("layers") - 1), rate: FIELD.layers.rate, cap: FIELD.layers.cap, note: "마감 " + qty("layers") + "겹" });
  if (qty("night_days") > 0) rateParts.push({ code: "night_days", units: Math.round(qty("night_days")), rate: FIELD.night_days.rate, cap: FIELD.night_days.cap, note: "야간·주말 " + qty("night_days") + "일" });
  const rateBaseLow = laborLow + wasteLow, rateBaseHigh = laborHigh + wasteHigh;
  let condRateLow = 0, condRateHigh = 0;
  for (const p of rateParts) {
    const r = Math.min(p.cap, p.units * p.rate);
    const low = r10(rateBaseLow * r), high = r10(rateBaseHigh * r);
    if (!low && !high) continue;
    fieldRows.push({ code: p.code, name: FIELD[p.code].label, calc: p.note + " → 인건·운반 " + Math.round(r * 100) + "%", low, high });
    condRateLow += low; condRateHigh += high;
  }
  for (const key of ["sky_lift", "protect_m", "asbestos_sqm", "fit_restore"]) {
    const v = qty(key); if (!v) continue;
    const e = FIELD[key];
    const units = key === "protect_m" ? Math.ceil(v / 10) : v;
    const low = Math.round(e.price[0] * units), high = Math.round(e.price[1] * units);
    fieldRows.push({ code: key, name: e.label, calc: v + e.unit + " → " + units + " × " + e.price[0] + "~" + e.price[1] + "만", low, high });
  }
  extraRows.push(...fieldRows);

  const items = rows.map((r) => ({ code: r.code, name: r.name, low: r.low, high: r.high, grade: r.grade, evidence: r.calc }));
  const s = summarize(items, { area, floor, elevator }, { risks: [] });
  let low = s.total.low + extraRows.reduce((a, r) => a + r.low, 0);
  let high = s.total.high + extraRows.reduce((a, r) => a + r.high, 0);
  if (opts.reserve) { const add = 0.1; low = r10(low * (1 + add)); high = r10(high * (1 + add)); }
  if (high < low) high = low;
  const fixed = stabilize(rows.concat(extraRows).map((r) => ({ ...r })), { low, high, center: (low + high) / 2 }, { area, scope: scopeKey === "restore" ? "원상복구" : "철거" }, { areaCalib: false }); // /estimate 는 평수 보정 제외 (옵션·현장조건 금액 유지)
  low = fixed.total.low; high = fixed.total.high;
  const center = fixed.total.center;
  const vat = r10(center * 0.1);

  // 점포철거비 지원 (소상공인시장진흥공단: 전용면적 평당 20만 원, 최대 600만 원, 부가세 제외)
  const grantCap = Math.min(area * 20, 600);
  const grant = scopeKey === "demo" ? 0 : grantCap; // 원상복구·부분철거만 해당(철거만은 별도 확인)
  const netLow = Math.max(0, low - grant);
  const netCenter = Math.max(0, center - grant);

  // 6분해 (소중함인사이트 방식)
  const sumBy = (codesArr) => rows.filter((r) => codesArr.includes(r.code)).reduce((a, r) => a + r.low, 0);
  const breakdown = [
    { name: "인건·장비", value: sumBy(["demo_interior", "demo_floor", "kitchen", "restroom", "sign", "utility"]) + nightLow + condRateLow, note: "철거·해체 인력·현장 조건 보정" },
    { name: "폐기물·운반", value: wasteLow, note: "반출·상하차·처리 포함" },
    { name: "마감복구", value: sumBy(["finish_restore", "cleaning"]), note: "원상복구 선택 시" },
    { name: "특수·해체", value: extraRows.filter((r) => ["asbestos", "asbestos_sqm", "fit_restore"].includes(r.code)).reduce((a, r) => a + r.low, 0), note: "석면·소방·급배수 원복" },
    { name: "보양·장비", value: extraRows.filter((r) => ["protect", "sky", "protect_m", "sky_lift"].includes(r.code)).reduce((a, r) => a + r.low, 0), note: "보양·사다리차" },
    { name: "예비비", value: opts.reserve ? r10(low * 0.1 / 1.1) : 0, note: opts.reserve ? "숨은 변수 대비 10%" : "미포함" },
  ].filter((b) => b.value > 0);

  return {
    region: REGION,
    input: { businessType, area, scope: scopeKey, scale, floor, elevator,
      field: { carry_m: qty("carry_m"), stairs: qty("stairs"), layers: qty("layers") || 1, night_days: qty("night_days"), sky_lift: qty("sky_lift"), protect_m: qty("protect_m"), asbestos_sqm: qty("asbestos_sqm"), fit_restore: qty("fit_restore") } },
    rows, extras: extraRows,
    low, high, center, vat, grant, netLow, netCenter,
    perPyeong: { low: +(low / area).toFixed(1), high: +(high / area).toFixed(1), center: +(center / area).toFixed(1) },
    breakdown, flags: fieldFlags(s.flags || [], qty, floor, elevator),
  };
}

function fieldFlags(base, qty, floor, elevator) {
  const out = base.slice();
  if (qty("asbestos_sqm") > 0) out.push("석면은 지정폐기물이라 일반 폐기물과 따로 반출·처리해야 합니다. 조사 결과에 따라 금액이 더 커질 수 있습니다.");
  if (qty("layers") > 1) out.push("겹 시공은 실측에서 한 곳을 벗겨 봐야 확인됩니다. 겹마다 폐기물이 그만큼 늘어납니다.");
  if (qty("night_days") > 0) out.push("야간·주말 작업은 건물 관리규정 승인이 먼저입니다. 승인 전에는 일정이 확정되지 않습니다.");
  if (qty("carry_m") > 30) out.push("반출 거리가 30m를 넘습니다. 차량 정차 위치와 동선을 사진으로 확인해야 정확합니다.");
  if (qty("stairs") > 0 && elevator === "없음" && floor !== "1층") out.push("승강기 없이 계단으로 내리는 현장입니다. 사다리차를 세울 자리가 있는지 관리실에 확인하세요.");
  return out;
}

// 업종 배치 순서 — 철거 난이도(힘든 업종)를 앞으로, 수월한 업종을 뒤로. 2026-12-20 지시.
// 난이도 가중치: 사람이 위로 붙거나 손이 많이 가는 공정일수록 높다.
const DEFAULT_DIFFICULTY = {
  kitchen: 6,   // 천장에 매달린 후드·덕트
  rack: 4,      // 2m 이상 선반(창고)
  restroom: 3,  // 타일·배관
  sign: 3,      // 외벽 고소작업
  plumbing: 2,
  utility: 2,
  demo_interior: 2,
  demo_floor: 1,
  furniture: 1,
};

// 2026-12-22: 이 파일의 옵션·현장조건 단가와 난이도는 Firestore `config/cheolsu-data`(quick)에서 읽어 덮어쓴다.
// 값이 없거나 읽기에 실패하면 위 기본값(FALLBACK)으로 그대로 동작한다.
export let EXTRAS = DEFAULT_EXTRAS;
export let FIELD = DEFAULT_FIELD;
export let PROCESS_OPTIONS = DEFAULT_PROCESS_OPTIONS;
export let DIFFICULTY = DEFAULT_DIFFICULTY;

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

// Firestore config.quick 적용 — 없거나 잘못된 값은 기본값으로 되돌린다(재적용 때도 안전).
export function applyQuickConfig(cfg) {
  if (!isObj(cfg)) return;
  EXTRAS = isObj(cfg.EXTRAS) ? cfg.EXTRAS : DEFAULT_EXTRAS;
  FIELD = isObj(cfg.FIELD) ? cfg.FIELD : DEFAULT_FIELD;
  PROCESS_OPTIONS = Array.isArray(cfg.PROCESS_OPTIONS) && cfg.PROCESS_OPTIONS.length ? cfg.PROCESS_OPTIONS : DEFAULT_PROCESS_OPTIONS;
  DIFFICULTY = isObj(cfg.DIFFICULTY) ? cfg.DIFFICULTY : DEFAULT_DIFFICULTY;
}

// 지금 살아 있는 값을 그대로 내보낸다(scripts/export-config.mjs 용)
export function quickData() {
  return { EXTRAS, FIELD, PROCESS_OPTIONS, DIFFICULTY };
}

export function industryOrder() {
  return INDUSTRIES.map((t) => ({
    type: t,
    hard: (INDUSTRY_SETS[t] || []).reduce((sum, c) => sum + (DIFFICULTY[c] || 0), 0),
    low: quickQuote({ businessType: t, area: 20, scope: "demo" }).perPyeong.low,
  }))
    .sort((a, b) => b.hard - a.hard || b.low - a.low)
    .map((x) => x.type);
}
