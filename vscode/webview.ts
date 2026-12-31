import { mergeText } from '../editor/merge'
import { createSync } from './sync'

declare function acquireVsCodeApi(): { postMessage(message: object): void }

const host = acquireVsCodeApi()
const html = document.documentElement
const isLight = () => /\bvscode-(light|high-contrast-light)\b/.test(document.body.className)
const systemMode = () => (isLight() ? 'light' : 'dark')

let sync: ReturnType<typeof createSync>
let showInEditor = (_text: string) => {}
let settings: object = {}
const settingsListeners: (() => void)[] = []
const pending = new Map<number, (ok: boolean) => void>()
let requests = 0

function setSetting(key: string, value: unknown) {
  return new Promise<void>((resolve, reject) => {
    const id = ++requests
    pending.set(id, (ok) => (ok ? resolve() : reject(new Error(`invalid setting: ${key}`))))
    host.postMessage({ type: 'setSetting', id, key, value })
  })
}

const openExternal = (url: string) => host.postMessage({ type: 'openExternal', url })

async function start(text: string, version: number, readOnly: boolean) {
  sync = createSync(
    { text, version },
    mergeText,
    (edit) => host.postMessage({ type: 'edit', ...edit }),
    (next) => showInEditor(next)
  )

  // 편집기는 시작할 때 이 클래스를 VS Code의 모드로 읽는다.
  html.classList.add(systemMode())

  Object.assign(globalThis, {
    orca: {
      document: {
        session: async () => ({
          value: sync.value,
          readOnly,
          change: sync.change,
          onReplace(show: (text: string) => void) {
            showInEditor = show
          }
        })
      },
      settings: {
        get: async () => settings,
        set: setSetting,
        onDidChange: (listener: () => void) => settingsListeners.push(listener)
      },
      shell: { openExternal },
      on(_event: 'theme', listener: (theme: { colorScheme: string }) => void) {
        new MutationObserver(() => listener({ colorScheme: systemMode() })).observe(document.body, { attributeFilter: ['class'] })
      }
    }
  })
  await import('../editor/main')

  for (const option of document.querySelectorAll('.reading-panel option[value="default"]')) option.textContent = 'VS Code 따르기'
}

addEventListener('message', ({ data }) => {
  if (data.type === 'init') {
    settings = data.settings
    start(data.text, data.version, data.readOnly)
  } else if (data.type === 'document') sync?.receive(data.text, data.version)
  else if (data.type === 'synced') sync.receive(data.text, data.version, data.applied)
  else if (data.type === 'settings') {
    settings = data.settings
    for (const listener of settingsListeners) listener()
  } else if (data.type === 'settingResult') {
    pending.get(data.id)?.(data.ok)
    pending.delete(data.id)
  }
})

// 편집기가 처리한 단축키를 VS Code가 한 번 더 실행하지 않게 한다. 실행 취소는 편집기의 기록만 쓴다.
document.addEventListener('keydown', (event) => {
  if (!(event.metaKey || event.ctrlKey)) return
  if (event.defaultPrevented || ['z', 'y'].includes(event.key.toLowerCase())) event.stopPropagation()
})

// 표와 다이어그램 안의 링크는 실제 <a>라서, VS Code가 주소를 검사 없이 열지 않게 막는다.
for (const type of ['click', 'auxclick']) {
  document.getElementById('doc')!.addEventListener(
    type,
    (event) => {
      const link = (event.target as Element).closest('a')
      if (!link) return
      event.preventDefault()
      event.stopPropagation()
      openExternal(link.getAttribute('href') ?? link.getAttribute('xlink:href') ?? '')
    },
    { capture: true }
  )
}

host.postMessage({ type: 'ready' })
