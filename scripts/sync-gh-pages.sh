#!/usr/bin/env bash
# 同步运行时文件到 gh-pages 分支（Pages 源）。用法：scripts/sync-gh-pages.sh
set -euo pipefail
cd "$(dirname "$0")/.."
git fetch origin gh-pages main --quiet || true
WT=$(mktemp -d "$PWD/.ghpages-wt.XXXXXX")
git worktree add --force "$WT" gh-pages >/dev/null 2>&1 || git worktree add --force -b gh-pages "$WT" origin/gh-pages
# 运行时文件清单：与 main 逐一对齐（排除归档/设计/仓库大文件）
for f in .nojekyll assets.js audio.js china.js city2d.js city3d.js cityreal.js data.js deskscene.js desktop.html hq3d.js immersive.js index.html landmarks.js live3d.js mobile-sections.js mobile-shell.js mobile.html scenemode.js twin.html; do
  [ -f "$f" ] && cp "$f" "$WT/$f"
done
for d in assets sandbox vendor; do
  if [ -d "$d" ]; then rsync -a --delete --exclude node_modules "$d/" "$WT/$d/"; fi
done
cd "$WT"
git add -A
if git diff --cached --quiet; then echo "[ok] gh-pages 已是最新"; else
  git commit -m "sync runtime from main $(git -C "$OLDPWD" rev-parse --short HEAD)" >/dev/null
  git push origin gh-pages
  echo "[ok] gh-pages 已同步推送"
fi
cd "$OLDPWD"
git worktree remove --force "$WT"
