#!/bin/bash
# Pas P1 (runda 4): AUTO 60 tur, trudny / dyplomacja trudna / 8 cywilizacji, ziarno z argumentu.
# Uzycie: lane-r4.sh <nazwa> <dist> <ziarno>. Katalogi wyjscia tworzone swieze (sufiks czasu), bez usuwania.
H=/home/user/The-Game/.claude/worktrees/wf_651a8a3c-959-1/dyspozycje/autobot/runs/R-WEB-MEASURE-NONBATTLE-TRADE-LABELS-AUTO60-LIVE-Q1/pomiary
LANE="$1"
DIST="$2"
SEED="$3"
TS=$(date -u +%H%M%S)
OUT=/home/user/alltrade-out/r4-${LANE}-s${SEED}-${TS}
PROF=/home/user/alltrade-prof/r4-${LANE}-s${SEED}-${TS}
mkdir -p "$OUT" "$PROF"
echo "[lane $LANE] start seed=$SEED $(date -u +%H:%M:%S) out=$OUT"
export GRA_DIR_OVERRIDE=/home/user/The-Game/.claude/worktrees/wf_651a8a3c-959-1/gra CHROME_PATH=/opt/pw-browsers/chromium-1243/real/chrome-linux64/chrome
node "$H/run-alliances.cjs" --pw /home/user/The-Game/.claude/worktrees/wf_9db7225a-7c4-1/gra --dist "$DIST" --profile "$PROF" --out "$OUT" --seed "$SEED" --turns 60 --every 10 --pace wysoki --difficulty trudny --diplo trudna --civ-types 8 --endturn-helper 1 --bypass 1 --hash 0 > "$OUT/run.log" 2>&1
echo "[lane $LANE] end seed=$SEED exit=$? $(date -u +%H:%M:%S)"
