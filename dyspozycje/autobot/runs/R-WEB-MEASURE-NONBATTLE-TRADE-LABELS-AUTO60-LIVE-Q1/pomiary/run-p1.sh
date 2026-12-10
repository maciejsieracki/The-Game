#!/bin/bash
# P1: 60 tur AUTO, ziarna 4242 i 7, baza 12af28608 vs kandydat a761524e7 (istniejacy harness, bez zmian w gra/)
W=/home/user/The-Game/.claude/worktrees/wf_f6653099-bd5-3
OUT=$W/dyspozycje/autobot/runs/R-WEB-MEASURE-NONBATTLE-TRADE-LABELS-AUTO60-LIVE-Q1/pomiary
cd $W/gra
for SEED in 4242 7; do
  for V in base cand; do
    RES=$OUT/p1-$V-$SEED.json
    for TRY in 1 2 3 4; do
      MEAS_TURNS=60 MEAS_SEED=$SEED MEAS_RESULT=$RES MEAS_PROFILE=/home/user/vb-prof-$V-$SEED MEAS_MAX_SEC=480 BUNDLE_DIR=/home/user/vb-$V node tools/measure-ai-trade-offer-frequency.cjs > $OUT/p1-$V-$SEED.try$TRY.log 2>&1
      echo "DONE $V $SEED try$TRY exit=$?"
      if grep -q '"turnsRun": *60' $RES 2>/dev/null; then break; fi
      if ! grep -q 'limit czasu' $RES 2>/dev/null; then break; fi
    done
  done
done
echo ALL_DONE
