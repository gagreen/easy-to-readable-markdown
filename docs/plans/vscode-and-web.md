# 웹과 VS Code 지원 계획

상태: 순서의 1~4번(테마 저장값, 웹, 웹 확인, 웹 공개) 완료. 공개 주소는 <https://gagreen.github.io/easy-to-readable-markdown/>이고, Chrome에서 새 문서의 편집, 표, 다이어그램, 글꼴을 확인함. 실제 파일 선택 창으로 열고 저장하기, Safari의 실제 내려받기, Orca 앱 화면에서는 확인하지 못함. VS Code는 `vscode/`에 구현했고, 개발 모드에서 표·다이어그램 표시, 입력 직후 저장, CRLF 유지, 실행 취소·다시 실행, 외부 변경 반영, 테마 변경을 확인함. 한글 조합 입력, 파일 위치 열기 실행, 일반 편집기와 나란히 열기, 패키징은 확인하지 못함. 마켓플레이스에는 올리지 않음.

## 목표

- 같은 편집기를 Orca, 웹 브라우저, VS Code에서 쓴다. **웹을 먼저 만들고**, VS Code는 웹이 끝난 뒤 시작한다.
- Orca는 지금과 똑같이 동작한다. 빌드 없이 `main.ts`를 불러오는 방식도 유지한다.
- `editor/`는 하나만 두고, 웹과 VS Code에는 연결 코드만 추가한다.

## 순서

1. **테마 저장값 변경**: `orca`를 `default`로 바꾼다.
2. **웹**: 열기, 편집, 저장, 충돌 처리, 설정.
3. **웹 확인**: 로컬에서 Chrome과 Safari로 확인하고 Orca 검사를 다시 실행한다.
4. **웹 공개**: GitHub Pages에 올리고 공개 주소에서 다시 확인한다.
5. **VS Code**: 시험판으로 모르는 점을 확인한 뒤 완성한다.

## 구조

편집기는 전역 `orca` 객체로만 바깥과 통신한다. 웹과 VS Code는 편집기가 쓰는 부분만 같은 모양으로 만들고, 그다음 `editor/main.ts`를 불러온다.

| 편집기가 쓰는 기능 | Orca | 웹 | VS Code |
|---|---|---|---|
| `document.session` | 그대로 | 파일을 연 뒤 시작 | `TextDocument`와 메시지로 동기화 |
| `settings` | 그대로 | `localStorage`, 다른 탭에는 `storage` 이벤트 | `globalState` |
| `shell.openExternal` | 그대로 | 새 탭 | `vscode.env.openExternal` |
| `on('theme')`과 처음의 `html.light` | 그대로 | 운영체제의 라이트·다크 | VS Code 테마 |

화면 모드의 "시스템"은 웹에서 운영체제, VS Code에서 VS Code 테마를 따른다. 모드 고정은 기존 `resolveTheme`이 처리하므로 새로 만들지 않는다.

## 테마 저장값

`lightTheme`, `darkTheme`의 `orca`를 `default`로 바꾼다. 뜻은 "실행 중인 앱의 색을 따른다"이다.

- Orca에서는 지금처럼 "Orca 따르기", VS Code에서는 "VS Code 따르기"로 표시한다.
- **웹에는 이 선택지를 두지 않는다.** 웹에는 따라갈 앱의 색이 없고, 지금의 기본색은 다크용이라 라이트 모드에서 배경이 어둡게 나온다. 웹의 기본 테마는 GitHub Light와 GitHub Dark로 한다.
- 이름난 테마를 고른 저장값은 바뀌지 않는다.
- Orca(1.4.321)는 예전에 저장한 `orca`를 선택지에 없어도 그대로 돌려준다. 그래서 읽을 때 `default`로 바꾼다. 바꾸지 않으면 선택 상자가 비고, 고정한 모드가 Orca와 다를 때 GitHub 테마로 대체되지 않는다.

고치는 파일:

- `orca-plugin.json`: 두 설정의 기본값과 선택지
- `editor/panel.ts`: 선택지 값
- `editor/settings.ts`, `editor/main.ts`: `resolveTheme`의 대체 조건, 저장된 `orca`를 `default`로 읽기
- `editor/settings.test.ts`, `editor/themes.test.ts`: `orca`를 쓰는 검사
- `docs/plans/reading-themes.md`, `docs/plans/color-mode.md`: 저장값 설명

## 웹

### 화면과 동작

- 시작 화면에서 파일을 열거나 새 문서를 만든다. 한 탭은 한 문서만 다루고, 다른 파일은 새 탭에서 연다.
- 편집 화면에 파일 이름, 저장 여부, 저장 버튼을 추가한다. `Cmd/Ctrl+S`로도 저장한다.
- 저장하지 않은 변경이 있으면 탭을 닫을 때 경고한다. 브라우저가 비정상 종료되면 저장하지 않은 내용은 사라진다.
- 읽기 설정 창과 확대·축소는 기존 것을 그대로 쓴다. 본문 폭은 설정 창에 항목이 없으므로 기본값 760px로 고정된다.

