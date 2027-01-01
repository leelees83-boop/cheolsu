// 세 화면이 함께 쓰는 틀과 스타일 (홈페이지 남색 톤)
export const CSS = `
:root{--navy:#2C472C;--gold:#F5AE1B;--orange:#E96E0D;--tint:#FDF3E2;--off:#FAF8F3;--ink:#22301F;--body:#3C4A3A;--muted:#5F6B5C;--line:rgba(44,71,44,.16);--soft:rgba(0,0,0,.07);--warn:#E96E0D;--ok:#1F5B2E;--bad:#b3261e}
*{box-sizing:border-box}
body{margin:0;background:var(--off);color:var(--body);font-family:"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;font-size:16px;line-height:1.6;word-break:keep-all}
header.top{background:var(--navy);color:#fff;padding:14px 18px;display:flex;justify-content:space-between;align-items:center;gap:10px;position:sticky;top:0;z-index:5}
nav.ah-nav{background:#20341f;display:flex;gap:2px;overflow-x:auto;padding:0 8px;position:sticky;top:0;z-index:4}
nav.ah-nav a{color:rgba(255,255,255,.82);text-decoration:none;font-size:13.5px;font-weight:600;padding:10px 11px;white-space:nowrap;border-bottom:2.5px solid transparent}
nav.ah-nav a.on{color:#fff;border-bottom-color:var(--gold)}
nav.ah-nav a:hover{color:#fff;background:rgba(255,255,255,.06)}
nav.ah-nav .sep{width:1px;background:rgba(255,255,255,.18);margin:9px 5px}
header.top b{font-size:17px}
header.top a,header.top button{color:#fff;font-size:14px;background:none;border:0;text-decoration:underline;cursor:pointer;font:inherit}
main{max-width:860px;margin:0 auto;padding:20px 16px 80px}
.card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:20px;margin-bottom:14px;box-shadow:0 1px 2px rgba(44,71,44,.04)}
h1{font-size:24px;margin:0 0 4px;color:var(--ink);letter-spacing:-.02em} h2{font-size:18.5px;margin:0 0 10px;color:var(--ink);letter-spacing:-.015em}
.muted{color:var(--muted);font-size:14.5px}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:0 18px;border-radius:12px;border:0;background:var(--navy);color:#fff;font:inherit;font-weight:700;cursor:pointer;text-decoration:none}
.btn.line{background:#fff;color:var(--navy);border:1px solid var(--navy)}
.btn.small{min-height:38px;padding:0 13px;font-size:14.5px}
.btn.wide{width:100%}
.btn:disabled{opacity:.45;cursor:default}
.btn:focus-visible,button:focus-visible,a:focus-visible{outline:3px solid rgba(233,110,13,.5);outline-offset:2px}
input:focus-visible,select:focus-visible,textarea:focus-visible{outline:none;border-color:var(--orange);box-shadow:0 0 0 3px rgba(233,110,13,.18)}
input[type=range]{accent-color:var(--navy);cursor:pointer}
input,select,textarea{font:inherit;font-size:16px;border:1px solid var(--line);border-radius:10px;padding:9px 11px;background:#fff;color:var(--ink);width:100%}
textarea{min-height:80px}
table{width:100%;border-collapse:collapse;font-size:15px}
td,th{padding:9px 4px;border-bottom:1px solid var(--soft);vertical-align:top;text-align:left}
th{font-size:13px;color:var(--muted);font-weight:600}
.num{width:84px;text-align:right}
.amt{text-align:right;white-space:nowrap;font-weight:600;color:var(--ink)}
.ev{display:block;font-size:12.5px;color:var(--muted)}
.range{font-size:28px;font-weight:800;color:var(--ink);letter-spacing:-.02em;margin:4px 0}
.badge{display:inline-block;padding:2px 9px;border-radius:99px;font-size:12.5px;font-weight:700;background:var(--tint);color:var(--navy)}
.badge.초안{background:#fff4d6;color:#7a5600}.badge.업체확인중{background:#e6efff;color:#1849a9}.badge.확정{background:#e3f5ea;color:var(--ok)}.badge.발송{background:#eceff3;color:var(--muted)}.badge.접수{background:#fde8e7;color:var(--bad)}
.flag{background:var(--tint);border-left:3px solid var(--navy);padding:8px 11px;margin:8px 0 0;font-size:14px;border-radius:0 8px 8px 0}
.warn{background:#fff7e6;border-left:3px solid var(--warn);padding:8px 11px;margin:8px 0 0;font-size:14px;border-radius:0 8px 8px 0}
.photos{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.photos img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px;background:var(--tint);cursor:zoom-in}
.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.list a{display:block;text-decoration:none;color:inherit;padding:12px 4px;border-bottom:1px solid var(--soft)}
.seg{display:flex;gap:6px;flex-wrap:wrap}.seg label{display:inline-flex;gap:5px;align-items:center;padding:6px 10px;border:1px solid var(--line);border-radius:99px;font-size:14px;cursor:pointer}
.seg input{width:auto}
.toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);background:var(--ink);color:#fff;padding:10px 16px;border-radius:10px;font-size:14px;opacity:0;transition:opacity .2s;pointer-events:none;z-index:300}
.toast.on{opacity:1}
#zoom{position:fixed;inset:0;background:rgba(0,0,0,.85);display:none;align-items:center;justify-content:center;z-index:120}
#zoom img{max-width:96vw;max-height:92vh}
@media(max-width:600px){main{padding:14px 12px 70px}.card{padding:15px 14px;border-radius:14px;margin-bottom:11px}h1{font-size:21px}h2{font-size:17px}.num{width:62px;padding:8px 6px}td,th{padding:8px 2px}.photos{grid-template-columns:repeat(3,1fr)}.range{font-size:24px}.btn.small{min-height:40px}}
`;

