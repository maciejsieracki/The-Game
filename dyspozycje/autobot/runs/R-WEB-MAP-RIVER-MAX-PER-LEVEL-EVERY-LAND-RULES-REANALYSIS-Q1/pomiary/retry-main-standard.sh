#!/usr/bin/env bash
# Ponowienie pomiarów main (Standardowy), które padły w run-matrix.sh: usunięte dowiązanie node_modules
# (worktree wf_faf1e6ea-da8-1 posprzątany przez inny proces). Esbuild 0.28.2 (= gra/package-lock.json)
# zainstalowany w SCRATCH/esb. Uzycie: bash retry-main-standard.sh <SCRATCH> <MAIN_SHA>
set -u
SCR="$1"
MAIN_SHA="$2"
RUN="$(cd "$(dirname "$0")" && pwd)"
LOG="$SCR/retry-main.log"
: > "$LOG"
for T in kontynenty pangea wyspy ziemia; do
  for L in "Mało" "Normalnie" "Dużo"; do
    for S in 42 7 123; do
      t0=$(date +%s)
      MEAS_ESBUILD="$SCR/esb/node_modules" MEAS_ROOT="$SCR/main-root" MEAS_SHA="$MAIN_SHA" \
        node "$RUN/rivers-measure.cjs" "$RUN/out-main" "Standardowy" "$T" "$S" "$L" >> "$LOG" 2>&1 || echo "FAIL $T $S $L" >> "$LOG"
      echo "DONE wall=$(( $(date +%s) - t0 ))s main Standardowy $T $S $L" >> "$LOG"
    done
  done
done
echo ALLDONE >> "$LOG"
