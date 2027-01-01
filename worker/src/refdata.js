// 자동 생성: scripts/build-refdata.py (원본 data/ref/*.csv). 손으로 고치지 말 것.

// 2026-12-22: 이 파일의 참고자료는 Firestore `config/cheolsu-data`(refdata)에서 읽어 덮어쓴다.
// 값이 없거나 읽기에 실패하면 아래 기본값(FALLBACK)으로 그대로 동작한다.

// 등급: S 실제 견적서 · A 공개 시공금액 · B 공식 원가 · C 업체 예상가 · D 반복 단가 · E AI 가정
// 모든 값은 이전 조사 채팅에서 옮긴 것으로 재검증 전이다.

// 시중노임 (원/일, B등급 · 재검증 필요)
const DEFAULT_LABOR = {"보통인부": 172698, "조력공": 181496, "작업반장": 218316, "특별인부": 228717, "착암공": 223246, "할석공": 246224, "내장공": 258904, "도장공": 268225, "미장공": 279102, "타일공": 294379};

// 폐기물 처리 단가 (원/톤, B등급 · 재검증 필요)
const DEFAULT_WASTE = {"폐콘크리트": 31142, "폐아스콘": 32166, "건설폐재류": 49571, "건설오니": 60891, "혼합 건설폐재류": 72721, "불연성 가연성 혼합": 188715, "폐보드 폐판넬 혼합": 192887};

// 시도별 개발용 평당 범위 (만 원/평, D등급) — 철거만 / 원상복구
const DEFAULT_REGION_BANDS = {"서울": {"demo": [10.0, 22.0], "restore": [17.0, 35.0]}, "경기": {"demo": [9.0, 20.0], "restore": [15.0, 30.0]}, "인천": {"demo": [9.0, 20.0], "restore": [15.0, 30.0]}, "부산": {"demo": [9.0, 20.0], "restore": [15.0, 30.0]}, "대구": {"demo": [8.0, 15.0], "restore": [13.0, 25.0]}, "대전": {"demo": [9.0, 20.0], "restore": [15.0, 28.0]}, "광주": {"demo": [8.0, 18.0], "restore": [13.0, 26.0]}, "울산": {"demo": [9.0, 20.0], "restore": [15.0, 30.0]}, "세종": {"demo": [9.0, 18.0], "restore": [14.0, 27.0]}, "강원": {"demo": [9.0, 20.0], "restore": [15.0, 30.0]}, "충북": {"demo": [8.0, 18.0], "restore": [13.0, 26.0]}, "충남": {"demo": [9.0, 20.0], "restore": [14.0, 28.0]}, "전북": {"demo": [8.0, 18.0], "restore": [13.0, 26.0]}, "전남": {"demo": [8.0, 18.0], "restore": [13.0, 27.0]}, "경북": {"demo": [8.0, 18.0], "restore": [13.0, 27.0]}, "경남": {"demo": [9.0, 20.0], "restore": [15.0, 30.0]}, "제주": {"demo": [12.0, 35.0], "restore": [18.0, 40.0]}};

// 군산 공개 가격 (A등급 · 익산·전주와 같은 가격이라 군산 독립 실측 아님)
const DEFAULT_GUNSAN_PUBLIC = { source: "무촌철거 공개가", demo: [15, 20], restore: [18, 28] };

// 폐업자 조사 평균 (참고용, 평당 할증으로 쓰지 말 것)
const DEFAULT_SURVEY = { n: 1116, avg: 382, honam: 374, honamDist: { under500: 75.9, "500to1500": 20.9, over1500: 3.2 },
  byIndustry: { 음식점: 495, 기타: 487, 제조: 337, 서비스: 322, 도소매: 254 } };

