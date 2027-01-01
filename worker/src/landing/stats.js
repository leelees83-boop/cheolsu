// 철수 바로 정리 — 첫 화면 '이용 현황' 통계 그래프 섹션 (푸터 바로 위에 워커가 주입)
// · build_landing.py 를 다시 돌려도 사라지지 않도록 site.js 가 아니라 이 모듈에서 주입한다.
// · 숫자는 모두 GET /api/stats 의 실제 집계값만 그린다(가짜·샘플 숫자 없음).
// · 글씨는 최소화하고 그래프(14일 막대+꺾은선 · 페이지별 가로 막대)를 먼저 보여 준다.

export const STATS_HTML = `<style>
#cs-stats{background:linear-gradient(180deg,#fbf6ed 0%,#f9f3e7 100%);border-top:1px solid rgba(44,71,44,.12);padding:54px 0 58px;color:#221c18}
#cs-stats .st-head{display:flex;align-items:flex-end;justify-content:space-between;gap:8px 24px;flex-wrap:wrap;margin-bottom:20px}
#cs-stats h2{margin:0;font-size:clamp(25px,3vw,36px);font-weight:800;letter-spacing:-.03em;color:#2C472C;line-height:1.25}
#cs-stats h2 .hl{background-image:linear-gradient(transparent 38%,rgba(245,174,27,.62) 38%,rgba(245,174,27,.62) 98%,transparent 98%);padding:0 .14em;margin:0 -.14em;border-radius:5px}
#cs-stats h2::after{content:"";display:block;width:40px;height:4px;margin-top:10px;border-radius:999px;background:#F5AE1B}
#cs-stats .st-note{margin:0;font-size:15px;line-height:1.5;color:#6b5f57;font-weight:500}
#cs-stats .st-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:14px}
#cs-stats .st-kpi{background:#fff;border:1px solid rgba(233,110,13,.18);border-radius:16px;padding:15px 18px 13px;box-shadow:0 12px 24px -22px rgba(110,70,15,.45);display:flex;flex-direction:column;gap:2px;min-width:0}
#cs-stats .st-kpi span{font-size:15px;font-weight:700;color:#6b5f57;letter-spacing:-.01em}
#cs-stats .st-kpi b{font-size:clamp(28px,3.2vw,40px);line-height:1.12;font-weight:800;letter-spacing:-.03em;color:#2C472C;font-variant-numeric:tabular-nums;font-feature-settings:"tnum";overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#cs-stats .st-kpi.accent{border-color:rgba(233,110,13,.4);background:linear-gradient(180deg,#fff 0%,#fff7ea 100%)}
#cs-stats .st-kpi.accent b{color:#E96E0D}
#cs-stats .st-grid{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:14px}
#cs-stats .st-card{background:#fff;border:1px solid rgba(44,71,44,.12);border-radius:18px;padding:16px 18px 14px;box-shadow:0 12px 24px -22px rgba(110,70,15,.45);min-width:0}
#cs-stats .st-ch{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px}
#cs-stats .st-ch h3{margin:0;font-size:17px;font-weight:800;letter-spacing:-.02em;color:#221c18}
#cs-stats .st-leg{display:inline-flex;align-items:center;gap:5px;font-size:13px;font-weight:600;color:#6b5f57;white-space:nowrap}
#cs-stats .st-leg .sw{display:inline-block;width:10px;height:10px;border-radius:3px;background:linear-gradient(180deg,#F5AE1B,#E96E0D);margin-right:1px}
#cs-stats .st-leg .ln{display:inline-block;width:14px;height:3px;border-radius:2px;background:#2C472C;margin:0 1px 0 8px}
#cs-stats .st-plot{min-height:200px}
#cs-stats .st-plot svg{display:block;width:100%;height:auto}
#cs-stats .st-row{display:grid;grid-template-columns:max-content minmax(0,1fr) auto;align-items:center;gap:10px;padding:5px 0}
#cs-stats .st-lab{font-size:14px;font-weight:700;color:#3f3733;white-space:nowrap}
#cs-stats .st-track{display:block;height:15px;border-radius:999px;background:#f6ecdc;overflow:hidden}
#cs-stats .st-fill{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#F5AE1B 0%,#E96E0D 100%);transition:width .5s ease}
#cs-stats .st-val{display:inline-flex;align-items:baseline;gap:4px;font-size:14px;font-weight:800;color:#2C472C;font-variant-numeric:tabular-nums;white-space:nowrap}
#cs-stats .st-val small{font-size:12px;font-weight:700;color:#6b5f57}
@media(max-width:900px){#cs-stats .st-grid{grid-template-columns:minmax(0,1fr)}}
@media(max-width:620px){
#cs-stats{padding:34px 0 38px}
#cs-stats .st-head{margin-bottom:14px}
#cs-stats h2::after{width:34px;height:4px;margin-top:8px}
#cs-stats .st-note{font-size:13.5px}
#cs-stats .st-kpis{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:10px}
#cs-stats .st-kpi{padding:12px 14px 10px;border-radius:14px}
#cs-stats .st-kpi span{font-size:13.5px}
#cs-stats .st-kpi b{font-size:clamp(24px,7vw,32px)}
#cs-stats .st-grid{gap:10px}
#cs-stats .st-card{padding:14px 14px 12px;border-radius:16px}
#cs-stats .st-ch h3{font-size:15.5px}
#cs-stats .st-row{gap:8px;padding:4px 0}
#cs-stats .st-lab{font-size:12.5px}
#cs-stats .st-track{height:13px}
#cs-stats .st-val{font-size:13px}
#cs-stats .st-val small{font-size:11px}
#cs-stats .st-leg{font-size:12px}
}
</style>
<section id="cs-stats" aria-label="사이트 이용 현황">
  <div class="wrap">
    <div class="st-head">
      <h2>이용 <span class="hl">현황</span></h2>
      <p class="st-note" id="st-note">불러오는 중…</p>
    </div>
    <div class="st-kpis">
      <div class="st-kpi"><span>오늘 방문자</span><b id="st-k-uv">–</b></div>
      <div class="st-kpi"><span>누적 방문자</span><b id="st-t-uv">–</b></div>
      <div class="st-kpi"><span>누적 조회수</span><b id="st-t-pv">–</b></div>
      <div class="st-kpi accent"><span>판정서 접수</span><b id="st-cases">–</b></div>
    </div>
    <div class="st-grid">
      <div class="st-card">
        <div class="st-ch">
          <h3>최근 14일</h3>
          <span class="st-leg"><i class="sw"></i>조회수 <i class="ln"></i>방문자</span>
        </div>
        <div class="st-plot" id="st-plot"></div>
      </div>
      <div class="st-card">
        <div class="st-ch"><h3>페이지별 비중</h3></div>
        <div class="st-pages" id="st-pages"></div>
      </div>
    </div>
  </div>
</section>`;

