#!/usr/bin/env bash
# r1port.sh: LIMIT_CZASU map m-60-2 in the port, one run after another
cd /tmp/claude-0/s/130721666475/scratchpad/wydajnosc-run
n=m-60-2
./gm-port skel/$n.json 2 > out/port-plain-$n.txt 2>&1
WCNT=1 ./gm-instr skel/$n.json 2 > out/port-count-$n.txt 2>&1
PROTO=1 ./gm-instr skel/$n.json 2 > out/port-proto-$n.txt 2>&1
WTIME=1 ./gm-instr cases/phase-m-80-17.json 2 > out/port-time-m-80-17.txt 2>&1
echo done >> out/r1port.done
