export type Reading = {
  bodyFont: string
  codeFont: string
  lineHeight: number
  letterSpacing: number
  paragraphSpacing: number
  contentWidth: number
  lightTheme: string
  darkTheme: string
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
    '--line-height': String(reading.lineHeight),
    '--letter-spacing': `${reading.letterSpacing}em`,
    '--paragraph-spacing': `${reading.paragraphSpacing}em`,
    '--content-width': `${reading.contentWidth}px`
  }
}
