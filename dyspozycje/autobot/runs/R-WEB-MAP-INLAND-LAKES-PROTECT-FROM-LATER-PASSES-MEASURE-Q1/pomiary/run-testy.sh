#!/bin/bash
# Testy generatora na kopiach base / proto2 (runda 2). Kopie z odtworz-kopie.sh (K = Q1_KOPIA).
# Uruchamiac: nohup bash run-testy.sh > $K/out/testy-nohup.log 2>&1 &
# Wynik: $K/out/testy-<wariant>-<test>.log (surowe wyjscie) i testy-summary.txt (kod wyjscia).
K=${Q1_KOPIA:-/tmp/claude-0/q1-kopia}
O=$K/out
export NODE_PATH="$K/tools/node_modules"
TESTS="map-gen-regression-test.cjs map-gen-hash-identity-test.cjs freshwater-access-test.cjs river-confluence-edge-test.cjs"
: > "$O/testy-summary.txt"
for v in base proto2; do
  (
    cd "$K/$v/gra" || exit 1
    for t in $TESTS; do
      timeout 2400 node "tools/$t" > "$O/testy-$v-$t.log" 2>&1
      echo "$v $t rc=$?" >> "$O/testy-summary.txt"
    done
  ) &
done
wait
echo TESTYDONE >> "$O/testy-summary.txt"
