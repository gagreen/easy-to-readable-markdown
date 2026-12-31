import {
  Annotation,
  EditorState,
  EditorView,
  HighlightStyle,
  defaultKeymap,
  drawSelection,
  history,
  historyKeymap,
  indentWithTab,
  keymap,
  markdown,
  markdownKeymap,
  markdownLanguage,
  openSearchPanel,
  runScopeHandlers,
  search,
  searchKeymap,
  syntaxHighlighting,
  tags
} from '../lib/codemirror.mjs'
import { formatKeymap } from './format'
import { listKeymap, renumberOnDelete } from './list'
import { livePreview, refresh } from './live'
import { changedRegion, mergeText } from './merge'
import { outlinePanel } from './outline'
import { readingPanel } from './panel'
import { normalizeReading, readingStyle, resolveTheme, type Mode, type Reading } from './settings'
import { addTableRow } from './table'
import { tableKeymap } from './table-widget'

const ZOOM_KEY = 'reader.zoom'
const ZOOM_MIN = 0.6
const ZOOM_MAX = 2.4
const ZOOM_STEP = 0.1

const fromOrca = Annotation.define<boolean>()

const markdownStyle = HighlightStyle.define([
  { tag: tags.processingInstruction, color: 'var(--muted)' },
  { tag: tags.meta, color: 'var(--muted)' },
  { tag: tags.url, color: 'var(--link)' },
  { tag: tags.contentSeparator, color: 'var(--muted)' }
])

const editorTheme = EditorView.theme({
  '.cm-content': { padding: '0 0 40vh', caretColor: 'var(--fg)' },
  '.cm-line': { padding: '0' },
  '.cm-cursor, .cm-dropCursor': { borderLeft: '2px solid var(--fg)', marginLeft: '-1px' }
})

const searchPhrases = {
  Find: '찾기',
  Replace: '바꾸기',
  next: '다음',
  previous: '이전',
  'match case': '대소문자 구분',
  regexp: '정규식',
  'by word': '단어 단위',
  replace: '바꾸기',
  'replace all': '모두 바꾸기',
  close: '닫기',
  'current match': '현재 결과',
  'on line': '줄',
  'replaced match on line $': '$번째 줄의 결과를 바꿈',
  'replaced $ matches': '$개를 바꿈'
}

// scope가 없는 나머지 키는 다중 선택과 줄 이동용이라 뺀다.
const findKeymap = searchKeymap.filter((binding: any) => binding.scope)

const root = document.getElementById('doc') as HTMLElement
const doc = await orca.document.session<string>({ merge: mergeText })

const view = new EditorView({
  parent: root,
  state: EditorState.create({
    doc: doc.value,
    extensions: [
      history(),
      renumberOnDelete,
      drawSelection(),
      EditorView.lineWrapping,
      markdown({ base: markdownLanguage, addKeymap: false }),
      keymap.of([{ key: 'Enter', run: addTableRow }, ...tableKeymap, ...formatKeymap, ...listKeymap, ...findKeymap, ...markdownKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab]),
      search({ top: true, scrollToMatch: (range: any) => EditorView.scrollIntoView(range, { y: 'center' }) }),
      EditorState.phrases.of(searchPhrases),
      syntaxHighlighting(markdownStyle),
      editorTheme,
      livePreview,
      EditorState.readOnly.of(doc.readOnly),
      EditorView.editable.of(!doc.readOnly),
      EditorView.contentAttributes.of({ spellcheck: 'true', autocorrect: 'off', autocapitalize: 'off' }),
      EditorView.updateListener.of((update: any) => {
        if (update.docChanged && !update.transactions.some((tr: any) => tr.annotation(fromOrca))) {
          doc.change(update.state.doc.toString())
        }
      }),
      EditorView.domEventHandlers({
        mousedown(event: MouseEvent) {
          if (!(event.metaKey || event.ctrlKey)) return false
          const url = (event.target as HTMLElement).closest('[data-url]')?.getAttribute('data-url') ?? ''
          if (!/^(https?|mailto):/i.test(url)) return false
          event.preventDefault()
          orca.shell.openExternal(url)
          return true
        }
      })
    ]
  })
})

doc.onReplace((value: string) => {
  const current = view.state.doc.toString()
  if (value === current) return
  const region = changedRegion(current, value)
  view.dispatch({
    changes: { from: region.start, to: region.baseEnd, insert: value.slice(region.start, region.textEnd) },
    annotations: fromOrca.of(true)
  })
})

