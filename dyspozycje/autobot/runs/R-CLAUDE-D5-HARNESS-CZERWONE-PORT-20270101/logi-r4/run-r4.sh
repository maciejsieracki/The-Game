#!/bin/bash
S=/tmp/claude-0/s/978716030049/scratchpad
L=$S/hcz-r4-logi
cd $S/wt-hcz/src-tauri/frontend-v2 || exit 1
H=tools/dom-harness
for h in level1a c4 level2 cycles hud-empire; do
  start=$(date +%s)
  node $H/run-$h.mjs --pin-dir $S/pin-07d2fbd72 --json $L/$h-07d2fbd72.json > $L/$h-07d2fbd72.out 2>&1
  echo "exit=$? wall=$(( $(date +%s) - start ))s" >> $L/$h-07d2fbd72.out
done
echo DONE > $L/status-r4.txt
