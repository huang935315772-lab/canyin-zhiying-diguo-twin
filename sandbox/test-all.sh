#!/bin/bash
# 一键跑完全部测试：检查/启动 8896、8897 → Vitest 单元测试 → Playwright 冒烟
# 用法：cd ~/workspace/game-dev/sandbox && ./test-all.sh
# 全部通过退出 0，任一失败退出 1。
set -u
cd "$(dirname "$0")"
ROOT="$(pwd)/.."

echo "[test-all] === 1/3 检查服务 ==="
if ! curl -s -o /dev/null --max-time 3 http://127.0.0.1:8896/twin.html; then
  echo "[test-all] 8896 未运行，正在启动 rangeserver..."
  nohup node rangeserver.mjs "$ROOT/ui-framework/prototype" 8896 > /tmp/twin-8896.log 2>&1 &
  sleep 2
fi
if ! curl -s -o /dev/null --max-time 3 http://127.0.0.1:8897/; then
  echo "[test-all] 8897 未运行，正在启动 pmtiles serve..."
  nohup "$ROOT/tools/pmtiles-bin/pmtiles" serve --port=8897 --cors='*' "$ROOT/ui-framework/prototype/assets/maps" > /tmp/twin-8897.log 2>&1 &
  sleep 2
fi
curl -s -o /dev/null --max-time 3 http://127.0.0.1:8896/twin.html && echo "[test-all] 8896 OK" || { echo "[test-all] 8896 启动失败，看 /tmp/twin-8896.log"; exit 1; }
curl -s -o /dev/null --max-time 3 http://127.0.0.1:8897/ && echo "[test-all] 8897 OK" || { echo "[test-all] 8897 启动失败，看 /tmp/twin-8897.log"; exit 1; }

echo "[test-all] === 2/3 单元测试（Vitest + fast-check）==="
npx vitest run
VITEST_RC=$?

echo "[test-all] === 3/3 端到端冒烟（Playwright）==="
node tests/e2e/twin-smoke.mjs
E2E_RC=$?

echo "[test-all] === 汇总 ==="
echo "[test-all] vitest: $VITEST_RC（0=通过）  e2e: $E2E_RC（0=通过）"
if [ "$VITEST_RC" -eq 0 ] && [ "$E2E_RC" -eq 0 ]; then
  echo "[test-all] ✅ 全部通过"
  exit 0
else
  echo "[test-all] ❌ 有失败：先看上方 ❌ 项；单元测试看 tests/unit/<模块>.test.js 对应行，冒烟看 tests/e2e/last-failure-*.png"
  exit 1
fi
