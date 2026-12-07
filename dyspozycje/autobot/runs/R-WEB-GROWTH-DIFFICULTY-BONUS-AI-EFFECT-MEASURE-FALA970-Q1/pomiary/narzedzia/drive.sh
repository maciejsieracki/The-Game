#!/bin/bash
S=/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/growth
for V in B C; do for D in easy normal hard; do for SEED in 42 7; do
  OUT=$S/out/$V-$D; mkdir -p $OUT
  if [ -f $OUT/run-egipt-$SEED-normalny.json ] && grep -q '"done":true' $OUT/run-egipt-$SEED-normalny.json; then continue; fi
  node $S/kopia/run3.cjs --pw $S/kopia/$V/gra-p/node_modules --dist $S/kopia/$V/dist-$V --out $OUT --civ egipt --seed $SEED --turns 40 --pace normalny --diff $D --upace normalny --chrome /usr/bin/google-chrome > $S/logs/run-$V-$D-$SEED.log 2>&1
  echo "RUN $V $D $SEED rc=$? $(date +%T)" >> $S/logs/progress.log
done; done; done
echo ALLDONE >> $S/logs/progress.log
