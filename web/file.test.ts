import { assert, test } from 'orca/testing'
import { OpenDocument, encode, fileName, read, type Handle } from './file'
import { parseSettings } from './settings'

const base = '# 제목\n\n첫 문단\n\n둘째 문단\n'

function fakeFile(content: string, permission = 'granted') {
  const disk = { content, failWrite: false, writes: 0, onRead: () => {} }
  const handle: Handle = {
    name: 'a.md',
    async getFile() {
      const file = new Blob([disk.content])
      disk.onRead()
      return file
    },
    async createWritable() {
      let next = ''
      return {
        async write(data) {
          if (disk.failWrite) throw new Error('disk full')
          next = data
        },
        async close() {
          disk.content = next
          disk.writes++
        },
        async abort() {}
      }
    },
    requestPermission: async () => permission
  }
  return { disk, handle }
}

async function openFake(content: string, permission?: string) {
  const { disk, handle } = fakeFile(content, permission)
  const shown: string[] = []
  const doc = new OpenDocument('a.md', handle, (await read(await handle.getFile()))!, (text) => shown.push(text))
  return { disk, doc, shown }
}

test('줄바꿈 형식과 BOM을 유지하고 고친 글자만 바꿔 저장한다', async () => {
  for (const newline of ['\n', '\r\n', '\r']) {
    const original = '\ufeff' + base.replaceAll('\n', newline)
    const { disk, doc } = await openFake(original)
    assert.equal(doc.text, base)

    doc.text = base.replace('첫', '한')
    assert.equal(await doc.save(), 'saved')
    assert.equal(disk.content, original.replace('첫', '한'))
    assert.equal(doc.dirty, false)
  }
})

test('줄바꿈 형식이 섞이면 알리고 많이 쓰인 쪽으로 통일한다', async () => {
  const opened = (await read(new Blob(['a\r\nb\r\nc\nd'])))!

  assert.equal(opened.mixed, true)
  assert.equal(encode(opened.text, opened.format), 'a\r\nb\r\nc\r\nd')
})

test('UTF-8이 아닌 파일은 열지 않는다', async () => {
  assert.equal(await read(new Blob([new Uint8Array([0xc7, 0xd1, 0xb1, 0xdb])])), null)
  assert.equal(await read(new Blob([new Uint8Array([0x61, 0, 0x62, 0])])), null)
})

test('겹치지 않는 외부 변경은 합쳐서 저장하고 편집기에도 넣는다', async () => {
  const { disk, doc, shown } = await openFake(base)
  doc.text = base.replace('첫 문단', '내 문단')
  disk.content = base.replace('둘째 문단', '외부 문단')

  assert.equal(await doc.save(), 'merged')
  assert.equal(disk.content, '# 제목\n\n내 문단\n\n외부 문단\n')
  assert.deepEqual(shown, [disk.content])
})

test('겹치면 어느 쪽도 버리지 않고, 고른 뒤에만 바꾼다', async () => {
  const { disk, doc, shown } = await openFake(base)
  const mine = base.replace('첫 문단', '내부')
  const outside = base.replace('첫 문단', '외부')
  doc.text = mine
  disk.content = outside

  assert.equal(await doc.save(), 'conflict')
  assert.equal(await doc.save(), 'conflict')
  assert.deepEqual([disk.content, doc.text, disk.writes, doc.dirty], [outside, mine, 0, true])

  await doc.reload()
  assert.deepEqual([doc.text, shown.at(-1), doc.dirty], [outside, outside, false])

  doc.text = mine
  await doc.writeTo(doc.handle!)
  assert.deepEqual([disk.content, doc.dirty], [mine, false])
})

test('권한이 없거나 쓰기에 실패하면 변경이 저장 안 됨으로 남는다', async () => {
  const denied = await openFake(base, 'denied')
  denied.doc.text = '내 글'
  assert.equal(await denied.doc.save(), 'denied')
  assert.deepEqual([denied.disk.content, denied.doc.text, denied.doc.dirty], [base, '내 글', true])

  const failed = await openFake(base)
  failed.doc.text = '내 글'
  failed.disk.failWrite = true
  await assert.rejects(() => failed.doc.save())
  assert.deepEqual([failed.disk.content, failed.doc.text, failed.doc.dirty], [base, '내 글', true])
})

test('파일을 읽는 동안 입력한 글자도 저장한다', async () => {
  const { disk, doc } = await openFake(base)
  doc.text = base + '가'
  disk.onRead = () => (doc.text = base + '가나')

  await doc.save()
  assert.equal(disk.content, base + '가나')
})

test('웹의 기본 테마는 GitHub이고 잘못된 저장값은 기본값으로 읽는다', () => {
  const defaults = parseSettings(null)
  assert.deepEqual([defaults.lightTheme, defaults.darkTheme, defaults.contentWidth], ['github-light', 'github-dark', 760])
  assert.deepEqual(parseSettings('깨진 값'), defaults)
  assert.deepEqual(parseSettings('{"lightTheme":"default","lineHeight":99,"darkTheme":"nord"}'), { ...defaults, darkTheme: 'nord' })
})

test('입력한 파일 이름은 쓸 수 없는 글자를 바꾸고 확장자를 붙인다', () => {
  assert.deepEqual(['회의록', ' a/b:c.MD ', '..숨김.markdown', '  '].map(fileName), ['회의록.md', 'a-b-c.MD', '숨김.markdown', '새 문서.md'])
})
