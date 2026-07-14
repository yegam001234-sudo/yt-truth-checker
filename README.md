# 댓글로 보는 진실 (yt-truth-checker)

유튜브 영상 링크를 넣으면 댓글 여론을 분석해서 1~5점 신뢰도 점수와 대표 댓글을 보여주는 사이트입니다.

- 점수 기준: 5점(사실/신뢰 강하게 뒷받침) ~ 1점(가짜/조작 의혹 강함), 3점은 중립
- 댓글 분석은 기본적으로 무료 키워드 분석기로 동작하고, `ANTHROPIC_API_KEY`를 넣으면 AI 정밀 분석으로 자동 전환됩니다.

---

## 1. 로컬에서 실행해보기

```bash
npm install
cp .env.example .env
# .env 파일을 열어 YOUTUBE_API_KEY를 채워넣기
npm run dev
```

브라우저에서 http://localhost:3000 접속.

---

## 2. 유튜브 Data API 키 발급받기 (필수, 무료)

1. https://console.cloud.google.com 접속 후 로그인
2. 새 프로젝트 생성 (아무 이름이나 가능)
3. 좌측 메뉴 "API 및 서비스" → "라이브러리" → "YouTube Data API v3" 검색 후 **사용 설정**
4. "API 및 서비스" → "사용자 인증 정보" → "사용자 인증 정보 만들기" → "API 키"
5. 생성된 키를 복사해서 `.env`의 `YOUTUBE_API_KEY`에 붙여넣기

무료 할당량은 하루 10,000 유닛이며, 댓글 목록 조회는 1회 호출당 1유닛이라 일반적인 개인 서비스로는 충분합니다. 트래픽이 많아지면 콘솔에서 할당량 증설을 신청할 수 있습니다.

---

## 3. 무료로 배포하기 (Vercel 기준, 추천)

1. 이 폴더를 GitHub 저장소에 올리기 (`git init` → `git add .` → `git commit` → GitHub에 push)
2. https://vercel.com 가입 (GitHub 계정으로 로그인 가능)
3. "Add New Project" → 방금 만든 저장소 선택 → Import
4. 배포 전 "Environment Variables"에 `YOUTUBE_API_KEY` 추가 (선택: `ANTHROPIC_API_KEY`)
5. Deploy 클릭 → 몇 분 뒤 `https://프로젝트이름.vercel.app` 형태의 무료 URL 발급

이후 Vercel 프로젝트 설정의 "Domains"에서 직접 구매한 도메인(예: xxx.com)을 연결할 수 있습니다.

---

## 4. 구글/네이버 검색 등록 (SEO)

사이트가 실제 URL로 배포된 뒤 진행하세요.

**구글 서치 콘솔**
1. https://search.google.com/search-console 접속
2. "URL 접두어"에 배포된 사이트 주소 입력
3. "HTML 태그" 방식으로 소유권 확인 선택 시 발급되는 코드를
   `app/layout.tsx`의 `verification.google` 값에 넣고 재배포
4. 소유권 확인 후 "Sitemaps" 메뉴에서 `sitemap.xml` 제출

**네이버 서치어드바이저**
1. https://searchadvisor.naver.com 접속
2. 사이트 등록 → HTML 태그 확인 방식 선택
3. 발급된 코드를 `app/layout.tsx`의 `other["naver-site-verification"]` 값에 넣고 재배포
4. "요청 → 사이트맵 제출"에서 `sitemap.xml` 제출

`public/robots.txt`, `public/sitemap.xml`의 `YOUR-DOMAIN.com`을 실제 도메인으로 바꿔주세요.

---

## 5. 광고로 수익 만들기 (구글 애드센스)

1. https://www.google.com/adsense 에서 본인 명의로 가입 신청 (본인 인증 필요, 심사에 보통 1~2주 소요)
2. 승인 후 발급되는 퍼블리셔 ID(`pub-` 로 시작)를 `public/ads.txt`에 넣기
3. 애드센스에서 발급하는 광고 스크립트를 `app/layout.tsx`의 `<head>` 영역에 추가
   (원하시면 이 단계는 이어서 코드로 추가해드릴 수 있습니다)
4. 애드센스는 콘텐츠와 트래픽이 어느 정도 있어야 심사 통과가 잘 되는 편이라, 사이트를 어느 정도 운영한 뒤 신청하는 것도 방법입니다.

애드센스 외에도 네이버 애드포스트, 카카오 애드핏 같은 국내 광고 네트워크도 고려할 수 있습니다.

---

## 6. 알아두면 좋은 점

- 이 점수는 "댓글 여론"을 분석한 참고 지표이지, 사실 여부를 공식적으로 검증하는 도구는 아닙니다. 화면에도 이 안내 문구가 항상 표시됩니다.
- 댓글이 적거나 비활성화된 영상은 분석이 되지 않거나 정확도가 낮을 수 있습니다.
- 기본 키워드 분석기는 빠르고 무료지만 문맥 이해도가 낮습니다. 정확도를 높이려면 `ANTHROPIC_API_KEY`를 추가해 AI 분석으로 전환하는 것을 추천합니다 (API 사용량만큼 비용 발생).
- 폴더 구조:
  - `app/page.tsx` — 화면(입력창 + 결과)
  - `app/api/analyze/route.ts` — 링크를 받아 댓글 수집+분석 후 결과 반환
  - `lib/youtube.ts` — 유튜브 링크 파싱, 댓글/영상 정보 조회
  - `lib/lexicon.ts` — 키워드 사전 (신뢰/불신 신호 단어 목록)
  - `lib/scorer.ts` — 점수 계산 로직 (기본 키워드 분석 + 선택적 AI 분석)
