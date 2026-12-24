#!/bin/bash
# Powtorzenie proby D2-58 z zapisanych zrodel. Uzycie: powtorz.sh KATALOG_ROBOCZY [BLOKADA_CARGO]
# Nic nie instaluje; buduje i zapisuje wylacznie w KATALOG_ROBOCZY. NUMER = numer ekranu Xvfb (domyslnie 77).
set -e
TU=$(cd "$(dirname "$0")" && pwd); REPO=$(cd "$TU/../../../../.." && pwd); K=$(mkdir -p "$1" && cd "$1" && pwd); LOCK=${2:-$K/cargo.lock}
export CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_TARGET_DIR=$K/target
rm -rf "$K/src" && mkdir "$K/src" && cp -r "$TU"/{okno,panel-wgpu,xtools} "$K/src/"; cd "$K/src"
# W repo manifesty nie nazywaja sie Cargo.toml (tools/rust-lint-coverage.mjs wymaga dla takich plikow zadania w CI).
for d in okno panel-wgpu; do mv "$d/$d-Cargo.toml" "$d/Cargo.toml"; done
mkdir -p okno/icons; convert -size 64x64 xc:'#224466' PNG32:okno/icons/icon.png
sed -i "s#@REPO@#$REPO#" panel-wgpu/Cargo.toml
cp "$REPO/src-tauri/Cargo.lock" okno/; cp "$REPO/src-tauri/Cargo.lock" panel-wgpu/   # te same wersje co gra
(cd okno && flock "$LOCK" timeout -k 10 1500 cargo build --offline)
(cd panel-wgpu && flock "$LOCK" timeout -k 10 1500 cargo build --release --offline)
gcc -O2 xtools/xt.c -o xtools/xt -lX11 -lXext -lXtst
gcc -O2 xtools/kompozytor.c -o xtools/kompozytor -lX11 -lXcomposite -lXdamage -lXfixes -lXrender -lXext
mkdir -p "$K/bin"; cp "$K/target/debug/proba-panele" "$K/target/release/panel-wgpu" "$K/bin/"; rm -rf "$K/target"
for p in tauri tao wry wgpu; do grep -A1 "^name = \"$p\"" okno/Cargo.lock | paste -sd' '; done
bash "$TU/pomiar.sh" "$K/bin/proba-panele" "$K/src/xtools" "$K/wynik-b" 2>&1 | tee "$K/wynik-b.txt"
mkdir -p "$K/wynik-c"; "$K/bin/panel-wgpu" "$K/wynik-c" | tee "$K/wynik-c.txt"
# Wynik widocznosci i klikow bez czasow; ma byc identyczny w kazdym przebiegu.
sed -E 's/^[0-9.]+ //; s/n=.*//' "$K/wynik-b.txt" | grep -E "HIT|przez|fokus|panel=|PROBA|IGNORE" | md5sum
