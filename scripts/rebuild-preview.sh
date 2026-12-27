#!/bin/bash
# 確認用フォルダ（~/Desktop/opoto-preview）を、いまの作業履歴（HEAD）から作り直す。
# Netlify の確認用サイト（検索よけ・解析なし）にそのままアップロードできる形にする。
#   - 解析タグ（Google Analytics）を外し、全ページに noindex, nofollow を付ける
#   - 「いまの肖像」のトップ写真は、公開の許可が出るまで service_work/023 に差し替える
#   - 管理画面・Google 確認ファイル・サイトマップは入れない
#   - _headers（全ページ X-Robots-Tag）、_redirects、robots.txt を書く
# 使い方: bash scripts/rebuild-preview.sh
set -euo pipefail
REPO="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$HOME/Desktop/opoto-preview"
TMP="$(mktemp -d "${TMPDIR:-/tmp}/opoto-preview.XXXXXX")"
WT="$TMP/wt"

git -C "$REPO" worktree add -q --detach "$WT" HEAD
cleanup() { rm -f "$WT/node_modules"; git -C "$REPO" worktree remove --force "$WT" >/dev/null 2>&1 || true; }
trap cleanup EXIT

cd "$WT"
python3 -I - <<'PY'
p = 'src/layouts/Layout.astro'
t = open(p, encoding='utf8').read()
a = '{noindex && <meta name="robots" content="noindex" />}'
assert t.count(a) == 1, 'noindex の行が見つからない'
t = t.replace(a, '<meta name="robots" content="noindex, nofollow" />')
s = t.index('<!-- Google Analytics -->')
e = t.index('</script>', t.index('<script>', s)) + len('</script>')
t = t[:s] + t[e:]
open(p, 'w', encoding='utf8').write(t)
PY
cp src/assets/photos/service_work/023.jpg src/assets/photos/portrait-hero.jpg

ln -s "$REPO/node_modules" node_modules
npm run build 2>&1 | grep -E "error|page\(s\) built" || { echo "組み立てに失敗"; exit 1; }

D="$WT/dist"
rm -rf "$D/admin" "$D"/google*.html "$D"/sitemap*.xml
# public/CONTENTS と /contents/ ページが同じフォルダになるので、名前を小文字にそろえる
if [ -d "$D/CONTENTS" ]; then mv "$D/CONTENTS" "$D/contents_tmp" && mv "$D/contents_tmp" "$D/contents"; fi
printf '/*\n  X-Robots-Tag: noindex, nofollow\n' > "$D/_headers"
printf '/event /workshop/ 301\n/event/ /workshop/ 301!\n' > "$D/_redirects"
printf 'User-agent: *\nAllow: /\n' > "$D/robots.txt"

echo "不要物: $(ls -d "$D/admin" "$D"/google*.html "$D"/sitemap*.xml 2>/dev/null | tr '\n' ' ' || true)"
echo "解析タグ: $(grep -rl 'googletagmanager\|G-SJW36W1JVH' "$D" --include=*.html | wc -l | tr -d ' ') ページ"
echo "noindexなし: $(cd "$D" && for f in $(find . -name index.html); do grep -q 'noindex' "$f" || printf '%s ' "$f"; done)"
python3 -I - "$D" <<'PY'
import os, re, sys
from urllib.parse import unquote
root = sys.argv[1]; bad = set()
for dp, _, fs in os.walk(root):
    for f in fs:
        if not f.endswith('.html'): continue
        for u in re.findall(r'(?:href|src)="(/[^"#?]*)', open(os.path.join(dp, f), encoding='utf8', errors='ignore').read()):
            if u.startswith('//'): continue
            q = os.path.join(root, unquote(u).lstrip('/'))
            if not (os.path.isfile(q) or os.path.isfile(os.path.join(q, 'index.html'))):
                bad.add(u)
print('リンク切れ:', ' '.join(sorted(bad)) if bad else 'なし')
PY

if [ -d "$OUT" ]; then mv "$OUT" "$TMP/opoto-preview-old"; echo "前のフォルダ: $TMP/opoto-preview-old"; fi
cp -R "$D" "$OUT"
echo "入れ替え完了 $(du -sh "$OUT" | cut -f1)"