// 견적서(고객용·업체용) 공통 모양과 인쇄 규칙. A4 한 장에 들어가게 잡았다.
export const QUOTE_CSS = `
.paper{background:#fff}
.qhead{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;border-bottom:2.5px solid var(--navy);padding-bottom:10px;margin-bottom:12px}
.qhead h1{font-size:25px;letter-spacing:.32em;margin:0 0 3px}
.qhead .brand{font-size:15px;font-weight:700;color:var(--navy)}
.qno{text-align:right;font-size:12.5px;color:var(--muted);line-height:1.5}
.qno b{display:block;font-size:15px;color:var(--ink);letter-spacing:.02em;white-space:nowrap}
.qbiz{border:1px solid var(--line);border-radius:10px;padding:10px 12px;font-size:13px;color:var(--body);margin-bottom:12px;line-height:1.8}
.qbiz b{color:var(--ink)}
.qbiz .blank{display:inline-block;min-width:84px;border-bottom:1px solid #9aa4b0;vertical-align:bottom}
.qsite{font-size:13.5px;color:var(--ink);margin:0 0 4px}
.qsite b{font-size:15px}
.qsec{margin-top:12px}
.qsec-h{display:flex;justify-content:space-between;align-items:baseline;background:var(--tint);border-radius:7px;padding:5px 10px;font-size:13.5px;font-weight:700;color:var(--navy)}
.qsec-h span{font-weight:600;font-size:12.5px;white-space:nowrap}
.qline{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:8px 2px;border-bottom:1px solid var(--soft)}
.q-l{min-width:0}
.q-l b{display:block;font-size:14.5px;color:var(--ink);font-weight:600}
.q-spec{display:block;font-size:12.5px;color:var(--muted)}
.q-a{white-space:nowrap;font-weight:700;color:var(--ink);font-size:14.5px;text-align:right}
.q-a .u{display:block;font-size:11px;color:var(--muted);font-weight:500}
.qline.drop{opacity:.5}
.qline.drop .q-l b{text-decoration:line-through}
.q-tot{display:flex;justify-content:space-between;align-items:baseline;border-top:2.5px solid var(--navy);margin-top:12px;padding-top:10px;gap:12px}
.q-tot b{font-size:16px;color:var(--ink)}
.q-tot .amt{font-size:21px;font-weight:800;letter-spacing:-.02em}
.q-tot .sub{display:block;font-size:12px;color:var(--muted);font-weight:500;text-align:right}
.qsum{margin-top:12px}
.qs-row{display:flex;justify-content:space-between;gap:10px;font-size:13.5px;color:var(--body);padding:3px 2px}
.qs-row span:last-child{white-space:nowrap;font-weight:600;color:var(--ink)}
.qterms{font-size:12px;color:var(--muted);margin:10px 0 0;padding-left:0;list-style:none}
.qterms li{margin:3px 0}
.chips{display:inline-flex;gap:4px;flex-wrap:wrap}
.chip{font:inherit;font-size:12.5px;padding:4px 9px;border-radius:99px;border:1px solid var(--line);background:#fff;color:var(--body);cursor:pointer}
.chip.on{background:var(--navy);border-color:var(--navy);color:#fff;font-weight:700}
.chip:disabled{opacity:.5;cursor:default}
.qresp{margin-top:6px;display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.qresp input{width:74px;text-align:right;padding:6px 8px;font-size:14px}
@media(max-width:600px){.qline{gap:8px}.q-a{font-size:14px}.q-tot .amt{font-size:18px}.qhead h1{font-size:21px;letter-spacing:.22em}.qresp input{width:64px}.qno{font-size:11.5px}.qno b{font-size:13.5px}.qhead .muted{font-size:12px}}
@media print{
  @page{size:A4;margin:12mm}
  header.top,.no-print,.toast,#zoom{display:none!important}
  body{background:#fff;font-size:10pt;color:#000;line-height:1.38}
  main{max-width:none;margin:0;padding:0}
  .card{border:0;border-radius:0;padding:0;margin:0 0 4px;background:#fff;box-shadow:none}
  .qhead{padding-bottom:6px;margin-bottom:6px}
  .qhead h1{font-size:16pt;margin-bottom:0}
  .qhead .brand{font-size:10.5pt}
  .qhead .muted,.qno{font-size:8pt}
  .qno b{font-size:10.5pt}
  .qbiz{font-size:8pt;padding:4px 7px;border-color:#999;line-height:1.45;margin-bottom:6px;border-radius:6px}
  .qsite{font-size:9.5pt;margin-bottom:1px}
  .muted{font-size:8.2pt}
  .qsec{margin-top:4px;break-inside:avoid}
  .qsec-h{font-size:8.6pt;padding:2px 6px;border-radius:4px;background:#FDF3E2!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .qline{padding:3px 2px;break-inside:avoid}
  .q-l b{font-size:9pt}
  .q-spec{font-size:7.6pt}
  .q-a{font-size:9pt}
  .q-a .u{display:inline;font-size:inherit;color:inherit;font-weight:600;margin-left:3px}
  .qsum{margin-top:4px}
  .qs-row{font-size:8.4pt;padding:1px 2px}
  .q-tot{margin-top:4px;padding-top:4px}
  .q-tot b{font-size:9.6pt}
  .q-tot .amt{font-size:13pt}
  .q-tot .sub{font-size:7.6pt}
  .qterms{font-size:7.2pt;line-height:1.35;margin-top:6px}
  .flag{font-size:7.8pt;padding:2px 6px;margin-top:3px;border-left-width:2px}
  .warn{font-size:8pt;padding:2px 6px;margin-top:3px}
  p{margin:2px 0}
  h2{font-size:10pt;margin-bottom:2px}
  a{color:#000;text-decoration:none}
  tr,td,.qline{page-break-inside:avoid}
  .m-only{display:none!important}
}
`;

