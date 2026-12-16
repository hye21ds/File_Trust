# 참고 자료

기술 자료 확인일은 2026-12-17이다. 인계 자료의 개인 식별 정보와 원문은 공개 저장소에 넣지 않았다.

- 제공된 FileTrust_FINAL.zip의 브라우저 분석기, Streamlit 코드, 별도 오프라인 실행본과 기존 검증 자료. [기준 기록](../evidence/development/baseline.md)
- [Exiv2 태그 표](https://exiv2.org/tags.html)와 [Pillow ExifTags](https://pillow.readthedocs.io/en/stable/reference/ExifTags.html)에서 EXIF 필드와 디렉터리 구분을 참고했다.
- [pdf-lib PDFDocument](https://pdf-lib.js.org/docs/api/classes/pdfdocument)에서 문서 읽기와 저장 인터페이스를 확인했다. [pypdf 메타데이터](https://pypdf.readthedocs.io/en/stable/user/metadata.html)는 별도 파서 검증에 사용했다.
- MDN의 [File API](https://developer.mozilla.org/en-US/docs/Web/API/File_API), [Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers), [sessionStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/sessionStorage)를 파일 선택, 작업 분리와 탭 기록의 근거로 사용했다.
- [Vite 환경 변수](https://vite.dev/guide/env-and-mode)와 [Playwright 다운로드](https://playwright.dev/docs/downloads)를 설문 링크 빌드 설정과 저장 검증에 참고했다.
- 사용한 패키지 버전은 package-lock.json 및 tools/requirements.txt, 실행본에 포함된 라이선스는 [고지 파일](../../THIRD_PARTY_NOTICES.md)에 정리했다.

- [W3C PNG 3판](https://www.w3.org/TR/png-3/)에서 정지 PNG의 텍스트, EXIF, 시간 블록과 CRC 구조를 참고했다.
