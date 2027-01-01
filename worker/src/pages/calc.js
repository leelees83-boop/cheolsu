import { industryOrder } from "../quick.js";
import { INDUSTRY_SETS } from "../sim.js";
const DEFAULT_TYPE = "식당";
// 상한이 크게 뜰 수 있는 업종 — 칩에 느낌표로 표시 (2026-12-20 지시)
const RISKY = {
  "식당": "후드·덕트·급배수 원복까지 붙어 상한이 크게 뜁니다.",
  "주점": "후드·덕트와 방음, 야간 작업이 겹쳐 상한이 뜁니다.",
  "카페": "주방 급배수와 덕트 원복이 붙어 상한이 뜁니다.",
  "학원": "방음벽이 슬래브까지 올라가 벽체 물량이 커질 수 있습니다.",
  "창고·공장": "2m 이상 선반·랙과 넓은 천장으로 폐기물이 늘 수 있습니다.",
  "의원·약국": "폐기물 분리와 급배수 원복이 붙어 상한이 뜁니다.",
};
// 고객용 견적 계산기 화면 (사진 없이 조건만으로 · 즉시 계산)
const PAGE_CSS = `
:root{--navy:#2C472C;--ink:#22301F;--body:#3C4A3A;--muted:#5F6B5C;--line:rgba(44,71,44,.16);--tint:#FDF3E2;--gold:#F5AE1B;--orange:#E96E0D}
*{box-sizing:border-box}
body{margin:0;background:#faf8f3;color:var(--body);font-family:"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;line-height:1.6;word-break:keep-all}
header{background:var(--navy);color:#fff;padding:11px 16px;position:sticky;top:0;z-index:9}
header .in{max-width:880px;margin:0 auto;display:flex;justify-content:space-between;align-items:center;gap:10px}
header b{font-size:16px;letter-spacing:-.01em}
header a{color:#f1e3c6;font-size:14px;text-decoration:none}
main{max-width:880px;margin:0 auto;padding:12px 12px 80px}
.lead{margin:2px 0 10px}
.lead h1{font-size:24px;line-height:1.3;color:var(--ink);margin:0 0 4px;letter-spacing:-.02em}
.lead p{margin:0;font-size:14px;color:var(--muted)}
.card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:13px 14px;margin-bottom:9px;box-shadow:0 1px 2px rgba(44,71,44,.05)}
.step{display:flex;align-items:center;gap:7px;margin:0 0 8px}
.step i{flex:0 0 20px;height:20px;border-radius:50%;background:var(--navy);color:#fff;font-style:normal;font-size:12.5px;font-weight:700;display:flex;align-items:center;justify-content:center}
.step h2{font-size:15.5px;margin:0;color:var(--ink)}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chip{border:1px solid var(--line);background:#fff;border-radius:99px;padding:6px 12px;font:inherit;font-size:14px;color:var(--body);cursor:pointer}
.chip .w{display:inline-block;margin-left:5px;color:#c98a00;font-size:12px;font-weight:800;vertical-align:top}
.fgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-top:6px}
.fgrid .unit{font-size:12px;color:var(--muted);font-weight:600;margin-left:4px}
.chip[aria-pressed="true"]{background:var(--navy);border-color:var(--navy);color:#fff;font-weight:700}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;margin-top:9px}
.field{flex:1 1 140px;min-width:120px}
.field label{display:block;font-size:12.5px;color:var(--muted);margin-bottom:3px}
input[type=number],select{width:100%;font:inherit;font-size:16px;padding:8px 11px;border:1px solid var(--line);border-radius:10px;background:#fff;color:var(--ink)}
.scopes{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:7px;margin-top:5px}
.scope{border:1px solid var(--line);border-radius:12px;padding:8px 11px;cursor:pointer;background:#fff}
.scope[aria-pressed="true"]{border-color:var(--navy);background:var(--tint);box-shadow:inset 0 0 0 1px var(--navy)}
.scope b{display:block;font-size:14px;color:var(--ink)}
.scope span{display:block;font-size:12px;color:var(--muted);margin-top:1px;line-height:1.4}
.proc{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:2px 14px;margin-top:2px}
.proc label{display:flex;gap:7px;align-items:center;font-size:14px;padding:3px 0}
.proc input{width:18px;height:18px;accent-color:var(--navy)}
.opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:2px 14px;margin-top:4px}
hr.sep{border:0;border-top:1px solid var(--line);margin:10px 0 3px}
.hint{font-size:12px;color:var(--muted);margin:6px 0 0}
.result{background:var(--navy);color:#fff;border-radius:18px;padding:15px 16px;margin-bottom:9px}
.result .k{font-size:13px;color:#f1e3c6}
.result .big{font-size:26px;font-weight:800;letter-spacing:-.03em;margin:2px 0 1px}
.result .sub{font-size:12.5px;color:#ead9b6}
.result .bar{display:flex;gap:12px;flex-wrap:wrap;margin-top:10px;border-top:1px solid rgba(255,255,255,.18);padding-top:9px}
.result .bar div{flex:1 1 120px}
.result .bar b{display:block;font-size:15px;margin-top:1px}
.result .head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
.mode{display:inline-flex;background:rgba(255,255,255,.14);border-radius:99px;padding:3px;gap:2px}
.mode button{border:0;background:transparent;color:#f1e3c6;font:inherit;font-size:12.5px;font-weight:700;padding:5px 11px;border-radius:99px;cursor:pointer}
.mode button[aria-pressed="true"]{background:#fff;color:var(--navy)}
table{width:100%;border-collapse:collapse;font-size:14px}
th{font-size:12px;color:var(--muted);font-weight:600;text-align:left;padding:6px 4px;border-bottom:1px solid var(--line)}
td{padding:6px 4px;border-bottom:1px solid rgba(0,0,0,.05);vertical-align:top}
td.amt,th.amt{text-align:right;white-space:nowrap;font-weight:600;color:var(--ink)}
td .ev{display:block;font-size:12px;color:var(--muted);font-weight:400}
.sumline{display:flex;justify-content:space-between;padding:5px 4px;font-size:14px}
.sumline.total{border-top:2px solid var(--line);margin-top:4px;padding-top:10px;font-weight:800;color:var(--ink);font-size:16px}
.grant{background:#eef7f0;border:1px solid #cfe6d6;border-radius:11px;padding:9px 11px;margin-top:8px;font-size:13.5px}
.grant b{color:#1d7a46}
.bars{margin-top:6px}
.bars .b{margin-top:7px;font-size:13px}
.bars .t{display:flex;justify-content:space-between;color:var(--ink);font-weight:600}
.bars .t span:last-child{font-weight:700}
.bars .g{height:7px;border-radius:99px;background:#f4ebdb;margin-top:3px;overflow:hidden}
.bars .g i{display:block;height:100%;background:linear-gradient(90deg,#F5AE1B,#E96E0D);border-radius:99px}
.note{font-size:12px;color:var(--muted);line-height:1.6;margin:8px 2px 0}
.cta{display:flex;gap:8px;flex-wrap:wrap;margin-top:9px}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 18px;border-radius:12px;background:var(--navy);color:#fff;font-weight:700;text-decoration:none;font-size:14.5px;cursor:pointer;border:0}
.btn.line{background:#fff;color:var(--navy);border:1px solid var(--navy)}
.flag{background:#fff7e6;border-left:3px solid #c98a00;padding:6px 10px;border-radius:0 8px 8px 0;font-size:13px;margin-top:6px}
.qopt{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:2px 0 8px}
.qopt .side{display:inline-flex;background:#f5f1e8;border:1px solid var(--line);border-radius:99px;padding:3px;gap:2px}
.qopt .side button{border:0;background:transparent;color:#4a443c;font:inherit;font-size:12.5px;font-weight:700;padding:5px 12px;border-radius:99px;cursor:pointer}
.qopt .side button[aria-pressed="true"]{background:var(--navy);color:#fff}
.qopt label.chk{display:inline-flex;align-items:center;gap:5px;font-size:12.5px;font-weight:600;color:#3C4A3A;background:#faf6ee;border:1px solid var(--line);border-radius:99px;padding:5px 11px;cursor:pointer}
.qopt label.chk input{accent-color:var(--navy);margin:0}
.qseller{display:none;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-bottom:10px}
.qseller.on{display:grid}
.qseller .field span{font-size:11.5px}
.qsheet .qsender{margin-top:8px;font-size:12.5px;color:#4a443c;background:#faf6ee;border:1px solid var(--line);border-radius:10px;padding:8px 10px}
.qsheet .qsender b{color:var(--navy)}
.qsend{display:none;gap:8px;flex-wrap:wrap;background:#faf6ee;border:1px solid var(--line);border-radius:12px;padding:10px;margin-top:8px}
.qsend.on{display:block}
.qsend .who{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:10px}
.qsend .who input{width:100%;padding:9px 11px;border:1px solid var(--line);border-radius:10px;font:inherit;font-size:14px;background:#fff}
.qsend .ch{display:flex;flex-wrap:wrap;gap:8px}
.qsend .ch button{border:1px solid var(--line);background:#fff;border-radius:11px;padding:8px 12px;font:inherit;font-size:13.5px;font-weight:700;color:var(--navy);cursor:pointer;display:inline-flex;align-items:center;gap:7px}
.qsend .ch button:hover{border-color:var(--navy)}
.qsend .ch button small{font-weight:600;color:#6b6459;font-size:11.5px}
.qsend .msg{font-size:12.5px;color:#2f7d4f;font-weight:700;margin-top:8px;min-height:16px}
.qsend .msg.bad{color:#b4472e}
.qsheet{background:#fff;border:2.5px solid #2C472C;border-radius:14px;padding:18px;color:var(--ink);box-shadow:0 2px 10px rgba(44,71,44,.10)}
.qsheet .qh{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;border-bottom:2px solid var(--navy);padding-bottom:10px}
.qsheet .qh b{font-size:19px;letter-spacing:-.02em;color:var(--navy)}
.qsheet .qh span{font-size:12.5px;color:var(--muted)}
.qmeta{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:2px 16px;font-size:12.5px;margin:9px 0 3px}
.qmeta div{display:flex;justify-content:space-between;border-bottom:1px dotted rgba(44,71,44,.16);padding:3px 0}
.qmeta i{font-style:normal;color:var(--muted)}
.qsheet table{margin-top:8px;font-size:13px}
.qsheet th{background:#F7F3E8;padding:5px 6px;color:#2C472C}
.qsheet td{padding:5px 6px}
.qsheet .qsum{display:flex;justify-content:space-between;font-size:13.5px;padding:7px 0 0;border-top:1px solid var(--line);margin-top:5px;font-weight:700}
.qsheet .qtot{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;border-top:2px solid var(--navy);margin-top:7px;padding-top:8px}
.qsheet .qtot b{font-size:14px}
.qsheet .qtot .amt{font-size:20px;font-weight:800;color:var(--navy);letter-spacing:-.02em}
.qsheet .qnote{font-size:11.5px;color:var(--muted);margin-top:7px;line-height:1.55}
@media print{
  body{background:#fff}
  header,.lead,.card,.result,#rWrap~.card,.note,.cta,.no-print{display:none !important}
  main{max-width:none;padding:0}
  #qCard{display:block !important;border:0;padding:0;margin:0}
  #qCard .step{display:none}
  .qsheet{border:2px solid #2C472C;padding:10mm;border-radius:0;box-shadow:none}
  .qsheet .qtot .amt{font-size:22px}
  @page{size:A4;margin:14mm}
}
.loading{opacity:.5}
td:first-child{font-weight:600;color:var(--ink)}
tbody tr:nth-child(even) td{background:#FCFAF4}
.qsheet .qh span{color:#6B7364}
.qsheet .qnote b{color:#2C472C}
@media(max-width:520px){.result .big{font-size:23px}main{padding:10px 10px 60px}.card{padding:11px 11px}.lead h1{font-size:22px}#qSheet .qsheet{padding:12px}#qSheet .qsheet .amt{white-space:nowrap}#qZoomHint{display:block!important}.qzoom-close{display:none}}#qZoomHint{display:none}#qSheet.zoom{position:fixed;inset:0;z-index:99990;background:#F7F3E8;overflow:auto;padding:10px;-webkit-overflow-scrolling:touch}#qSheet.zoom .qsheet{max-width:860px;margin:0 auto}#qSheet.zoom~.qzoom-close{display:block;position:fixed;right:14px;bottom:18px;z-index:99999;background:#2C472C;color:#fff;border:0;border-radius:999px;padding:12px 20px;font-size:15px;font-weight:700;box-shadow:0 4px 14px rgba(0,0,0,.25)}#qSheet{cursor:zoom-in}#qSheet.zoom{cursor:zoom-out}
.qzoom-close{display:none}
`;

