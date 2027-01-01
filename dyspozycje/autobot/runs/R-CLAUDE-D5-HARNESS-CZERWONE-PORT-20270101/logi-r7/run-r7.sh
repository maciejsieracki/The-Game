#!/bin/bash
# Runda 5: ponowny pomiar ui2b na HEAD tematu (po naprawie komentarza i kontroli liczby scen), pin web 07d2fbd72, dwa przebiegi.
S=/tmp/claude-0/s/978716030049/scratchpad
R=$S/wt-hcz/dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101
L=$R/logi-r7
cd $S/wt-hcz/src-tauri/frontend-v2 || exit 1
for run in 1 2; do
  start=$(date +%s)
  node tools/dom-harness/run-repin-ui2b.mjs --web-dir $S/pin-07d2fbd72 --tmp-dir $S/hcz-r7-tmp > $L/ui2b-07d2fbd72-run$run.out 2>&1
  echo "exit=$? wall=$(( $(date +%s) - start ))s" >> $L/ui2b-07d2fbd72-run$run.out
done
echo DONE > $L/status-r7.txt
