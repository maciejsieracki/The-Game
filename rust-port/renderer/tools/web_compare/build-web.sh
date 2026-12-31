#!/usr/bin/env bash
# Builds the web renderer bundle of pin 07d2fbd72 OUTSIDE the repo (gra/ is
# never touched): git archive → $WORK, npm install, esbuild of entry.ts.
# On top of it lie the unit model files of pin a3e12ef35 (the Stone-age units
# and the ox chariot, R-RUST-MODELE-KAMIEN-20261230); these files are the same
# at 07d2fbd72 and at the parent of a3e12ef35, so the overlay is that commit's
# change of gra/src. STONE_PIN= (empty) builds the bundle without it (the
# negative test "the old model instead of the new one").
# Usage: build-web.sh <work-dir>   (prints the path of bundle.js; battle.js, the
# bundle of the battle scenes, lies next to it)
set -euo pipefail
WORK=${1:?work dir}
PIN=${PIN:-07d2fbd72}
STONE_PIN=${STONE_PIN-a3e12ef35}
STONE_FILES=()
for f in kamien-bazowe kamien-lucznicy kamien-inka kamien-zulu-taran braz-rydwan-woly; do
  STONE_FILES+=("gra/src/render/$f-opus5.ts")
done
for f in roblox-g1 avatar-g2 ksztalty-g3; do
  STONE_FILES+=("gra/src/render/kamien-$f.ts")
done
HERE=$(cd "$(dirname "$0")" && pwd)
REPO=$(git -C "$HERE" rev-parse --show-toplevel)
mkdir -p "$WORK"
if [ ! -d "$WORK/gra/node_modules/three" ]; then
  git -C "$REPO" archive "$PIN" gra/src gra/data gra/package.json gra/package-lock.json | tar -x -C "$WORK"
  (cd "$WORK/gra" && npm install --no-save --no-audit --no-fund --ignore-scripts >/dev/null && node node_modules/esbuild/install.js >/dev/null)
fi
if [ -n "$STONE_PIN" ]; then
  git -C "$REPO" archive "$STONE_PIN" "${STONE_FILES[@]}" | tar -x -C "$WORK"
elif [ -e "$WORK/gra/src/render/kamien-roblox-g1.ts" ] &&
  ! git -C "$REPO" cat-file -e "$PIN:gra/src/render/kamien-roblox-g1.ts" 2>/dev/null; then
  echo "build-web.sh: STONE_PIN is empty, but $WORK has the overlay; use a fresh work dir" >&2
  exit 2
fi
cp "$HERE/draw_order.ts" "$WORK/gra/src/__web_compare_draw_order.ts"
cp "$HERE/entry.ts" "$WORK/gra/src/__web_compare_entry.ts"
cp "$HERE/battle_entry.ts" "$WORK/gra/src/__web_compare_battle_entry.ts"
bundle() {
  local entry=$1 out=$2
  shift 2
  (cd "$WORK/gra" && node_modules/.bin/esbuild "src/$entry" --bundle --format=iife \
    --outfile="$WORK/$out" --loader:.png=dataurl --loader:.jpg=dataurl --loader:.svg=text \
    --loader:.glb=dataurl --define:import.meta.env.DEV=false --log-level=error "$@")
}
bundle __web_compare_entry.ts bundle.js
# The battle scenes (battle_entry.ts): the whole `BattleScene` with its HTML
# interface, whose icons are loaded with Vite's `import.meta.glob`; an empty
# table here, they are never drawn on the canvas.
bundle __web_compare_battle_entry.ts battle.js --define:import.meta.glob=__noViteGlob \
  --banner:js='var __noViteGlob = () => ({});'
echo "$WORK/bundle.js"
