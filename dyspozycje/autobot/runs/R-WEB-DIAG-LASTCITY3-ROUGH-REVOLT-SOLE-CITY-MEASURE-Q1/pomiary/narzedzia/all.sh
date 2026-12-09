#!/bin/bash
cd /tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/lc3q
{
for sd in 123 42 7 4242; do echo "P5G0 hard $sd 5,6 1"; done
for sd in 123 42 7 4242; do echo "P5G2 hard $sd 5,6"; done
for sd in 123 42 7 4242; do echo "K0bN normal $sd"; done
for sd in 123 42 7 4242; do echo "K0bH hard $sd"; done
} | xargs -P 3 -L 1 ./job.sh
echo ALLDONE >> out/progress.txt
