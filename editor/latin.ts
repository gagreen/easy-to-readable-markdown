import { Decoration, EditorView, StateField } from '../lib/codemirror.mjs'

// 태그와 엔티티를 자르지 않도록 <, >, &는 구간에 넣지 않는다.
const LATIN = "[A-Za-zÀ-ɏ](?:[ -%'-;=?-~À-ɏ‘’“”–—…]*[A-Za-z0-9À-ɏ])?"
const LATIN_RUN = new RegExp(LATIN, 'g')
const HTML_TOKEN = new RegExp(`<code>[^]*?</code>|<[^>]*>|&#?\\w+;|(${LATIN})`, 'g')
const HAS_LATIN = /[A-Za-zÀ-ɏ]/
const CJK = /[\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u
const HEADING = /^ {0,3}#{1,6}(\s|$)/

const latinMark = Decoration.mark({ class: 'cm-latin' })
const latinLine = Decoration.line({ class: 'cm-latin-line' })

export function markLatin(html: string): string {
  return html.replace(HTML_TOKEN, (token, latin) => (latin ? `<span class="cm-latin">${latin}</span>` : token))
}

function build(doc: any) {
  const out: any[] = []
  let paragraph: any[] = []

  const endParagraph = () => {
    const text = paragraph.map((line) => line.text).join('\n')
    if (HAS_LATIN.test(text) && !CJK.test(text)) for (const line of paragraph) out.push(latinLine.range(line.from))
    paragraph = []
  }

  for (let n = 1; n <= doc.lines; n++) {
    const line = doc.line(n)
    for (const run of line.text.matchAll(LATIN_RUN)) out.push(latinMark.range(line.from + run.index, line.from + run.index + run[0].length))

    if (!line.text.trim() || HEADING.test(line.text)) endParagraph()
    else paragraph.push(line)
  }
  endParagraph()

  return Decoration.set(out, true)
}

export const latinSpacing = StateField.define<any>({
  create: (state: any) => build(state.doc),
  update: (value: any, tr: any) => (tr.docChanged ? build(tr.state.doc) : value),
  provide: (field: any) => EditorView.decorations.from(field)
})
