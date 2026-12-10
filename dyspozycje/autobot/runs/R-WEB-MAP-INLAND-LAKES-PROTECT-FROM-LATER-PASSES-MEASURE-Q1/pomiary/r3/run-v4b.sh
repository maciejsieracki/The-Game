#!/bin/bash
K=${VB_K:?ustaw VB_K na katalog kopii pomiarowej poza repo}
OUT=$K/out
LOG=$OUT/przebieg-v4b.log
: > $LOG
Q_SEED=1 Q_VARIANT=v4N6-s1-rep2 Q_TYP=kontynenty Q_PROT=6 node $K/bundles/v4.cjs >> $OUT/wyniki.jsonl 2>> $LOG
Q_SEED=1 Q_VARIANT=v4N6-s1-rep3 Q_TYP=kontynenty Q_PROT=6 node $K/bundles/v4.cjs >> $OUT/wyniki.jsonl 2>> $LOG
echo "# done reps load=$(cut -d' ' -f1-3 /proc/loadavg)" >> $LOG
for s in 1 2 3 4 5 6; do
  Q_SEED=$s Q_VARIANT=v4N3-s$s Q_TYP=kontynenty Q_PROT=3 node $K/bundles/v4.cjs >> $OUT/wyniki.jsonl 2>> $LOG
  echo "# done v4N3-s$s load=$(cut -d' ' -f1-3 /proc/loadavg)" >> $LOG
done
for s in 1 2 3 4 5 6; do
  Q_SEED=$s Q_VARIANT=v4N10-s$s Q_TYP=kontynenty Q_PROT=10 node $K/bundles/v4.cjs >> $OUT/wyniki.jsonl 2>> $LOG
  echo "# done v4N10-s$s load=$(cut -d' ' -f1-3 /proc/loadavg)" >> $LOG
done
echo DONE >> $LOG
