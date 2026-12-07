#!/bin/bash
# Sekwencyjny pomiar: 3 ziarna x 4 wariantow, Standardowy x Kontynenty, gestosci = high (maksimum)
S=/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/q1
OUT=$S/wyniki.jsonl
: > "$OUT"
for seed in 1 2 3; do
  for v in base k1w3 k1w1 k2b; do
    echo "# start seed=$seed variant=$v $(date -u +%H:%M:%S)" >> "$S/przebieg.log"
    Q1_SEED=$seed Q1_VARIANT=$v node "$S/bundles/$v.cjs" >> "$OUT" 2>> "$S/przebieg.log"
    echo "# end seed=$seed variant=$v rc=$? $(date -u +%H:%M:%S)" >> "$S/przebieg.log"
  done
done
echo DONE >> "$S/przebieg.log"