export const STATS_JS = `(function(){
  var host = document.getElementById("st-plot");
  if (!host) return;
  var note = document.getElementById("st-note");
  var pagesEl = document.getElementById("st-pages");
  var PAGES = [["home","홈"],["estimate","견적 계산기"],["interior","인테리어"],["cost","비용 안내"],["info","폐업 정보"],["legal","약관·개인정보"]];
  var LAST = null;
  function fmt(n){ n = Number(n) || 0; return n.toLocaleString("ko-KR"); }
  function dayLabel(d){ return String(d).slice(5).replace("-", "/"); }
  function setText(id, t){ var e = document.getElementById(id); if (e) e.textContent = t; }
  function niceMax(v){
    if (v <= 4) return 4;
    var e = Math.pow(10, Math.floor(Math.log10(v)));
    var f = v / e;
    var m = f <= 1 ? 1 : f <= 1.5 ? 1.5 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 3 ? 3 : f <= 4 ? 4 : f <= 5 ? 5 : f <= 6 ? 6 : f <= 8 ? 8 : 10;
    return Math.max(4, Math.ceil(m * e));
  }
  function tick(n){ return Math.abs(n - Math.round(n)) < 0.01 ? String(Math.round(n)) : n.toFixed(1); }
  function drawChart(days){
    if (!days || !days.length) return;
    var W = Math.floor(host.clientWidth || 0);
    if (W < 200) W = 320;
    var narrow = W < 500;
    var H = narrow ? 196 : 252;
    var padL = narrow ? 26 : 34, padR = narrow ? 4 : 10, padT = 12, padB = narrow ? 24 : 28;
    var iw = W - padL - padR, ih = H - padT - padB;
    var maxV = 0, i, d;
    for (i = 0; i < days.length; i++) {
      d = days[i];
      if ((Number(d.pv) || 0) > maxV) maxV = Number(d.pv) || 0;
      if ((Number(d.uv) || 0) > maxV) maxV = Number(d.uv) || 0;
    }
    var top = niceMax(maxV);
    var n = days.length;
    var slot = iw / n;
    var barW = Math.max(4, Math.min(20, slot * 0.44));
    var baseY = padT + ih;
    var tf = narrow ? 11 : 12;
    var s = [];
    s.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="최근 ' + n + '일 일별 조회수와 방문자 그래프">');
    s.push('<defs><linearGradient id="stgBar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F5AE1B"></stop><stop offset="1" stop-color="#E96E0D"></stop></linearGradient></defs>');
    var ticks = [0, top / 2, top];
    for (i = 0; i < ticks.length; i++) {
      var ty = baseY - (ticks[i] / top) * ih;
      s.push('<line x1="' + padL + '" y1="' + ty.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + ty.toFixed(1) + '" stroke="' + (i === 0 ? "#d9cbb2" : "#efe5d3") + '" stroke-width="1"' + (i ? ' stroke-dasharray="3 4"' : "") + '></line>');
      s.push('<text x="' + (padL - 6) + '" y="' + (ty + 4).toFixed(1) + '" text-anchor="end" font-size="' + tf + '" font-weight="600" fill="#8a7d72">' + tick(ticks[i]) + '</text>');
    }
    var step = narrow ? 2 : 1;
    for (i = 0; i < n; i++) {
      if ((n - 1 - i) % step !== 0) continue;
      var cx0 = padL + slot * i + slot / 2;
      var isToday = i === n - 1;
      s.push('<text x="' + cx0.toFixed(1) + '" y="' + (H - 7) + '" text-anchor="middle" font-size="' + tf + '" font-weight="' + (isToday ? 800 : 600) + '" fill="' + (isToday ? "#E96E0D" : "#8a7d72") + '">' + dayLabel(days[i].d) + '</text>');
    }
    for (i = 0; i < n; i++) {
      var pv = Number(days[i].pv) || 0;
      if (pv <= 0) continue;
      var bh = Math.max(2, (pv / top) * ih);
      var bx = padL + slot * i + (slot - barW) / 2;
      s.push('<rect x="' + bx.toFixed(1) + '" y="' + (baseY - bh).toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="' + Math.min(4, barW / 2).toFixed(1) + '" fill="url(#stgBar)"><title>' + dayLabel(days[i].d) + ' 조회수 ' + pv + '</title></rect>');
      if (!narrow) s.push('<text x="' + (bx + barW / 2).toFixed(1) + '" y="' + (baseY - bh - 4).toFixed(1) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="#A84A05">' + pv + '</text>');
    }
    var pts = [];
    for (i = 0; i < n; i++) {
      var px = padL + slot * i + slot / 2;
      var py = baseY - ((Number(days[i].uv) || 0) / top) * ih;
      pts.push(px.toFixed(1) + ',' + py.toFixed(1));
    }
    s.push('<polyline points="' + pts.join(' ') + '" fill="none" stroke="#2C472C" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"></polyline>');
    for (i = 0; i < n; i++) {
      var uvv = Number(days[i].uv) || 0;
      if (uvv <= 0) continue;
      var qx = padL + slot * i + slot / 2;
      var qy = baseY - (uvv / top) * ih;
      s.push('<circle cx="' + qx.toFixed(1) + '" cy="' + qy.toFixed(1) + '" r="' + (narrow ? 3 : 3.6) + '" fill="#2C472C" stroke="#fff" stroke-width="1.6"><title>' + dayLabel(days[i].d) + ' 방문자 ' + uvv + '</title></circle>');
    }
    s.push('</svg>');
    host.innerHTML = s.join('');
  }
  function drawPages(pages){
    if (!pagesEl) return;
    var sum = 0, i, v;
    for (i = 0; i < PAGES.length; i++) sum += Number(pages[PAGES[i][0]]) || 0;
    var rows = [];
    for (i = 0; i < PAGES.length; i++) {
      v = Number(pages[PAGES[i][0]]) || 0;
      var pct = sum > 0 ? Math.round(v / sum * 100) : 0;
      var w = sum > 0 ? (v / sum * 100) : 0;
      if (v > 0 && w < 2.5) w = 2.5;
      rows.push('<div class="st-row"><span class="st-lab">' + PAGES[i][1] + '</span><span class="st-track"><span class="st-fill" style="width:' + w.toFixed(1) + '%"></span></span><span class="st-val">' + fmt(v) + '<small>' + pct + '%</small></span></div>');
    }
    pagesEl.innerHTML = rows.join('');
  }
  function render(data){
    LAST = data;
    setText("st-k-uv", fmt(data.today && data.today.uv));
    setText("st-t-uv", fmt(data.total && data.total.uv));
    setText("st-t-pv", fmt(data.total && data.total.pv));
    setText("st-cases", fmt(data.cases));
    if (note) note.textContent = (data.startedAt ? data.startedAt + "부터 집계를 시작했습니다" : "집계를 시작했습니다") + " · 개인정보 없이 익명으로 셉니다";
    drawChart(data.days || []);
    drawPages(data.pages || {});
  }
  function load(){
    fetch("/api/stats").then(function(r){ if (!r.ok) throw new Error("stats"); return r.json(); }).then(render).catch(function(){
      if (note) note.textContent = "통계를 불러오지 못했습니다.";
    });
  }
  var rt = 0;
  window.addEventListener("resize", function(){
    clearTimeout(rt);
    rt = setTimeout(function(){ if (LAST) drawChart(LAST.days || []); }, 150);
  });
  load();
})();`;

export function injectStats(html) {
  if (typeof html !== "string" || html.indexOf("id=\"cs-stats\"") >= 0) return html;
  const block = STATS_HTML + "<script>" + STATS_JS + "</scr" + "ipt>";
  if (html.indexOf("<footer class=\"foot\">") >= 0) return html.replace("<footer class=\"foot\">", () => block + "<footer class=\"foot\">");
  if (html.indexOf("</body>") >= 0) return html.replace("</body>", () => block + "</body>");
  return html + block;
}
