#!/bin/bash
# Po zakonczeniu macierzy ponawia przebieg normal seed 7 (blokada dyplomacji w T12, poprawka harnessu R2).
R=/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/r2
while ! grep -q MATRIX_DONE $R/matrix.log; do sleep 15; done
cd $R
timeout 1800 node run.cjs --pw $R/gra/node_modules --dist $R/dist --out $R/out-normal --civ egipt --seed 7 --turns 40 --pace normalny --diff normal
echo "RERUN_END normal 7 rc=$?"
echo RERUN_DONE
