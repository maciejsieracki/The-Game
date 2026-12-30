#!/usr/bin/env bash
# webrun.sh <kind> <size> <typ> <land> <seed> <name>
cd /tmp/claude-0/s/130721666475/scratchpad/wydajnosc-run
timeout -s KILL 1800 node web-one.mjs $1 $2 $3 $4 $5 cases/$1-$6.json > out/web-$1-$6.txt 2>&1 || echo "NIE_ZMIERZONO rc=$?" >> out/web-$1-$6.txt
