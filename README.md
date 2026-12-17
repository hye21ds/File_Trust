# FileTrust

공유하기 전 사진과 PDF에 들어 있는 위치, 작성자, 프로그램 등의 메타데이터를 보고 선택한 항목을 지운 복사본을 만드는 한국어 도구입니다. 이 페이지의 실행 방법은 기본 버전 v0.1.0에 해당합니다.

**최신 기능은 [v0.3 미리보기](https://github.com/hye21ds/File_Trust/tree/preview/v0.3)에서 확인하세요.** 예제 사진의 작성자만 지우고 GPS가 남은 경우를 [세 버전의 비교 화면과 실행 기록](https://github.com/hye21ds/File_Trust/tree/e5eea60/docs/evidence/tests/three-versions)으로 확인할 수 있습니다.

|버전|확인할 기능|개발 시험|
|---|---|---|
|[v0.1.0](https://github.com/hye21ds/File_Trust/tree/v0.1.0)|JPG와 PDF에서 선택한 정보 제거, 재검사|[결과](docs/evidence/tests/README.md)|
|[v0.2 미리보기](https://github.com/hye21ds/File_Trust/tree/preview/v0.2)|원본과 복사본 비교, 정지 PNG, 예제 복원|[결과](https://github.com/hye21ds/File_Trust/tree/9297b64/docs/evidence/tests/v0.2)|
|[v0.3 미리보기](https://github.com/hye21ds/File_Trust/tree/preview/v0.3)|GPS 추가 선택, 작은 화면 비교, 저장 파일 대조|[결과](https://github.com/hye21ds/File_Trust/tree/e5eea60/docs/evidence/tests/v0.3)|

### 개발 기록과 평가 범위

기존 브라우저 분석기를 인계받아 2026년 12월 17일에 이 저장소에서 기능을 구현하고 검증했습니다. [1차](https://github.com/hye21ds/File_Trust/blob/9297b64/docs/evidence/improvements/preview-plan.md)와 [2차](https://github.com/hye21ds/File_Trust/blob/71f4d95/docs/evidence/improvements/round2.md)의 설계 검토에는 같은 테스트 코드 50개로 만든 모의 자료를 사용했습니다. 설문 파일의 날짜와 시각은 가상 값입니다. 실제 개발 순서는 Git 이력과 빌드별 검증 기록을 기준으로 확인할 수 있습니다. 실제 참여자 평가와 그에 따른 사용성 변화는 아직 확인하지 않았습니다.

![초기 화면](docs/evidence/screenshots/v0.1/01-home.png)

## 바로 사용하기

전달받은 FileTrust-v0.1.0.html 또는 직접 빌드한 dist/index.html을 Chrome에서 엽니다. 서버 설치 없이 실행됩니다. **사용자 평가에는 개인 파일을 쓰지 마세요.** 화면의 예제 사진과 예제 문서를 이용하세요.

- 일반 검사에서는 파일 선택 또는 끌어다 놓기 → 위험도와 근거 확인 → 항목 선택 → 복사본 만들기 → 비교 → 재검사 → 다운로드 순으로 진행합니다. 원본에 쓰지 않습니다.
- JPG/JPEG, PDF 중 한 개씩 최대 25 MiB까지 처리합니다. 사진 4천만 화소, 문서 1,000쪽 이내입니다. 정밀 위치는 높음, 작성자·기기 등은 중간, 기술 정보는 낮음으로 표시하는 프로젝트 기준입니다.
- 선택한 파일은 브라우저 안에서 처리합니다. 일반 이력은 이름이나 값 없이 최근 20건만 현재 탭에 둡니다. 다운로드한 결과는 사용자가 직접 관리합니다.
- 사진 속 글자와 얼굴, PDF 본문과 첨부물, 일부 비표준 속성은 지우지 않습니다. 암호 또는 서명 정보가 있는 PDF 등은 처리할 수 없습니다. [검사 범위와 한계](docs/report/limitations.md)를 확인하세요.

## Windows 개발 환경

Node.js 24와 npm, Git, 브라우저 시험용 Chrome을 권장합니다. GitHub 소스에는 빌드 결과가 포함되지 않습니다. PowerShell에서 아래 명령을 사용합니다.

~~~powershell
git clone https://github.com/hye21ds/File_Trust.git
Set-Location File_Trust
.\run.ps1 install
.\run.ps1 dev
~~~

터미널에 표시되는 로컬 주소를 엽니다. 기본 주소는 http://127.0.0.1:5173 입니다. Ctrl+C로 종료합니다. 스크립트 실행이 제한된 환경에서는 npm.cmd ci, npm.cmd run dev 등 같은 작업의 npm 명령을 사용합니다. Node만 있고 npm.cmd가 없다면 run.ps1은 프로젝트 안에 npm 11.6.2를 내려받아 해시를 확인한 후 사용합니다.

|작업|PowerShell|npm|
|---|---|---|
|잠금 파일 기준 설치|.\run.ps1 install|npm.cmd ci|
|개발 서버|.\run.ps1 dev|npm.cmd run dev|
|단위 및 통합 테스트|.\run.ps1 test|npm.cmd test|
|타입 검사와 단일 HTML 빌드|.\run.ps1 build|npm.cmd run build|
|Chrome 자동 검사|.\run.ps1 e2e|빌드 후 npm.cmd run e2e|
|로컬 미리보기|.\run.ps1 preview|빌드 후 npm.cmd run preview|

### 별도 파서 검증과 증빙 갱신

Python 3.13은 운영자용 도구에만 필요합니다. Chrome 대신 Edge를 시험할 때는 BROWSER_CHANNEL 환경 변수에 msedge를 지정합니다. 아래 명령은 테스트용 링크를 로컬에서 가로채는 빌드와 링크 없는 빌드를 차례로 시험합니다. **기존 화면 증빙과 dist를 다시 생성하므로 설문 배포용 빌드는 이 작업 다음에 실행하세요.**

~~~powershell
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r tools/requirements.txt
$env:FT_PYTHON = (Resolve-Path .\.venv\Scripts\python.exe).Path
.\run.ps1 evidence
~~~

증빙 명령은 독립 파서로 실제 다운로드까지 검사합니다. 수동으로는 e2e 직후 .\.venv\Scripts\python.exe -m pytest -q tests/verify_downloads.py 를 실행합니다. 가상 파일 재생성은 같은 Python으로 tools/fixtures.py를 실행합니다. [검증 기록](docs/evidence/tests/README.md)과 [정답표](samples/answer_key.md)를 참고하세요.

## 학생 평가와 설문 연결

1. [운영 안내](docs/templates/operator_guide.md)와 [네이버폼 문항안](docs/templates/naver_form.md)에 따라 준비합니다. 현재 설문 링크는 비어 있어 관리자 문의 안내가 표시됩니다.
2. .env.example을 .env.local로 복사하고 VITE_NAVER_FORM_URL= 뒤에 실제 공개 응답 URL을 적습니다. HTTPS의 form.naver.com, naver.me, form.office.naver.com 경로만 받습니다. 관리자 주소나 비밀값을 넣지 마세요. URL은 빌드 안에 공개됩니다.
3. .\run.ps1 build 로 다시 만들어 dist/index.html을 전달합니다. 평가 시작 → 동의 → 예제 선택 → 미션 진행 → 재검사 후 설문 링크를 확인합니다. 외부 네이버폼 이용에는 인터넷이 필요합니다.
4. [참여 안내](docs/templates/participant_guide.md)와 [미션](docs/templates/task_sheet.md)을 전달합니다. 익명 JSON은 참여자가 선택할 때만 저장합니다. 설문 제출 체크는 자기 보고입니다.
5. 응답을 비식별 검토 후 [CSV 양식](docs/templates/feedback_import_template.csv)에 맞춰 private/feedback.csv에 넣고 python tools/feedback.py 를 실행합니다. 원본 응답, 참여자 JSON, 관찰표 및 결정표는 공개하지 않습니다.

## 구조와 버전

- src/는 React 화면, Worker, 형식 검사와 JPEG·PDF 제거 로직입니다. [구조](docs/architecture/architecture.md)와 [개인정보 설계](docs/architecture/privacy_design.md)를 참조하세요.
- samples/는 가상 예제, tests/는 Vitest·Playwright·pytest 검사, tools/는 운영과 빌드 보조 도구입니다.
- docs/templates/는 운영 양식, docs/evidence/는 실행 증빙, docs/report/는 [보고서 초안](docs/report/report_draft.md)과 [증빙 연결표](docs/report/report_evidence_map.md)입니다.
- v0.1.0은 기존 FileTrust의 브라우저 검사 기능을 재사용하고 선택 제거와 평가 모드를 추가했습니다. v0.2와 v0.3은 별도 브랜치의 미리보기입니다. [미리보기 변경 이력](https://github.com/hye21ds/File_Trust/blob/preview/v0.3/CHANGELOG.md)

## 문제 해결

- 실행본이 열리지 않으면 메신저 내 미리보기 대신 HTML을 저장한 후 데스크톱 Chrome으로 엽니다. 로컬 저장이 제한되면 새로고침 전 JSON을 내보냅니다.
- 검사 오류가 나면 확장자와 실제 형식, 크기, 암호화 여부를 확인하고 예제로 다시 시도합니다. 30초가 넘는 파일은 중단합니다.
- 설문 버튼이 없으면 재검사 완료 여부와 .env.local 주소를 확인하고 개발 서버를 재시작하거나 다시 빌드합니다.
- npm ci가 잠긴 파일로 실패하면 먼저 이 프로젝트의 개발 서버를 종료합니다. 설치 시에는 패키지 저장소 연결이 필요합니다.

## GitHub 관리 및 라이선스

기능별 브랜치에서 수정하고 테스트 후 git status --short, git diff --cached 로 원자료와 민감정보가 없는지 확인합니다. 피드백은 식별 단서를 지운 요약만 [이슈](https://github.com/hye21ds/File_Trust/issues)에 적고 ID를 커밋과 연결합니다. git push -u origin 브랜치명으로 올립니다. 반영 및 검증을 마친 버전만 태그하고 해당 태그를 푸시합니다. 커밋 시각은 조작하지 않습니다.

프로젝트 자체 코드는 별도 공개 라이선스를 지정하지 않았습니다. 인계 자산과 외부 패키지의 권리를 구분합니다. React, pdf-lib, Lucide 등 배포 의존성의 [라이선스 원문](THIRD_PARTY_NOTICES.md)과 [출처](docs/report/references.md)를 참조하세요.
