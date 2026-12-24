import manifest from '../orca-plugin.json' with { type: 'json' }
import type { Reading } from '../editor/settings'

type Setting = { key: string; type: string; default: string | number; enum?: string[]; minimum?: number; maximum?: number; maxLength?: number }

// GitHub Pages에서는 같은 계정의 다른 사이트와 저장소를 함께 쓴다.
const STORAGE_KEY = 'easy-to-readable-markdown.settings'
const WEB_THEMES: Record<string, string> = { lightTheme: 'github-light', darkTheme: 'github-dark' }

// 웹에는 따라갈 앱의 색이 없다.
const settings = (manifest.contributes.settings as Setting[]).map((setting) =>
  setting.key in WEB_THEMES
    ? { ...setting, default: WEB_THEMES[setting.key], enum: setting.enum!.filter((value) => value !== 'default') }
    : setting
)

function valid(setting: Setting, value: unknown): boolean {
  if (setting.type === 'string') {
    return typeof value === 'string' && value.length <= (setting.maxLength ?? Infinity) && (!setting.enum || setting.enum.includes(value))
  }
  return typeof value === 'number' && value >= setting.minimum! && value <= setting.maximum!
}

export function parseSettings(json: string | null): Reading {
  let stored: Record<string, unknown> = {}
  try {
    stored = JSON.parse(json ?? '{}') ?? {}
  } catch {}

  return Object.fromEntries(
    settings.map((setting) => [setting.key, valid(setting, stored[setting.key]) ? stored[setting.key] : setting.default])
  ) as Reading
}

export function getSettings(): Reading {
  try {
    return parseSettings(localStorage.getItem(STORAGE_KEY))
  } catch {
    return parseSettings(null)
  }
}

export async function setSetting(key: string, value: unknown) {
  if (!settings.some((setting) => setting.key === key && valid(setting, value))) throw new Error(`invalid setting: ${key}`)
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...getSettings(), [key]: value }))
}

export function onSettingsChange(listener: () => void) {
  addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY || event.key === null) listener()
  })
}
