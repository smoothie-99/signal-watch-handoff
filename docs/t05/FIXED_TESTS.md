# T05 고정 검사 명세

## 공통 조건
- 기준 시각: 2026-12-15T03:00:00Z
- 기준 시간대: UTC
- 최신성 기준: 86400초
- 정확히 86400초까지 FRESH
- 외부 API 및 실제 DB 접근 없음
- 반환 필드: state, value, ageSeconds
- 모든 정상 기온 데이터의 단위: °C

## 검사 목록

| ID | 입력 상태 | fetched_at (UTC) | 기온 | 기대 state | 기대 value | 기대 ageSeconds |
|---|---|---|---|---|---|---|
| T05-T01 | fresh/none | 2026-12-15T02:57:00Z | 6.8 | FRESH | 6.8 | 180 |
| T05-T02 | fresh/none | 2026-12-15T03:00:00Z | 6.8 | FRESH | 6.8 | 0 |
| T05-T03 | fresh/none | 2026-12-14T03:00:00Z | 6.8 | FRESH | 6.8 | 86400 |
| T05-T04 | fresh/none | 2026-12-14T02:59:59Z | 6.8 | STALE | 6.8 | 86401 |
| T05-T05 | fresh/none | 2026-12-13T03:00:00Z | 6.8 | STALE | 6.8 | 172800 |
| T05-T06 | stale/timeout | 2026-12-15T02:57:00Z | 6.8 | ERROR | 6.8 | 180 |
| T05-T07 | stale/offline | null | null | ERROR | null | null |
| T05-T08 | null | null | null | NO_DATA | null | null |
| T05-T09 | fresh/none | 2026-12-15T02:57:00Z | 0 | FRESH | 0 | 180 |
| T05-T10 | fresh/none | 2026-12-15T02:57:00Z | null | ERROR | null | null |

T05-T07과 T05-T08의 reading 입력은 null이다.

## 실행 명령
node --test --test-reporter=tap tests/t05/freshness.test.mjs

## 무결성 확인
sha256sum -c docs/t05/FIXED_TESTS.sha256

## 변경 금지
AI A 시작 이후 검사 삭제, 조건 완화,
입력값 변경 및 기대값 변경을 허용하지 않는다.

검사 실패 시 기능 코드를 수정한다.
