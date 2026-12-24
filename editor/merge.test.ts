import { assert, mockEditorHost, test } from 'orca/testing'
import { mergeText, tryMerge } from './merge'

const base = '# 제목\n\n첫 문단\n\n둘째 문단\n'

test('서로 다른 부분의 변경은 둘 다 남긴다', () => {
  const mine = base.replace('첫 문단', '내가 고친 문단')
  const outside = base.replace('둘째 문단', '밖에서 고친 문단')

  assert.equal(mergeText(base, outside, mine), '# 제목\n\n내가 고친 문단\n\n밖에서 고친 문단\n')
})

test('같은 부분을 함께 고치면 외부 변경이 남는다', () => {
  const outside = base.replace('첫 문단', '외부')
  const mine = base.replace('첫 문단', '내부')

  assert.equal(mergeText(base, outside, mine), outside)
  assert.equal(tryMerge(base, outside, mine), null)
})

test('저장 전에 들어온 외부 변경을 합쳐서 보낸다', async () => {
  const host = mockEditorHost({ text: base })
  const doc = await (globalThis as any).orca.document.session({ merge: mergeText })

  doc.change(base.replace('첫 문단', '한 글자 고침'))
  host.replace(base.replace('둘째 문단', '외부 문단'))
  await host.flush()

  assert.equal(host.text, '# 제목\n\n한 글자 고침\n\n외부 문단\n')
  doc.dispose()
  host.dispose()
})
