#!/bin/bash
# Uzycie: bm-run.sh <katalog gra kopii poza repo> <tag: base|cand>   (env BM_* jak w bm-measure.cjs)
# Kopiuje harness pomiarowy do tools/ KOPII (nie repo), uruchamia pomiar w kopii.
set -e
ROOT="$1"
TAG="$2"
SRC="$(cd "$(dirname "$0")" && pwd)"
case "$ROOT" in
  /home/user/vb-bmq1-*/gra) ;;
  *) echo "odmowa: katalog poza kopiami pomiaru: $ROOT" >&2; exit 2 ;;
esac
cp "$SRC/bm-entry.ts" "$SRC/bm-entry.html" "$ROOT/tools/"
cp "$SRC/bm-measure.cjs" "$ROOT/tools/bm-measure.cjs"
cd "$ROOT"
BM_TAG="$TAG" node tools/bm-measure.cjs
