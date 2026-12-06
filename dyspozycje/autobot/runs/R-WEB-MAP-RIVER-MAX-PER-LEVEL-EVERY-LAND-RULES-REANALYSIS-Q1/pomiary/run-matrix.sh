#!/usr/bin/env bash
# Macierz pomiarowa (sekwencyjnie, jeden proces naraz). Uzycie: bash run-matrix.sh <SCRATCH> <MAIN_SHA>
# Kandydat = HEAD tego worktree (kod gra/ = 0d3b4cdf0). Main = rozpakowany `git archive 64c151a51 gra` w SCRATCH/main-root.
set -u
SCR="$1"
MAIN_SHA="$2"
RUN="$(cd "$(dirname "$0")" && pwd)"
MEAS="$RUN/rivers-measure.cjs"
LOG="$SCR/matrix.log"
: > "$LOG"
LEVELS=("Mało" "Normalnie" "Dużo")
SEEDS=(42 7 123)
TYPES=(kontynenty pangea wyspy ziemia)
run_one() { # $1=outDir $2=size $3=typ $4=seed $5=lvl [env vars przez MAIN]
  local t0 t1
  t0=$(date +%s)
  node "$MEAS" "$1" "$2" "$3" "$4" "$5" >> "$LOG" 2>&1 || echo "FAIL $*" >> "$LOG"
  t1=$(date +%s)
  echo "DONE $(date -u +%H:%M:%S) wall=$((t1-t0))s cand/main=$6 size=$2 typ=$3 seed=$4 lvl=$5" >> "$LOG"
}
echo "START $(date -u +%H:%M:%S) load=$(cat /proc/loadavg)" >> "$LOG"
for SZ in "Mały" "Standardowy"; do
  for T in "${TYPES[@]}"; do for L in "${LEVELS[@]}"; do for S in "${SEEDS[@]}"; do
    run_one "$RUN/out" "$SZ" "$T" "$S" "$L" cand
  done; done; done
done
for T in kontynenty ziemia; do for L in "${LEVELS[@]}"; do
  run_one "$RUN/out" "Duży" "$T" 42 "$L" cand
done; done
for SZ in "Mały" "Standardowy"; do
  for T in "${TYPES[@]}"; do for L in "${LEVELS[@]}"; do for S in "${SEEDS[@]}"; do
    MEAS_ROOT="$SCR/main-root" MEAS_SHA="$MAIN_SHA" run_one "$RUN/out-main" "$SZ" "$T" "$S" "$L" main
  done; done; done
done
for T in kontynenty ziemia; do for L in "${LEVELS[@]}"; do
  MEAS_ROOT="$SCR/main-root" MEAS_SHA="$MAIN_SHA" run_one "$RUN/out-main" "Duży" "$T" 42 "$L" main
done; done
echo "ALLDONE $(date -u +%H:%M:%S) load=$(cat /proc/loadavg)" >> "$LOG"
