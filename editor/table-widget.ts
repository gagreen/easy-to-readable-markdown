import { WidgetType } from '../lib/codemirror.mjs'
import { renderTable } from './render'
import { cellChange, cellSource, tableAtLine } from './table'

interface Editing {
  dom: HTMLElement
  box: HTMLTextAreaElement
  row: number
  column: number
  original: string
  saved: string
}

let editing: Editing | null = null

const sources = new WeakMap<HTMLElement, TableWidget>()

const tableOf = (dom: HTMLElement) => dom.querySelector('table')
const tableNode = (view: any, dom: HTMLElement) => tableAtLine(view.state, view.posAtDOM(dom))

function renderedTable(source: string): HTMLTableElement | null {
  const box = document.createElement('div')
  box.innerHTML = renderTable(source)
  return box.querySelector('table')
}

function write(view: any) {
  if (!editing) return
  const { dom, box, row, column } = editing
  const table = tableNode(view, dom)
  const changes = table && cellChange(view.state, table, row, column, box.value)
  if (!changes) return

  // 문서를 바꾸는 동안 updateDOM이 이 값으로 외부 변경인지 가린다.
  editing.saved = cellSource(box.value)
  view.dispatch({ changes, userEvent: 'input.type' })
}

function finish(view: any) {
  if (!editing) return
  const { dom, row, column } = editing
  editing = null

  const cell = tableOf(dom)?.rows[row]?.cells[column]
  const rendered = renderedTable(sources.get(dom)!.source)?.rows[row]?.cells[column]
  if (cell) cell.innerHTML = rendered?.innerHTML ?? ''
  view.requestMeasure()
}

function leave(view: any, dom: HTMLElement, side: 'before' | 'after') {
  const { doc } = view.state
  const table = tableNode(view, dom)
  const anchor = side === 'before' ? doc.lineAt(table.from).from - 1 : doc.lineAt(table.to).to + 1
  // 표가 문서의 끝이면 커서를 둘 자리가 없다. 표에 붙은 자리에 두면 원문으로 펼쳐진다.
  if (anchor < 0 || anchor > doc.length) return dom.querySelector<HTMLElement>('.table-edit')?.focus()

  view.dispatch({ selection: { anchor }, scrollIntoView: true })
  view.focus()
}

function openSource(view: any, dom: HTMLElement) {
  view.dispatch({ selection: { anchor: tableNode(view, dom).from } })
  view.focus()
}

function onKeydown(view: any, event: KeyboardEvent) {
  if (!editing || event.isComposing || event.keyCode === 229) return
  if (event.metaKey || event.ctrlKey || event.altKey) return
  const { dom, box, row, column, original } = editing
  const rows = tableOf(dom)!.rows
  const columns = rows[0].cells.length

  if (event.key === 'Enter') leave(view, dom, 'after')
  else if (event.key === 'Escape') {
    box.value = original
    write(view)
    leave(view, dom, 'after')
  } else if (event.key === 'Tab') {
    const next = row * columns + column + (event.shiftKey ? -1 : 1)
    if (next < 0) dom.querySelector<HTMLElement>('.table-edit')?.focus()
    else if (next >= rows.length * columns) leave(view, dom, 'after')
    else editCell(view, dom, Math.floor(next / columns), next % columns)
  } else if ((event.key === 'ArrowUp' || event.key === 'ArrowDown') && !event.shiftKey) {
    const up = event.key === 'ArrowUp'
    // 줄바꿈된 셀에서는 커서가 몇 번째 줄인지 알 수 없어, 내용의 맨 앞이나 맨 끝에서만 옮긴다.
    const wrapped = box.clientHeight > parseFloat(getComputedStyle(box).lineHeight) * 1.5
    if (wrapped && box.selectionStart !== (up ? 0 : box.value.length)) return
    const next = row + (up ? -1 : 1)
    if (next < 0) leave(view, dom, 'before')
    else if (next >= rows.length) leave(view, dom, 'after')
    else editCell(view, dom, next, column)
  } else return
  event.preventDefault()
  event.stopPropagation()
}

