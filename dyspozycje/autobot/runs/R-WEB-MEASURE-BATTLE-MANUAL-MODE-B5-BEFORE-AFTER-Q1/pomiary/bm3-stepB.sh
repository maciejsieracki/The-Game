#!/bin/bash
# Krok 2: kontrola AUTO (te same sklady i ziarna 1-6), kandydat ed46bfefe i baza 1a571aee1. Poziom max: speedIdx 9, trudnosc 1,05.
SRC="$(cd "$(dirname "$0")" && pwd)"; OUT=/home/user/vb-manr3-out
export HOTSEAT_CHROME_PATH=/usr/bin/google-chrome CHROMIUM_PATH=/usr/bin/google-chrome
export BM_SCEN=0,1 BM_SEEDS=1,2,3,4,5,6 BM_MODES=auto BM_CAP=30 BM_SPEEDIDX=9 BM_DIFF=1.05 BM_SHIM=0 BM_MAX_MS=300000
BM_OUT=$OUT/B-cand-auto.json bash "$SRC/bm3-run.sh" /home/user/vb-manr3-cand/gra cand
BM_OUT=$OUT/B-base-auto.json bash "$SRC/bm3-run.sh" /home/user/vb-manr3-base/gra base
echo STEPB_DONE
