#!/bin/bash
# Krok 1c: bezposredni dowod mechanizmu (attackLog: struckRoundAtEntry == roundNo, fmr, syncDone) - kandydat, ziarna 1-2, move, cap 4; plain vs nofmr.
SRC="$(cd "$(dirname "$0")" && pwd)"; OUT=/home/user/vb-manr3-out
export HOTSEAT_CHROME_PATH=/usr/bin/google-chrome CHROMIUM_PATH=/usr/bin/google-chrome
export BM_SCEN=0 BM_SEEDS=1,2 BM_MODES=move BM_CAP=4 BM_SPEEDIDX=9 BM_DIFF=1.05 BM_SHIM=0 BM_TRACE=1 BM_MAX_MS=200000
cp "$SRC/bm3c-entry.ts" "$SRC/bm3-entry.ts"
BM_MUT= BM_OUT=$OUT/A3-cand-plain.json bash "$SRC/bm3-run.sh" /home/user/vb-manr3-cand/gra cand
BM_MUT=nofmr BM_OUT=$OUT/A3-cand-nofmr.json bash "$SRC/bm3-run.sh" /home/user/vb-manr3-cand/gra cand
echo STEPA3_DONE