### 열기와 저장

- `showOpenFilePicker`를 지원하는 Chromium 계열에서는 원본에 바로 저장한다. 나머지는 파일 선택으로 열고 내려받기로 저장한다. 내려받기를 취소해도 페이지는 알 수 없으므로, 사용자가 "저장 확인"을 누르기 전에는 저장 안 됨으로 둔다.
- 저장 권한은 처음 저장할 때 요청한다. 거부하면 변경 내용을 그대로 두고 알린다.
- 저장 직전에 파일을 다시 읽는다. 밖에서 바뀌었고 겹치지 않으면 합쳐서 저장한다.
- 겹치면 저장을 멈추고 "다른 이름으로 저장", "덮어쓰기", "디스크 내용 불러오기" 중에서 고르게 한다. 지금의 `mergeText`는 겹칠 때 내 변경을 버리므로, 겹침을 알려 주는 함수를 `merge.ts`에서 나눠 쓴다. Orca에서 쓰는 `mergeText`의 결과는 바뀌지 않는다.
- 다시 읽은 뒤 저장을 마칠 때까지의 짧은 순간에 생긴 외부 변경은 막지 못한다.
- 원래 줄바꿈 형식과 BOM을 유지한다. 줄바꿈 형식이 섞인 파일은 많이 쓰인 쪽으로 통일되므로 열 때 알린다.
- UTF-8이 아닌 파일은 깨뜨리지 않도록 열지 않고 알린다.

### 보안

- 파일 내용은 브라우저 안에서만 처리하고 서버로 보내지 않는다.
- Orca에서는 편집기가 격리된 화면에서 돌지만 웹에는 그 보호가 없다. 문서 안의 HTML과 다이어그램이 스크립트를 실행하지 못하는지 악성 샘플로 확인하고, CSP로 외부 스크립트와 외부 연결을 막는다.
- 링크는 기존처럼 `http`, `https`, `mailto`만 연다.

### 빌드

- 브라우저는 TypeScript를 실행하지 못하므로 빌드가 필요하다. 기존 `scripts/build-codemirror.sh`처럼 `npx esbuild`를 쓰고, `package.json`은 만들지 않는다.
- 결과물은 `dist/web/`에 만들고 커밋하지 않는다. `lib/`, `fonts/`, `reader.css`, 라이선스 고지를 함께 넣는다.
- 하위 경로에 올려도 글꼴과 Mermaid를 찾을 수 있게 상대 경로를 유지한다. 편집기가 `../lib`를 찾으므로 화면은 `dist/web/editor/`에 두고, 첫 주소에서 그곳으로 넘긴다.

### GitHub Pages 공개

- GitHub Actions로 `scripts/build-web.sh`를 실행하고 `dist/web/`만 올린다. `main`에 push할 때 실행한다.
- Orca 검사와 테스트는 Orca CLI가 필요하므로 push하기 전에 로컬에서 실행한다.
- CSP는 HTTP 헤더 대신 `index.html`의 `<meta>`로 넣는다.
- 소스와 커밋 이력, 웹 페이지는 누구나 볼 수 있다. 사용자가 연 문서는 올라가지 않는다.
- 저장소는 공개이고 Pages의 배포 방식은 GitHub Actions다. `main`에 push하면 공개 페이지가 바로 바뀐다.

### 파일

새로 만드는 파일:

- `web/index.html`, `web/web.css`: 시작 화면, 저장 표시줄, 충돌 안내
- `web/main.ts`: 웹용 `orca` 객체를 만들고 편집기를 시작. 읽기 설정 창에서 `default` 선택지를 뺀다
- `web/file.ts`: 읽기, 줄바꿈·BOM 보존, 저장, 충돌 판단
- `web/settings.ts`: `localStorage` 설정과 웹 기본값, `default` 선택지 제외
- `web/file.test.ts`: 파일과 설정 로직의 테스트
- `scripts/build-web.sh`: 빌드
- `.github/workflows/pages.yml`: 빌드와 공개

고치는 파일:

- `editor/merge.ts`, `editor/merge.test.ts`: 겹침을 알려 주는 함수 분리
- `.gitignore`: `dist/` 추가
- `tsconfig.json`: `web` 추가

설정의 기본값과 허용 범위는 `orca-plugin.json`에서 읽는다. 두 테마의 기본값만 웹에서 따로 정한다.

## VS Code (웹 다음)

연결 코드와 확장 정보는 `vscode/`에 둔다. 웹에서 만든 코드 중 실제로 함께 쓰는 것만 그때 공용으로 뺀다.

