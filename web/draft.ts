// 저장하지 않은 문서를 탭마다 따로 브라우저에 남긴다.
export const DRAFT_PREFIX = 'easy-to-readable-markdown.draft.'

export type Draft = { key: string; name: string; text: string; format: { bom: boolean; newline: string }; time: number }

type Store = Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'>

// 저장이 끝난 문서는 지운다. 저장 공간을 쓸 수 없으면 false를 돌려준다.
export function writeDraft(key: string, doc: Omit<Draft, 'key' | 'time'> & { dirty: boolean }, store?: Store): boolean {
  try {
    const target = store ?? localStorage
    if (!doc.dirty) target.removeItem(key)
    else target.setItem(key, JSON.stringify({ name: doc.name, text: doc.text, format: doc.format, time: Date.now() }))
    return true
  } catch {
    return false
  }
}

export function removeDraft(key: string, store?: Store) {
  try {
    ;(store ?? localStorage).removeItem(key)
  } catch {}
}

// 읽을 수 없는 값은 건너뛰고, 최근 것부터 돌려준다.
export function listDrafts(store?: Store): Draft[] {
  const drafts: Draft[] = []
  try {
    const source = store ?? localStorage
    for (let i = 0; i < source.length; i++) {
      const key = source.key(i)!
      if (!key.startsWith(DRAFT_PREFIX)) continue
      try {
        const { name, text, format, time } = JSON.parse(source.getItem(key)!)
        if (typeof name !== 'string' || typeof text !== 'string' || typeof time !== 'number') continue
        if (typeof format?.bom !== 'boolean' || !['\n', '\r\n', '\r'].includes(format.newline)) continue
        drafts.push({ key, name, text, format, time })
      } catch {}
    }
  } catch {}
  return drafts.sort((a, b) => b.time - a.time)
}
