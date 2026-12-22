#!/usr/bin/env bash
# Jedna natywna próba gpu3d (R-CLAUDE-R3D-NATYWNA-PROBA-20261221): Xvfb + tauri-driver + run-gpu3d-proba.mjs.
# Użycie: NATIVE_APP=<binarka z --features gpu3d,tauri/custom-protocol> ./run-gpu3d-proba.sh <katalog-wyjścia>
set -u
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; OUT="$1"; mkdir -p "$OUT"
PIDS=(); cleanup() { for p in "${PIDS[@]:-}"; do kill "$p" 2>/dev/null; done; wait 2>/dev/null; }; trap cleanup EXIT
Xvfb :97 -screen 0 1600x1000x24 >"$OUT/xvfb.log" 2>&1 & PIDS+=($!); sleep 1
export DISPLAY=:97 RUST_LOG=info CIV_GPU3D_TRACE=1
tauri-driver --port 4447 --native-driver "$(command -v WebKitWebDriver)" >"$OUT/app-stderr.log" 2>&1 & PIDS+=($!)
for _ in $(seq 1 40); do node -e "fetch('http://127.0.0.1:4447/status').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))" 2>/dev/null && break; sleep 0.5; done
NATIVE_DRIVER_URL=http://127.0.0.1:4447 node "$HERE/run-gpu3d-proba.mjs" "$NATIVE_APP" "$OUT"; echo "rc=$?"
