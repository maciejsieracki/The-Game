#!/bin/bash
# ALLIANCEMEAS: jeden pas (lane) przebiegow: run-lane.sh <lane-name> <dist-dir> <ver-tag> <seed> [<seed> ...]
export CHROME_PATH=/opt/pw-browsers/chromium-1243/real/chrome-linux64/chrome GRA_DIR_OVERRIDE=/home/user/The-Game/.claude/worktrees/wf_b9c02db5-a38-1/gra
# Kazdy przebieg: swiezy profil i katalog wyjsciowy (bez wznawiania). Parametry: 60 tur, pace wysoki, Trudny, civ 8, helper ON.
LANE="$1"; DIST="$2"; VER="$3"; shift 3
for SEED in "$@"; do
  OUT=/home/user/ameas-out/${VER}-s${SEED}; PROF=/home/user/ameas-prof/${VER}-s${SEED}
  rm -rf "$OUT" "$PROF"; mkdir -p "$OUT" "$PROF"
  echo "[lane $LANE] start ${VER} seed=${SEED} $(date -u +%H:%M:%S)"
  node /home/user/The-Game/.claude/worktrees/wf_b9c02db5-a38-1/dyspozycje/autobot/runs/R-WEB-DIPLO-AI-ALLIANCES-BASELINE-VS-F984-LIVE-MEASURE-Q1/pomiary/run-alliances.cjs \
    --dist "$DIST" --profile "$PROF" --out "$OUT" --seed "$SEED" --turns 60 --every 10 --pace wysoki \
    --difficulty trudny --civ-types 8 --endturn-helper 1 --bypass 1 --hash 1 > "$OUT/run.log" 2>&1
  echo "[lane $LANE] end ${VER} seed=${SEED} exit=$? $(date -u +%H:%M:%S)"
done
echo "[lane $LANE] DONE"
