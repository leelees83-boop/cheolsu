// AI는 "무엇이 보이는지"만 판정하고, 금액은 여기서 단가표로만 계산한다 (금액 환각 방지).
import { RATES, RULES, REGION, REGION_BAND_KEY } from "./rates.js";
import { REGION_BANDS, GUNSAN_PUBLIC, PUBLIC_CASES, SURVEY } from "./refdata.js";

export const round10 = (v) => Math.round(v / 10) * 10;

// 상한 절삭률 — 관리자 화면에서 %로 조절한다(KV cfg:upperCut, 없으면 RULES.totalCut).
let UPPER_CUT = RULES.totalCut;
export function setUpperCut(pct) {
  const v = Number(pct);
  if (!Number.isFinite(v)) { UPPER_CUT = RULES.totalCut; return UPPER_CUT; }
  const frac = v > 1 ? v / 100 : v;
  UPPER_CUT = Math.max(0, Math.min(0.9, frac));
  return UPPER_CUT;
}
export const getUpperCut = () => UPPER_CUT;
// config 적용으로 RULES.totalCut 기본값이 바뀌면, 관리자 값으로 바꾼 적 없는 경우에만 함께 옮긴다.
export function syncTotalCut(prevDefault, nextDefault) {
  if (UPPER_CUT === prevDefault) UPPER_CUT = nextDefault;
}
const DEMO_CODES = ["demo_interior", "demo_floor", "kitchen", "restroom", "sign", "utility", "plumbing", "furniture", "rack"];

// 항목 목록(버퍼 전 금액) → 합계(상한 버퍼·최소 작업비 반영)와 안내 문구
export function summarize(items, meta = {}, { risks = [] } = {}) {
  let low = items.reduce((s, i) => s + Number(i.low || 0), 0);
  let high = items.reduce((s, i) => s + Number(i.high || 0), 0) * (1 + RULES.upperBuffer) * (1 - (UPPER_CUT || 0));
  if (high < low) high = low;
  const flags = [];
  if (RULES.minJob > 0 && low < RULES.minJob) {
    low = RULES.minJob; high = Math.max(high, RULES.minJob);
    flags.push(`최소 작업비 ${RULES.minJob}만 원이 적용됐습니다.`);
  }
  const total = { low: round10(low), high: round10(high), center: round10((low + high) / 2) };
  if (total.high >= RULES.registrationLimit) flags.push("예상 상한이 1,500만 원 이상입니다. 등록 건설업체 연결 대상이며 직접 시공은 하지 않습니다.");
  if (Number(meta.area) > RULES.siteVisitArea) flags.push("100평을 넘는 현장은 방문 실측을 권합니다.");
  if (meta.floor && meta.floor !== "1층" && meta.elevator === "없음") flags.push(`${meta.floor}·승강기 없음: 계단 반출 인건비가 더 들 수 있어 업체 확인이 필요합니다.`);
  if (risks.some((r) => r.type === "석면의심")) flags.push("석면 의심 자재가 보입니다. 철거 전 석면 조사가 필요할 수 있습니다.");
  if (risks.some((r) => r.type === "등록공종")) flags.push("가스·난방·철골 등 금액과 상관없이 등록업체가 해야 하는 공종이 있습니다.");
  return { total, flags };
}

// ── 평수별 평당 단가 보정 (2027-01-01) ──
// 평수가 들어가는 구간의 행. 보정표가 없거나 평수가 없으면 null (= 보정 꺼짐)
export function areaCalibRow(area) {
  const a = Number(area);
  const tbl = RULES.areaCalib;
  if (!(a > 0) || !Array.isArray(tbl) || !tbl.length) return null;
  for (const r of tbl) if (a <= Number(r.maxArea)) return r;
  return tbl[tbl.length - 1];
}
// 시장 비교 밴드 = perPyeong × areaCalibBandMul
export function areaCalibBand(row) {
  if (!row) return null;
  const m = Array.isArray(RULES.areaCalibBandMul) ? RULES.areaCalibBandMul : [0.6, 1.6];
  return [+(row.perPyeong * m[0]).toFixed(1), +(row.perPyeong * m[1]).toFixed(1)];
}
// 총액 중심을 perPyeong × 평수로 맞춘다. 상한 절삭 슬라이더는 cutFrac 로 유지 (50%면 1).
// 보정이 꺼져 있으면(보정표·평수 없음) null
export function calibrateArea(total, meta = {}) {
  const area = Number(meta.area);
  const row = areaCalibRow(area);
  if (!row) return null;
  const target = row.perPyeong * area;
  const base = 1 - (RULES.totalCut ?? 0.5);
  const cutFrac = base > 0 ? (1 - (UPPER_CUT || 0)) / base : 1;
  const w = RULES.areaCalibWidth;
  let low, high;
  if (Array.isArray(w) && w.length === 2) {
    low = target * w[0];
    high = target + (w[1] - 1) * target * cutFrac;
  } else { // null: 엔진 범위 비율을 유지한 채 중심만 target 으로
    const c = ((Number(total?.low) || 0) + (Number(total?.high) || 0)) / 2;
    const k = c > 0 ? target / c : 1;
    low = (Number(total?.low) || 0) * k; high = (Number(total?.high) || 0) * k;
  }
  if (high < low) high = low;
  const L = round10(low), H = round10(high);
  return { total: { low: L, high: H, center: round10((L + H) / 2) }, row, target };
}

