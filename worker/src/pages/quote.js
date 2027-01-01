// 고객용 견적서 (/q/<token>) — 업체 이름·원가·마진·내부 메모·다른 업체 응답은 넣지 않는다.
import { shell, QUOTE_CSS } from "./ui.js";

function main() {
  const token = location.pathname.split("/").pop();
  const app = $("#app");
  const man = (v) => Number(v || 0).toLocaleString("ko-KR");
  const day = (v) => (v ? new Date(v).toLocaleDateString("ko-KR") : "-");
  const fld = (v) => {
    const s = document.createElement("span");
    if (v) { s.textContent = v; } else { s.className = "blank"; s.textContent = "\u00a0"; }
    return s;
  };

  fetch("/api/q/" + token).then(async (res) => {
    if (!res.ok) { app.replaceChildren(el("p", "견적서를 찾을 수 없거나 아직 발급 전입니다. 판정서가 확정되면 견적서가 만들어집니다.", "warn")); return; }
    const d = await res.json();
    const B = d.business || {};
    const m = d.meta || {};
    const t = d.total || { low: 0, high: 0, center: 0 };

    app.replaceChildren();

    const sheet = el("div", null, "card paper");

    // 머리: 상호 · 견적번호 · 견적일
    const head = el("div", null, "qhead");
    const hl = el("div");
    hl.append(el("h1", "견 적 서"), el("div", B.name || "철수 바로 정리", "brand"));
    if (B.tagline) hl.append(el("div", B.tagline, "muted"));
    const hr = el("div", null, "qno");
    hr.append(el("span", "견적번호"), el("b", d.no || "-"), el("span", "견적일 " + day(d.issuedAt)));
    head.append(hl, hr);
    sheet.append(head);

    // 공급자(사업자) 정보 — 확인 안 된 칸은 빈 줄로 둔다
    const biz = el("div", null, "qbiz");
    const b1 = el("div");
    b1.append(el("b", B.name || "철수 바로 정리"), el("span", "   대표 "), fld(B.owner));
    biz.append(b1);
    const b2 = el("div");
    b2.append(el("span", "사업자등록번호 "), fld(B.regNo), el("span", "   주소 "), fld(B.address));
    biz.append(b2);
    const b3 = el("div");
    b3.append(el("span", "연락처 "), fld(B.phone));
    biz.append(b3);
    sheet.append(biz);

    // 현장 정보 (고객 이름은 본인 것이므로 표시)
    const site = el("div");
    site.append(el("p", `${m.businessType || "상가"} ${m.area || "-"}평`, "qsite"));
    const spec = [m.floor, m.elevator ? `승강기 ${m.elevator}` : "", d.scope === "원상복구" ? "원상복구(마감까지)" : "철거"];
    const sp = el("p", spec.filter(Boolean).join(" · "), "muted");
    sp.style.margin = "0 0 4px";
    site.append(sp);
    if (d.customerName) site.append(el("p", `수신 ${d.customerName}`, "muted"));
    sheet.append(site);

    // 분야별 내역
    const groups = d.groups || [];
    if (!groups.length) sheet.append(el("p", "견적 항목이 없습니다.", "warn"));
    groups.forEach((g) => {
      const sec = el("div", null, "qsec");
      const sh = el("div", null, "qsec-h");
      sh.append(el("b", g.label));
      if (g.lines.length > 1) sh.append(el("span", `${man(g.low)} ~ ${man(g.high)}만 원`));
      sec.append(sh);
      g.lines.forEach((l) => {
        const row = el("div", null, "qline");
        const left = el("div", null, "q-l");
        left.append(el("b", l.name));
        const spec2 = l.perPy ? `수량 ${l.qtyText} · ${l.unitText}` : `수량 ${l.qtyText} · 일괄`;
        left.append(el("span", spec2, "q-spec"));
        const right = el("div", null, "q-a");
        right.append(el("span", `${man(l.low)} ~ ${man(l.high)}`), el("span", "만 원", "u"));
        row.append(left, right);
        sec.append(row);
      });
      sheet.append(sec);
    });

    // 합계: 항목 합계 → 조정 → 견적 금액
    const sums = el("div", null, "qsum");
    if (d.sum) {
      const rs = el("div", null, "qs-row");
      rs.append(el("span", "항목 합계"), el("span", `${man(d.sum.low)} ~ ${man(d.sum.high)}만 원`));
      sums.append(rs);
    }
    if (d.adjust) {
      const ra = el("div", null, "qs-row");
      ra.append(el("span", "조정 (상한 협의 반영)"), el("span", d.adjust.text));
      sums.append(ra);
    }
    sheet.append(sums);

    const tot = el("div", null, "q-tot");
    const tl = el("div");
    tl.append(el("b", "견적 금액 (부가세 별도)"));
    tl.append(el("span", "수량·단가는 평당 기준이며 반올림 값입니다.", "q-spec"));
    const ta = el("div", null, "amt");
    ta.textContent = `${man(t.low)} ~ ${man(t.high)}만 원`;
    ta.append(el("span", `중심값 약 ${man(t.center)}만 원`, "sub"));
    tot.append(tl, ta);
    sheet.append(tot);

    // 안내 문구 (판정서와 같은 것만)
    (d.flags || []).forEach((x) => sheet.append(el("p", x, "flag")));
    if (d.note) {
      const n = el("div");
      n.style.marginTop = "10px";
      n.append(el("b", "담당자 의견"), el("p", d.note));
      sheet.append(n);
    }
    const terms = el("ul", null, "qterms");
    (d.terms || []).forEach((x) => terms.append(el("li", "· " + x)));
    if (B.fine) terms.append(el("li", "· " + B.fine));
    sheet.append(terms);

    app.append(sheet);

    // 인쇄·PDF (화면에서만 보인다)
    const bar = el("div", null, "card no-print");
    bar.append(el("p", "이 견적서를 인쇄하거나 PDF로 저장할 수 있습니다. A4 한 장으로 나옵니다.", "muted"));
    const row = el("div", null, "row");
    row.style.marginTop = "8px";
    const pb = el("button", "인쇄 / PDF 저장", "btn");
    pb.onclick = () => window.print();
    row.append(pb);
    if (d.phone) {
      const a = el("a", "전화 문의 " + d.phone, "btn line");
      a.href = "tel:" + String(d.phone).replace(/[^0-9]/g, "");
      row.append(a);
    }
    bar.append(row);
    app.append(bar);
  }).catch(() => app.replaceChildren(el("p", "불러오지 못했습니다. 잠시 후 다시 열어 주세요.", "warn")));
}

export const quotePage = () =>
  shell("원상복구 견적서 · 철수 바로 정리",
    `<header class="top"><b>철수 바로 정리</b><span>견적서</span></header><main id="app"><p class="muted">불러오는 중…</p></main>`,
    `(${main.toString()})();`, QUOTE_CSS);
