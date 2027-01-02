// 인테리어(개업·리모델링) 견적 엔진 — 2026-12-21 대표님 지시로 신설
// 배경: '철수 바로 정리'의 철거·원상복구(/estimate) 옆에
//       철거 후 개업 인테리어 공사 견적을 붙인다. 공간셈(gonggansem.com) 흐름을 따른다.
// 단가: 1팀장(문효진 님) 1차 조사값 (2026-12-21). 등급 D — 실제 견적 쌓이면 교정.
// 단위는 만 원. VAT 별도. 철거·폐기물은 /estimate 쪽에서 따로 낸다.

const DEFAULT_TYPES = ["한식·분식", "카페·디저트", "치킨·호프", "고기·구이", "일식·중식", "주점", "기타"];
const DEFAULT_LEVELS = ["실속", "표준", "고급"];
const DEFAULT_FLOORS = ["1층", "2층 이상", "지하"];

// 평당(py) 단가 — 실속/표준/고급
const DEFAULT_PY_RATES = {
  wall:  { name: "벽·도배·도장",       실속: [2, 3],     표준: [4, 7],     고급: [8, 16],    std: "실제 견적·공개 금액" },
  floor: { name: "바닥(타일·장판·마루)", 실속: [3.5, 7],   표준: [8, 16],    고급: [18, 36],   std: "실제 견적·공개 금액" },
  ceil:  { name: "천장",               실속: [2, 4],     표준: [5, 7],     고급: [8, 10],    std: "공개 금액·업계 추정" },
  elec:  { name: "전기·조명 배선",      실속: [5, 9],     표준: [10, 16],   고급: [17, 23],   std: "실제 견적·공개 금액" },
  wood:  { name: "목공·가벽·몰딩",      실속: [2, 5],     표준: [6, 12],    고급: [13, 25],   std: "공개 금액·업계 추정" },
  clean: { name: "준공 청소",          실속: [0.5, 1],   표준: [0.8, 1.5], 고급: [1.2, 2],   std: "업계 추정" },
};

// 건당 고정 단가 (만 원)
const DEFAULT_EA_RATES = {
  kitchen: { name: "주방설비·후드",   실속: [300, 800],  표준: [500, 1200], 고급: [1000, 2000], std: "실제 견적·업계 추정" },
  bath:    { name: "화장실",         실속: [150, 350],  표준: [250, 600],  고급: [450, 1500],  std: "실제 견적·업계 추정" },
  sign:    { name: "간판·사인",       실속: [100, 250],  표준: [200, 450],  고급: [400, 800],   std: "업계 추정" },
  elec_up: { name: "전기 증설",       실속: [150, 300],  표준: [200, 400],  고급: [300, 600],   std: "업계 추정" },
  duct:    { name: "덕트·배기",       실속: [100, 200],  표준: [150, 350],  고급: [250, 600],   std: "업계 추정(현장 조건)" },
  gas:     { name: "가스 설치",       실속: [50, 100],   표준: [80, 160],   고급: [120, 300],   std: "업계 추정(현장 조건)" },
  facade:  { name: "외부 파사드",      실속: [300, 600],  표준: [500, 900],  고급: [800, 1500],  std: "업계 추정(현장 조건)" },
  counter: { name: "카운터·제작가구",  실속: [100, 250],  표준: [180, 400],  고급: [300, 700],   std: "업계 추정" },
};

// 업종별 기본 포함 공종
const DEFAULT_DEFAULT_ITEMS = {
  "한식·분식":  ["wall", "floor", "ceil", "elec", "kitchen", "duct", "bath", "sign", "clean"],
  "카페·디저트": ["wall", "floor", "ceil", "elec", "wood", "counter", "kitchen", "bath", "sign", "clean"],
  "치킨·호프":  ["wall", "floor", "ceil", "elec", "kitchen", "duct", "sign", "clean"],
  "고기·구이":  ["wall", "floor", "ceil", "elec", "kitchen", "duct", "bath", "sign", "clean"],
  "일식·중식":  ["wall", "floor", "ceil", "elec", "kitchen", "duct", "bath", "wood", "sign", "clean"],
  "주점":      ["wall", "floor", "ceil", "elec", "kitchen", "duct", "wood", "sign", "clean"],
  "기타":      ["wall", "floor", "ceil", "elec", "sign", "clean"],
};

// 현장 조건 → 포함되는 공종 (있음/모름이면 넣고, 모름은 가정 표시)
const DEFAULT_SITE_ITEMS = { duct: "duct", gas: "gas", power: "elec_up", bath: "bath", facade: "facade" };

// 2026-12-22: 이 파일의 단가·업종·기본 공종은 Firestore `config/cheolsu-data`(interior)에서 읽어 덮어쓴다.
// 값이 없거나 읽기에 실패하면 위 기본값(FALLBACK)으로 그대로 동작한다.
export let TYPES = DEFAULT_TYPES;
export let LEVELS = DEFAULT_LEVELS;
export let FLOORS = DEFAULT_FLOORS;
export let PY_RATES = DEFAULT_PY_RATES;
export let EA_RATES = DEFAULT_EA_RATES;
export let DEFAULT_ITEMS = DEFAULT_DEFAULT_ITEMS;
export let SITE_ITEMS = DEFAULT_SITE_ITEMS;

const buildAllItems = (py, ea) => [
  ...Object.entries(py).map(([code, v]) => ({ code, name: v.name, unit: "py", std: v.std })),
  ...Object.entries(ea).map(([code, v]) => ({ code, name: v.name, unit: "ea", std: v.std })),
];
export let ALL_ITEMS = buildAllItems(PY_RATES, EA_RATES);

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

