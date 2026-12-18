#!/usr/bin/env bash
# 同步运行时文件到 gh-pages 分支（Pages 源）。用法：scripts/sync-gh-pages.sh
# 硬化口径（v3.97 深查）：
#   - 工作树脏（已跟踪改动或未跟踪文件）直接拒绝：只同步 HEAD 内容，
#     不把未提交的半成品/杂文件推上 Pages。先提交或 stash 再跑。
#   - 本地 gh-pages 先快进到 origin/gh-pages；与远端分叉时拒绝，
#     不强推、不覆盖别人已推的同步提交。
#   - 顶层清单文件/目录缺失报错退出，不静默跳过（漏文件=线上缺件）。
#   - 排除 *.log、sandbox/tests、node_modules 与其它 .gitignore 杂项，
#     并用 --delete-excluded 把 gh-pages 上已有的 tests/log 一并清掉。
#   - 同步后校验 twin.html 与源 md5 一致、且无 tests/log 混入，才提交推送。
#   - trap 清理临时 worktree，失败/中断也不留 .ghpages-wt.* 残骸。
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT=$PWD

# 1) 工作树必须干净（ignored 文件由下方 rsync 排除项兜底）
if [ -n "$(git status --porcelain)" ]; then
  echo "[fail] 工作树不干净，拒绝同步（只同步 HEAD 内容，先提交或 stash）：" >&2
  git status --short >&2
  exit 1
fi
MAIN_HEAD=$(git rev-parse --short HEAD)
MAIN_BRANCH=$(git branch --show-current)
[ -n "$MAIN_BRANCH" ] || MAIN_BRANCH=detached

# 2) 运行时清单：顶层文件 + 目录，缺一报错（与 main 逐一对齐，
#    排除归档/设计/仓库大文件）
TOP_FILES=(.nojekyll assets.js audio.js china.js city2d.js city3d.js
  cityreal.js data.js deskscene.js desktop.html hq3d.js immersive.js
  index.html landmarks.js live3d.js mobile-sections.js mobile-shell.js
  mobile.html scenemode.js twin.html)
TOP_DIRS=(assets vendor)
missing=0
for f in "${TOP_FILES[@]}"; do
  [ -f "$f" ] || { echo "[fail] 顶层清单文件缺失：$f" >&2; missing=1; }
done
for d in "${TOP_DIRS[@]}"; do
  [ -d "$d" ] || { echo "[fail] 顶层清单目录缺失：$d" >&2; missing=1; }
done
[ "$missing" -eq 0 ] || exit 1

# 3) 拉远端并把本地 gh-pages 快进到 origin/gh-pages
git fetch origin main --quiet
if ! git fetch origin gh-pages --quiet 2>/dev/null; then
  echo "[warn] origin 上还没有 gh-pages 分支，本次推送将新建" >&2
fi
if git worktree list --porcelain | grep -qx 'branch refs/heads/gh-pages'; then
  echo "[fail] gh-pages 已被其它 worktree 检出，先移除该 worktree 再同步" >&2
  exit 1
fi
have_local=0; have_origin=0
git show-ref --verify --quiet refs/heads/gh-pages && have_local=1
git show-ref --verify --quiet refs/remotes/origin/gh-pages && have_origin=1
orphan=0
if [ "$have_local" -eq 1 ] && [ "$have_origin" -eq 1 ]; then
  if git merge-base --is-ancestor gh-pages origin/gh-pages; then
    git branch -f gh-pages origin/gh-pages >/dev/null
  elif git merge-base --is-ancestor origin/gh-pages gh-pages; then
    echo "[ok] 本地 gh-pages 领先 origin（有未推送同步提交），保留本地"
  else
    echo "[fail] 本地 gh-pages 与 origin/gh-pages 已分叉，拒绝同步（先人工对齐）" >&2
    exit 1
  fi
elif [ "$have_local" -eq 0 ] && [ "$have_origin" -eq 1 ]; then
  git branch gh-pages origin/gh-pages >/dev/null
elif [ "$have_local" -eq 0 ] && [ "$have_origin" -eq 0 ]; then
  orphan=1
fi

# 4) 临时 worktree + trap 清理（成功/失败/中断都清）
WT=$(mktemp -d "$ROOT/.ghpages-wt.XXXXXX")
cleanup() {
  cd "$ROOT" 2>/dev/null || true
  git worktree remove --force "$WT" 2>/dev/null || rm -rf "$WT"
  git worktree prune 2>/dev/null || true
}
trap cleanup EXIT
if [ "$orphan" -eq 1 ]; then
  git worktree add -q --orphan -b gh-pages "$WT" >/dev/null
else
  git worktree add -q --force "$WT" gh-pages >/dev/null
fi

# 5) 同步运行时文件（排除 log/tests/node_modules/ignored 杂项，
#    --delete-excluded 清掉 gh-pages 上历史混入的 tests 与 log）
for f in "${TOP_FILES[@]}"; do
  cp "$ROOT/$f" "$WT/$f"
done
find "$WT" -maxdepth 1 -name '*.log' -type f -delete
RSYNC_EXCLUDES=(--exclude node_modules --exclude '*.log'
  --exclude coverage --exclude desktop-shots --exclude .DS_Store)
for d in assets vendor; do
  rsync -a --delete --delete-excluded "${RSYNC_EXCLUDES[@]}" \
    "$ROOT/$d/" "$WT/$d/"
done
# sandbox/ 不进 gh-pages，只留 twin.html 直接引用的 portraits.js
rm -rf "$WT/sandbox"
mkdir -p "$WT/sandbox"
cp "$ROOT/sandbox/portraits.js" "$WT/sandbox/portraits.js"

# 6) 同步后校验：twin.html md5 与源一致，且无 tests/log 混入
src_md5=$(md5sum "$ROOT/twin.html" | awk '{print $1}')
dst_md5=$(md5sum "$WT/twin.html" | awk '{print $1}')
if [ "$src_md5" != "$dst_md5" ]; then
  echo "[fail] twin.html md5 不一致：源 $src_md5 != gh-pages $dst_md5，拒绝推送" >&2
  exit 1
fi
cd "$WT"
git add -A
# 拒绝软链接：upload-pages-artifact 遇软链接直接失败（v4.42 教训）
if [ -n "$(git ls-files -s | awk '$1==120000')" ]; then
  echo "[fail] gh-pages 含软链接，拒绝推送：" >&2
  git ls-files -s | awk '$1==120000 {print $4}' >&2
  exit 1
fi
if git ls-files | grep -qE '(^sandbox/tests/|\.log$)'; then
  echo "[fail] gh-pages 仍含 sandbox/tests 或 *.log，拒绝推送：" >&2
  git ls-files | grep -E '(^sandbox/tests/|\.log$)' | head -20 >&2
  exit 1
fi

# 7) 提交推送（无变化则跳过）
if git diff --cached --quiet; then
  echo "[ok] gh-pages 已是最新（twin.html md5 $src_md5）"
else
  git commit -m "sync runtime from $MAIN_BRANCH $MAIN_HEAD" >/dev/null
  # 从仓库根推送：相对路径 remote 在 worktree 子目录里会解析错位
  git -C "$ROOT" push origin gh-pages
  echo "[ok] gh-pages 已同步推送（twin.html md5 $src_md5）"
fi
