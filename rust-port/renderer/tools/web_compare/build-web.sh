#!/usr/bin/env bash
# Builds the web renderer bundle of pin 07d2fbd72 OUTSIDE the repo (gra/ is
# never touched): git archive → $WORK, npm install, esbuild of entry.ts.
# Usage: build-web.sh <work-dir>   (prints the path of bundle.js; battle.js, the
# bundle of the battle scenes, lies next to it)
set -euo pipefail
WORK=${1:?work dir}
PIN=${PIN:-07d2fbd72}
HERE=$(cd "$(dirname "$0")" && pwd)
REPO=$(git -C "$HERE" rev-parse --show-toplevel)
mkdir -p "$WORK"
if [ ! -d "$WORK/gra/node_modules/three" ]; then
  git -C "$REPO" archive "$PIN" gra/src gra/data gra/package.json gra/package-lock.json | tar -x -C "$WORK"
  (cd "$WORK/gra" && npm install --no-save --no-audit --no-fund --ignore-scripts >/dev/null && node node_modules/esbuild/install.js >/dev/null)
fi
cp "$HERE/draw_order.ts" "$WORK/gra/src/__web_compare_draw_order.ts"
cp "$HERE/session_move.ts" "$WORK/gra/src/__web_compare_session_move.ts"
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
