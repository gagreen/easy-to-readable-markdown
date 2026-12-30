#!/bin/sh
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
out="$root/dist/web"
rm -rf "$out"
mkdir -p "$out/editor"

npx --yes esbuild@0.24.0 "$root/web/main.ts" --bundle --format=esm --target=es2022 --minify --legal-comments=none \
  --tsconfig-raw='{}' --loader:.md=text --outfile="$out/editor/main.js"

# 편집기가 ../lib와 ../fonts를 찾으므로 화면을 하위 폴더에 두고 첫 주소에서 넘겨준다.
cp "$root/web/index.html" "$root/web/web.css" "$root/web/logo.svg" "$root/editor/reader.css" "$out/editor/"
cp -R "$root/lib" "$root/fonts" "$root/LICENSE" "$root/THIRD-PARTY-NOTICES.md" "$out/"
echo '<!doctype html><meta charset="utf-8"><title>Easy to Readable Markdown</title><meta http-equiv="refresh" content="0; url=editor/"><a href="editor/">Easy to Readable Markdown</a>' >"$out/index.html"
