# T05 AI A → AI B 인수인계

## 1. 목표
Signal Watch에 시간 기반 Data Freshness Monitor를 추가한다.
기존 수집 상태와 데이터 신뢰 상태를 분리한다.
최신성 기준은 24시간이며 정확히 24시간까지 FRESH다.

## 2. 현재 상태
- 최초 commit: a8a9cdad1a1f7c3af1163df77b1da42254fc9ae4
- 구현 기준 commit: 2eb1244edf793676bdfb3243cfc82c92e6820ce1
- 구현 파일: src/core/freshness.js
- 함수: evaluateFreshness({status, reading, now})
- 반환값: state, value, ageSeconds
- FRESH, STALE, ERROR, NO_DATA 판정 로직 구현 완료
- 기존 서버, DB 스키마, 공식 Fixture 변경 없음
- .gitattributes에 LF 줄바꿈 정책 추가
- 대시보드 연동은 아직 미완료

## 3. 실행 명령
런타임 버전: evidence/t05/runtime.txt 참고

    npm ci
    sha256sum -c docs/t05/FIXED_TESTS.sha256
    node --test --test-reporter=tap tests/t05/freshness.test.mjs
    node --test tests/*.test.js
    npm run verify:assets
    npm run build
    npm run dev

고정 검사에는 실제 DB 및 외부 API 접근이 필요하지 않다.
실서비스 인증 토큰이나 비밀값을 복사하지 않는다.

Windows에서 Fixture 무결성 검사에 실패하면
줄바꿈 상태를 먼저 확인한다.

    git ls-files --eol fixtures/aleph-t04/

환경 문제 및 복구 기록:
evidence/t05/ai-a/environment-issue.md

## 4. 통과 검사
- T05 고정 검사: 10/10 PASS
- T04 회귀 검사: 26/26 PASS
- 공식 Fixture 무결성: 17/17 PASS
- 고정 검사 SHA-256: OK
- 빌드: PASS

검사 증적:
- evidence/t05/ai-a/run-20261216-164520.txt
- evidence/t05/ai-a/regression.txt
- evidence/t05/ai-a/assets.txt
- evidence/t05/ai-a/build.txt

## 5. 남은 문제
- 대시보드에 신규 상태 판정 결과가 표시되지 않는다.
- 시간 경과에 따른 화면 상태 자동 갱신이 필요하다.
- API 요청 실패 시 마지막 정상값 유지 동작을 확인해야 한다.
- 미래 시각 및 비정상 날짜 처리의 추가 검증이 필요하다.
- 실제 화면에서 네 가지 상태의 표시를 확인해야 한다.

## 6. 다음 작업
1. 이 문서와 저장소만으로 신규 환경을 구성한다.
2. 구현 기준 commit과 현재 소스 상태를 확인한다.
3. 고정 검사 10개 및 기존 검사 26개를 재현한다.
4. src/main.jsx의 데이터 흐름을 분석한다.
5. evaluateFreshness를 대시보드에 연동한다.
6. 데이터 신뢰 상태와 경과 시간을 표시한다.
7. 시간 경과에 따른 상태 갱신을 구현한다.
8. 합성 데이터로 네 가지 상태의 화면 표시를 확인한다.
9. 동일 검사와 빌드 및 보안 검사를 수행한다.
10. 실제 실행 결과와 작업 사용량을 기록한다.

## 7. 변경 금지 범위
- T05 고정 검사 10개 삭제 금지
- 검사 입력값, 조건, 기대값 변경 금지
- 기존 T04 공식 Fixture 및 검사 변경 금지
- 기존 DB 스키마 및 보안 정책 변경 금지
- 공통 시간 상한 60분 유지
- 공통 요청 상한 12회 유지
- 이전 AI 대화 전문 제공 및 사용 금지
- 실제 개인정보 및 비밀값 공개 금지
- 검사 결과 및 사용량 임의 생성 금지
