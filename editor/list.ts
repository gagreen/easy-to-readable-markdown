import { EditorState, ensureSyntaxTree, syntaxTree } from '../lib/codemirror.mjs'

const ROMAN = [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']] as const

const syntax = (state: any) => ensureSyntaxTree(state, state.doc.length, 400) ?? syntaxTree(state)

// 1. a. i.를 되풀이한다. 글자를 다 쓰면 z 다음 aa처럼 자릿수를 늘린다.
export function orderedLabel(n: number, depth: number): string {
  const style = depth % 3
  if (!style || n < 1) return String(n)

  let label = ''
  if (style === 1) for (; n > 0; n = Math.floor((n - 1) / 26)) label = String.fromCharCode(97 + ((n - 1) % 26)) + label
  else for (const [value, numeral] of ROMAN) for (; n >= value; n -= value) label += numeral
  return label
}

export const itemsOf = (list: any): any[] => list.getChildren('ListItem')

export function startOf(state: any, list: any): number {
  const mark = itemsOf(list)[0].getChild('ListMark')
  return parseInt(state.doc.sliceString(mark.from, mark.to), 10)
}

// 인용 표시 뒤의 들여쓰기만 열로 센다. 탭은 4칸 단위다.
function indentation(text: string) {
  const [, quote, space] = /^((?: {0,3}> ?)*)([ \t]*)/.exec(text)!
  let width = 0
  for (const char of space) width += char === '\t' ? 4 - (width % 4) : 1
  return { from: quote.length, to: quote.length + space.length, width }
}

function describe(state: any, item: any) {
  const mark = item.getChild('ListMark')
  const line = state.doc.lineAt(mark.from)
  const indent = indentation(line.text)
  const text: string = state.doc.sliceString(mark.from, mark.to)
  const after = line.text.slice(mark.to - line.from)
  const spaces = /^ */.exec(after)![0].length

  return {
    mark,
    text,
    column: indent.width + mark.from - line.from - indent.to,
    gap: spaces >= 1 && spaces <= 4 && spaces < after.length ? spaces : 1,
    first: line.number,
    last: state.doc.lineAt(item.to).number
  }
}

function selectedItem(state: any, pos: number): any {
  const line = state.doc.lineAt(pos)
  const at = line.from + indentation(line.text).to
  for (let node = syntax(state).resolveInner(at, 1); node; node = node.parent) {
    if (node.name === 'FencedCode' || node.name === 'CodeBlock') return null
    if (node.name === 'ListItem') return node
  }
  return null
}

function moveItems(view: any, outward: boolean): boolean {
  const { state } = view
  const { main, ranges } = state.selection
  if (state.readOnly || ranges.length > 1) return false

  const item = selectedItem(state, main.from)
  if (!item) return false

  // shortcut: 선택한 첫 항목과 같은 목록의 항목만 옮긴다. 단계가 섞인 선택을 옮겨야 하면 확장한다.
  const list = item.parent
  const items = itemsOf(list)
  const end = main.empty ? main.to : main.to - 1
  const first = items.findIndex((other) => other.from === item.from)
  let last = first
  while (items[last + 1] && items[last + 1].from <= end) last++

  const parent = outward ? list.parent : items[first - 1]
  if (parent?.name !== 'ListItem') return true

  const doc = state.doc
  const shifts = new Map<number, number>()
  const marks: any[] = []
  const shift = (from: number, to: number, by: number) => {
    for (let n = from; n <= to; n++) shifts.set(n, (shifts.get(n) ?? 0) + by)
  }
  // 번호를 바꾸고 표시의 폭을 돌려준다. 폭이 달라지면 딸린 줄도 함께 민다.
  const number = (target: any, value: number, until?: number): number => {
    const info = describe(state, target)
    if (!/^\d/.test(info.text)) return info.text.length
    const next = `${value}${info.text.slice(-1)}`
    if (next !== info.text) {
      marks.push({ from: info.mark.from, to: info.mark.to, insert: next })
      shift(info.first + 1, until ?? info.last, next.length - info.text.length)
    }
    return next.length
  }
  const sublist = (target: any) => {
    const child = target.lastChild
    return child?.name === list.name ? child : null
  }

  const moved = items.slice(first, last + 1)
  const head = describe(state, moved[0])
  const ordered = list.name === 'OrderedList'
  const start = ordered ? startOf(state, list) : 1
  let column: number

  if (outward) {
    const outer = parent.parent
    const siblings = itemsOf(outer)
    const index = siblings.findIndex((other) => other.from === parent.from)
    const same = outer.name === list.name
    const base = same && ordered ? startOf(state, outer) : 1
    column = describe(state, parent).column

    if (same) {
      siblings.forEach((other, i) => {
        const value = base + (i > index ? i + moved.length : i)
        number(other, value, i === index ? head.first - 1 : undefined)
      })
    }
    items.slice(0, first).forEach((other, i) => number(other, start + i))

    let width = 0
    moved.forEach((other, i) => (width = number(other, same ? base + index + 1 + i : 1 + i)))

    // 뒤에 남는 항목은 옮긴 항목의 하위 목록이 된다.
    const tail = moved[moved.length - 1]
    const child = column + width + describe(state, tail).gap
    const joined = sublist(tail)
    const next = joined ? (ordered ? startOf(state, joined) : 1) + itemsOf(joined).length : 1
    items.slice(last + 1).forEach((other, i) => {
      const info = describe(state, other)
      number(other, next + i)
      shift(info.first, info.last, child - info.column)
    })
  } else {
    const joined = sublist(parent)
    const next = joined ? (ordered ? startOf(state, joined) : 1) + itemsOf(joined).length : 1
    let width = 0
    items.forEach((other, i) => {
      if (i < first) width = number(other, start + i)
      else if (i > last) number(other, start + i - moved.length)
    })
    const info = describe(state, parent)
    column = joined ? describe(state, itemsOf(joined)[0]).column : info.column + width + info.gap
    moved.forEach((other, i) => number(other, next + i))
  }

  shift(head.first, describe(state, moved[moved.length - 1]).last, column - head.column)

  const indents: any[] = []
  for (const [n, by] of shifts) {
    const line = doc.line(n)
    const indent = indentation(line.text)
    if (!by || indent.to === line.length) continue
    indents.push({ from: line.from + indent.from, to: line.from + indent.to, insert: ' '.repeat(Math.max(0, indent.width + by)) })
  }

  const changes = state.changes([...indents, ...marks])
  view.dispatch(state.update({ changes, selection: state.selection.map(changes, 1), scrollIntoView: true, userEvent: 'input.indent' }))
  return true
}

export const listKeymap = [
  { key: 'Tab', run: (view: any) => moveItems(view, false), shift: (view: any) => moveItems(view, true) }
]

// 항목이 지워진 목록은 원래 시작 번호부터 남은 항목의 번호를 다시 매긴다.
export const renumberOnDelete = EditorState.transactionFilter.of((tr: any) => {
  if (!tr.docChanged || !tr.isUserEvent('delete')) return tr

  const removed: { from: number; to: number }[] = []
  tr.changes.iterChangedRanges((from: number, to: number) => removed.push({ from, to }))
  const isRemoved = (mark: any) => removed.some((range) => range.from <= mark.from && range.to >= mark.to)

  const changes: any[] = []
  syntax(tr.startState).iterate({
    enter(ref: any) {
      if (ref.name !== 'OrderedList') return
      const marks = itemsOf(ref.node).map((item) => item.getChild('ListMark'))
      if (!marks.some(isRemoved)) return

      let value = startOf(tr.startState, ref.node)
      for (const mark of marks) {
        if (isRemoved(mark)) continue
        const from = tr.changes.mapPos(mark.from, 1)
        const old = tr.startState.doc.sliceString(mark.from, mark.to)
        if (tr.newDoc.sliceString(from, from + old.length) !== old) continue
        const next = `${value++}${old.slice(-1)}`
        if (next !== old) changes.push({ from, to: from + old.length, insert: next })
      }
    }
  })

  return changes.length ? [tr, { changes, sequential: true }] : tr
})
