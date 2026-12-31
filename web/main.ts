import { resolveTheme } from '../editor/settings'
import sample from '../samples/korean-english.md'
import { DRAFT_PREFIX, listDrafts, removeDraft, writeDraft, type Draft } from './draft'
import { MARKDOWN_NAME, OpenDocument, encode, fileName, read, type Handle } from './file'
import { WEB_THEMES, getSettings, onSettingsChange, setSetting } from './settings'

type PickerWindow = {
  showOpenFilePicker?(options: object): Promise<Handle[]>
  showSaveFilePicker?(options: object): Promise<Handle>
}

const pickers = window as PickerWindow
const FILE_TYPES = { types: [{ description: 'Markdown', accept: { 'text/markdown': ['.md', '.markdown'] } }] }

const html = document.documentElement
const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const start = element('start')
const input = element<HTMLInputElement>('file')
const notice = element('notice')
const rename = element<HTMLInputElement>('rename')

const lightQuery = matchMedia('(prefers-color-scheme: light)')
const systemMode = () => (lightQuery.matches ? 'light' : 'dark')

let current: OpenDocument | undefined
let showInEditor = (_text: string) => {}
let busy = false
let isNew = false
let draftTimer = 0
let draftFailed = false

const draftKey = DRAFT_PREFIX + Date.now().toString(36) + Math.random().toString(36).slice(2)
// 열려 있는 탭의 임시 저장을 다른 탭이 복구 대상으로 보지 않게 잠금을 잡아 둔다.
navigator.locks?.request(draftKey, () => new Promise(() => {}))

function say(message = '', actions: Record<string, () => Promise<void>> = {}) {
  notice.replaceChildren()
  if (!message) return

  const text = document.createElement('p')
  text.textContent = message
  const buttons = Object.entries({ ...actions, 닫기: async () => say() }).map(([label, action]) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    button.addEventListener('click', () => run(action))
    return button
  })
  notice.append(text, ...buttons)
}

// 저장과 불러오기가 겹쳐 실행되지 않게 한다.
async function run(action: () => Promise<void>) {
  if (busy) return
  busy = true
  try {
    await action()
  } catch (error) {
    // 파일 선택 창을 닫은 경우다.
    if ((error as Error).name !== 'AbortError') {
      const reason = `${(error as Error).name}: ${(error as Error).message}`
      if (current) say(`저장하거나 불러오지 못했습니다. 편집한 내용은 그대로 있습니다. (${reason})`, { '다른 이름으로 저장': saveAs })
      else say(`파일을 열지 못했습니다. (${reason})`)
    }
  } finally {
    busy = false
    showState()
  }
}

function showState() {
  if (!current) return
  element('name').textContent = element('name').title = current.name
  // 연 파일의 이름은 원본을 가리키므로, 아직 파일이 없는 새 문서만 고친다.
  element('name').hidden = isNew && !current.handle
  rename.hidden = !element('name').hidden
  if (document.activeElement !== rename) rename.value = current.name
  element('state').textContent = current.dirty ? '저장 안 됨' : current.handle ? '저장됨' : ''
  element('state').classList.toggle('dirty', current.dirty)
  document.title = `${current.dirty ? '● ' : ''}${current.name}`

  clearTimeout(draftTimer)
  draftTimer = setTimeout(keepDraft, 500)
}

function keepDraft() {
  clearTimeout(draftTimer)
  if (!current || writeDraft(draftKey, current)) return true

  if (!draftFailed && !notice.hasChildNodes()) say('브라우저에 임시 저장을 하지 못했습니다. 파일로 저장해 주세요.')
  draftFailed = true
  return false
}

async function showDrafts() {
  const locks = await navigator.locks?.query()
  const inUse = new Set(locks?.held?.map(({ name }) => name))
  const drafts = listDrafts().filter(({ key }) => !inUse.has(key))

  const title = document.createElement('p')
  title.textContent = '저장하지 않은 문서가 있습니다.'
  element('drafts').replaceChildren(...(drafts.length ? [title, ...drafts.map(draftRow)] : []))
}

function draftRow(draft: Draft) {
  const row = document.createElement('div')
  const label = document.createElement('span')
  label.textContent = `${draft.name} · ${new Date(draft.time).toLocaleString('ko-KR')}`

  const restore = document.createElement('button')
  restore.type = 'button'
  restore.textContent = '복구'
  restore.addEventListener('click', () => run(() => restoreDraft(draft.key)))

  const discard = document.createElement('button')
  discard.type = 'button'
  discard.textContent = '삭제'
  discard.addEventListener('click', () => {
    if (!confirm(`"${draft.name}"의 저장하지 않은 내용을 삭제할까요? 되돌릴 수 없습니다.`)) return
    removeDraft(draft.key)
    showDrafts()
  })

  row.append(label, restore, discard)
  return row
}