function editCell(view: any, dom: HTMLElement, row: number, column: number) {
  const cell = tableOf(dom)?.rows[row]?.cells[column]
  if (!cell) return
  const original = sources.get(dom)!.rows[row]?.[column] ?? ''

  const box = document.createElement('textarea')
  box.className = 'cell-input'
  box.rows = 1
  box.value = original
  box.setAttribute('aria-label', `${row + 1}행 ${column + 1}열`)
  box.addEventListener('input', (event) => {
    if (!(event as InputEvent).isComposing) write(view)
  })
  box.addEventListener('compositionend', () => write(view))
  box.addEventListener('keydown', (event) => onKeydown(view, event))
  box.addEventListener('blur', () => {
    // 다른 앱으로 전환한 것이면 돌아왔을 때 이어서 편집한다.
    if (editing?.box === box && document.activeElement !== box) finish(view)
  })

  finish(view)
  cell.replaceChildren(box)
  editing = { dom, box, row, column, original, saved: original }
  box.focus({ preventScroll: true })
  box.setSelectionRange(original.length, original.length)
  box.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  view.requestMeasure()
}

export class TableWidget extends WidgetType {
  readonly kind = 'table'
  constructor(readonly source: string, readonly rows: string[][]) {
    super()
  }
  eq(other: TableWidget) {
    return other.source === this.source
  }
  toDOM(view: any) {
    const dom = document.createElement('div')
    dom.className = 'cm-block cm-block-table'
    dom.innerHTML = renderTable(this.source)
    sources.set(dom, this)

    if (!view.state.readOnly) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'table-edit'
      button.textContent = '표 수정'
      button.addEventListener('click', () => openSource(view, dom))
      dom.prepend(button)
    }
    dom.addEventListener('mousedown', (event) => {
      const target = event.target as HTMLElement
      if (target.closest('.cell-input')) return
      event.preventDefault()
      const cell = target.closest<HTMLTableCellElement>('th, td')
      if (!cell || event.button !== 0 || view.state.readOnly) return
      editCell(view, dom, (cell.parentElement as HTMLTableRowElement).rowIndex, cell.cellIndex)
    })
    return dom
  }
  // 편집 중에 표를 새로 그리면 커서와 한글 조합이 끊기므로 나머지 셀만 고친다.
  updateDOM(dom: HTMLElement) {
    if (editing?.dom !== dom) return false
    const current = tableOf(dom)
    const next = renderedTable(this.source)
    const sameShape = current && next && current.rows.length === next.rows.length && current.rows[0].cells.length === next.rows[0].cells.length
    if (!sameShape || (this.rows[editing.row]?.[editing.column] ?? '') !== editing.saved) {
      editing = null
      return false
    }

    sources.set(dom, this)
    const cells = current.querySelectorAll('th, td')
    next.querySelectorAll('th, td').forEach((cell, i) => {
      if (!cells[i].contains(editing!.box) && cells[i].innerHTML !== cell.innerHTML) cells[i].innerHTML = cell.innerHTML
    })
    return true
  }
}

function enterTable(view: any, key: 'up' | 'down' | 'left' | 'right'): boolean {
  const { state } = view
  const { main, ranges } = state.selection
  if (state.readOnly || ranges.length > 1 || !main.empty) return false

  const forward = key === 'down' || key === 'right'
  const line = state.doc.lineAt(main.head)
  const edge = forward ? line.to : line.from
  if (key === 'left' || key === 'right') {
    if (main.head !== edge) return false
  } else if (view.coordsAtPos(main.head)?.top !== view.coordsAtPos(edge)?.top) return false

  const number = line.number + (forward ? 1 : -1)
  if (number < 1 || number > state.doc.lines) return false
  const table = tableAtLine(state, state.doc.line(number).from)
  if (!table || (main.head >= table.from && main.head <= table.to)) return false

  const start = state.doc.lineAt(table.from).from
  const dom = [...view.contentDOM.querySelectorAll('.cm-block-table')].find((el: any) => view.posAtDOM(el) === start) as HTMLElement | undefined
  if (!dom) return false
  editCell(view, dom, forward ? 0 : tableOf(dom)!.rows.length - 1, 0)
  return true
}

export const tableKeymap = [
  { key: 'ArrowDown', run: (view: any) => enterTable(view, 'down') },
  { key: 'ArrowUp', run: (view: any) => enterTable(view, 'up') },
  { key: 'ArrowRight', run: (view: any) => enterTable(view, 'right') },
  { key: 'ArrowLeft', run: (view: any) => enterTable(view, 'left') }
]
