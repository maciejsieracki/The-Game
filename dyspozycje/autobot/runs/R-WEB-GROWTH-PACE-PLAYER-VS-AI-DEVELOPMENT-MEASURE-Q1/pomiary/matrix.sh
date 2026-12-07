#!/bin/bash
S=/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad
W=/home/user/The-Game/.claude/worktrees/wf_8100be27-3d9-3
cd $S/growth-b1
for pace in normalny wolny wysoki; do
  for seed in 4242 42 7 123; do
    if [ "$pace" = "normalny" ] && [ "$seed" = "4242" ]; then continue; fi
    timeout 1500 node run.cjs --pw $W/gra/node_modules --dist $S/growth-b1/dist --out $S/growth-b1/out --civ egipt --seed $seed --turns 40 --pace $pace
  done
done
echo MATRIX_DONE
