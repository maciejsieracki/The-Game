#!/bin/bash
# Uruchomienie pomiarów rundy 3 (cwd: src-tauri/frontend-v2 worktree tematu)
set -u
S=/tmp/claude-0/s/978716030049/scratchpad
L=$1
cd $2
H=tools/dom-harness
node $H/zz-probe-level1a.mjs --pin-dir $S/pin-edb8fb56 --json $L/probe-level1a-edb8fb56.json > $L/probe-level1a-edb8fb56.out 2> $L/probe-level1a-edb8fb56.err; echo "exit=$?" >> $L/probe-level1a-edb8fb56.err
node $H/zz-probe-level1a.mjs --pin-dir $S/pin-07d2fbd72 --json $L/probe-level1a-07d2fbd72.json > $L/probe-level1a-07d2fbd72.out 2> $L/probe-level1a-07d2fbd72.err; echo "exit=$?" >> $L/probe-level1a-07d2fbd72.err
node $H/run-level1a.mjs --pin-dir $S/pin-edb8fb56 --json $L/level1a-edb8fb56.json > $L/level1a-edb8fb56.out 2>&1; echo "exit=$?" >> $L/level1a-edb8fb56.out
node $H/run-level1a.mjs --pin-dir $S/pin-07d2fbd72 --json $L/level1a-07d2fbd72.json > $L/level1a-07d2fbd72.out 2>&1; echo "exit=$?" >> $L/level1a-07d2fbd72.out
echo DONE-L1 > $L/status-L1.txt
