#!/usr/bin/env bash
# Builds the web renderer bundle of pin 07d2fbd72 OUTSIDE the repo (gra/ is
# never touched): git archive → $WORK, npm install, esbuild of entry.ts.
# Usage: build-web.sh <work-dir>   (prints the bundle path)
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
cp "$HERE/entry.ts" "$WORK/gra/src/__web_compare_entry.ts"
(cd "$WORK/gra" && node_modules/.bin/esbuild src/__web_compare_entry.ts --bundle --format=iife \
  --outfile="$WORK/bundle.js" --loader:.png=dataurl --loader:.jpg=dataurl --loader:.svg=text \
  --loader:.glb=dataurl --define:import.meta.env.DEV=false --log-level=error)
echo "$WORK/bundle.js"
