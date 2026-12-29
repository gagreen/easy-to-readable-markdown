import { assert, test } from 'orca/testing'
import { EditorState, EditorView, markdown, markdownLanguage, openSearchPanel, search } from '../lib/codemirror.mjs'

;(globalThis as any).markdownit = () => ({ render: (source: string) => source })
const { livePreview, setFocused } = await import('./live')

const TABLE = '| a | b |\n|---|---|\n| 사과 | 배 |'

function hasTableWidget(state: any): boolean {
  let found = false
  for (const set of state.facet(EditorView.decorations)) {
    if (typeof set === 'function') continue
    set.between(0, state.doc.length, (_from: number, _to: number, value: any) => {
      if (value.spec.widget?.kind === 'table') found = true
    })
  }
  return found
}

test('찾기 창이 열려 있으면 검색 결과가 있는 표만 원문으로 펼친다', () => {
  let state = EditorState.create({
    doc: `본문\n\n${TABLE}\n\n끝`,
    extensions: [markdown({ base: markdownLanguage }), search(), livePreview]
  })
  const at = state.doc.toString().indexOf('사과')
  const select = (anchor: number, head: number) => (state = state.update({ selection: { anchor, head } }).state)

  select(at, at + 2)
  assert.equal(hasTableWidget(state), true)

  openSearchPanel({ state, dispatch: (spec: any) => (state = state.update(spec).state) })
  assert.equal(hasTableWidget(state), false)

  select(0, 2)
  assert.equal(hasTableWidget(state), true)
})

test('편집 중인 행의 목록도 단계별 표시와 들여쓰기를 유지한다', () => {
  const doc = '1. a\n   1. b'
  let state = EditorState.create({ doc, extensions: [markdown({ base: markdownLanguage }), livePreview] })
  const labels = (anchor: number) => {
    state = state.update({ selection: { anchor }, effects: setFocused.of(true) }).state
    const found: string[] = []
    for (const set of state.facet(EditorView.decorations)) {
      if (typeof set === 'function') continue
      set.between(0, state.doc.length, (_from: number, _to: number, value: any) => {
        if (value.spec.widget?.label) found.push(value.spec.widget.label)
      })
    }
    return found.join(' ')
  }

  assert.equal(labels(doc.length), '1. a.')
  assert.equal(labels(doc.length - 3), '1.')
})
