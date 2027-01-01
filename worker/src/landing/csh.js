// 철수 바로 정리 — 사이트 안 모든 화면 공통 상단 메뉴
// 공개 화면(홈·무료 판정서·견적 계산기·인테리어·비용·정보·약관·개인정보)과
// 관리자 3개 화면(판정서 관리·접수 트래커·견적 테스트)이 모두 이 파일 하나를 쓴다.
export const CSH_JS = `(function(){
  if (document.getElementById('csh')) return;
  var P = location.pathname.replace(/\\/index\\.html$/, '/').replace(/\\/+$/, '') || '/';
  // 관리자 주소는 서버가 관리자 화면에만 넣어 준다 (공개 화면에는 없음)
  var A = (typeof window.__CSH_ADMIN === 'string' && /^\\/[A-Za-z0-9_-]+$/.test(window.__CSH_ADMIN)) ? window.__CSH_ADMIN : '';
  var isAdmin = !!A && (P === A || P.indexOf(A + '/') === 0);

  var PUBLIC_ITEMS = [
    ['/', '홈'],
    ['/#assess', '무료 판정서'],
    ['/estimate', '견적 계산기'],
    ['/interior', '인테리어']
  ];
  var PUBLIC_RIGHT = [
    ['/cost.html', '비용 안내'],
    ['/info.html', '폐업 정보']
  ];
  var ADMIN_ITEMS = [
    [A, '판정서 관리'],
    [A + '/tracker', '접수 트래커'],
    [A + '/test', '견적 테스트']
  ];

  function pubOn(h, i) {
    if (i === 0) return P === '/' || P === '/index.html';
    if (h.indexOf('/#') === 0) return false;
    // 폐업 정보는 세부 글(/info-*.html)에서도 켜진다
    if (h === '/info.html') return P === '/info.html' || P.indexOf('/info-') === 0;
    return P === h || (h !== '/' && P.indexOf(h + '/') === 0);
  }
  function admOn(h) {
    if (h === A) return P === A;
    return P === h || P.indexOf(h + '/') === 0;
  }
  function link(h, t, active) {
    return '<a href="' + h + '"' + (active ? ' class="on" aria-current="page"' : '') + '>' + t + '</a>';
  }

  var css = ''
    + '#csh{position:sticky;top:0;left:0;right:0;z-index:90;background:rgba(255,253,251,.96);border-bottom:1px solid rgba(44,71,44,.14);padding:0;color:#3C4A3A;font-size:15px;line-height:1.45;'
    + '-webkit-backdrop-filter:saturate(160%) blur(10px);backdrop-filter:saturate(160%) blur(10px);'
    + 'font-family:"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;letter-spacing:-.01em}'
    + '#csh *{box-sizing:border-box}'
    + '#csh a{font-size:inherit;color:inherit;text-decoration:none}'
    + '#csh a:focus-visible,#csh button:focus-visible{outline:3px solid rgba(233,110,13,.5);outline-offset:2px;border-radius:8px}'
    + '#csh .in{max-width:1200px;margin:0 auto;padding:0 20px;min-height:60px;display:flex;align-items:center;gap:14px}'
    + '#csh .brand{display:inline-flex;align-items:center;gap:8px;text-decoration:none;color:#2C472C;flex:0 0 auto;white-space:nowrap}'
    + '#csh .brand img{width:32px;height:32px;border-radius:50%;background:#f7f2ec;display:block;flex:0 0 auto}'
    + '#csh .brand b{font-family:"Gowun Batang","Nanum Myeongjo","AppleMyungjo",Batang,"Noto Serif KR",serif;font-size:16px;font-weight:700;letter-spacing:-.02em;white-space:nowrap}'
    + '#csh .adm-badge{font-size:11px;font-weight:800;color:#fff;background:#2C472C;padding:2px 7px;border-radius:99px;letter-spacing:0;line-height:1.4;margin-left:2px}'
    + '#csh .nav{display:flex;align-items:center;gap:22px;font-size:14.5px;color:#4a3f38;min-width:0}'
    + '#csh .nav.pub{margin-left:auto;flex-wrap:nowrap}'
    + '#csh .nav.adm{margin-left:6px;gap:2px;flex:1 1 auto;flex-wrap:nowrap;min-width:0;overflow-x:auto;scrollbar-width:none}' 
    + '#csh .nav.adm::-webkit-scrollbar{display:none}'
    + '#csh .nav a{color:inherit;text-decoration:none;padding:8px 0;white-space:nowrap;display:inline-flex;align-items:center;min-height:36px;line-height:1.25;font-weight:600}'
    + '#csh .nav.adm a{padding:7px 9px;border-radius:9px;font-weight:600;color:#3C4A3A;font-size:13.5px;min-height:34px}'
    + '#csh .nav.adm a:hover{background:rgba(44,71,44,.07);color:#2C472C}'
    + '#csh .nav.adm a.on{background:#2C472C;color:#fff;font-weight:700;box-shadow:none}'
    + '#csh .nav .sep{display:inline-block;width:1px;height:14px;margin:0 4px;background:rgba(44,71,44,.2);flex:0 0 auto}'
    + '#csh .nav.pub a:hover{color:#A84A05}'
    + '#csh .nav.pub a.on{color:#A84A05;font-weight:700;box-shadow:inset 0 -3px 0 #F5AE1B}'
    + '#csh .util{display:flex;align-items:center;gap:10px;margin-left:auto;flex:0 0 auto;white-space:nowrap}'
    + '#csh .util.adm-util{padding-left:14px;border-left:1px solid rgba(44,71,44,.16)}'
    + '#csh .util button,#csh .util .adm-out{font:inherit;font-size:13.5px;font-weight:600;color:#2C472C;background:#fff;border:1px solid rgba(44,71,44,.22);border-radius:9px;padding:0 11px;min-height:34px;cursor:pointer;text-decoration:none;white-space:nowrap;line-height:1.2;display:inline-flex;align-items:center}'
    + '#csh .util button:hover,#csh .util .adm-out:hover{background:#f3f0e8}'
    + '#csh .site-dd{position:relative;flex:0 0 auto}'
    + '#csh .site-dd>summary{list-style:none;display:inline-flex;align-items:center;gap:4px;font-size:13.5px;font-weight:600;color:#4a3f38;padding:6px 10px;border-radius:9px;border:1px solid rgba(44,71,44,.18);background:rgba(255,255,255,.75);cursor:pointer;user-select:none;white-space:nowrap;line-height:1.2}'
    + '#csh .site-dd>summary::-webkit-details-marker{display:none}'
    + '#csh .site-dd>summary:hover{background:#f3f0e8;color:#2C472C}'
    + '#csh .site-dd[open]>summary{background:#f3f0e8;color:#2C472C}'
    + '#csh .site-menu{position:absolute;right:0;top:calc(100% + 6px);min-width:154px;background:#fff;border:1px solid rgba(44,71,44,.16);border-radius:12px;box-shadow:0 12px 30px rgba(20,30,20,.14);padding:6px;display:flex;flex-direction:column;gap:2px;z-index:100}'
    + '#csh .site-menu a{display:block;padding:8px 10px;border-radius:8px;color:#3C4A3A;text-decoration:none;font-size:14px;font-weight:600;white-space:nowrap}'
    + '#csh .site-menu a:hover{background:#f3f0e8;color:#2C472C}'
    + '#csh .go{display:inline-flex;align-items:center;min-height:38px;padding:0 16px;border-radius:11px;background:#2C472C;color:#fff;font-size:14px;font-weight:700;text-decoration:none;white-space:nowrap;flex:0 0 auto}'
    + '#csh .go:hover{background:#203521}'
    + '#csh .go.line{background:none;color:#2C472C;border:1.5px solid #2C472C}'
    + '#csh .go.line:hover{background:#2C472C;color:#fff}'
    + '#csh .go.on{box-shadow:inset 0 -3px 0 #F5AE1B}'
    + '#csh-sub{background:#f5f2ea;border-bottom:1px solid rgba(44,71,44,.12);font-family:"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif}'
    + '#csh-sub .in{max-width:1200px;margin:0 auto;padding:6px 20px;display:flex;align-items:center;justify-content:flex-end;gap:8px;box-sizing:border-box;min-height:0}'
    + '#csh-sub button{font:inherit;font-size:13px;font-weight:700;color:#2C472C;background:#fff;border:1px solid rgba(44,71,44,.22);border-radius:8px;padding:0 12px;min-height:32px;cursor:pointer;text-decoration:none;white-space:nowrap}'
    + '#csh-sub button:hover{background:#ebe6d9}'
    + '@media(max-width:900px){'
    +   '#csh .in{gap:2px 8px;min-height:48px;padding:5px 12px;flex-wrap:wrap}'
    +   '#csh .brand{gap:6px}'
    +   '#csh .brand b{font-size:15px}'
    +   '#csh .brand img{width:26px;height:26px}'
    +   '#csh .adm-badge{font-size:10px;padding:1px 5px}'
    +   '#csh .nav.pub{order:3;width:100%;margin:0;gap:0 18px;font-size:14px;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}'
    +   '#csh .nav.pub::-webkit-scrollbar{display:none}'
    +   '#csh .nav.pub a{min-height:42px;padding:0}'
    +   '#csh .nav.adm{order:3;width:100%;margin:0;padding-bottom:2px;gap:0;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}'
    +   '#csh .nav.adm a{padding:7px 4px;font-size:12.5px;min-height:36px}'
    +   '#csh .nav.adm .sep{display:none}'
    +   '#csh .nav .sep{margin:0 3px}'
    +   '#csh .util.adm-util{padding-left:0;border-left:0;gap:5px}'
    +   '#csh .util button,#csh .util .adm-out{font-size:12.5px;padding:0 9px;min-height:32px}'
    +   '#csh .go{min-height:36px;padding:0 12px;font-size:13.5px}'
    +   '#csh-sub .in{padding:5px 12px}'
    +   '#csh-sub button{min-height:34px}'
    + '}'
    + '@media(max-width:420px){#csh .adm-badge{display:none}}'
    + '@media print{#csh,#csh-sub{display:none!important}}';

  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var old = document.querySelector('header.top');
  var csv = document.getElementById('csv');
  var home = document.getElementById('home');
  var out = document.getElementById('out');

  var hd = document.createElement('header');
  hd.id = 'csh';

  if (isAdmin) {
    hd.className = 'adm';
    var sep = '<span class="sep"></span>';
    var admNav = ADMIN_ITEMS.map(function(x){ return link(x[0], x[1], admOn(x[0])); }).join('')
      + sep
      + PUBLIC_ITEMS.filter(function(x){ return x[0] !== '/' && x[0] !== '/#assess'; }).map(function(x){ return '<a href="' + x[0] + '">' + x[1] + '</a>'; }).join('');
    hd.innerHTML = '<div class="in">'
      + '<a class="brand" href="' + A + '"><img src="/img/logo-mark.png" alt=""><b>철수 바로 정리</b><span class="adm-badge">관리자</span></a>'
      + '<nav class="nav adm" aria-label="관리자 메뉴">' + admNav + '</nav>'
      + '<div class="util adm-util"></div>'
      + '</div>';

    var util = hd.querySelector('.util');
    if (out) {
      out.className = 'adm-out';
      out.textContent = '로그아웃';
      util.appendChild(out);
    } else {
      var fallbackOut = document.createElement('button');
      fallbackOut.type = 'button';
      fallbackOut.id = 'out';
      fallbackOut.className = 'adm-out';
      fallbackOut.textContent = '로그아웃';
      fallbackOut.addEventListener('click', function(){
        try { localStorage.removeItem('cbj_admin'); } catch (e) {}
        location.reload();
      });
      util.appendChild(fallbackOut);
    }

    document.body.insertBefore(hd, document.body.firstChild);

    // 페이지별 보조 버튼(목록·CSV)은 상단바를 밀지 않도록 바로 아래 보조줄에 둔다
    if (home || csv) {
      var sub = document.createElement('div');
      sub.id = 'csh-sub';
      var subIn = document.createElement('div');
      subIn.className = 'in';
      if (home) subIn.appendChild(home);
      if (csv) subIn.appendChild(csv);
      sub.appendChild(subIn);
      hd.insertAdjacentElement('afterend', sub);
    }

    if (old) old.remove();

    // 바깥을 누르면 '사이트 보기' 드롭다운 닫기
    document.addEventListener('click', function(e){
      var dd = hd.querySelector('.site-dd');
      if (dd && dd.open && !dd.contains(e.target)) dd.open = false;
    });
  } else {
    var pubNav = PUBLIC_ITEMS.map(function(x, i){ return link(x[0], x[1], pubOn(x[0], i)); }).join('');
    hd.innerHTML = '<div class="in">'
      + '<a class="brand" href="/"><img src="/img/logo-mark.png" alt=""><b>철수 바로 정리</b></a>'
      + '<nav class="nav pub">' + pubNav + '</nav>'
      + '<div class="util"></div>'
      + PUBLIC_RIGHT.map(function(x, i){
          var act = P === x[0] || (x[0] === '/info.html' && P.indexOf('/info-') === 0) || (x[0] !== '/' && P.indexOf(x[0]) === 0);
          return '<a class="go' + (i === 0 ? ' line' : '') + (act ? ' on' : '') + '" href="' + x[0] + '">' + x[1] + '</a>';
        }).join('')
      + '</div>';
    document.body.insertBefore(hd, document.body.firstChild);
    if (old) old.remove();
  }

  // ── 익명 방문 집계 (관리자 화면 제외 · 페이지당 1회 · 실패는 조용히 무시) ──
  try {
    if (!isAdmin && location.protocol !== 'file:') {
      var host = location.hostname || '';
      var ua = (navigator.userAgent || '').toLowerCase();
      var skip = (host === '' || host === 'localhost' || host === '127.0.0.1' || location.search.indexOf('noTrack=1') >= 0);
      var bots = ['bot', 'crawl', 'spider', 'slurp', 'preview', 'headless', 'phantom', 'python', 'curl', 'wget', 'node-fetch'];
      for (var bi = 0; bi < bots.length && !skip; bi++) if (ua.indexOf(bots[bi]) >= 0) skip = true;
      var pageKey = '';
      if (P === '/') pageKey = 'home';
      else if (P === '/estimate') pageKey = 'estimate';
      else if (P === '/interior') pageKey = 'interior';
      else if (P === '/cost.html') pageKey = 'cost';
      else if (P === '/info.html' || P.indexOf('/info-') === 0) pageKey = 'info';
      else if (P === '/privacy.html' || P === '/terms.html') pageKey = 'legal';
      if (!skip && pageKey) {
        var vday = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
        var uv = false;
        try {
          if (window.localStorage.getItem('cs_vday') !== vday) {
            uv = true;
            window.localStorage.setItem('cs_vday', vday);
          }
        } catch (e) {}
        fetch('/api/stat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ page: pageKey, uv: uv }),
          keepalive: true
        }).catch(function () {});
      }
    }
  } catch (e) {}
})();`;
