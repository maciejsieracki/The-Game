#!/bin/bash
# Uzycie: bm3-run.sh <katalog gra kopii /home/user/vb-manr*/gra> <tag>   (env BM_* jak w bm3-measure.cjs; BM_ENTRY=<plik wejscia, domyslnie bm3-entry.ts>)
set -e
ROOT="$1"; TAG="$2"
SRC="$(cd "$(dirname "$0")" && pwd)"
case "$ROOT" in /home/user/vb-manr*/gra) ;; *) echo "odmowa: $ROOT" >&2; exit 2;; esac
# R4 (poprawka zarzutu 4): wejscie wybierane zmienna, zrodlo NIE jest nadpisywane w katalogu pomiary/
ENTRY="${BM_ENTRY:-bm3-entry.ts}"
cp "$SRC/$ENTRY" "$ROOT/tools/bm3-entry.ts"
cp "$SRC/bm3-entry.html" "$ROOT/tools/"
cp "$SRC/bm3-measure.cjs" "$ROOT/tools/bm3-measure.cjs"
cd "$ROOT"
BM_TAG="$TAG" node tools/bm3-measure.cjs
