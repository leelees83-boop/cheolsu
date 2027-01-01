// 견적서 만들기: 판정 항목을 분야별로 묶고, 합계(항목 합계 → 조정 → 견적 금액)를 함께 낸다.
// 판정 총액의 상한에는 50% 절삭(RULES.totalCut)이 들어가 있어 항목 상한 합계보다 작다.
// 줄 단가는 실제 단가 범위 그대로 두고, 차이는 맨 끝 '조정(상한 협의 반영)' 한 줄로 보여 준다.
// 그래서 (1) 두 견적서의 항목·단가·금액이 서로 같고 (2) 항목 합계 + 조정 = 견적 금액이 정확히 맞는다.
import { RATES } from "./rates.js";

export const CATS = [
  { key: "demo", label: "철거", codes: ["demo_interior"] },
  { key: "floor", label: "바닥", codes: ["demo_floor"] },
  { key: "kitchen", label: "주방설비", codes: ["kitchen"] },
  { key: "restroom", label: "화장실", codes: ["restroom"] },
  { key: "sign", label: "간판", codes: ["sign"] },
  { key: "utility", label: "전기·설비", codes: ["utility"] },
  { key: "waste", label: "폐기물", codes: ["waste"] },
  { key: "cleaning", label: "청소", codes: ["cleaning"] },
  { key: "restore", label: "마감복구", codes: ["finish_restore"] },
];
const ETC = { key: "etc", label: "기타", codes: [] };

export const catOf = (code) => CATS.find((c) => c.codes.includes(code)) || ETC;

const round10 = (v) => Math.round(Number(v) / 10) * 10;
const rate1 = (v) => {
  const x = Math.round(Number(v) * 10) / 10;
  return Number.isInteger(x) ? String(x) : x.toFixed(1);
};
const man = (v) => Number(v || 0).toLocaleString("ko-KR");
const signed = (v) => (v > 0 ? "+" : v < 0 ? "−" : "±") + man(Math.abs(v));

/**
 * items(만 원 단위 항목) → 분야별 묶음 + 합계
 * total 을 주면(고객용) 그 총액에 맞추는 '조정' 줄을 낸다. 주지 않으면(업체용) 항목 합계 그대로.
 */
export function buildQuote(items, meta = {}, total = null) {
  const area = Number(meta.area) || 0;
  const list = (Array.isArray(items) ? items : []).filter((i) => i && i.name).slice(0, 40);

  const lines = list.map((i) => {
    const code = String(i.code || "custom").slice(0, 40);
    const perPy = RATES[code]?.unit === "per_pyeong" && area > 0;
    const lo = round10(Math.max(0, Number(i.low) || 0));
    const hi = Math.max(lo, round10(Math.max(0, Number(i.high) || 0)));
    return {
      code, name: String(i.name).slice(0, 60), cat: catOf(code).key, perPy,
      qty: perPy ? area : 1, qtyText: perPy ? `${area}평` : "1식",
      evidence: String(i.evidence || "").slice(0, 200),
      low: lo, high: hi,
      unitText: perPy ? `평당 ${rate1(lo / area)} ~ ${rate1(hi / area)}만 원` : "일괄(1식)",
      lowText: `${man(lo)}만 원`, highText: `${man(hi)}만 원`,
      amountText: lo === hi ? `${man(lo)}만 원` : `${man(lo)} ~ ${man(hi)}만 원`,
    };
  });

  const order = [...CATS, ETC].map((c) => c.key);
  const groups = [];
  for (const key of order) {
    const sub = lines.filter((l) => l.cat === key);
    if (!sub.length) continue;
    const lo = sub.reduce((s, l) => s + l.low, 0);
    const hi = sub.reduce((s, l) => s + l.high, 0);
    groups.push({
      key, label: catOf(sub[0].code).label, lines: sub, low: lo, high: hi,
      lowText: `${man(lo)}만 원`, highText: `${man(hi)}만 원`,
      amountText: lo === hi ? `${man(lo)}만 원` : `${man(lo)} ~ ${man(hi)}만 원`,
    });
  }

  const sum = {
    low: lines.reduce((s, l) => s + l.low, 0),
    high: lines.reduce((s, l) => s + l.high, 0),
  };
  sum.lowText = `${man(sum.low)}만 원`;
  sum.highText = `${man(sum.high)}만 원`;
  sum.amountText = `${man(sum.low)} ~ ${man(sum.high)}만 원`;

  let quoteTotal = { low: sum.low, high: sum.high, center: round10((sum.low + sum.high) / 2) };
  let adjust = null;
  if (total && Number(total.low) > 0 && Number(total.high) > 0) {
    quoteTotal = { low: round10(total.low), high: round10(total.high), center: round10(total.center || (Number(total.low) + Number(total.high)) / 2) };
    const dLow = quoteTotal.low - sum.low;
    const dHigh = quoteTotal.high - sum.high;
    if (dLow || dHigh) {
      const parts = [];
      if (dLow) parts.push(`하한 ${signed(dLow)}만 원`);
      if (dHigh) parts.push(`상한 ${signed(dHigh)}만 원`);
      adjust = { low: dLow, high: dHigh, text: parts.join(" · ") };
    }
  }
  return { groups, sum, adjust, total: quoteTotal };
}
