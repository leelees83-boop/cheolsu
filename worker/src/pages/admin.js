import { shell } from "./ui.js";
import { costCalc } from "../cost.js";

// 브라우저에서 실행되는 관리자 화면 코드
function main() {
  const KEY = "cbj_admin";
  let token = "";
  try { token = localStorage.getItem(KEY) || ""; } catch (e) {}
  let rates = {}, rules = { upperBuffer: 0.15, totalCut: 0.5, registrationLimit: 1500 }, LABOR = {}, WASTE = {};
  let cutPct = 50; // 상한 절삭률(%) — /api/admin/settings 의 upperCut
  const GRADE = { S: "실제 견적", A: "공개 금액", B: "공식 원가", C: "업체 확인", D: "개발 단가", E: "AI 가정" };
  const app = $("#app");

  async function api(path, opt = {}) {
    const res = await fetch(path, { ...opt, headers: { ...(opt.headers || {}), Authorization: "Bearer " + token, "Content-Type": "application/json" } });
    if (res.status === 401) { logout(); throw new Error("비밀번호가 맞지 않습니다."); }
    const ct = res.headers.get("Content-Type") || "";
    const data = ct.includes("json") ? await res.json() : await res.blob();
    if (!res.ok) throw new Error(data.message || "오류가 났습니다.");
    return data;
  }
  function logout() { token = ""; try { localStorage.removeItem(KEY); } catch (e) {} login(); }

  // 판정서·견적서 미리보기: PC는 화면을 거의 채우는 크기로 바로 띄우고, 휴대폰은 눌러서 확대
  function preview(url, title) {
    let ov = document.getElementById("pv-ov");
    if (ov) ov.remove();
    ov = el("div"); ov.id = "pv-ov";
    ov.style.cssText = "position:fixed;inset:0;z-index:1000;background:rgba(22,30,20,.55);display:flex;align-items:center;justify-content:center;padding:14px";
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
    const box = el("div");
    box.style.cssText = "width:min(1280px,97vw);height:94vh;background:#fff;border-radius:14px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 24px 70px rgba(22,30,20,.35)";
    const bar = el("div"); bar.style.cssText = "display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid var(--soft);flex:0 0 auto";
    const t = el("b", title || "미리보기"); t.style.cssText = "color:var(--ink);font-size:15px";
    const sp = el("span"); sp.style.flex = "1";
    const open = el("a", "새 창", "btn line small"); open.href = url; open.target = "_blank"; open.rel = "noreferrer";
    const close = el("button", "닫기", "btn small"); close.onclick = () => ov.remove();
    bar.append(t, sp, open, close);
    const fr = document.createElement("iframe");
    fr.src = url; fr.title = title || "미리보기";
    fr.style.cssText = "flex:1 1 auto;width:100%;border:0;background:#fff";
    box.append(bar, fr); ov.append(box); document.body.append(ov);
    const esc = (e) => { if (e.key === "Escape") { ov.remove(); document.removeEventListener("keydown", esc); } };
    document.addEventListener("keydown", esc);
  }

  function login() {
    app.replaceChildren();
    const c = el("div", null, "card");
    c.append(el("h1", "관리자 로그인"), el("p", "허용된 구글 계정으로만 들어올 수 있습니다.", "muted"));
    const box = el("div"); box.id = "gbtn"; box.style.marginTop = "10px";
    const msg = el("p", "", "muted"); msg.style.marginTop = "10px";
    c.append(box, msg); app.append(c);
    const g = window.google && window.google.accounts && window.google.accounts.id;
    if (!g || !GOOGLE_CLIENT_ID) { msg.textContent = "구글 로그인을 불러오는 중입니다."; loadGoogle(msg); return; }
    g.initialize({ client_id: GOOGLE_CLIENT_ID, callback: onGoogle });
    g.renderButton(box, { theme: "filled_blue", size: "large", text: "signin_with", locale: "ko", width: 280 });
  }

  function loadGoogle(msg) {
    if (document.getElementById("gsi")) return setTimeout(() => login(), 1200);
    const sc = document.createElement("script"); sc.id = "gsi"; sc.src = "https://accounts.google.com/gsi/client"; sc.async = true; sc.defer = true;
    sc.onload = () => setTimeout(() => login(), 200);
    sc.onerror = () => { msg.textContent = "구글 로그인을 불러오지 못했습니다. 새로고침해 주세요."; };
    (document.head || document.body).append(sc);
  }

  async function onGoogle(resp) {
    try {
      const res = await fetch("/api/google-login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ credential: resp.credential || "" }) });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d.token) {
        app.replaceChildren();
        const c2 = el("div", null, "card");
        c2.append(el("h1", "들어올 수 없습니다"), el("p", d.error === "not_allowed" ? "이 계정(" + d.email + ")은 허용된 관리자 계정이 아닙니다." : "로그인 확인에 실패했습니다. 다시 시도해 주세요.", "muted"));
        app.append(c2);
        return;
      }
      token = d.token; try { localStorage.setItem(KEY, token); } catch (e) {}
      route();
    } catch (e) { toast("로그인에 실패했습니다."); }
  }
  async function list() {
    app.replaceChildren(el("p", "불러오는 중…", "muted"));
    const cases = await api("/api/admin/cases");
    const c = el("div", null, "card list");
    c.append(el("h1", "접수된 판정서"));
    const st = await api("/api/admin/settings").catch(() => null);
    if (st) {
      cutPct = Number.isFinite(Number(st.upperCut)) ? Number(st.upperCut) : 50;
      const box = el("div"); box.style.margin = "6px 0 10px";
      const lab = el("div", null, "muted");
      const rng = el("input"); rng.type = "range"; rng.min = "0"; rng.max = "50"; rng.step = "1"; rng.value = String(Math.min(50, Number(st.dailyLimit) || 0)); rng.setAttribute("aria-label", "하루 전체 접수 한도");
      rng.style.marginTop = "4px";
      const show = () => { lab.textContent = `하루 전체 접수 한도: ${rng.value}건 · 오늘 ${st.todayCount}건 접수됨 (넘으면 의심 고객으로 분류)`; };
      show();
      rng.oninput = show;
      rng.onchange = async () => { try { await api("/api/admin/settings", { method: "POST", body: JSON.stringify({ dailyLimit: Number(rng.value) }) }); toast("하루 한도 " + rng.value + "건으로 저장"); } catch (e) { toast(e.message); } };
      box.append(lab, rng); c.append(box);

      // 상한 절삭률 조절 — 지금 몇 % 잘리는지 보이고, 바꾸면 새 접수·확정부터 적용
      const cutBox = el("div"); cutBox.style.margin = "6px 0 12px";
      const cutLab = el("div", null, "muted");
      const cutRng = el("input"); cutRng.type = "range"; cutRng.min = "0"; cutRng.max = "80"; cutRng.step = "5"; cutRng.value = String(cutPct); cutRng.setAttribute("aria-label", "상한 절삭률");
      cutRng.style.marginTop = "4px";
      const cutShow = () => { cutLab.textContent = `상한 절삭: −${cutRng.value}% 적용 중 (하한은 그대로) · 새 접수와 재계산부터 반영`; };
      cutShow();
      cutRng.oninput = cutShow;
      cutRng.onchange = async () => {
        try {
          const r = await api("/api/admin/settings", { method: "POST", body: JSON.stringify({ upperCut: Number(cutRng.value) }) });
          cutPct = Number(r.upperCut);
          toast("상한 절삭 −" + cutPct + "%로 저장");
          cutShow();
        } catch (e) { toast(e.message); }
      };
      cutBox.append(cutLab, cutRng); c.append(cutBox);
    }
    const ex = el("button", "보정용 CSV 받기 (실제 정산 기록)", "btn line small"); ex.style.margin = "4px 0 8px";
    ex.onclick = async () => { try { const b = await api("/api/admin/export.csv"); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "gunsan-quotes.csv"; a.click(); } catch (e) { toast(e.message); } };
    c.append(ex);
    if (!cases.length) c.append(el("p", "아직 접수된 건이 없습니다.", "muted"));
    for (const k of cases) {
      const a = el("a"); a.href = "#" + k.id;
      const top = el("div", null, "row"); top.append(el("span", k.status, "badge " + k.status), el("b", k.id), el("span", `${k.meta.businessType} ${k.meta.area}평`, "muted")); if (k.suspect) top.append(el("span", "의심 고객", "badge"));
      a.append(top);
      const t = k.total ? `${won(k.total.low)} ~ ${won(k.total.high)}` : "금액 없음";
      a.append(el("div", `${t} · 업체 응답 ${k.answered}/${k.reviews} · ${new Date(k.createdAt).toLocaleString("ko-KR")}`, "muted"));
      c.append(a);
    }
    app.replaceChildren(c);
  }

  function totals(items, meta) {
    const low = items.reduce((s, i) => s + Number(i.low || 0), 0);
    const sumH = items.reduce((s, i) => s + Number(i.high || 0), 0) * (1 + (rules.upperBuffer ?? 0.15)) * (1 - cutPct / 100);
    const high = Math.max(sumH, low);
    return calibArea({ low: r10(low), high: r10(high) }, meta);
  }
  // 평수별 평당 단가 보정 — 서버 calc.js calibrateArea 와 같은 식
  function calibArea(t, meta) {
    const area = Number(meta && meta.area);
    const tbl = rules.areaCalib;
    if (!(area > 0) || !Array.isArray(tbl) || !tbl.length) return t;
    let row = tbl[tbl.length - 1];
    for (const r of tbl) { if (area <= Number(r.maxArea)) { row = r; break; } }
    const target = row.perPyeong * area;
    const base = 1 - (rules.totalCut ?? 0.5);
    const cutFrac = base > 0 ? (1 - cutPct / 100) / base : 1;
    const w = rules.areaCalibWidth;
    let low, high;
    if (Array.isArray(w) && w.length === 2) { low = target * w[0]; high = target + (w[1] - 1) * target * cutFrac; }
    else { const c = (t.low + t.high) / 2; const k = c > 0 ? target / c : 1; low = t.low * k; high = t.high * k; }
    if (high < low) high = low;
    return { low: r10(low), high: r10(high) };
  }

  async function detail(id) {
    app.replaceChildren(el("p", "불러오는 중…", "muted"));
    let c = await api("/api/admin/case/" + id);
    const locked = () => c.status === "확정" || c.status === "발송";
    let items = c.items.map((x) => ({ ...x }));
    app.replaceChildren();

    // 1. 기본 정보
    const info = el("div", null, "card");
    const hrow = el("div", null, "row"); hrow.append(el("span", c.status, "badge " + c.status), el("h1", c.id));
    info.append(hrow, el("p", `${c.meta.businessType} · ${c.meta.area}평 · ${c.meta.floor || "-"} · 승강기 ${c.meta.elevator || "-"} · ${c.meta.scope === "원상복구" ? "원상복구(마감까지)" : "철거만"} · 접수 ${new Date(c.createdAt).toLocaleString("ko-KR")}`, "muted"));
    if (c.quote?.no) info.append(el("p", `고객용 견적번호 ${c.quote.no}`, "muted"));
    const call = el("a", `고객 ${c.customer.name || ""} ${c.customer.phone}`, "btn line small"); call.href = "tel:" + c.customer.phone;
    info.append(call);
    app.append(info);

    // 2. 사진
    const ph = el("div", null, "card"); ph.append(el("h2", `사진 ${c.photoCount}장`));
    const grid = el("div", null, "photos"); ph.append(grid); app.append(ph);
    for (let n = 0; n < c.photoCount; n++) {
      const img = el("img"); img.alt = "사진 " + (n + 1); grid.append(img); zoomable(img);
      api(`/api/admin/case/${c.id}/photo/${n}`).then((b) => (img.src = URL.createObjectURL(b))).catch(() => {});
    }

    // 3. AI 초안 메모
    const ai = el("div", null, "card"); ai.append(el("h2", "AI 초안 판정"));
    if (c.aiError) ai.append(el("p", "AI 판정 실패: " + c.aiError, "warn"));
    (c.draft?.holdReasons || []).forEach((t) => ai.append(el("p", t, "warn")));
    (c.draft?.risks || []).forEach((r) => ai.append(el("p", `${r.type}: ${r.note}`, "warn")));
    (c.ai?.photo_check?.quality_issues || []).forEach((t) => ai.append(el("p", "사진: " + t, "muted")));
    if (c.draft?.unverified?.length) { ai.append(el("p", "사진으로 확인 못 한 것", "muted")); c.draft.unverified.forEach((t) => ai.append(el("p", "· " + t))); }
    if (!locked()) {
      const rb = el("button", "AI 초안 다시 만들기", "btn line small");
      rb.onclick = async () => { rb.disabled = true; try { await api(`/api/admin/case/${c.id}/redraft`, { method: "POST" }); toast("다시 만들었습니다"); detail(id); } catch (e) { toast(e.message); rb.disabled = false; } };
      ai.append(rb);
    }
    app.append(ai);

    // 4. 항목 편집
    const ed = el("div", null, "card"); ed.append(el("h2", "판정서 항목 (만 원, 여유분 전)"));
    const tb = el("table"); const sum = el("p", null, "range"); const sumNote = el("p", "", "muted");
    ed.append(tb, sum, sumNote);
    function drawItems() {
      tb.replaceChildren();
      const hr = el("tr"); ["항목", "최소", "최대", ""].forEach((t) => hr.append(el("th", t))); tb.append(hr);
      items.forEach((it, idx) => {
        const tr = el("tr"); const a = el("td"); a.append(el("span", it.name)); if (it.evidence) a.append(el("span", it.evidence, "ev"));
        a.append(el("span", GRADE[it.grade] || "", "ev"));
        tr.append(a);
        for (const k of ["low", "high"]) {
          const td = el("td"); const inp = el("input", null, "num"); inp.type = "number"; inp.min = "0"; inp.value = it[k]; inp.disabled = locked();
          inp.oninput = () => { it[k] = Number(inp.value); drawSum(); }; td.append(inp); tr.append(td);
        }
        const td = el("td"); if (!locked()) { const x = el("button", "빼기", "btn line small"); x.onclick = () => { items.splice(idx, 1); drawItems(); }; td.append(x); } tr.append(td);
        tb.append(tr);
      });
      drawSum();
    }
    function drawSum() {
      const t = totals(items, c.meta);
      sum.textContent = `${won(t.low)} ~ ${won(t.high)}`;
      sumNote.textContent = `상한에 ${cutPct}% 절삭 반영` + (t.high >= rules.registrationLimit ? " · 1,500만 원 이상: 등록업체 연결 대상" : "");
    }
    if (!locked()) {
      const adj = el("div", null, "row"); adj.style.marginTop = "10px";
      adj.append(el("span", "상한만 수동 조절", "muted"));
      const adjIn = el("input", null, "num"); adjIn.type = "number"; adjIn.min = "0"; adjIn.max = "90"; adjIn.value = "10";
      const adjBtn = el("button", "적용", "btn line small");
      adjBtn.onclick = () => {
        const p = Math.max(0, Math.min(90, Number(adjIn.value) || 0));
        for (const it of items) it.high = Math.max(Number(it.low) || 0, Math.round(Number(it.high) * (1 - p / 100)));
        drawItems();
        toast(`상한을 ${p}% 줄임 · 저장을 눌러 반영`);
      };
      adj.append(adjIn, el("span", "%", "muted"), adjBtn);
      ed.append(adj);
      const add = el("div", null, "row"); add.style.marginTop = "10px";
      const sel = el("select"); sel.style.flex = "1";
      for (const [code, r] of Object.entries(rates)) { const o = el("option", r.name); o.value = code; sel.append(o); }
      const o = el("option", "기타 (직접 입력)"); o.value = "custom"; sel.append(o);
      const ab = el("button", "항목 추가", "btn line small");
      ab.onclick = () => {
        const code = sel.value; let name = rates[code]?.name;
        if (code === "custom") { name = prompt("항목 이름"); if (!name) return; }
        items.push({ code: code === "custom" ? "custom-" + Date.now() : code, name, low: 0, high: 0, evidence: "사장님 추가" }); drawItems();
      };
      add.append(sel, ab); ed.append(add);
    }
    ed.append(el("p", "관리자 메모 (고객에게 안 보임)", "muted"));
    const memo = el("textarea"); memo.value = c.adminNote || ""; memo.disabled = locked(); ed.append(memo);
    if (!locked()) {
      const sv = el("button", "저장", "btn wide"); sv.id = "save-btn"; sv.style.marginTop = "10px";
      sv.onclick = async () => { try { const y = window.scrollY; c = await api("/api/admin/case/" + c.id, { method: "POST", body: JSON.stringify({ items, adminNote: memo.value, customerNote: note.value, costing: costInput }) }); toast("저장했습니다"); await detail(id); window.scrollTo(0, y); } catch (e) { toast(e.message); } };
      ed.append(sv);
    }
    app.append(ed);

    // 4-2. 시장 비교 (관리자만)
    const mk = c.market;
    if (mk) {
      const mc = el("div", null, "card"); mc.append(el("h2", "시장 비교 (저장 기준)"));
      mc.append(el("p", `평당 ${mk.perPyeong.low} ~ ${mk.perPyeong.high}만 원 (중심 ${mk.perPyeong.center})`, "amt"));
      if (mk.band) mc.append(el("p", `${mk.bandLabel}: 평당 ${mk.band[0]} ~ ${mk.band[1]}만 원`, "muted"));
      if (mk.gunsanPublic) mc.append(el("p", `${mk.gunsanLabel}: 평당 ${mk.gunsanPublic[0]} ~ ${mk.gunsanPublic[1]}만 원`, "muted"));
      mc.append(el("p", `폐업자 조사 평균: 호남 ${mk.survey.honamAvg}만 원${mk.survey.industryAvg ? ` · 음식점 ${mk.survey.industryAvg}만 원` : ""} (참고만)`, "muted"));
      mk.notes.forEach((t) => mc.append(el("p", t, "warn")));
      if (mk.similar.length) {
        mc.append(el("p", "비슷한 평수 공개 사례 (미재검증)", "muted"));
        const t = el("table"); mk.similar.forEach((x) => { const tr = el("tr"); tr.append(el("td", `${x.region} ${x.type} ${x.area}평`), el("td", `${won(x.amount)} · 평당 ${x.perPyeong}`, "amt")); t.append(tr); }); mc.append(t);
      }
      app.append(mc);
    }

    // 4-3. 원가 계산 (원가 = 인원×일수×일당 + 폐기물 + 운반 + 경비 → 판매가 = 원가 ÷ (1 − 목표 이익률))
    const costInput = c.costing?.input || { labor: [{ role: "작업반장", people: 1, days: 0 }, { role: "보통인부", people: 2, days: 0 }], waste: [{ type: "혼합 건설폐재류", tons: 0 }], transport: 0, expenses: 0, marginRate: "" };
    const cc = el("div", null, "card"); cc.append(el("h2", "원가 계산"), el("p", "노임·폐기물 단가는 조사 자료값(재검증 전)입니다. 일당·톤당 칸에 실제 값을 넣으면 그 값으로 계산합니다.", "muted"));
    const ctb = el("table"); const cout = el("div"); cc.append(ctb, cout);
    const numIn = (obj, key, ph) => { const i = el("input", null, "num"); i.type = "number"; i.min = "0"; i.step = "any"; i.value = obj[key] ?? ""; if (ph) i.placeholder = ph; i.disabled = locked(); i.oninput = () => { obj[key] = i.value; drawCost(); }; return i; };
    const selIn = (obj, key, opts) => { const sl = el("select"); opts.forEach((o) => { const op = el("option", o); op.value = o; sl.append(op); }); sl.value = obj[key]; sl.disabled = locked(); sl.onchange = () => { obj[key] = sl.value; drawCost(); }; return sl; };
    function drawCostRows() {
      ctb.replaceChildren();
      const h1 = el("tr"); ["인력", "인원", "일수", "일당(원)"].forEach((t) => h1.append(el("th", t))); ctb.append(h1);
      costInput.labor.forEach((r) => { const tr = el("tr"); [selIn(r, "role", Object.keys(LABOR)), numIn(r, "people"), numIn(r, "days"), numIn(r, "daily", String(LABOR[r.role] || ""))].forEach((x) => { const td = el("td"); td.append(x); tr.append(td); }); ctb.append(tr); });
      const h2 = el("tr"); ["폐기물", "톤", "", "톤당(원)"].forEach((t) => h2.append(el("th", t))); ctb.append(h2);
      costInput.waste.forEach((r) => { const tr = el("tr"); const a = el("td"); a.append(selIn(r, "type", Object.keys(WASTE))); const b = el("td"); b.append(numIn(r, "tons")); const d = el("td"); d.append(numIn(r, "perTon", String(WASTE[r.type] || ""))); tr.append(a, b, el("td"), d); ctb.append(tr); });
      const extra = [["운반비(만 원)", "transport"], ["경비·보양·잡비(만 원)", "expenses"], ["목표 이익률(%)", "marginRate"]];
      extra.forEach(([label, key]) => { const tr = el("tr"); const td = el("td"); td.colSpan = 3; td.textContent = label; const v = el("td"); v.append(numIn(costInput, key, key === "marginRate" ? "예: 25" : "")); tr.append(td, v); ctb.append(tr); });
      if (!locked()) {
        const tr = el("tr"); const td = el("td"); td.colSpan = 4;
        const al = el("button", "인력 줄 추가", "btn line small"); al.onclick = () => { costInput.labor.push({ role: "보통인부", people: 1, days: 0 }); drawCostRows(); };
        const aw = el("button", "폐기물 줄 추가", "btn line small"); aw.style.marginLeft = "6px"; aw.onclick = () => { costInput.waste.push({ type: "혼합 건설폐재류", tons: 0 }); drawCostRows(); };
        td.append(al, aw); tr.append(td); ctb.append(tr);
      }
      drawCost();
    }
    function drawCost() {
      const r = costCalc(costInput, LABOR, WASTE);
      const t = totals(items, c.meta);
      cout.replaceChildren(el("p", `인건비 ${won(r.laborMan)} · 폐기물 ${won(r.wasteMan)} · 원가 ${won(r.costMan)}`, "amt"));
      if (r.priceMan != null) {
        cout.append(el("p", `목표 이익률 ${r.marginRate}% 판매가 ${won(r.priceMan)}`, "range"));
        if (r.costMan > 0 && (r.priceMan < t.low || r.priceMan > t.high)) cout.append(el("p", `판정 범위(${won(t.low)} ~ ${won(t.high)}) 밖입니다. 항목 금액이나 원가 입력을 다시 보세요.`, "warn"));
      } else cout.append(el("p", "목표 이익률을 넣으면 판매가가 나옵니다.", "muted"));
    }
    if (!locked()) { const cs = el("button", "원가 입력 저장", "btn wide"); cs.style.marginTop = "10px"; cs.onclick = () => $("#save-btn").click(); cc.append(cs); }
    app.append(cc);
    drawCostRows();
    drawItems();

    // 5. 업체 확인
    const rv = el("div", null, "card"); rv.append(el("h2", "업체 확인 · 업체용 견적서"));
    rv.append(el("p", "업체마다 업체용 견적서 링크(Q 번호가 붙습니다)를 만들어 문자로 보내면, 업체가 줄마다 맞음·금액 수정·시공 불가·빼기를 답합니다. 고객 이름과 번호, 다른 업체 응답은 업체에게 보이지 않습니다.", "muted"));
    const reviewMsg = (link) => `[철수 바로 정리] ${c.meta.businessType} ${c.meta.area}평 원상복구 견적 확인 부탁드립니다.\n${link}`;
    for (const r of c.reviews) {
      const box = el("div"); box.style.cssText = "border-top:1px solid var(--soft);padding:10px 0";
      const head = el("div", null, "row"); head.append(el("b", r.name), el("span", r.respondedAt ? "응답함" : "대기 중", "badge " + (r.respondedAt ? "확정" : "업체확인중")));
      if (r.quoteNo) head.append(el("span", r.quoteNo, "muted"));
      box.append(head);
      const link = location.origin + "/c/" + r.token;
      const links = el("div", null, "row"); links.style.marginTop = "6px";
      const view = el("button", "업체용 견적서 미리보기", "btn line small"); view.onclick = () => preview(link, "업체용 견적서");
      const copy = el("button", "링크 복사", "btn line small");
      copy.onclick = async () => { try { await navigator.clipboard.writeText(link); toast("링크를 복사했습니다"); } catch (e) { prompt("이 링크를 복사해 주세요", link); } };
      if (!r.respondedAt && isMobile()) {
        const s = el("a", "문자로 보내기", "btn line small"); s.href = smsHref("", reviewMsg(link));
        links.append(s);
      }
      links.append(view, copy);
      box.append(links);
      if (r.respondedAt) {
        const resp = r.response;
        box.append(el("p", `시공: ${resp.canDo}${resp.memo ? " · " + resp.memo : ""}`, "muted"));
        const t = el("table");
        for (const it of c.items) {
          const x = resp.items[it.code]; if (!x) continue;
          const label = x.action === "ok" ? "맞음" : x.action === "exclude" ? "빼기" : x.action === "no" ? "시공 불가" : `수정 ${won(x.low)} ~ ${won(x.high)}`;
          const tr = el("tr"); tr.append(el("td", it.name), el("td", label + (x.note ? ` (${x.note})` : ""), "amt")); t.append(tr);
        }
        box.append(t);
        if (!locked()) {
          const ap = el("button", "이 업체 값 적용", "btn line small"); ap.style.marginTop = "8px";
          ap.onclick = () => {
            items = items.map((it) => {
              const x = resp.items[it.code];
              if (!x || x.action === "ok") return x ? { ...it, grade: it.grade === "S" ? "S" : "C" } : it;
              if (x.action === "exclude") return null;
              if (x.action === "no") return { ...it, evidence: (it.evidence ? it.evidence + " · " : "") + r.name + " 시공 불가" };
              return { ...it, low: x.low, high: x.high, grade: "C", evidence: (it.evidence ? it.evidence + " · " : "") + r.name + " 수정" };
            }).filter(Boolean);
            drawItems(); toast(r.name + " 값을 적용했습니다. 저장을 눌러 주세요.");
          };
          box.append(ap);
        }
      }
      rv.append(box);
    }
    if (!locked()) {
      const add = el("div", null, "row"); add.style.marginTop = "10px";
      const nm = el("input"); nm.placeholder = "업체 이름 (예: 철거 김사장)"; nm.style.flex = "1";
      const mk = el("button", "업체용 견적서 링크 만들기", "btn small");
      mk.onclick = async () => {
        try {
          await api("/api/admin/case/" + c.id, { method: "POST", body: JSON.stringify({ items, adminNote: memo.value, customerNote: note.value }) });
          const r = await api(`/api/admin/case/${c.id}/review`, { method: "POST", body: JSON.stringify({ name: nm.value }) });
          if (isMobile()) location.href = smsHref("", reviewMsg(r.link));
          else toast("업체용 견적서 링크를 만들었습니다. 업체에 직접 보내 주세요.");
          setTimeout(() => detail(id), 800);
        } catch (e) { toast(e.message); }
      };
      add.append(nm, mk); rv.append(add);
    }
    app.append(rv);

    // 6. 확정·발송
    const fin = el("div", null, "card"); fin.append(el("h2", "확정하고 고객에게 발송"));
    fin.append(el("p", "고객 판정서에 함께 적을 말 (선택)", "muted"));
    const note = el("textarea"); note.value = c.customerNote || ""; note.disabled = locked(); fin.append(note);
    const custMsg = (rlink, qlink) => `[철수 바로 정리] 요청하신 원상복구 판정서와 견적서입니다.\n판정서 ${rlink}\n` + (qlink ? `견적서 ${qlink}\n` : "") + `사진 기준 예상 범위이며, 현장 확인 후 확정됩니다.`;
    if (!locked()) {
      const unanswered = c.reviews.filter((r) => !r.respondedAt).length;
      if (!c.reviews.length) fin.append(el("p", "아직 업체 확인을 받지 않았습니다.", "warn"));
      else if (unanswered) fin.append(el("p", `응답 안 한 업체가 ${unanswered}곳 있습니다.`, "warn"));
      fin.append(el("p", "확정을 누르면 고객용 견적서와 업체용 견적서가 함께 만들어지고 견적번호(Q-날짜-번호)가 붙습니다. 확정 뒤에는 고칠 수 없습니다.", "muted"));
      const fb = el("button", isMobile() ? "확정하고 고객에게 문자 보내기" : "확정하기", "btn wide"); fb.style.marginTop = "10px";
      fb.onclick = async () => {
        const t = totals(items, c.meta);
        if (!confirm(`${won(t.low)} ~ ${won(t.high)}로 확정하고 고객(${c.customer.phone})에게 보낼까요? 확정 후에는 고칠 수 없습니다.`)) return;
        try {
          const r = await api(`/api/admin/case/${c.id}/finalize`, { method: "POST", body: JSON.stringify({ items, customerNote: note.value }) });
          await api(`/api/admin/case/${c.id}/sent`, { method: "POST" });
          if (isMobile()) location.href = smsHref(c.customer.phone, custMsg(r.link, r.quoteLink));
          else toast("확정했습니다. 고객 판정서 링크는 아래 미리보기에서 복사할 수 있습니다.");
          setTimeout(() => detail(id), 800);
        } catch (e) { toast(e.message); }
      };
      fin.append(fb);
    } else {
      const link = location.origin + "/r/" + c.customerToken;
      const qlink = c.quote?.token ? location.origin + "/q/" + c.quote.token : "";
      fin.append(el("p", `${c.status === "발송" ? "발송함" : "확정함"} · ${new Date(c.sentAt || c.final.finalizedAt).toLocaleString("ko-KR")}`, "muted"));
      if (c.quote?.no) fin.append(el("p", `견적번호 ${c.quote.no}`, "muted"));
      const row = el("div", null, "row");
      const v = el("button", "판정서 미리보기", "btn line small"); v.onclick = () => preview(link, "고객 판정서");
      row.append(v);
      if (isMobile()) { const s = el("a", "고객에게 다시 보내기", "btn line small"); s.href = smsHref(c.customer.phone, custMsg(link, qlink)); row.append(s); }
      if (qlink) {
        const q = el("button", "견적서 미리보기", "btn line small"); q.onclick = () => preview(qlink, "고객용 견적서");
        row.append(q);
      } else {
        const mk = el("button", "견적서 발급", "btn line small");
        mk.onclick = async () => {
          mk.disabled = true;
          try { const r = await api(`/api/admin/case/${c.id}/quotes`, { method: "POST" }); toast("견적서 " + r.quoteNo + " 발급"); await detail(id); }
          catch (e) { toast(e.message); mk.disabled = false; }
        };
        row.append(mk);
      }
      fin.append(row);
    }
    app.append(fin);

    // 7. 실제 정산 기록 → 군산 단가 보정 자료 (S등급)
    if (locked()) {
      const st = el("div", null, "card"); st.append(el("h2", "실제 정산 기록"), el("p", "공사가 끝나면 항목별 실제 금액(만 원)을 넣어 주세요. 쌓이면 군산 단가 보정에 씁니다.", "muted"));
      const sv2 = c.settlement?.items || {}; const inputs = {};
      const t = el("table");
      c.final.items.forEach((it) => { const tr = el("tr"); const i = el("input", null, "num"); i.type = "number"; i.min = "0"; i.value = sv2[it.code] ?? ""; inputs[it.code] = i; const td = el("td"); td.append(i); tr.append(el("td", `${it.name} (판정 ${it.low}~${it.high})`), td); t.append(tr); });
      const dt = el("input"); dt.type = "date"; dt.value = c.settlement?.date || new Date().toISOString().slice(0, 10);
      const nt = el("input"); nt.placeholder = "메모 (예: 덕트 2층까지 추가)"; nt.value = c.settlement?.note || "";
      const b = el("button", c.settlement ? "정산 기록 고치기" : "정산 기록 저장", "btn wide"); b.style.marginTop = "10px";
      b.onclick = async () => {
        const items2 = {}; for (const [k, i] of Object.entries(inputs)) if (Number(i.value) > 0) items2[k] = Number(i.value);
        try { await api(`/api/admin/case/${c.id}/settle`, { method: "POST", body: JSON.stringify({ items: items2, date: dt.value, note: nt.value }) }); toast("정산을 기록했습니다"); } catch (e) { toast(e.message); }
      };
      st.append(t, dt, nt, b);
      if (c.settlement) st.append(el("p", `기록됨 · 합계 ${won(c.settlement.total)}`, "muted"));
      app.append(st);
    }
  }

  async function route() {
    if (!token) return login();
    try {
      if (!Object.keys(rates).length) { const r = await api("/api/admin/rates"); rates = r.rates; rules = r.rules; LABOR = r.labor; WASTE = r.waste; }
      const id = location.hash.slice(1);
      if (id) await detail(id); else await list();
      window.scrollTo(0, 0);
    } catch (e) { toast(e.message); }
  }
  $("#home").onclick = () => { location.hash = ""; };
  $("#out").onclick = logout;
  window.onhashchange = route;
  route();
}

export const adminPage = (googleClientId = "") =>
  shell("판정서 관리", `<header class="top"><b>철수 바로 정리 · 판정서 관리</b><span><button id="home">목록</button> <button id="out">로그아웃</button></span></header><main id="app"></main>`, `const GOOGLE_CLIENT_ID = ${JSON.stringify(googleClientId)};
${costCalc.toString()}
(${main.toString()})();`);
