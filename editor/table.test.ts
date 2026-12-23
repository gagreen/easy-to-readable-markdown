import { assert, test } from 'orca/testing'
import { EditorState, markdown, markdownLanguage } from '../lib/codemirror.mjs'
import { addTableRow } from './table'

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
