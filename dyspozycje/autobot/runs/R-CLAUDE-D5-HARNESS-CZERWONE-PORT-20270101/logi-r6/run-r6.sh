#!/bin/bash
# Odtworzenie pinu 07d2fbd72 (ta sama procedura co w logi-r4/README.md) i pomiar ui2d / ui2e-cycles na HEAD tematu.
S=/tmp/claude-0/s/978716030049/scratchpad
R=$S/wt-hcz/dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-CZERWONE-PORT-20270101
L=$R/logi-r6
cd $S/wt-hcz/src-tauri/frontend-v2 || exit 1
start=$(date +%s)
node tools/dom-harness/run-repin-ui2d.mjs --web-dir $S/pin-07d2fbd72 --out $L/ui2d-07d2fbd72.json --tmp-dir $S/hcz-r6-tmp > $L/ui2d-07d2fbd72.out 2>&1
echo "exit=$? wall=$(( $(date +%s) - start ))s" >> $L/ui2d-07d2fbd72.out
start=$(date +%s)
node tools/dom-harness/run-repin-ui2e-cycles.mjs --web-dir $S/pin-07d2fbd72 --json $L/ui2e-cycles-07d2fbd72.json --tmp-dir $S/hcz-r6-tmp > $L/ui2e-cycles-07d2fbd72.out 2>&1
echo "exit=$? wall=$(( $(date +%s) - start ))s" >> $L/ui2e-cycles-07d2fbd72.out
echo DONE > $L/status-r6.txt
