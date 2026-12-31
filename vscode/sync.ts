import { changedRegion } from '../editor/merge'

export type Edit = { text: string; version: number }

// 편집은 한 번에 하나만 보내고, 응답을 받기 전에 입력한 내용은 다음 편집에 담는다.
export function createSync(
  initial: Edit,
  merge: (base: string, outside: string, mine: string) => string,
  send: (edit: Edit) => void,
  replace: (text: string) => void
) {
  let base = initial.text
  let value = base
  let version = initial.version
  let sent: string | null = null

  function flush() {
    if (sent !== null || value === base) return
    sent = value
    send({ text: value, version })
  }

  // applied는 보낸 편집에 대한 응답에만 있다.
  function receive(text: string, nextVersion: number, applied?: boolean) {
    const reply = applied !== undefined
    // 응답을 기다리는 동안의 외부 변경은 응답에 함께 담겨 온다.
    if (!reply && sent !== null) return

    // 버전이 그대로인데 거절됐으면 다시 보내도 거절되므로 다음 입력까지 기다린다.
    const refused = applied === false && nextVersion === version
    const merged = merge(applied ? sent! : base, text, value)
    base = text
    version = nextVersion
    if (reply) sent = null

    if (merged !== value) {
      value = merged
      replace(merged)
    }
    if (!refused) flush()
  }

  return {
    get value() {
      return value
    },
    change(text: string) {
      value = text
      flush()
    },
    receive
  }
}

function position(text: string, offset: number) {
  const lines = text.slice(0, offset).split('\n')
  return { line: lines.length - 1, character: lines[lines.length - 1].length }
}

const isHighSurrogate = (text: string, index: number) => /[\uD800-\uDBFF]/.test(text.charAt(index))

// base와 text의 줄바꿈은 \n이어야 한다.
export function lineEdit(base: string, text: string) {
  let { start, baseEnd, textEnd } = changedRegion(base, text)
  // VS Code는 서로게이트 쌍 중간의 위치를 옮기므로 글자 경계까지 넓힌다.
  if (isHighSurrogate(base, start - 1)) start--
  if (isHighSurrogate(base, baseEnd - 1)) {
    baseEnd++
    textEnd++
  }
  return { from: position(base, start), to: position(base, baseEnd), insert: text.slice(start, textEnd) }
}
