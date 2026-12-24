import { markLatin } from './latin'

declare const markdownit: (options: object) => any
declare const hljs: any
declare const mermaid: any

export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

const md = markdownit({ html: false, linkify: true, typographer: true })

export function renderTable(source: string): string {
  // 인용문이나 목록 안의 표는 줄마다 `>`나 들여쓰기가 남아 있으면 표로 해석되지 않는다.
  const rows = source.replace(/^[ \t>]+/gm, '')
  return `<div class="table-wrap">${markLatin(md.render(rows).trim())}</div>`
}

function highlight(code: string, lang: string): string {
  if (lang && hljs.getLanguage(lang)) return hljs.highlight(code, { language: lang, ignoreIllegals: true }).value
  return hljs.highlightAuto(code).value
}

export function renderCode(lang: string, code: string): string {
  return (
    `<figure class="code"><figcaption><span>${escapeHtml(lang || 'text')}</span>` +
    `<button type="button" class="copy">Copy</button></figcaption>` +
    `<pre><code class="hljs">${highlight(code, lang)}</code></pre></figure>`
  )
}

export function renderFrontMatter(body: string): string {
  const rows: [string, string][] = []
  for (const line of body.split(/\r?\n/)) {
    const pair = /^([\w.-]+):\s*(.*)$/.exec(line)
    const item = /^\s+-\s+(.*)$/.exec(line)
    if (pair) rows.push([pair[1], pair[2].replace(/^["']|["']$/g, '')])
    else if (item && rows.length) {
      const last = rows[rows.length - 1]
      last[1] = last[1] ? `${last[1]}, ${item[1]}` : item[1]
    }
  }
  const cells = rows.map(([key, value]) => `<dt>${escapeHtml(key)}</dt><dd>${escapeHtml(value)}</dd>`).join('')
  return `<dl class="front-matter">${markLatin(cells)}</dl>`
}

let mermaidReady: Promise<void> | null = null
let mermaidCount = 0
const diagrams = new Map<string, string>()

function loadMermaid(): Promise<void> {
  mermaidReady ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = '../lib/mermaid.tiny.js'
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('mermaid failed to load'))
    document.head.append(script)
  })
  return mermaidReady
}

const DIAGRAM_COLORS = ['--surface', '--bg', '--fg', '--muted']

export function diagramTheme(): string {
  const style = getComputedStyle(document.documentElement)
  return [document.documentElement.className, ...DIAGRAM_COLORS.map((name) => style.getPropertyValue(name).trim())].join('\n')
}

// Mermaid cannot parse color-mix() or oklch(), so the canvas turns each color into an opaque hex.
function hexColors(): string[] {
  const style = getComputedStyle(document.documentElement)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const context = canvas.getContext('2d', { willReadFrequently: true })!

  return DIAGRAM_COLORS.map((name) => {
    for (const layer of ['--bg', name]) {
      context.fillStyle = style.getPropertyValue(layer).trim()
      context.fillRect(0, 0, 1, 1)
    }
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data
    return `#${[r, g, b].map((part) => part.toString(16).padStart(2, '0')).join('')}`
  })
}

function diagramVariables(): Record<string, string> {
  const [surface, node, text, line] = hexColors()
  return {
    background: surface,
    edgeLabelBackground: surface,
    tertiaryColor: surface,
    clusterBkg: surface,
    mainBkg: node,
    actorBkg: node,
    stateBkg: node,
    nodeBorder: line,
    actorBorder: line,
    actorLineColor: line,
    labelBoxBorderColor: line,
    clusterBorder: line,
    lineColor: line,
    arrowheadColor: line,
    signalColor: line,
    textColor: text,
    primaryTextColor: text,
    nodeTextColor: text,
    titleColor: text,
    actorTextColor: text,
    stateLabelColor: text,
    signalTextColor: text
  }
}

export function cachedDiagram(source: string): string | undefined {
  return diagrams.get(`${diagramTheme()}\n${source}`)
}

export async function renderDiagram(source: string): Promise<string> {
  await loadMermaid()
  const key = `${diagramTheme()}\n${source}`
  const cached = diagrams.get(key)
  if (cached) return cached
  const dark = !document.documentElement.classList.contains('light')
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    look: 'classic',
    theme: dark ? 'dark' : 'default',
    themeVariables: diagramVariables()
  })
  try {
    const { svg } = await mermaid.render(`mermaid-${++mermaidCount}`, source)
    diagrams.set(key, svg)
    return svg
  } catch (error) {
    return `<pre class="diagram-error">${escapeHtml(String((error as Error)?.message ?? error))}</pre>`
  }
}
