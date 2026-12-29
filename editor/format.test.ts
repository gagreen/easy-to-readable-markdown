import { assert, test } from 'orca/testing'
import { EditorState, markdown, markdownLanguage } from '../lib/codemirror.mjs'
import { formatKeymap } from './format'

// '|'는 커서, 두 개면 선택 영역의 양 끝이다.
function press(key: string, marked: string): string {
  const anchor = marked.indexOf('|')
  const last = marked.lastIndexOf('|')
  const head = last === anchor ? anchor : last - 1
  let state = EditorState.create({
    doc: marked.replaceAll('|', ''),
    selection: { anchor, head },
    extensions: [markdown({ base: markdownLanguage })]
  })

  formatKeymap.find((binding) => binding.key === key)!.run({ state, dispatch: (tr: any) => (state = tr.state) })

  const { from, to } = state.selection.main
  const text = state.doc.toString()
  return text.slice(0, from) + '|' + (from === to ? '' : text.slice(from, to) + '|') + text.slice(to)
}

test('선택 영역에 서식을 넣고 다시 누르면 벗긴다', () => {
  for (const [key, mark] of [['Mod-b', '**'], ['Mod-i', '*'], ['Mod-e', '`']]) {
    const wrapped = press(key, '앞 |글자| 뒤')
    assert.equal(wrapped, `앞 ${mark}|글자|${mark} 뒤`)
    assert.equal(press(key, wrapped), '앞 |글자| 뒤')
  }
})

test('커서만 있으면 빈 표시 쌍을 넣고 다시 누르면 지운다', () => {
  assert.equal(press('Mod-b', '가 |'), '가 **|**')
  assert.equal(press('Mod-b', '가 **|**'), '가 |')
  assert.equal(press('Mod-i', '가 *|*'), '가 |')
  assert.equal(press('Mod-i', '가 **|**'), '가 ***|***')
})

test('겹친 서식은 누른 것만 벗기고, 선택의 양 끝 공백은 밖에 둔다', () => {
  assert.equal(press('Mod-i', '**|글자|**'), '***|글자|***')
  assert.equal(press('Mod-i', '***|글자|***'), '**|글자|**')
  assert.equal(press('Mod-b', '**굵|게**'), '굵|게')
  assert.equal(press('Mod-b', '| 글자 |'), ' **|글자|** ')
  assert.equal(press('Mod-e', '|a`b|'), '``|a`b|``')
})
