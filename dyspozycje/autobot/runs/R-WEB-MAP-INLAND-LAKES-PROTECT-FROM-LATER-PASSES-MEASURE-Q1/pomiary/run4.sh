#!/bin/bash
# Pomiar Q1 po poprawce kopii (bez przypadkowego wariantu nodel). Kontynenty; base / proto (v1) / proto2 (v2).
S=/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/q1-lakes
OUT=$S/out/wyniki-final.jsonl
LOG=$S/out/przebieg-final.log
: > "$OUT"
run() {
  local v=$1 s=$2 n=$3 tag=$4
  echo "# start $tag $(date -u +%H:%M:%S)" >> "$LOG"
  Q_SEED=$s Q_VARIANT=$tag Q_TYP=kontynenty Q_PROT=$n node "$S/bundles/$v.cjs" >> "$OUT" 2>> "$LOG"
  echo "# end $tag rc=$? $(date -u +%H:%M:%S)" >> "$LOG"
}
for s in 1 2 3 4 5 6; do run base $s 0 base-s$s; done
for s in 1 2 3 4 5 6; do run proto2 $s 6 v2N6-s$s; done
run proto2 1 3 v2N3-s1
run proto2 3 3 v2N3-s3
run proto 1 6 v1N6-s1
echo DONE >> "$LOG"
