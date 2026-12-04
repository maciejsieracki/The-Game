#!/bin/bash
cd /home/user/The-Game/.claude/worktrees/wf_dd3d5837-ded-1/gra
OUT=/tmp/nondet-r3/clock
mkdir -p $OUT
for S in 4242 1337; do
  for R in 1 2 3; do
    node tools/nondet-clock-probe.cjs $OUT $S 20 $R > $OUT/log-s$S-r$R.txt 2>&1
  done
done
echo BATCH_A_DONE > /tmp/nondet-r3/a.done
