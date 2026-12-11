#!/bin/bash
# Krok 1 (anomalia): slad ataku gracza, kandydat, ziarna 1-2, move+attack, bez mutacji i z mutacja nofmr. Poziom max: speedIdx 9, trudnosc 1,05.
SRC="$(cd "$(dirname "$0")" && pwd)"; OUT=/home/user/vb-manr3-out
export HOTSEAT_CHROME_PATH=/usr/bin/google-chrome CHROMIUM_PATH=/usr/bin/google-chrome
export BM_SCEN=0 BM_SEEDS=1,2 BM_MODES=move,attack BM_CAP=30 BM_SPEEDIDX=9 BM_DIFF=1.05 BM_SHIM=0 BM_TRACE=1 BM_MAX_MS=300000
BM_MUT= BM_OUT=$OUT/A-cand-plain.json bash "$SRC/bm3-run.sh" /home/user/vb-manr3-cand/gra cand
BM_MUT=nofmr BM_OUT=$OUT/A-cand-nofmr.json bash "$SRC/bm3-run.sh" /home/user/vb-manr3-cand/gra cand
echo STEPA_DONE