// 원본을 덮어쓰지 않도록 핸들이 없는 새 문서로 연다.
async function restoreDraft(key: string) {
  const draft = listDrafts().find((item) => item.key === key)
  if (!draft) return showDrafts()

  isNew = true
  const restored = new OpenDocument(draft.name, null, draft, (next) => showInEditor(next))
  restored.base = ''
  await edit(restored)
  if (keepDraft()) removeDraft(key)
}

async function saveAs() {
  if (pickers.showSaveFilePicker) {
    await current!.writeTo(await pickers.showSaveFilePicker({ ...FILE_TYPES, suggestedName: current!.name }))
    return say()
  }

  const link = document.createElement('a')
  // 형식을 text로 알리면 브라우저가 파일 이름에 .txt를 붙일 수 있다.
  const text = current!.text
  link.href = URL.createObjectURL(new Blob([encode(text, current!.format)], { type: 'application/octet-stream' }))
  link.download = current!.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
  // 내려받기를 취소하거나 막아도 페이지는 알 수 없으므로, 확인받기 전에는 저장된 것으로 보지 않는다.
  say('내려받기를 시작했습니다. 원본 파일은 바뀌지 않습니다. 내려받은 파일이 있으면 "저장 확인"을 누르세요.', {
    '저장 확인': async () => {
      current!.base = text
      say()
    }
  })
}

async function overwrite() {
  await current!.writeTo(current!.handle!)
  say()
}

async function reload() {
  if (await current!.reload()) say()
  else say('디스크의 파일이 UTF-8이 아니어서 불러오지 않았습니다.', { '다른 이름으로 저장': saveAs, 덮어쓰기: overwrite })
}

async function save() {
  if (!current!.handle) return saveAs()

  const result = await current!.save()
  if (result === 'saved') say()
  else if (result === 'merged') say('밖에서 바뀐 내용을 합쳐서 저장했습니다.')
  else if (result === 'denied') say('저장 권한이 없어 저장하지 않았습니다. 편집한 내용은 그대로 있습니다.', { '다른 이름으로 저장': saveAs })
  else if (result === 'not-utf8') {
    say('파일이 밖에서 UTF-8이 아닌 형식으로 바뀌어 저장하지 않았습니다.', { '다른 이름으로 저장': saveAs, 덮어쓰기: overwrite })
  } else {
    say('같은 부분이 밖에서도 바뀌어 저장하지 않았습니다. 남길 내용을 고르세요.', {
      '다른 이름으로 저장': saveAs,
      덮어쓰기: overwrite,
      '디스크 내용 불러오기': reload
    })
  }
}

function openExternal(url: string) {
  if (/^(https?|mailto):/i.test(url)) window.open(url, '_blank', 'noopener,noreferrer')
}

async function edit(opened: OpenDocument) {
  current = opened
  start.hidden = true
  element('bar').hidden = element('doc').hidden = false
  showState()

  // 편집기는 시작할 때 이 클래스를 시스템의 모드로 읽는다.
  html.classList.remove('light', 'dark')
  html.classList.add(systemMode())
  Object.assign(globalThis, {
    orca: {
      document: {
        session: async () => ({
          value: opened.text,
          readOnly: false,
          change(text: string) {
            opened.text = text
            showState()
          },
          onReplace(show: (text: string) => void) {
            showInEditor = show
          }
        })
      },
      settings: { get: async () => getSettings(), set: setSetting, onDidChange: onSettingsChange, defaults: WEB_THEMES },
      shell: { openExternal },
      on(_event: 'theme', listener: (theme: { colorScheme: string }) => void) {
        lightQuery.addEventListener('change', () => listener({ colorScheme: systemMode() }))
      }
    }
  })
  await import('../editor/main')
  document.querySelectorAll('.reading-panel option[value="default"]').forEach((option) => option.remove())
}

async function open(file: File, handle: Handle | null) {
  const opened = await read(file)
  if (!opened) return say('UTF-8 파일이 아니어서 열지 않았습니다.')

  say(opened.mixed ? '줄바꿈 형식이 섞인 파일입니다. 저장하면 가장 많이 쓰인 형식으로 통일됩니다.' : '')
  await edit(new OpenDocument(file.name, handle, opened, (text) => showInEditor(text)))
}

