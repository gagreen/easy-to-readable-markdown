import { tryMerge } from '../editor/merge'

type Format = { bom: boolean; newline: string }
type Decoded = { text: string; format: Format; mixed: boolean }

export type Handle = {
  name: string
  getFile(): Promise<Blob>
  createWritable(): Promise<{ write(data: string): Promise<void>; close(): Promise<void>; abort(): Promise<void> }>
  requestPermission(options: { mode: 'readwrite' }): Promise<string>
}

const BOM = '\ufeff'

export const MARKDOWN_NAME = /\.(md|markdown)$/i

// 저장 창과 내려받기에서 거절되거나 바뀌는 글자를 없앤다.
export function fileName(typed: string): string {
  const name = typed.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').trim().replace(/^\.+/, '')
  if (!name) return '새 문서.md'
  return MARKDOWN_NAME.test(name) ? name : `${name}.md`
}

// UTF-8이 아니면 null을 돌려준다.
export async function read(file: Blob): Promise<Decoded | null> {
  let raw: string
  try {
    raw = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(await file.arrayBuffer())
  } catch (error) {
    if (error instanceof TypeError) return null
    throw error
  }
  // BOM 없는 UTF-16은 영문만 있으면 UTF-8로도 읽히지만 NUL이 섞여 나온다.
  if (raw.includes('\0')) return null

  const bom = raw.startsWith(BOM)
  const counts: Record<string, number> = { '\n': 0, '\r\n': 0, '\r': 0 }
  for (const [newline] of raw.matchAll(/\r\n?|\n/g)) counts[newline]++
  const [newline] = Object.keys(counts).sort((a, b) => counts[b] - counts[a])

  return {
    text: raw.slice(bom ? 1 : 0).replace(/\r\n?/g, '\n'),
    format: { bom, newline },
    mixed: Object.values(counts).filter(Boolean).length > 1
  }
}

export function encode(text: string, { bom, newline }: Format): string {
  return (bom ? BOM : '') + text.replaceAll('\n', newline)
}

async function write(handle: Handle, data: string) {
  const writable = await handle.createWritable()
  try {
    await writable.write(data)
    await writable.close()
  } catch (error) {
    await writable.abort().catch(() => {})
    throw error
  }
}

export type SaveResult = 'saved' | 'merged' | 'denied' | 'conflict' | 'not-utf8'

// text는 편집기의 현재 내용이고, base는 디스크와 마지막으로 맞춘 내용이다.
export class OpenDocument {
  text: string
  base: string
  format: Format

  // show는 밖에서 온 내용을 편집기에 넣는다.
  constructor(
    public name: string,
    public handle: Handle | null,
    opened: Pick<Decoded, 'text' | 'format'>,
    private show: (text: string) => void
  ) {
    this.text = this.base = opened.text
    this.format = opened.format
  }

  get dirty() {
    return this.text !== this.base
  }

  async save(): Promise<SaveResult> {
    const handle = this.handle!
    if ((await handle.requestPermission({ mode: 'readwrite' })) !== 'granted') return 'denied'

    // 이 뒤로 쓰기 전까지는 기다리는 곳이 없어야 그사이 입력한 글자를 빠뜨리지 않는다.
    const disk = await read(await handle.getFile())
    if (!disk) return 'not-utf8'
    const merged = tryMerge(this.base, disk.text, this.text)
    if (merged === null) return 'conflict'

    const outsideChanged = disk.text !== this.base
    this.base = disk.text
    this.format = disk.format
    this.replace(merged)

    if (merged !== disk.text) await write(handle, encode(merged, this.format))
    this.base = merged
    return outsideChanged ? 'merged' : 'saved'
  }

  // 디스크의 내용을 확인하지 않고 편집기의 내용으로 바꾼다.
  async writeTo(handle: Handle) {
    const text = this.text
    await write(handle, encode(text, this.format))
    this.handle = handle
    this.name = handle.name
    this.base = text
  }

  async reload(): Promise<boolean> {
    const disk = await read(await this.handle!.getFile())
    if (!disk) return false

    this.base = disk.text
    this.format = disk.format
    this.replace(disk.text)
    return true
  }

  private replace(text: string) {
    if (text === this.text) return
    this.text = text
    this.show(text)
  }
}
