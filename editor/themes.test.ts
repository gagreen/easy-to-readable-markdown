// @ts-expect-error Orca가 만드는 타입 정의에는 Node 모듈이 없다.
import { readFileSync } from 'node:fs'
import { assert, test } from 'orca/testing'
import { MODE_FIELD, THEME_FIELDS } from './panel'

type Color = number[]

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8')
const css = read('./reader.css')
const settings: { key: string; enum: string[]; enumLabels: string[] }[] = JSON.parse(read('../orca-plugin.json')).contributes.settings

const ACCENTS = ['pink', 'orange', 'yellow', 'green', 'blue', 'purple']
const cssThemes = Array.from(css.matchAll(/^html\S*\[data-(light|dark)-theme='([^']+)'\] \{([^}]+)\}/gm), ([, mode, name, body]) => ({
  mode,
  name,
  colors: Object.fromEntries(
    Array.from(body.matchAll(/--(\w+): #(\w{6});/g), ([, key, hex]) => [key, [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16))])
  ) as Record<string, Color>
}))

const mix = (top: Color, ratio: number, bottom: Color) => top.map((part, index) => part * ratio + bottom[index] * (1 - ratio))

function luminance(color: Color) {
  const [r, g, b] = color.map((part) => (part / 255 <= 0.04045 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: Color, b: Color) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (light + 0.05) / (dark + 0.05)
}

test('테마 선택지가 설정 화면, 읽기 설정 창, CSS에서 일치한다', () => {
  for (const { key, themes } of [MODE_FIELD, ...THEME_FIELDS]) {
    const setting = settings.find((item) => item.key === key)!
    assert.deepEqual(Object.entries(themes), setting.enum.map((value, index) => [value, setting.enumLabels[index]]))
    if (key === 'colorMode') continue

    const named = cssThemes.filter(({ mode }) => `${mode}Theme` === key).map(({ name }) => name)
    assert.deepEqual(['default', ...named], setting.enum)
  }
})

// 섞는 비율은 reader.css의 --muted, --code-bg, .cm-callout과 같아야 한다.
test('모든 테마의 글자 명암비가 4.5:1 이상이다', () => {
  for (const { name, colors } of cssThemes) {
    const { bg, fg, surface } = colors
    const accents = ACCENTS.map((key) => colors[key])
    const backgrounds = [bg, surface, mix(fg, 0.06, bg)]
    const lowest = (texts: Color[], behind: Color[]) => Math.min(...texts.flatMap((text) => behind.map((back) => contrast(text, back))))

    const ratios = [
      lowest([fg], backgrounds),
      lowest([mix(fg, 0.72, bg)], backgrounds),
      Math.min(...accents.map((tone) => lowest([tone], [...backgrounds, mix(tone, 0.09, bg)])))
    ]
    assert.ok(Math.min(...ratios) >= 4.5, `${name}: 본문/보조/강조 ${ratios.map((ratio) => ratio.toFixed(2)).join(' / ')}`)
  }
})
