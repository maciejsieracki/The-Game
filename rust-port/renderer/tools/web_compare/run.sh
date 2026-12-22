#!/usr/bin/env bash
# Full web ↔ Rust screenshot comparison (R-CLAUDE-R3D-OFFSCREEN-B).
# Usage: run.sh <work-dir>   (work-dir outside the repo; delete it afterwards)
# Env: CARGO_TARGET_DIR (Rust frame + map.json land in $CARGO_TARGET_DIR/web_compare),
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
