#!/bin/bash
# Krok 1d: skutek proponowanej poprawki (mutacja nofmr = regula pelnego ruchu wylaczona dla jednostek gracza w recznym), kandydat, attack, ziarna 1-6, 2 sklady, poziom max.
SRC="$(cd "$(dirname "$0")" && pwd)"; OUT=/home/user/vb-manr3-out
export HOTSEAT_CHROME_PATH=/usr/bin/google-chrome CHROMIUM_PATH=/usr/bin/google-chrome
export BM_SCEN=0,1 BM_SEEDS=1,2,3,4,5,6 BM_MODES=attack BM_CAP=30 BM_SPEEDIDX=9 BM_DIFF=1.05 BM_SHIM=0 BM_TRACE=0 BM_MAX_MS=300000
cp "$SRC/bm3b-entry.ts" "$SRC/bm3-entry.ts"
BM_MUT=nofmr BM_OUT=$OUT/F-cand-nofmr-attack.json bash "$SRC/bm3-run.sh" /home/user/vb-manr3-cand/gra cand
echo STEPF_DONE
