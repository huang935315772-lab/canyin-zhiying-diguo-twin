#!/bin/bash
# 有头+Xvfb 顺序跑剩余分块；每块独立浏览器，stdout 单独文件，log() 追加 /tmp/audit3.log
cd ~/workspace/game-dev/sandbox
for c in map1 map2 stores2 delivery1 delivery2 supply1 supply2 immer1; do
  echo "=== run $c $(date +%H:%M:%S) ===" >> /tmp/audit3.log
  HEADFUL=1 timeout 280 xvfb-run -a -s "-screen 0 1280x800x24" node audit-map3.mjs "$c" > "/tmp/audit3-$c.out" 2>&1
  echo "--- $c exit=$? $(date +%H:%M:%S) ---" >> /tmp/audit3.log
  sleep 3
done
echo "ALL-HEAD-CHUNKS-DONE $(date +%H:%M:%S)" >> /tmp/audit3.log
