#!/usr/bin/env bash
# Uruchamia natywną próbę „Nowa gra”: Xvfb + tauri-driver + run-newgame.mjs, potem sprząta procesy.
# Użycie: NATIVE_APP=/ścieżka/do/binarki ./run.sh [katalog-wyjścia]
# Zmienne: NATIVE_APP (wymagana), NATIVE_OUT (domyślnie ./out-<znacznik czasu>), NATIVE_DISPLAY (domyślnie :99),
#          NATIVE_DRIVER_PORT (domyślnie 4444), NATIVE_DRIVER_BIN (domyślnie tauri-driver),
#          NATIVE_NATIVE_DRIVER (domyślnie WebKitWebDriver), NATIVE_SCREEN (domyślnie 1600x1000x24).
# Kod wyjścia: 0 PASS, 1 FAIL/błąd uruchomienia (także: Xvfb nie wystartował; binarka ładuje devUrl), 2 brak binarki lub narzędzia.
# Binarka MUSI mieć wbudowany frontend (cargo build --features tauri/custom-protocol) — patrz README.md.
set -u
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP="${NATIVE_APP:-}"
OUT="${1:-${NATIVE_OUT:-$PWD/out-$(date +%Y%m%d-%H%M%S)}}"
DISPLAY_NUM="${NATIVE_DISPLAY:-:99}"
PORT="${NATIVE_DRIVER_PORT:-4444}"
DRIVER_BIN="${NATIVE_DRIVER_BIN:-tauri-driver}"
NATIVE_DRIVER="${NATIVE_NATIVE_DRIVER:-WebKitWebDriver}"
SCREEN="${NATIVE_SCREEN:-1600x1000x24}"

if [ -z "$APP" ]; then echo "brak binarki: ustaw NATIVE_APP=/ścieżka/do/binarki" >&2; exit 2; fi
if [ ! -f "$APP" ] || [ ! -x "$APP" ]; then echo "brak binarki: $APP (nie istnieje lub nie jest wykonywalna)" >&2; exit 2; fi
for t in Xvfb node "$DRIVER_BIN" "$NATIVE_DRIVER"; do
  command -v "$t" >/dev/null 2>&1 || { echo "brak narzędzia: $t" >&2; exit 2; }
done
mkdir -p "$OUT"

PIDS=()
cleanup() { for p in "${PIDS[@]:-}"; do [ -n "$p" ] && kill "$p" 2>/dev/null; done; for p in "${PIDS[@]:-}"; do [ -n "$p" ] && wait "$p" 2>/dev/null; done; }
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

Xvfb "$DISPLAY_NUM" -screen 0 "$SCREEN" >"$OUT/xvfb.log" 2>&1 & XVFB_PID=$!; PIDS+=($XVFB_PID)
sleep 1
if ! kill -0 "$XVFB_PID" 2>/dev/null; then
  echo "Xvfb nie wystartował na $DISPLAY_NUM (zajęty display? patrz $OUT/xvfb.log)" >&2
  tail -n 5 "$OUT/xvfb.log" >&2
  exit 1
fi
export DISPLAY="$DISPLAY_NUM"
"$DRIVER_BIN" --port "$PORT" --native-driver "$(command -v "$NATIVE_DRIVER")" >"$OUT/tauri-driver.log" 2>&1 & PIDS+=($!)
for _ in $(seq 1 40); do
  if node -e "fetch('http://127.0.0.1:$PORT/status').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))" 2>/dev/null; then break; fi
  sleep 0.5
done

NATIVE_DRIVER_URL="http://127.0.0.1:$PORT" node "$HERE/run-newgame.mjs" "$APP" "$OUT"
RC=$?
echo "wyniki: $OUT (rc=$RC)"
exit "$RC"
