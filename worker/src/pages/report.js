import { shell } from "./ui.js";

function main() {
  const token = location.pathname.split("/").pop();
  const app = $("#app");
  fetch("/api/r/" + token).then(async (res) => {
    if (!res.ok) { app.replaceChildren(el("p", "판정서를 찾을 수 없거나 아직 준비 중입니다.", "warn")); return; }
    const d = await res.json(); const f = d.final;
    app.replaceChildren();
    const c = el("div", null, "card");
    c.append(el("p", `원상복구 판정서 · 군산 · ${d.meta.businessType} ${d.meta.area}평 · ${f.scope === "원상복구" ? "원상복구(마감까지)" : "철거"}`, "muted"));
    c.append(el("div", `${won(f.total.low)} ~ ${won(f.total.high)}`, "range"));
    c.append(el("p", `중심값 약 ${won(f.total.center)} · 상한 절삭 반영 · 부가세 별도`, "muted"));
    const t = el("table");
    f.items.forEach((it) => { const tr = el("tr"); tr.append(el("td", it.name), el("td", `${won(it.low)} ~ ${won(it.high)}`, "amt")); t.append(tr); });
    c.append(t);
    f.flags.forEach((x) => c.append(el("p", x, "flag")));
    if (f.unverified?.length) { const h = el("h2", "사진으로 확인하지 못한 부분"); h.style.marginTop = "16px"; c.append(h, el("p", "현장 확인 때 금액이 달라질 수 있습니다.", "muted")); f.unverified.forEach((x) => c.append(el("p", "· " + x))); }
    if (f.note) { const h = el("h2", "담당자 의견"); h.style.marginTop = "16px"; c.append(h, el("p", f.note)); }
    if (f.confirmedBy?.length) c.append(el("p", `시공 업체 ${f.confirmedBy.length}곳의 확인을 거친 금액입니다.`, "muted"));
    c.append(el("p", `판정번호 ${d.id} · ${new Date(f.finalizedAt).toLocaleDateString("ko-KR")}`, "muted"));
    if (d.photoCount) {
      const ph = el("div", null, "photos");
      for (let i = 0; i < Math.min(d.photoCount, 6); i++) {
        const im = document.createElement("img");
        im.src = location.origin + "/api/r/" + token + "/photo/" + i;
        im.alt = "접수 사진 " + (i + 1);
        im.loading = "lazy";
        ph.append(im);
      }
      const hp = el("h2", "올려 주신 사진"); hp.style.marginTop = "16px";
      c.append(hp, ph);
    }
    {
      const bx = el("div", null, "card");
      bx.style.cssText = "margin:16px 0 0;border:1.5px solid #2C472C;background:#F7F3E8";
      bx.append(el("h2", "이 사진 그대로, 두 갈래로 견적"));
      bx.append(el("p", "올려 주신 사진에서 읽은 업종·평수·층을 그대로 가져갑니다. 골라서 이어가세요.", "muted"));
      const cut = el("a", "철거·정리 견적 보기", "btn wide");
      cut.href = location.origin + "/estimate?" + new URLSearchParams({ t: d.meta.businessType || "기타", a: String(d.meta.area || 20), fl: d.meta.floor || "1층", el: d.meta.elevator || "없음", sc: d.meta.scope || "철거" }).toString();
      cut.style.marginTop = "10px";
      const itr = el("a", "인테리어 견적 받기", "btn wide line");
      itr.href = location.origin + "/interior?from=" + token;
      itr.style.marginTop = "8px";
      bx.append(cut, itr);
      c.append(bx);
    }
    if (d.quoteToken) {
      const q = el("a", "견적서 보기 · 인쇄/PDF" + (d.quoteNo ? ` (${d.quoteNo})` : ""), "btn wide no-print");
      q.href = location.origin + "/q/" + d.quoteToken;
      q.style.marginTop = "10px";
      c.append(q);
    }
    c.append(el("p", "이 판정서는 사진을 보고 낸 예상 범위이며 견적이나 계약이 아닙니다. 정확한 금액은 현장 확인 뒤 정해집니다.", "muted"));
    if (d.phone) { const a = el("a", "현장 확인 요청하기 · " + d.phone, "btn wide"); a.href = "tel:" + d.phone.replace(/[^0-9]/g, ""); a.style.marginTop = "8px"; c.append(a); }
    app.append(c);
  });
}

export const reportPage = () =>
  shell("원상복구 판정서 · 철수 바로 정리", `<header class="top"><b>철수 바로 정리</b></header><main id="app"><p class="muted">불러오는 중…</p></main>`, `(${main.toString()})();`);