// 견적이 튀는 것을 막는 고정 장치 (사진 판정 + 단가 계산 뒤 마지막에 건다)
// 1) 항목 상한이 하한의 3배를 넘으면 3배로 자른다 (한 항목이 금액을 통째로 끌고 가는 것 방지)
// 2) 합계 평당값을 전북 개발 범위 밖으로 벗어나면 그 경계로 당긴다 (지역 밖 금액 차단)
// 3) 10만 원 단위로 맞춘다 (같은 사진이면 같은 금액)
export function stabilize(items, total, meta, opts = {}) {
  const area = Number(meta.area) || 0;
  const notes = [];
  const useCalib = opts.areaCalib !== false && !!areaCalibRow(area);
  let low = Number(total.low) || 0, high = Number(total.high) || 0;
  const ratioCap = 3;
  for (const it of items) {
    if (it.low > 0 && it.high > it.low * ratioCap) {
      it.high = round10(it.low * ratioCap);
      notes.push(`${it.name}: 상한을 하한의 ${ratioCap}배로 잠금`);
    }
  }
  const key = meta.scope === "원상복구" ? "restore" : "demo";
  if (useCalib) { // 보정이 켜진 판정서: 전북 고정 밴드 검사 대신 평수 구간 평당 단가로 마무리
    const cal = calibrateArea({ low, high }, meta);
    notes.push(`평수 구간 평당 ${cal.row.perPyeong}만 원 기준으로 총액을 맞춤`);
    return { total: cal.total, notes };
  }
  const band = REGION_BANDS[REGION_BAND_KEY]?.[key];
  if (area > 0 && band) {
    const [bLow, bHigh] = band;
    const center = (low + high) / 2;
    if (high / area > bHigh) {            // 상한이 밴드를 넘으면 폭을 유지한 채 통째로 당긴다
      const k = (bHigh * area) / high;
      notes.push(`평당 ${bLow}~${bHigh}만 원(전북 개발 범위) 밖이라 폭을 유지한 채 당김`);
      low *= k; high *= k;
    }
    if (low / area < bLow) {              // 하한이 밴드보다 낮으면 바닥만 올린다
      notes.push(`평당 최저 ${bLow}만 원 아래라 바닥을 올림`);
      low = bLow * area;
    }
    if (high < low) high = low;
  }
  low = round10(low); high = round10(Math.max(high, low));
  // 4) 다시 보기: 같은 입력이면 항상 같은 숫자가 나오도록 버퍼를 한 번만 건다
  return { total: { low, high, center: round10((low + high) / 2) }, notes };
}

