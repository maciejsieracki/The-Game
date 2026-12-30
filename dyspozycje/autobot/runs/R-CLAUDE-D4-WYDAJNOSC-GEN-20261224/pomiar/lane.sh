#!/usr/bin/env bash
# lane.sh <queue-file>: rows "<kind> <size> <typ> <land> <seed> <name>" run one after another
cd /tmp/claude-0/s/130721666475/scratchpad/wydajnosc-run
while read -r k s t l n name; do [ -n "$k" ] && { [ -s out/web-$k-$name.txt ] || ./webrun.sh $k $s $t $l $n $name; }; done < $1
echo LANE_DONE $1 >> out/lanes.log
