#!/bin/bash
# Krok 4: wynik calosciowy bitwy recznej: kandydat ed46bfefe (shim=0) vs baza 1a571aee1 (shim=1 -- obejscie), attack, ziarna 1-6, 2 sklady, poziom max.
SRC="$(cd "$(dirname "$0")" && pwd)"; OUT=/home/user/vb-manr3-out
export HOTSEAT_CHROME_PATH=/usr/bin/google-chrome CHROMIUM_PATH=/usr/bin/google-chrome
export BM_SCEN=0,1 BM_SEEDS=1,2,3,4,5,6 BM_MODES=attack BM_CAP=30 BM_SPEEDIDX=9 BM_DIFF=1.05 BM_TRACE=0 BM_MAX_MS=300000
BM_SHIM=0 BM_OUT=$OUT/D-cand-shim0.json bash "$SRC/bm3-run.sh" /home/user/vb-manr3-cand/gra cand
BM_SHIM=1 BM_OUT=$OUT/D-base-shim1.json bash "$SRC/bm3-run.sh" /home/user/vb-manr3-base/gra base
echo STEPD_DONE
