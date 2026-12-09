#!/bin/bash
# usage: job.sh LABEL DIFF SEED [FORCEPOP] [CLEARG]
cd /tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/lc3q
L=$1; D=$2; SD=$3
if [ "$L" = "K0bH" ] || [ "$L" = "P5G2L" ]; then echo "$L $SD $D SKIPPED" >> out/progress.txt; exit 0; fi
export LABEL=$L BYPASS=1
[ -n "$4" ] && export FORCEPOP="$4"
[ -n "$5" ] && export CLEARG=1
node narz/runner.cjs --pw kopia/node_modules --dist dist --out out --civ egipt --seed $SD --turns 40 --diff $D > out/log-$L-$SD-$D.txt 2>&1
echo "$L $SD $D exit=$?" >> out/progress.txt
