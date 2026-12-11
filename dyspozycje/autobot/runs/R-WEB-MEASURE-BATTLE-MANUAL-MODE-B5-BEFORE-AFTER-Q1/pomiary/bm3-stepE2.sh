#!/bin/bash
# Krok 3c (ziarna 4-6): B7 BEZ B5 w produkcyjnej sciezce (shim=0): komputer w bitwie recznej bez obejscia (stan "PRZED" B5). attack, ziarna 1-3, 2 sklady, poziom max.
SRC="$(cd "$(dirname "$0")" && pwd)"; OUT=/home/user/vb-manr3-out
export HOTSEAT_CHROME_PATH=/usr/bin/google-chrome CHROMIUM_PATH=/usr/bin/google-chrome
export BM_SCEN=0,1 BM_SEEDS=4,5,6 BM_MODES=attack BM_CAP=30 BM_SPEEDIDX=9 BM_DIFF=1.05 BM_TRACE=0 BM_MAX_MS=200000
cp "$SRC/bm3b-entry.ts" "$SRC/bm3-entry.ts"
BM_SHIM=0 BM_OUT=$OUT/E2-b7-noB5-shim0-s456.json bash "$SRC/bm3-run.sh" /home/user/vb-manr3-b7/gra b7
echo STEPE2_DONE
