# 보고서 증빙 연결표

아래 경로는 저장소 루트 기준이다. 버전은 별도 표시가 없으면 v0.1.0이다.

|ID|주장|근거 파일|원자료|상태|
|---|---|---|---|---|
|D1|기존 자산과 원본 보존|docs/evidence/development/baseline.md, src/legacy.js|비공개 인계 ZIP, 기존 analyzer.js|조사 완료|
|D2|선택 제거와 설계|docs/architecture/architecture.md, src/model.ts, src/jpeg.ts, src/pdf.ts|구현 코드|구현 및 예제 검증|
|D3|파일 처리와 보관 범위|docs/architecture/privacy_design.md, docs/architecture/data_flow.md|src/client.ts, src/session.ts, tests/browser.spec.ts|설계 및 일부 흐름 검증|
|T1|예제별 기대값|samples/answer_key.md|tools/fixtures.py, samples/field.jpg, samples/notes.pdf|생성 및 대조|
|T2|단위·브라우저·교차 검사|docs/evidence/tests/verification.json, docs/evidence/tests/README.md|tests/ 아래 코드와 실행 출력|통과|
|T3|변경 전후와 재검사|docs/evidence/screenshots/v0.1/04-result.png, 06-compare.png, 07-recheck.png|Chrome 자동화|캡처 완료|
|O1|평가 준비|docs/templates/participant_guide.md, task_sheet.md, naver_form.md|평가 계획|실제 운영 전|
|O2|피드백 판단 절차|docs/templates/operator_guide.md, improvement_decision_table.csv, tools/feedback.py|빈 양식|실제 응답 미제공|
|R1|실행본 해시|docs/evidence/releases/v0.1.0.md|빌드 파일과 테스트 기록|빌드 확인|
|P1|모의 자료 50건 설계 판단|docs/evidence/improvements/preview-plan.md|비공개 모의 엑셀|실제 설문과 분리|
|P2|미리보기 기능·기술 검증|docs/evidence/tests/v0.2/README.md, docs/evidence/releases/v0.2.0-preview.1.md|verification.json, screenshots/v0.2|개발 검증 완료|
|후속|정식 v0.2, v0.3 개선 및 효과|근거 미생성|응답, 이슈, 재평가 필요|미실행|
