# 라이트·다크 테마 선택 추가 계획

상태: 테마 8개는 구현됨. 설정 화면에서의 변경과 Orca 재시작 후 유지는 확인하지 못함. 아래 "테마 10개 추가" 절도 구현됨.

## 목표

라이트 모드와 다크 모드에서 쓸 색 테마를 각각 고를 수 있게 한다. 라이트/다크 전환은 `color-mode.md`를 따른다.

## 추가할 설정

Orca의 플러그인 설정 화면에 선택 상자 두 개를 넣는다. 바꾸면 열려 있는 문서에 바로 반영한다.

| 설정 | 키 | 기본값 | 선택지 |
|---|---|---|---|
| 라이트 테마 | `lightTheme` | `default` (Orca 따르기) | GitHub Light, Sepia, Solarized Light, Catppuccin Latte |
| 다크 테마 | `darkTheme` | `default` (Orca 따르기) | GitHub Dark, Nord, Dracula, Catppuccin Mocha |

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

`default` 값에는 맞는 CSS 규칙이 없으므로 지금의 Orca 색이 그대로 쓰인다.

## 만들지 않는 것

- 사용자 지정 색상

편집기 화면 안에서 테마를 고르는 기능은 `reading-panel.md`에서 다룬다.

## 확인할 점

- 편집기 배경이 주변 Orca 화면과 달라 경계가 보일 수 있다.

## 완료 기준

- 기본값일 때 화면이 지금과 같다.
- 테마를 바꾸면 본문, 표, 코드, 알림 블록, 찾기 창, Mermaid 다이어그램에 바로 반영된다.
- 화면 모드가 시스템일 때 Orca의 라이트/다크를 바꾸면 그 모드에서 고른 테마로 바뀐다.
- Orca를 다시 켜도 선택이 유지된다.
- `orca plugin validate`, `check`, `test`를 통과한다.

## 테마 10개 추가

상태: 구현됨. 읽기 설정 창에서 고른 테마가 표, 코드, 알림 블록, 다이어그램에 반영되는 것은 Orca API를 흉내 낸 Chrome에서 확인함. Orca 앱과 Orca 설정 화면에서는 확인하지 못함.

라이트 4개, 다크 6개를 추가한다. "Orca 따르기"를 포함해 라이트 9개, 다크 11개가 된다. 기본값은 그대로 `default`(Orca 따르기)다.

`*`는 명암비를 맞추려고 원래 색의 밝기를 바꾼 값이다. 계산 방법과 기준(4.5:1)은 위 "색상값" 절과 같다.

### 추가할 라이트 테마

| 변수 | Gruvbox Light | Everforest Light | Rosé Pine Dawn | Tokyo Night Day |
|---|---|---|---|---|
| 값(`enum`) | `gruvbox-light` | `everforest-light` | `rose-pine-dawn` | `tokyo-night-day` |
| `--bg` | `#fbf1c7` | `#fdf6e3` | `#faf4ed` | `#e1e2e7` |
| `--fg` | `#2b2827`* | `#2e3539`* | `#333047`* | `#172850`* |
| `--surface` | `#ebdbb2` | `#f4f0d9` | `#f2e9e1` | `#d0d5e3` |
| `--border` | `#d5c4a1` | `#e0dcc7` | `#dfdad9` | `#b4b5b9` |
| `--pink` | `#9d0006` | `#ce0c08`* | `#a14d65`* | `#b40057`* |
| `--orange` | `#ad3903`* | `#ac4d08`* | `#b73e39`* | `#8f4b00`* |
| `--yellow` | `#86570f`* | `#896300`* | `#945c0f`* | `#735833`* |
| `--green` | `#68630c`* | `#627001`* | `#546e69`* | `#4b6431`* |
| `--blue` | `#076678` | `#2c6f94`* | `#286983` | `#1359b9`* |
| `--purple` | `#8f3f71` | `#ba288c`* | `#765e92`* | `#7242b7`* |
| 최저 명암비(본문/보조/강조) | 10.7 / 4.5 / 4.5 | 10.4 / 4.5 / 4.5 | 10.5 / 4.5 / 4.5 | 9.8 / 4.5 / 4.5 |

### 추가할 다크 테마

