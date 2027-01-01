#!/bin/bash
S=/tmp/claude-0/s/978716030049/scratchpad
cd $S/wt-hcz/src-tauri/frontend-v2 || exit 1
start=$(date +%s)
node tools/dom-harness/run-repin-ui2b.mjs --web-dir $S/pin-07d2fbd72 --out $S/hcz-r4-logi/ui2b-07d2fbd72.json --tmp-dir $S/hcz-r4-tmp > $S/hcz-r4-logi/ui2b-07d2fbd72.out 2>&1
echo "exit=$? wall=$(( $(date +%s) - start ))s" >> $S/hcz-r4-logi/ui2b-07d2fbd72.out
