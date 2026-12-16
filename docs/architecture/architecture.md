# 실행 구조

|구성|역할|
|---|---|
|src/main.tsx, style.css, Art.tsx|파일 입력, 결과 표, 선택 상태, 비교, 접근 가능한 대화상자와 반응형 화면|
|src/client.ts, worker.ts|작업마다 Worker 생성. 완료·오류·30초 제한에서 종료. 문서 파서 경고를 화면이나 로그로 전달하지 않음|
|src/legacy.js, engine.ts|기존 형식 분석, 입력 정책, 분석기 선택, 제거 후 동일 엔진으로 재확인|
|src/jpeg.ts|JPEG 표식과 TIFF 디렉터리를 읽고 선택하지 않은 값과 방향을 원래 위치에 복원. 압축 영상은 복사|
|src/png.ts|정지 PNG 문구와 시간 블록을 선택 제거하고 EXIF는 TIFF 처리기를 재사용한다. 변경한 eXIf의 CRC를 다시 계산한다.|
|src/Results.tsx, Progress.tsx, preview.css, download.ts|위험도별 선택, 실제 재분석 결과 비교, 대기 시간, 좁은 화면, 저장 이름 검증|
|src/pdf.ts|pdf-lib의 문서 정보 사전과 카탈로그 XMP를 읽음. 선택한 키와 연결이 끊긴 간접 객체를 제외하고 다시 저장|
|src/model.ts|한국어 명칭과 위험도 근거, 공통 자료형과 오류|
|src/Evaluation.tsx, session.ts|동의 후 미션 완료 표시, 익명 코드, JSON 내보내기와 설문 링크|
|tools/notices.mjs|단일 실행본에 의존성 고지와 외부 연결 제한 추가|

Vite는 개발 서버와 빌드에 사용한다. 배포 파일은 API나 데이터베이스 없이 실행된다. Python은 가상 파일 생성, 저장본 교차 검사, 운영자 CSV 정리에만 사용한다.
