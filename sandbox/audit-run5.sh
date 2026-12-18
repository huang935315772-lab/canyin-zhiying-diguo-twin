#!/bin/bash
# map4 第 5 批：城市/选址/图钉干净重测 + 两中心模块级
cd ~/workspace/game-dev/sandbox
for c in map2a2 map2b2 map2d delivery5a delivery5b supply4a supply4b; do
  echo "=== run5 $c $(date +%H:%M:%S) ===" >> /tmp/audit5.log
  HEADFUL=1 timeout 280 xvfb-run -a -s "-screen 0 1280x800x24" node audit-map4.mjs "$c" > "/tmp/audit5-$c.out" 2>&1
  echo "--- $c exit=$? $(date +%H:%M:%S) ---" >> /tmp/audit5.log
  sleep 3
done
echo "ALL-RUN5-DONE $(date +%H:%M:%S)" >> /tmp/audit5.log
