// Firestore 설정 문서(config/cheolsu-data) → 단가·참고자료 모듈에 적용
// · 서버(서비스 계정 env.FIREBASE_SA)로만 읽는다. 클라이언트 읽기는 규칙의 기본 거부로 막혀 있다.
// · 성공하면 1시간 메모리 캐시, 실패·문서 없음은 60초 뒤 재시도.
// · 읽기 실패·문서 없음이면 각 모듈에 박힌 기본값(FALLBACK) 그대로 동작한다.
// · 지금 쓰는 원본 상수는 scripts/export-config.mjs → config/cheolsu-data.json 으로 뽑는다.
import { fsGetDoc } from "./fstore.js";
import { RULES, applyRatesConfig, ratesData } from "./rates.js";
import { applyRefdataConfig, refdataData } from "./refdata.js";
import { applyInteriorConfig, interiorData } from "./interior.js";
import { applySimConfig, simData } from "./sim.js";
import { applyQuickConfig, quickData } from "./quick.js";
import { rebuildPrompt } from "./prompt.js";
import { syncTotalCut } from "./calc.js";

export const CONFIG_COLLECTION = "config";
export const CONFIG_DOC_ID = "cheolsu-data";
export const CONFIG_DOC_PATH = CONFIG_COLLECTION + "/" + CONFIG_DOC_ID;
export const CONFIG_VERSION = 1;

const TTL_OK_MS = 60 * 60 * 1000;   // 성공: 1시간 캐시
const TTL_FAIL_MS = 60 * 1000;      // 실패·문서 없음: 60초 뒤 재시도

let cache = { at: 0, ok: false, data: null, inflight: null };
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

// config 문서 하나(전체 map)를 지금 쓰는 코드에 적용한다.
export function applyConfigObject(doc) {
  if (!isObj(doc)) return false;
  if (isObj(doc.rates)) {
    const prevCut = RULES.totalCut;
    applyRatesConfig(doc.rates);
    syncTotalCut(prevCut, RULES.totalCut); // 관리자 값으로 바꾼 적 있을 때는 건드리지 않음
    rebuildPrompt();                        // SYSTEM_PROMPT·ASSESS_TOOL 안의 항목 코드 목록 갱신
  }
  if (isObj(doc.refdata)) applyRefdataConfig(doc.refdata);
  if (isObj(doc.interior)) applyInteriorConfig(doc.interior);
  if (isObj(doc.sim)) applySimConfig(doc.sim);
  if (isObj(doc.quick)) applyQuickConfig(doc.quick);
  return true;
}

// 지금 살아 있는 상수 전체를 config 문서 모양으로 묶는다(export-config 스크립트·비교용).
export function buildConfigDoc() {
  return {
    version: CONFIG_VERSION,
    rates: ratesData(),
    refdata: refdataData(),
    interior: interiorData(),
    sim: simData(),
    quick: quickData(),
  };
}

// 요청마다 부른다. 캐시가 살아 있으면 즉시 반환, 아니면 Firestore에서 읽는다.
export async function loadConfig(env) {
  if (!env || !env.FIREBASE_SA) return { applied: false, reason: "no_firebase_sa" };
  const now = Date.now();
  if (cache.at && now - cache.at < (cache.ok ? TTL_OK_MS : TTL_FAIL_MS)) {
    return { applied: cache.ok, cached: true };
  }
  if (cache.inflight) return cache.inflight;
  cache.inflight = (async () => {
    try {
      const doc = await fsGetDoc(env, CONFIG_DOC_PATH);
      if (doc) {
        applyConfigObject(doc);
        cache = { at: Date.now(), ok: true, data: doc, inflight: null };
        return { applied: true, cached: false };
      }
      cache = { at: Date.now(), ok: false, data: null, inflight: null };
      return { applied: false, reason: "not_found" };
    } catch (e) {
      cache = { at: Date.now(), ok: false, data: null, inflight: null };
      return { applied: false, reason: "error" };
    }
  })();
  return cache.inflight;
}

// 시험용: 캐시 비우기
export function resetConfigCache() {
  cache = { at: 0, ok: false, data: null, inflight: null };
}
