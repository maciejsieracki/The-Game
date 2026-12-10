#!/bin/bash
# usage: job.sh <ver base|cand> <seed> <turns>
S=/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/allylimit-r3
RUN=/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/allylimit-r3/dyspozycje/autobot/runs/R-WEB-DIPLO-AI-ALLIANCES-NONE-FORMED-INSTRUMENTED-DIAG-Q1
export CHROME_PATH=/opt/pw-browsers/chromium-1243/real/chrome-linux64/chrome
VER=$1; SEED=$2; TURNS=$3
if [ "$VER" = base ]; then export GRA_DIR_OVERRIDE=$S/base-gra; else export GRA_DIR_OVERRIDE=$S/cand-gra; fi
OUT=$S/res/$VER-s$SEED-t$TURNS; PROF=$S/prof/$VER-s$SEED-t$TURNS
rm -rf "$PROF"; mkdir -p "$PROF" "$OUT"
echo "[$VER s$SEED t$TURNS] start $(date -u +%H:%M:%S)"
node $RUN/pomiary/run-alliances.cjs --dist $S/dist-$VER --profile "$PROF" --out "$OUT" --seed $SEED --turns $TURNS --every 10 --pace wysoki --difficulty trudny --diplo trudna --civ-types 8 --endturn-helper 1 --bypass 1 --hash 0 > "$OUT/run.log" 2>&1
echo "[$VER s$SEED t$TURNS] end exit=$? $(date -u +%H:%M:%S)"
