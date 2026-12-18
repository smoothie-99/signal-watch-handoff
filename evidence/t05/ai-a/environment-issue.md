# 신규 환경 재현 문제 및 해결 기록

## 발생 문제
공식 T04 Fixture 무결성 검사에서 0/17 verified 발생.

## 원인
Windows Git 작업 디렉터리의 CRLF 줄바꿈 변환으로
원본 파일의 바이트 크기 및 SHA-256 해시가 불일치했다.

## 분석 근거
- 원본 바이트 해시 비교: 17개 불일치
- LF 변환 후 해시 비교: 17개 일치
- Git 인덱스: LF
- 작업 디렉터리: CRLF

## 해결 과정
1. 저장소의 core.autocrlf 비활성화
2. checkout-index를 통한 복원 시도: 실패
3. git cat-file을 이용한 원본 바이트 복원: 성공
4. .gitattributes에 LF 정책 추가

## 해결 결과
- 공식 Fixture 무결성: 17/17 PASS
- 고정 검사 SHA-256: OK
- 보호 파일 변경 비교: Exit code 0

## 재발 방지
신규 작업 환경에서도 공식 Fixture 및 고정 검사
파일의 줄바꿈과 SHA-256 무결성을 확인한다.

## 오류 회차 집계
이번 문제는 공식 Fixture 검증 실패이며
T05 고정 검사 10개의 실패 회차에는 포함하지 않는다.
