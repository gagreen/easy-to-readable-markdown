import { assert, test } from 'orca/testing'
import { EditorState, markdown, markdownLanguage } from '../lib/codemirror.mjs'

;(globalThis as any).markdownit = () => ({ render: (source: string) => source })
const { headings } = await import('./outline')

const read = (doc: string) =>
  headings(EditorState.create({ doc, extensions: [markdown({ base: markdownLanguage })] })).map(({ level, text }) => `${level} ${text}`)

test('목차는 제목만 모으고 서식 기호와 링크 주소를 뺀다', () => {
  const doc = '---\ntitle: a\n---\n\n# **굵은** 제목 #\n\n```\n# 코드\n```\n\n## [링크](https://example.com)와 `code`\n\n밑줄 제목\n---\n'
  assert.deepEqual(read(doc), ['1 굵은 제목', '2 링크와 code', '2 밑줄 제목'])
})
