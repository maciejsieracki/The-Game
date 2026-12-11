#!/bin/bash
# Przebieg pelny (sekwencyjnie, jedna przegladarka naraz): kandydat ed46bfefe (shim=0, produkcyjna sciezka B5),
# baza 1a571aee1 (shim=1, obejscie braku doktryny komputera) oraz baza shim=0 (stall; ziarna 1-2).
# Uzycie: nohup bash bm-sweep.sh > /home/user/vb-bmq1-out/sweep.log 2>&1 &
SRC="$(cd "$(dirname "$0")" && pwd)"
OUT=/home/user/vb-bmq1-out
export BM_MODES=move,attack BM_CAP=30 BM_SPEED=8 BM_MAX_MS=240000
export BM_SCEN=0,1
export BM_SEEDS=1,2,3,4,5,6
BM_SHIM=0 BM_OUT=$OUT/cand-shim0.json bash "$SRC/bm-run.sh" /home/user/vb-bmq1-cand/gra cand
BM_SHIM=1 BM_OUT=$OUT/base-shim1.json bash "$SRC/bm-run.sh" /home/user/vb-bmq1-base/gra base
BM_SHIM=0 BM_SEEDS=1,2 BM_OUT=$OUT/base-shim0.json bash "$SRC/bm-run.sh" /home/user/vb-bmq1-base/gra base
echo SWEEP_DONE
