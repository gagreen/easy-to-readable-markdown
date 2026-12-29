import * as vscode from 'vscode'
import { valid, withDefaults, type Setting } from '../editor/schema'
import manifest from '../orca-plugin.json'
import { lineEdit } from './sync'

const VIEW_TYPE = 'easy-to-readable-markdown.editor'
const SETTINGS_KEY = 'settings'
const settings = manifest.contributes.settings as Setting[]

const lf = (document: vscode.TextDocument) => document.getText().replace(/\r\n/g, '\n')

async function applyText(document: vscode.TextDocument, text: string) {
  const { from, to, insert } = lineEdit(lf(document), text)
  const edit = new vscode.WorkspaceEdit()
  const range = new vscode.Range(from.line, from.character, to.line, to.character)
  // 넣는 글의 줄바꿈은 VS Code가 문서의 형식으로 바꾼다.
  edit.replace(document.uri, range, insert)
  return vscode.workspace.applyEdit(edit)
}

function html(webview: vscode.Webview, dist: vscode.Uri) {
  const base = `${webview.asWebviewUri(vscode.Uri.joinPath(dist, 'editor'))}/`
  const source = webview.cspSource
  const policy =
    `default-src 'none'; script-src ${source}; style-src ${source} 'unsafe-inline'; ` +
    `font-src ${source}; img-src ${source} data:; base-uri ${source}; form-action 'none'`

  return `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="utf-8" />
    <meta http-equiv="Content-Security-Policy" content="${policy}" />
    <base href="${base}" />
    <link rel="stylesheet" href="reader.css" />
    <link rel="stylesheet" href="vscode.css" />
    <script src="../lib/markdown-it.min.js"></script>
    <script src="../lib/highlight.min.js"></script>
    <script type="module" src="main.js"></script>
  </head>
  <body>
    <main id="doc" class="doc"></main>
  </body>
</html>`
}

export function activate(context: vscode.ExtensionContext) {
  const dist = vscode.Uri.joinPath(context.extensionUri, 'dist')
  const webviews = new Set<vscode.Webview>()
  const stored = () => context.globalState.get<Record<string, unknown>>(SETTINGS_KEY, {})

  async function setSetting(key: unknown, value: unknown) {
    if (!settings.some((setting) => setting.key === key && valid(setting, value))) return false
    await context.globalState.update(SETTINGS_KEY, { ...stored(), [key as string]: value })
    for (const webview of webviews) webview.postMessage({ type: 'settings', settings: withDefaults(settings, stored()) })
    return true
  }

  function resolve(document: vscode.TextDocument, { webview, onDidDispose }: vscode.WebviewPanel) {
    webview.options = { enableScripts: true, localResourceRoots: [dist] }
    webviews.add(webview)

    const state = () => ({ text: lf(document), version: document.version })
    const changes = vscode.workspace.onDidChangeTextDocument((event) => {
      if (event.document === document) webview.postMessage({ type: 'document', ...state() })
    })

    webview.onDidReceiveMessage(async (message) => {
      if (message.type === 'ready') {
        const readOnly = vscode.workspace.fs.isWritableFileSystem(document.uri.scheme) === false
        webview.postMessage({ type: 'init', ...state(), readOnly, settings: withDefaults(settings, stored()) })
      } else if (message.type === 'edit' && typeof message.text === 'string') {
        const applied = message.version === document.version && (await applyText(document, message.text))
        webview.postMessage({ type: 'synced', ...state(), applied })
      } else if (message.type === 'setSetting') {
        const ok = await setSetting(message.key, message.value)
        webview.postMessage({ type: 'settingResult', id: message.id, ok })
      } else if (message.type === 'openExternal' && /^(https?|mailto):/i.test(String(message.url))) {
        vscode.env.openExternal(vscode.Uri.parse(message.url))
      }
    })

    onDidDispose(() => {
      webviews.delete(webview)
      changes.dispose()
    })
    webview.html = html(webview, dist)
  }

  context.subscriptions.push(
    vscode.window.registerCustomEditorProvider(
      VIEW_TYPE,
      { resolveCustomTextEditor: resolve },
      { webviewOptions: { retainContextWhenHidden: true }, supportsMultipleEditorsPerDocument: true }
    ),
    vscode.commands.registerCommand('easy-to-readable-markdown.reveal', (uri?: vscode.Uri) => {
      const input = vscode.window.tabGroups.activeTabGroup.activeTab?.input
      const target = uri ?? (input instanceof vscode.TabInputCustom ? input.uri : undefined)
      if (target) return vscode.commands.executeCommand('revealFileInOS', target)
    })
  )
}
