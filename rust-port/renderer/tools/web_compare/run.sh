#!/usr/bin/env bash
# Full web ↔ Rust screenshot comparison (R-CLAUDE-R3D-OFFSCREEN-B, scenes:
# R-CLAUDE-R3D-WEB-COMPARE-SCENY-20261222).
# Usage: run.sh <work-dir>   (work-dir outside the repo; delete it afterwards)
# Env: CARGO_TARGET_DIR (Rust frame + map.json + scene.json land in
#      $CARGO_TARGET_DIR/web_compare, each scene's results in
#      $CARGO_TARGET_DIR/web_compare/<scene>),
#      WEB_COMPARE_SCENES (space separated, default "terrain"; known:
#      terrain rivers fog cities units large),
#      RUN_DIR (optional: copy web/rust/diff png + metrics.json there, into
#      <scene>/ subfolders),
#      CHROMIUM_PATH (default /usr/bin/google-chrome).
# Exit 1 when any scene breaks the thresholds of compare.mjs (every scene is
# still run and reported).
set -euo pipefail
WORK=${1:?work dir}
HERE=$(cd "$(dirname "$0")" && pwd)
CRATE=$(cd "$HERE/../.." && pwd)
TARGET=${CARGO_TARGET_DIR:-$CRATE/target}
SCENES=${WEB_COMPARE_SCENES:-terrain}
OUT="$TARGET/web_compare"
BUNDLE=$("$HERE/build-web.sh" "$WORK")
export NODE_PATH="$WORK/gra/node_modules"
FAILED=()
for SCENE in $SCENES; do
  case "$SCENE" in
    terrain) RUST_SCENE="" ;;
    rivers|fog|cities|units|large) RUST_SCENE="$SCENE" ;;
    *) echo "unknown scene: $SCENE" >&2; exit 2 ;;
  esac
  echo "=== scene $SCENE"
  (cd "$CRATE" && WEB_COMPARE_SCENE="$RUST_SCENE" cargo test --features gpu --test gpu_web_compare -- --nocapture)
  DEST="$OUT/$SCENE"
  mkdir -p "$DEST"
  cp "$OUT/rust.png" "$OUT/map.json" "$OUT/scene.json" "$DEST/"
  WEB_COMPARE_SCENE_JSON="$DEST/scene.json" node "$HERE/render-web.mjs" "$BUNDLE" "$DEST/map.json" "$DEST/web.png"
  if ! node "$HERE/compare.mjs" "$DEST/web.png" "$DEST/rust.png" "$DEST/diff.png" --json "$DEST/metrics.json"; then
    FAILED+=("$SCENE")
  fi
  # Optional: copy the results into a run folder (e.g.
  # dyspozycje/autobot/runs/<ID>/web_compare/<scene>) when RUN_DIR is set.
  if [ -n "${RUN_DIR:-}" ]; then
    mkdir -p "$RUN_DIR/$SCENE"
    cp "$DEST/web.png" "$DEST/rust.png" "$DEST/diff.png" "$DEST/metrics.json" "$DEST/scene.json" "$RUN_DIR/$SCENE/"
    echo "copied results to $RUN_DIR/$SCENE"
  fi
done
if [ "${#FAILED[@]}" -gt 0 ]; then
  echo "scenes over the thresholds: ${FAILED[*]}"
  exit 1
fi
echo "all scenes within the thresholds: $SCENES"
