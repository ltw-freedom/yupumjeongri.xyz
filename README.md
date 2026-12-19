# yupumjeongri.xyz

**대한유품정리** 웹사이트. **Astro (SSG)** 정적 사이트를 **Cloudflare Worker** 로 서빙한다([배포](#cloudflare-workers-배포)).

상담 접수는 사이트 자체 폼 하나로 받는다 — `/consult/` 등 번호 칸 → Worker `/api/consult` → Slack #대한유품정리-상담.
깔때기 기록은 D1 `yupumjeongri-funnel`. Slack 상담 채널에는 실제 고객 문의만 간다(2026-11-28). 숫자 요약은 운영자 허브 관제판의 성적표가 내용 없는 카운터(`worker/hubstats.js`)로 보여 준다. 다른 브랜드 사이트와 서로 링크·언급하지 않는다(브랜드 격리).

## 브랜드 · 포지셔닝

기존 **비워도**(업무·CRM), **유품정리연구소**(정중함·전문성)와 겹치지 않게
**가격 투명성** 축으로 간다. 카피와 페이지 기획은 항상 숫자·조건·비교 가능성으로 끌고 갈 것.

| 항목 | 값 |
| --- | --- |
| 상호 | 대한유품정리 |
| 슬로건 | 유품정리, 값부터 공개합니다 |
| 서브 | 정찰제 · 견적서 외 추가금 0원 · 최저가 보상 |
| 심볼 | 추모 국화 (`public/favicon.svg`) |
| 컬러 | 딥 네이비 `#16233D` / 금색 포인트 `#8f5e14` (파비콘 위 금색은 `#C8892A`) |

브랜드 문자열은 전부 `src/data/site.ts` 한 곳에 있다. 하드코딩하지 말 것.

> **"국내 최저가" 류 표현 금지.** 표시광고법 제5조 실증책임상 절대적 최상급 표현은
> 전국 가격 조사 증빙이 필요해 사실상 실증이 불가능하다. 조건이 명시된
> **"최저가 보상"**(동일 조건 타사 견적서 대비)으로만 쓴다.
>
> 로고에 태극·무궁화 등 정부 상징 유사 요소를 넣지 않는다. (푸터의 공공기관 오인 방지 고지는 2026-09-26 운영자 지시로 삭제했다.)

## 개발

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # dist/ 생성
npm run preview  # 빌드 결과 미리보기
npm run check    # 타입 체크
npm test         # 상담 폼 현장 사진·Slack 알림 모양·허브 카운터·IndexNow 인자 검사 (tests/*.test.mjs, Node 20 이상, KV·Slack·IndexNow 에 닿지 않는다)
npm run og       # public/og-image.png 다시 굽기
```

Node 18.20.8 이상 필요 (개발 환경 기준 v22).

## 구조

Django 를 해봤다면 대응 관계가 대충 이렇다.

| Astro | Django |
| --- | --- |
| `src/pages/` | `urls.py` + `views.py` (파일 경로 = URL) |
| `src/layouts/BaseLayout.astro` | `templates/base.html` |
| `src/components/` | `{% include %}` 템플릿 조각 |
| `src/data/*.ts` | 모델/픽스처 (빌드 시점 데이터) |
| `getStaticPaths()` | `path("<slug:slug>/", ...)` + queryset |
| `public/` | `static/` |

```text
src/
├── components/     Header, Footer, Hero, CTA, ServiceCard, FAQ, Breadcrumb
├── layouts/
│   └── BaseLayout.astro    title/description/canonical/OG/JSON-LD 처리
├── pages/
│   ├── index.astro
│   ├── service/            index + [slug] (services.ts 기반)
│   ├── cost/
│   ├── process/
│   ├── faq/
│   ├── area/               index + [region]/index + [region]/[city]
│   ├── column/             index + [...slug] (content collection)
│   └── 404.astro
├── content/columns/        마크다운 칼럼
├── data/
│   ├── site.ts             사이트 공통 정보 (상호, 상담 URL — 전화 상담은 없다)
│   ├── services.ts         서비스 정의
│   ├── areas.ts            지역 정의 → /area/{region}/{city}/ 자동 생성
│   └── schema.ts           JSON-LD 빌더
└── styles/global.css
```

## 페이지 추가하기

### 지역 추가

`src/data/areas.ts` 의 `regions[].cities` 에 항목을 추가하면
`/area/{region}/{city}/` 페이지가 자동 생성된다.

단, `City` 타입의 필드(`traits`, `costFactors`, `faqs`)는 전부 필수다.
**지역명만 치환한 페이지는 만들지 않는다** — 그 지역에서 실제로 다른 내용이
없다면 아직 그 페이지를 만들 때가 아니다.

### 칼럼 추가

`src/content/columns/` 에 마크다운 파일을 추가한다. frontmatter:

```yaml
---
title: 제목
description: meta description 으로 쓰임
publishedAt: 2026-12-01   # 실제로 공개하는 날. 지난 날짜로 소급하지 않는다(허브 규칙 14절)
relatedAreas: ['gwanak', 'seoul']   # 지역 페이지와 상호 링크됨
draft: false
---
```

길이: `description` 은 160자 이내(Bing 'Meta Description too long' 지적 뒤 정함, `docs/seo-naver.md` 4-10), `title` 은 페이지 제목에 ` | 대한유품정리 칼럼`(12자)이 붙으므로 48자 이내로 써서 60자를 넘기지 않는다.

`relatedAreas` 에 지역 slug 를 넣으면 해당 지역 페이지에 "관련 칼럼"으로,
칼럼 페이지에는 "관련 지역"으로 양방향 링크가 생긴다. 홈 하단 '최근 칼럼'에는 가장 새 칼럼 3편이 저절로 걸린다.

매일 자동 칼럼(2026-11-27 부터): Claude 클라우드 예약 작업이 09~20시 KST 사이 날마다 다른 시각에 서비스 칼럼 한 편을
이 폴더에 더해 `main` 에 푸시한다(= 배포). 커밋 제목은 `칼럼: <제목> (YYYY-MM-DD 자동)`, 운영 주소 200 을 본 뒤
`node scripts/indexnow.mjs --recent` 를 보낸다. 금액은 `pricing.ts` 값만, 법·제도 사실은 공식 출처를 직접 연 것만 쓴다.
손으로 작업할 때도 이 루틴이 `main` 에 푸시하므로 먼저 pull 한다.

### 서비스 추가

`src/data/services.ts` 에 항목 추가 → `/service/{slug}/` 자동 생성.

## 상담 접수 (Slack)

전화 상담은 운영하지 않는다. 접수 창구는 `/consult/` 폼 **하나뿐**이고,
`functions/api/consult.js` 의 핸들러가 받아서 Slack 으로 넘긴다.
(실서비스는 Worker 로 배포되므로 `worker/index.js` 가 이 핸들러를 `/api/consult` 에 연결한다.)

```text
/consult/  ──POST(form)──▶  /api/consult  ──▶  Slack Incoming Webhook
    ▲                            │
    └──── 303 ?error=... ────────┴──── 303 /consult/done/
```

JS 없이도 동작하도록 일반 form POST 로 두고, 결과는 서버가 303 리다이렉트로 알린다.
`?error=` 코드를 사람이 읽을 문장으로 바꾸는 것만 클라이언트 스크립트가 한다.

### 받는 항목은 최소로

| 필드 | 필수 | 비고 |
| --- | --- | --- |
| `nickname` | O | **실명을 받지 않는다.** 회신 때 부를 호칭이면 된다 |
| `phone` | O | **휴대폰 번호만.** 이메일·카톡 아이디는 받지 않는다 |
| `region` / `type` / `message` | | 선택 |
| `housing` / `volume` / `access` / `special` / `estimate` | | 선택 — 예상 비용 계산기(`EstimateCalc`)에서 고른 조건과 화면에 보여준 금액 |
| `regionHint` | | 지역 입력 칸이 없는 빠른 상담 폼이 페이지의 지역명을 대신 보낸다 |
| `page` | | 신청한 페이지 경로. 어느 페이지에서 전환이 나는지 Slack 에서 본다 (개인정보 아님) |
| `photos` | | 현장 사진, 최대 5장(2026-11-27). `/consult/` 폼과 완료 화면 덧붙이기 칸에만 있다 — 아래 [현장 사진](#현장-사진-2026-11-27) |
| `photo_skipped` | | 브라우저가 용량 때문에 뺀 사진 수 (Slack 에 적는다) |

접수 창구는 `/consult/` 한 페이지가 아니라 **같은 엔드포인트로 보내는 폼 네 종류**다.
버튼 문구는 전부 **'상담 신청'**, 회신 약속은 `site.responsePromise`("최대한 빠르게") 하나로 쓴다.
"○분 안에", "○시 전에" 같은 구체적인 회신 시각은 적지 않는다 — 밤·주말에 지킬 수 없는 약속이 된다.
전화번호가 없는 사이트라 "번호 칸"이 전화 버튼 역할을 하므로, 번호 칸을 모바일 첫 화면에 둔다.

- `QuickConsult` — 번호 한 칸 + 버튼. 홈 히어로, 지역 페이지 첫 화면(`AreaQuick`), 모든 페이지 하단 `CTA`
- `EstimateCalc` — 예상 비용 계산기 + 번호 칸. 홈, `/cost/#estimate`, 동 페이지. **시군구 페이지에서는 2026-10-23 뺐다**
  (21일간 10세션이 썼지만 접수 0, 56쪽 공통 문구라 유사도만 올림 → `/cost/#estimate` 링크로).
  금액은 `pricing.ts` 의 공개 값에서만 계산한다(`estimator` 주석). 새 금액을 만들지 않는다
- `/consult/` — 번호 칸 바로 아래 보내기 버튼, 선택 항목은 눌러서 고르는 칩
- 공통 보강 `src/scripts/consult-form.ts` — 번호 자동 하이픈, 전송 전 즉시 검증, 중복 전송 방지,
  `?error=` 로 돌아오면 입력 복원, 완료 페이지에서 남긴 번호를 가려서 보여 주기

- **현장 사진은 `/consult/` 폼과 완료 화면 덧붙이기 칸에서만 받는다**(2026-11-27, 사업주 요청). 번호 한 칸 폼
  (`QuickConsult`·`EstimateCalc`)에는 사진 칸이 없으므로 그 근처에 "사진을 보내주시면…" 류 카피를 쓰지 말 것.
  사진 칸 문구도 "사진만으로 금액 확정" 같은 약속은 하지 않는다 — 확정은 방문 뒤 항목별 견적서다.
  (우리가 유가족에게 *보내는* 작업 전후 사진은 별개이고, 그 문구는 유지한다.)
- **개인정보 수집·이용 동의 체크박스는 두지 않는다.** 상담 회신에 필요한 최소 항목만
  받고 폼 하단 고지(`site.privacy`)로 갈음한다. 항목을 늘리려면 동의 절차를 다시
  검토해야 하므로, 늘리기 전에 반드시 상의할 것.
- 번호 검증은 `functions/api/consult.js` 의 `normalizePhone()` 이 담당한다.
  하이픈·공백·`+82` 표기를 `010-1234-5678` 형태로 정규화해 Slack 에 넘긴다.
  브라우저 `pattern` 은 우회 가능하므로 서버 검증이 진짜 방어선이다.

### 현장 사진 (2026-11-27)

선택 항목, 한 신청에 최대 5장. 사진은 D1 에 넣지 않고 KV `yupumjeongri-xyz-photos`(바인딩 `PHOTOS`, `wrangler.jsonc`)에만 30일 둔다.

```text
사진 고름 ─▶ 브라우저가 한 장씩 줄임(긴 변 1600px JPEG 0.8, EXIF 회전 유지) ─▶ 상담 폼과 한 요청(multipart)
  ─▶ /api/consult: 본문 8MB 까지만 읽음 → 번호 검증 통과 → KV put(expirationTtl 30일) → Slack 메시지에 image 블록(열람 주소)
  ─▶ /api/photo/<무작위 32자> 열람 (30일 뒤 KV 에서 저절로 지워지면 404)
```

- 브라우저: `src/scripts/photo-field.ts`, 칸은 `src/components/PhotoField.astro`. 사진 칸은 JS 가 켤 때만 보인다 —
  JS 가 꺼진 브라우저는 전처럼 번호·선택 항목만 보낸다. 줄인 결과가 원본보다 크면 원본, 디코딩이 안 되면(HEIC 등) 원본을 보내고,
  그래도 5MB 를 넘는 사진은 그 사진만 빼고 그 자리에서 알린다. 보내기를 누르면 줄이기가 끝날 때까지 버튼에 진행 상태가 보인다.
- 서버: `worker/photos.js`. 장당 5MB, 요청 전체 8MB(넘으면 폼을 파싱하지 않고 `?error=toolarge`). 형식은 파일 앞 바이트로 판정해
  JPEG·PNG·WebP·HEIC·HEIF 만 저장하고, 그 밖은 그 사진만 빼고 접수는 계속한다. 저장이 실패해도 접수는 Slack 으로 가고 실패 장 수가 적힌다.
  Slack 전송이 실패한 신청의 사진은 지운다.
- 한 요청으로 보내는 까닭: 줄인 5장이 2MB 안팎이라 무료 플랜 CPU 10ms 안에서 파싱할 만하고, 사진을 따로 미리 올리면
  신청을 그만둔 사람의 사진도 KV 에 남아 하루 쓰기 한도(계정 전체 1,000건)와 저장 공간(1GB)을 쓴다. 번호가 틀린 신청은 KV 에 쓰지 않는다.
- 열람 주소는 추측할 수 없는 128비트 무작위 키가 곧 권한이다(서명 Secret 없음). 응답은 `X-Robots-Tag: noindex`, `Cache-Control: private`,
  `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; sandbox`. 저장된 형식이 허용 목록 밖이면 내려받기(attachment)로만 낸다.
  `robots.txt` 는 전부터 `/api/` 를 막는다.
- Slack 메시지에는 사진을 image 블록으로 싣는다(2026-11-27 사업주 요청, 메시지 안에서 바로 보이게). Slack 이 열람 주소에서 사진을 불러와
  메시지에 보여 준다 — 사진이 Slack 에 링크로만 가는 것이 아니다. Slack 이 그리지 못하는 WebP·HEIC·HEIF 는 링크 한 줄이다.
  KV 에서 30일 뒤 지워진 뒤에도 Slack 이 불러와 둔 사진이 Slack 쪽에 남는지는 확인하지 않았다.
  Slack 이 사진을 받아 가지 못하면 메시지 전체를 400 으로 거절한다. 흔한 까닭은 KV 지역 반영 지연이다(쓴 한국 쪽에는 바로 보여도 Slack 서버가 있는
  미국 쪽에는 수십 초 늦을 수 있다 — 2026-11-27 다른 브랜드 운영 시험에서 Slackbot GET 404. KV 는 없는 키를 읽은 404 도 60초쯤 캐시한다).
  그래서 image 블록이 있는 메시지는 첫 전송 전에 3초 기다리고, 거절되면 5초 뒤 image 블록 그대로 한 번 더 보낸다
  (최악 8초 남짓 고객 완료 화면이 늦는다, 값은 `SLACK_IMAGE_DELAYS`). 그래도 거절되면 image 블록을 빼고 링크로 보낸다(맨 아래에 '링크로 보냈습니다' 안내) — 사진 때문에 접수가 사라지지 않는다.
  웹훅이 끊긴 응답(403·404·410)은 기다리지 않고, 네트워크 예외는 결과를 몰라 다시 보내지 않는다.
- 깔때기: 사진을 보낸 접수는 `events` 의 `consult` 행 `ref` 에 `photo-<장 수>` 가 남고, 매일 집계(`consult_photo`, `photos`)로 허브 성적표에 넘어간다.
- 개인정보 고지: `/consult/` 폼 하단과 사진 칸 안내(`site.privacy.photoNote`), `/llms-full.txt`. 보관 기간을 바꾸면 `PHOTO_TTL_DAYS` 와 `site.privacy.photoDays` 를 같이.
- 사진 하나를 바로 지우려면 `npx wrangler kv key delete <id> --binding PHOTOS --remote` (id 는 링크 끝 32자).

### Slack 알림 모양 (2026-11-27)

사업주가 정한 브랜드 공통 형식이다(`consultSlackPayload()`, `functions/api/consult.js`). 네 종류 폼이 모두 이 모양으로 온다.

- 머리글 `새 상담 신청이 들어왔어요`(완료 화면 덧붙이기는 `같은 접수에 덧붙인 내용이 들어왔어요`) → `<!channel>`(채널 알림이 '멘션만'이어도 폰 푸시) →
  한 줄에 한 항목: 상담 분야 · 작업희망일 · 연락처 · 주소 · 현장 정보 · 문의 내용 · 화면에 보여준 예상 비용 → 사진 image 블록 → 맨 아래 운영 안내(context).
- 2열 `fields` 는 쓰지 않는다 — Slack 모바일에서 복사하면 줄바꿈이 사라진다.
- 연락처는 본문에서 전화 링크 `<tel:01012345678|010-1234-5678>` 로 감싼다(폰에서 누르면 전화 화면이 뜬다, 2026-12-08 사업주 휴대폰 시험). 평문 번호는 Slack 앱이 번호로 알아볼 때만 눌려 믿을 수 없었다. 알림 미리보기·'메시지 복사'용 `text` 에는 `010-1234-5678` 평문 그대로 둔다.
- 주소는 `https://map.kakao.com/link/search/<지역>` 링크로 감싼다(폰에서 카카오맵 앱으로 넘어간다). 지역 칸이 비면 빠른 상담 폼의 `regionHint` 를 쓰고 `(신청 페이지 기준)` 을 붙인다.
- 이 폼에는 이름·희망일 칸이 없다. 이름 줄은 두지 않고 작업희망일은 늘 `미지정` 이다. 칸을 늘리려면 위 '받는 항목은 최소로'대로 먼저 상의한다.
- 문의 내용은 자르지 않는다(폼 상한 2,000자). 상담 내용은 Slack 에만 남기 때문이다. section 한도 3,000자를 넘으면 section 을 나눈다.
- 사용자 입력은 `&` `<` `>` 를 이스케이프한다 — 입력 안의 `<!channel>` 이나 링크 꾸밈이 먹지 않는다.
- 메시지 `text`(알림 미리보기·'메시지 복사')는 같은 항목을 `라벨: 값` 평문으로, 사진이 있으면 빈 줄 뒤 `현장 사진 N장` 과 주소를 한 줄에 하나씩.
- Slack 상담 채널로는 이 상담 알림만 간다. 깔때기 요약은 보내지 않는다(2026-11-28).

### 웹훅 URL 은 코드에 넣지 않는다

정적 사이트라 클라이언트에 들어간 값은 **전부 공개**된다. 웹훅 URL 이 노출되면
누구나 그 채널에 무제한으로 메시지를 밀어 넣을 수 있다. 반드시 환경변수로 둘 것.

**운영** — Worker `yupumjeongri-xyz` 에 Secret 으로 등록되어 있다 (배포해도 유지된다).

```bash
npx wrangler secret put SLACK_WEBHOOK_URL --name yupumjeongri-xyz
```

**로컬** — 저장소 루트에 `.dev.vars` 를 만든다 (`.gitignore` 되어 있다).

```ini
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/...
```

`astro dev` 는 Pages Functions 를 실행하지 않는다. 폼 전송까지 확인하려면:

```bash
npx wrangler pages dev dist --compatibility-date=2026-08-10
```

### 전송 실패 기록, 시험 접수, 허브 카운터 (2026-11-26, 2026-11-28)

Slack 전송이 실패하면 신청자는 `?error=send`(Secret 이 없으면 `?error=config`)로 되돌아가고, 그 횟수와 까닭이 D1 `events` 에
`type = 'fail'` 로 남는다(`worker/funnel.js` `recordConsultFail`). 번호·내용은 남기지 않는다. 전에는 실패가 어디에도 남지 않아
웹훅이 끊겨도 알 수 없었다.

2026-11-28 운영자 결정("Slack 상담 채널엔 실제 고객 문의만, 주간 요약은 관제판에서")으로 월요일 Slack 요약을 없앴다. 대신:

- **시험 접수.** 번호가 `010-0000-0000` 이거나 문의 내용에 `[시험]` 이 있으면 Slack 에 보내지 않고 완료 화면으로 보낸다. 사진도 저장하지 않고
  깔때기(D1)에도 세지 않는다. Slack 모양을 꼭 봐야 하는 날만 Worker 변수 `ALLOW_TEST_TO_SLACK=on` 을 넣고 재배포한다(운영자 승인, 끝나면 뺀다).
- **허브 카운터.** 접수·전송 실패·시험이 한 건마다 공용 D1 `hub_leads` 의 `points` 표(바인딩 `HUB_DB`)에 한 행으로 남는다
  (`worker/hubstats.js`, 번호·내용 없음, 400일 뒤 지움). 다른 Worker 도 이 DB 를 같이 쓰고, 공용 스키마는 이 저장소
  `migrations-hub/` 가 맡는다(적용: `npx wrangler d1 migrations apply hub_leads --remote`, 운영자 요청 때만). 운영자 허브의 관제판 성적표가 이것을 읽는다.
- **매일 09:00 KST cron**(`wrangler.jsonc` `triggers.crons` `0 0 * * *`): 어제 깔때기 숫자와 유입 출처·들어온 페이지 상위 5를 `hub_leads` 에 넘기고,
  상담 웹훅에 빈 요청(`{}`)을 보내 살아 있는지 본다. Slack 은 text 가 없는 요청에 메시지를 만들지 않고 `no_text` 로 답한다(= 살아 있음).
  `no_service` 같은 답이면 끊긴 것이고, 성적표의 '웹훅' 칸에 보인다.

cron 을 끌 때는 `triggers` 를 지우지 말고 `crons` 를 빈 배열로 둔다. 배경과 조회 명령은 `docs/seo-naver.md` 4-16·4-19.

### 스팸 방어

허니팟 필드(`hp_leave_blank`, `FormHidden.astro`) + 필수값 검증 + 필드별 길이 제한이 들어가 있다.
허니팟 이름·라벨은 자동완성이 알아보는 단어(company·회사명·name·email …)를 쓰지 않는다 — 예전 `company`/'회사명'은
모바일 자동완성이 채워 실제 신청이 봇으로 버려질 수 있었다. 같은 이유로 **허니팟 값이 있어도 번호가 정상이면
버리지 않고 '스팸 의심' 표시를 붙여 Slack 으로 보낸다.**
그래도 `/api/consult` 는 공개 엔드포인트이므로, 유입이 생긴 뒤
Cloudflare 대시보드에서 해당 경로에 **Rate limiting rule** 을 걸 것.

## SEO

- 페이지마다 `<title>`, `meta description`, `canonical`, OG 태그 — `BaseLayout` 이 처리
- H1 은 페이지당 하나
- `sitemap-index.xml` 은 `@astrojs/sitemap` 이 빌드 시 자동 생성
- `robots.txt` 는 `public/robots.txt`
- JSON-LD: 홈·지역 허브 `Organization`(`/#business`), 서비스·지역 `Service`(지역은 `AdministrativeArea`/`City` 객체 +
  상위 행정구역), FAQ 있는 페이지 `FAQPage`, 칼럼 `Article`, 전 페이지 `BreadcrumbList`. 빌더는 `src/data/schema.ts`.
  `LocalBusiness` 를 쓰지 않는 이유: 구글이 address 를 필수로 요구하는데 주소는 공개하지 않는다(2026-10-23 전환).
- 아이콘: `public/favicon.svg` 하나가 원본. `npm run icons` 가 `favicon.ico`·`apple-touch-icon.png`·`icon-192/512.png` 를 굽는다.
- 사이트맵 lastmod 는 칼럼에만(frontmatter 날짜). 빌드 날짜를 전 페이지에 찍지 않는다.
- URL 은 trailing slash 로 통일 (`astro.config.mjs` 의 `trailingSlash: 'always'`)

### 네이버 순위 — 건드리기 전에 읽을 것

2026-09 기준 **시군구 페이지가 "{지역} 유품정리" 54개 키워드 중 29개에서 네이버 웹 영역 12위 안**
(1위 10개)에 든다. 분석·기준선·재측정 방법은 [`docs/seo-naver.md`](docs/seo-naver.md).

- 순위는 시군구 템플릿에서 나온다 — `src/pages/area/[region]/[city]/index.astro` 의 `title`
  ("송파구유품정리 · 송파 유품정리 …")·`description`("송파유품정리 업체 — …")과 `cityShortName()`.
  **이 패턴은 바꾸지 말 것.** 고쳐야 하면 일부 지역에 먼저 적용하고 순위를 재서 확인한다.
- URL·slug 변경, `.xyz` → `.co.kr` 도메인 이전은 순위 리셋 위험이 있다.
- **동 페이지는 2026-11-15 부터 `noindex, follow`·사이트맵 제외**(사업주 승인, `docs/seo-naver.md` 4-15). 지역명 치환 템플릿이 사이트의 97%라 사이트 전체가 낮게 평가됐다고 판단했다.
  다시 여는 건 `src/data/dongCases.ts` 에 운영자가 확인한 실제 작업 기록이 생긴 동만 — 그 파일 하나로 noindex 와 사이트맵이 같이 풀린다.
- **시·군·구 페이지는 2026-12-14 부터 `src/data/cityIndex.ts` 에 근거가 적힌 15곳만 색인**이고 나머지 41곳은 `noindex, follow`·사이트맵 제외다(운영자 결정, `docs/seo-naver.md` 4-22).
  동 페이지를 뺀 뒤 한 달 동안 회복이 없어 같은 틀의 시·군·구도 줄였다. 다시 여는 건 그 파일에 근거(손으로 쓴 지역 특징·실제 현장 사진·지역 칼럼·실제 접수)와 함께 한 곳씩.
- 순위·색인 측정: **`naver-rank.mjs`·`naver-index.mjs` 는 쓰지 않는다** — 2026-10-13·10-21 운영자 결정(네이버 검색 화면
  자동 조회 전면 중단). 서치어드바이저·Search Console·Bing Webmaster 와 사람이 직접 보는 소수 표본으로만 잰다(`docs/seo-naver.md` 5장).
- 봇 실제 방문(콘솔 없이, 우리 Cloudflare 만 조회): `node scripts/bot-crawl.mjs --days 21` — Yeti·Googlebot·GPTBot 등 일별 요청·상태코드·상위 경로
  (Cloudflare 적응형 표본, 과거 30일까지. 토큰은 `CF_API_TOKEN` 또는 wrangler OAuth).
- 봇 방문 정확 집계: Worker 가 D1 `bot_hits` 에 KST 일별로 센다(`worker/botlog.js`, 처음 한 번 `npx wrangler d1 migrations apply yupumjeongri-funnel --remote`) —
  `npx wrangler d1 execute yupumjeongri-funnel --remote --command "SELECT day, bot, SUM(hits) FROM bot_hits GROUP BY 1, 2 ORDER BY 1 DESC"`.
- 시군구 페이지끼리 본문 유사도(유사문서 제외 원인, `docs/seo-naver.md` 4-2·4-5):
  `npm run build && node scripts/area-similarity.mjs`. 시군구 템플릿에 공통 문구를 더하면 이걸로 평균이 오르지 않는지 볼 것.
  지역마다 다른 본문은 `src/data/cityStats.ts`·`cityDongHousing.ts`(2025 인구주택총조사, KOSIS)에서 만든다 — 출처 없는 지역 정보는 넣지 않는다.

### AI 크롤러 / LLM 인용 (AEO)

"유품정리 비용 얼마" 류 질문의 답이 검색에서 LLM 으로 넘어가는 중이다.
이 사이트는 **금액을 실제로 공개하는 몇 안 되는 사이트**라 인용되는 쪽에 서는 것이 유리하다.

- `public/robots.txt` 에 GPTBot·ClaudeBot·PerplexityBot·Google-Extended 등을 **명시적으로** Allow.
  `User-agent: *` 로도 이미 허용되지만, 로봇 규약상 특정 UA 그룹에 매칭된 봇은 `*` 를 통째로
  무시하므로 그룹마다 `Disallow` 를 다시 적어야 한다. 지우지 말 것.
- `/llms.txt` — llmstxt.org 규약의 요약 인덱스. **가격표를 파일 안에 직접 넣는다.**
  HTML 을 파싱하지 않는 모델도 금액을 바로 인용할 수 있게 하는 것이 목적이다.
- `/llms-full.txt` — 서비스별 진행 단계와 FAQ 전문까지 담은 전문판.

둘 다 `src/pages/llms*.txt.ts` 가 `src/data/*` 에서 생성한다. 가격·서비스·FAQ 를 고치면
자동으로 따라 바뀌므로 **텍스트를 하드코딩하지 말 것**. FAQ 는 `/faq/` 페이지와 원본을
공유하도록 `src/data/faqs.ts` 로 빼 두었다.

## Cloudflare Workers 배포

실서비스는 Cloudflare **Worker** `yupumjeongri-xyz` 로 서빙된다
(정적 자산 `dist/` + `/api/consult` 핸들러, 설정은 루트 `wrangler.jsonc`).
커스텀 도메인 `yupumjeongri.xyz` 는 대시보드에서 이 Worker 에 연결되어 있고,
`wrangler.jsonc` 에는 routes 를 적지 않으므로 배포해도 그대로 유지된다.

### 자동 배포 — main 에 푸시하면 배포 (2026-11-18 전환)

운영자 결정(2026-11-18)으로 손으로 돌리던 배포를 없앤다. Cloudflare 가 이 저장소를 직접 보고
(Workers Builds), `main` 에 푸시할 때마다 빌드해서 배포한다. 어느 기기에서 푸시해도 결과가 같다.

| 단계 | 값 |
|---|---|
| 연결 위치 | 대시보드 → Workers & Pages → `yupumjeongri-xyz` → Settings → Build → Connect repository |
| Production branch | `main` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Root directory | `/` |
| Build variables | `NODE_VERSION=22` (`.nvmrc` 와 같은 값). 그 밖에 넣을 값은 없다 — 빌드는 환경변수를 읽지 않는다 |
| Preview builds | 켜지 않는다. 프리뷰도 운영 `SLACK_WEBHOOK_URL` 을 써서 시험 제출이 운영 Slack 으로 간다 |

- **연결됐는지 아는 법**: GitHub 커밋 옆에 `Workers Builds: yupumjeongri-xyz` 표시가 붙는다.
  이 표시가 없는 동안은 아직 연결 전이고, 푸시해도 배포되지 않는다.
- **푸시가 곧 배포다.** 확인하지 않은 변경, 문서만 고친 커밋도 `main` 에 푸시하면 운영이 다시 빌드된다.
  푸시 전에 `npm run check` 와 `npm run build` 를 통과시킨다. 덜 끝난 작업은 `main` 이 아닌 브랜치로 올린다.
- **배포 확인**: 커밋 옆 표시가 성공인지 보고, `/` · `/cost/` · `/consult/` · `/llms.txt` 응답과
  `sitemap-0.xml` 의 주소 수를 본다. 실패하면 대시보드의 빌드 로그 첫 오류 줄을 본다.
- **IndexNow 는 자동 배포에 넣지 않았다.** 넣으면 문서만 고친 푸시에도 같은 주소를 매번 다시 보내게 된다
  ("바뀐 URL 만" 원칙). 칼럼을 더하거나 고친 푸시는 배포가 끝난 뒤
  `npm run build && node scripts/indexnow.mjs --recent`, 그 밖에는 바뀐 경로만
  `node scripts/indexnow.mjs <경로>` 로 보낸다. Cloudflare 로그인 없이 어느 기기에서나 된다.
  Windows 의 Git Bash 에서는 경로를 앞 슬래시 없이 넘긴다(`column/foo/`). `/` 로 시작하면 Git Bash 가
  `C:/Program Files/Git/…` 로 바꿔 넘기고, 스크립트는 그런 인자를 보면 아무것도 보내지 않고 멈춘다(2026-12-19).
- **네이버 IndexNow 는 매일 밤 따로 보낸다(2026-12-10).** 네이버 IndexNow 는 `.github/workflows/indexnow-daily.yml` 이 다음 날 보낸다(0시 10분 예약). 예약 실행은 운영 사이트맵에서 lastmod 가 전날인 주소만 고른다(`scripts/indexnow-daily.mjs`, `UNTIL_DAYS_AGO=1`). GitHub 예약 실행이 예정보다 늦게 돌아(2026-12-11~13 은 약 16시간 늦은 다음 날 14~15시) 그날로 고르면 늦게 바뀐 주소가 빠지기 때문이다(2026-12-13). 클라우드 예약 루틴에서는 네이버가 403 으로 막혀서(2026-12-10 확인) 옮겼다. 루틴의 네이버 403 은 실패로 보지 않고 다시 보내지 않는다. api.indexnow.org(빙 등)는 루틴이 바로 보낸다. 네이버가 2xx 가 아니면 이 작업이 실패로 끝나고 GitHub 이 메일로 알린다. 손으로 돌리려면 Actions 의 「네이버 IndexNow」 → Run workflow.
- **되돌리기**: 대시보드 → Deployments 에서 이전 버전을 고르거나 `npx wrangler rollback`.
  그 뒤 원인 커밋을 되돌려 푸시한다(안 그러면 다음 푸시가 다시 덮는다).
- 전환 시점(2026-11-18) 확인: `origin/main`(`874e3a6`)을 새로 받아 빌드한 결과가 운영본과 같았다
  (사이트맵 84 주소, `/` · `/cost/` · `/llms.txt` 본문 일치). 연결만으로 운영 내용은 바뀌지 않는다.

### 손으로 배포 (급할 때만)

자동 배포가 실패했고 바로 고칠 수 없을 때만 쓴다. 다음 푸시 때 자동 배포가 다시 덮어쓴다.

```bash
npm run build && npx wrangler deploy
```

- 사업주 Cloudflare 계정으로 `wrangler login` 되어 있어야 한다.
- `SLACK_WEBHOOK_URL` Secret 은 Worker 에 등록되어 있고 배포 후에도 유지된다.
  없으면 상담 폼이 `?error=config` 로 되돌아온다.
- `functions/` 디렉터리는 Pages 규약이지만, Worker 에서는 `worker/index.js` 가
  같은 핸들러를 import 해 `/api/consult` 에 연결한다 (로직은 한 곳만 수정하면 된다).

## 남은 작업 (TODO)

### 운영자가 직접 할 일 — 우선순위 순 (2026-11-15 정리)

배경: 10/30 네이버 노출 −93%, 구글 3개월 노출 45 → 11/15 동 페이지 1,096쪽 noindex·사이트맵 84 URL 로 축소 배포(`docs/seo-naver.md` 4-15).
끝낸 항목은 체크하고 날짜를 적는다. 1~2 는 이번 배포 효과를 앞당기는 일이라 가장 먼저.

- [x] **0. Cloudflare 에서 이 저장소 연결하기 — 자동 배포** (2026-11-18 운영자가 연결. 빌드 설정은 전부터 있었고 GitHub 연결만 끊겨 있었다)
  - 대시보드 → Workers & Pages → `yupumjeongri-xyz` → Settings → Build → Connect repository → `ltw-freedom/yupumjeongri.xyz`
  - 설정값은 [배포](#cloudflare-workers-배포) 절의 표 그대로. 끝나면 Claude 에 알려 시험 푸시로 확인
- [ ] **1. 네이버 서치어드바이저 — 사이트맵 다시 제출 + 핵심 페이지 수집 요청** (10분)
  - 2026-11-28: 지금 요청할 목록은 `docs/seo-naver.md` 4-18 '운영자가 할 일'에 있다(한 번 하면 끝. 그 뒤 새 칼럼은 예약 작업의 IndexNow 가 보낸다)
  - 요청 → 사이트맵 제출: `https://yupumjeongri.xyz/sitemap-index.xml` (305 → 84 URL 로 바뀜)
  - 요청 → 웹 페이지 수집: `/` · `/cost/` · `/faq/` · `/process/` · `/service/yupumjeongri/`
  - 동 페이지는 수집 요청하지 말 것(noindex 라 의미 없음)
- [ ] **2. 구글 Search Console — 사이트맵 다시 제출** (5분)
  - Sitemaps → `sitemap-index.xml` 제출. URL 검사로 `/`·`/cost/` 색인 생성 요청
  - 몇 주 동안 '페이지' 보고서에 'noindex 태그에 의해 제외됨'이 1,000 가까이 늘어난다 — 의도한 결과, 손대지 않는다. 동 페이지 '삭제' 요청도 하지 않는다
- [ ] **3. 네이버 블로그에 실제 현장 기록 올리기** (2026-11-26 운영자 결정: 블로그는 보류. 열 때 허브 `/naver-blog-setup` 으로)
  - 네이버 AI 브리핑·통합검색 출처는 대부분 블로그·지식iN·플레이스라 웹사이트만으로는 불리하다
  - 실제 작업만(지어낸 사례 금지). 지역·주거 형태·견적서 금액 범위(부가세 별도)·작업 전후 사진. 고인·유가족을 알아볼 내용은 빼기
  - 글 끝에 `https://yupumjeongri.xyz/cost/` 링크 하나
- [ ] **4. 실제 작업 기록을 사이트에도 넘기기** (2026-11-27 운영자 결정: 하지 않는다. 운영자가 기록을 주면 그때만 넣는다. 구조는 준비돼 있다)
  - 다음 작업 때 Claude 에 `작업 끝난 날짜 · 동 이름 · 주거 형태(예: 다세대 3층, 엘리베이터 없음) · 견적서 금액 범위 · 한두 줄 요약`을 주면
    `src/data/dongCases.ts` 에 넣는다 → **그 동 페이지만 noindex 가 풀리고 사이트맵에 다시 들어간다**
- [ ] **5. 실제 의뢰인 한 줄 후기 받기** — 작업까지 간 건부터. 받으면 Claude 에 원문 그대로 전달(지어낸 후기 금지, 아래 '후기 섹션')
- [ ] **6. Bing Webmaster — Crawl Control 최대로** (5분, 4-10 에서 남은 일)
  - Configuration → Crawl Control → 전 시간대 맨 위(Faster crawl) → Save. `/cost/` 가 Indexed 로 바뀌었는지 URL Inspection 으로 확인
- [ ] **7. 2026-12-15 전후 재판정용 스크린샷 3장** — 다음 점검 때 Claude 에 전달
  - 2026-12-14: 스크린샷 없이 봇 수집·구글 숫자로 먼저 판정해 시·군·구를 15곳만 색인으로 줄였다(`docs/seo-naver.md` 4-22). 스크린샷은 여전히 필요하다 — 다음 재판정은 2027-01-14 전후
  - 서치어드바이저 콘텐츠 노출/클릭(최근 30일 일별 그래프), 사이트 진단(색인 그래프), GSC 실적(3개월, 노출수·평균 게재순위 켜기)
  - 판정 기준: 네이버 하루 노출 100 이상이면 회복 중, 50 미만이면 시군구 페이지 축소를 결정해야 한다(4-15)

- [ ] 후기 섹션 — 실제 의뢰인 코멘트를 받은 사례만 싣는다 (지어낸 후기 금지). 첫 실제 접수부터 작업 후 한 줄 요청
  (2026-10 실제 접수 6건(D1, 시험 제외), 10/28 뒤 새 접수 0. 공개 저장소라 접수 날짜·지역은 적지 않는다(2026-11-28 정리). 작업까지 간 건이 있으면 그 건부터)
- [ ] 현장 사진(2026-11-27) — 2026-11-27 푸시·배포됨(KV 바인딩 `PHOTOS` 포함).
  실제 사진 접수가 처음 들어오면 Slack 에서 사진이 열리는지 본다(운영 폼 시험 제출은 사업주가 정할 때만)
- [ ] Slack 알림 모양(2026-11-27, 브랜드 공통 형식) — 2026-11-27 푸시·배포됨. 첫 실제 접수에서 사진이 Slack 메시지 안에 보이는지,
  주소 링크가 폰에서 카카오맵으로 열리는지 본다(운영 폼 시험 제출은 사업주가 정할 때만)
- [ ] `/api/consult` Rate limiting rule — 유입이 늘면 Cloudflare 대시보드에서 건다 ([스팸 방어](#스팸-방어))
  (2026-11-27: 사진을 받기 시작해, 누가 번호 형식만 맞춰 반복 제출하면 KV 쓰기 한도(계정 전체 하루 1,000건)를 쓸 수 있다 — 남용이 보이면 바로)
  (2026-10-20: 스팸 0건, 외부 유입 하루 2명 안팎 — 아직 불필요. 2026-10-27 재확인: 10/20 뒤 제출 0, 유입 하루 2 — 그대로 불필요. 2026-11-03: 유입 거의 0 — 불필요)

### 하지 않기로 한 것 (2026-10-06 운영자 결정)

다시 제안하지 말 것. 정책이 바뀌면 이 목록부터 고친다.

- **사업자 정보·주소 표기 안 함** — 푸터·명함·JSON-LD(주소가 필요한 `LocalBusiness` 대신 `Organization`)·llms.txt·칼럼 어디에도 넣지 않는다.
  `site.ts` 에 주소 필드도 두지 않는다.
- **`/guarantee/` 최저가 보상제 페이지 안 만듦** — 따로 정한 조건이 없다. "최저가 보상"은
  `site.guaranteeShort`(동일 조건 타사 견적서 대비) 문장으로만 쓴다. '타사'는 대한유품정리가 아닌 업체 전부이고,
  조건 문구에 다른 업체 이름은 넣지 않는다(2026-11-25 운영자 결정, `docs/seo-naver.md` 4-23).
- **상표 출원 안 함** — 2026-10-06 KIPRIS 확인 시 '대한유품정리' 동일·유사 출원/등록은 없었다.
- **도메인 이전 안 함** — `.xyz` 유지. 네이버 순위가 이 도메인에 잡혀 있다 (`docs/seo-naver.md`).
- **네이버 스마트플레이스 등록 안 함**

### 완료 — 유지할 때 알아둘 것

- `/cost/` 비용 범위 공개 + `priceRange` / `AggregateOffer` / `Offer` / `PriceSpecification` JSON-LD.
  표시 문자열(`range`)과 스키마용 숫자(`minPrice`/`maxPrice`)가 `pricing.ts` 에 나란히 있으니 **항상 같이 고칠 것**.
  `Offer` 는 `PriceTable` 을 실제로 렌더하는 페이지(`/cost/`, 지역 페이지)에서만 붙인다.
- 표기 금액은 전부 **부가세 별도** — `pricing.ts` 의 `vatIncluded`·`vatLabel`·`vatNote` 한 곳에서 관리한다.
  새로 금액을 적는 곳(칼럼 본문 포함)에도 부가세 별도임을 같이 적을 것.
- 비용 직답 문장 `priceAnswer()` — `/cost/`·지역·서비스 페이지·llms.txt 가 같은 문장을 쓴다. 가격을 고치면 `pricesAsOf` 기준일도 올릴 것.
- `SLACK_WEBHOOK_URL` Secret — Worker 에 등록됨. 9/13·10/2 실제 접수 경로로 Slack 도착 확인.
- 실제 현장 사진 — `src/assets/cases/` 가공본 + `src/data/cases.ts`
- 서울 25개 구, 경기 31개 시·군, 동·읍·면 1,096쪽 (법정동 1,090 `src/data/districts.ts` + 신도시 별칭 6 `src/data/dongAliases.json`, 2026-11-15 부터 동 페이지는 noindex, 2026-12-14 부터 시·군·구는 15곳만 색인)
