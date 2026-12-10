#!/bin/bash
# ALLYDIAG: jeden pas partii (lane) na buildzie POMIAROWYM (poza repo).
# Uzycie: run-lane-allydiag.sh <nazwa-pasa> <seed> <tury> <katalog-wyjsciowy-run/dane/...>
# Parametry jak w dispatchu: Trudny, dyplomacja trudna (maksimum), pace wysoki, 8 cywilizacji, helper konca tury ON.
set -u
LANE="$1"; SEED="$2"; TURNS="$3"; OUT="$4"
RUNDIR=/home/user/The-Game/.claude/worktrees/wf_502f8887-3ee-1/dyspozycje/autobot/runs/R-WEB-DIPLO-AI-ALLIANCES-NONE-FORMED-INSTRUMENTED-DIAG-Q1
export CHROME_PATH=/opt/pw-browsers/chromium-1243/real/chrome-linux64/chrome
export GRA_DIR_OVERRIDE=/home/user/alldiag-src/gra
PROF=/home/user/alldiag-prof/s${SEED}-t${TURNS}-$(echo "$OUT" | tr '/' '_')
rm -rf "$PROF"; mkdir -p "$PROF" "$OUT"
echo "[lane $LANE] start seed=${SEED} turns=${TURNS} $(date -u +%H:%M:%S)"
node "$RUNDIR/pomiary/run-alliances.cjs" \
  --dist /home/user/alldiag-dist2 --profile "$PROF" --out "$OUT" --seed "$SEED" --turns "$TURNS" --every 10 \
  --pace wysoki --difficulty trudny --diplo trudna --civ-types 8 --endturn-helper 1 --bypass 1 --hash 0 \
  > "$OUT/run.log" 2>&1
echo "[lane $LANE] end seed=${SEED} turns=${TURNS} exit=$? $(date -u +%H:%M:%S)"
