# Mermaid 다이어그램

## 순서도

```mermaid
flowchart TD
  A[시작] --> B{로그인했나요?}
  B -->|예| C[목록 보기]
  B -->|아니요| D[로그인]
  D --> B
```

## 시퀀스

```mermaid
sequenceDiagram
  participant U as 사용자
  participant S as 서버
  U->>S: 문서 요청
  S-->>U: 문서 응답
```

## 클래스

```mermaid
classDiagram
  Document <|-- Markdown
  Document : +String title
  Document : +save()
```

## 상태

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Published: 게시
  Published --> [*]
```

## 개체 관계

```mermaid
erDiagram
  USER ||--o{ ORDER : places
  ORDER ||--|{ ITEM : contains
```

## 간트

```mermaid
gantt
  title 일정
  dateFormat YYYY-MM-DD
  section 개발
  설계 :a1, 2026-01-01, 5d
  구현 :after a1, 10d
```

## 원형

```mermaid
pie title 사용 비율
  "읽기" : 70
  "편집" : 30
```
