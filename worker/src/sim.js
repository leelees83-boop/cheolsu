// 업종별 견적 테스트(내부용) — 사진·AI 없이 업종과 조건만으로 판정 엔진을 돌려 본다.
// 실제 판정과 같은 computeEstimate·summarize·marketCheck 를 쓰므로, 단가·절삭·버퍼가 그대로 반영된다.
import { computeEstimate, marketCheck } from "./calc.js";

// 업종별 전형 공정 구성 (테스트용 가정 · 2026-12-20 지시로 만든 샘플 세트)
// 실제 접수 사진에서 AI가 판정하는 항목을 업종 평균 구성으로 흉내 낸다.
const DEFAULT_INDUSTRY_SETS = {
  식당: ["demo_interior", "demo_floor", "kitchen", "restroom", "sign", "utility"],
  주점: ["demo_interior", "demo_floor", "kitchen", "restroom", "sign", "utility"],
  카페: ["demo_interior", "demo_floor", "kitchen", "restroom", "sign", "utility"],
  소매점: ["demo_interior", "demo_floor", "restroom", "sign", "utility"],
  사무실: ["demo_interior", "demo_floor", "restroom", "utility"],
  "미용실": ["demo_interior", "demo_floor", "plumbing", "sign", "utility"],
  "학원": ["demo_interior", "demo_floor", "furniture", "sign", "utility"],
  "의원·약국": ["demo_interior", "demo_floor", "restroom", "plumbing", "sign", "utility"],
  "창고·공장": ["demo_interior", "demo_floor", "rack", "sign", "utility"],
  기타: ["demo_interior", "demo_floor", "utility"],
};

const DEFAULT_SCOPES = ["철거", "원상복구"];
const DEFAULT_SCALES = ["소", "중", "대"];

// 업종마다 고정 항목(주방·화장실 등)의 기본 규모를 다르게 잡는다.
const DEFAULT_FIXED_SCALE = {
  식당: { kitchen: "중", restroom: "중", sign: "중", utility: "중" },
  주점: { kitchen: "중", restroom: "소", sign: "중", utility: "중" },
  카페: { kitchen: "소", restroom: "소", sign: "중", utility: "중" },
  소매점: { restroom: "소", sign: "중", utility: "중" },
  사무실: { restroom: "중", utility: "중" },
  "미용실": { plumbing: "소", sign: "중", utility: "중" },
  "학원": { furniture: "중", sign: "중", utility: "중" },
  "의원·약국": { restroom: "소", plumbing: "중", sign: "중", utility: "중" },
  "창고·공장": { rack: "대", sign: "중", utility: "대" },
};

// 2026-12-22: 이 파일의 업종별 구성·규모는 Firestore `config/cheolsu-data`(sim)에서 읽어 덮어쓴다.
// 값이 없거나 읽기에 실패하면 위 기본값(FALLBACK)으로 그대로 동작한다.
export let INDUSTRY_SETS = DEFAULT_INDUSTRY_SETS;
export let INDUSTRIES = Object.keys(DEFAULT_INDUSTRY_SETS);
export let SCOPES = DEFAULT_SCOPES;
export let SCALES = DEFAULT_SCALES;
export let FIXED_SCALE = DEFAULT_FIXED_SCALE;

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

// Firestore config.sim 적용 — 없거나 잘못된 값은 기본값으로 되돌린다(재적용 때도 안전).
export function applySimConfig(cfg) {
  if (!isObj(cfg)) return;
  INDUSTRY_SETS = isObj(cfg.INDUSTRY_SETS) && Object.keys(cfg.INDUSTRY_SETS).length ? cfg.INDUSTRY_SETS : DEFAULT_INDUSTRY_SETS;
  INDUSTRIES = Array.isArray(cfg.INDUSTRIES) && cfg.INDUSTRIES.length ? cfg.INDUSTRIES : Object.keys(INDUSTRY_SETS);
  SCOPES = Array.isArray(cfg.SCOPES) && cfg.SCOPES.length ? cfg.SCOPES : DEFAULT_SCOPES;
  SCALES = Array.isArray(cfg.SCALES) && cfg.SCALES.length ? cfg.SCALES : DEFAULT_SCALES;
  FIXED_SCALE = isObj(cfg.FIXED_SCALE) ? cfg.FIXED_SCALE : DEFAULT_FIXED_SCALE;
}

// 지금 살아 있는 값을 그대로 내보낸다(scripts/export-config.mjs 용)
export function simData() {
  return { INDUSTRY_SETS, INDUSTRIES, SCOPES, SCALES, FIXED_SCALE };
}

const num = (v, d) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : d;
};

export function simulate(input = {}) {
  const businessType = INDUSTRIES.includes(input.businessType) ? input.businessType : "식당";
  const area = num(input.area, 20);
  const scope = input.scope === "원상복구" ? "원상복구" : "철거";
  const scale = SCALES.includes(input.scale) ? input.scale : "중";
  const floor = input.floor === "2층 이상" || input.floor === "지하" ? input.floor : "1층";
  const elevator = input.elevator === "있음" ? "있음" : "없음";

  const base = FIXED_SCALE[businessType] || {};
  const codes = INDUSTRY_SETS[businessType];
  const assessment = {
    business_type_detected: businessType,
    photo_check: { usable_count: 5, missing_views: [] },
    items: codes.map((code) => ({
      code,
      present: true,
      scale: base[code] === "소" && scale === "대" ? "중" : scale,
      confidence: "중간",
      evidence: "업종 기본 구성(테스트)",
    })),
    risks: [],
    unverified: [],
  };
  const meta = { businessType, area, floor, elevator, scope };
  const est = computeEstimate(assessment, meta);
  const market = est.hold ? null : marketCheck(est.total, meta);
  return {
    input: meta,
    hold: est.hold,
    holdReasons: est.holdReasons || [],
    items: est.items || [],
    total: est.total,
    flags: est.flags || [],
    market,
  };
}

// 일괄 샘플링: 업종 × 평수 × 범위를 한 표로
export function batchSample(areas = [10, 20, 30, 50], scopes = SCOPES) {
  const rows = [];
  for (const businessType of INDUSTRIES) {
    for (const area of areas) {
      for (const scope of scopes) {
        const r = simulate({ businessType, area, scope, scale: "중" });
        rows.push({
          businessType, area, scope,
          low: r.total?.low ?? null,
          high: r.total?.high ?? null,
          center: r.total?.center ?? null,
          perPyeong: r.market?.perPyeong?.center ?? null,
          hold: r.hold,
        });
      }
    }
  }
  return rows;
}
