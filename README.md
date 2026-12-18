# 우리 가게, AI는 몇 등으로 말하나 (`myshop-ai`)

손님이 AI에게 가게를 물어보는 시대, 사장은 6개 AI 중 어디서 자기가 빠지는지 모른다.

기존에는 사장이 직접 ChatGPT에 물어보고 캡처해 확인해야 했으며, 6개 AI를 일일이 비교하거나 지난주 대비 순위 변화를 파악하기 어려웠다. 이 서비스는 가게 이름 검색 한 번으로 30분 걸리던 확인을 1분 만에 A4 1장 리포트로 정리해 준다.

- **데이터 출처**: 출처: GenRank.com ([GenRank.com](https://www.genrank.com) API v2, `language=ko`)
- **트랙**: GenRank.com 개발·영상 공모전 2027 — 개발 트랙 (개인)

## 왜 이 리포트인가

AI 노출을 추적하는 도구는 이미 여럿 있습니다. 대부분 마케터용 대시보드이고 월 구독 방식입니다. 이 서비스는 다릅니다 — GenRank 주간 인덱스를 동네 사장님의 언어로 번역해, 로그인이나 구독 없이 가게 이름 하나로 A4 한 장에 다음 두 가지를 정리해 줍니다.

1. **경쟁사 인용 출처 차집합 & 질문별 승패**: 경쟁사만 인용되는 출처 도메인을 교차 계산해 뚫어야 할 출처를 바로 제시합니다.
2. **매장 부착용 AI 추천 인증서**: 상위 언급 가게는 GenRank 검증 링크·QR이 담긴 A4 인증서로 바로 홍보에 활용할 수 있습니다.

## 로컬 실행 방법

```bash
npm install
cp .env.example .env.local
npm run dev
```

프로덕션 빌드 확인:

```bash
npm run lint
npm run build
npm run start
```

> `GENRANK_API_KEY`가 설정되지 않은 환경에서는 GenRank API v2 스키마와 동일한 한국어 목업 데이터(`isMock: true`)로 전체 기능이 동작합니다. 키가 설정되면 서버 사이드에서 자동으로 라이브 API로 전환됩니다.

## 아키텍처 요약

- **서버 API 라우트 (`/api/search`, `/api/report`, `/api/share`)**: 브라우저로 API 키를 노출하지 않고 서버에서만 `https://www.genrank.com/api/v2` 엔드포인트(`/entities/search`, `/entities/{id}`, `/entities/{id}/graph`, `/entities/{id}/history`, `/categories/{key}/matrix`, `/categories/{key}/rankings`, `/runs`)를 호출합니다.
- **주간 인메모리 캐시**: GenRank 집계 주(일요일 00:00 KST 시작) 및 `/runs` 완료 상태(`status === 'completed'`)를 기준으로 응답을 캐시하고, `429` 및 부분 응답 실패를 안전하게 처리합니다.
- **결정론적 리포트 빌더 & 공유 스토어**: LLM 호출 없이 고정 규칙으로 5개 블록(언급 현황·AI별 카드 6개·함께 불린 가게 TOP 3·최근 4주 추세 SVG 차트·다음 주 할 일 3가지)을 생성하며, `/r/[id]` 공유 URL 및 A4 1장 인쇄 레이아웃(`@media print`)을 제공합니다.
- **Stage 2 공유 저장소 (Neon Postgres 우선 / Supabase 폴백)**: `DATABASE_URL`이 설정되면 Neon Postgres(`@neondatabase/serverless`)로 `public.shared_reports` 테이블(`supabase/schema.sql`)에 영속 저장하고, 미설정 시 `SUPABASE_URL`·`SUPABASE_SERVICE_ROLE_KEY` 기반 Supabase PostgREST, 둘 다 없으면 인메모리 스토어로 자동 폴백합니다.
