# cheolsu-assess Cloudflare Worker

Cloudflare `cheolsu-assess` 워커의 라이브 소스(27개 모듈)를 그대로 내려받아 저장한 폴더입니다.
(2027-01-01 기준, `modified_on: 2026-12-31T01:28:11.451344Z`)

## Connect to Git 설정
- Repository: `leelees83-boop/cheolsu`
- Root directory: `worker`
- Main module: `src/index.js`

## Cloudflare 대시보드에서 유지해야 할 변수·시크릿
코드에는 비밀 키가 전혀 들어 있지 않습니다. 대시보드 `Settings → Variables and Secrets`와 `Bindings`에서 아래 항목을 유지해 주세요.
- Secrets: `ADMIN_TOKEN`, `FIREBASE_SA`, `ADMIN_PATH` (선택: `ANTHROPIC_API_KEY`)
- Plain text Vars: `ALLOWED_ORIGINS`, `GOOGLE_CLIENT_ID`, `ADMIN_EMAILS`, `PHONE`
- Bindings: KV `DB`, Workers AI `AI`

## 관리자 입구 `/login`
- 고정 주소 `https://<워커 주소>/login` (홈 아래 "관리자 로그인" 링크). 구글 로그인 → `ADMIN_EMAILS` 허용 계정만 관리자 토큰을 받고, 자료(`/api/admin/*`)는 그 토큰 없이는 401입니다.
- 화면 HTML만 누구나 열 수 있고 자료는 없습니다.

## 관리자 주소 (`ADMIN_PATH` 시크릿, 선택)
관리자 화면 주소는 코드에 없고 시크릿 `ADMIN_PATH`에서만 읽습니다.
- 값: 영문·숫자·`-`·`_` 12~64자 (앞의 `/`는 넣어도 되고 빼도 됨). 예: 아무도 못 맞힐 긴 글자열
- 관리자 화면: `https://<워커 주소>/<ADMIN_PATH>`, `/tracker`, `/test`
- 값이 없거나 형식이 틀리면 관리자 화면 세 개는 모두 404로 닫힙니다. 옛 주소로 돌아가지 않습니다.
- 공개 화면(홈·비용·정보 등) 어디에도 관리자 주소나 링크가 나오지 않습니다. 주소는 즐겨찾기로 여세요.

## Workers Builds 명령 (Settings → Build)
- Deploy command (`main`): `npx wrangler deploy`
- Non-production branch deploy command: `npx wrangler versions upload`
  (새 버전을 올리기만 하고 실서비스에는 적용하지 않음. 미리보기 주소가 생깁니다.)
