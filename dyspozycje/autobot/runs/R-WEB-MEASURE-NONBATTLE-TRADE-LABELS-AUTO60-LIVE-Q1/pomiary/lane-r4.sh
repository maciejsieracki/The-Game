#!/bin/bash
# Pas P1 (runda 4): AUTO 60 tur, trudny / dyplomacja trudna / 8 cywilizacji, ziarno z argumentu.
# Uzycie: lane-r4.sh <nazwa> <dist> <ziarno>.
# Sciezki NIE sa na sztywno: H = katalog tego skryptu; GRA_DIR (gra/ tego samego commita co bundle <dist>),
# PW (katalog z node_modules, tylko odczyt), CHROME_PATH ustawiasz zmiennymi srodowiskowymi.
H="$(cd "$(dirname "$0")" && pwd)"
LANE="$1"
DIST="$2"
SEED="$3"
: "${GRA_DIR:?ustaw GRA_DIR na gra/ zbudowanego kandydata/bazy}"
: "${PW:=$GRA_DIR}"
: "${CHROME_PATH:?ustaw CHROME_PATH na binarke Chromium}"
TS=$(date -u +%H%M%S)
OUT=${OUT_ROOT:-/tmp/alltrade-out}/r4-${LANE}-s${SEED}-${TS}
PROF=${PROF_ROOT:-/tmp/alltrade-prof}/r4-${LANE}-s${SEED}-${TS}
mkdir -p "$OUT" "$PROF"
echo "[lane $LANE] start seed=$SEED $(date -u +%H:%M:%S) out=$OUT"
export GRA_DIR_OVERRIDE="$GRA_DIR"
node "$H/run-alliances.cjs" --pw "$PW" --dist "$DIST" --profile "$PROF" --out "$OUT" --seed "$SEED" --turns 60 --every 10 --pace wysoki --difficulty trudny --diplo trudna --civ-types 8 --endturn-helper 1 --bypass 1 --hash 0 > "$OUT/run.log" 2>&1
echo "[lane $LANE] end seed=$SEED exit=$? $(date -u +%H:%M:%S)"
