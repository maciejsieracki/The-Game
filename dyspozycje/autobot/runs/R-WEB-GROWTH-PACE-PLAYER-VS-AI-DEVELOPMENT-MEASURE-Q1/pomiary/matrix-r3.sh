#!/bin/bash
# Macierz r3: 4 ziarna x 40 tur, Normalna (kryterium GOAL) i Trudna (kontrola). Wymaga zmiennej S = katalog roboczy
# (kopia harnessu: S/gra/node_modules, S/dist-r3 zbudowany z gra/src po PATCH-R3.txt, S/run.cjs = pomiary/run-r2.cjs).
S="${S:?ustaw S=<katalog roboczy poza repo>}"
cd "$S" || exit 1
for diff in normal hard; do
  mkdir -p "$S/out-r3-$diff"
  for seed in 42 7 123 4242; do
    timeout 1800 node run.cjs --pw "$S/gra/node_modules" --dist "$S/dist-r3" --out "$S/out-r3-$diff" --civ egipt --seed "$seed" --turns 40 --pace normalny --diff "$diff"
    echo "RUN_END $diff $seed rc=$?"
  done
done
echo MATRIX_DONE
