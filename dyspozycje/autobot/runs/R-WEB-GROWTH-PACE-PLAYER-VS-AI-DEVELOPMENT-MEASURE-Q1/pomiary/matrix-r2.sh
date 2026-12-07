#!/bin/bash
S=/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad
R=$S/r2
cd $R
for diff in normal hard; do
  for seed in 42 7 123 4242; do
    timeout 1800 node run.cjs --pw $R/gra/node_modules --dist $R/dist --out $R/out-$diff --civ egipt --seed $seed --turns 40 --pace normalny --diff $diff
    echo "RUN_END $diff $seed rc=$?"
  done
done
echo MATRIX_DONE
