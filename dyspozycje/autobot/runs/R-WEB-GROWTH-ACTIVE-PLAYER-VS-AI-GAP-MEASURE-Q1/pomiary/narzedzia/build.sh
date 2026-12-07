#!/bin/bash
# uzycie: build.sh B|E   (w kopii poza repo; zawsze startuje z migawki post2)
G=/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/ga
T=$G/tools
K=$G/kopia
V=$1
cp $G/main.ts.post2 $K/gra-p/src/main.ts || exit 1
cd $K || exit 1
if [ "$V" = "E" ]; then
  python3 -I $T/patch-active.py || exit 1
  python3 -I $T/patch-build.py ctrl || exit 1
fi
cd $K/gra-p || exit 1
timeout 580 npx vite build --outDir $G/dist-$V > $G/build-$V.log 2>&1
echo "BUILD_$V_EXIT $?"
tail -3 $G/build-$V.log
