# 운영자용 정답표

두 파일은 tools/fixtures.py에서 빈 캔버스와 가상 값으로 생성했다. 사람의 사진이나 실제 개인정보를 쓰지 않았다. 좌표 (0, 0)는 테스트 기준값이고 2000년 날짜 역시 합성 데이터다. 프로젝트 내 초기 규칙에 따라 아래처럼 표시한다.

|파일|예상 위험|삽입 항목과 값|
|---|---|---|
|field.jpg|높음|GPS 0° N, 0° E|
|field.jpg|중간|기기 제조사 Demo Camera, 모델 Sample One, 작성자 test.user@example.com, 프로그램 Mock Editor, 촬영 날짜 2000:01:01 00:00:00|
|field.jpg|낮음|ISO 100|
|notes.pdf|중간|작성자 김테스트, 문서 제목 가상 관찰 기록, 주제 파일 공유 연습, 키워드 test.user@example.com|
|notes.pdf|중간|생성 프로그램 Demo Writer, PDF 변환 도구 Sample Press, 생성 D:20000101000000Z, 수정 D:20000102000000Z, 문서 XMP 묶음(DemoXmpOnly)|
|notes.pdf|낮음|인쇄 설정 False|

사진은 7개 중 GPS만 지우면 6개, PDF는 10개 중 작성자만 지우면 9개가 남는다. 모두 선택하면 지원 항목이 0개여야 한다. 사진은 960×600, 표시 방향 1, 그림과 문구가 유지되어야 한다. PDF는 520×680 pt 1쪽이며 ‘Fictional field notes. Keep this sentence after removal.’ 문장이 남아야 한다. 실제 파일 전체의 개인정보 유무를 판정하는 기준은 아니다.

## 미리보기 추가 예제

badge.png는 tools/png_fixture.py로 만든 640×400 RGBA 이미지다. GPS(0, 0) 1개와 작성자 test.user@example.com, 설명 가상 투명 이미지, 압축 메모 Sample only, 편집 프로그램 Demo Editor 등 총 5개다. 메모는 압축 묶음으로 표시된다. GPS만 지우면 4개, 전부 선택하면 0개가 남는다. 원래 픽셀과 투명도를 유지해야 한다.
