#!/bin/bash
# uzycie: batch2.sh <dist> <out> <upace>
S=${S:-$PWD}
mkdir -p $S/$2
for seed in 42 7 123 4242; do
  ( timeout 2700 node $S/run3.cjs --pw $S/gra-p/node_modules --dist $S/$1 --out $S/$2 --civ egipt --seed $seed --turns 40 --pace normalny --diff normal --upace $3 --give $4 > $S/$2/log-$seed.txt 2>&1 ) &
done
wait
echo BATCH_DONE > $S/$2/DONE
