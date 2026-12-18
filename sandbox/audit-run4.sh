#!/bin/bash
# map4 补测批：有头+Xvfb，每块独立浏览器
cd ~/workspace/game-dev/sandbox
for c in stores3 delivery3 delivery4 supply3 immer2 map2a map2b map2c; do
  echo "=== run4 $c $(date +%H:%M:%S) ===" >> /tmp/audit4.log
  HEADFUL=1 timeout 280 xvfb-run -a -s "-screen 0 1280x800x24" node audit-map4.mjs "$c" > "/tmp/audit4-$c.out" 2>&1
  echo "--- $c exit=$? $(date +%H:%M:%S) ---" >> /tmp/audit4.log
  sleep 3
done
echo "ALL-RUN4-DONE $(date +%H:%M:%S)" >> /tmp/audit4.log
