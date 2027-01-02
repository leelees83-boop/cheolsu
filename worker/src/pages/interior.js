// /interior — 상가 인테리어(개업·리모델링) 견적 화면
// 흐름: 공간셈(gonggansem.com) 벤치마킹 — 업종 → 평수 → 층 → 마감 수준 → 현장 조건 → 남길 시설 → 공종별 견적서
import { shell, QUOTE_CSS } from "./ui.js";
import { TYPES, LEVELS, FLOORS, ALL_ITEMS, DEFAULT_ITEMS, SITE_ITEMS } from "../interior.js";

// 업종별 기본 포함 공종(DEFAULT_ITEMS)은 interior.js 한 곳에서 온다(Firestore config.interior).
const SITE_LABEL = { duct: "배기 덕트", gas: "가스", power: "전기 용량", bath: "화장실", facade: "외부(파사드)" };

const EXTRA_CSS = `
.wiz .step{border-top:1px dashed var(--line);padding-top:14px;margin-top:14px}
.wiz .step:first-child{border-top:0}
.step-h{display:flex;align-items:baseline;gap:8px;margin-bottom:8px}
.step-h b{font-size:16px;color:var(--ink)}
.step-h span{font-size:12.5px;color:var(--muted)}
.types{display:flex;gap:6px;flex-wrap:wrap}
.types button{font:inherit;font-size:14px;padding:9px 14px;border-radius:11px;border:1px solid var(--line);background:#fff;color:var(--body);cursor:pointer}
.types button.on{background:var(--navy);border-color:var(--navy);color:#fff;font-weight:700}
.presets{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.presets button{font:inherit;font-size:13px;padding:5px 10px;border-radius:99px;border:1px solid var(--line);background:#fff;cursor:pointer}
.conds{display:grid;grid-template-columns:1fr;gap:8px}
.cond{display:flex;justify-content:space-between;align-items:center;gap:10px;border-bottom:1px solid var(--soft);padding:7px 0}
.cond span{font-size:14.5px;color:var(--ink)}
.cond .seg label{padding:5px 9px;font-size:13px}
.reuse{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}
.reuse label{display:flex;gap:6px;align-items:center;font-size:14px;border:1px solid var(--line);border-radius:10px;padding:7px 9px;cursor:pointer;background:#fff;transition:background .15s,border-color .15s}
.reuse label.on{border-color:var(--navy);background:#EDF2EA;color:var(--navy);font-weight:700}
.reuse input{width:auto;margin:0}
.reuse-tools{grid-column:2;display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px}
.reuse-tools .rcnt{font-size:12.5px;font-weight:700;color:var(--navy);background:#EDF2EA;border-radius:99px;padding:3px 10px}
.reuse-tools button{font:inherit;font-size:12.5px;padding:4px 9px;border-radius:99px;border:1px solid var(--line);background:#fff;color:var(--body);cursor:pointer}
.qconfirm{background:#F7F3E8;border:1.5px solid #2C472C;border-radius:12px;padding:11px 12px;margin-bottom:10px}
.qconfirm .qc-top{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.qconfirm .qc-label{font-size:12px;font-weight:700;color:#2C472C}
.qconfirm .qc-cnt{font-size:12px;color:var(--muted)}
.qconfirm .qc-amt{font-size:22px;font-weight:800;color:var(--ink);letter-spacing:-.02em;margin:3px 0 1px;line-height:1.2}
.qconfirm .qc-sub{font-size:12px;color:var(--muted)}
.qconfirm .qc-meta{font-size:12px;color:var(--body);margin-top:6px;padding-top:6px;border-top:1px dashed var(--line)}
.qconfirm .qc-act{display:flex;gap:6px;margin-top:8px}
.qconfirm .qc-act .btn{flex:1}
.qslider{background:#fff;border:1.5px solid #2C472C;border-radius:12px;padding:10px 12px;margin-bottom:8px}
.qslider .qs-top{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.qslider .qs-label{font-size:12px;font-weight:700;color:#2C472C}
.qslider .qs-pct{font-size:11.5px;color:var(--muted)}
.qslider .qs-row{display:flex;align-items:center;gap:8px;margin-top:6px}
.qslider input[type=range]{flex:1;accent-color:#2C472C;height:6px;cursor:pointer;margin:0}
.qslider input[type=number]{width:92px;padding:6px 8px;font-size:13.5px;font-weight:700;text-align:right;border:1px solid var(--line);border-radius:8px;color:var(--ink)}
.qslider .qs-unit{font-size:12px;color:var(--muted);white-space:nowrap}
.qslider .qs-scale{display:flex;justify-content:space-between;font-size:11px;color:var(--muted);margin-top:3px}
.qslider .qs-snaps{display:flex;gap:5px;margin-top:7px}
.qslider .qs-snaps button{flex:1;font:inherit;font-size:11.5px;padding:4px 6px;border-radius:99px;border:1px solid var(--line);background:#fff;color:var(--body);cursor:pointer}
.qslider .qs-snaps button.on{background:#2C472C;border-color:#2C472C;color:#fff;font-weight:700}
.qdock{position:fixed;left:0;right:0;bottom:0;z-index:990;background:#fff;border-top:2px solid #2C472C;box-shadow:0 -4px 18px rgba(44,71,44,.12);padding:9px 14px calc(9px + env(safe-area-inset-bottom,0px))}
.qdock-in{max-width:1120px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px}
.qdock-info{min-width:0}
.qdock-sub{font-size:11.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qdock-amt{font-size:19px;font-weight:800;color:var(--ink);letter-spacing:-.02em;line-height:1.2;white-space:nowrap}
.qdock-amt small{font-size:12px;font-weight:600;color:var(--muted);margin-left:5px}
.qdock-btn{flex-shrink:0;white-space:nowrap;padding:10px 16px;font-size:14px;font-weight:700}
.result .big{font-size:29px;font-weight:800;color:var(--ink);letter-spacing:-.02em;margin:2px 0}
.result .sub{font-size:13.5px;color:var(--muted)}
.assume{color:var(--orange);font-weight:700}
.noinc{font-size:13px;color:var(--muted);margin:6px 0 0;padding-left:16px}
.noinc li{margin:2px 0}
#qSheet .qsheet{background:#fff;border:2.5px solid #2C472C;border-radius:12px;padding:18px}
#qSheet.zoom{position:fixed;inset:0;z-index:99990;background:#F7F3E8;overflow:auto;padding:10px}
#qSheet.zoom .qsheet{max-width:860px;margin:0 auto}
#qZoomClose{display:none}
#qSheet.zoom~#qZoomClose{display:block;position:fixed;right:14px;bottom:18px;z-index:99999;background:#2C472C;color:#fff;border:0;border-radius:999px;padding:12px 20px;font-size:15px;font-weight:700}
.qsend{display:none;margin-top:10px}
.qsend.on{display:block}
.qsend input{max-width:260px;margin-bottom:6px}
.qsend .ch{display:flex;gap:6px;flex-wrap:wrap}
.qsend .ch button{font:inherit;font-size:14px;padding:9px 13px;border-radius:10px;border:1px solid var(--navy);background:#fff;color:var(--navy);cursor:pointer}
#interiorSendMsg{font-size:13.5px;color:var(--muted);margin-top:6px}
@media(max-width:600px){.reuse{grid-template-columns:repeat(2,1fr);gap:6px}.reuse label{padding:7px 8px;font-size:13px;line-height:1.25}.result .big{font-size:24px}.qdock-amt{font-size:16px}.qdock-amt small{display:none}.qdock-btn{padding:9px 13px;font-size:13.5px}}
/* 위아래 여백 압축 */
main{padding:12px 12px 96px}
.card{padding:13px 14px;margin-bottom:10px;border-radius:14px}
h1{font-size:23px;margin:0 0 2px;letter-spacing:-.015em;line-height:1.3}
.wiz .step{padding-top:9px;margin-top:9px}
.step-h{margin-bottom:6px}
.step-h b{font-size:15.5px;line-height:1.35}
.step-h span{font-size:12.5px;line-height:1.4;color:var(--muted)}
.types button{font-size:13.5px;padding:7px 11px}
.presets button{padding:4px 9px;font-size:12.5px}
.cond{padding:5px 0}
.reuse label{padding:5px 8px;font-size:13.5px}
.result .big{font-size:26px;margin:0}
table td,table th{padding:6px 3px}
#rRows td{padding:6px 3px}
#rRows .ev{font-size:12px;line-height:1.45}
#qSheet .qsheet{padding:13px 16px}
.q-tot{flex-wrap:wrap;align-items:flex-end}
.q-tot .amt{white-space:normal;text-align:right}
#qSheet .qline{padding:6px 2px}
.qline{padding:6px 2px}
.qbiz{padding:8px 10px;line-height:1.65;margin-bottom:9px}
.qhead{padding-bottom:8px;margin-bottom:9px}
.qsec{margin-top:9px}
.result{margin-top:0}
/* 넓은 화면에서는 가로로 펼친다 — 왼쪽 선택, 오른쪽 견적 */
main{max-width:1120px}
.wrap{display:grid;grid-template-columns:1fr 392px;gap:12px;align-items:start}
.wiz .step{display:grid;grid-template-columns:150px 1fr;gap:2px 14px;align-items:start;padding-top:9px;margin-top:9px}
.wiz .step-h{flex-direction:column;align-items:flex-start;gap:0;margin:0}
.wiz .step>.types,.wiz .step>#area,.wiz .step>#conds,.wiz .step>.reuse,.wiz .step>.presets{grid-column:2}
.wiz .step>.presets{margin-top:4px}
.wiz .step>#floors,.wiz .step>#levels,.wiz .step>#types{grid-column:2}
.result{position:sticky;top:58px}
.frombox{display:none}
.frombox.on{display:block;margin:-2px 0 10px;border:1.5px solid #2C472C;background:#F7F3E8;border-radius:12px;padding:10px 12px}
.frombox .fb-h{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap}
.frombox .fb-h b{font-size:13.5px;color:var(--ink)}
.frombox .fb-h a{font-size:12.5px;color:var(--navy)}
.frombox .photos{grid-template-columns:repeat(6,1fr);margin-top:7px}
.frombox .photos img{aspect-ratio:1;border-radius:7px}
.frombox p{margin:5px 0 0;font-size:12px;color:var(--muted)}
.quoteCard{position:sticky;top:58px;padding:12px}
.qbar{display:flex;align-items:center;gap:8px;justify-content:space-between;margin-bottom:8px;flex-wrap:nowrap}
.qbar b{font-size:15px;color:var(--ink);white-space:nowrap}
.qbar .muted{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qbar .sp{flex:1}
.qbar .btn{white-space:nowrap;flex-shrink:0}
.quoteCard #qSheet .qsheet{border-width:2px;padding:12px 13px}
.quoteCard .qhead h1{font-size:20px;letter-spacing:.22em}
.quoteCard .qhead .brand{font-size:13px}
.quoteCard .qno{font-size:11px}.quoteCard .qno b{font-size:12.5px}
.quoteCard .qbiz{font-size:11.5px;padding:7px 9px;line-height:1.6;margin-bottom:8px}
.quoteCard .qsec{margin-top:7px}
.quoteCard .qsec-h{font-size:12px;padding:4px 8px}
.quoteCard .q-l b{font-size:13px}.quoteCard .q-spec{font-size:11px}
.quoteCard .q-a{font-size:13px}
.quoteCard .q-tot b{font-size:14px}.quoteCard .q-tot .amt{font-size:18px}
.quoteCard .qterms{font-size:11px}
.cond{display:grid;grid-template-columns:1fr auto}
@media(max-width:900px){
  .wrap{grid-template-columns:1fr}
  .wiz .step{display:block}
  .wiz .step-h{flex-direction:row;align-items:baseline;gap:8px;margin-bottom:6px}
  .result{position:static}
}
@media(max-width:600px){main{max-width:none}h1{font-size:21px}}
@media print{
  @page{size:A4;margin:12mm}
  .quoteCard{position:static;border:0;padding:0;margin:0}
  .qbar{display:none!important}
  header.top,.no-print,.wiz,.toast,#qZoomClose,.qdock,.qconfirm,.qslider{display:none!important}
  body{background:#fff}
  main{max-width:none;margin:0;padding:0}
  .card{border:0;border-radius:0;padding:0;margin:0}
  #qSheet .qsheet{border:0;padding:0}
}
`;

