# SignalWatch

대구 기온을 대상으로 한 공개 외부 데이터 신뢰성 모니터링 대시보드 (ALEPH T04).

## 주요 기능
- Open-Meteo 공개 API의 대구 고정 좌표(35.8714, 128.6014) 기상 모델 기반 기온 수집.
- Asia/Seoul 날짜별 Supabase 저장, 동일 날짜 upsert, 원본 응답 및 출처/조회 시각 보존.
- 마지막 정상값, freshness와 error_code, 일별 추이 및 변화량 표시.
- 공식 합성 fixture 9종으로 정상 저장, 5종 장애, 복구 검증. 실제 DB와 완전히 분리된 브라우저 메모리에서 실행.

## 구조
```text
Open-Meteo → server/liveAdapter → normalize → Supabase RPC
                                               ↓
Public browser ← GET /api/readings ← stored snapshot
Fixture JSON → replay engine → isolated browser state
```

## 로컬 실행
Node.js 22.12 이상 권장. 기존 프로젝트 DB에는 마이그레이션을 반복 적용하지 않는다.
```bash
npm ci
cp .env.example .env.local
npm run dev
```
새 Supabase 프로젝트만 `supabase/migrations/001_live_readings.sql` 적용. .env.local에 SUPABASE_URL, SUPABASE_SECRET_KEY(또는 SUPABASE_SERVICE_ROLE_KEY), CAPTURE_TOKEN 설정. 관리자 토큰은 최소 32자이며 서버에만 저장한다. VITE_ 접두사를 사용하지 않는다.

## 검증
```bash
node --test tests/*.test.js
npm run verify:assets
npm run build
npm audit
gitleaks git . --log-opts="--all" --redact
gitleaks dir dist --redact
```

## 공개 화면 확인 방법
1. 어디로 가나요: 공개 배포 URL 또는 로컬 http://localhost:5173.
2. 무엇을 하나요: 실제 모니터링에서 저장값/출처/시각 확인 → 장애 재현 테스트에서 전체 장애 검증 → 응답 지연 및 다시 시도 실행.
3. 무엇이 보이면 통과인가요: 실제 일별 기록과 변화량 일치, 합성 장애 5종 PASS, stale/timeout에서 105 pt 유지 및 fresh/none으로 120 pt, 2건, +15 pt 복구.
4. 안 될 때: 서버 연결 실패, 미조회 또는 FAIL 표시를 확인하고 API 응답 및 배포 설정을 점검한다.

## 데이터와 접근 통제
GET /api/readings는 인증 없는 읽기 전용 공개 경로. POST는 X-Capture-Token을 요구하는 관리자 수집 경로. 실제 수집은 저장값 새로고침과 다르다. RLS 활성화 및 anon/authenticated 직접 접근 차단, 서버 전용 키 사용. 합성 초기화는 실제 DB를 변경하지 않는다.

## 배포
Vercel Vite 프리셋, npm ci, npm run build, dist. Production 환경에 서버 환경변수를 별도 설정한다. main 브랜치를 배포하고 공개 접근 및 보안 헤더를 확인한다. 실제 기록 두 건과 플랫폼 t04_day 영수증은 별도로 대조해야 하며 합성 날짜는 실제 기록의 증거가 아니다.

## 원본 자산
`fixtures/aleph-t04/`의 공식 파일은 변경하지 않는다. 출처: [Open-Meteo](https://open-meteo.com/).

## T05 공개 블라인드 비교 보고서
- 배포 후 `/report.html`에서 AI A/B 고정 검사 10개, 인수인계 버전, 실제 검사 증적, 작업 사용량 및 측정 한계를 확인한다.
- 기존 대시보드 화면 하단의 `T05 공개 비교 보고서` 링크로 이동할 수 있다.
- Vite 멀티페이지 빌드에 `index.html`과 `report.html`을 모두 등록한다.
- 보고서 스타일은 `report.css`로 분리해 기존 Vercel CSP의 `style-src 'self'`를 준수한다.
- 본문 링크는 AI A/B의 고정 커밋을 참조하며, 공개 보고서에서 실제 모델·서비스 이름을 노출하지 않는다.
- 실행 결과·개인정보·비밀값은 커밋 증적과 배포 전 검증 결과를 기준으로 확인한다.
