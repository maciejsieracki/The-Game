#!/bin/bash
S=/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/q-inland
OUT=$S/out/wyniki-dump.jsonl
: > "$OUT"
for seed in 1 2 3 4 5 6; do
  for v in rec nodel; do
    Q_DUMP=$S/dump/$v-$seed.json Q_SEED=$seed Q_VARIANT=$v Q_TYP=kontynenty node "$S/bundles/$v.cjs" >> "$OUT" 2>> "$S/out/przebieg-dump.log"
  done
done
echo DONE >> "$S/out/przebieg-dump.log"