const PAGE_JS = `
const $ = (s, r = document) => r.querySelector(s);
const NL = String.fromCharCode(10);
const state = { businessType: "식당", area: 20, scope: "demo", floor: "1층", elevator: "없음", scale: "중", viewMode: "avg",
  opts: { side: "none", field: true, grant: true, basis: true, note: true },
  options: { protect: true, sky: false, asbestos: false, night: false, reserve: false }, deposit: 3000,
  field: { carry_m: 10, stairs: 0, layers: 1, night_days: 0, sky_lift: 0, protect_m: 0, asbestos_sqm: 0, fit_restore: 0 } };
let lastData = null;
const DEFAULT_PROC = __INDUSTRY_SETS__;
let processes = DEFAULT_PROC["식당"].slice();

function man(v){ return (v||0).toLocaleString("ko-KR"); }

function syncChips(){
  document.querySelectorAll(".chip[data-type]").forEach(b => b.setAttribute("aria-pressed", b.dataset.type === state.businessType));
  document.querySelectorAll(".scope").forEach(b => b.setAttribute("aria-pressed", b.dataset.scope === state.scope));
}
function syncProc(){
  document.querySelectorAll(".proc input").forEach(cb => { cb.checked = processes.includes(cb.value); });
}
function render(d){
  if (!d || !d.low) return;
  lastData = d;
  const scopeLabel = { demo: "철거만", restore: "전체철거 + 원상복구", partial: "부분 철거" }[d.input.scope];
  const isAvg = state.viewMode !== "range";
  $("#rTitle").textContent = d.input.businessType + " · " + d.input.area + "평 · " + scopeLabel;
  $("#rBig").textContent = isAvg ? ("약 " + man(d.center) + "만 원") : (man(d.low) + " ~ " + man(d.high) + "만 원");
  $("#rSub").textContent = isAvg
    ? ("예상 범위 " + man(d.low) + " ~ " + man(d.high) + "만 원 · 부가세 별도")
    : ("평균값 약 " + man(d.center) + "만 원 · 부가세 별도");
  $("#rCenterLabel").textContent = isAvg ? "하한 ~ 상한" : "평균값";
  $("#rCenter").textContent = isAvg ? (man(d.low) + " ~ " + man(d.high) + "만 원") : (man(d.center) + "만 원");
  $("#rPp").textContent = isAvg ? (man(d.perPyeong.center) + "만 원") : (man(d.perPyeong.low) + " ~ " + man(d.perPyeong.high) + "만 원");
  $("#rVat").textContent = man(d.vat) + "만 원";
  $("#rSum").textContent = man(d.center) + "만 원 (부가세 별도)";
  const rows = d.rows.concat(d.extras || []);
  let h = isAvg
    ? "<tr><th>항목</th><th>산식</th><th class='amt'>평균(만 원)</th></tr>"
    : "<tr><th>항목</th><th>산식</th><th class='amt'>금액(만 원)</th></tr>";
  for (const r of rows) {
    const rAvg = Math.round(((Number(r.low) || 0) + (Number(r.high) || 0)) / 2);
    const val = isAvg ? ("약 " + man(rAvg)) : (man(r.low) + " ~ " + man(r.high));
    h += "<tr><td>" + r.name + "</td><td><span class='ev'>" + r.calc + "</span></td><td class='amt'>" + val + "</td></tr>";
  }
  $("#rTable").innerHTML = h;
  document.querySelectorAll(".mode button").forEach(b => b.setAttribute("aria-pressed", b.dataset.mode === state.viewMode));
  renderQuote(d);
  const grantBox = $("#rGrant");
  if (d.grant > 0) {
    grantBox.style.display = "block";
    grantBox.innerHTML = "<b>폐업 점포철거비 지원 대상이면</b> 전용면적 평당 20만 원 · 최대 600만 원까지 지원됩니다(부가세 제외).<br>이 현장 기준 최대 <b>" + man(d.grant) + "만 원</b> → 실부담 약 <b>" + man(d.netLow) + " ~ " + man(Math.max(0, d.high - d.grant)) + "만 원</b>";
  } else { grantBox.style.display = "none"; }
  const dep = Number(state.deposit) || 0;
  const back = dep - (d.center + d.vat) + d.grant;
  $("#rDeposit").textContent = back >= 0 ? man(back) + "만 원" : "부족 " + man(-back) + "만 원";
  const total = d.center || 1;
  $("#rBars").innerHTML = (d.breakdown || []).map(b => {
    const pct = Math.max(2, Math.round(b.value / total * 100));
    return "<div class='b'><div class='t'><span>" + b.name + " <span style='font-weight:400;color:#63707e;font-size:12.5px'>" + b.note + "</span></span><span>" + man(b.value) + "만</span></div><div class='g'><i style='width:" + Math.min(100, pct) + "%'></i></div></div>";
  }).join("");
  $("#rFlags").innerHTML = (d.flags || []).map(f => "<div class='flag'>" + f + "</div>").join("");
}
const OPT_KEY = "cheolsu.qopt.v1";
function loadOpts(){
  try {
    const raw = JSON.parse(localStorage.getItem(OPT_KEY) || "{}");
    if (raw.opts) Object.assign(state.opts, raw.opts);
    if (raw.me) Object.assign(ME, raw.me);
    if (raw.partner) Object.assign(PARTNER, raw.partner);
  } catch (e) {}
  const side = state.opts.side || "none";
  document.querySelectorAll(".qopt .side button").forEach(b => b.setAttribute("aria-pressed", b.dataset.side === side));
  document.querySelectorAll(".qopt label.chk input").forEach(cb => { cb.checked = !!state.opts[cb.dataset.opt]; });
  $("#qseller").classList.toggle("on", side !== "none");
  showSellerBox(side);
  ["me", "partner"].forEach((k) => {
    const box = $("#qbox_" + k);
    if (!box) return;
    box.querySelectorAll("input").forEach((i) => { i.value = (k === "me" ? ME : PARTNER)[i.dataset.f] || ""; });
  });
}
function saveOpts(){
  try { localStorage.setItem(OPT_KEY, JSON.stringify({ opts: state.opts, me: ME, partner: PARTNER })); } catch (e) {}
}
const ME = { name: "철수 바로 정리", ceo: "이강영", tel: "010-9947-0078", biz: "" };
const PARTNER = { name: "", ceo: "", tel: "", biz: "" };
function showSellerBox(side){
  const me = $("#qbox_me"), pt = $("#qbox_partner");
  if (me) me.style.display = side === "me" ? "contents" : "none";
  if (pt) pt.style.display = side === "partner" ? "contents" : "none";
}
function sellerOf(){
  if (state.opts.side === "me") return ME;
  if (state.opts.side === "partner") return PARTNER;
  return null;
}

function quoteSheet(d){
  const isAvg = state.viewMode !== "range";
  const scopeLabel = { demo: "철거만", restore: "전체철거 + 원상복구", partial: "부분 철거" }[d.input.scope];
  const today = new Date();
  const day = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  const rows = d.rows.concat(d.extras || []);
  let h = "<div class='qh'><div><b>철수 바로 정리</b><span>상가 철거·원상복구</span></div><div style='text-align:right'><span>견적일 " + day + "</span><br><span>견적번호 " + esc(d.quoteNo || "-") + "</span></div></div>";
  h += "<div class='qmeta'>";
  h += "<div><i>업종</i><span>" + esc(d.input.businessType) + "</span></div>";
  h += "<div><i>면적</i><span>" + esc(d.input.area) + "평</span></div>";
  h += "<div><i>층 / 승강기</i><span>" + esc(d.input.floor) + " · " + esc(d.input.elevator) + "</span></div>";
  h += "<div><i>공사 범위</i><span>" + scopeLabel + "</span></div>";
  h += "</div>";
  const showBasis = state.opts.basis !== false;
  h += "<table><tr><th>항목</th>" + (showBasis ? "<th>산출 근거</th>" : "") + "<th class='amt'>" + (isAvg ? "평균(만 원)" : "금액(만 원)") + "</th></tr>";
  for (const r of rows) {
    const rAvg = Math.round(((Number(r.low) || 0) + (Number(r.high) || 0)) / 2);
    const val = isAvg ? man(rAvg) : man(r.low) + " ~ " + man(r.high);
    h += "<tr><td>" + esc(r.name) + "</td>" + (showBasis ? "<td><span class='ev'>" + esc(r.calc || "") + "</span></td>" : "") + "<td class='amt'>" + val + "</td></tr>";
  }
  h += "</table>";
  h += "<div class='qsum'><span>공급가액 (부가세 별도)</span><span>" + (isAvg ? "약 " + man(d.center) + "만 원" : man(d.low) + " ~ " + man(d.high) + "만 원") + "</span></div>";
  h += "<div class='qtot'><div><b>견적 금액 (부가세 별도)</b><div class='qnote' style='margin-top:2px'>부가세 " + man(d.vat) + "만 원 별도 · 현장 실측 전 예상액</div></div>";
  h += "<div class='amt'>" + (isAvg ? "약 " + man(d.center) + "만 원" : man(d.low) + " ~ " + man(d.high) + "만 원") + "</div></div>";
  if (state.opts.field !== false) {
    const f = d.input.field || {};
    const FX = [["carry_m", "반출 거리", "m"], ["stairs", "계단 반출", "층"], ["layers", "마감 겹 수", "겹"], ["night_days", "야간·주말", "일"], ["sky_lift", "사다리차", "대"], ["protect_m", "보양 구간", "m"], ["asbestos_sqm", "석면", "㎡"], ["fit_restore", "소방·급배수 원복", "건"]];
    const parts = FX.filter(([k, , u]) => Number(f[k]) > 0 && !(k === "layers" && Number(f[k]) <= 1)).map(([k, n, u]) => n + " " + f[k] + u);
    if (parts.length) h += "<div class='qnote'><b>적용한 현장 조건</b> " + parts.join(" · ") + "</div>";
  }
  if (state.opts.grant !== false && d.grant > 0) h += "<div class='qnote'><b>폐업 점포철거비 지원 대상이면</b> 전용면적 평당 20만 원·최대 600만 원(부가세 제외). 이 현장 최대 " + man(d.grant) + "만 원 → 실부담 약 " + man(d.netLow) + " ~ " + man(Math.max(0, d.high - d.grant)) + "만 원</div>";
  const flags = (d.flags || []).slice(0, 4);
  if (flags.length) h += "<div class='qnote'>" + flags.map((f) => "· " + esc(f)).join("<br>") + "</div>";
  if (state.opts.note !== false) h += "<div class='qnote'>이 견적은 조건 입력값으로 낸 예상 범위입니다. 폐기물량·반출 동선·철거 후 확인되는 내부 상태에 따라 달라지며, 낙찰 후 현장 확인을 거쳐 확정됩니다.</div>";
  return h;
}

function quoteText(d){
  if (!d) return "";
  const isAvg = state.viewMode !== "range";
  const scopeLabel = { demo: "철거만", restore: "전체철거 + 원상복구", partial: "부분 철거" }[d.input.scope];
  const seller = sellerOf();
  const L = [];
  L.push("[철수 바로 정리] 견적서");
  L.push("업종 " + d.input.businessType + " · " + d.input.area + "평 · " + scopeLabel);
  L.push("층/승강기 " + d.input.floor + " · " + d.input.elevator);
  const rows = d.rows.concat(d.extras || []);
  L.push("");
  rows.forEach((r) => {
    const rAvg = Math.round(((Number(r.low) || 0) + (Number(r.high) || 0)) / 2);
    L.push("· " + r.name + " : " + (isAvg ? "약 " + man(rAvg) : man(r.low) + "~" + man(r.high)) + "만 원");
  });
  L.push("");
  L.push("공급가액 " + (isAvg ? "약 " + man(d.center) : man(d.low) + "~" + man(d.high)) + "만 원 (부가세 별도)");
  L.push("부가세 " + man(d.vat) + "만 원");
  L.push("합계 " + (isAvg ? "약 " + man(d.center + d.vat) : man(d.low + d.vat) + "~" + man(d.high + d.vat)) + "만 원");
  if (state.opts.grant !== false && d.grant > 0) L.push("폐업 점포철거비 지원 시 최대 " + man(d.grant) + "만 원 차감 → 실부담 약 " + man(d.netLow) + "만 원부터");
  L.push("");
  L.push("현장 실측 전 예상 금액입니다. 확정 금액은 현장 확인 후 정해집니다.");
  if (seller && (seller.name || seller.ceo)) {
    L.push("");
    L.push((seller.name || "") + (seller.ceo ? " " + seller.ceo : "") + (seller.tel ? " · " + seller.tel : "") + (seller.biz ? " · 사업자 " + seller.biz : ""));
  }
  L.push("견적 링크 " + shareUrl());
  return L.join(NL);
}

function shareUrl(){
  const q = new URLSearchParams({
    t: state.businessType, a: String(state.area), sc: state.scope, fl: state.floor, el: state.elevator, sl: state.scale,
    vm: state.viewMode, p: processes.join(","),
  });
  Object.entries(state.field).forEach(([k, v]) => { if (Number(v) > 0) q.set("f" + k, String(v)); });
  Object.entries(state.options).forEach(([k, v]) => { if (v) q.set("o" + k, "1"); });
  return location.origin + "/estimate?" + q.toString();
}

function applyParams(){
  const q = new URLSearchParams(location.search);
  if (!q.toString()) return;
  const num = (k) => (q.has(k) ? Number(q.get(k)) : null);
  if (q.get("t")) state.businessType = q.get("t");
  if (num("a")) state.area = num("a");
  if (q.get("sc")) state.scope = q.get("sc");
  if (q.get("fl")) state.floor = q.get("fl");
  if (q.get("el")) state.elevator = q.get("el");
  if (q.get("sl")) state.scale = q.get("sl");
  if (q.get("vm")) state.viewMode = q.get("vm");
  if (q.has("p")) processes = q.get("p").split(",").filter(Boolean);
  Object.keys(state.field).forEach((k) => { if (q.has("f" + k)) state.field[k] = num("f" + k); });
  Object.keys(state.options).forEach((k) => { if (q.has("o" + k)) state.options[k] = true; });
  const setv = (id, v) => { const el = $("#" + id); if (el != null && v != null) el.value = v; };
  setv("area", state.area); setv("floor", state.floor); setv("elevator", state.elevator); setv("scale", state.scale);
  const FM = { f_carry: "carry_m", f_stairs: "stairs", f_layers: "layers", f_night: "night_days", f_sky: "sky_lift", f_protect: "protect_m", f_asbestos: "asbestos_sqm", f_fit: "fit_restore" };
  Object.entries(FM).forEach(([id, k]) => setv(id, state.field[k]));
  syncChips(); syncProc();
}

function renderQuote(d){
  const box = $("#qSheet");
  if (!box || !d) return;
  box.innerHTML = quoteSheet(d);
}

let timer = null;
function calc(){
  const box = $("#rWrap"); box.classList.add("loading");
  clearTimeout(timer);
  timer = setTimeout(async () => {
    try {
      const res = await fetch("/api/quick", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...state, processes }) });
      const d = await res.json();
      render(d);
    } catch (e) {
      $("#rBig").textContent = "계산을 못 했습니다";
    } finally { box.classList.remove("loading"); }
  }, 180);
}

document.querySelectorAll(".chip[data-type]").forEach(b => b.onclick = () => {
  state.businessType = b.dataset.type;
  processes = (DEFAULT_PROC[state.businessType] || DEFAULT_PROC.기타).slice();
  syncChips(); syncProc(); calc();
});
document.querySelectorAll(".scope").forEach(b => b.onclick = () => { state.scope = b.dataset.scope; syncChips(); calc(); });
document.querySelectorAll(".proc input").forEach(cb => cb.onchange = () => {
  processes = [...document.querySelectorAll(".proc input")].filter(c => c.checked).map(c => c.value);
  calc();
});
document.querySelectorAll(".opt input").forEach(cb => cb.onchange = () => { state.options[cb.value] = cb.checked; calc(); });
document.querySelectorAll(".mode button").forEach(b => b.onclick = () => { state.viewMode = b.dataset.mode; if (lastData) render(lastData); });
$("#qPrint").onclick = () => window.print();
const qSheetEl = $("#qSheet");
$("#qZoomClose").onclick = () => qSheetEl.classList.remove("zoom");
qSheetEl.addEventListener("click", (e) => {
  const t = e.target;
  if (t && t.closest && t.closest("a,input,button")) return;
  if (window.matchMedia && window.matchMedia("(min-width:521px)").matches) return;
  qSheetEl.classList.toggle("zoom");
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") qSheetEl.classList.remove("zoom"); });
document.querySelectorAll(".qopt .side button").forEach(b => b.onclick = () => {
  state.opts.side = b.dataset.side;
  document.querySelectorAll(".qopt .side button").forEach(x => x.setAttribute("aria-pressed", x === b));
  $("#qseller").classList.toggle("on", state.opts.side !== "none");
  showSellerBox(state.opts.side);
  if (lastData) renderQuote(lastData);
  saveOpts();
});
document.querySelectorAll(".qopt label.chk input").forEach(cb => cb.onchange = () => {
  state.opts[cb.dataset.opt] = cb.checked;
  if (lastData) renderQuote(lastData);
  saveOpts();
});
document.querySelectorAll(".qseller input").forEach(inp => inp.oninput = () => {
  const key = inp.closest("#qbox_me") ? "me" : "partner";
  (key === "me" ? ME : PARTNER)[inp.dataset.f] = inp.value;
  if (lastData) renderQuote(lastData);
  saveOpts();
});
loadOpts();
$("#area").oninput = (e) => { state.area = Math.max(3, Math.min(200, Number(e.target.value) || 3)); calc(); };
$("#floor").onchange = (e) => { state.floor = e.target.value; calc(); };
$("#elevator").onchange = (e) => { state.elevator = e.target.value; calc(); };
$("#scale").onchange = (e) => { state.scale = e.target.value; calc(); };
$("#deposit").oninput = (e) => { state.deposit = Number(e.target.value) || 0; calc(); };
const FIELD_MAP = { f_carry: "carry_m", f_stairs: "stairs", f_layers: "layers", f_night: "night_days", f_sky: "sky_lift", f_protect: "protect_m", f_asbestos: "asbestos_sqm", f_fit: "fit_restore" };
Object.keys(FIELD_MAP).forEach((id) => {
  const el = $("#" + id); if (!el) return;
  el.oninput = () => { state.field[FIELD_MAP[id]] = Math.max(0, Number(el.value) || 0); calc(); };
});
syncChips(); syncProc();
applyParams();
loadOpts();
calc();

/* ---------- 보내기 ---------- */
const qMsg = (t, bad) => { const m = $("#qSendMsg"); if (!m) return; m.textContent = t; m.className = "msg" + (bad ? " bad" : ""); };
async function copyText(t){
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(t); return true; }
  } catch (e) {}
  const ta = document.createElement("textarea");
  ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch (e) {}
  document.body.removeChild(ta);
  return ok;
}
$("#qSend").onclick = () => {
  const p = $("#qSendPanel");
  p.classList.toggle("on");
  if (p.classList.contains("on")) p.scrollIntoView({ behavior: "smooth", block: "center" });
};
if (!/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "")) document.querySelectorAll('.qsend .ch button[data-send="sms"]').forEach(b => b.remove());
document.querySelectorAll(".qsend .ch button").forEach(b => b.onclick = async () => {
  const kind = b.dataset.send;
  const d = lastData;
  if (!d) { qMsg("계산이 끝난 뒤에 보낼 수 있습니다.", true); return; }
  const text = quoteText(d);
  const url = shareUrl();
  const tel = ($("#qToTel").value || "").replace(/[^0-9+]/g, "");
  const mail = ($("#qToMail").value || "").trim();
  const name = ($("#qToName").value || "").trim();
  const title = "철수 바로 정리 견적서 " + d.input.businessType + " " + d.input.area + "평";

  if (kind === "kakao") {
    if (navigator.share) {
      try {
        await navigator.share({ title: title, text: text.slice(0, 900), url: url });
        qMsg("공유 창에서 카카오톡을 고르시면 됩니다.");
      } catch (e) { qMsg("공유를 취소했습니다.", true); }
    } else {
      const ok = await copyText(text + NL + url);
      qMsg(ok ? "이 브라우저는 공유를 지원하지 않아 견적서 글이 복사됐습니다. 카카오톡에 붙여 넣어 주세요." : "복사가 막혔습니다. 견적서 글 복사를 눌러 주세요.", !ok);
    }
    return;
  }
  if (kind === "sms") {
    if (!/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "")) { qMsg("문자는 휴대폰에서만 열립니다.", true); return; }
    const head = name ? name + "님, " : "";
    const body = head + "철수 바로 정리 견적서입니다." + NL + NL + text;
    const sep = /iPhone|iPad|iPod/.test(navigator.userAgent || "") ? "&" : "?";
    location.href = "sms:" + tel + sep + "body=" + encodeURIComponent(body);
    qMsg("문자 앱을 열었습니다. 보내기 전에 내용을 확인해 주세요.");
    return;
  }
  if (kind === "mail") {
    const body = (name ? name + "님," + NL + NL : "") + text;
    location.href = "mailto:" + encodeURIComponent(mail) + "?subject=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(body);
    qMsg("메일 앱을 열었습니다. 보내기 전에 내용을 확인해 주세요.");
    return;
  }
  if (kind === "link") {
    const ok = await copyText(url);
    qMsg(ok ? "견적 링크를 복사했습니다. 같은 조건으로 열립니다." : "복사가 막혔습니다. 주소창의 링크를 그대로 보내 주세요.", !ok);
    return;
  }
  if (kind === "text") {
    const ok = await copyText(text);
    qMsg(ok ? "견적서 글을 복사했습니다. 어디든 붙여 넣으시면 됩니다." : "복사가 막혔습니다.", !ok);
    return;
  }
  if (kind === "print") { window.print(); qMsg("인쇄 창에서 PDF로 저장을 고르시면 됩니다."); return; }
});
`;