export function computeEstimate(assessment, meta) {
  const area = Number(meta.area);
  const scope = meta.scope === "원상복구" ? "원상복구" : "철거";
  const result = {
    region: REGION, area, scope,
    businessType: meta.businessType || assessment.business_type_detected || "미상",
    hold: false, holdReasons: [], items: [], total: null, flags: [],
    risks: assessment.risks || [],
    unverified: (assessment.unverified || []).slice(0, 10),
    photoCheck: assessment.photo_check || null,
  };

  if (!(area >= RULES.minArea && area <= RULES.maxArea)) result.holdReasons.push(`평수는 ${RULES.minArea}~${RULES.maxArea}평 사이로 입력해 주세요.`);
  const usable = assessment.photo_check?.usable_count ?? 0;
  if (usable < RULES.minViews) {
    result.holdReasons.push(`판정에 쓸 수 있는 사진이 ${usable}뷰입니다. 최소 ${RULES.minViews}뷰가 필요합니다.`);
    for (const v of assessment.photo_check?.missing_views || []) result.holdReasons.push(`부족한 뷰: ${v}`);
  }
  if (assessment.hold) for (const r of assessment.hold_reasons || []) result.holdReasons.push(r);
  if (result.holdReasons.length) { result.hold = true; return result; }

  // 같은 항목 중복 제거, 고객이 고른 범위 밖 항목 제외
  const seen = new Set();
  const present = (assessment.items || []).filter((i) => {
    if (!i.present || !RATES[i.code] || seen.has(i.code)) return false;
    seen.add(i.code);
    return scope === "원상복구" || RATES[i.code].scope !== "restore";
  });
  const hasDemo = present.some((i) => DEMO_CODES.includes(i.code));
  if (hasDemo && !seen.has("waste")) present.push({ code: "waste", present: true, scale: "중", confidence: "중간", evidence: "철거 항목이 있어 자동 포함" });
  if (hasDemo && scope === "원상복구" && !seen.has("finish_restore")) present.push({ code: "finish_restore", present: true, scale: "중", confidence: "중간", evidence: "원상복구(마감까지) 선택" });

  for (const it of present) {
    const r = RATES[it.code];
    const mult = r.unit === "per_pyeong" ? area : (RULES.scale[it.scale] ?? 1);
    const l = r.low * mult;
    let h = r.high * mult * (1 - (RULES.upperCut || 0));
    if (it.confidence === "낮음") h *= 1 + RULES.lowConfidenceWiden;
    result.items.push({ code: it.code, name: r.name, low: round10(l), high: round10(h), confidence: it.confidence, evidence: it.evidence, grade: r.grade });
  }

  if (!result.items.length) {
    result.hold = true;
    result.holdReasons.push("사진에서 원상복구 대상 항목을 찾지 못했습니다. 내부 전경 사진을 추가해 주세요.");
    return result;
  }

  const s = summarize(result.items, { ...meta, area }, { risks: result.risks });
  const fixed = stabilize(result.items, s.total, { ...meta, area });
  result.total = fixed.total;
  result.flags = s.flags;
  result.stabilized = fixed.notes;
  for (const note of fixed.notes) result.flags.push("견적이 튀지 않도록 " + note + ".");
  if (result.items.some((i) => i.grade !== "S")) result.flags.push("일부 단가는 군산 실측 전 값입니다. 현장 확인 후 확정됩니다.");
  return result;
}

// 관리자용 시장 비교 (고객에게는 보이지 않는다)
export function marketCheck(total, meta) {
  if (!total) return null;
  const area = Number(meta.area);
  const key = meta.scope === "원상복구" ? "restore" : "demo";
  const perPyeong = { low: +(total.low / area).toFixed(1), high: +(total.high / area).toFixed(1), center: +(total.center / area).toFixed(1) };
  const row = areaCalibRow(area);
  const band = row ? areaCalibBand(row) : REGION_BANDS[REGION_BAND_KEY]?.[key];
  const bandName = row ? `평수 구간(~${row.maxArea}평) 평당 ${row.perPyeong}만 원 기준 범위` : "전북 개발 범위";
  const pub = GUNSAN_PUBLIC[key];
  const notes = [];
  if (band && perPyeong.center < band[0]) notes.push(`평당 중심값이 ${bandName}(${band[0]}~${band[1]})보다 낮습니다. 빠진 항목이 없는지 보세요.`);
  if (band && perPyeong.center > band[1]) notes.push(`평당 중심값이 ${bandName}(${band[0]}~${band[1]})보다 높습니다. 중복 항목이 없는지 보세요.`);
  const t = String(meta.businessType || "");
  const similar = PUBLIC_CASES
    .map((c) => ({ ...c, d: Math.abs(c.area - area) / area + (c.type.includes(t) || t.includes(c.type) ? 0 : 0.5) }))
    .filter((c) => Math.abs(c.area - area) / area <= 0.6)
    .sort((a, b) => a.d - b.d).slice(0, 5).map(({ d, ...c }) => c);
  const surveyAvg = t === "식당" || t === "주점" ? SURVEY.byIndustry.음식점 : null;
  return { perPyeong, band,
    bandLabel: row ? `평수별 평당 단가 보정 밴드 (~${row.maxArea}평 · 평당 ${row.perPyeong}만 원 × ${(RULES.areaCalibBandMul || [0.6, 1.6]).join("~")})` : `전북 ${key === "demo" ? "철거" : "원상복구"} 개발 범위 (D등급)`,
    calib: row ? { perPyeong: row.perPyeong, maxArea: row.maxArea } : null,
    gunsanPublic: pub, gunsanLabel: `${GUNSAN_PUBLIC.source} (A등급 · 익산·전주 동일가)`,
    similar, survey: { honamAvg: SURVEY.honam, industryAvg: surveyAvg }, notes };
}
