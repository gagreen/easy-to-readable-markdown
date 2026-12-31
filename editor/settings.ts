export type Mode = 'light' | 'dark'

export type Reading = {
  bodyFont: string
  codeFont: string
  fontWeight: number
  lineHeight: number
  letterSpacing: number
  paragraphSpacing: number
  contentWidth: number
  colorMode: 'system' | Mode
  lightTheme: string
  darkTheme: string
}

// 값은 orca-plugin.json의 기본값과 같아야 한다.
export const DEFAULT_READING: Reading = {
  bodyFont: '',
  codeFont: '',
  fontWeight: 400,
  lineHeight: 1.75,
  letterSpacing: -0.01,
  paragraphSpacing: 0.6,
  contentWidth: 760,
  colorMode: 'system',
  lightTheme: 'default',
  darkTheme: 'default'
}

// 저장된 'orca'는 'default'와 같은 뜻이다. Orca는 선택지에 없는 저장값도 그대로 돌려준다.
export function normalizeReading(stored: Reading): Reading {
  const theme = (value: string) => (value === 'orca' ? 'default' : value)

  return { ...stored, lightTheme: theme(stored.lightTheme), darkTheme: theme(stored.darkTheme) }
}

// Orca는 현재 모드의 색만 넘겨주므로, 반대 모드로 고정하면 'default' 대신 GitHub 테마를 쓴다.
export function resolveTheme(reading: Reading, orcaMode: Mode): { mode: Mode; theme: string } {
  const mode = reading.colorMode === 'system' ? orcaMode : reading.colorMode
  const theme = mode === 'light' ? reading.lightTheme : reading.darkTheme

  return { mode, theme: theme === 'default' && mode !== orcaMode ? `github-${mode}` : theme }
}

// 비어 있거나 설치되지 않은 글꼴이면 CSS가 뒤의 기본 글꼴로 넘어간다.
export function fontStack(names: string, fallback: string): string {
  const quoted = names
    .split(',')
    .map((name) => name.replace(/["'\\\n]/g, '').trim())
    .filter(Boolean)
    .map((name) => `"${name}"`)

  return [...quoted, fallback].join(', ')
}

export function readingStyle(reading: Reading): Record<string, string> {
  return {
    '--body': fontStack(reading.bodyFont, 'var(--body-default)'),
    '--mono': fontStack(reading.codeFont, 'var(--mono-default)'),
    '--font-weight': String(reading.fontWeight),
    '--line-height': String(reading.lineHeight),
    '--letter-spacing': `${reading.letterSpacing}em`,
    '--paragraph-spacing': `${reading.paragraphSpacing}em`,
    '--content-width': `${reading.contentWidth}px`
  }
}
