#!/bin/bash
# Sekwencyjne pomiary: 3 ziarna x 2 powtorzenia x {baza, kandydat}, naprzemiennie w obrebie powtorzenia.
WT=/home/user/The-Game/.claude/worktrees/wf_da69629f-2c0-3
SCR=/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad
R=$WT/dyspozycje/autobot/runs/R-WEB-MAP-GEN-SPEEDUP-LAND80-AND-LARGE-MAPS-Q1/pomiary
export NODE_PATH=$WT/gra/node_modules SCRTMP=$SCR/tm LABEL='Dużo'
for rep in 1 2; do
  for seed in 42 7 123; do
    for ver in base cand; do
      if [ $ver = base ]; then G=$SCR/base/gra; else G=$WT/gra; fi
      OUT=$R/max-$ver-s$seed-r$rep.json
      GRA=$G SEED=$seed OUT=$OUT node $SCR/tm/time-gen.cjs 2>&1 | grep -E "DONE|Error|error" | sed "s/^/$ver r$rep /"
    done
  done
done
echo ALL_DONE
