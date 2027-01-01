// 업체용 견적서 (/c/<token>) — 고객 이름·휴대폰 번호, 다른 업체 응답, 원가는 넣지 않는다.
// 각 줄에서 맞음 / 금액 수정 / 시공 불가 / 빼기를 고를 수 있고, 그 값으로 소계·합계가 바로 바뀐다.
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
  const ACTIONS = [["ok", "맞음"], ["edit", "금액 수정"], ["no", "시공 불가"], ["exclude", "빼기"]];

  async function load() {
    const res = await fetch("/api/c/" + token);
    if (!res.ok) { app.replaceChildren(el("p", "링크가 맞지 않거나 기간이 지났습니다.", "warn")); return; }
    const d = await res.json();
    const B = d.business || {};
    const m = d.meta || {};
    const groups = d.groups || [];
    const state = {};

    app.replaceChildren();

    // ── 견적서 본문 (인쇄 대상)
    const sheet = el("div", null, "card paper");
    const head = el("div", null, "qhead");
    const hl = el("div");
    hl.append(el("h1", "업체용 견적서"), el("div", B.name || "철수 바로 정리", "brand"));
    if (B.tagline) hl.append(el("div", B.tagline, "muted"));
    const hr = el("div", null, "qno");
    hr.append(el("span", "견적번호"), el("b", d.quoteNo || "-"), el("span", "견적일 " + day(d.issuedAt)));
    head.append(hl, hr);
    sheet.append(head);

    const biz = el("div", null, "qbiz");
    const b1 = el("div");
    b1.append(el("b", "발주처 " + (B.name || "철수 바로 정리")), el("span", "   대표 "), fld(B.owner));
    biz.append(b1);
    const b2 = el("div");
    b2.append(el("span", "사업자등록번호 "), fld(B.regNo), el("span", "   주소 "), fld(B.address));
    biz.append(b2);
    const b3 = el("div");
    b3.append(el("span", "연락처 "), fld(B.phone), el("span", "   수신 "), fld(d.reviewer));
    biz.append(b3);
    sheet.append(biz);

    const site = el("div");
    site.append(el("p", `${m.businessType || "상가"} ${m.area || "-"}평 · ${d.scope === "원상복구" ? "원상복구(마감까지)" : "철거"}`, "qsite"));
    site.append(el("p", [m.floor, m.elevator ? `승강기 ${m.elevator}` : ""].filter(Boolean).join(" · "), "muted"));
    sheet.append(site);

    if (d.locked) sheet.append(el("p", "이미 확정된 건입니다. 금액은 확정된 내용이며 수정할 수 없습니다.", "warn"));
    else if (d.response) sheet.append(el("p", "이미 답을 보내셨습니다. 고쳐서 다시 보내셔도 됩니다.", "flag"));
    (d.risks || []).forEach((r) => sheet.append(el("p", `${r.type}: ${r.note}`, "warn")));
    if (d.unverified?.length) sheet.append(el("p", "사진으로 확인 못 한 것: " + d.unverified.join(", "), "warn"));

    // ── 분야별 내역
    const subs = [];
    groups.forEach((g) => {
      const sec = el("div", null, "qsec");
      const sh = el("div", null, "qsec-h");
      const gname = el("b", g.label);
      const gsum = el("span", `${man(g.low)} ~ ${man(g.high)}만 원`);
      sh.append(gname);
      if (g.lines.length > 1) sh.append(gsum);
      sec.append(sh);

      g.lines.forEach((l) => {
        const prev = d.response?.items?.[l.code];
        const s = (state[l.code] = {
          action: prev?.action || "ok",
          low: prev?.low || l.low,
          high: prev?.high || l.high,
          note: prev?.note || "",
        });
        const item = el("div");
        const row = el("div", null, "qline");
        const left = el("div", null, "q-l");
        left.append(el("b", l.name));
        if (l.evidence) left.append(el("span", l.evidence, "ev"));
        left.append(el("span", l.perPy ? `수량 ${l.qtyText} · ${l.unitText}` : `수량 ${l.qtyText} · 일괄`, "q-spec"));
        const right = el("div", null, "q-a");
        const amt = el("span", `${man(l.low)} ~ ${man(l.high)}`);
        right.append(amt, el("span", "만 원", "u"));
        row.append(left, right);
        if (s.action === "exclude") { row.classList.add("drop"); amt.textContent = "제외"; }
        else if (s.action === "edit") amt.textContent = `${man(s.low)} ~ ${man(s.high)}`;

        // 응답 칸 (화면에서만)
        const resp = el("div", null, "qresp no-print");
        const chips = el("div", null, "chips");
        const editor = el("div", null, "qresp");
        editor.style.display = s.action === "edit" ? "flex" : "none";
        const paint = () => {
          [...chips.children].forEach((c, i) => c.classList.toggle("on", ACTIONS[i][0] === s.action));
          editor.style.display = s.action === "edit" ? "flex" : "none";
          row.classList.toggle("drop", s.action === "exclude");
          const live = s.action === "exclude" ? null : s.action === "edit" ? { low: Number(s.low) || 0, high: Number(s.high) || 0 } : { low: l.low, high: l.high };
          amt.textContent = live ? `${man(live.low)} ~ ${man(live.high)}` : "제외";
          drawTotals();
        };
        ACTIONS.forEach(([v, label]) => {
          const b = el("button", label, "chip" + (s.action === v ? " on" : ""));
          b.disabled = !!d.locked;
          b.onclick = () => { s.action = v; paint(); };
          chips.append(b);
        });
        for (const k of ["low", "high"]) {
          const i = el("input");
          i.type = "number"; i.min = "0"; i.inputMode = "numeric";
          i.value = s[k]; i.disabled = !!d.locked;
          i.oninput = () => { s[k] = Number(i.value) || 0; paint(); };
          editor.append(el("span", k === "low" ? "최소" : "최대", "muted"), i);
        }
        editor.append(el("span", "만 원", "muted"));
        const nt = el("input");
        nt.placeholder = "메모 (선택)"; nt.value = s.note; nt.disabled = !!d.locked;
        nt.style.flex = "1"; nt.style.minWidth = "120px";
        nt.oninput = () => (s.note = nt.value);

        resp.append(chips);
        editor.append(nt);
        resp.append(editor);
        item.append(row, resp);
        sec.append(item);
      });

      subs.push({ g, el: gsum });
      sheet.append(sec);
    });

    // ── 합계 (응답에 따라 바로 바뀐다)
    const tot = el("div", null, "q-tot");
    const tl = el("div");
    tl.append(el("b", "항목 합계 (부가세 별도)"));
    tl.append(el("span", "고른 응답이 반영된 금액입니다.", "q-spec"));
    const ta = el("div", null, "amt");
    const totAmt = el("span", "-");
    ta.append(totAmt);
    tot.append(tl, ta);
    sheet.append(tot);

    function drawTotals() {
      let allLow = 0, allHigh = 0;
      subs.forEach(({ g, el: gEl }) => {
        let low = 0, high = 0;
        g.lines.forEach((l) => {
          const s = state[l.code] || { action: "ok" };
          if (s.action === "exclude") return;
          if (s.action === "edit") { low += Number(s.low) || 0; high += Number(s.high) || 0; }
          else { low += l.low; high += l.high; }
        });
        gEl.textContent = `${man(low)} ~ ${man(high)}만 원`;
        allLow += low; allHigh += high;
      });
      totAmt.textContent = `${man(allLow)} ~ ${man(allHigh)}만 원`;
    }

    const terms = el("ul", null, "qterms");
    (d.terms || []).forEach((x) => terms.append(el("li", "· " + x)));
    if (B.fine) terms.append(el("li", "· " + B.fine));
    sheet.append(terms);
    app.append(sheet);

    // ── 사진 (화면에서만)
    const ph = el("div", null, "card no-print");
    ph.append(el("h2", `현장 사진 ${d.photoCount || 0}장`));
    const grid = el("div", null, "photos");
    for (let n = 0; n < (d.photoCount || 0); n++) {
      const img = el("img");
      img.alt = "사진 " + (n + 1); img.loading = "lazy";
      img.src = `/api/c/${token}/photo/${n}`;
      zoomable(img); grid.append(img);
    }
    ph.append(grid);
    app.append(ph);

    // ── 답 보내기 (화면에서만)
    const form = el("div", null, "card no-print");
    form.append(el("h2", "시공 가능 여부"));
    const cd = el("div", null, "seg");
    let canDo = d.response?.canDo || "가능";
    ["가능", "불가", "현장확인필요"].forEach((v) => {
      const lab = el("label");
      const r = el("input");
      r.type = "radio"; r.name = "cd"; r.checked = canDo === v; r.disabled = !!d.locked;
      r.onchange = () => (canDo = v);
      lab.append(r, el("span", v === "현장확인필요" ? "현장 확인 필요" : v));
      cd.append(lab);
    });
    const memo = el("textarea");
    memo.placeholder = "하실 말씀 (예: 덕트가 2층까지 이어져 있으면 추가 비용)";
    memo.value = d.response?.memo || "";
    memo.disabled = !!d.locked;
    memo.style.marginTop = "10px";
    form.append(cd, memo);

    const bar = el("div", null, "row");
    bar.style.marginTop = "12px";
    const pb = el("button", "인쇄 / PDF 저장", "btn line");
    pb.onclick = () => window.print();
    bar.append(pb);
    if (!d.locked) {
      const b = el("button", "확인 보내기", "btn");
      b.onclick = async () => {
        b.disabled = true;
        const items = {};
        for (const [code, s] of Object.entries(state)) {
          items[code] = { action: s.action, low: Math.max(0, Math.round(Number(s.low) || 0)), high: Math.max(0, Math.round(Number(s.high) || 0)), note: String(s.note || "") };
        }
        const r = await fetch("/api/c/" + token, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items, canDo, memo: memo.value }) });
        if (r.ok) {
          app.replaceChildren(el("div", null, "card"));
          app.firstChild.append(el("h1", "보내 주셔서 감사합니다"),
            el("p", "사장님께 전달됐습니다. 이 링크로 다시 들어와 고칠 수 있습니다.", "muted"));
        } else {
          const e = await r.json().catch(() => ({}));
          toast(e.message || "보내지 못했습니다.");
          b.disabled = false;
        }
      };
      bar.append(b);
    }
    form.append(bar);
    app.append(form);

    drawTotals();
  }
  load();
}

export const contractorPage = () =>
  shell("업체용 견적서 · 철수 바로 정리",
    `<header class="top"><b>철수 바로 정리 · 업체용 견적서</b></header><main id="app"><p class="muted">불러오는 중…</p></main>`,
    `(${main.toString()})();`, QUOTE_CSS);
