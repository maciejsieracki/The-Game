#!/bin/bash
# Profil po zmianach (kandydat, standardowy, ziarno 42, maksimum) + Duzy (ziarno 42, maksimum): baza i kandydat naprzemiennie.
WT=/home/user/The-Game/.claude/worktrees/wf_da69629f-2c0-3
SCR=/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad
R=$WT/dyspozycje/autobot/runs/R-WEB-MAP-GEN-SPEEDUP-LAND80-AND-LARGE-MAPS-Q1/pomiary
export NODE_PATH=$WT/gra/node_modules SCRTMP=$SCR/tm LABEL='Dużo'
mkdir -p $SCR/tm/prof
GRA=$WT/gra SEED=42 SIZE=standardowy OUT=$SCR/tm/prof/cand-prof.json node --cpu-prof --cpu-prof-dir=$SCR/tm/prof $SCR/tm/time-gen.cjs 2>&1 | grep -E "DONE|rror" | sed "s/^/prof-cand /"
for ver in base cand; do
  if [ $ver = base ]; then G=$SCR/base/gra; else G=$WT/gra; fi
  GRA=$G SEED=42 SIZE=duzy OUT=$R/duzy-$ver-s42-r1.json node $SCR/tm/time-gen.cjs 2>&1 | grep -E "DONE|rror" | sed "s/^/duzy $ver /"
done
echo EXTRA_DONE
