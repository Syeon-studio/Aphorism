# Overload: 감정의 풍경 — 전시 웹사이트

아포리즘 Aphorism 단체전 웹사이트. 공개 사이트 + 작가가 고유 링크로 자기 페이지를 고치는 편집 화면.
상세 요구사항은 기획서(저장소 밖, 2026-11-25 작성)가 원본이고, 이 파일은 그 요약과 작업 규칙이다.

@AGENTS.md

## 전시 정보 (원본: DB settings 행. 기본값 `src/lib/exhibition.ts`)

- 기간: 2026-12-22(화) ~ 12-31(목), 매일 10:00–18:00, 첫날은 14:00 오픈(오프닝), 12-25(금) 휴관
- 장소: 서울 강남구 역삼로7길 16 역삼1동복합문화센터 1층 · 입장료 무료 · 한국어 단일
- 참여 작가 8명: 김미내, 김태현, 맹욱재, 박하영, 시언, 이민영, 이철영, 필독
- 마감: 11-30 1차 완성, 12-18 최종 완성. 작가 수정 마감은 오프닝 전(예: 12-21 18:00, 관리자 조정)

## 기술 스택

- Next.js 16 (App Router, `cacheComponents` + `partialPrefetching`) + TypeScript + Tailwind CSS v4
- 2단계부터: Supabase (Postgres + Storage, Auth·RLS 미사용), dnd-kit, browser-image-compression
- 배포: Vercel. 주소는 환경변수 `SITE_URL` → URL은 항상 `getSiteUrl()`(`src/lib/site.ts`)로 만든다. 하드코딩 금지.
- Next.js 16은 학습 데이터와 API가 다를 수 있다. 코드 쓰기 전에 `node_modules/next/dist/docs/`의 해당 문서를 확인한다.

## 명령어

```bash
npm run dev     # 개발 서버 (http://localhost:3000)
npm run lint
npm run typecheck  # 라우트 타입 생성 + tsc
npm run build   # 커밋 전 통과 확인
node scripts/generate-sample.mjs  # 더미 데이터·이미지 재생성
node scripts/generate-seed-sql.mjs  # sample.json → supabase/seed.sql 재생성
```

## 구조

```
src/app/                    / (메인), /artists/[slug] (작가 상세), robots.ts, sitemap.ts, not-found.tsx
src/app/edit/[token]/       작가 편집 화면 (+ preview/ 임시저장본 미리보기)
src/app/api/edit/[token]/   save(임시저장·완료), upload(이미지) Route Handler
src/app/admin/[adminToken]/ 관리자 대시보드, artists/[id](관리자 편집·미리보기)
src/app/api/admin/[adminToken]/  POST {action}(설정·작가 관리), artists/[id]/save·upload(마감 무시)
src/components/Poster/      포스터 (독립 폴더. PosterArt=그림·모션, shapes.ts=레이어 수치)
src/components/             SiteNav(공개 사이트 메뉴), ArtistView(작가 화면 본문, 공개·미리보기 공용), ArtistGrid, ExhibitionInfo, ArtistWorks(메이슨리), Lightbox, WorkCredit, Reveal, Footer
src/components/editor/      Editor(편집 화면), WorkCard(작품 카드·dnd-kit), RowsEditor(학력·전시 경력 줄 입력), ImagePicker, fields
src/lib/content.ts          작가 콘텐츠 검증(validateContent, 서버·브라우저 공용), 비교·이미지 참조 유틸
src/lib/edit/               server.ts(토큰 조회·마감·저장·업로드·이미지 정리), handlers.ts(저장·업로드 요청 처리, 작가·관리자 공용), load.ts, image-client.ts
src/lib/admin/              server.ts(ADMIN_TOKEN 확인·작가 관리·설정 저장), load.ts
src/lib/settings-validate.ts 전시 설정 검증, KST datetime-local 변환, SLUG_FORMAT
src/components/admin/       AdminDashboard
src/lib/data.ts             공개 데이터 접근 계층 (getSettings, getArtists…). Supabase 환경변수 없으면 sample.json
src/lib/supabase/server.ts  서버 전용 Supabase 클라이언트(service key), imageUrl(Storage 경로→URL)
src/lib/                    exhibition.ts(기본 설정·저작권자), format.ts(KST 날짜 표기), credit.ts, masonry.ts, site.ts
supabase/                   migrations/0001_init.sql(스키마), seed.sql(자동 생성), README.md(설정 절차)
src/types/content.ts        작가·작품 JSON 타입 (기획서 4장)
data/sample.json            더미 데이터 (scripts/generate-sample.mjs로 생성. 작가명만 실명, 글은 Lorem Ipsum: 서문 300·소개 200·작품설명 150자)
public/sample/              더미 이미지 (seed 데이터가 참조. 실제 사진으로 모두 교체된 뒤 삭제)
```

