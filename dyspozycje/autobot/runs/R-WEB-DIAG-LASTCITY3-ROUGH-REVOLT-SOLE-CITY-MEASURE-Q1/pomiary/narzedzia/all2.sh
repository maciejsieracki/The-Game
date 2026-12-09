#!/bin/bash
cd /tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/lc3q
# czeka az all.sh skonczy (ALLDONE), potem serie "pop wymuszony pozno" (od T20)
until grep -q ALLDONE out/progress.txt 2>/dev/null; do sleep 5; done
{
for sd in 123 42 7 4242; do echo "P5G0L hard $sd 5,20 1"; done
for sd in 123 42 7 4242; do echo "P5G2L hard $sd 5,20"; done
} | xargs -P 3 -L 1 ./job.sh
echo ALLDONE2 >> out/progress.txt
