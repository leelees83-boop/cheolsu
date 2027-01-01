// 원가 계산: 원가 = Σ(인원 × 일수 × 일당) + Σ(폐기물 톤 × 톤당 단가) + 운반비 + 경비
//            판매가 = 원가 ÷ (1 − 목표 매출총이익률)
// 관리자 화면에서도 같은 함수를 쓴다 (toString 으로 주입). 바깥 변수를 쓰지 말 것.
export function costCalc(input, LABOR, WASTE) {
  const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const labor = (input.labor || []).map((r) => {
    const daily = n(r.daily) || LABOR[r.role] || 0;
    return { role: r.role, people: n(r.people), days: n(r.days), daily, amount: n(r.people) * n(r.days) * daily };
  });
  const waste = (input.waste || []).map((r) => {
    const perTon = n(r.perTon) || WASTE[r.type] || 0;
    return { type: r.type, tons: n(r.tons), perTon, amount: n(r.tons) * perTon };
  });
  const laborWon = labor.reduce((s, r) => s + r.amount, 0);
  const wasteWon = waste.reduce((s, r) => s + r.amount, 0);
  const transportWon = n(input.transport) * 10000; // 입력은 만 원
  const expenseWon = n(input.expenses) * 10000;
  const costWon = laborWon + wasteWon + transportWon + expenseWon;
  const margin = n(input.marginRate) / 100;
  const priceWon = margin > 0 && margin < 0.9 ? costWon / (1 - margin) : null;
  const man = (w) => Math.round(w / 10000);
  return { labor, waste, laborMan: man(laborWon), wasteMan: man(wasteWon), costMan: man(costWon), priceMan: priceWon == null ? null : man(priceWon), marginRate: n(input.marginRate) };
}