// Firestore config.interior 적용 — 없거나 잘못된 값은 기본값으로 되돌린다(재적용 때도 안전).
export function applyInteriorConfig(cfg) {
  if (!isObj(cfg)) return;
  TYPES = Array.isArray(cfg.TYPES) && cfg.TYPES.length ? cfg.TYPES : DEFAULT_TYPES;
  LEVELS = Array.isArray(cfg.LEVELS) && cfg.LEVELS.length ? cfg.LEVELS : DEFAULT_LEVELS;
  FLOORS = Array.isArray(cfg.FLOORS) && cfg.FLOORS.length ? cfg.FLOORS : DEFAULT_FLOORS;
  PY_RATES = isObj(cfg.PY_RATES) ? cfg.PY_RATES : DEFAULT_PY_RATES;
  EA_RATES = isObj(cfg.EA_RATES) ? cfg.EA_RATES : DEFAULT_EA_RATES;
  DEFAULT_ITEMS = isObj(cfg.DEFAULT_ITEMS) ? cfg.DEFAULT_ITEMS : DEFAULT_DEFAULT_ITEMS;
  SITE_ITEMS = isObj(cfg.SITE_ITEMS) ? cfg.SITE_ITEMS : DEFAULT_SITE_ITEMS;
  ALL_ITEMS = buildAllItems(PY_RATES, EA_RATES);
}

// 지금 살아 있는 값을 그대로 내보낸다(scripts/export-config.mjs 용)
export function interiorData() {
  return { TYPES, LEVELS, FLOORS, PY_RATES, EA_RATES, DEFAULT_ITEMS, SITE_ITEMS };
}

const round = (v) => Math.round(v / 10) * 10;
const num = (v, d) => { const x = Number(v); return Number.isFinite(x) && x > 0 ? Math.round(x) : d; };

export function interiorQuote(input = {}) {
  const type = TYPES.includes(input.type) ? input.type : "한식·분식";
  const area = Math.min(300, Math.max(3, num(input.area, 20)));
  const level = LEVELS.includes(input.level) ? input.level : "표준";
  const floor = FLOORS.includes(input.floor) ? input.floor : "1층";

  // 고객이 고른 공종이 있으면 그걸, 없으면 업종 기본
  let codes = Array.isArray(input.items) && input.items.length
    ? ALL_ITEMS.map((i) => i.code).filter((c) => input.items.includes(c))
    : (DEFAULT_ITEMS[type] || DEFAULT_ITEMS.기타).slice();

  // 현장 조건: 있음/모름이면 포함, 없음이면 빠짐 (단, 사용자가 직접 뺀 건 존중)
  // 2027-01-02 대표님 결정("고른 것만 넣어"): 고객이 06에서 공종을 직접 골랐으면 고른 것만 넣고,
  // 현장 조건 '모름'은 (가정) 표시만 한다. 고른 게 없을 때만 예전처럼 현장 조건으로 넣고 뺀다.
  const picked = Array.isArray(input.items) && input.items.length > 0;
  const site = input.site || {};
  const assumed = [];
  for (const [key, code] of Object.entries(SITE_ITEMS)) {
    const state = site[key];
    if (picked) { if (state === "모름") assumed.push(code); continue; }
    if (state === "있음" || state === "모름") {
      if (!codes.includes(code)) codes.push(code);
      if (state === "모름") assumed.push(code);
    }
    if (state === "없음") codes = codes.filter((c) => c !== code);
  }

  const floorAdd = floor === "1층" ? 0 : 0.08;
  const rows = [];
  let low = 0, high = 0;
  for (const code of codes) {
    const py = PY_RATES[code];
    const ea = EA_RATES[code];
    const src = py || ea;
    if (!src) continue;
    const band = src[level] || src.표준;
    if (py) {
      const l = round(band[0] * area), h = round(band[1] * area);
      rows.push({ code, name: py.name, spec: `${area}평 × ${band[0]}~${band[1]}만/평`, low: l, high: h, unit: "py", assumed: assumed.includes(code) });
      low += l; high += h;
    } else {
      const l = round(band[0]), h = round(band[1]);
      rows.push({ code, name: ea.name, spec: `건당 ${band[0]}~${band[1]}만`, low: l, high: h, unit: "ea", assumed: assumed.includes(code) });
      low += l; high += h;
    }
  }

  // 층수 가산 (자재 운반·양중)
  const beforeFloor = { low, high };
  if (floorAdd) { low = round(low * (1 + floorAdd)); high = round(high * (1 + floorAdd)); }

  return {
    ok: true,
    input: { type, area, level, floor, site },
    rows,
    totals: {
      low, high,
      perPyeongLow: Math.round((low / area) * 10) / 10,
      perPyeongHigh: Math.round((high / area) * 10) / 10,
      floorAdd,
      beforeFloor,
    },
    notIncluded: ["철거·폐기물·원상복구(별도 계산기에서)", "테이블·의자 등 집기", "냉난방기(대수·용량에 따라)", "소방·인허가·보증금", "자재 등급 업그레이드", "부가세"],
    notes: [
      "금액은 실제 상업공간 시공 견적·공개 금액·업계 추정 단가를 섞은 참고 범위입니다(등급 D).",
      "실측과 자재 선택 후 확정됩니다. 철거는 현장 확인 후 별도 견적입니다.",
      "현장 항목이 '모름'이면 표준값으로 계산했고, 견적서에 '가정한 값'으로 표시됩니다.",
    ],
    grade: "D",
  };
}
