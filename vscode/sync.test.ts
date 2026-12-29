import { assert, test } from 'orca/testing'
import { mergeText } from '../editor/merge'
import { createSync, lineEdit, type Edit } from './sync'

const base = '첫 줄\n\n둘째 줄\n'

function setup() {
  const sent: Edit[] = []
  const replaced: string[] = []
  const sync = createSync({ text: base, version: 1 }, mergeText, (edit) => sent.push(edit), (text) => replaced.push(text))
  return { sync, sent, replaced }
}

test('응답을 받기 전의 입력은 다음 편집에 담는다', () => {
  const { sync, sent, replaced } = setup()
  sync.change(`${base}a`)
  sync.change(`${base}ab`)
  assert.equal(sent.length, 1)

  sync.receive(`${base}a`, 2, true)
  assert.deepEqual(sent[1], { text: `${base}ab`, version: 2 })
  assert.equal(replaced.length, 0)
})

test('거절되면 바뀐 문서와 합쳐 다시 보낸다', () => {
  const { sync, sent, replaced } = setup()
  sync.change(`${base}내 입력\n`)
  sync.receive(`# 밖\n${base}`, 2)
  sync.receive(`# 밖\n${base}`, 2, false)

  assert.deepEqual(replaced, [`# 밖\n${base}내 입력\n`])
  assert.deepEqual(sent[1], { text: `# 밖\n${base}내 입력\n`, version: 2 })
})

test('버전이 그대로인 거절은 다시 보내지 않는다', () => {
  const { sync, sent } = setup()
  sync.change(`${base}a`)
  sync.receive(base, 1, false)

  assert.equal(sent.length, 1)
  assert.equal(sync.value, `${base}a`)
})

test('바뀐 부분만 줄과 칸으로 바꾼다', () => {
  assert.deepEqual(lineEdit('a\nbc\n', 'a\nbXc\n'), { from: { line: 1, character: 1 }, to: { line: 1, character: 1 }, insert: 'X' })
  assert.deepEqual(lineEdit('a😀b', 'a😁b'), { from: { line: 0, character: 1 }, to: { line: 0, character: 3 }, insert: '😁' })
})
