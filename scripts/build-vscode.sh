#!/bin/sh
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
out="$root/vscode/dist"
rm -rf "$out"
mkdir -p "$out/editor"

esbuild() { npx --yes esbuild@0.24.0 "$@" --bundle --minify --legal-comments=none --tsconfig-raw='{}'; }
esbuild "$root/vscode/extension.ts" --platform=node --format=cjs --external:vscode --outfile="$out/extension.js"
esbuild "$root/vscode/webview.ts" --format=esm --target=es2022 --outfile="$out/editor/main.js"

# 편집기가 ../lib와 ../fonts를 찾으므로 화면을 하위 폴더에 둔다.
cp "$root/editor/reader.css" "$root/vscode/vscode.css" "$out/editor/"
cp -R "$root/lib" "$root/fonts" "$root/LICENSE" "$root/THIRD-PARTY-NOTICES.md" "$out/"
