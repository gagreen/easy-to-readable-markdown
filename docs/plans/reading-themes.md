# 라이트·다크 테마 선택 추가 계획

상태: 구현됨. 설정 화면에서의 변경과 Orca 재시작 후 유지는 확인하지 못함.

## 목표

라이트 모드와 다크 모드에서 쓸 색 테마를 각각 고를 수 있게 한다. 라이트/다크 전환은 지금처럼 Orca를 따른다.

## 추가할 설정

Orca의 플러그인 설정 화면에 선택 상자 두 개를 넣는다. 바꾸면 열려 있는 문서에 바로 반영한다.

| 설정 | 키 | 기본값 | 선택지 |
|---|---|---|---|
| 라이트 테마 | `lightTheme` | `orca` (Orca 따르기) | GitHub Light, Sepia, Solarized Light, Catppuccin Latte |
| 다크 테마 | `darkTheme` | `orca` (Orca 따르기) | GitHub Dark, Nord, Dracula, Catppuccin Mocha |

기본값이면 화면이 지금과 같다.

## 색상값

`*`는 명암비를 맞추려고 원래 색을 더 어둡게(라이트) 또는 밝게(다크) 바꾼 값이다. Sepia는 직접 정한 색이고 강조색은 지금 라이트 모드의 값을 쓴다.

### 라이트

| 변수 | GitHub Light | Sepia | Solarized Light | Catppuccin Latte |
|---|---|---|---|---|
| `--bg` | `#ffffff` | `#f6eedd` | `#fdf6e3` | `#eff1f5` |
| `--fg` | `#1f2328` | `#382e23`* | `#283336`* | `#2e3040`* |
| `--surface` | `#f6f8fa` | `#eee3cc` | `#eee8d5` | `#e6e9ef` |
| `--border` | `#d1d9e0` | `#d9caad` | `#d9d2bf` | `#ccd0da` |
| `--pink` | `#bd3888`* | `#a83a70` | `#ba3072`* | `#964c82`* |
| `--orange` | `#ba4b00`* | `#95521f` | `#b54314`* | `#ad4407`* |
| `--yellow` | `#956400`* | `#745a08` | `#846400`* | `#8c5912`* |
| `--green` | `#1a7f37` | `#3f6b22` | `#606e00`* | `#2e731f`* |
| `--blue` | `#0969da` | `#1f5f80` | `#1e6ca4`* | `#1b5cdc`* |
| `--purple` | `#814fdd`* | `#5a45b0` | `#5d61a9`* | `#8136e3`* |
| 최저 명암비(본문/보조/강조) | 14.1 / 5.6 / 4.5 | 10.3 / 4.5 / 4.6 | 10.6 / 4.5 / 4.5 | 10.4 / 4.5 / 4.5 |

### 다크

| 변수 | GitHub Dark | Nord | Dracula | Catppuccin Mocha |
|---|---|---|---|---|
| `--bg` | `#0d1117` | `#2e3440` | `#282a36` | `#1e1e2e` |
| `--fg` | `#f0f6fc` | `#d8dee9` | `#f8f8f2` | `#cdd6f4` |
| `--surface` | `#151b23` | `#3b4252` | `#343746` | `#313244` |
| `--border` | `#3d444d` | `#4c566a` | `#44475a` | `#45475a` |
| `--pink` | `#db61a2` | `#d89fa4`* | `#ff79c6` | `#f5c2e7` |
| `--orange` | `#db6d28` | `#daa08e`* | `#ffb86c` | `#fab387` |
| `--yellow` | `#d29922` | `#ebcb8b` | `#f1fa8c` | `#f9e2af` |
| `--green` | `#3fb950` | `#a3be8c` | `#50fa7b` | `#a6e3a1` |
| `--blue` | `#4493f8` | `#88c0d0` | `#8be9fd` | `#89b4fa` |
| `--purple` | `#ab7df8` | `#c3a5bd`* | `#bd93f9` | `#cba6f7` |
| 최저 명암비(본문/보조/강조) | 15.2 / 8.1 / 4.9 | 7.4 / 4.5 / 4.5 | 11.1 / 6.4 / 4.9 | 8.7 / 5.0 / 6.0 |

명암비는 문서 배경, 카드 배경, 코드 배경에서 계산한 값 중 가장 낮은 것이다. 강조색은 알림 블록 배경도 포함했다. 기준은 4.5:1이다. 찾기 결과 위의 본문 글자는 Nord와 Catppuccin Mocha의 카드·코드 배경에서 최저 3.9:1로 기준보다 낮다. 선택 영역 위의 글자는 계산하지 않았다.

`--muted`, `--code-bg`, 표 색은 지금처럼 `--fg`와 `--bg`에서 계산하고, `--link`는 `--blue`를 따른다.

## 바꿀 파일

- `orca-plugin.json`: 선택 상자 두 개 추가(`enum`, `enumLabels`)
- `editor/settings.ts`: `Reading` 타입에 `lightTheme`, `darkTheme` 추가
- `THIRD-PARTY-NOTICES.md`: 색을 가져온 테마 5종의 MIT 라이선스 고지 추가
- `editor/settings.test.ts`: 바뀐 타입에 맞게 테스트 입력 갱신
- `editor/main.ts`: 두 값을 `<html>`의 `data-light-theme`, `data-dark-theme`에 넣고, 기존 `refresh`로 화면을 갱신해 Mermaid 다이어그램을 새 색으로 다시 그림
- `editor/reader.css`: 테마 8개의 변수 값 추가. `html.light[data-light-theme='…']`, `html:not(.light)[data-dark-theme='…']`로 구분
- `docs/plans/readable-markdown-editor.md`: "테마 선택 메뉴는 없앤다", "테마 모음"을 만들지 않는다는 내용을 이 계획에 맞게 수정

`orca` 값에는 맞는 CSS 규칙이 없으므로 지금의 Orca 색이 그대로 쓰인다.

## 만들지 않는 것

- 사용자 지정 색상
- Orca와 무관한 라이트/다크 고정

편집기 화면 안에서 테마를 고르는 기능은 `reading-panel.md`에서 다룬다.

## 확인할 점

- 편집기 배경이 주변 Orca 화면과 달라 경계가 보일 수 있다.

## 완료 기준

- 기본값일 때 화면이 지금과 같다.
- 테마를 바꾸면 본문, 표, 코드, 알림 블록, 찾기 창, Mermaid 다이어그램에 바로 반영된다.
- Orca의 라이트/다크를 바꾸면 그 모드에서 고른 테마로 바뀐다.
- Orca를 다시 켜도 선택이 유지된다.
- `orca plugin validate`, `check`, `test`를 통과한다.
