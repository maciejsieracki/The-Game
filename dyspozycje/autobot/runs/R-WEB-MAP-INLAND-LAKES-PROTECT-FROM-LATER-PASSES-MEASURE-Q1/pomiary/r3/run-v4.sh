#!/bin/bash
K=${VB_K:?ustaw VB_K na katalog kopii pomiarowej poza repo}
OUT=$K/out
LOG=$OUT/przebieg-v4.log
: > $LOG
for s in 1 2 3 4 5 6; do
  Q_SEED=$s Q_VARIANT=v4N6-s$s Q_TYP=kontynenty Q_PROT=6 node $K/bundles/v4.cjs >> $OUT/wyniki.jsonl 2>> $LOG
  echo "# done v4N6-s$s rc=$? load=$(cut -d' ' -f1-3 /proc/loadavg)" >> $LOG
done
echo DONE >> $LOG
