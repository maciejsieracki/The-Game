#!/bin/bash
# Pomiary uzupelniajace (runda 2): N=10 na 6 ziarnach (Kontynenty), Pangea (ziarno 1: baza vs v2 N=6),
# determinizm (3. powtorka ziaren 1 i 3). Kopie z odtworz-kopie.sh (K = Q1_KOPIA).
# Uruchamiac: nohup bash run-uzupelnienie.sh > $K/out/nohup.log 2>&1 &   (wynik: $K/out/uzup-*.jsonl)
K=${Q1_KOPIA:-/tmp/claude-0/q1-kopia}
O=$K/out
mkdir -p "$O"
run() { # bundle seed typ prot tag outfile
  Q_SEED=$2 Q_VARIANT=$5 Q_TYP=$3 Q_PROT=$4 node "$K/bundles/$1.cjs" 2>>"$O/uzup.err" | grep '^{' >> "$6"
  echo "# done $5 $(date -u +%H:%M:%S)" >> "$O/uzup.log"
}
(
  for s in 1 2 3 4 5 6; do run proto2 $s kontynenty 10 v2N10-s$s "$O/uzup-n10.jsonl"; done
) &
(
  run base 1 pangea 0 pangea-base-s1 "$O/uzup-pangea.jsonl"
  run proto2 1 pangea 6 pangea-v2N6-s1 "$O/uzup-pangea.jsonl"
  run base 1 kontynenty 0 base-s1-rep3 "$O/uzup-det.jsonl"
  run proto2 1 kontynenty 6 v2N6-s1-rep3 "$O/uzup-det.jsonl"
  run proto2 3 kontynenty 6 v2N6-s3-rep2 "$O/uzup-det.jsonl"
) &
wait
echo ALLDONE >> "$O/uzup.log"
