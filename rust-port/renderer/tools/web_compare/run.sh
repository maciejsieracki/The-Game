#!/usr/bin/env bash
# Full web ↔ Rust screenshot comparison (R-CLAUDE-R3D-OFFSCREEN-B).
# Usage: run.sh <work-dir>   (work-dir outside the repo; delete it afterwards)
# Env: CARGO_TARGET_DIR (Rust frame + map.json land in $CARGO_TARGET_DIR/web_compare),
#      RUN_DIR (optional: copy web/rust/diff png + metrics.json there),
#      CHROMIUM_PATH (default /usr/bin/google-chrome).
set -euo pipefail
WORK=${1:?work dir}
HERE=$(cd "$(dirname "$0")" && pwd)
CRATE=$(cd "$HERE/../.." && pwd)
TARGET=${CARGO_TARGET_DIR:-$CRATE/target}
(cd "$CRATE" && cargo test --features gpu --test gpu_web_compare -- --nocapture)
OUT="$TARGET/web_compare"
BUNDLE=$("$HERE/build-web.sh" "$WORK")
export NODE_PATH="$WORK/gra/node_modules"
node "$HERE/render-web.mjs" "$BUNDLE" "$OUT/map.json" "$OUT/web.png"
node "$HERE/compare.mjs" "$OUT/web.png" "$OUT/rust.png" "$OUT/diff.png" --json "$OUT/metrics.json"
# Optional: copy the results into a run folder (e.g.
# dyspozycje/autobot/runs/<ID>/web_compare) when RUN_DIR is set.
if [ -n "${RUN_DIR:-}" ]; then
  mkdir -p "$RUN_DIR"
  cp "$OUT/web.png" "$OUT/rust.png" "$OUT/diff.png" "$OUT/metrics.json" "$RUN_DIR/"
  echo "copied results to $RUN_DIR"
fi
