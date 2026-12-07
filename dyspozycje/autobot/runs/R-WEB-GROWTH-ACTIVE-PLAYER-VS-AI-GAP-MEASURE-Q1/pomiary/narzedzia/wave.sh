#!/bin/bash
# uzycie: wave.sh <seed1> <seed2> ...   -> dla kazdego ziarna uruchamia B i E_active (4 przebiegi rownolegle przy 2 ziarnach)
G=/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/ga
T=$G/tools
K=$G/kopia/gra-p
mkdir -p $G/out-B $G/out-E
for seed in "$@"; do
  node $T/run3.cjs --pw $K/node_modules --dist $G/dist-B --out $G/out-B --civ egipt --seed $seed --turns 40 --pace normalny --diff hard --upace normalny > $G/out-B/log-$seed.txt 2>&1 &
  node $T/run3.cjs --pw $K/node_modules --dist $G/dist-E --out $G/out-E --civ egipt --seed $seed --turns 40 --pace normalny --diff hard --upace normalny --active 1 --give spichlerz,garncarnia,stolarnia,kamieniarski > $G/out-E/log-$seed.txt 2>&1 &
done
wait
echo WAVE_DONE "$@" > $G/wave-$1.done
