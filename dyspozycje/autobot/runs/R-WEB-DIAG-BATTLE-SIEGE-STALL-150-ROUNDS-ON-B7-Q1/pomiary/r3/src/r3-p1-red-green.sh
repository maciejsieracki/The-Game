#!/bin/bash
# Test czerwony->zielony dla patcha P1 na kopii gra/ (poza repo).
# usage: bash r3-p1-red-green.sh <kopia-gra-dir> <out-dir>
# Wymaga: node_modules w <kopia-gra-dir>, /usr/bin/google-chrome.
# Po wykonaniu kopia jest z powrotem bez patcha (patch -R).
set -u
GRA=$1
OUT=$2
SRC=$(cd "$(dirname "$0")" && pwd)
PATCH=$SRC/patch-P1.diff
Q="mode=skip&siege=1&atkhp=1&defhp=0.04&trfrom=99999&mut="
mkdir -p "$OUT"
cp "$SRC/r3-siege-entry.ts" "$SRC/r3-siege-entry.html" "$GRA/tools/" || exit 2
node "$SRC/drive-r3.cjs" "$GRA" base r3-siege-entry.html "$Q" "$OUT/base" 1 3 5 > "$OUT/base.log" 2>&1
(cd "$GRA/.." && patch -p1 -s < "$PATCH") || { echo "patch P1 nie nalozyl sie"; exit 2; }
node "$SRC/drive-r3.cjs" "$GRA" p1 r3-siege-entry.html "$Q" "$OUT/p1" 1 3 5 > "$OUT/p1.log" 2>&1
(cd "$GRA/.." && patch -p1 -R -s < "$PATCH")
node "$SRC/r3-p1-red-green.cjs" "$OUT/base" "$OUT/p1"
