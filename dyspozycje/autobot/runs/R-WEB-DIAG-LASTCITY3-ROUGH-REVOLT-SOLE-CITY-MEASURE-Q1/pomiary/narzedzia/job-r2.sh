#!/bin/bash
# usage: job.sh LABEL SEED [FORCEPOP] [GARR_TID]
S=/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/lc3r2
cd $S
L=$1; SD=$2
export LABEL=$L BYPASS=1
[ -n "$3" ] && export FORCEPOP="$3"
[ -n "$4" ] && export GARR="$4"
node runner.cjs --pw kopia/node_modules --dist dist --out out --civ egipt --seed $SD --turns 40 --diff hard > out/log-$L-$SD.txt 2>&1
echo "$L $SD exit=$?" >> out/progress.txt