// 공개 사례 (A등급 · 미재검증)
const DEFAULT_PUBLIC_CASES = [{"region": "서울 송파", "type": "상가", "area": 18.0, "amount": 216.0, "perPyeong": 12.0}, {"region": "서울 용산", "type": "상가", "area": 30.0, "amount": 500.0, "perPyeong": 16.67}, {"region": "서울 관악", "type": "네일샵", "area": 15.0, "amount": 480.0, "perPyeong": 32.0}, {"region": "서울 강남", "type": "사무실", "area": 60.0, "amount": 1380.0, "perPyeong": 23.0}, {"region": "경기 하남", "type": "미용실", "area": 50.0, "amount": 960.0, "perPyeong": 19.2}, {"region": "경기 하남", "type": "식당", "area": 20.0, "amount": 400.0, "perPyeong": 20.0}, {"region": "경기 광주", "type": "학원", "area": 60.0, "amount": 360.0, "perPyeong": 6.0}, {"region": "경기 포천", "type": "내과", "area": 60.0, "amount": 680.0, "perPyeong": 11.33}, {"region": "충남 천안", "type": "필라테스", "area": 40.0, "amount": 440.0, "perPyeong": 11.0}, {"region": "대전 유성", "type": "사무실", "area": 58.0, "amount": 640.0, "perPyeong": 11.03}, {"region": "대전 유성", "type": "와인매장", "area": 32.0, "amount": 810.0, "perPyeong": 25.31}, {"region": "광주 광산", "type": "식당", "area": 40.0, "amount": 380.0, "perPyeong": 9.5}, {"region": "울산 남구", "type": "치킨피자", "area": 13.0, "amount": 130.0, "perPyeong": 10.0}, {"region": "울산 남구", "type": "식당", "area": 15.0, "amount": 300.0, "perPyeong": 20.0}, {"region": "울산 북구", "type": "미용실", "area": 20.0, "amount": 200.0, "perPyeong": 10.0}, {"region": "경남 양산", "type": "음식점", "area": 49.0, "amount": 200.0, "perPyeong": 4.08}, {"region": "경남 진주", "type": "햄버거집", "area": 8.0, "amount": 130.0, "perPyeong": 16.25}, {"region": "경남 진주", "type": "카페", "area": 18.0, "amount": 340.0, "perPyeong": 18.89}, {"region": "제주 서귀포", "type": "내부철거", "area": 80.0, "amount": 1240.0, "perPyeong": 15.5}, {"region": "서울 마포", "type": "내부철거", "area": 23.0, "amount": 410.0, "perPyeong": 17.83}, {"region": "서울 도봉", "type": "인테리어철거", "area": 25.0, "amount": 230.0, "perPyeong": 9.2}, {"region": "서울 강남", "type": "마사지샵", "area": 50.0, "amount": 1570.0, "perPyeong": 31.4}, {"region": "서울 강동", "type": "상가", "area": 100.0, "amount": 1200.0, "perPyeong": 12.0}, {"region": "경기 의정부", "type": "내부철거", "area": 30.0, "amount": 200.0, "perPyeong": 6.67}, {"region": "경기 양주", "type": "소품샵", "area": 20.0, "amount": 500.0, "perPyeong": 25.0}, {"region": "경기 화성", "type": "마사지샵", "area": 45.0, "amount": 1000.0, "perPyeong": 22.22}, {"region": "인천 미추홀", "type": "태닝샵", "area": 20.0, "amount": 380.0, "perPyeong": 19.0}, {"region": "인천 남동", "type": "내부철거", "area": 150.0, "amount": 1800.0, "perPyeong": 12.0}, {"region": "충남 홍성", "type": "피부관리샵", "area": 25.0, "amount": 600.0, "perPyeong": 24.0}];

export let LABOR = DEFAULT_LABOR;
export let WASTE = DEFAULT_WASTE;
export let REGION_BANDS = DEFAULT_REGION_BANDS;
export let GUNSAN_PUBLIC = DEFAULT_GUNSAN_PUBLIC;
export let SURVEY = DEFAULT_SURVEY;
export let PUBLIC_CASES = DEFAULT_PUBLIC_CASES;

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

// Firestore config.refdata 적용 — 없거나 잘못된 값은 기본값으로 되돌린다(재적용 때도 안전).
export function applyRefdataConfig(cfg) {
  if (!isObj(cfg)) return;
  LABOR = isObj(cfg.LABOR) ? cfg.LABOR : DEFAULT_LABOR;
  WASTE = isObj(cfg.WASTE) ? cfg.WASTE : DEFAULT_WASTE;
  REGION_BANDS = isObj(cfg.REGION_BANDS) ? cfg.REGION_BANDS : DEFAULT_REGION_BANDS;
  GUNSAN_PUBLIC = isObj(cfg.GUNSAN_PUBLIC) ? cfg.GUNSAN_PUBLIC : DEFAULT_GUNSAN_PUBLIC;
  SURVEY = isObj(cfg.SURVEY) ? cfg.SURVEY : DEFAULT_SURVEY;
  PUBLIC_CASES = Array.isArray(cfg.PUBLIC_CASES) ? cfg.PUBLIC_CASES : DEFAULT_PUBLIC_CASES;
}

// 지금 살아 있는 값을 그대로 내보낸다(scripts/export-config.mjs 용)
export function refdataData() {
  return { LABOR, WASTE, REGION_BANDS, GUNSAN_PUBLIC, SURVEY, PUBLIC_CASES };
}
