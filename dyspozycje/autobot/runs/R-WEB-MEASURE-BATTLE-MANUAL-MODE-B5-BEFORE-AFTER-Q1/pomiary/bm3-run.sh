#!/bin/bash
# Uzycie: bm3-run.sh <katalog gra kopii /home/user/vb-manr3-*/gra> <tag>   (env BM_* jak w bm3-measure.cjs)
set -e
ROOT="$1"; TAG="$2"
SRC="$(cd "$(dirname "$0")" && pwd)"
case "$ROOT" in /home/user/vb-manr3-*/gra) ;; *) echo "odmowa: $ROOT" >&2; exit 2;; esac
cp "$SRC/bm3-entry.ts" "$SRC/bm3-entry.html" "$ROOT/tools/"
cp "$SRC/bm3-measure.cjs" "$ROOT/tools/bm3-measure.cjs"
cd "$ROOT"
BM_TAG="$TAG" node tools/bm3-measure.cjs
