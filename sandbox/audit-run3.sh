#!/bin/bash
# 分块顺序跑：每块独立浏览器，最多试 2 次；结果追加 /tmp/audit3.log
cd ~/workspace/game-dev/sandbox
for c in map1 map2 stores1 stores2 delivery1 delivery2 supply1 supply2 immer1; do
  for attempt in 1 2; do
    echo "=== run $c attempt $attempt $(date +%H:%M:%S) ===" >> /tmp/audit3.log
    timeout 240 node audit-map3.mjs "$c" >> /tmp/audit3.log 2>&1
    # 成功判定：日志里本块出现了实质行（非仅异常）
    if grep -A40 "===== chunk $c =====" /tmp/audit3.log | grep -qE "^\[地图\]|^\[门店|^\[配送|^\[供应链|^\[沉浸|^\[点测\]|## "; then
      echo "--- $c OK attempt $attempt ---" >> /tmp/audit3.log
      break
    fi
    echo "--- $c attempt $attempt 无实质结果，重试 ---" >> /tmp/audit3.log
    sleep 5
  done
done
echo "ALL-CHUNKS-DONE $(date +%H:%M:%S)" >> /tmp/audit3.log
