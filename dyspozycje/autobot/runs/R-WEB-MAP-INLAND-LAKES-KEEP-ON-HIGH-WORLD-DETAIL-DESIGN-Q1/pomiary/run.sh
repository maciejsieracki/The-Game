#!/bin/bash
# Sekwencyjny pomiar: Standardowy, maksymalna gestosc swiata; 6 ziaren Kontynenty + 1 ziarno Pangea; rec (z zapisem jezior) i nodel (bez usuwania)
S=/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/q-inland
OUT=$S/out/wyniki.jsonl
: > "$OUT"
for seed in 1 2 3 4 5 6; do
  for v in rec nodel; do
    echo "# start seed=$seed v=$v $(date -u +%H:%M:%S)" >> "$S/out/przebieg.log"
    Q_SEED=$seed Q_VARIANT=$v Q_TYP=kontynenty node "$S/bundles/$v.cjs" >> "$OUT" 2>> "$S/out/przebieg.log"
    echo "# end seed=$seed v=$v rc=$? $(date -u +%H:%M:%S)" >> "$S/out/przebieg.log"
  done
done
for v in rec nodel; do
  echo "# start pangea v=$v $(date -u +%H:%M:%S)" >> "$S/out/przebieg.log"
  Q_SEED=1 Q_VARIANT=$v Q_TYP=pangea node "$S/bundles/$v.cjs" >> "$OUT" 2>> "$S/out/przebieg.log"
  echo "# end pangea v=$v rc=$? $(date -u +%H:%M:%S)" >> "$S/out/przebieg.log"
done
echo DONE >> "$S/out/przebieg.log"
