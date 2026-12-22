#!/usr/bin/env bash
# Jedna natywna próba gpu3d (R-CLAUDE-R3D-NATYWNA-PROBA-20261221): Xvfb + WM + tauri-driver + run-gpu3d-proba.mjs.
# Użycie: NATIVE_APP=<binarka z --features gpu3d,tauri/custom-protocol> ./run-gpu3d-proba.sh <katalog-wyjścia>
#         ./run-gpu3d-proba.sh --dry-run   (bez Xvfb i aplikacji: wybór WM + plan skryptu node, rc=0)
# WM (R-CLAUDE-R3D-HARNESS-PROBA4-20261222): pierwszy dostępny z listy niżej, CIV_HARNESS_WM=<nazwa>|none wymusza;
# bez WM fokus okna = NIE_ZMIERZONO (jawnie w log i wynik.json), reszta próby biegnie.
set -u
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WM_LIST="openbox matchbox-window-manager fluxbox icewm twm"
pick_wm() {
  local forced="${CIV_HARNESS_WM-}"
  if [ "$forced" = none ]; then echo ""; return; fi
  if [ -n "$forced" ]; then command -v "$forced" >/dev/null 2>&1 && echo "$forced"; return; fi
  for w in $WM_LIST; do command -v "$w" >/dev/null 2>&1 && { echo "$w"; return; }; done
  echo ""
}
WM="$(pick_wm)"
WM_MSG="WM: ${WM:-brak (szukano: ${CIV_HARNESS_WM:-$WM_LIST}); np. apt-get install -y openbox — pomiar fokusu pominięty (NIE_ZMIERZONO)}"
if [ "${1-}" = "--dry-run" ]; then
  echo "$WM_MSG"
  CIV_HARNESS_WM="$WM" APP_STDERR="<out>/app-stderr.log" node "$HERE/run-gpu3d-proba.mjs" --dry-run; exit $?
fi
OUT="${1:?użycie: run-gpu3d-proba.sh <katalog-wyjścia> | --dry-run}"; mkdir -p "$OUT"
PIDS=(); cleanup() { for p in "${PIDS[@]:-}"; do kill "$p" 2>/dev/null; done; wait 2>/dev/null; }; trap cleanup EXIT
Xvfb :97 -screen 0 1600x1000x24 >"$OUT/xvfb.log" 2>&1 & PIDS+=($!); sleep 1
export DISPLAY=:97 RUST_LOG=info CIV_GPU3D_TRACE=1
echo "$WM_MSG" | tee "$OUT/wm.log"
if [ -n "$WM" ]; then "$WM" >>"$OUT/wm.log" 2>&1 & PIDS+=($!); sleep 1; fi
tauri-driver --port 4447 --native-driver "$(command -v WebKitWebDriver)" >"$OUT/app-stderr.log" 2>&1 & PIDS+=($!)
for _ in $(seq 1 40); do node -e "fetch('http://127.0.0.1:4447/status').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))" 2>/dev/null && break; sleep 0.5; done
CIV_HARNESS_WM="$WM" APP_STDERR="$OUT/app-stderr.log" NATIVE_DRIVER_URL=http://127.0.0.1:4447 node "$HERE/run-gpu3d-proba.mjs" "$NATIVE_APP" "$OUT"; echo "rc=$?"
