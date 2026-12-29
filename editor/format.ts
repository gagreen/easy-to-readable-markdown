import { ensureSyntaxTree, syntaxTree } from '../lib/codemirror.mjs'

const FORMATS = {
  bold: { mark: '**', node: 'StrongEmphasis', child: 'EmphasisMark' },
  italic: { mark: '*', node: 'Emphasis', child: 'EmphasisMark' },
  code: { mark: '`', node: 'InlineCode', child: 'CodeMark' }
}

function enclosing(state: any, name: string, from: number, to: number): any {
  const tree = ensureSyntaxTree(state, state.doc.length, 400) ?? syntaxTree(state)
  for (const side of [1, -1]) {
    for (let node = tree.resolveInner(from, side); node; node = node.parent) {
      // 커서만 있을 때는 서식 바로 바깥을 안쪽으로 치지 않는다.
      const inside = from === to ? node.from < from && to < node.to : node.from <= from && to <= node.to
      if (node.name === name && inside) return node
    }
  }
  return null
}

// shortcut: 여러 문단이나 목록 항목에 걸친 선택은 서식으로 보이지 않는다. 필요해지면 줄마다 감싼다.
function toggle(kind: keyof typeof FORMATS) {
  const { mark, node: name, child } = FORMATS[kind]

  return ({ state, dispatch }: any): boolean => {
    if (state.readOnly) return false
    let { from, to } = state.selection.main
    const apply = (changes: any, selection?: any) => {
      dispatch(state.update({ changes, selection, scrollIntoView: true, userEvent: 'input' }))
      return true
    }

    const node = enclosing(state, name, from, to)
    if (node) return apply(node.getChildren(child).map((m: any) => ({ from: m.from, to: m.to })))

    if (from === to) {
      // 빈 표시 쌍은 문법으로 잡히지 않아 글자로 확인한다. `**|**`의 별표는 기울임 쌍이 아니다.
      const before = state.sliceDoc(Math.max(0, from - 3), from)
      const paired = before.endsWith(mark) && state.sliceDoc(from, from + mark.length) === mark
      if (paired && (kind !== 'italic' || /\*+$/.exec(before)![0].length % 2 === 1)) {
        return apply({ from: from - mark.length, to: from + mark.length }, { anchor: from - mark.length })
      }
      return apply({ from, insert: mark + mark }, { anchor: from + mark.length })
    }

    // 표시 안쪽에 공백이 있으면 서식으로 해석되지 않는다.
    const text = state.sliceDoc(from, to)
    from += text.length - text.trimStart().length
    to -= text.length - text.trimEnd().length
    if (from >= to) return true

    let open = mark
    let close = mark
    if (kind === 'code') {
      const inner = state.sliceDoc(from, to)
      const fence = '`'.repeat(1 + Math.max(0, ...(inner.match(/`+/g) ?? []).map((run: string) => run.length)))
      const pad = inner.startsWith('`') || inner.endsWith('`') ? ' ' : ''
      open = fence + pad
      close = pad + fence
    }
    return apply(
      [{ from, insert: open }, { from: to, insert: close }],
      { anchor: from + open.length, head: to + open.length }
    )
  }
}

export const formatKeymap = [
  { key: 'Mod-b', run: toggle('bold') },
  { key: 'Mod-i', run: toggle('italic') },
  { key: 'Mod-e', run: toggle('code') }
]
