#!/bin/bash
# Lancuch trzech przebiegow pomiaru (R-WEB-MEASURE-COALITION-LOW-TRUST-NATURAL-Q1, runda obrony 30).
# Wszystkie sciezki sa wzgledne wzgledem katalogu tego skryptu lub nadpisywane zmiennymi srodowiskowymi.
#
# UWAGA (stan z rundy obrony): narzedzia uruchomieniowe (run-coal.cjs, patch-diplo-hook.cjs,
# instrument-v2.patch, harness) NIE sa w repozytorium. Skrypt konczy sie bledem, jesli ich brak.
# Kod mierzony: ea93fe86d (kandydat = origin/main 886a4736a + prog zaufania koalicji 10; lokalny obiekt
# commita; nie jest przodkiem tego commita, bo commit pomiaru stoi na origin/main, a kod nie zostal
# zintegrowany). Bez zmian w gra/ w repo.
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
RUN="$(cd "$HERE/.." && pwd)"
TOOLS="${TOOLS:-$HERE/tools}"              # run-coal.cjs itd. (poza repo, do podania przez TOOLS=)
BUILD="${BUILD:-$HERE/build}"              # kopia kodu ea93fe86d poza repo: gra/ + bundle (vite build --outDir "$BUILD/dist")
DATA="${DATA:-$HERE/dane-surowe}"          # wyniki surowe (nadpisywane przy kazdym przebiegu)
GRA="$BUILD/gra"
DIST="$BUILD/dist"

if [ ! -f "$TOOLS/run-coal.cjs" ]; then
  echo "BLOKADA: brak $TOOLS/run-coal.cjs (narzedzia pomiaru nie sa w repo). Przerwano." >&2
  exit 2
fi
if [ ! -d "$DIST" ]; then
  echo "BLOKADA: brak bundla $DIST (zbuduj kopie ea93fe86d poza repo). Przerwano." >&2
  exit 2
fi

export GRA_DIR_OVERRIDE="$GRA"
export CHROME_PATH=/usr/bin/google-chrome
export HOTSEAT_CHROME_PATH=/usr/bin/google-chrome
export MEASURE_CHROME_ARGS="--disable-gpu --no-sandbox --disable-dev-shm-usage"
mkdir -p "$DATA"
COMMON="--dist $DIST --pw $GRA --difficulty trudny --civ-types 8 --diplo trudna --endturn-helper 1 --every 10"
node "$TOOLS/run-coal.cjs" $COMMON --profile "$DATA/prof-lider-s4242" --out "$DATA/lider-s4242" --seed 4242 --turns 70 --boost-turn 28 --boost-n 5 --ratio-target 1.35 --ratio-min 1.28 > "$DATA/lider-s4242.log" 2>&1
echo "DONE lider-s4242 rc=$?" >> "$DATA/chain.status"
node "$TOOLS/run-coal.cjs" $COMMON --profile "$DATA/prof-lider-s7" --out "$DATA/lider-s7" --seed 7 --turns 70 --boost-turn 28 --boost-n 5 --ratio-target 1.35 --ratio-min 1.28 > "$DATA/lider-s7.log" 2>&1
echo "DONE lider-s7 rc=$?" >> "$DATA/chain.status"
node "$TOOLS/run-coal.cjs" $COMMON --profile "$DATA/prof-passive-s4242" --out "$DATA/passive-s4242" --seed 4242 --turns 60 > "$DATA/passive-s4242.log" 2>&1
echo "DONE passive-s4242 rc=$?" >> "$DATA/chain.status"
echo ALLDONE >> "$DATA/chain.status"
# Agregacja (liczby w raporcie pochodza z tych plikow): node "$HERE/agg-coaldbg.cjs" and node "$HERE/analiza.cjs"