element('open').addEventListener('click', () => {
  if (!pickers.showOpenFilePicker) return input.click()
  run(async () => {
    const [handle] = await pickers.showOpenFilePicker!(FILE_TYPES)
    await open((await handle.getFile()) as File, handle)
  })
})
input.addEventListener('change', () => {
  const file = input.files?.[0]
  input.value = ''
  if (file) run(() => open(file, null))
})
function create(name: string, text: string) {
  isNew = true
  return edit(new OpenDocument(name, null, { text, format: { bom: false, newline: '\n' } }, (next) => showInEditor(next)))
}

element('new').addEventListener('click', () =>
  run(async () => {
    await create('새 문서.md', '')
    // 연 파일은 포커스를 주면 첫 줄이 원문 기호로 바뀌므로 새 문서만 바로 입력받는다.
    element('doc').querySelector<HTMLElement>('.cm-content')?.focus()
  })
)
element('sample').addEventListener('click', () => run(() => create('예시 문서.md', sample)))

// 입력하는 중에 저장 단축키를 눌러도 새 이름이 쓰이도록 글자마다 반영한다.
rename.addEventListener('input', () => {
  current!.name = fileName(rename.value)
  showState()
})
rename.addEventListener('blur', () => (rename.value = current!.name))
rename.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.isComposing) rename.blur()
})

const draggingFiles = (event: DragEvent) => !!event.dataTransfer?.types.includes('Files')

addEventListener('dragover', (event) => {
  if (!draggingFiles(event)) return
  event.preventDefault()
  html.classList.toggle('dragging', !current)
})
addEventListener('dragleave', (event) => {
  if (!event.relatedTarget) html.classList.remove('dragging')
})
// 편집기가 놓은 파일의 내용을 본문에 넣기 전에 가로챈다.
addEventListener(
  'drop',
  (event) => {
    html.classList.remove('dragging')
    if (!draggingFiles(event)) return

    const files = Array.from(event.dataTransfer!.files)
    const index = files.findIndex((file) => MARKDOWN_NAME.test(file.name))

    if (current) {
      // Markdown이 아닌 파일을 본문에 놓는 것은 편집기에 맡긴다.
      if (index < 0 && (event.target as Element).closest?.('.cm-content')) return
      event.preventDefault()
      event.stopPropagation()
      if (index >= 0) say('편집 중에는 놓은 파일을 열지 않습니다. "다른 파일 열기"를 눌러 주세요.')
      return
    }

    event.preventDefault()
    if (index < 0) return say('Markdown 파일(.md, .markdown)만 열 수 있습니다.')

    // 핸들은 drop 이벤트를 처리하는 동안에만 요청할 수 있다.
    const item = Array.from(event.dataTransfer!.items).filter(({ kind }) => kind === 'file')[index] as DataTransferItem & {
      getAsFileSystemHandle?(): Promise<Handle | null>
    }
    const handle = item.getAsFileSystemHandle?.().catch(() => null)
    run(async () => open(files[index], (await handle) ?? null))
  },
  { capture: true }
)
element('save').addEventListener('click', () => run(save))

addEventListener(
  'keydown',
  (event) => {
    // 한글 입력 상태의 Safari는 S를 ㄴ으로 알릴 수 있다.
    if (!current || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey || !['s', 'S', 'ㄴ'].includes(event.key)) return
    event.preventDefault()
    if (!event.repeat) run(save)
  },
  { capture: true }
)

// 입력 직후에 탭을 닫아도 남도록 기다리던 임시 저장을 바로 한다.
addEventListener('pagehide', keepDraft)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') keepDraft()
})

addEventListener('beforeunload', (event) => {
  if (current?.dirty) event.preventDefault()
})

// 표와 다이어그램 안의 링크는 실제 <a>라서, 막지 않으면 편집 중인 화면이 그 주소로 바뀐다.
for (const type of ['click', 'auxclick']) {
  element('doc').addEventListener(
    type,
    (event) => {
      const link = (event.target as Element).closest('a')
      if (!link) return
      event.preventDefault()
      openExternal(link.getAttribute('href') ?? link.getAttribute('xlink:href') ?? '')
    },
    { capture: true }
  )
}

const { mode, theme } = resolveTheme(getSettings(), systemMode())
html.classList.add(mode)
html.dataset[`${mode}Theme`] = theme
showDrafts()
