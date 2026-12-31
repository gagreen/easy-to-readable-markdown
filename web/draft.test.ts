import { assert, test } from 'orca/testing'
import { DRAFT_PREFIX, listDrafts, removeDraft, writeDraft } from './draft'

function fakeStore() {
  const values = new Map<string, string>()
  return {
    get length() {
      return values.size
    },
    key: (i: number) => [...values.keys()][i] ?? null,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key)
  }
}

const doc = { name: 'a.md', text: '내 글', format: { bom: true, newline: '\r\n' }, dirty: true }

test('저장하지 않은 문서만 남기고 저장하면 지운다', () => {
  const store = fakeStore()
  const key = `${DRAFT_PREFIX}1`

  assert.equal(writeDraft(key, doc, store), true)
  const [{ time, ...draft }] = listDrafts(store)
  assert.deepEqual(draft, { key, name: 'a.md', text: '내 글', format: doc.format })

  writeDraft(key, { ...doc, dirty: false }, store)
  assert.deepEqual(listDrafts(store), [])
})

test('깨진 값과 다른 키는 건너뛰고, 쓰지 못하면 알린다', () => {
  const store = fakeStore()
  store.setItem(`${DRAFT_PREFIX}broken`, '{')
  store.setItem(`${DRAFT_PREFIX}odd`, '{"name":1}')
  store.setItem('other', '{}')
  assert.deepEqual(listDrafts(store), [])

  store.setItem = () => {
    throw new Error('quota')
  }
  assert.equal(writeDraft(`${DRAFT_PREFIX}1`, doc, store), false)
  removeDraft('other', store)
  assert.equal(store.getItem('other'), null)
})
