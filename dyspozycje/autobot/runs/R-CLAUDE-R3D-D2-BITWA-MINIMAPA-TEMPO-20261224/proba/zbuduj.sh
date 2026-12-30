#!/bin/bash
# Budowa proby D2-52B; reszta plikow z proby D2-52A (wezel WARSTWA-A). Uzycie: zbuduj.sh KATALOG_ROBOCZY KATALOG_DIST [BLOKADA_CARGO]
# KATALOG_DIST = wynik `npx vite build --outDir ... --emptyOutDir` w src-tauri/frontend-v2. Pisze tylko w KATALOG_ROBOCZY.
set -e
A="$(cd "$(dirname "$0")" && pwd)/../../R-CLAUDE-R3D-D2-BITWA-WARSTWA-A-20261224/proba"
TU=$(cd "$(dirname "$0")" && pwd); REPO=$(cd "$TU/../../../../.." && pwd); K=$(mkdir -p "$1" && cd "$1" && pwd); DIST=$(cd "$2" && pwd); LOCK=${3:-$K/cargo.lock}
export CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_TARGET_DIR=$K/target
rm -rf "$K/src"; mkdir -p "$K/src/okno/icons" "$K/src/okno/capabilities"; cp -r "$TU/src" "$A"/{build.rs,tauri.conf.json} "$K/src/okno/"
cp "$A/proba-Cargo.toml" "$K/src/okno/Cargo.toml"; cp "$REPO/src-tauri/Cargo.lock" "$K/src/okno/"
cp "$REPO/src-tauri/capabilities/"{battle-panels,map3d}.json "$K/src/okno/capabilities/"   # prawdziwe uprawnienia
cp -r "$DIST" "$K/src/okno/ui"; echo '<!doctype html><title>pusta</title>' > "$K/src/okno/ui/pusta.html"
sed -i "s#@REPO@#$REPO#" "$K/src/okno/src/main.rs"; convert -size 64x64 xc:'#224466' PNG32:"$K/src/okno/icons/icon.png"
(cd "$K/src/okno" && flock "$LOCK" timeout -k 10 1500 cargo build --offline)
X="$TU/../../R-CLAUDE-R3D-D2-BITWA-PANELE-PROBA-20261224/proba/xtools"; mkdir -p "$K/bin"
gcc -O2 "$X/xt.c" -o "$K/bin/xt" -lX11 -lXext -lXtst
gcc -O2 "$X/kompozytor.c" -o "$K/bin/kompozytor" -lX11 -lXcomposite -lXdamage -lXfixes -lXrender -lXext
cp "$K/target/debug/proba-warstwa" "$K/bin/"; rm -rf "$K/target"
