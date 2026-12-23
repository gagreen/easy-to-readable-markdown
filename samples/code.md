# 코드 블록

## TypeScript

```typescript
type User = { id: number; name: string }

// 이름으로 사용자를 찾는다.
export async function findUser(name: string): Promise<User | undefined> {
  const response = await fetch(`/api/users?name=${encodeURIComponent(name)}`)
  const users: User[] = await response.json()

  return users.find((user) => user.name === name)
}
```

## Python

```python
from dataclasses import dataclass

@dataclass
class Point:
    """평면 위의 점."""
    x: float
    y: float

    def distance(self) -> float:
        return (self.x ** 2 + self.y ** 2) ** 0.5
```

## JSON

```json
{ "name": "예제", "enabled": true, "count": 3, "items": [null, 1.5] }
```

## YAML

```yaml
server:
  host: localhost
  port: 8080
```

## SQL

```sql
SELECT name, COUNT(*) AS total
FROM orders
WHERE created_at >= '2026-01-01'
GROUP BY name;
```

## HTML

```html
<button class="primary" disabled>저장</button>
```

## Diff

```diff
- const limit = 10
+ const limit = 20
```

## 언어 표시가 없는 코드

```
일반 텍스트입니다.
    들여쓰기와 빈 줄이 유지됩니다.

끝
```

## 긴 줄

```bash
curl --request POST --header 'Content-Type: application/json' --data '{"title":"가로로 스크롤되어야 하는 아주 긴 명령"}' https://example.com/api/v1/some/long/path/items
```

## 물결표 블록

~~~js
console.log('물결표로 감싼 코드')
~~~

## 코드 안의 코드 블록

````markdown
```js
console.log('바깥 블록이 여기서 끝나면 안 됩니다')
```
````

## 들여쓴 코드

    공백 네 칸으로 시작하는 코드
    둘째 줄

## 빈 코드 블록

```
```
