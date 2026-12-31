import { BODY_FONTS, CODE_FONTS, installedFonts, searchFonts, type InstalledFont } from './fonts'
import { DEFAULT_READING, fontStack, type Reading } from './settings'

type FontKey = 'bodyFont' | 'codeFont'
type SpacingKey = 'contentWidth' | 'fontWeight' | 'letterSpacing' | 'lineHeight' | 'paragraphSpacing'
type ThemeKey = 'colorMode' | 'lightTheme' | 'darkTheme'
type Save = (key: ThemeKey | FontKey | SpacingKey, value: string | number) => Promise<void>

// 값과 이름은 orca-plugin.json과 같아야 한다.
export const MODE_FIELD = {
  key: 'colorMode',
  title: '화면 모드',
  themes: { system: '시스템', light: '라이트', dark: '다크' }
} as const

// 값과 이름은 orca-plugin.json과 같아야 한다. 색은 reader.css에 있다.
export const THEME_FIELDS = [
  {
    key: 'lightTheme',
    title: '테마 (라이트 모드)',
    themes: {
      default: 'Orca 따르기',
      'github-light': 'GitHub Light',
      sepia: 'Sepia',
      'solarized-light': 'Solarized Light',
      'catppuccin-latte': 'Catppuccin Latte',
      'gruvbox-light': 'Gruvbox Light',
      'everforest-light': 'Everforest Light',
      'rose-pine-dawn': 'Rosé Pine Dawn',
      'tokyo-night-day': 'Tokyo Night Day'
    }
  },
  {
    key: 'darkTheme',
    title: '테마 (다크 모드)',
    themes: {
      default: 'Orca 따르기',
      'github-dark': 'GitHub Dark',
      nord: 'Nord',
      dracula: 'Dracula',
      'catppuccin-mocha': 'Catppuccin Mocha',
      'gruvbox-dark': 'Gruvbox Dark',
      'everforest-dark': 'Everforest Dark',
      'rose-pine': 'Rosé Pine',
      kanagawa: 'Kanagawa',
      'one-dark': 'One Dark',
      'github-dark-dimmed': 'GitHub Dark Dimmed'
    }
  }
] as const

const FONT_FIELDS = [
  { key: 'bodyFont', title: '본문 글꼴', fonts: BODY_FONTS, fallback: 'var(--body-default)' },
  { key: 'codeFont', title: '코드 글꼴', fonts: CODE_FONTS, fallback: 'var(--mono-default)' }
] as const

// 범위는 orca-plugin.json과 같아야 한다. 벗어난 값은 Orca가 저장을 거부한다.
const SPACING_FIELDS = [
  { key: 'contentWidth', title: '본문 폭', min: 480, max: 1400, step: 20, unit: 'px' },
  { key: 'fontWeight', title: '글자 두께', min: 300, max: 600, step: 50, unit: '' },
  { key: 'letterSpacing', title: '자간', min: -0.05, max: 0.1, step: 0.005, unit: 'em' },
  { key: 'lineHeight', title: '줄 간격', min: 1.2, max: 2.4, step: 0.05, unit: '' },
  { key: 'paragraphSpacing', title: '문단 간격', min: 0.3, max: 1.5, step: 0.1, unit: '' }
] as const

function themeField(field: typeof MODE_FIELD | (typeof THEME_FIELDS)[number], save: Save) {
  const row = document.createElement('div')
  row.className = `reading-theme reading-${field.key}`
  row.innerHTML = `<label for="${field.key}">${field.title}</label><select id="${field.key}" autofocus></select>`
  const select = row.querySelector('select')!
  select.append(...Object.entries(field.themes).map(([value, label]) => new Option(label, value)))
  select.addEventListener('change', () => save(field.key, select.value))

  return {
    row,
    sync(reading: Reading) {
      select.value = reading[field.key]
    }
  }
}