let orcaMode: Mode = document.documentElement.classList.contains('light') ? 'light' : 'dark'
let currentReading: Reading | undefined

function applyTheme() {
  if (currentReading) {
    const { mode, theme } = resolveTheme(currentReading, orcaMode)
    const html = document.documentElement
    html.classList.remove('light', 'dark')
    html.classList.add(mode)
    html.dataset[`${mode}Theme`] = theme
  }

  view.dispatch({ effects: refresh.of(null) })
}

// Orca는 이 이벤트를 보내기 직전에 <html>의 모드 클래스를 자기 모드로 되돌린다.
orca.on('theme', ({ colorScheme }) => {
  orcaMode = colorScheme
  applyTheme()
})

function showReading(reading: Reading) {
  for (const [name, value] of Object.entries(readingStyle(reading))) document.documentElement.style.setProperty(name, value)
  view.requestMeasure()
}

const readingSettings = readingPanel(showReading, applySettings)

async function applySettings() {
  const reading = normalizeReading((await orca.settings.get()) as Reading)
  if (readingSettings.busy()) return

  showReading(reading)
  readingSettings.sync(reading)
  currentReading = reading
  applyTheme()
}

orca.settings.onDidChange(applySettings)
await applySettings()

const control = document.createElement('div')
control.className = 'zoom-control'
control.innerHTML =
  '<button type="button" data-zoom="out" aria-label="축소" title="축소 (Cmd/Ctrl+-)">−</button>' +
  '<button type="button" data-zoom="reset" class="zoom-value" aria-label="원래 크기" title="원래 크기 (Cmd/Ctrl+0)">100%</button>' +
  '<button type="button" data-zoom="in" aria-label="확대" title="확대 (Cmd/Ctrl++)">+</button>'
const find = document.createElement('button')
find.type = 'button'
find.textContent = '찾기'
find.title = '찾기 (Cmd/Ctrl+F)'
find.addEventListener('click', () => openSearchPanel(view))
const outline = outlinePanel(view)
control.prepend(outline.button, find, readingSettings.button)
document.body.append(control, readingSettings.panel, outline.panel)
const label = control.querySelector('.zoom-value') as HTMLElement

function readZoom(): number {
  try {
    const saved = Number(localStorage.getItem(ZOOM_KEY))
    return saved >= ZOOM_MIN && saved <= ZOOM_MAX ? saved : 1
  } catch {
    return 1
  }
}

let zoom = readZoom()

function applyZoom(next: number) {
  zoom = Math.round(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, next)) * 100) / 100
  document.documentElement.style.setProperty('--zoom', String(zoom))
  label.textContent = `${Math.round(zoom * 100)}%`
  try {
    localStorage.setItem(ZOOM_KEY, String(zoom))
  } catch {}
  view.requestMeasure()
}

applyZoom(zoom)

control.addEventListener('mousedown', (event) => event.preventDefault())
control.addEventListener('click', (event) => {
  const action = (event.target as HTMLElement).closest('button')?.dataset.zoom
  if (action === 'in') applyZoom(zoom + ZOOM_STEP)
  else if (action === 'out') applyZoom(zoom - ZOOM_STEP)
  else if (action === 'reset') applyZoom(1)
})

window.addEventListener(
  'keydown',
  (event) => {
    if (!(event.metaKey || event.ctrlKey) || event.altKey) return
    if (event.key === '=' || event.key === '+') applyZoom(zoom + ZOOM_STEP)
    else if (event.key === '-' || event.key === '_') applyZoom(zoom - ZOOM_STEP)
    else if (event.key === '0') applyZoom(1)
    else return
    event.preventDefault()
    event.stopPropagation()
  },
  { capture: true }
)

// 본문을 클릭하기 전이나 읽기 전용이면 편집기가 키를 받지 못한다.
window.addEventListener('keydown', (event) => {
  if (!event.defaultPrevented && runScopeHandlers(view, event, 'search-panel')) event.preventDefault()
})

window.addEventListener(
  'wheel',
  (event) => {
    if (!event.ctrlKey) return
    event.preventDefault()
    applyZoom(zoom * Math.exp(-event.deltaY / 300))
  },
  { passive: false }
)