const BODY = `
<header class="top"><b>철수 바로 정리 · 인테리어 견적</b><a href="/">처음으로</a></header>
<main>
 <div class="wrap">
  <section class="card wiz">
    <div id="fromBox" class="frombox"></div>
    <h1>내 가게 공사비, 고르는 대로 바로</h1>
    <p class="muted" style="margin:0 0 6px">몇 번만 고르면 공종별 견적서가 나옵니다. 회원가입 없음 · 참고용 견적 · 실측 후 확정 · 부가세 별도.</p>
    <div class="step">
      <div class="step-h"><b>01 어떤 가게인가요?</b><span>업종에 따라 기본 공사 범위가 달라집니다</span></div>
      <div class="types" id="types"></div>
    </div>
    <div class="step">
      <div class="step-h"><b>02 평수</b><span>전용 면적(평)</span></div>
      <input id="area" type="number" min="3" max="300" step="1" value="20" style="max-width:140px">
      <div class="presets" id="presets"></div>
    </div>
    <div class="step">
      <div class="step-h"><b>03 몇 층인가요?</b><span>2층 이상·지하는 운반비 8% 가산</span></div>
      <div class="seg" id="floors"></div>
    </div>
    <div class="step">
      <div class="step-h"><b>04 어느 수준으로?</b><span>공종마다 따로 바꾸실 일은 다음 단계에서 맞춥니다</span></div>
      <div class="seg" id="levels"></div>
    </div>
    <div class="step">
      <div class="step-h"><b>05 현장 조건</b><span>있음은 06에 넣고 없음은 뺍니다 · 모름은 고른 공종에 '가정'으로 표시합니다</span></div>
      <div class="conds" id="conds"></div>
    </div>
    <div class="step">
      <div class="step-h"><b>06 넣을 공종 고르기</b><span>고른 공종만 견적에 넣습니다</span></div>
      <div class="reuse-tools">
        <span class="rcnt" id="reuseCnt">0개 선택</span>
        <button type="button" id="reDefault">업종 기본</button>
        <button type="button" id="reAll">전체 선택</button>
        <button type="button" id="reNone">전체 해제</button>
      </div>
      <div class="reuse" id="reuse"></div>
    </div>
  </section>

  <section class="card quoteCard" id="qCard">
    <div class="qslider no-print" id="qSliderBox">
      <div class="qs-top"><span class="qs-label">확정 금액 고르기 · 10만 원 단위</span><span class="qs-pct" id="qsPct">중간 50%</span></div>
      <div class="qs-row">
        <input id="qsRange" type="range" min="0" max="0" step="10" value="0" aria-label="확정 금액 슬라이더">
        <input id="qsNum" type="number" min="0" max="0" step="10" value="0" aria-label="확정 금액 직접 입력">
        <span class="qs-unit">만 원</span>
      </div>
      <div class="qs-scale"><span id="qsMin">0만</span><span id="qsMid">0만</span><span id="qsMax">0만</span></div>
      <div class="qs-snaps">
        <button type="button" data-snap="0">최저가</button>
        <button type="button" data-snap="0.5" class="on">중간가</button>
        <button type="button" data-snap="1">최고가</button>
      </div>
    </div>
    <div class="qconfirm no-print" id="qConfirm">
      <div class="qc-top"><span class="qc-label">고정가 견적 합계</span><span class="qc-cnt" id="qcCnt">계산 중…</span></div>
      <div class="qc-amt" id="qcAmt">-</div>
      <div class="qc-sub" id="qcSub">고르는 대로 실시간 계산됩니다 · VAT 별도</div>
      <div class="qc-meta" id="qcMeta"></div>
      <div class="qc-act">
        <button class="btn small" id="qcConfirmBtn" type="button">견적 확정 / 보내기</button>
        <button class="btn small line" id="qcPrintBtn" type="button">인쇄</button>
      </div>
    </div>
    <div class="row qbar">
      <b>견적서</b>
      <span class="muted" id="qHint">고르는 대로 바로 바뀝니다</span>
      <span class="sp"></span>
    </div>
    <div id="qSheet"></div>
    <div class="cta no-print" id="qCta" style="margin-top:10px">
      <button class="btn wide" id="qSendBig" type="button">이 견적서 보내기</button>
      <button class="btn line" id="qPrintBig" type="button">인쇄 / PDF</button>
    </div>
    <div class="qsend" id="qSendPanel">
      <input id="qToName" placeholder="받으실 분 이름">
      <input id="qToTel" placeholder="휴대폰 (- 없이)" inputmode="tel">
      <input id="qToMail" placeholder="이메일">
      <div class="ch">
        <button type="button" data-send="kakao">카카오톡</button>
        <button type="button" data-send="sms">문자</button>
        <button type="button" data-send="mail">이메일</button>
        <button type="button" data-send="copy">글 복사</button>
      </div>
      <div id="interiorSendMsg"></div>
    </div>
  </section>
  <button id="qZoomClose" type="button">닫기</button>
</main>
<div class="qdock no-print" id="qDock">
  <div class="qdock-in">
    <div class="qdock-info">
      <div class="qdock-sub" id="dockSub">실시간 예상 합계 · 계산 중…</div>
      <div class="qdock-amt" id="dockAmt">-</div>
    </div>
    <button class="btn qdock-btn" id="dockBtn" type="button">견적 확정</button>
  </div>
</div>
`;

