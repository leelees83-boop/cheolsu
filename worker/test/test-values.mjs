// 판정서 평수별 평당 단가 보정 기대값 검사 — node worker/test/test-values.mjs
import { calibrateArea, stabilize, marketCheck, computeEstimate, setUpperCut, summarize } from "../src/calc.js";
import { applyRatesConfig, RULES } from "../src/rates.js";

let fail = 0;
const eq = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fail++;
  console.log((ok ? "PASS " : "FAIL ") + name + " → " + JSON.stringify(got) + (ok ? "" : " (기대 " + JSON.stringify(want) + ")"));
};
const cal = (area) => calibrateArea({ low: 0, high: 0 }, { area }).total;

setUpperCut(50);
eq("20평 절삭 50%", cal(20), { low: 120, high: 280, center: 200 });
eq("30평 절삭 50%", cal(30), { low: 180, high: 420, center: 300 });
eq("10평", cal(10), { low: 110, high: 250, center: 180 });
eq("60평", cal(60), { low: 230, high: 550, center: 390 });
setUpperCut(70);
eq("30평 절삭 70%", cal(30), { low: 180, high: 370, center: 280 });
setUpperCut(30);
eq("30평 절삭 30%", cal(30), { low: 180, high: 470, center: 330 });
setUpperCut(50);

// 시장 밴드: 20평 → 6~16
const m = marketCheck({ low: 120, high: 280, center: 200 }, { area: 20, scope: "철거" });
eq("20평 시장 밴드", m.band, [6, 16]);
eq("20평 calib", m.calib, { perPyeong: 10, maxArea: 30 });

// 판정서 전체 흐름 (computeEstimate): 20평 식당 철거
const assessment = {
  photo_check: { usable_count: 6 },
  items: [
    { code: "demo_interior", present: true, scale: "중", confidence: "중간" },
    { code: "kitchen", present: true, scale: "중", confidence: "중간" },
    { code: "sign", present: true, scale: "중", confidence: "중간" },
  ],
};
const est = computeEstimate(assessment, { area: 20, scope: "철거", businessType: "식당" });
eq("20평 판정서 총액", est.total, { low: 120, high: 280, center: 200 });

// /estimate(quick.js)용: areaCalib:false 면 기존 전북 밴드 방식 그대로
const s = summarize([{ low: 100, high: 300 }], { area: 20 });
const q = stabilize([{ low: 100, high: 300 }], s.total, { area: 20, scope: "철거" }, { areaCalib: false });
eq("areaCalib:false 는 보정 안 함", q.notes.some((n) => n.includes("평수 구간")), false);

// 설정에 보정표가 잘못 들어와도 기본값 사용
applyRatesConfig({ RULES: { areaCalib: "bad", areaCalibBandMul: [2, 1] } });
eq("잘못된 설정 → 기본 보정표", RULES.areaCalib.length, 5);
eq("잘못된 밴드 배수 → 기본값", RULES.areaCalibBandMul, [0.6, 1.6]);
eq("설정 후 20평", cal(20), { low: 120, high: 280, center: 200 });

console.log(fail ? `\n${fail}건 실패` : "\n전부 통과");
process.exit(fail ? 1 : 0);
