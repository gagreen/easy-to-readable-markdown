import { assert, test } from 'orca/testing'
import { orderedLabel } from './list'

test('단계마다 다른 글자로 표시하고 4단계부터 반복한다', () => {
  assert.equal([0, 1, 2, 3, 4].map((depth) => orderedLabel(2, depth)).join(' '), '2 b ii 2 b')
  assert.equal(orderedLabel(27, 1), 'aa')
  assert.equal(orderedLabel(14, 2), 'xiv')
})
