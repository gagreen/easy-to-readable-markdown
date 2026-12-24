import { assert, test } from 'orca/testing'
import { fontStack, readingStyle, resolveTheme, type Reading } from './settings'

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
    lineHeight: 1.75,
    letterSpacing: -0.02,
    paragraphSpacing: 0.8,
    contentWidth: 760,
    colorMode: 'system',
    lightTheme: 'orca',
    darkTheme: 'orca'
  }

  assert.deepEqual(readingStyle(reading), {
    '--body': 'var(--body-default)',
    '--mono': '"D2Coding", var(--mono-default)',
    '--line-height': '1.75',
    '--letter-spacing': '-0.02em',
    '--paragraph-spacing': '0.8em',
    '--content-width': '760px'
  })
})

test('화면 모드에 따라 모드와 테마를 정한다', () => {
  const reading = { colorMode: 'system', lightTheme: 'sepia', darkTheme: 'orca' } as Reading

  assert.deepEqual(resolveTheme(reading, 'light'), { mode: 'light', theme: 'sepia' })
  assert.deepEqual(resolveTheme(reading, 'dark'), { mode: 'dark', theme: 'orca' })
  assert.deepEqual(resolveTheme({ ...reading, colorMode: 'light' }, 'dark'), { mode: 'light', theme: 'sepia' })
  assert.deepEqual(resolveTheme({ ...reading, colorMode: 'dark' }, 'dark'), { mode: 'dark', theme: 'orca' })
})

test('Orca와 다른 모드로 고정하면 Orca 색 대신 GitHub 테마를 쓴다', () => {
  const reading = { colorMode: 'dark', lightTheme: 'orca', darkTheme: 'orca' } as Reading

  assert.deepEqual(resolveTheme(reading, 'light'), { mode: 'dark', theme: 'github-dark' })
  assert.deepEqual(resolveTheme({ ...reading, colorMode: 'light' }, 'dark'), { mode: 'light', theme: 'github-light' })
})
