import { assert, test } from 'orca/testing'
import { EditorState, markdown, markdownLanguage } from '../lib/codemirror.mjs'
import { addTableRow, cellChange, tableAtLine, tableRows } from './table'

// '^'는 커서 위치. 처리하지 않으면 null
function enter(source: string): string | null {
  let state = EditorState.create({
    doc: source.replace('^', ''),
    selection: { anchor: source.indexOf('^') },
    extensions: [markdown({ base: markdownLanguage })]
  })
  if (!addTableRow({ state, dispatch: (tr: any) => (state = tr.state) })) return null
  const text = state.doc.toString()
  const head = state.selection.main.head
  return `${text.slice(0, head)}^${text.slice(head)}`
}

const head = '| a | b |\n|---|---|\n'

test('마지막 행 끝에서 Enter를 누르면 빈 행을 추가한다', () => {
  assert.equal(enter(`${head}| 1 | 2 |^`), `${head}| 1 | 2 |\n| ^ |  |`)
  assert.equal(enter(`${head}| 1 | 2 |^\n\n다음 문단`), `${head}| 1 | 2 |\n| ^ |  |\n\n다음 문단`)
})

test('칸 중간에서 Enter를 눌러도 행을 쪼개지 않는다', () => {
  assert.equal(enter(`${head}| 1^ | 2 |\n| 3 | 4 |`), `${head}| 1 | 2 |\n| ^ |  |\n| 3 | 4 |`)
})

test('비어 있는 마지막 행에서 Enter를 누르면 표를 나간다', () => {
  assert.equal(enter(`${head}| 1 | 2 |\n| ^ |  |`), `${head}| 1 | 2 |\n\n^`)
})

test('인용문 안의 표는 인용 기호를 유지한다', () => {
  assert.equal(enter('> | a | b |\n> |---|---|\n> | 1 | 2 |^'), '> | a | b |\n> |---|---|\n> | 1 | 2 |\n> | ^ |  |')
})

test('제목 행, 행의 맨 앞, 표 밖에서는 처리하지 않는다', () => {
  assert.equal(enter('| a | b |^\n|---|---|\n| 1 | 2 |'), null)
  assert.equal(enter(`${head}^| 1 | 2 |`), null)
  assert.equal(enter('문단^'), null)
})

// 첫 표의 셀을 바꾼 뒤의 원문과 모든 셀의 값
function edit(source: string, row: number, column: number, value: string) {
  let state = EditorState.create({ doc: source, extensions: [markdown({ base: markdownLanguage })] })
  const changes = cellChange(state, tableAtLine(state, 0), row, column, value)
  if (changes) state = state.update({ changes }).state
  return { text: state.doc.toString(), cells: tableRows(state, tableAtLine(state, 0)).map((r) => r.cells.map((cell) => cell.text)) }
}

test('셀을 고치면 다른 셀과 맞춤 공백은 그대로 둔다', () => {
  assert.equal(edit(`${head}| 1   |  2 |`, 1, 0, '**가**').text, `${head}| **가**   |  2 |`)
  assert.equal(edit(`${head}|1|2|`, 1, 1, '1').text, `${head}|1| 1 |`)
  assert.equal(edit(`${head}| 1 | 2 |`, 1, 0, '1').text, `${head}| 1 | 2 |`)
})

test('빈 셀과 칸이 모자란 행에도 값을 넣는다', () => {
  assert.equal(edit(`${head}|  | 2 |`, 1, 0, '1').text, `${head}| 1 | 2 |`)
  assert.equal(edit(`${head}| 1 |`, 1, 1, '2').text, `${head}| 1 | 2 |`)
  assert.equal(edit(`${head}| 1 | 2 |`, 1, 0, '').cells[1].join(), ',2')
})

test('세로줄과 줄바꿈을 넣어도 표가 깨지지 않는다', () => {
  assert.equal(edit(`${head}| 1 | 2 |`, 1, 0, 'x|y\\|z\n끝').text, `${head}| x\\|y\\|z 끝 | 2 |`)
})

test('바깥 세로줄이 없는 행은 열이 밀릴 때만 세로줄을 붙인다', () => {
  const open = 'a | b\n---|---\n가 | 나'
  assert.equal(edit(open, 1, 0, '다').text, 'a | b\n---|---\n다 | 나')
  assert.equal(edit(open, 1, 1, '다').text, 'a | b\n---|---\n가 | 다')
  assert.equal(edit(open, 1, 0, '').text, 'a | b\n---|---\n|  | 나 |')
  assert.equal(edit(open, 1, 1, '').text, 'a | b\n---|---\n| 가 |  |')
  assert.equal(edit(open, 1, 0, '- 다').text, 'a | b\n---|---\n| - 다 | 나 |')
})

test('인용문 안의 표도 셀만 바꾼다', () => {
  assert.equal(edit('> | a | b |\n> |---|---|\n> |  | 2 |', 1, 0, '1').text, '> | a | b |\n> |---|---|\n> | 1 | 2 |')
})
