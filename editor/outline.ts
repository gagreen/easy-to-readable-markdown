import { EditorView, ensureSyntaxTree, syntaxTree } from '../lib/codemirror.mjs'
import { frontMatterEnd } from './live'

export type Heading = { level: number; text: string; from: number }

// 목차에는 서식 기호와 링크 주소를 뺀 글자만 보여준다.
function plainText(state: any, node: any): string {
  let text = ''
  let at = node.from
  const skip = (child: any) => {
    const hidden = child.name.endsWith('Mark') || (['URL', 'LinkTitle'].includes(child.name) && ['Link', 'Image'].includes(child.parent.name))
    if (hidden) {
      text += state.doc.sliceString(at, child.from)
      at = child.to
    } else for (let next = child.firstChild; next; next = next.nextSibling) skip(next)
  }
  skip(node)
  return (text + state.doc.sliceString(at, node.to)).replace(/\s+/g, ' ').trim()
}

export function headings(state: any): Heading[] {
  const tree = ensureSyntaxTree(state, state.doc.length, 400) ?? syntaxTree(state)
  const fmEnd = frontMatterEnd(state.doc.sliceString(0, Math.min(state.doc.length, 20000)))
  const found: Heading[] = []
  tree.iterate({
    enter(ref: any) {
      if (fmEnd > 0 && ref.to <= fmEnd) return false
      const match = /^(?:ATX|Setext)Heading(\d)$/.exec(ref.name)
      if (match) found.push({ level: Number(match[1]), text: plainText(state, ref.node), from: ref.from })
    }
  })
  return found
}

export function outlinePanel(view: any) {
  const panel = document.createElement('nav')
  panel.className = 'reading-panel outline-panel'
  panel.popover = 'auto'
  panel.ariaLabel = '목차'

  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = '목차'
  button.popoverTargetElement = panel

  function entry({ level, text, from }: Heading) {
    const item = document.createElement('button')
    item.type = 'button'
    item.textContent = text || '(제목 없음)'
    item.style.paddingLeft = `${level - 1}em`
    item.addEventListener('click', () => {
      panel.hidePopover()
      // 상단 도구에 가리지 않게 여백을 둔다.
      view.dispatch({ effects: EditorView.scrollIntoView(from, { y: 'start', yMargin: 64 }) })
    })
    return item
  }

  panel.addEventListener('beforetoggle', (event) => {
    if ((event as ToggleEvent).newState !== 'open') return
    const items = headings(view.state).map(entry)
    panel.replaceChildren(...(items.length ? items : ['제목이 없습니다.']))
  })

  return { button, panel }
}
