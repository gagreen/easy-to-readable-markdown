---
title: 한글과 English 간격 비교
description: Letter spacing and line height
---

# 한글과 English의 간격

같은 화면에서 한글 문단, 영문 문단, 섞인 문단을 비교하는 문서입니다. `가` 버튼으로 자간과 줄 간격을 바꾸면 세 종류가 함께 움직이고, 둘 사이의 차이는 유지됩니다.

## 한글 문단

글을 읽는 눈은 글자를 하나씩 따라가지 않고 몇 글자씩 묶어서 건너뛴다. 줄 사이가 너무 좁으면 다음 줄의 첫머리를 찾다가 같은 줄을 다시 읽게 되고, 너무 넓으면 문단이 흩어져 보인다. 한글은 네모난 칸을 고르게 채우는 글자라서 줄 사이에 여유가 있어야 한 줄이 또렷하게 보인다.

## English paragraph

Readers do not follow a line letter by letter. Their eyes jump across small groups of words, then sweep back to find the start of the next line. When lines sit too close together, that return becomes harder; when they drift too far apart, the paragraph stops looking like a single piece. Lowercase letters already leave some white space above and below, so English needs a little less room between lines.

## 섞인 문단

한 문단에 한글과 English가 섞이면 줄 간격은 한글을 따르고, 자간만 구간마다 달라진다. 예를 들어 React 컴포넌트를 TypeScript로 작성하고 GitHub Actions에서 build와 test를 실행한 뒤 "Ready for review" 상태로 바꾸는 과정을 설명할 때, 영어 단어가 답답하거나 벌어져 보이지 않아야 한다.

This paragraph is mostly English, but it contains one Korean word, 가독성, so every line in it should use the wider Korean line height. Compare it with the English paragraph above.

## 서식과 함께

**굵은 글씨와 bold text**, *기울인 글씨와 italic text*, ~~지운 글씨와 deleted text~~, [한글과 English가 섞인 링크](https://example.com)가 끊기지 않고 이어져야 한다.

인라인 코드 `const 이름 = getName(user) // 주석`의 배경은 하나로 이어지고, 자간은 바뀌지 않아야 한다.

> 인용문에서도 Korean and English의 자간이 구분된다.

> An English quote uses the tighter line height, even when it is long enough to wrap onto a second line in the default content width.

### English heading과 한글 제목

## 목록

한글 항목이 하나라도 있으면 목록 전체가 한글 줄 간격을 따른다.

- 한글 항목
- English item
- 섞인 mixed 항목

영문만 있는 목록은 영문 줄 간격을 쓴다.

1. Open the document
2. Change the line height
3. Compare both paragraphs

## 표

| 항목 | Korean | English |
|---|---|---|
| 자간 | 설정값 그대로 | Slightly wider |
| 줄 간격 | 설정값 그대로 | Tighter & at least 1.2 |
| 코드 | `letterSpacing` 제외 | No change in `code` |

## 코드

코드 블록의 열은 자간을 바꿔도 어긋나지 않아야 한다.

```text
name      | value | note
----------|-------|------------
spacing   | 0.01  | English
height    | 0.15  | English only
```

## 그 밖의 글자

숫자만 있는 문단은 설정값을 그대로 쓴다.

2026 12 23 1,234,567 99.9%

Café, naïve, résumé처럼 악센트가 있는 단어도 한 구간으로 이어진다.
