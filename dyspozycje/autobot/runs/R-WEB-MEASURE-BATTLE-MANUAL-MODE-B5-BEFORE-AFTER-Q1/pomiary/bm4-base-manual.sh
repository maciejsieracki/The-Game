#!/bin/bash
# R4 (krok 2 obrony, zarzut 2): baza 1a571aee1 w trybie RECZNYM (rozkaz attack), PRODUKCJA (shim=0), poziom maksymalny
# (speedIdx 9, trudnosc 1,05 symetrycznie), ziarna 1-6, oba sklady (lustro + mieszana). Kopia /home/user/vb-manr4-base/gra.
SRC="$(cd "$(dirname "$0")" && pwd)"; OUT=/home/user/vb-manr4-out
export HOTSEAT_CHROME_PATH=/usr/bin/google-chrome CHROMIUM_PATH=/usr/bin/google-chrome
export BM_SCEN=0,1 BM_SEEDS=1,2,3,4,5,6 BM_MODES=attack BM_CAP=30 BM_SPEEDIDX=9 BM_DIFF=1.05 BM_SHIM=0 BM_MAX_MS=300000
BM_MUT= BM_OUT=$OUT/R4-base-manual-attack-shim0.json bash "$SRC/bm3-run.sh" /home/user/vb-manr4-base/gra base
echo BM4_BASE_DONE