// 화면 공통 도우미 (브라우저에서 실행)
export const HELPERS = `
const $=(s,r=document)=>r.querySelector(s);
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
const won=(m)=>Number(m||0).toLocaleString("ko-KR")+"만 원";
const r10=(v)=>Math.round(v/10)*10;
function toast(t){let d=$(".toast");if(!d){d=el("div",null,"toast");document.body.append(d);}d.textContent=t;d.classList.add("on");clearTimeout(d._t);d._t=setTimeout(()=>d.classList.remove("on"),2200);}
function isMobile(){return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||"");}
function smsHref(phone,body){const ios=/iPhone|iPad|iPod/.test(navigator.userAgent);return "sms:"+(phone||"")+(ios?"&":"?")+"body="+encodeURIComponent(body);}
function zoomable(img){img.onclick=()=>{let z=$("#zoom");if(!z){z=el("div");z.id="zoom";z.onclick=()=>z.style.display="none";z.append(el("img"));document.body.append(z);}z.firstChild.src=img.src;z.style.display="flex";};}
`;

// 관리자 공통 메뉴 바 — 철수 세 화면(판정서 관리·접수 트래커·견적 테스트)이동
export const ADMIN_NAV = (active = "") => {
  const it = (key, label, href) => `<a href="${href}"${key === active ? ' class="on"' : ''}>${label}</a>`;
  return `<nav class="ah-nav">`
    + it("assess", "판정서 관리", "/g7k2q9m4x")
    + it("tracker", "접수 트래커", "/g7k2q9m4x/tracker")
    + it("test", "견적 테스트", "/g7k2q9m4x/test")
    + `<span class="sep"></span>`
    + it("calc", "견적 계산기", "/estimate")
    + it("landing", "홈페이지", "/")
    + `<span class="sep"></span>`
    + `</nav>`;
};

export const shell = (title, body, script, extraCss = "") => `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${title}</title><style>${CSS}${extraCss}</style></head>
<body>${body}<script>${HELPERS}${script}</script></body></html>`;
