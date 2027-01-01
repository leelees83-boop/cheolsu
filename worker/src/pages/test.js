import { shell } from "./ui.js";

// 관리자용 업종별 견적 테스트 화면 (내부용 · 고객에게 열지 않음)
function main() {
  const KEY = "cbj_admin";
  let token = "";
  try { token = localStorage.getItem(KEY) || ""; } catch (e) {}
  const app = $("#app");

  async function api(path, body) {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify(body || {}),
    });
    if (res.status === 401) throw new Error("관리자 로그인이 필요합니다. '판정서 관리' 메뉴에서 먼저 로그인해 주세요.");
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(d.error || "오류가 났습니다.");
    return d;
  }

  const sel = (opts, val) => {
    const s = el("select");
    for (const o of opts) { const op = el("option", o); op.value = o; s.append(op); }
    s.value = val || opts[0];
    return s;
  };

  const form = el("div", null, "card");
  form.append(el("h1", "업종별 견적 테스트"));
  form.append(el("p", "사진 없이 업종과 조건만 넣어 지금 단가표로 견적이 얼마 나오는지 봅니다. 실제 판정과 같은 계산 엔진을 씁니다.", "muted"));

  const r1 = el("div", null, "row");
  const fType = sel(["식당", "카페", "주점", "소매점", "사무실", "기타"], "식당");
  const fArea = el("input"); fArea.type = "number"; fArea.min = "3"; fArea.max = "200"; fArea.value = "20"; fArea.style.maxWidth = "110px";
  const t1 = el("label"); t1.style.cssText = "display:flex;gap:6px;align-items:center;font-size:14px"; t1.append(el("span", "업종"), fType);
  const t2 = el("label"); t2.style.cssText = "display:flex;gap:6px;align-items:center;font-size:14px"; t2.append(el("span", "평수"), fArea);
  r1.append(t1, t2);

  const r2 = el("div", null, "row"); r2.style.marginTop = "8px";
  const fFloor = sel(["1층", "2층 이상", "지하"], "1층");
  const fElev = sel(["없음", "있음"], "없음");
  const fScope = sel(["철거", "원상복구"], "철거");
  const fScale = sel(["소", "중", "대"], "중");
  const mk = (label, node) => { const l = el("label"); l.style.cssText = "display:flex;gap:6px;align-items:center;font-size:14px"; l.append(el("span", label), node); return l; };
  r2.append(mk("층", fFloor), mk("엘리베이터", fElev), mk("범위", fScope), mk("규모", fScale));

  const go = el("button", "견적 계산", "btn wide"); go.style.marginTop = "12px";
  form.append(r1, r2, go);
  const out = el("div"); out.style.marginTop = "12px";
  form.append(out);
  app.append(form);

  function showResult(d) {
    out.replaceChildren();
    if (d.hold) { out.append(el("p", "계산 보류: " + (d.holdReasons || []).join(" / "), "warn")); return; }
    // 판정서와 같은 모양(A4 한 장 느낌)으로 결과를 보여 준다
    const c = el("div", null, "card");
    c.style.cssText = "border:1px solid rgba(44,71,44,.18);box-shadow:0 8px 24px rgba(44,71,44,.07)";
    const head = el("div", null, "row");
    head.append(el("b", "원상복구 판정서 (테스트)"));
    const sp = el("span"); sp.style.flex = "1";
    head.append(sp, el("span", "테스트 · 저장 안 됨", "badge"));
    c.append(head);
    c.append(el("p", `${d.input.businessType} ${d.input.area}평 · ${d.input.floor} · 승강기 ${d.input.elevator} · ${d.input.scope} · 공정 ${d.items.length}개`, "muted"));
    c.append(el("div", `${won(d.total.low)} ~ ${won(d.total.high)}`, "range"));
    c.append(el("p", `중심값 약 ${won(d.total.center)} · 항목 합계에 상한 버퍼·절삭 반영 · 부가세 별도`, "muted"));
    const t = el("table");
    for (const it of d.items) { const tr = el("tr"); tr.append(el("td", it.name), el("td", `${won(it.low)} ~ ${won(it.high)}`, "amt")); t.append(tr); }
    c.append(t);
    for (const f of d.flags) c.append(el("p", f, "flag"));
    out.append(c);

    // 시장 비교 (관리자만 보는 칸)
    const m = d.market;
    if (m) {
      const mc = el("div", null, "card");
      mc.append(el("h2", "시장 비교 (관리자용)"));
      mc.append(el("p", `평당 중심값 ${m.perPyeong.center}만 원 · 하한 ${m.perPyeong.low} ~ 상한 ${m.perPyeong.high}만 원`, "muted"));
      if (m.band) mc.append(el("p", `${m.bandLabel}: ${m.band[0]}~${m.band[1]}만 원`, "muted"));
      if (m.gunsanPublic) mc.append(el("p", `${m.gunsanLabel}: ${Array.isArray(m.gunsanPublic) ? m.gunsanPublic.join("~") + "만 원" : m.gunsanPublic}`, "muted"));
      if (m.similar?.length) {
        const st = el("table");
        const hd = el("tr"); hd.append(el("th", "유사 사례"), el("th", "평수"), el("th", "금액", "amt")); st.append(hd);
        for (const s of m.similar.slice(0, 4)) {
          const tr = el("tr"); tr.append(el("td", String(s.type || "")), el("td", s.area + "평"), el("td", String(s.amount ?? "-"), "amt")); st.append(tr);
        }
        mc.append(st);
      }
      for (const n of m.notes || []) mc.append(el("p", n, "warn"));
      out.append(mc);
    }
  }

  go.onclick = async () => {
    go.disabled = true;
    try {
      showResult(await api("/api/admin/sim", { businessType: fType.value, area: Number(fArea.value), floor: fFloor.value, elevator: fElev.value, scope: fScope.value, scale: fScale.value }));
    } catch (e) { out.replaceChildren(el("p", e.message, "warn")); }
    go.disabled = false;
  };

  // 일괄 샘플링
  const batchCard = el("div", null, "card");
  batchCard.append(el("h2", "업종별 일괄 샘플"));
  batchCard.append(el("p", "업종 여섯 가지 × 평수 네 가지(10·20·30·50) × 철거·원상복구를 한 번에 계산합니다. 규모는 '중' 기준입니다.", "muted"));
  const bgo = el("button", "일괄 계산", "btn wide");
  const bout = el("div"); bout.style.marginTop = "12px";
  batchCard.append(bgo, bout);
  app.append(batchCard);

  bgo.onclick = async () => {
    bgo.disabled = true; bout.replaceChildren(el("p", "계산 중…", "muted"));
    try {
      const d = await api("/api/admin/sim/batch", {});
      const t = el("table");
      const hd = el("tr"); hd.append(el("th", "업종"), el("th", "평수"), el("th", "범위"), el("th", "예상 범위", "amt"), el("th", "평당", "amt")); t.append(hd);
      let last = "";
      for (const r of d.rows) {
        const tr = el("tr");
        tr.append(el("td", r.businessType === last ? "" : r.businessType), el("td", r.area + "평"), el("td", r.scope), el("td", r.hold ? "보류" : `${r.low} ~ ${r.high}만`, "amt"), el("td", r.perPyeong == null ? "-" : r.perPyeong + "만", "amt"));
        if (r.businessType !== last) { tr.firstChild.style.fontWeight = "700"; tr.firstChild.style.color = "var(--ink)"; }
        last = r.businessType;
        t.append(tr);
      }
      bout.replaceChildren(t);
    } catch (e) { bout.replaceChildren(el("p", e.message, "warn")); }
    bgo.disabled = false;
  };
}

export const testPage = () =>
  shell("업종별 견적 테스트 · 철수 바로 정리",
    `<header class="top"><b>철수 바로 정리 · 업종별 견적 테스트</b><span></span></header><main id="app"></main>`,
    `(${main.toString()})();`);
