export type Setting = {
  key: string
  type: string
  default: string | number
  enum?: string[]
  minimum?: number
  maximum?: number
  maxLength?: number
}

export function valid(setting: Setting, value: unknown): boolean {
  if (setting.type === 'string') {
    return typeof value === 'string' && value.length <= (setting.maxLength ?? Infinity) && (!setting.enum || setting.enum.includes(value))
  }
  return typeof value === 'number' && value >= setting.minimum! && value <= setting.maximum!
}

// 저장값이 없거나 허용 범위를 벗어나면 기본값을 쓴다.
export function withDefaults(settings: Setting[], stored: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    settings.map((setting) => [setting.key, valid(setting, stored[setting.key]) ? stored[setting.key] : setting.default])
  )
}
