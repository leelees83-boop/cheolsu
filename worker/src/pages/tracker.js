// 관리자용 상가 매물 DB 화면 (비밀 경로 뒤 · 토큰 필요)
export const trackerPage = (googleClientId = "") =>
`<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<title>상가 매물 DB 관리</title>
<style>
:root{--navy:#2C472C;--tint:#FDF3E2;--off:#FAF8F3;--ink:#22301F;--body:#3C4A3A;--muted:#5F6B5C;--line:rgba(44,71,44,.16);--soft:rgba(0,0,0,.07);--ok:#1F5B2E;--bad:#b3261e;--warn:#7a5600;--nemo:#7a3fd1;--naver:#0a8a4a}
*{box-sizing:border-box}
body{margin:0;background:var(--off);color:var(--body);font-family:Pretendard,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;font-size:15px;line-height:1.5;word-break:keep-all}
header.top{background:var(--navy);color:#fff;padding:12px 16px;position:sticky;top:0;z-index:5;display:flex;justify-content:space-between;align-items:center;gap:8px}
header.top b{font-size:16px}
header.top button{color:#fff;font-size:13px;background:none;border:0;text-decoration:underline;font:inherit;cursor:pointer}
nav.ah-nav{background:#20341f;display:flex;gap:2px;overflow-x:auto;padding:0 8px}
nav.ah-nav a{color:rgba(255,255,255,.82);text-decoration:none;font-size:13.5px;font-weight:600;padding:10px 11px;white-space:nowrap;border-bottom:2.5px solid transparent}
nav.ah-nav a.on{color:#fff;border-bottom-color:#F5AE1B}
nav.ah-nav a:hover{color:#fff;background:rgba(255,255,255,.06)}
nav.ah-nav .sep{width:1px;background:rgba(255,255,255,.18);margin:9px 5px}
main{max-width:860px;margin:0 auto;padding:16px 14px 90px}
.stat-row{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px}
.stat{background:#fff;border:1px solid var(--line);border-radius:12px;padding:10px 12px}
.stat .l{font-size:12.5px;color:var(--muted)} .stat .n{font-size:21px;font-weight:800;color:var(--ink);line-height:1.25} .stat .n small{font-size:12.5px;font-weight:600;color:var(--muted)}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}
.chip{border:1px solid var(--line);background:#fff;border-radius:99px;padding:7px 12px;font:inherit;font-size:13.5px;color:var(--body);cursor:pointer;min-height:36px}
.chip.on{background:var(--navy);border-color:var(--navy);color:#fff;font-weight:700}
.chip b{font-weight:700;margin-left:3px;opacity:.8}
.search{display:flex;gap:6px;margin:8px 0}
input[type=search],input[type=text]{font:inherit;font-size:16px;border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:#fff;width:100%}
input:focus-visible,button:focus-visible,a:focus-visible{outline:3px solid rgba(233,110,13,.45);outline-offset:2px}
.btn{min-height:40px;padding:0 14px;border-radius:10px;border:1px solid var(--navy);background:#fff;color:var(--navy);font:inherit;font-weight:700;cursor:pointer;font-size:14px;white-space:nowrap}
.btn.fill{background:var(--navy);color:#fff}
.result{font-size:13px;color:var(--muted);margin:4px 2px 8px}
.card{background:#fff;border:1px solid var(--line);border-radius:14px;padding:12px 13px;margin-bottom:9px}
.c-top{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px}
.badge{display:inline-block;padding:1px 8px;border-radius:99px;font-size:11.5px;font-weight:700;background:var(--tint);color:var(--navy)}
.b-new{background:#e3f5ea;color:var(--ok)} .b-down{background:#fde8e7;color:var(--bad)} .b-up{background:#fff4d6;color:var(--warn)} .b-same{background:#eceff3;color:var(--muted)} .b-changed{background:#FDF0D9;color:#A84A05}
.src{font-size:11.5px;font-weight:700;padding:1px 7px;border-radius:6px;color:#fff}
.src.nemo{background:var(--nemo)} .src.naver{background:var(--naver)}
.when{margin-left:auto;font-size:12px;color:var(--muted)}
.t{font-size:16px;font-weight:700;color:var(--ink);margin:0 0 2px}
.meta{font-size:13px;color:var(--muted);margin:0}
.price{font-size:15px;font-weight:700;color:var(--ink);margin:4px 0 0}
.sub{font-size:13px;color:var(--body);margin:2px 0 0}
.desc{font-size:13px;color:var(--muted);margin:4px 0 0}
.realtor{margin-top:8px;padding-top:8px;border-top:1px solid var(--soft);font-size:13px}
.r-name{font-weight:700;color:var(--ink)}
.tel{display:inline-flex;align-items:center;gap:4px;min-height:36px;margin:4px 6px 0 0;padding:0 11px;border-radius:9px;background:var(--tint);color:var(--navy);text-decoration:none;font-weight:700;font-size:13.5px}
.tel.plain{background:#fff;border:1px solid var(--line);font-weight:600}
.links{margin-top:6px}
.links a{color:var(--navy);font-size:13.5px;font-weight:700;text-decoration:none;margin-right:10px}
.status-row{display:flex;gap:5px;margin-top:8px;flex-wrap:wrap}
.sbtn{border:1px solid var(--line);background:#fff;border-radius:9px;padding:0 11px;min-height:36px;font:inherit;font-size:13px;cursor:pointer;color:var(--body)}
.sbtn.on{background:var(--navy);color:#fff;border-color:var(--navy)}
.memo{margin-top:6px;font-size:13px}
.empty{text-align:center;color:var(--muted);padding:30px 0}
.toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);background:var(--ink);color:#fff;padding:9px 15px;border-radius:10px;font-size:13px;opacity:0;transition:opacity .2s;pointer-events:none;z-index:20}
.toast.on{opacity:1}
.login{max-width:360px;margin:40px auto;background:#fff;border:1px solid var(--line);border-radius:16px;padding:20px}
.login h1{font-size:19px;margin:0 0 4px;color:var(--ink)}
.login p{font-size:13px;color:var(--muted);margin:0 0 12px}
[hidden]{display:none!important}
@media(max-width:600px){
  main{padding:12px 10px 80px}
  .stat-row{grid-template-columns:repeat(2,1fr)}
  .card{padding:12px 12px}
  .login{margin:24px auto;padding:18px}
}
</style>
</head>
<body>
<header class="top"><b>철수 · 상가 매물 DB</b><span><button id="csv">CSV</button> <button id="out">로그아웃</button></span></header>
<main>
  <section id="login" class="login" hidden>
    <h1>관리자 로그인</h1>
    <p>허용된 구글 계정으로만 들어올 수 있습니다.</p>
    <div id="gbtn"></div>
    <p id="loginmsg" style="margin-top:10px"></p>
  </section>

  <section id="app" hidden>
    <div class="stat-row" id="stats"></div>
    <div class="chips" id="src-chips"></div>
    <div class="chips" id="st-chips"></div>
    <div class="chips" id="area-chips"></div>
    <div class="search">
      <input type="search" id="q" placeholder="전화번호·중개사·동·설명으로 찾기">
    </div>
    <p class="result" id="result"></p>
    <div id="list"></div>
    <div class="empty" id="empty" hidden>조건에 맞는 매물이 없습니다.</div>
  </section>
</main>
<div class="toast" id="toast"></div>
<script>
var DATA = {"api":true,"googleClientId":${JSON.stringify(googleClientId)},"listings":[],"meta":{}};
(function(){
  "use strict";
  var KEY = "cbj_admin";
  var token = ""; try { token = localStorage.getItem(KEY) || ""; } catch(e) {}
  var GOOGLE_CLIENT_ID = (DATA && DATA.googleClientId) || "";
  var LIVE = /^https?:/.test(location.protocol) && !!DATA && !!DATA.api;   // 워커에서 열리면 서버 저장
  var LIST = (DATA && DATA.listings) || [];
  var META = (DATA && DATA.meta) || {};
  var state = { src: "all", st: "all", area: "all", q: "" };
  var over = {};   // id → {op, memo}  (서버/로컬 공통)
  try { over = JSON.parse(localStorage.getItem("adm-over") || "{}"); } catch(e){ over = {}; }

  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function toast(t){ var el = $("toast"); el.textContent = t; el.classList.add("on"); setTimeout(function(){ el.classList.remove("on"); }, 1600); }

  function api(path, opt){
    opt = opt || {};
    var h = Object.assign({}, opt.headers || {}, { "Authorization": "Bearer " + token, "Content-Type": "application/json" });
    return fetch(path, Object.assign({}, opt, { headers: h })).then(function(r){
      if (r.status === 401) { logout(); throw new Error("다시 로그인해 주세요."); }
      return r.json().catch(function(){ return {}; }).then(function(d){
        if (!r.ok) throw new Error(d.message || "오류가 났습니다.");
        return d;
      });
    });
  }

  function logout(){ token = ""; try { localStorage.removeItem(KEY); } catch(e){} start(); }

  function start(){
    if (!LIVE) { enterLocal(); return; }
    if (token) { showApp(); return; }
    $("login").hidden = false; $("app").hidden = true;
    var box = $("gbtn"), msg = $("loginmsg");
    var g = window.google && window.google.accounts && window.google.accounts.id;
    if (!g || !GOOGLE_CLIENT_ID) {
      if (!document.getElementById("gsi")) {
        var sc = document.createElement("script"); sc.id = "gsi";
        sc.src = "https://accounts.google.com/gsi/client"; sc.async = true; sc.defer = true;
        sc.onload = function(){ setTimeout(start, 200); };
        sc.onerror = function(){ msg.textContent = "구글 로그인을 불러오지 못했습니다."; };
        document.head.appendChild(sc);
      }
      return;
    }
    g.initialize({ client_id: GOOGLE_CLIENT_ID, callback: onGoogle });
    g.renderButton(box, { theme: "filled_blue", size: "large", text: "signin_with", locale: "ko", width: 280 });
  }

  function onGoogle(resp){
    fetch("/api/google-login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ credential: resp.credential || "" }) })
      .then(function(r){ return r.json().then(function(d){ return { ok: r.ok, d: d }; }); })
      .then(function(x){
        if (!x.ok || !x.d.token) { $("loginmsg").textContent = x.d.error === "not_allowed" ? "허용되지 않은 계정입니다." : "로그인 확인에 실패했습니다."; return; }
        token = x.d.token; try { localStorage.setItem(KEY, token); } catch(e){}
        $("login").hidden = true; showApp();
      })
      .catch(function(){ $("loginmsg").textContent = "로그인에 실패했습니다."; });
  }

  function enterLocal(){
    $("login").hidden = true; $("app").hidden = false;
    try { over = JSON.parse(localStorage.getItem("adm-over") || "{}"); } catch(e){ over = {}; }
    render();
  }

  function showApp(){
    $("login").hidden = true; $("app").hidden = false;
    api("/api/admin/tracker").then(function(d){
      over = d.overrides || {};
      if (d.listings && d.listings.length) LIST = d.listings;
      if (d.meta) META = d.meta;
      render();
    }).catch(function(e){ toast(e.message); render(); });
  }

  function opOf(id){ return (over[id] && over[id].op) || "todo"; }
  function memoOf(id){ return (over[id] && over[id].memo) || ""; }
  function setOver(id, patch){
    var cur = Object.assign({ op: "todo", memo: "" }, over[id] || {}, patch);
    over[id] = cur;
    if (LIVE) {
      api("/api/admin/tracker/override", { method: "POST", body: JSON.stringify({ id: id, op: cur.op, memo: cur.memo }) })
        .catch(function(e){ toast(e.message); });
    } else {
      try { localStorage.setItem("adm-over", JSON.stringify(over)); } catch(e){}
    }
  }

  var AREA_ORDER = ["나운동", "수송동", "조촌동", "기타"];
  var SRC_NAME = { naver: "네이버", nemo: "네모" };
  var ST_NAME = { all: "전체", new: "신규", down: "내림", changed: "변경", same: "유지" };
  var OPS = [["todo", "미연락"], ["done", "연락완료"], ["hold", "보류"]];

  function chipsHTML(items, cur, attr){
    return items.map(function(c){
      return '<button class="chip' + (c.k === cur ? " on" : "") + '" data-' + attr + '="' + esc(c.k) + '">' + esc(c.v) + (c.n != null ? '<b>' + c.n + '</b>' : "") + '</button>';
    }).join("");
  }

  function render(){
    var total = LIST.length;
    var cnt = { naver: 0, nemo: 0, new: 0 };
    LIST.forEach(function(l){ cnt[l.source || "naver"]++; if (l.status === "new") cnt.new++; });
    $("stats").innerHTML =
      '<div class="stat"><div class="l">총 매물</div><div class="n">' + total + '<small>건</small></div></div>' +
      '<div class="stat"><div class="l">네이버</div><div class="n">' + cnt.naver + '<small>건</small></div></div>' +
      '<div class="stat"><div class="l">네모</div><div class="n">' + cnt.nemo + '<small>건</small></div></div>' +
      '<div class="stat"><div class="l">신규</div><div class="n">' + cnt.new + '<small>건</small></div></div>';

    $("src-chips").innerHTML = chipsHTML([{ k: "all", v: "전체 소스", n: total }, { k: "naver", v: "네이버", n: cnt.naver }, { k: "nemo", v: "네모", n: cnt.nemo }], state.src, "src");
    var stc = {}; LIST.forEach(function(l){ stc[l.status] = (stc[l.status] || 0) + 1; });
    var stItems = [{ k: "all", v: "전체", n: total }].concat(["new", "down", "changed", "same"].filter(function(k){ return stc[k]; }).map(function(k){ return { k: k, v: ST_NAME[k], n: stc[k] }; }));
    $("st-chips").innerHTML = chipsHTML(stItems, state.st, "st");
    var ac = {}; LIST.forEach(function(l){ ac[l.area || "기타"] = (ac[l.area || "기타"] || 0) + 1; });
    var areas = AREA_ORDER.filter(function(a){ return ac[a]; }).concat(Object.keys(ac).filter(function(a){ return AREA_ORDER.indexOf(a) < 0; }));
    $("area-chips").innerHTML = chipsHTML([{ k: "all", v: "동 전체" }].concat(areas.map(function(a){ return { k: a, v: a, n: ac[a] }; })), state.area, "area");

    var q = state.q.trim().toLowerCase();
    var rows = LIST.filter(function(l){
      if (state.src !== "all" && (l.source || "naver") !== state.src) return false;
      if (state.st !== "all" && l.status !== state.st) return false;
      if (state.area !== "all" && (l.area || "기타") !== state.area) return false;
      if (q) {
        var hay = [l.title, l.district, l.realtor, l.phone, l.staffPhone, l.cellPhone, l.description, l.kind, l.maintenance].join(" ").toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    $("result").textContent = rows.length + "건 / 전체 " + total + "건" + (META.collectedLabel ? " · " + META.collectedLabel : "");
    $("empty").hidden = rows.length > 0;

    $("list").innerHTML = rows.map(function(l){
      var src = l.source || "naver";
      var op = opOf(l.id), memo = memoOf(l.id);
      var tel = "";
      if (l.phone) tel += '<a class="tel" href="tel:' + esc(digits(l.phone)) + '">' + esc(l.phone) + '</a>';
      if (l.staffPhone) tel += '<a class="tel" href="tel:' + esc(digits(l.staffPhone)) + '">담당 ' + esc(l.staffPhone) + '</a>';
      if (l.cellPhone) tel += '<a class="tel" href="tel:' + esc(digits(l.cellPhone)) + '">휴대 ' + esc(l.cellPhone) + '</a>';
      var sub = [];
      sub.push("권리금 " + (l.premium || "미확인"));
      if (l.maintenance) sub.push("관리비 " + l.maintenance);
      if (l.imageCount) sub.push("사진 " + l.imageCount + "장");
      return '<article class="card" data-id="' + esc(l.id) + '">' +
        '<div class="c-top"><span class="badge b-' + esc(l.status) + '">' + esc(ST_NAME[l.status] || "유지") + '</span>' +
        '<span class="src ' + src + '">' + esc(SRC_NAME[src] || src) + '</span>' +
        '<span class="when">' + esc(l.dateLabel || "") + '</span></div>' +
        '<p class="t">' + esc(l.title || "") + '</p>' +
        '<p class="meta">' + esc(l.size || "") + (l.floor ? " · " + esc(l.floor) + "층" : "") + ' · ' + esc(l.kind || "") + '</p>' +
        '<p class="price">' + (l.tradeType === "매매" ? '매매 ' + esc(l.deposit || "") : '보증금 ' + esc(l.deposit || "") + ' · 월세 ' + esc(l.rent || "")) + '</p>' +
        '<p class="sub">' + esc(sub.join(" · ")) + '</p>' +
        (l.description ? '<p class="desc">' + esc(l.description) + '</p>' : "") +
        '<div class="realtor"><span class="r-name">' + esc(l.realtor || "(미상)") + '</span>' + (l.realtorArea ? ' · ' + esc(l.realtorArea) : "") +
        '<div>' + tel + '</div>' +
        '<div class="links">' + (l.url ? '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">원문 보기</a>' : "") + '</div></div>' +
        '<div class="status-row">' + OPS.map(function(o){ return '<button class="sbtn' + (op === o[0] ? " on" : "") + '" data-op="' + o[0] + '">' + o[1] + '</button>'; }).join("") + '</div>' +
        '<input class="memo" type="text" maxlength="120" placeholder="메모" value="' + esc(memo) + '">' +
      '</article>';
    }).join("");
  }

  function digits(s){ return String(s || "").replace(/[^0-9+]/g, ""); }

  document.addEventListener("click", function(e){
    var t = e.target;
    var chip = t.closest ? t.closest(".chip") : null;
    if (chip) {
      if (chip.hasAttribute("data-src")) state.src = chip.getAttribute("data-src");
      if (chip.hasAttribute("data-st")) state.st = chip.getAttribute("data-st");
      if (chip.hasAttribute("data-area")) state.area = chip.getAttribute("data-area");
      render(); return;
    }
    var b = t.closest ? t.closest(".sbtn") : null;
    if (b) {
      var id = b.closest(".card").getAttribute("data-id");
      setOver(id, { op: b.getAttribute("data-op") });
      render(); return;
    }
  });
  document.addEventListener("change", function(e){
    if (e.target && e.target.classList && e.target.classList.contains("memo")) {
      var id = e.target.closest(".card").getAttribute("data-id");
      setOver(id, { memo: e.target.value }); toast("메모 저장");
    }
  });
  $("q").addEventListener("input", function(e){ state.q = e.target.value; render(); });
  $("out").addEventListener("click", logout);
  $("csv").addEventListener("click", function(){
    var head = ["소스","상태","제목","동","보증금","월세","권리금","관리비","면적","층","중개사","대표전화","담당전화","휴대폰","메모","링크"];
    var lines = [head].concat(LIST.map(function(l){
      var f = function(v){ return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; };
      return [SRC_NAME[l.source || "naver"], ST_NAME[l.status] || l.status, l.title, l.district, l.deposit, l.rent, l.premium, l.maintenance, l.size, l.floor, l.realtor, l.phone, l.staffPhone, l.cellPhone, memoOf(l.id), l.url].map(f);
    })).map(function(r){ return r.join(","); }).join("\\n");
    var blob = new Blob(["\\ufeff" + lines], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "gunsan-shop-listings.csv"; a.click();
  });

  start();
})();
</script>
</body>
</html>
`;