export function calcPage() {
  const procHtml = [
    ["demo_interior", "내부 철거(칸막이·천장·벽)"],
    ["demo_floor", "바닥재 철거"],
    ["kitchen", "주방 설비·후드·덕트"],
    ["restroom", "내부 화장실"],
    ["sign", "간판"],
    ["utility", "전기·설비 정리"],
  ].map(([v, l]) => `<label><input type="checkbox" value="${v}">${l}</label>`).join("");
  const optHtml = [
    ["protect", "엘리베이터·복도 보양 (12~18만)"],
    ["sky", "사다리차·스카이 작업 (25~45만)"],
    ["asbestos", "석면 조사·처리 (30~80만)"],
    ["night", "야간·심야 할증 (인건비 30%)"],
    ["reserve", "예비비 10% 포함"],
  ].map(([v, l]) => `<label><input type="checkbox" value="${v}"${v === "protect" ? " checked" : ""}>${l}</label>`).join("");

  return `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>상가 철거·원상복구 견적 계산기 | 철수 바로 정리</title>
<meta name="description" content="업종과 평수만 고르면 군산 상가 철거·원상복구 예상 비용을 항목별로 바로 계산합니다. 폐업 점포철거비 지원금 차감액까지.">
<style>${PAGE_CSS}</style></head><body>
<header class="top"><div class="in"><b>철수 바로 정리</b><a href="/">홈으로</a></div></header>
<main>
  <div class="lead">
    <h1>상가 철거·원상복구, 얼마 나올까요?</h1>
    <p>업종·평수·범위만 고르면 항목별 예상 범위가 바로 나옵니다. 연락처는 묻지 않고, 사진 없이도 계산됩니다.</p>
  </div>

  <section class="card">
    <div class="step"><i>1</i><h2>공간을 알려주세요</h2></div>
    <div class="chips" id="types">
      ${industryOrder().map((t) => `<button class="chip" data-type="${t}" aria-pressed="${t === DEFAULT_TYPE}"${RISKY[t] ? ` title="${RISKY[t]}"` : ""}>${t}${RISKY[t] ? `<b class="w">!</b>` : ""}</button>`).join("")}
    </div>
    <div class="row">
      <div class="field"><label>면적 (평)</label><input id="area" type="number" min="3" max="200" value="20"></div>
      <div class="field"><label>층</label><select id="floor"><option>1층</option><option>2층 이상</option><option>지하</option></select></div>
      <div class="field"><label>승강기</label><select id="elevator"><option>없음</option><option>있음</option></select></div>
      <div class="field"><label>규모</label><select id="scale"><option value="소">작음</option><option value="중" selected>보통</option><option value="대">큼</option></select></div>
    </div>
    <hr class="sep">
    <label style="font-size:13px;color:var(--muted)">철거 범위</label>
    <div class="scopes">
      <button class="scope" data-scope="restore" aria-pressed="false"><b>전체철거 + 원상복구</b><span>계약서 인도 기준까지 바닥·벽·천장 복구</span></button>
      <button class="scope" data-scope="demo" aria-pressed="true"><b>철거만</b><span>뜯고 폐기물 반출까지, 마감 복구는 별도</span></button>
      <button class="scope" data-scope="partial" aria-pressed="false"><b>부분 철거</b><span>간판·주방·바닥 등 고른 곳만</span></button>
    </div>
  </section>

  <section class="card">
    <div class="step"><i>2</i><h2>철거 공정을 고르세요</h2></div>
    <p class="hint" style="margin-top:0">업종을 고르면 그 업종의 전형적인 공정이 미리 체크됩니다. 빼거나 더해 보세요.</p>
    <div class="proc">${procHtml}</div>
    <hr class="sep">
    <div class="step" style="margin-bottom:6px"><i>3</i><h2>현장 조건 옵션</h2></div>
    <div class="opts opt">${optHtml}</div>
    <hr class="sep">
    <label style="font-size:13px;color:var(--muted)">현장 조건 (숫자로 넣으면 금액에 바로 붙습니다)</label>
    <div class="fgrid">
      <div class="field"><label>반출 거리 <span class="unit">m</span></label><input id="f_carry" type="number" min="0" max="200" step="5" value="10"><span class="hint">가게 문에서 차량까지</span></div>
      <div class="field"><label>계단 반출 <span class="unit">층</span></label><input id="f_stairs" type="number" min="0" max="10" step="1" value="0"><span class="hint">1층당 인건 2%</span></div>
      <div class="field"><label>마감 겹 수 <span class="unit">겹</span></label><input id="f_layers" type="number" min="1" max="3" step="1" value="1"><span class="hint">1겹 초과마다 25%</span></div>
      <div class="field"><label>야간·주말 작업 <span class="unit">일</span></label><input id="f_night" type="number" min="0" max="30" step="1" value="0"><span class="hint">1일당 인건비 30%</span></div>
      <div class="field"><label>사다리차 <span class="unit">대</span></label><input id="f_sky" type="number" min="0" max="5" step="1" value="0"><span class="hint">1대당 25~45만</span></div>
      <div class="field"><label>보양 구간 <span class="unit">m</span></label><input id="f_protect" type="number" min="0" max="200" step="10" value="0"><span class="hint">10m당 4~7만</span></div>
      <div class="field"><label>석면 처리 면적 <span class="unit">㎡</span></label><input id="f_asbestos" type="number" min="0" max="1000" step="10" value="0"><span class="hint">1㎡당 3~7만</span></div>
      <div class="field"><label>소방·급배수 원복 <span class="unit">건</span></label><input id="f_fit" type="number" min="0" max="10" step="1" value="0"><span class="hint">1건당 20~60만</span></div>
    </div>
  </section>

  <section class="result" id="rWrap">
    <div class="head">
      <div class="k" id="rTitle">식당 · 20평 · 철거만</div>
      <div class="mode" role="group" aria-label="금액 표시 방식">
        <button type="button" data-mode="avg" aria-pressed="true">평균값</button>
        <button type="button" data-mode="range" aria-pressed="false">범위</button>
      </div>
    </div>
    <div class="big" id="rBig">계산 중…</div>
    <div class="sub" id="rSub">부가세 별도 · 현장 실측 전 평균 예상액입니다</div>
    <div class="bar">
      <div><span class="k" id="rCenterLabel">하한 ~ 상한</span><b id="rCenter">–</b></div>
      <div><span class="k">평당 단가</span><b id="rPp">–</b></div>
      <div><span class="k">부가세 10%</span><b id="rVat">–</b></div>
    </div>
  </section>

  <section class="card">
    <div class="step"><i>4</i><h2>항목별로 이렇게 나옵니다</h2></div>
    <table id="rTable"></table>
    <div class="sumline"><span>공급가액 기준값</span><span id="rSum"></span></div>
    <div class="grant" id="rGrant" style="display:none"></div>
    <div class="row" style="margin-top:14px">
      <div class="field"><label>임대 보증금 (만 원)</label><input id="deposit" type="number" value="3000" step="100"></div>
      <div class="field"><label>보증금 정산 예상(지원금 반영)</label><div style="font-size:16px;font-weight:700;color:var(--ink);padding:10px 0" id="rDeposit">–</div></div>
    </div>
    <p class="note" style="margin-top:10px">보증금 정산은 지원금이 승인되고 세금계산서로 정산됐을 때를 가정한 참고값입니다. 실제 반환은 임대인과 협의에 따릅니다.</p>
  </section>

  <section class="card">
    <div class="step"><i>5</i><h2>비용은 이렇게 쪼개집니다</h2></div>
    <div class="bars" id="rBars"></div>
    <div id="rFlags"></div>
    <p class="note" style="margin-top:12px">항목이 빠진 견적은 계약 후 추가금으로 돌아옵니다. 인건·폐기물·운반·마감복구가 골고루 들어있는지 꼭 비교하세요.</p>
    <div class="cta no-print">
      <a class="btn" href="/#apply">현장이 사진으로 정확히 받기</a>
      <a class="btn line" href="/">홈으로</a>
    </div>
  </section>

  <section class="card" id="qCard">
    <div class="step"><i>6</i><h2>견적서 미리보기</h2></div>
    <p class="hint no-print" style="margin-top:0">위에서 고른 조건이 그대로 반영됩니다. 인쇄를 누르면 이 견적서만 A4 한 장으로 나옵니다.</p>
    <div class="qopt no-print">
      <div class="side" role="group" aria-label="발신 정보">
        <button type="button" data-side="none" aria-pressed="true">정보 없음</button>
        <button type="button" data-side="me" aria-pressed="false">내 정보</button>
        <button type="button" data-side="partner" aria-pressed="false">협력업체</button>
      </div>
      <label class="chk"><input type="checkbox" data-opt="field" checked>현장 조건</label>
      <label class="chk"><input type="checkbox" data-opt="grant" checked>지원금 안내</label>
      <label class="chk"><input type="checkbox" data-opt="basis" checked>산출 근거</label>
      <label class="chk"><input type="checkbox" data-opt="note" checked>유의사항</label>
    </div>
    <div class="qseller" id="qseller">
      <div id="qbox_me" style="display:contents">
        <div class="field"><label>상호</label><input type="text" data-f="name" placeholder="철수 바로 정리"></div>
        <div class="field"><label>대표</label><input type="text" data-f="ceo" placeholder="이강영"></div>
        <div class="field"><label>연락처</label><input type="text" data-f="tel" placeholder="010-0000-0000"></div>
        <div class="field"><label>사업자번호</label><input type="text" data-f="biz" placeholder="000-00-00000"></div>
      </div>
      <div id="qbox_partner" style="display:contents">
        <div class="field"><label>협력업체명</label><input type="text" data-f="name" placeholder="업체 이름"></div>
        <div class="field"><label>대표</label><input type="text" data-f="ceo" placeholder="대표자"></div>
        <div class="field"><label>연락처</label><input type="text" data-f="tel" placeholder="010-0000-0000"></div>
        <div class="field"><label>사업자번호</label><input type="text" data-f="biz" placeholder="000-00-00000"></div>
      </div>
    </div>
    <p class="hint no-print" id="qZoomHint">견적서를 탭하면 화면 가득 크게 볼 수 있습니다. 다시 탭하거나 닫기를 누르면 돌아갑니다.</p>
    <div class="qsheet" id="qSheet"><p class="qnote">계산 중…</p></div>
    <button class="qzoom-close no-print" id="qZoomClose" type="button">닫기</button>
    <div class="cta no-print" style="margin-top:12px">
      <button class="btn" id="qPrint" type="button">견적서 인쇄 / PDF 저장</button>
      <button class="btn line" id="qSend" type="button">보내기</button>
      <a class="btn line" href="/#apply">사진으로 정확히 받기</a>
    </div>
    <div class="qsend no-print" id="qSendPanel">
      <div class="who">
        <input id="qToName" type="text" placeholder="받는 분 이름 (선택)" autocomplete="name">
        <input id="qToTel" type="tel" inputmode="numeric" placeholder="휴대폰 번호 (문자용, 선택)">
        <input id="qToMail" type="email" inputmode="email" placeholder="이메일 주소 (메일용, 선택)" autocomplete="email">
      </div>
      <div class="ch">
        <button type="button" data-send="kakao">카카오톡으로 보내기 <small>공유 창</small></button>
        <button type="button" data-send="sms">문자로 보내기 <small>SMS</small></button>
        <button type="button" data-send="mail">이메일로 보내기 <small>메일</small></button>
        <button type="button" data-send="link">견적 링크 복사 <small>URL</small></button>
        <button type="button" data-send="text">견적서 글 복사 <small>텍스트</small></button>
        <button type="button" data-send="print">PDF로 저장 <small>인쇄</small></button>
      </div>
      <div class="msg" id="qSendMsg"></div>
    </div>
  </section>

  <p class="note">이 계산기는 군산 기준 개발 단가와 업종 평균 구성으로 낸 추정치입니다. 현장 상태·폐기물량·반출 동선에 따라 달라지며, 확정 금액은 현장 확인 후 정해집니다. 상가·매장 살림의 계약서 특약과 임대 당시 상태가 원상복구 범위의 기준입니다.</p>
</main>
<script>${PAGE_JS.replace("__INDUSTRY_SETS__", () => JSON.stringify(INDUSTRY_SETS))}</script>
</body></html>`;
}
