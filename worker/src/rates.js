// 군산 단가표 (단위: 만 원)
// grade: S 실제 견적서 · A 공개 시공금액 · B 공식 원가 · C 업체 예상가 · D 반복 단가 · E AI 가정
// 지금 값은 data/ref/공종별_개발단가.csv 의 "제안" 범위(D등급, 재검증 전)다.
// 군산 실제 견적·정산이 쌓이면 scripts/calibrate.js 로 low/high 를 갱신하고 grade 를 "S" 로 바꾼다.
//
// 2026-12-22: 이 파일의 단가·규칙은 Firestore `config/cheolsu-data`(rates)에서 읽어 덮어쓴다.
// 값이 없거나 읽기에 실패하면 아래 기본값(FALLBACK)으로 그대로 동작한다.

const DEFAULT_REGION = "군산";
const DEFAULT_REGION_BAND_KEY = "전북";

const DEFAULT_RATES = {
  demo_interior:  { name: "내부 철거 (칸막이·천장·벽 마감)", unit: "per_pyeong", low: 8,  high: 14,  grade: "D", scope: "demo" },
  demo_floor:     { name: "바닥재 철거",                     unit: "per_pyeong", low: 1,  high: 4,   grade: "D", scope: "demo" },
  kitchen:        { name: "주방 설비·후드·덕트 철거",         unit: "fixed",      low: 40, high: 150, grade: "D", scope: "demo" },
  restroom:       { name: "내부 화장실 철거",                 unit: "fixed",      low: 30, high: 100, grade: "D", scope: "demo" },
  sign:           { name: "간판 철거",                       unit: "fixed",      low: 20, high: 100, grade: "D", scope: "demo" },
  utility:        { name: "전기·설비 정리 (배선 정리·캡핑)",   unit: "fixed",      low: 20, high: 100, grade: "D", scope: "demo" },
  waste:          { name: "폐기물 처리 (운반 포함)",           unit: "per_pyeong", low: 3,  high: 7,   grade: "D", scope: "demo" },
  plumbing:       { name: "수도·배관·수전 철거",               unit: "fixed",      low: 15, high: 50,  grade: "D", scope: "demo" },
  furniture:      { name: "집기·가구 처분 (운반 포함)",        unit: "fixed",      low: 10, high: 45,  grade: "D", scope: "demo" },
  rack:           { name: "선반·랙 해체 (창고·공장)",          unit: "fixed",      low: 15, high: 60,  grade: "D", scope: "demo" },
  cleaning:       { name: "원상복구 후 청소",                 unit: "per_pyeong", low: 1,  high: 2,   grade: "D", scope: "demo" },
  // 마감 복구: 전북 개발 범위의 원상복구(13~26) − 철거(8~18) 차이에서 잡은 값 (D등급)
  finish_restore: { name: "마감 복구 (벽·천장 도장, 기본 바닥)", unit: "per_pyeong", low: 5, high: 8, grade: "D", scope: "restore" },
};

const DEFAULT_GRADE_LABEL = { S: "실제 견적", A: "공개 금액", B: "공식 원가", C: "업체 예상", D: "개발 단가", E: "AI 가정" };

const DEFAULT_RULES = {
  minViews: 5,             // 사진 5뷰 미만이면 판정 보류
  upperBuffer: 0.15,       // 상한 버퍼 15%
  upperCut: 0,             // 항목별 절삭 (2026-12-18 지시로 합계에서 절삭하도록 이전)
  totalCut: 0.50,          // 2026-12-18 지시: 합계 상한에서 50% 절삭
  registrationLimit: 1500, // 1,500만 원 이상이면 등록업체 연결 대상
  scale: { "소": 0.7, "중": 1.0, "대": 1.4 },
  lowConfidenceWiden: 0.2, // 확신 '낮음' 항목은 상한 +20%
  minArea: 3,
  maxArea: 200,
  siteVisitArea: 100,
  minJob: 0,               // 최소 작업비(만 원). 0 = 미설정. 친구 사업자 기준이 정해지면 넣기
  // 2027-01-01 평수별 평당 단가 보정: 판정서 총액 중심 = 구간 perPyeong × 평수 (검증 32건 드라이런 기준)
  areaCalib: [
    { maxArea: 12, perPyeong: 18 },   // ~12평
    { maxArea: 18, perPyeong: 20 },   // 13~18평
    { maxArea: 30, perPyeong: 10 },   // 19~30평
    { maxArea: 55, perPyeong: 7 },    // 31~55평
    { maxArea: 999, perPyeong: 6.5 }, // 56평~
  ],
  areaCalibWidth: [0.6, 1.4],   // 보정 후 범위 = 중심×0.6 ~ 중심×1.4 (null이면 엔진 비율 유지)
  areaCalibBandMul: [0.6, 1.6], // 시장 비교 밴드 = 구간 perPyeong × 이 배수
};

export let REGION = DEFAULT_REGION;
export let REGION_BAND_KEY = DEFAULT_REGION_BAND_KEY;
export let RATES = DEFAULT_RATES;
export let GRADE_LABEL = DEFAULT_GRADE_LABEL;
export let RULES = DEFAULT_RULES;

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

// Firestore config.rates 적용 — 없거나 잘못된 값은 기본값으로 되돌린다(재적용 때도 안전).
export function applyRatesConfig(cfg) {
  if (!isObj(cfg)) return;
  REGION = typeof cfg.REGION === "string" && cfg.REGION ? cfg.REGION : DEFAULT_REGION;
  REGION_BAND_KEY = typeof cfg.REGION_BAND_KEY === "string" && cfg.REGION_BAND_KEY ? cfg.REGION_BAND_KEY : DEFAULT_REGION_BAND_KEY;
  RATES = isObj(cfg.RATES) && Object.keys(cfg.RATES).length ? cfg.RATES : DEFAULT_RATES;
  GRADE_LABEL = isObj(cfg.GRADE_LABEL) ? cfg.GRADE_LABEL : DEFAULT_GRADE_LABEL;
  RULES = isObj(cfg.RULES) ? { ...DEFAULT_RULES, ...cfg.RULES } : DEFAULT_RULES;
  // 설정(Firestore)에 보정표가 없거나 잘못되면 코드 기본 보정표를 쓴다 (설정 업로드 전에도 동작)
  if (RULES !== DEFAULT_RULES) {
    if (!validAreaCalib(RULES.areaCalib)) RULES.areaCalib = DEFAULT_RULES.areaCalib;
    if (RULES.areaCalibWidth !== null && !validPair(RULES.areaCalibWidth)) RULES.areaCalibWidth = DEFAULT_RULES.areaCalibWidth;
    if (!validPair(RULES.areaCalibBandMul)) RULES.areaCalibBandMul = DEFAULT_RULES.areaCalibBandMul;
  }
}

const posNum = (v) => typeof v === "number" && Number.isFinite(v) && v > 0;
function validPair(v) {
  return Array.isArray(v) && v.length === 2 && posNum(v[0]) && posNum(v[1]) && v[0] <= 1 && v[1] >= 1;
}
function validAreaCalib(v) {
  if (!Array.isArray(v) || !v.length) return false;
  let prev = 0;
  for (const r of v) {
    if (!isObj(r) || !posNum(r.maxArea) || !posNum(r.perPyeong) || r.maxArea <= prev) return false;
    prev = r.maxArea;
  }
  return true;
}

// 지금 살아 있는 값을 그대로 내보낸다(scripts/export-config.mjs 용)
export function ratesData() {
  return { REGION, REGION_BAND_KEY, RATES, GRADE_LABEL, RULES };
}
