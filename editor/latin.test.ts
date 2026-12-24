import { assert, test } from 'orca/testing'
import { EditorState } from '../lib/codemirror.mjs'
import { latinSpacing, markLatin } from './latin'

function decorated(doc: string) {
  const state = EditorState.create({ doc, extensions: [latinSpacing] })
  const runs: string[] = []
  const lines: string[] = []
  state.field(latinSpacing).between(0, doc.length, (from: number, to: number, value: any) => {
    if (value.spec.class === 'cm-latin') runs.push(doc.slice(from, to))
    else lines.push(state.doc.lineAt(from).text)
  })
  return { runs, lines }
}

test('섞인 문장에서는 영문 구간만 표시하고 줄 간격은 한글을 따른다', () => {
  assert.deepEqual(decorated("오늘 Don't stop, OK 라고 v2 배포"), { runs: ["Don't stop, OK", 'v2'], lines: [] })
})

test('한글이 없는 문단만 영문 줄 간격을 쓴다', () => {
  const doc = '# 제목\nFirst line\nsecond line\n\nEnglish\n한글\n\n123'
  assert.deepEqual(decorated(doc).lines, ['First line', 'second line'])
})

test('HTML의 태그, 엔티티, 코드는 그대로 둔다', () => {
  assert.equal(
    markLatin('<td class="x">가 Tom &amp; Al <code>let a</code></td>'),
    '<td class="x">가 <span class="cm-latin">Tom</span> &amp; <span class="cm-latin">Al</span> <code>let a</code></td>'
  )
})
