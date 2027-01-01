# cheolsu-assess Cloudflare Worker

Cloudflare `cheolsu-assess` 워커의 라이브 소스(27개 모듈)를 그대로 내려받아 저장한 폴더입니다.
(2027-01-01 기준, `modified_on: 2026-12-31T01:28:11.451344Z`)

## Connect to Git 설정
- Repository: `leelees83-boop/cheolsu`
- Root directory: `worker`
- Main module: `src/index.js`

## Cloudflare 대시보드에서 유지해야 할 변수·시크릿
코드에는 비밀 키가 전혀 들어 있지 않습니다. 대시보드 `Settings → Variables and Secrets`와 `Bindings`에서 아래 항목을 유지해 주세요.
- Secrets: `ADMIN_TOKEN`, `FIREBASE_SA` (선택: `ANTHROPIC_API_KEY`)
- Plain text Vars: `ALLOWED_ORIGINS`, `GOOGLE_CLIENT_ID`, `ADMIN_EMAILS`, `PHONE`
- Bindings: KV `DB`, Workers AI `AI`
