import { ensureSyntaxTree, syntaxTree } from '../lib/codemirror.mjs'

export function addTableRow({ state, dispatch }: any): boolean {
  const { main, ranges } = state.selection
  if (state.readOnly || ranges.length > 1 || !main.empty) return false

  const { doc } = state
  const row = doc.lineAt(main.head)
  const tree = ensureSyntaxTree(state, doc.length, 400) ?? syntaxTree(state)
  let table = tree.resolveInner(row.to, -1)
  while (table && table.name !== 'Table') table = table.parent
  const rule = table?.getChild('TableDelimiter')
  if (!rule || row.to < rule.to || main.head === row.from) return false

  const prefix = /^[\s>]*/.exec(row.text)![0]
  const isLast = row.to >= table.to
  const isEmpty = row.from > rule.to && /^[\s|]*$/.test(row.text.slice(prefix.length))
  if (isLast && isEmpty) {
    // 표 바로 아랫줄에 쓴 글은 표의 행으로 해석되므로 빈 줄을 하나 남긴다
    const insert = `${prefix}\n${prefix}`
    dispatch(state.update({ changes: { from: row.from, to: row.to, insert }, selection: { anchor: row.from + insert.length }, scrollIntoView: true, userEvent: 'input' }))
    return true
  }

  const columns = doc.sliceString(rule.from, rule.to).trim().replace(/^\||\|$/g, '').split('|').length
  const insert = `\n${prefix}|${'  |'.repeat(columns)}`
  dispatch(state.update({ changes: { from: row.to, insert }, selection: { anchor: row.to + prefix.length + 3 }, scrollIntoView: true, userEvent: 'input' }))
  return true
}
