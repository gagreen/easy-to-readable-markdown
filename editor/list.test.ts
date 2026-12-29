import { assert, test } from 'orca/testing'
import { EditorState, history, markdown, markdownLanguage } from '../lib/codemirror.mjs'
import { listKeymap, orderedLabel, renumberOnDelete } from './list'

function editor(doc: string) {
  const view: any = {
    state: EditorState.create({ doc, extensions: [markdown({ base: markdownLanguage }), history(), renumberOnDelete] }),
    dispatch: (tr: any) => (view.state = tr.state)
  }
  const at = (text: string) => view.state.doc.toString().indexOf(text)
  return {
    text: () => view.state.doc.toString(),
    press(key: 'run' | 'shift', on: string, to = on) {
      view.state = view.state.update({ selection: { anchor: at(on), head: at(to) } }).state
      listKeymap[0][key](view)
    },
    remove(line: string) {
      view.state = view.state.update({ changes: { from: at(line), to: at(line) + line.length }, userEvent: 'delete.cut' }).state
    }
  }
}

test('단계마다 다른 글자로 표시하고 4단계부터 반복한다', () => {
  assert.equal([0, 1, 2, 3, 4].map((depth) => orderedLabel(2, depth)).join(' '), '2 b ii 2 b')
  assert.equal(orderedLabel(27, 1), 'aa')
  assert.equal(orderedLabel(14, 2), 'xiv')
})

test('Tab과 Shift-Tab은 옮긴 목록과 남은 목록의 번호를 다시 매긴다', () => {
  const doc = editor('1. a\n2. b\n3. c')

  doc.press('run', 'b')
  assert.equal(doc.text(), '1. a\n   1. b\n2. c')

  doc.press('shift', 'b')
  assert.equal(doc.text(), '1. a\n2. b\n3. c')
})

test('네 단계까지 들여쓰고 하위 목록이 함께 움직인다', () => {
  const doc = editor('1. a\n2. b\n3. c\n4. d')

  doc.press('run', 'b', 'd')
  doc.press('run', 'c', 'd')
  doc.press('run', 'd')
  assert.equal(doc.text(), '1. a\n   1. b\n      1. c\n         1. d')

  doc.press('shift', 'b')
  assert.equal(doc.text(), '1. a\n2. b\n   1. c\n      1. d')
})

test('이미 있는 하위 목록에 이어 붙이고, 내어쓰면 뒤 항목은 하위가 된다', () => {
  const doc = editor('1. a\n   1. b\n2. c\n3. d')
  doc.press('run', 'c')
  assert.equal(doc.text(), '1. a\n   1. b\n   2. c\n2. d')

  doc.press('shift', 'b')
  assert.equal(doc.text(), '1. a\n2. b\n   1. c\n3. d')
})

test('표시 폭이 줄면 딸린 줄도 당긴다', () => {
  const doc = editor('9. a\n10. b\n    more\n11. c')

  doc.press('run', 'b')

  assert.equal(doc.text(), '9. a\n   1. b\n      more\n10. c')
})

test('항목을 지우면 시작 번호를 지키며 다시 매긴다', () => {
  for (const [line, expected] of [['1. a\n', '1. b\n2. c'], ['2. b\n', '1. a\n2. c'], ['\n3. c', '1. a\n2. b']]) {
    const doc = editor('1. a\n2. b\n3. c')
    doc.remove(line)
    assert.equal(doc.text(), expected)
  }
})

test('항목이 지워지지 않으면 번호를 그대로 둔다', () => {
  const doc = editor('1. a\n1. bb\n1. c')
  doc.remove('b')
  assert.equal(doc.text(), '1. a\n1. b\n1. c')
})