const PAGE_JS = `
const TYPES = __TYPES__;
const ALL_ITEMS = __ITEMS__;
const DEFAULTS = __DEFAULTS__;
const SITE_ITEMS = __SITE__;
const state = { type: TYPES[0], area: 20, level: "표준", floor: "1층", items: DEFAULTS[TYPES[0]].slice(), site: { duct: "모름", gas: "모름", power: "모름", bath: "모름", facade: "모름" } };
let last = null;
let pickRatio = 0.5;
let pickedAmt = 0;
const TYPE_MAP = { "식당": "한식·분식", "한식": "한식·분식", "분식": "한식·분식", "주점": "주점", "주점": "주점", "카페": "카페·디저트", "디저트": "카페·디저트", "베이커리": "카페·디저트", "치킨": "치킨·호프", "호프": "치킨·호프", "고기": "고기·구이", "구이": "고기·구이", "일식": "일식·중식", "중식": "일식·중식" };
const FROMS = new URLSearchParams(location.search).get("from");

function loadFrom() {
  if (!FROMS || !/^[a-f0-9]{32}$/.test(FROMS)) return;
  fetch("/api/r/" + FROMS).then((r) => (r.ok ? r.json() : null)).then((d) => {
    if (!d) return;
    const m = d.meta || {};
    if (TYPE_MAP[m.businessType]) state.type = TYPE_MAP[m.businessType];
    state.items = (DEFAULTS[state.type] || DEFAULTS["기타"]).slice();
    if (Number(m.area) > 0) { state.area = Math.min(300, Number(m.area)); $("#area").value = state.area; }
    if (["1층", "2층 이상", "지하"].includes(m.floor)) state.floor = m.floor;
    const box = $("#fromBox");
    let html = '<div class="fb-h"><b>판정서 사진에서 가져온 기본 정보</b><a href="/estimate?' + new URLSearchParams({ t: m.businessType || "기타", a: String(m.area || 20), fl: m.floor || "1층", el: m.elevator || "없음", sc: m.scope || "철거" }).toString() + '">철거·정리 견적으로 가기 →</a></div>';
    html += '<p>' + [m.businessType, (m.area ? m.area + "평" : ""), m.floor].filter(Boolean).join(" · ") + ' <span class="assume">고쳐도 됩니다</span></p>';
    if (d.photoCount) {
      html += '<div class="photos">';
      for (let i = 0; i < Math.min(d.photoCount, 6); i++) html += '<img src="/api/r/' + FROMS + "/photo/" + i + '" alt="접수 사진 ' + (i + 1) + '" loading="lazy">';
      html += "</div>";
    }
    box.innerHTML = html; box.classList.add("on");
    renderControls(); calc();
  }).catch(() => {});
}
loadFrom();

function chips(box, list, cur, onPick) {
  box.innerHTML = "";
  list.forEach((v) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = v; b.className = v === cur ? "on" : "";
    b.onclick = () => { onPick(v); };
    box.append(b);
  });
}
function renderControls() {
  chips($("#types"), TYPES, state.type, (v) => { state.type = v; state.items = DEFAULTS[v].slice(); renderControls(); calc(); });
  chips($("#levels"), ["실속", "표준", "고급"], state.level, (v) => { state.level = v; renderControls(); calc(); });
  chips($("#presets"), [5, 10, 15, 20, 30, 50], state.area, (v) => { state.area = v; $("#area").value = v; calc(); });
  const fl = $("#floors"); fl.innerHTML = "";
  ["1층", "2층 이상", "지하"].forEach((v) => {
    const l = document.createElement("label");
    l.className = "chip" + (state.floor === v ? " on" : "");
    l.style.cssText = "display:inline-flex;gap:5px;align-items:center;padding:8px 12px;border:1px solid var(--line);border-radius:99px;cursor:pointer;font-size:14px";
    const i = document.createElement("input"); i.type = "radio"; i.name = "floor"; i.style.width = "auto"; i.checked = state.floor === v;
    i.onchange = () => { state.floor = v; renderControls(); calc(); };
    l.append(i, document.createTextNode(v)); fl.append(l);
  });
  const cond = $("#conds"); cond.innerHTML = "";
  Object.entries({ duct: "배기 덕트", gas: "가스", power: "전기 용량", bath: "화장실", facade: "외부(파사드)" }).forEach(([k, label]) => {
    const row = document.createElement("div"); row.className = "cond";
    const s = document.createElement("span"); s.textContent = label;
    const seg = document.createElement("div"); seg.className = "seg";
    ["있음", "없음", "모름"].forEach((v) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = v; b.className = "chip" + (state.site[k] === v ? " on" : "");
      b.onclick = () => {
        state.site[k] = v;
        // 있음 → 06에 체크, 없음 → 06에서 해제, 모름 → 고른 그대로 (가정 표시만)
        const code = SITE_ITEMS[k];
        if (code && v === "있음" && !state.items.includes(code)) state.items = [...state.items, code];
        if (code && v === "없음") state.items = state.items.filter((c) => c !== code);
        renderControls(); calc();
      };
      seg.append(b);
    });
    row.append(s, seg); cond.append(row);
  });
  const re = $("#reuse"); re.innerHTML = "";
  ALL_ITEMS.forEach((it) => {
    const on = state.items.includes(it.code);
    const l = document.createElement("label");
    l.className = on ? "on" : "";
    const cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = on;
    cb.onchange = () => {
      state.items = cb.checked ? [...new Set([...state.items, it.code])] : state.items.filter((c) => c !== it.code);
      l.className = cb.checked ? "on" : "";
      updateReuseCount();
      calc();
    };
    l.append(cb, document.createTextNode(it.name)); re.append(l);
  });
  updateReuseCount();
}

function updateReuseCount() {
  const cnt = $("#reuseCnt");
  if (cnt) cnt.textContent = state.items.length + "개 선택";
}

function setStatusLoading() {
  const qc = $("#qcCnt"), ds = $("#dockSub");
  if (qc) qc.textContent = "계산 중…";
  if (ds) ds.textContent = "실시간 합계 계산 중… · " + state.items.length + "개 선택";
}

function renderEmpty() {
  last = null;
  pickedAmt = 0;
  const meta = state.type + " " + state.area + "평 · " + state.floor + " · " + state.level;
  const sb = $("#qSliderBox"); if (sb) sb.style.opacity = ".5";
  $("#qsRange").min = 0; $("#qsRange").max = 0; $("#qsRange").value = 0; $("#qsRange").disabled = true;
  $("#qsNum").min = 0; $("#qsNum").max = 0; $("#qsNum").value = 0; $("#qsNum").disabled = true;
  $("#qsMin").textContent = "0만"; $("#qsMid").textContent = "0만"; $("#qsMax").textContent = "0만";
  $("#qsPct").textContent = "-";
  $("#qcCnt").textContent = "0개 공종";
  $("#qcAmt").textContent = "0만 원";
  $("#qcSub").textContent = "06에서 넣을 공종을 하나 이상 골라 주세요";
  $("#qcMeta").textContent = meta;
  $("#dockSub").textContent = "실시간 예상 합계 · 0개 공종";
  $("#dockAmt").innerHTML = "0만 원";
  $("#qSheet").innerHTML = '<div class="qsheet"><div class="qhead"><div><h1>견 적 서</h1><div class="brand">철수 바로 정리 · 상가 인테리어</div></div>' +
    '<div class="qno">' + new Date().toLocaleDateString("ko-KR") + '<b>' + meta + '</b></div></div>' +
    '<p class="muted" style="padding:18px 4px;text-align:center;margin:0">06에서 견적에 넣을 공종을 선택해 주세요.</p></div>';
}

function round10(v) { return Math.round(v / 10) * 10; }
function clampPicked(d, val) {
  const lo = d.totals.low, hi = d.totals.high;
  if (hi <= lo) return lo;
  return Math.max(lo, Math.min(hi, round10(val)));
}
// 10만 원 단위 고정가 나누기: 고른 합계(pickedAmt)를 공종별 고정가로 나누고, 합이 정확히 맞게 맞춘다.
// 단위가 만 원이라 10 = 10만 원.
function fixedSplit(d) {
  const P = pickedAmt;
  const fa = d.totals.floorAdd || 0;
  const floorAmt = fa ? round10(P * fa / (1 + fa)) : 0;
  const base = P - floorAmt;
  const sLo = d.rows.reduce((a, r) => a + r.low, 0), sHi = d.rows.reduce((a, r) => a + r.high, 0);
  const r = sHi > sLo ? Math.max(0, Math.min(1, (base - sLo) / (sHi - sLo))) : 0.5;
  const items = d.rows.map((x) => round10(x.low + (x.high - x.low) * r));
  let diff = base - items.reduce((a, v) => a + v, 0);
  let guard = 500;
  while (diff !== 0 && guard-- > 0) {
    const up = diff > 0;
    let best = -1, room = -1;
    d.rows.forEach((x, i) => { const rm = up ? x.high - items[i] : items[i] - x.low; if (rm > room) { room = rm; best = i; } });
    if (best < 0) break;
    if (room < 10) { best = items.indexOf(Math.max.apply(null, items)); }
    items[best] += up ? 10 : -10; diff += up ? -10 : 10;
  }
  return { items, floorAmt, total: items.reduce((a, v) => a + v, 0) + floorAmt };
}
function manw(v) { return v.toLocaleString("ko-KR") + "만"; }
function syncPickedUI(d) {
  const lo = d.totals.low, hi = d.totals.high;
  const span = Math.max(0, hi - lo);
  const ratio = span > 0 ? Math.max(0, Math.min(1, (pickedAmt - lo) / span)) : 0.5;
  pickRatio = ratio;
  const pct = Math.round(ratio * 100);
  const pickedTxt = pickedAmt.toLocaleString("ko-KR") + "만 원";
  const ppPicked = Math.round((pickedAmt / d.input.area) * 10) / 10;
  const cntTxt = d.rows.length + "개 공종 반영";
  const meta = d.input.type + " " + d.input.area + "평 · " + d.input.floor + " · " + d.input.level;
  const sb = $("#qSliderBox"); if (sb) sb.style.opacity = "1";
  const rg = $("#qsRange"), num = $("#qsNum");
  rg.disabled = false; num.disabled = false;
  rg.min = lo; rg.max = hi; rg.step = 10; rg.value = pickedAmt;
  num.min = lo; num.max = hi; num.step = 10; num.value = pickedAmt;
  $("#qsMin").textContent = lo.toLocaleString("ko-KR") + "만";
  $("#qsMid").textContent = round10((lo + hi) / 2).toLocaleString("ko-KR") + "만";
  $("#qsMax").textContent = hi.toLocaleString("ko-KR") + "만";
  $("#qsPct").textContent = "범위 내 " + pct + "%";
  document.querySelectorAll(".qs-snaps button").forEach((b) => {
    const sv = Number(b.dataset.snap);
    b.classList.toggle("on", Math.abs(sv - ratio) < 0.04);
  });
  $("#qcCnt").textContent = cntTxt + " · 고정가";
  $("#qcAmt").textContent = pickedTxt;
  $("#qcSub").textContent = "10만 원 단위 고정가 · 평당 " + ppPicked + "만 · VAT 별도";
  $("#qcMeta").textContent = meta;
  $("#dockSub").textContent = "고정가 견적 · " + cntTxt + " · VAT 별도";
  $("#dockAmt").innerHTML = pickedTxt + "<small>평당 " + ppPicked + "만</small>";
  renderQuote(d);
}

function render(d) {
  last = d;
  const lo = d.totals.low, hi = d.totals.high;
  pickedAmt = clampPicked(d, lo + (hi - lo) * pickRatio);
  syncPickedUI(d);
}

function renderQuote(d) {
  const fx = fixedSplit(d);
  const area = d.input.area;
  const rows = d.rows.map((r, i) => {
    const amt = fx.items[i];
    const spec = r.unit === "py" ? area + "평 × 평당 " + (Math.round((amt / area) * 10) / 10) + "만" : "1식";
    return '<div class="qline"><div class="q-l"><b>' + r.name + (r.assumed ? ' <span style="color:#E96E0D">(가정)</span>' : "") + '</b><span class="q-spec">' + spec + '</span></div><div class="q-a">' + manw(amt) + '</div></div>';
  }).join("") + (fx.floorAmt ? '<div class="qline"><div class="q-l"><b>자재 운반·양중</b><span class="q-spec">' + d.input.floor + ' · 공사비의 ' + Math.round(d.totals.floorAdd * 100) + '%</span></div><div class="q-a">' + manw(fx.floorAmt) + '</div></div>' : "");
  const no = d.notIncluded.map((x) => "<li>" + x + "</li>").join("");
  const ppPicked = Math.round((fx.total / area) * 10) / 10;
  $("#qSheet").innerHTML = '<div class="qsheet">' +
    '<div class="qhead"><div><h1>견 적 서</h1><div class="brand">철수 바로 정리 · 상가 인테리어</div></div>' +
    '<div class="qno">' + new Date().toLocaleDateString("ko-KR") + '<b>' + d.input.type + " " + area + "평 " + d.input.level + '</b></div></div>' +
    '<div class="qbiz"><b>공사 장소</b> <span class="blank"></span> &nbsp; <b>공사 기간</b> 실측·착공 협의<br><b>공사 범위</b> ' + d.rows.map((r) => r.name).join(", ") + ' <span class="muted">(' + d.input.floor + ")</span></div>" +
    '<div class="qsec"><div class="qsec-h">공종별 내역<span>단위: 만 원 · 10만 원 단위 · VAT 별도</span></div>' + rows + "</div>" +
    '<div class="q-tot"><b>합계</b><div class="amt">' + fx.total.toLocaleString("ko-KR") + '만 원<span class="sub">평당 ' + ppPicked + '만 · 부가세 별도</span></div></div>' +
    '<div class="qsec"><div class="qsec-h">별도 안내 · 유의사항</div><ul class="qterms"><li>위 금액에 포함되지 않는 항목:</li>' + no +
    '<li>10만 원 단위 고정가입니다. 실측 결과 공사 범위나 자재가 바뀌면 다시 견적합니다. 철거·폐기물은 별도 견적입니다.</li>' +
    '<li>현장 조건이 모름인 항목은 표준값(가정)으로 계산했습니다.</li></ul></div></div>';
}

let t = null;
function calc() {
  clearTimeout(t);
  if (!state.items.length) { renderEmpty(); return; }
  setStatusLoading();
  t = setTimeout(async () => {
    try {
      const res = await fetch("/api/interior", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(state) });
      const d = await res.json();
      if (d && d.ok) render(d); else qMsg("계산을 못 했습니다. 잠시 뒤 다시 시도해 주세요.");
    } catch (e) { qMsg("계산을 못 했습니다. 잠시 뒤 다시 시도해 주세요."); }
  }, 120);
}

$("#area").oninput = (e) => { state.area = Math.max(3, Math.min(300, Number(e.target.value) || 3)); calc(); };
$("#qsRange").oninput = (e) => { if (!last) return; pickedAmt = clampPicked(last, Number(e.target.value) || last.totals.low); syncPickedUI(last); };
$("#qsNum").onchange = (e) => { if (!last) return; pickedAmt = clampPicked(last, Number(e.target.value) || last.totals.low); syncPickedUI(last); };
document.querySelectorAll(".qs-snaps button").forEach((b) => b.onclick = () => {
  if (!last) return;
  const r = Number(b.dataset.snap);
  pickedAmt = clampPicked(last, last.totals.low + (last.totals.high - last.totals.low) * r);
  syncPickedUI(last);
});
$("#reDefault").onclick = () => { state.items = (DEFAULTS[state.type] || DEFAULTS["기타"]).slice(); renderControls(); calc(); };
$("#reAll").onclick = () => { state.items = ALL_ITEMS.map((i) => i.code); renderControls(); calc(); };
$("#reNone").onclick = () => { state.items = []; renderControls(); calc(); };
function openConfirmSend() {
  const c = $("#qCard"), p = $("#qSendPanel");
  if (c) c.scrollIntoView({ block: "start", behavior: "smooth" });
  if (p) { p.classList.add("on"); setTimeout(() => p.scrollIntoView({ block: "nearest", behavior: "smooth" }), 250); }
}
const qPrintEl = $("#qPrint"); if (qPrintEl) qPrintEl.onclick = () => window.print();
$("#qcPrintBtn").onclick = () => window.print();
$("#qcConfirmBtn").onclick = openConfirmSend;
$("#dockBtn").onclick = openConfirmSend;
const qSendEl = $("#qSend"); if (qSendEl) qSendEl.onclick = () => { $("#qSendPanel").classList.toggle("on"); };
$("#qSendBig").onclick = () => { const p = $("#qSendPanel"); p.classList.toggle("on"); if (p.classList.contains("on")) p.scrollIntoView({ block: "center", behavior: "smooth" }); };
$("#qPrintBig").onclick = () => window.print();
const qMsg = (m) => { const b = $("#interiorSendMsg"); if (b) b.textContent = m; };
function quoteText(d) {
  const fx = fixedSplit(d);
  const ppPicked = Math.round((fx.total / d.input.area) * 10) / 10;
  const lines = d.rows.map((r, i) => "· " + r.name + " : " + manw(fx.items[i]));
  if (fx.floorAmt) lines.push("· 자재 운반·양중(" + d.input.floor + ") : " + manw(fx.floorAmt));
  return "[철수 바로 정리 인테리어 견적]\\n" + d.input.type + " " + d.input.area + "평 · " + d.input.level + " · " + d.input.floor + "\\n\\n" + lines.join("\\n") + "\\n\\n합계 " + fx.total.toLocaleString("ko-KR") + "만 원 (10만 원 단위 고정가 · VAT 별도)\\n평당 " + ppPicked + "만 원 · 철거·폐기물 별도";
}
document.querySelectorAll(".qsend .ch button").forEach((b) => b.onclick = async () => {
  if (!last) return;
  const kind = b.dataset.send, text = quoteText(last);
  const tel = ($("#qToTel").value || "").replace(/[^0-9+]/g, "");
  const mail = ($("#qToMail").value || "").trim();
  const name = ($("#qToName").value || "").trim();
  if (kind === "kakao") { if (navigator.share) { navigator.share({ title: "철수 바로 정리 인테리어 견적", text: text }).catch(() => {}); qMsg("공유 창을 엽니다."); } else { try { await navigator.clipboard.writeText(text); qMsg("카카오톡에 붙여넣을 수 있게 글을 복사했습니다."); } catch (e) { qMsg("복사하지 못했습니다."); } } return; }
  if (kind === "sms") { location.href = "sms:" + tel + "?body=" + encodeURIComponent(text); qMsg("문자 앱을 엽니다."); return; }
  if (kind === "mail") { location.href = "mailto:" + mail + "?subject=" + encodeURIComponent("[철수 바로 정리] 인테리어 견적서 " + last.input.type + " " + last.input.area + "평") + "&body=" + encodeURIComponent(text); qMsg("메일 앱을 엽니다."); return; }
  try { await navigator.clipboard.writeText(text); qMsg("견적 글을 복사했습니다."); } catch (e) { qMsg("복사하지 못했습니다."); }
});

renderControls();
calc();
`;

export function interiorPage() {
  const js = PAGE_JS
    .replace("__TYPES__", JSON.stringify(TYPES))
    .replace("__ITEMS__", JSON.stringify(ALL_ITEMS))
    .replace("__DEFAULTS__", JSON.stringify(DEFAULT_ITEMS))
    .replace("__SITE__", JSON.stringify(SITE_ITEMS));
  return shell("상가 인테리어 견적 · 철수 바로 정리", BODY, js, QUOTE_CSS + EXTRA_CSS);
}
