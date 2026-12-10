#!/bin/bash
# Pomiar Q1 r3: base vs v3 (ochrona N) na kopii poza repo. Kontynenty, worldDensity high (entry.ts).
K=${VB_K:?ustaw VB_K na katalog kopii pomiarowej poza repo}
OUT=$K/out
mkdir -p $OUT
: > $OUT/wyniki.jsonl
LOG=$OUT/przebieg.log
: > $LOG
run() {
  local v=$1 s=$2 n=$3 tag=$4
  echo "# start $tag $(date -u +%H:%M:%S) load=$(cut -d' ' -f1-3 /proc/loadavg)" >> $LOG
  local t0=$(date +%s)
  Q_SEED=$s Q_VARIANT=$tag Q_TYP=kontynenty Q_PROT=$n node $K/bundles/$v.cjs >> $OUT/wyniki.jsonl 2>> $LOG
  local rc=$?
  echo "# end $tag rc=$rc wall_s=$(( $(date +%s) - t0 )) load=$(cut -d' ' -f1-3 /proc/loadavg)" >> $LOG
}
for s in 1 2 3 4 5 6; do run base $s 0 base-s$s; done
for s in 1 2 3 4 5 6; do run v3 $s 6 v3N6-s$s; done
for s in 1 2 3 4 5 6; do run v3 $s 0 v3N0-s$s; done
run base 1 0 base-s1-rep2
run base 1 0 base-s1-rep3
run v3 1 6 v3N6-s1-rep2
run v3 1 6 v3N6-s1-rep3
for s in 1 2 3 4 5 6; do run v3 $s 3 v3N3-s$s; done
for s in 1 2 3 4 5 6; do run v3 $s 10 v3N10-s$s; done
echo DONE >> $LOG
