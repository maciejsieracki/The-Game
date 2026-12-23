#!/usr/bin/env bash
# Negative test of the high reference
# (R-CLAUDE-R3D-D1-REFERENCJA-HIGH-LLVMPIPE-20261223): with Mesa's EGL driver
# hidden, render-web.mjs at quality high must fail, never draw the frame with
# SwiftShader. The same call with the driver visible must pass first, so the
# failure is the driver's.
# Usage: check-reference.sh <work-dir> <scene-result-dir>
#   (work-dir of run.sh; a directory with map.json + scene.json, e.g.
#    $CARGO_TARGET_DIR/web_compare/high/terrain)
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
WORK=${1:?work dir}
SCENE=${2:?scene result dir}
export NODE_PATH="$WORK/gra/node_modules"
node --test "$HERE/reference.test.mjs"
unset WEB_COMPARE_ANGLE
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
render() {
  WEB_COMPARE_QUALITY=high WEB_COMPARE_SCENE_JSON="$SCENE/scene.json" \
    node "$HERE/render-web.mjs" "$WORK/bundle.js" "$SCENE/map.json" "$TMP/web.png"
}
render
if __EGL_VENDOR_LIBRARY_FILENAMES=/nonexistent.json render; then
  echo "check-reference.sh: high frame accepted without the Mesa EGL driver" >&2
  exit 1
fi
echo "check-reference.sh: high needs llvmpipe (missing driver = error) → OK"
