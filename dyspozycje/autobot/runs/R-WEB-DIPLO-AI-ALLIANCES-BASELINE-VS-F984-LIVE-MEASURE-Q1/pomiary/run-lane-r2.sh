#!/bin/bash
# ALLIANCEMEAS obrona r2: jeden pas przebiegow. Uzycie: run-lane-r2.sh <lane> <ver: base|kand> <seed> [<seed> ...]
# Parametry: 60 tur, pace wysoki (max), AI trudny (max), dyplomacja TRUDNA (max, --diplo trudna), 8 cywilizacji (max Standardowy/Braz), helper ON.
export CHROME_PATH=/opt/pw-browsers/chromium-1243/real/chrome-linux64/chrome
export GRA_DIR_OVERRIDE=/home/user/ameas-r2-src-base/gra
RUNNER=/home/user/The-Game/.claude/worktrees/wf_b9c02db5-a38-3/dyspozycje/autobot/runs/R-WEB-DIPLO-AI-ALLIANCES-BASELINE-VS-F984-LIVE-MEASURE-Q1/pomiary/run-alliances.cjs
LANE="$1"; VER="$2"; shift 2
if [ "$VER" = base ]; then DIST=/home/user/ameas-r2-dist-base; else DIST=/home/user/ameas-r2-dist-kand; fi
for SEED in "$@"; do
  OUT=/home/user/ameas-out/r2-${VER}-s${SEED}; PROF=/home/user/ameas-prof/r2-${VER}-s${SEED}
  rm -rf "$OUT" "$PROF"; mkdir -p "$OUT" "$PROF"
  echo "[lane $LANE] start ${VER} seed=${SEED} $(date -u +%H:%M:%S)"
  node "$RUNNER" --dist "$DIST" --profile "$PROF" --out "$OUT" --seed "$SEED" --turns 60 --every 10 --pace wysoki \
    --difficulty trudny --diplo trudna --civ-types 8 --endturn-helper 1 --bypass 1 --hash 1 > "$OUT/run.log" 2>&1
  echo "[lane $LANE] end ${VER} seed=${SEED} exit=$? $(date -u +%H:%M:%S)"
done
echo "[lane $LANE] DONE"
