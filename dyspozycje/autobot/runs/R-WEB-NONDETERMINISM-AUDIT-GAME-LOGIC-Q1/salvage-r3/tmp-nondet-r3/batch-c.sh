#!/bin/bash
cd /home/user/The-Game/.claude/worktrees/wf_dd3d5837-ded-1/gra
export SAVESTATE_DIST=/tmp/nondet-r3-dist
for S in 123 42; do
  SEED=$S node tools/seed-world-probe.cjs /tmp/nondet-r3/c-worker-s$S warm 3 420 > /tmp/nondet-r3/c-worker-s$S.log 2>&1
  SEED=$S FORCE_MAIN=1 node tools/seed-world-probe.cjs /tmp/nondet-r3/c-main-s$S warm 3 420 > /tmp/nondet-r3/c-main-s$S.log 2>&1
done
echo BATCH_C_DONE > /tmp/nondet-r3/c.done
