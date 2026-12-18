#!/bin/bash
cd ~/workspace/game-dev/sandbox
for c in map2g modverbs-key; do
  echo "=== run7 $c $(date +%H:%M:%S) ===" >> /tmp/audit7.log
  HEADFUL=1 timeout 280 xvfb-run -a -s "-screen 0 1280x800x24" node audit-map4.mjs "$c" > "/tmp/audit7-$c.out" 2>&1
  echo "--- $c exit=$? $(date +%H:%M:%S) ---" >> /tmp/audit7.log
  sleep 3
done
echo "ALL-RUN7-DONE $(date +%H:%M:%S)" >> /tmp/audit7.log
