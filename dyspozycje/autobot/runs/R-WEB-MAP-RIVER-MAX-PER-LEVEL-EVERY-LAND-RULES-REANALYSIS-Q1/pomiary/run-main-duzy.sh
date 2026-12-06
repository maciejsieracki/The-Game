#!/usr/bin/env bash
# Pomiary main dla rozmiaru Duży (6 map: kontynenty/ziemia x 3 poziomy, ziarno 42) — w run-matrix.sh padły z powodu esbuild.
# Uzycie: bash run-main-duzy.sh <SCRATCH> <MAIN_SHA>
set -u
SCR="$1"; MAIN_SHA="$2"
RUN="$(cd "$(dirname "$0")" && pwd)"
LOG="$SCR/main-duzy.log"; : > "$LOG"
for T in kontynenty ziemia; do for L in "Mało" "Normalnie" "Dużo"; do
  t0=$(date +%s)
  MEAS_ESBUILD="$SCR/esb/node_modules" MEAS_ROOT="$SCR/main-root" MEAS_SHA="$MAIN_SHA" \
    node "$RUN/rivers-measure.cjs" "$RUN/out-main" "Duży" "$T" 42 "$L" >> "$LOG" 2>&1 || echo "FAIL $T $L" >> "$LOG"
  echo "DONE wall=$(( $(date +%s) - t0 ))s main Duży $T 42 $L" >> "$LOG"
done; done
echo ALLDONE >> "$LOG"