- `CustomTextEditorProvider`를 쓴다. 저장과 비정상 종료 대비 백업은 VS Code가 맡는다.
- `.md`, `.markdown`에 `priority: "option"`으로 등록한다. 기본 편집기는 그대로 두고 "다음으로 다시 열기"에서 고른다.
- 편집은 바뀐 부분만 `WorkspaceEdit`로 적용한다. 기존 `changedRegion`을 사용한다.
- 편집마다 기준 문서 버전을 함께 보낸다. 버전이 다르면 적용하지 않고 최신 문서와 합친 뒤 다시 보낸다.
- 편집기가 보낸 변경은 되돌려 보내지 않아 갱신 순환을 막는다.
- 줄바꿈은 편집기에 `\n`으로 넘기고, 문서에는 원래 형식(CRLF 포함)을 유지한다.
- 웹뷰는 확장에 포함된 파일만 읽도록 CSP와 `localResourceRoots`를 제한한다. CodeMirror와 Mermaid가 스타일을 넣으므로 인라인 스타일은 허용해야 할 것으로 추정한다.
- 확장 쪽에서도 링크 주소를 다시 검사해 `http`, `https`, `mailto`만 연다.
- "파일 위치 열기" 명령을 편집기 제목 메뉴에 두고, 내장 명령 `revealFileInOS`에 문서 주소를 넘긴다. Orca 플러그인 API에서는 같은 기능을 찾지 못했고 웹은 파일 경로를 알 수 없으므로 VS Code에만 둔다.

### VS Code 실행 방법

`sh scripts/build-vscode.sh`로 빌드한 뒤 `code --extensionDevelopmentPath="$PWD/vscode"`로 연다. 실행 중인 창이 있는 상태에서 다시 빌드했으면 VS Code를 완전히 종료하고 다시 연다.

### VS Code에서 먼저 확인할 점

- `Cmd/Ctrl+Z`를 편집기와 VS Code가 둘 다 처리해 두 번 취소되는지.
- `Cmd/Ctrl+F`, `+`, `-`, `0`이 VS Code의 찾기·화면 배율과 겹치는지.
- 입력 직후 `Cmd/Ctrl+S`를 눌러도 마지막 글자까지 저장되는지.
- 한글 조합 입력 중 문서 갱신으로 글자가 깨지지 않는지.
- Mermaid와 글꼴이 웹뷰의 CSP 안에서 동작하는지.

## 만들지 않는 것

- Obsidian 플러그인과 독립 데스크톱 앱
- 웹의 로그인, 클라우드 저장, 공동 편집, 폴더 탐색, 최근 파일, 끌어다 놓기, 자동 저장, 오프라인 설치
- 세 곳 사이의 설정 동기화
- vscode.dev 지원

## 완료 기준

### Orca

- `orca plugin validate`, `check`, `test`를 통과한다. 이 계획을 고친 시점에는 모두 통과했고 테스트는 27개다.
- 편집, 저장, 화면 모드, 테마가 전과 같다. `web/`을 추가해도 플러그인이 정상으로 열린다.

### 웹

- 공개 주소에서 글꼴, Mermaid, 파일 열기와 저장이 로컬과 같게 동작한다.
- Chrome에서 원본에 저장되고, Safari에서 내려받기로 저장된다. Firefox는 이 Mac에서 찾지 못해 설치하지 않으면 확인하지 못한다.
- 라이트·다크·시스템 모드와 이름난 테마가 적용되고, 새로고침해도 유지된다.
- 겹치는 외부 변경이 있을 때 확인 없이 내용을 버리지 않는다.
- CRLF 파일을 한 글자 고쳐 저장했을 때 나머지 줄이 바뀌지 않는다.
- `samples/`의 문서가 Orca와 같은 구조로 보인다.
- 브라우저의 파일 선택 창은 자동으로 조작하기 어려우므로, 실제 파일을 고르고 저장하는 확인은 사용자의 도움이 필요할 수 있다.

### VS Code

- 편집, 저장, 실행 취소, 외부 변경 반영이 되고, 같은 문서를 일반 편집기와 나란히 열어도 내용이 같다.
- CRLF 파일의 줄바꿈이 유지된다.
- "파일 위치 열기"를 실행하면 운영체제의 파일 관리자에서 문서가 선택된다.

## 결정할 점

1. **GitHub Pages에 공개하는 방법**: 이 저장소를 공개로 전환하기로 정했고 적용했다.
2. **VS Code에서 여는 방식** (웹 작업을 막지 않으므로 나중에 정해도 된다)
   1. 필요할 때 골라서 열기 (추천)
   2. `.md`를 항상 이 편집기로 열기

## 참고 문서

- [GitHub Pages 공개 설정](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [VS Code Custom Editor API](https://code.visualstudio.com/api/extension-guides/custom-editors)
- [VS Code Webview API](https://code.visualstudio.com/api/extension-guides/webview)
- [MDN showOpenFilePicker](https://developer.mozilla.org/en-US/docs/Web/API/Window/showOpenFilePicker)
- [Chrome File System Access](https://developer.chrome.com/docs/capabilities/web-apis/file-system-access)
