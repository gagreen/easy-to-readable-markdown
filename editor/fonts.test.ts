import { assert, test } from 'orca/testing'
import { BODY_FONTS, CODE_FONTS, searchFonts } from './fonts'

const search = (fonts: string[][], query: string) =>
  searchFonts(
    fonts.map((names) => ({ names })),
    query
  ).map(({ names }) => names[0])

test('한글 이름과 영문 이름으로 같은 글꼴을 찾는다', () => {
  assert.deepEqual(search(BODY_FONTS, '나눔명'), ['나눔명조'])
  assert.deepEqual(search(BODY_FONTS, 'nanum myeong'), ['나눔명조'])
})

test('띄어쓰기, 대소문자, 자모 분리 여부를 가리지 않는다', () => {
  assert.deepEqual(search(CODE_FONTS, 'jetbrainsmono'), ['JetBrains Mono'])
  assert.deepEqual(search(BODY_FONTS, '마루부리'.normalize('NFD')), ['마루 부리'])
})

test('빈 검색어는 전체를, 없는 이름은 빈 목록을 돌려준다', () => {
  assert.equal(search(CODE_FONTS, ' ').length, CODE_FONTS.length)
  assert.deepEqual(search(CODE_FONTS, '없는글꼴'), [])
})