function fontField(field: (typeof FONT_FIELDS)[number], save: Save) {
  const row = document.createElement('div')
  row.className = 'reading-font'
  row.innerHTML =
    `<label for="${field.key}">${field.title}</label>` +
    `<input id="${field.key}" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false"` +
    ` aria-controls="${field.key}-list" placeholder="기본 글꼴" maxlength="200" autocomplete="off" spellcheck="false" />` +
    `<ul id="${field.key}-list" role="listbox" aria-label="${field.title}" hidden></ul>`
  const input = row.querySelector('input')!
  const list = row.querySelector('ul')!

  let installed: InstalledFont[] = []
  let saved = ''
  let values: string[] = []
  let active = 0

  function highlight(next: number) {
    active = next
    for (const [index, option] of Array.from(list.children).entries()) option.setAttribute('aria-selected', String(index === active))
    list.children[active].scrollIntoView({ block: 'nearest' })
    input.setAttribute('aria-activedescendant', list.children[active].id)
  }

  function open(query: string) {
    const typed = query.trim()
    const found = searchFonts(installed, typed)
    const options = found.map(({ family, names }) => ({ value: family, label: names[0] }))
    if (!typed) options.unshift({ value: '', label: '기본 글꼴' })
    else if (!found.some(({ names }) => names.includes(typed))) options.push({ value: typed, label: `"${typed}" 직접 사용` })

    values = options.map((option) => option.value)
    list.replaceChildren(
      ...options.map(({ value, label }, index) => {
        const option = document.createElement('li')
        option.id = `${field.key}-${index}`
        option.role = 'option'
        option.textContent = label
        option.style.fontFamily = fontStack(value, field.fallback)
        return option
      })
    )
    list.hidden = false
    input.setAttribute('aria-expanded', 'true')
    highlight(typed ? 0 : Math.max(0, values.indexOf(saved)))
  }

  function close() {
    list.hidden = true
    input.setAttribute('aria-expanded', 'false')
    input.removeAttribute('aria-activedescendant')
    input.value = saved
  }

  function choose(index: number) {
    saved = values[index]
    close()
    save(field.key, saved)
  }

  input.addEventListener('click', () => {
    if (!list.hidden) return
    input.select()
    open('')
  })
  input.addEventListener('input', () => open(input.value))
  input.addEventListener('blur', close)
  input.addEventListener('keydown', (event) => {
    // 한글 조합을 끝내는 Enter와 방향키는 입력기의 몫이다.
    if (event.isComposing || event.keyCode === 229) return
    const down = event.key === 'ArrowDown'
    if (down || event.key === 'ArrowUp') {
      if (list.hidden) open('')
      else highlight((active + (down ? 1 : -1) + values.length) % values.length)
    } else if (event.key === 'Enter' && !list.hidden) choose(active)
    else if (event.key === 'Escape' && !list.hidden) close()
    else return
    event.preventDefault()
  })
  list.addEventListener('mousedown', (event) => event.preventDefault())
  list.addEventListener('click', (event) => {
    const index = Array.from(list.children).indexOf(event.target as Element)
    if (index >= 0) choose(index)
  })

  return {
    row,
    detect: () => (installed = installedFonts(field.fonts as string[][])),
    sync(reading: Reading) {
      saved = reading[field.key]
      if (list.hidden) input.value = saved
    }
  }
}

function spacingField(field: (typeof SPACING_FIELDS)[number], preview: (key: SpacingKey, value: number) => void, save: Save) {
  const row = document.createElement('div')
  row.className = 'reading-spacing'
  row.innerHTML =
    `<label for="${field.key}">${field.title}</label><output for="${field.key}"></output>` +
    `<input id="${field.key}" type="range" min="${field.min}" max="${field.max}" step="${field.step}" />`
  const input = row.querySelector('input')!
  const output = row.querySelector('output')!

  const show = (value: number) => (output.value = `${value}${field.unit}`)

  input.addEventListener('input', () => {
    show(input.valueAsNumber)
    preview(field.key, input.valueAsNumber)
  })
  input.addEventListener('change', () => save(field.key, input.valueAsNumber))

  return {
    row,
    sync(reading: Reading) {
      input.value = String(reading[field.key])
      show(reading[field.key])
    }
  }
}

// show는 화면에만 반영하고, reload는 저장된 설정을 다시 읽어 화면과 창에 반영한다.
export function readingPanel(show: (reading: Reading) => void, reload: () => Promise<void>) {
  let current: Reading
  let saving = 0

  const panel = document.createElement('div')
  panel.className = 'reading-panel'
  panel.popover = 'auto'
  panel.role = 'dialog'
  panel.ariaLabel = '읽기 설정'
  const error = document.createElement('p')
  error.role = 'alert'

  const save: Save = async (key, value) => {
    saving++
    try {
      await orca.settings.set(key, value)
      error.textContent = ''
    } catch {
      error.textContent = '저장하지 못해 이전 값으로 되돌렸습니다.'
    }
    saving--
    await reload()
  }
  async function reset() {
    // 앱마다 기본 테마가 다르면 그 앱이 settings.defaults로 알려 준다.
    const defaults = { ...DEFAULT_READING, ...(orca.settings as { defaults?: Partial<Reading> }).defaults }
    saving++
    try {
      for (const [key, value] of Object.entries(defaults)) {
        if (current[key as keyof Reading] !== value) await orca.settings.set(key, value)
      }
      error.textContent = ''
    } catch {
      error.textContent = '일부 설정을 되돌리지 못했습니다.'
    }
    saving--
    await reload()
  }
  const preview = (key: SpacingKey, value: number) => {
    current = { ...current, [key]: value }
    show(current)
  }

  const themes = [MODE_FIELD, ...THEME_FIELDS].map((field) => themeField(field, save))
  const fonts = FONT_FIELDS.map((field) => fontField(field, save))
  const spacings = SPACING_FIELDS.map((field) => spacingField(field, preview, save))
  const restore = document.createElement('button')
  restore.type = 'button'
  restore.className = 'reading-reset'
  restore.textContent = '기본값으로 되돌리기'
  restore.addEventListener('click', reset)
  panel.append(...[...themes, ...fonts, ...spacings].map((field) => field.row), restore, error)

  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = '가'
  button.ariaLabel = '읽기 설정'
  button.popoverTargetElement = panel

  panel.addEventListener('beforetoggle', async (event) => {
    if ((event as ToggleEvent).newState !== 'open') return
    error.textContent = ''

    // 내장 글꼴은 불러온 뒤에야 폭을 잴 수 있다.
    await document.fonts.load("16px 'JetBrains Mono'")
    for (const font of fonts) font.detect()
  })

  return {
    button,
    panel,
    // 저장하거나 슬라이더를 끄는 중에 예전 값으로 덮어쓰지 않게 한다.
    busy: () => saving > 0 || panel.querySelector('input[type="range"]:active') !== null,
    sync(reading: Reading) {
      current = reading
      for (const field of [...themes, ...fonts, ...spacings]) field.sync(reading)
    }
  }
}
