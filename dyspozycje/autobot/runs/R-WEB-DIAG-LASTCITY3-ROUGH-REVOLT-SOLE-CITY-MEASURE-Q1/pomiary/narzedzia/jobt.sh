#!/bin/bash
S=/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/lc3r2
cd $S
export LABEL=P5G0T BYPASS=1 FORCEPOP=5,6 CLEARG=1 TAX=0,50,50
node runner.cjs --pw kopia/node_modules --dist dist --out out --civ egipt --seed $1 --turns 40 --diff hard > out/log-P5G0T-$1.txt 2>&1
echo "P5G0T $1 exit=$?" >> out/progress.txt
