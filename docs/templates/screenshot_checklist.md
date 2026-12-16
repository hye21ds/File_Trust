# 화면 증빙 체크리스트

v0.1 기준 경로는 docs/evidence/screenshots/v0.1/ 이다. 파일별 SHA-256과 실행 구간은 docs/evidence/tests/verification.json에 있다.

- [x] 01-home.png 초기 안내와 용량
- [x] 02-file-focus.png 키보드로 파일 선택 버튼에 접근한 화면
- [x] 03-progress.png 가상 PDF 분석 진행
- [x] 04-result.png 사진 분석, 위험도와 근거
- [x] 05-select.png GPS만 선택
- [x] 06-compare.png 원본 7개, 복사본 6개
- [x] 07-recheck.png 재검사 결과
- [x] 08-download.png 다운로드 요청 후 화면. 저장 완료 근거는 테스트 로그 참조
- [x] 09-error.png 손상 파일
- [x] 10-mobile.png 모바일 초기 화면
- [x] 11-pdf-mobile.png 모바일 문서 속성
- [ ] v0.2와 v0.3은 실제 개선 후 동일 예제, 같은 화면 폭과 선택 조건으로 전후 캡처

화면마다 증빙 ID, 시각·시간대, 버전, 환경, 작업, 기대와 실제 결과, 성공 여부, 피드백 ID, 이슈, 화면 파일명을 evidence_index.csv에 기록한다. 개인 파일, 참가 코드, 계정 사진, 주소 표시줄, 바탕화면을 제외한다.
