import { assert, test } from 'orca/testing'
import manifest from '../orca-plugin.json' with { type: 'json' }
import { withDefaults, type Setting } from './schema'
import { DEFAULT_READING, fontStack, normalizeReading, readingStyle, resolveTheme, type Reading } from './settings'

test('빈 글꼴 이름은 기본 글꼴만 쓴다', () => {
  assert.equal(fontStack('  ', 'sans-serif'), 'sans-serif')
})

test('쉼표로 여러 글꼴을 넣을 수 있고 따옴표는 중복되지 않는다', () => {
  assert.equal(fontStack('"Pretendard", D2Coding,', 'serif'), '"Pretendard", "D2Coding", serif')
})

test('설정값을 CSS 변수로 바꾼다', () => {
  const reading: Reading = {
    bodyFont: '',
    codeFont: 'D2Coding',
    fontWeight: 450,
    lineHeight: 1.75,
    letterSpacing: -0.02,
    paragraphSpacing: 0.8,
    contentWidth: 760,
    colorMode: 'system',
    lightTheme: 'default',
    darkTheme: 'default'
  }

  assert.deepEqual(readingStyle(reading), {
    '--body': 'var(--body-default)',
    '--mono': '"D2Coding", var(--mono-default)',
    '--font-weight': '450',
    '--line-height': '1.75',
    '--letter-spacing': '-0.02em',
    '--paragraph-spacing': '0.8em',
    '--content-width': '760px'
  })
})

test('화면 모드에 따라 모드와 테마를 정한다', () => {
  const reading = { colorMode: 'system', lightTheme: 'sepia', darkTheme: 'default' } as Reading

  assert.deepEqual(resolveTheme(reading, 'light'), { mode: 'light', theme: 'sepia' })
  assert.deepEqual(resolveTheme(reading, 'dark'), { mode: 'dark', theme: 'default' })
  assert.deepEqual(resolveTheme({ ...reading, colorMode: 'light' }, 'dark'), { mode: 'light', theme: 'sepia' })
  assert.deepEqual(resolveTheme({ ...reading, colorMode: 'dark' }, 'dark'), { mode: 'dark', theme: 'default' })
})

test('Orca와 다른 모드로 고정하면 Orca 색 대신 GitHub 테마를 쓴다', () => {
  const reading = { colorMode: 'dark', lightTheme: 'default', darkTheme: 'default' } as Reading

  assert.deepEqual(resolveTheme(reading, 'light'), { mode: 'dark', theme: 'github-dark' })
  assert.deepEqual(resolveTheme({ ...reading, colorMode: 'light' }, 'dark'), { mode: 'light', theme: 'github-light' })
})

test("저장된 'orca'는 'default'로 읽고 이름난 테마는 그대로 둔다", () => {
  const stored = { colorMode: 'light', lightTheme: 'orca', darkTheme: 'nord' } as Reading
  const reading = normalizeReading(stored)

  assert.deepEqual(reading, { colorMode: 'light', lightTheme: 'default', darkTheme: 'nord' })
  assert.deepEqual(resolveTheme(reading, 'dark'), { mode: 'light', theme: 'github-light' })
})

test('되돌리기의 기본값은 매니페스트의 기본값과 같다', () => {
  assert.deepEqual(DEFAULT_READING, withDefaults(manifest.contributes.settings as Setting[], {}))
})
