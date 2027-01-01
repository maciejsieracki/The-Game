#!/bin/bash
# Pomiary K1 pozostałych harnessów: obecny pin (edb8fb56 dla run-*, 86d510c66 dla ui2*) i 07d2fbd72
set -u
S=/tmp/claude-0/s/978716030049/scratchpad
L=$1
cd $2
H=tools/dom-harness
T=$S/hcz-r3-tmp
for h in c4 level2 hud-empire cycles; do
  node $H/run-$h.mjs --pin-dir $S/pin-edb8fb56 --json $L/$h-edb8fb56.json > $L/$h-edb8fb56.out 2>&1; echo "exit=$?" >> $L/$h-edb8fb56.out
done
for w in 86d510c 07d2fbd72; do
  node $H/run-repin-ui2b.mjs --web-dir $S/pin-$w --out $L/ui2b-$w.json --tmp-dir $T > $L/ui2b-$w.out 2>&1; echo "exit=$?" >> $L/ui2b-$w.out
  node $H/run-repin-ui2d.mjs --web-dir $S/pin-$w --out $L/ui2d-$w.json --tmp-dir $T > $L/ui2d-$w.out 2>&1; echo "exit=$?" >> $L/ui2d-$w.out
  node $H/run-repin-ui2e-cycles.mjs --web-dir $S/pin-$w --json $L/ui2e-cycles-$w.json --tmp-dir $T > $L/ui2e-cycles-$w.out 2>&1; echo "exit=$?" >> $L/ui2e-cycles-$w.out
done
echo DONE-B > $L/status-B.txt
