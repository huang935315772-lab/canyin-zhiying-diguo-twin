#!/bin/bash
cd ~/workspace/game-dev/sandbox
for c in map2e map2f modverbs-dlv modverbs-sup; do
  echo "=== run6 $c $(date +%H:%M:%S) ===" >> /tmp/audit6.log
  HEADFUL=1 timeout 280 xvfb-run -a -s "-screen 0 1280x800x24" node audit-map4.mjs "$c" > "/tmp/audit6-$c.out" 2>&1
  echo "--- $c exit=$? $(date +%H:%M:%S) ---" >> /tmp/audit6.log
  sleep 3
done
echo "ALL-RUN6-DONE $(date +%H:%M:%S)" >> /tmp/audit6.log
