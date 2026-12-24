import { ensureSyntaxTree, syntaxTree } from '../lib/codemirror.mjs'

const syntax = (state: any) => ensureSyntaxTree(state, state.doc.length, 400) ?? syntaxTree(state)

export function addTableRow({ state, dispatch }: any): boolean {
  const { main, ranges } = state.selection
  if (state.readOnly || ranges.length > 1 || !main.empty) return false

  const { doc } = state
  const row = doc.lineAt(main.head)
  let table = syntax(state).resolveInner(row.to, -1)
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

export function tableAtLine(state: any, pos: number): any {
  const line = state.doc.lineAt(pos)
  let table: any = null
  syntax(state).iterate({
    from: line.from,
    to: line.to,
    enter(ref: any) {
      if (!table && ref.name === 'Table') table = ref.node
      return !table
    }
  })
  return table
}

interface Row {
  from: number
  to: number
  leading: boolean
  trailing: boolean
  cells: { from: number; to: number; text: string }[]
}

// 구문 트리에는 빈 셀이 없으므로 구분선 사이의 구간을 셀로 센다.
export function tableRows(state: any, table: any): Row[] {
  return [...table.getChildren('TableHeader'), ...table.getChildren('TableRow')].map(({ node }: any) => {
    const { from, to } = node
    const cells: Row['cells'] = []
    let start = from
    const add = (end: number) => cells.push({ from: start, to: end, text: state.doc.sliceString(start, end).trim() })
    for (const pipe of node.getChildren('TableDelimiter')) {
      add(pipe.from)
      start = pipe.to
    }
    add(to)

    const leading = cells.length > 1 && !cells[0].text
    if (leading) cells.shift()
    const trailing = cells.length > 1 && !cells[cells.length - 1].text
    if (trailing) cells.pop()
    return { from, to, leading, trailing, cells }
  })
}

export function cellSource(value: string): string {
  return value
    .replace(/\s*[\r\n]+\s*/g, ' ')
    .trim()
    .replace(/(\\*)\|/g, (pipe, slashes) => (slashes.length % 2 ? pipe : `${slashes}\\|`))
}

export function cellChange(state: any, table: any, rowIndex: number, column: number, value: string) {
  const row = tableRows(state, table)[rowIndex]
  if (!row) return null

  const text = cellSource(value)
  const cell = row.cells[column]
  if ((cell?.text ?? '') === text) return null

  const isFirst = column === 0 && !row.leading
  const isLast = column === row.cells.length - 1 && !row.trailing
  // 바깥 세로줄이 없으면 빈 셀은 열을 밀고, `- `나 `# `로 시작하는 첫 셀은 표를 끊는다.
  if (!cell || (isFirst && !/^\p{L}/u.test(text)) || (isLast && !text)) {
    const texts = Array.from({ length: Math.max(row.cells.length, column + 1) }, (_, i) => (i === column ? text : (row.cells[i]?.text ?? '')))
    return { from: row.from, to: row.to, insert: `| ${texts.join(' | ')} |` }
  }

  const old = state.doc.sliceString(cell.from, cell.to)
  const before = isFirst ? '' : (old.trim() && /^\s+/.exec(old)?.[0]) || ' '
  const after = isLast ? '' : (old.trim() && /\s+$/.exec(old)?.[0]) || ' '
  return { from: cell.from, to: cell.to, insert: `${before}${text}${after}` }
}