| 변수 | Gruvbox Dark | Everforest Dark | Rosé Pine | Kanagawa | One Dark | GitHub Dark Dimmed |
|---|---|---|---|---|---|---|
| 값(`enum`) | `gruvbox-dark` | `everforest-dark` | `rose-pine` | `kanagawa` | `one-dark` | `github-dark-dimmed` |
| `--bg` | `#282828` | `#2d353b` | `#191724` | `#1f1f28` | `#282c34` | `#212830` |
| `--fg` | `#ebdbb2` | `#ddd4be`* | `#e0def4` | `#dcd7ba` | `#c5cad3`* | `#d1d7e0` |
| `--surface` | `#3c3836` | `#343f44` | `#1f1d2e` | `#2a2a37` | `#2f343e` | `#262c36` |
| `--border` | `#504945` | `#4f585e` | `#403d52` | `#54546d` | `#3e4451` | `#3d444d` |
| `--pink` | `#fc7b6c`* | `#e98f91`* | `#eb6f92` | `#d27e99` | `#e48189`* | `#d37fab`* |
| `--orange` | `#fe8019` | `#e69875` | `#ebbcba` | `#ffa066` | `#d19a66` | `#d9844d`* |
| `--yellow` | `#fabd2f` | `#dbbc7f` | `#f6c177` | `#e6c384` | `#e5c07b` | `#c69026` |
| `--green` | `#b8bb26` | `#a7c080` | `#95b1ac` | `#98bb6c` | `#98c379` | `#57ab5a` |
| `--blue` | `#88a99c`* | `#7fbbb3` | `#9ccfd8` | `#7e9cd8` | `#61afef` | `#609be9`* |
| `--purple` | `#d58da1`* | `#d699b6` | `#c4a7e7` | `#9d88bd`* | `#ca83e0`* | `#aa88e7`* |
| 최저 명암비(본문/보조/강조) | 8.5 / 5.0 / 4.5 | 7.3 / 4.5 / 4.5 | 11.7 / 6.5 / 5.3 | 9.8 / 5.6 / 4.5 | 7.4 / 4.5 / 4.5 | 8.9 / 5.2 / 4.5 |

- One Dark의 `--surface`, `--border`는 원본 구문 색상 파일에 없어 직접 정한 색이다.
- 분홍이 없는 테마는 `--pink`에 빨강 계열을 쓴다.
- 찾기 결과 위의 본문 글자는 Gruvbox Dark 4.4:1, Everforest Dark 4.0:1, One Dark 3.8:1로 기준보다 낮다. 나머지 7개는 4.5:1 이상이다.
- `CAUTION` 알림 블록 안의 링크는 Everforest Light와 Tokyo Night Day에서 4.4:1로 기준보다 낮다. 위 표의 강조색은 자기 색의 알림 배경에서만 계산했다.
- Everforest Light와 Tokyo Night Day는 원래 본문 색이 옅어 많이 어둡게 했다. 원본보다 진해 보인다.

### 색상 출처와 라이선스

| 테마 | 출처 | 라이선스 | 고지할 저작권 |
|---|---|---|---|
| Gruvbox | `morhetz/gruvbox` | MIT (README와 package.json에 표기, LICENSE 파일 없음) | Pavel Pertsev |
| Everforest | `sainnhe/everforest` | MIT | Copyright (c) 2019 sainnhe |
| Rosé Pine | `rose-pine/neovim` | MIT | Copyright (c) 2023 Rosé Pine |
| Kanagawa | `rebelot/kanagawa.nvim` | MIT | Copyright (c) 2021 Tommaso Laurenzi |
| One Dark | `atom/atom` | MIT | Copyright (c) 2011-2022 GitHub Inc. |
| GitHub Dark Dimmed | `@primer/primitives` | MIT (이미 고지함) | 추가 없음 |
| Tokyo Night Day | `folke/tokyonight.nvim` | **Apache-2.0** | 라이선스 전문과 색을 바꿨다는 표시를 추가 |

### 바꿀 파일

- `editor/reader.css`: 위 표의 색상값
- `orca-plugin.json`, `editor/panel.ts`: 선택지와 이름. 테스트에서 쓰도록 `THEME_FIELDS`를 내보낸다.
- `editor/themes.test.ts`(새 파일): 선택지가 세 파일에서 일치하는지, 모든 테마의 최저 명암비가 4.5:1 이상인지 검사한다.
- `THIRD-PARTY-NOTICES.md`: 위 라이선스 고지
- `docs/plans/reading-panel.md`: "테마 5개"를 새 개수로 수정

### 완료 기준

- 새 테마 10개가 설정 화면과 읽기 설정 창에 모두 나오고, 고르면 바로 반영된다.
- 기존 테마 8개와 기본값의 색은 바뀌지 않는다.
- `samples/`의 표, 코드, 다이어그램을 새 테마로 확인한다.
- `orca plugin validate`, `check`, `test`를 통과한다.
