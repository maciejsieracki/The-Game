#!/usr/bin/env bash
# r1web.sh: m-60-2 in the web, limit 30 min of wall time
cd /tmp/claude-0/s/130721666475/scratchpad/wydajnosc-run
timeout -s KILL 1800 node web-milestones.mjs count Malenki kontynenty 60 2 cases/count-m-60-2.json > out/web-count-m-60-2.txt 2>&1 || echo "NIE_ZMIERZONO rc=$?" >> out/web-count-m-60-2.txt
