#!/bin/bash
# build2.sh C : wariant czysty (post2 + setStockpile + bez fixture'ow foundPlayerCity, BEZ patch-build ctrl)
G=/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/ga
cp $G/main.ts.post2 $G/kopia/gra-p/src/main.ts || exit 1
cd $G/kopia || exit 1
python3 -I $G/tools/patch-active.py || exit 1
python3 -I $G/tools/patch-clean.py || exit 1
cp gra-p/src/main.ts $G/main.ts.clean
cd gra-p || exit 1
timeout 580 npx vite build --outDir $G/dist-${1:-C} > $G/build-${1:-C}.log 2>&1
echo BUILD_C_EXIT $?
tail -3 $G/build-C.log
