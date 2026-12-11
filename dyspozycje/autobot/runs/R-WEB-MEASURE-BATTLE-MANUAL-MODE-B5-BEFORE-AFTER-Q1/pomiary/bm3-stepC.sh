#!/bin/bash
# Krok 3: efekt samego B5 w trybie recznym: ebfb05805 (B7 bez B5; strona komputera obejsciem shim=1) vs ce03de1b3 (B7+B5; shim=0).
# Rozkaz gracza: attack (atak na najblizszego wroga). Poziom max: speedIdx 9, trudnosc 1,05. Ziarna 1-6, 2 sklady.
SRC="$(cd "$(dirname "$0")" && pwd)"; OUT=/home/user/vb-manr3-out
export HOTSEAT_CHROME_PATH=/usr/bin/google-chrome CHROMIUM_PATH=/usr/bin/google-chrome
export BM_SCEN=0,1 BM_SEEDS=1,2,3,4,5,6 BM_MODES=attack BM_CAP=30 BM_SPEEDIDX=9 BM_DIFF=1.05 BM_TRACE=0 BM_MAX_MS=300000
BM_SHIM=1 BM_OUT=$OUT/C-b7-noB5-shim1.json bash "$SRC/bm3-run.sh" /home/user/vb-manr3-b7/gra b7
BM_SHIM=0 BM_OUT=$OUT/C-b7-B5-shim0.json bash "$SRC/bm3-run.sh" /home/user/vb-manr3-b7b5/gra b7b5
echo STEPC_DONE
