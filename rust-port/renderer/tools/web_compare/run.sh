#!/usr/bin/env bash
# Full web ↔ Rust screenshot comparison (R-CLAUDE-R3D-OFFSCREEN-B, scenes:
# R-CLAUDE-R3D-WEB-COMPARE-SCENY-20261222).
# Usage: run.sh <work-dir>   (work-dir outside the repo; delete it afterwards)
# Env: CARGO_TARGET_DIR (Rust frame + map.json + scene.json land in
#      $CARGO_TARGET_DIR/web_compare, each scene's results in
#      $CARGO_TARGET_DIR/web_compare/<scene>),
#      WEB_COMPARE_SCENES (space separated, default "terrain"; known:
#      terrain rivers fog cities units large borders),
#      RUN_DIR (optional: copy web/rust/diff png + metrics.json there, into
#      <scene>/ subfolders),
#      CHROMIUM_PATH (default /usr/bin/google-chrome).
#      WEB_COMPARE_DROP_OBJECT=1 (negative test: the first city / unit is left
#      out of the Rust frame only, so its ROI must fail).
# The object scenes (cities, units) and borders run compare.mjs with --require-roi: a
# scene.json without `roi` rectangles fails the scene.
# Exit 1 when any scene breaks the thresholds of compare.mjs, for the whole
# frame or any object ROI (every scene is still run and reported), or when a
# scene's Rust output is missing (skipped GPU test).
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
    rivers|fog|cities|units|large|borders) RUST_SCENE="$SCENE" ;;
    *) echo "unknown scene: $SCENE" >&2; exit 2 ;;
  esac
  echo "=== scene $SCENE"
  # Never reuse the frame of a previous scene: a skipped GPU test (no
  # adapter) writes nothing, which must fail here (R-CLAUDE-R3D-WEB-COMPARE-ROI).
  DEST="$OUT/$SCENE"
  rm -f "$OUT/rust.png" "$OUT/map.json" "$OUT/scene.json"
  rm -rf "$DEST"
  (cd "$CRATE" && WEB_COMPARE_SCENE="$RUST_SCENE" cargo test --features gpu --test gpu_web_compare -- --nocapture)
  for F in rust.png map.json scene.json; do
    if [ ! -f "$OUT/$F" ]; then
      echo "scene $SCENE: $OUT/$F not written (GPU test skipped?)" >&2
      exit 1
    fi
  done
  mkdir -p "$DEST"
  cp "$OUT/rust.png" "$OUT/map.json" "$OUT/scene.json" "$DEST/"
  WEB_COMPARE_SCENE_JSON="$DEST/scene.json" node "$HERE/render-web.mjs" "$BUNDLE" "$DEST/map.json" "$DEST/web.png"
  # ROI gate: scene.json carries `roi` in the object scenes (cities, units);
  # there a missing / empty `roi` is a FAIL (--require-roi), not a PASS.
  REQUIRE_ROI=()
  case "$SCENE" in cities|units|borders) REQUIRE_ROI=(--require-roi) ;; esac
  if ! node "$HERE/compare.mjs" "$DEST/web.png" "$DEST/rust.png" "$DEST/diff.png" --json "$DEST/metrics.json" --roi "$DEST/scene.json" "${REQUIRE_ROI[@]}"; then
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