## 개발 단계 (기획서 6장)

1. 공개 사이트 — `data/sample.json`(작가 8명 실명 + 더미 소개·작품 4점)으로 메인·상세·라이트박스. 포스터는 임시 SVG  ✅ 완료 (작가 slug 확정: minae, taehyun, wookjae, hayeong, kiel, minyoung, chuly, feeldog)
2. DB 연결 — Supabase 테이블(settings, artists)·Storage, 공개 사이트가 published 읽기  ✅ 완료 (https://2026-aphorism.vercel.app, 환경변수 SITE_URL. 예전 aphorism-tan.vercel.app은 리디렉션)
3. 작가 편집 화면 `/edit/[token]` — 정보·작품 입력, 순서 변경, 이미지 업로드, 임시저장·완료  ✅ 완료
4. 관리자 화면 `/admin/[admin_token]` — 작가 추가·토큰, 전시 정보, 마감 일시, 미공개 변경, 백업 복구  ✅ 완료
   (+ 작가 순서·주소 변경, 토큰 재발급, 공개 중단, 삭제). 다음 ← 5단계
5. 마감 — 최종 포스터, `public/og.png` ✅(16:9 포스터 v2-64, 1200×675. `OG_IMAGE` in site.ts), 실기기 테스트, 성능 점검

## 디자인·구현 규칙

- 글꼴: 사이트 전체 TT북엔드바탕(눈누 웹폰트 CDN `projectnoonnu/2410-2`, globals.css @font-face, 400=R·700=SB, 파일은 저장소에 두지 않음).
  포스터 모서리 글자와 LANDSCAPES OF EMOTION만 Noto Sans KR(next/font).
- 브레이크포인트: 기본 = 모바일(<768), `tablet:`(≥768), `desktop:`(≥1200). Tailwind 기본 sm/md/lg/xl은 꺼져 있다.
- 모바일 우선. 공개·편집 화면 모두 360px 폭에서 깨지지 않을 것.
- 메뉴(`SiteNav`, 메인·작가 페이지): `wide:`는 상단 고정 바(참여작가에 작가명 드롭다운), 그 외는 오른쪽 위 햄버거 → 전체 화면 메뉴.
  항목 Home(/#top) · 전시 서문(/#intro) · 참여작가(/#artists, 작가명 → /artists/slug) · Contact(/#contact). 섹션은 `scroll-mt-14`.
- 메인 작가 그리드 2/4/4열, 썸네일 정사각형(object-cover). 작가 상세 메이슨리 2/3/3열(JS로 순서대로 가장 짧은 열에 배치, 저장된 width/height로 자리 확보, 크롭 없음).
- 메이슨리는 2열·3열 배치를 서버에서 모두 계산하고 CSS로 전환한다(화면 폭을 JS로 재지 않음).
  DOM은 작가가 정한 순서 그대로 두고 CSS grid 위치(열·행)로 배치한다 — 키보드·화면 낭독기 순서 유지. 열 단위 DOM으로 되돌리지 말 것.
- 라이트박스: `<dialog>` 항상 마운트 + showModal/close. 배치 전환은 커스텀 variant `wide:`
  (≥1200px 또는 ≥768px 가로) — globals.css 참고. 배경 클릭 = 사진·버튼·글자·`[data-keep]` 이외 영역.
  좁은 화면의 ← → 버튼은 화면 하단 고정 바.
- 학력·전시 경력은 줄 단위 배열(`EducationEntry`·`ExhibitionEntry`). 공개 화면은 CSS grid 열 정렬,
  전시제목은 출력 시 「」 자동(`formatExhibitionLine`). 편집 화면 기본 줄 수 학력 3·전시 5, 빈 줄은 저장 시 제거.
  순서는 전시 경력(위에서부터 최신순, 완료 시 1줄 이상 필수) → 학력(선택). 편집 화면 제목에만 "(필수 입력)/(선택 입력)".
  학력이 비면 공개 화면에서 영역째 생략. 시드 더미 학력 줄(OO대학교)은 `visibleEducation()`이 공개 화면에서 걸러낸다(DB는 그대로).
- 작가 사진 2종: `portrait_image`(작가 프로필 사진 — 브라우저에서 가운데 기준 정사각형 800px로 잘라 저장, 흰 배경 안내, 작가 상세 이름 위),
  `profile_image`(대표 작품 사진 — 메인 목록 정사각형 썸네일·공유 미리보기). 작가 소개·작품 설명은 500자 제한.
  DB에서 읽은 콘텐츠는 `coerceContent()`로 정규화(예전 텍스트 형식이어도 화면이 깨지지 않게).
- `cacheComponents` 때문에 `dynamicParams` 설정 불가. 없는 작가 주소는 200 + 자동 `noindex`로 응답한다(문서상 정상 동작).
- 포스터는 SVG 코드, `components/Poster/`에 분리, `aria-label` 필수. 최종 시안 v2-64(원본: 프로젝트 파일 `poster/v2-64-*-responsive-2`):
  5:4 이하 화면은 9:16, 5:4보다 넓은 화면은 16:9 기준 모서리 글자(컨테이너 쿼리 aspect-ratio > 5/4로 전환, 메뉴는 `poster-wide:` variant, 크기 cqw·cqh), 가운데 그룹은 모서리 글자와 겹치지 않게 JS로 배율 조정,
  SVG `<animate>` 모션(11.5초 반복, 동작 줄이기면 3초 장면에서 정지). 세로 화면은 위쪽 글자를 왼쪽 위에 모으고 햄버거는 오른쪽 위. 상단 바는 포스터 맨 위에서 숨기고 스크롤을 시작하면 표시(가로 화면 햄버거도 같음). 메뉴 바 배경 = 포스터 배경색 #faf1ec, 글자 = 포스터 글자색 #0a1a96, 아래 흰 그림자.
  스크롤 화살표는 가운데 아래(아래쪽 모서리 글자 마지막 줄 기준), 겹치는 아래쪽 모서리 글자만 JS로 줄임(최소 50%).
- 이미지: `next/image`, 썸네일(600px)만 목록에서 로드. 모든 작품 이미지 alt = 작품 제목.
- 스크롤 등장 효과: `Reveal`로 감싼 영역의 제목·문단·목록 항목이 화면에 들어올 때 하나씩 은은하게 나타남(메인 섹션, 작가 상세). 첫 화면에 이미 보이는 항목은 그대로.
- `prefers-reduced-motion`이면 애니메이션 끔 (globals.css에 전역 처리 있음).
- 편집·관리 페이지는 `robots: { index: false }` 메타데이터를 건다 (헤더 noindex도 next.config.ts에 있음).
- 데이터: 공개 페이지는 `src/lib/data.ts`만 사용. `'use cache'` + `cacheLife("hours")` + `cacheTag`.
  저장 후 `revalidateTag(CACHE_TAGS.artists | settings, "max")` (Next 16: 인자 2개 필수, 1개짜리는 deprecated).
  공개 쿼리에서 `edit_token`·`draft`를 select하지 않는다.
- DB 보안: RLS 켜고 정책 없음(anon 차단), 접근은 service key(서버)만. 날짜 표시는 `src/lib/format.ts`(Asia/Seoul 고정).
- 이미지 경로: DB에는 Storage 버킷 내 경로(`{artist_id}/{work_id}_thumb.webp`) 저장, 표시할 때 `imageUrl()`로 변환.
- 작가 페이지 등 동적 라우트에서 `params`는 반드시 `<Suspense>` 안에서 await (밖에서 읽으면 재검증 시 500).
- 편집: 저장은 `POST /api/edit/[token]/save` 하나(action: draft|publish). 서버에서 토큰·마감(서버 시계)·`validateContent` 재검증.
  `baseUpdatedAt`으로 낙관적 잠금(다른 탭·기기에서 먼저 저장 시 409). 완료 시 published_backup에 직전 공개본 1개 보관.
- 이미지: 브라우저에서 확대용(긴 변 1920)·썸네일(가로 600) WebP(미지원 시 JPEG) 생성 → upload API → Storage.
  파일명에 랜덤 값(덮어쓰기 금지, 캐시 문제). 어디에도 안 쓰이는 파일은 저장 시 1시간 유예 후 삭제.
- 편집·미리보기 페이지: `robots noindex` + `referrer: no-referrer` (토큰이 든 주소가 외부로 새지 않게).
- 관리자: `ADMIN_TOKEN`(24자 이상) 일치 시에만, 틀리면 404. 비교는 timingSafeEqual. 관리자 저장은 마감 무시.
  설정·작가 관리 후 `revalidatePath("/", "layout")` + 태그로 공개 사이트 전체 즉시 갱신.
- 브라우저는 DB에 직접 쓰지 않는다. 저장은 Route Handler 경유, 서버에서 토큰↔작가 일치만 확인.

## 저작권·크레딧

- 저작권자 표기: **아포리즘 Aphorism** (`COPYRIGHT_HOLDER`)
- LICENSE: 소스 코드는 MIT, 작품·사진·전시 텍스트·포스터 디자인·`data/`·`public/`은 All rights reserved
  (작품 = 각 작가, 사진 = 각 촬영자).
- 푸터 문구 (`src/components/Footer.tsx`, 모든 페이지 공통):
  > © 2026 아포리즘 Aphorism. All rights reserved.
  > 작품 이미지의 저작권은 각 작가에게 있습니다. 사전 허락 없이 복제·배포하거나 AI 학습에 이용할 수 없습니다.
- 작품 크레딧은 반드시 `src/lib/credit.ts`(`getCreditParts`, `formatCreditLine`)와 `WorkCredit` 컴포넌트로만 만든다.
  - 캡션(여러 줄): *제목*(기울임) / 년도, 재료, 크기 / 기타 정보 / 사진: 촬영자
  - 한 줄: `작가명, 〈제목〉, 년도, 재료, 크기, 기타. 사진: 촬영자`
  - 빈 항목은 구분자째 생략. 촬영자는 작품별 `photo_credit` 필드(기획서 이후 추가, 선택).

## 크롤러 정책 (`src/app/robots.ts`)

- AI **학습용** 크롤러만 차단(GPTBot, ClaudeBot, Google-Extended, CCBot 등). 일반 검색엔진과 AI 검색·사용자 요청형 봇은 허용.
- 링크 미리보기 봇(facebookexternalhit, kakaotalk-scrap, Twitterbot)은 절대 차단하지 않는다 — 카카오톡·인스타 공유가 깨진다.
- `/edit/`, `/admin/`, `/api/`는 모든 봇에 Disallow. 보조로 모든 응답에 `X-Robots-Tag: noai, noimageai`.

## 보안 — 이 저장소는 Public이다

- 커밋 금지: `.env*`(단 `.env.example`은 변수 이름만), Supabase service key, `ADMIN_TOKEN`, 작가 편집 토큰·편집 링크,
  작가 개인 연락처(전화번호·개인 이메일), 미공개 작품 원본 파일, 내부 회의 메모.
- 비밀값은 `.env.local`(로컬)과 Vercel 환경변수에만. 코드에는 `process.env.X`로만 참조.
- 서버 전용 값에 `NEXT_PUBLIC_` 접두사를 붙이지 않는다. service key를 쓰는 모듈은 `import "server-only"`.
- 시드·테스트 데이터에 실제 토큰을 넣지 않는다. 토큰은 런타임에 생성(24자 이상 랜덤).
- 커밋 전 `git diff --cached`로 비밀값이 섞이지 않았는지 확인한다.

## 미정 사항

- 최종 포스터 디자인·3구도 시안 / 연락처(이메일·인스타그램) / 수정 마감 일시
- 작품당 사진 1장으로 충분한지 / 전시 종료 후 아카이브 유지 여부
