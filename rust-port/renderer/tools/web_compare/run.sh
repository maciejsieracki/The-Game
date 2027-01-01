#!/usr/bin/env bash
# Full web ↔ Rust screenshot comparison (R-CLAUDE-R3D-OFFSCREEN-B, scenes:
# R-CLAUDE-R3D-WEB-COMPARE-SCENY-20261222).
# Usage: run.sh <work-dir>   (work-dir outside the repo; delete it afterwards)
# Env: CARGO_TARGET_DIR (Rust frame + map.json + scene.json land in
#      $CARGO_TARGET_DIR/web_compare, each scene's results in
#      $CARGO_TARGET_DIR/web_compare/<scene>),
#      WEB_COMPARE_SCENES (space separated, default "terrain"; `all` = every
#      scene of `run.sh --list-scenes`, read from the scene list asserted in
#      tests/gpu_web_compare.rs, so a new scene there needs no edit here),
#      WEB_COMPARE_OUT (optional subfolder: results land in
#      $CARGO_TARGET_DIR/web_compare/<out>/<scene> and RUN_DIR/<out>/<scene>,
#      e.g. `medium` / `high` so the two CI steps do not overwrite each other),
#      RUN_DIR (optional: copy web/rust/diff png + metrics.json there, into
#      <scene>/ subfolders),
#      CHROMIUM_PATH (default /usr/bin/google-chrome).
#      WEB_COMPARE_DROP_OBJECT=1 (negative test: the first city / unit is left
#      out of the Rust frame only, so its ROI must fail),
#      WEB_COMPARE_DROP_INDEX=<k> (the same with the k-th object alone;
#      map-object scenes and trade_routes only).
#      WEB_COMPARE_LABEL_SCALE=<s> (negative test of the labels_* scenes: the
#      labels of the Rust frame scaled by <s>, so their ROI must fail).
#      WEB_COMPARE_DROP_LABEL=<prefix> (negative test of the labels_* scenes:
#      the labels starting with <prefix>, e.g. `stack:`, left out of the Rust
#      frame only, so their ROI must fail).
#      WEB_COMPARE_KEEP_INTACT=<wonderId|all> (wonder_ruins*: the standing
#      wonder instead of its ruin in the Rust frame), WEB_COMPARE_KEEP_BODY=
#      <wonderId|all> (there: the body of the standing wonder under the grey
#      banner; there WEB_COMPARE_DROP_LABEL and _SWAP_LABEL take wonder ids too,
#      README "Wonder ruins").
#      WEB_COMPARE_DROP_LABEL also works in token_signs / general_ring*
#      (`stars:`, `commander:`, `barracks:`, `forge:`, `owner:`, `general:`;
#      `stars:` has its own ROIs in token_signs only; general_ring* fail
#      through commander:311 and commander:314, whose ROIs contain the
#      stars; no ROI catches the missing star of 313), and in move_range
#      (`highlight`: the range discs, `target`: the attack target marks), in
#      siege (`disc`, `ring`, `sprite`, `camp`) and in build_highlight
#      (`build`, `found`, `mine-tint`, `mine-border`, `ghost-improvement`,
#      `ghost-city`).
#      WEB_COMPARE_NO_PULSE=1 (`siege`: marks without `pulse`),
#      WEB_COMPARE_EXTRA_HEX=1 (`build_highlight`: a forbidden hex highlighted):
#      negative tests. WEB_COMPARE_WRONG_OPACITY=1 (`build_highlight`): a
#      diagnostic, the thresholds do not catch it (README).
#      In relief_objects, galley, herd_oasis, roads, terraces and unit_plates the value is the label of
#      a ROI (`city@12,13`, `hull@8,14`, `pig@5,5`, `link@18,10>19,10`): that
#      object alone is left out.
#      So it is in map_flat, map_flattened, map_hills, map_mountains and
#      map_forest (`fort@14,7`, `zloze_sol@16,7`, without the `#<i>` of a deposit ROI);
#      So it is in fog_sight, stack_moved, unit_embarked and city_entered
#      (`forest@14,7`, `badge@16,6`, `stack@12,7`); WEB_COMPARE_MOVE=undimmed|
#      fogless|no-boat|behind|flat-order|mover|forest-kept|no-cast breaks one rule of
#      the Rust frame there (README, "After a march, under the fog").
#      WEB_COMPARE_SWAP_LABEL=<label>=<key> draws another improvement or
#      `zloze` key there.
#      WEB_COMPARE_KEEP_DECOR=<label> (relief_objects: the `relief@`, `shore@`
#      or `forest@` of one hex stays under the city / wonder in the Rust frame;
#      terraces: `terraces@q,r`, the hill solid stays under these terraces).
#      WEB_COMPARE_WALLS=missing|stone_for_palisade|era|colour (negative tests
#      of walls_stone_age / walls_greek / walls_rome: no wall, stone instead of
#      the palisade, the other age, the complementary owner colour in the Rust
#      frame only; stone_for_palisade draws the same stone age model in
#      walls_stone_age, as the web).
#      WEB_COMPARE_UNLIT_PLATES=1 (`unit_plates`: plates without the light of
#      the scene, their ROI must fail).
#      WEB_COMPARE_WRONG_SIGNS=1 (negative test of these scenes: wrong levels,
#      medallions and band in the Rust frame, so their ROI must fail; every
#      transparent object keeps its place, so the draw order is still checked
#      in full, see below).
#      In the battle_* scenes WEB_COMPARE_DROP_LABEL is a kind of element
#      (`crown`, `trunk`, `hill`, `shrub`, `water`, `rock`, `grass`, `pebble`,
#      `bush`, `tile`, `ground`, `margin`, `frame`, `wall`, `gate`, `tower`,
#      `house`, `gable`, `flat-roof`, `zone-light`, `zone-tiles`, `zone-enemy`,
#      `zone-enemy-grey`, `zone-line`), in battle_units* also a part of one unit
#      (`unit@<id>`, `frame@`, `hp@`, `morale@`, `ammo@`, `flag@`), and
#      WEB_COMPARE_BATTLE=palette|no-shadow|no-fog|first-fog|no-fill|no-tone|
#      background|aliased gives the Rust frame that wrong setting, or
#      wrong-side|wrong-hp|wrong-morale|wrong-ammo|wrong-owner|wrong-facing|
#      flat-bars|other-moment (battle_units*) wrong units, shot-turned|
#      shot-flat|other-moment (battle_shots*) wrong projectiles, ram-still|
#      stone-still|other-moment (battle_machines_*) siege machines without
#      motion or at another moment (WEB_COMPARE_DROP_LABEL also takes `head@`,
#      `arm@` and `stone@<id>` there), or order-color|order-reversed
#      (battle_orders*) wrong arrow colours / creation order; with
#      WEB_COMPARE_BATTLE_DATA=1 the comparison of settings and objects in the
#      page stays on and has to fail (README, "Battle board").
#      WEB_COMPARE_BATTLE=no-rubble|rubble-seed|wall-kept|tower-kept|gate-kept
#      (battle_breach_*): no rubble, the rubble of another seed, a hidden wall
#      segment, tower or gate left standing (README, "Breaches").
#      battle_towers_*: WEB_COMPARE_DROP_LABEL=tower@<row> or shot@,
#      WEB_COMPARE_BATTLE=tower-kept (a broken tower stays; README, "Wall towers").
#      In the battle_deploy* scenes WEB_COMPARE_DROP_LABEL is also
#      `zone-enemy-dark`, `zone-line-gold|zone-line-blue|zone-line-red`,
#      `ring@<id>`, `ghost-disc`, `ghost-ring`, `ghost-anchor`, `outline`, and
#      WEB_COMPARE_BATTLE=ghost-colour|ghost-shift|zone-shift|edge-swap|
#      dash-solid a wrong colour, place or dash of the deploy overlays (README,
#      "Deploy phase").
#      WEB_COMPARE_SHADOW=off|shift:<dx>,<dz>|units (negative tests of the
#      `shadow:*` ROIs of the city / unit scenes, high only: the Rust frame
#      without shadows, with the city shadows moved by world units, or with
#      casting units; those ROIs must fail; `off` also in `siege`).
#      WEB_COMPARE_DROP_COAST=<layer> (negative test of `coast` / `shore`: the
#      coast layer waterPool / waterEdge / waterLagoon / waterTongue /
#      landSand left out of the Rust frame only, so its ROI must fail).
#      WEB_COMPARE_NO_RIVERS=1 (negative test of `rivers` and `reveal_*`: no
#      river in the Rust frame, so the ribbon ROIs must fail).
#      WEB_COMPARE_REVEAL=off (`reveal_*`: the Rust frame without the reveal),
#      no-ocean (`reveal_land`: ocean hidden) or no-plane (`reveal_land`: the
#      ocean plane alone, seen by the data comparison only); with
#      WEB_COMPARE_REVEAL_DATA=1 the page still compares the drawn data.
#      WEB_COMPARE_ZOOM=late|early|off|keep-decor|keep-shadows|keep-rivers
#      (negative tests of the zoom_* scenes: the Rust thresholds 1 unit
#      farther / closer or never switching, or one switch of the frame left
#      off; README, "Zoom-out thresholds").
#      WEB_COMPARE_TERRAIN=color:<kind>=<other>|solid:<kind>=<r>,<g>,<b>|
#      height:<kind>=<dy>|patch:<kind>=<scale>|swap:<kind>=<other>|drop:<kind>
#      (negative tests of terrain_flat, terrain_relief and terrain_water:
#      colour, solid colour, height, colour of a part of a face or whole
#      terrain of one hex wrong in the Rust frame, or a kind without ROI); WEB_COMPARE_TERRAIN_ROI_ONLY=1 there leaves the exact
#      prism and solid comparison of entry.ts out, so the ROIs alone judge
#      (README, "Terrain kinds").
#      WEB_COMPARE_HIDPI=canvas|frame|no-lines (negative tests of `hidpi_*`,
#      Rust frame only): badges painted at scale 1 or the whole frame drawn at
#      CSS size and stretched (both fail the size comparison of the page, so
#      the web render fails and compare.mjs does not run here; their ROIs fail
#      when compare.mjs is run by hand against a good web frame), or no city
#      outlines (line ROIs fail).
#      The negative tests above (and WEB_COMPARE_WRONG_CLOUDS=1), except
#      WEB_COMPARE_WRONG_SIGNS and, as their objects are opaque and not in the
#      draw order, WEB_COMPARE_DROP_INDEX and WEB_COMPARE_DROP_COAST, set
#      `webOnlyAllowed` in scene.json: a web object missing in Rust is then left
#      to the ROIs; in any other run it fails the scene (`checkDrawOrder`).
#      WEB_COMPARE_WRONG_COLOR=1 / _WRONG_RELATION=1 (`borders_multi`: one
#      state in another civ / relation colour; _WRONG_COLOR also in `move_range`:
#      colours of discs and target marks swapped, `siege` and
#      `build_highlight`, and both in `owner_colors`: fallback owner colours /
#      war and no war swapped, there with `webOnlyAllowed`, a war ring is
#      gone), _WRONG_FACING=1 (`unit_moved`, `unit_march`: the unit turned by
#      90 degrees) and _WRONG_SIGNS=1:
#      negative tests that move no transparent object, so the draw order is
#      still checked in full.
#      WEB_COMPARE_RIVER_OVERLAY=1 (diagnostic of `rivers`: units, selection,
#      highlight, route and borders over the river on both sides; the draw
#      order is compared where they overlap, `checkDrawOrder` of entry.ts).
# WEB_COMPARE_QUALITY=high / low: the web page and the Rust frame at that map
# quality (unset = medium). `low` is the game bundle renderQuality +
# mapDetailQuality low; `checkLowQuality` of entry.ts fails a scene whose web
# or Rust frame is not low. WEB_COMPARE_LOW=medium|full-coast|full-clouds|
# shadows|msaa (negative tests of a low run): the Rust frame of the medium
# run, with the full-detail coast, with 36 clouds, with the shadows or with the
# MSAA of high; each must FAIL (README, "Quality low").
# ROI scenes (`run.sh --list-roi-scenes`: ROI_SCENES below, plus any scene
# whose scene.json carries a `roi` key) run compare.mjs with --require-roi: a
# scene.json without `roi` rectangles fails the scene.
# `run.sh --list-scenes` / `--list-roi-scenes` print the lists and exit (no
# work dir needed; used by the CI job).
# Reference rasteriser of the web frame (reference.mjs,
# R-CLAUDE-R3D-D1-REFERENCJA-HIGH-LLVMPIPE-20261223): SwiftShader in medium
# and low,
# Mesa llvmpipe with MSAA 4x at WEB_COMPARE_QUALITY=high (without MSAA for the
# scenes with their own lower quality, listed in reference.mjs). The renderer string
# and sample count are read back from WebGL (web-gl.json, metrics.json
# `reference`); another rasteriser or a missing driver is an error, never a
# fallback. WEB_COMPARE_ANGLE (render-web.mjs) is a diagnostic override: the
# metrics are printed, the scene FAILs.
# Exit 1 when any scene breaks the thresholds of compare.mjs, for the whole
# frame or any object ROI (every scene is still run and reported), or when a
# scene's Rust output is missing (skipped GPU test).
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
CRATE=$(cd "$HERE/../.." && pwd)
# Object scenes whose scene.json must carry `roi` (a missing `roi` there is a
# FAIL, never a frame-only PASS).
ROI_SCENES="cities units improvements resources villages coast clouds selection borders metals animals camps hills wonders wonders_b wonders_c wonders_d cities-size units_era units_era_b units_era_c fog_edge clouds_low clouds_medium labels_min_city labels_min_unit labels_max labels_min_icons labels_min_fields labels_max_icons shore culture_religion_range city_okolica worker_fields rivers fog_objects borders_multi unit_moved unit_march small_objects token_signs general_ring general_ring_far move_range trade_routes relief_objects galley herd_oasis roads siege build_highlight terraces unit_plates owner_colors battle_field battle_desert battle_siege battle_field_near map_flat map_flattened map_hills map_mountains map_forest zoom_one_near zoom_one_far zoom_two_near zoom_two_far zoom_three_near zoom_three_far zoom_four_near zoom_four_far lite_medium_at lite_medium_above lite_large_at lite_large_above river_fast_below river_fast_at unit_set_a unit_set_b unit_set_c unit_set_d unit_set_e revolt revolt_far wonder_ruins wonder_ruins_b wonder_ruins_c walls_stone_age walls_greek walls_rome battle_units battle_units_siege battle_units_move battle_units_attack fog_sight stack_moved unit_embarked city_entered reveal_land reveal_rivers deferred_token battle_shots battle_shots_siege terrain_flat terrain_relief terrain_water battle_breach_wall battle_breach_gate battle_breach_palisade hidpi_quarter hidpi_half hidpi_double battle_orders battle_orders_preview battle_orders_target battle_towers_stone battle_towers_palisade battle_towers_destroyed battle_towers_volley battle_machines_strike battle_machines_recoil battle_deploy battle_deploy_hover battle_deploy_blocked battle_deploy_drag battle_deploy_def"
# Every scene: the one-line `const SCENES` of tests/gpu_web_compare.rs
# (asserted by `web_compare_scene_exports_rust_frame_and_map`), "" = terrain.
list_scenes() {
  local line
  line=$(grep -E '^const SCENES: &\[&str\] = &\["", *"[a-z_-]+"' "$CRATE/tests/gpu_web_compare.rs" | head -n1)
  if [ -z "$line" ]; then
    echo "run.sh: scene list not found in tests/gpu_web_compare.rs" >&2
    return 2
  fi
  echo "$line" | grep -oE '"[a-z_-]*"' | tr -d '"' | sed 's/^$/terrain/' | tr '\n' ' ' | sed 's/ $//'
  echo
}
case "${1:-}" in
  --list-scenes) list_scenes; exit ;;
  --list-roi-scenes) echo "$ROI_SCENES"; exit ;;
esac
KNOWN=$(list_scenes)
WORK=${1:?work dir}
TARGET=${CARGO_TARGET_DIR:-$CRATE/target}
SCENES=${WEB_COMPARE_SCENES:-terrain}
if [ "$SCENES" = all ]; then SCENES=$KNOWN; fi
OUT="$TARGET/web_compare"
SUB=${WEB_COMPARE_OUT:+$WEB_COMPARE_OUT/}
BUNDLE=$("$HERE/build-web.sh" "$WORK")
export NODE_PATH="$WORK/gra/node_modules"
FAILED=()
for SCENE in $SCENES; do
  case " $KNOWN " in
    *" $SCENE "*) ;;
    *) echo "unknown scene: $SCENE (known: $KNOWN)" >&2; exit 2 ;;
  esac
  RUST_SCENE="$SCENE"
  if [ "$SCENE" = terrain ]; then RUST_SCENE=""; fi
  echo "=== scene $SCENE"
  # Never reuse the frame of a previous scene: a skipped GPU test (no
  # adapter) writes nothing, which must fail here (R-CLAUDE-R3D-WEB-COMPARE-ROI).
  DEST="$OUT/$SUB$SCENE"
  rm -f "$OUT/rust.png" "$OUT/map.json" "$OUT/scene.json" "$OUT/rust_lit.png" "$OUT/rust_dark.png" "$OUT/rust_before.png"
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
  # The frame before the breach (battle_breach_*), to look at.
  if [ -f "$OUT/rust_before.png" ]; then cp "$OUT/rust_before.png" "$DEST/"; fi
  # Ends of the shadow layer (scenes with `layer` ROIs, see compare.mjs).
  if grep -q '"layer"' "$DEST/scene.json"; then cp "$OUT/rust_lit.png" "$OUT/rust_dark.png" "$DEST/"; fi
  # Window size of the web page: `frame` of scene.json (labels_max: 4K),
  # else the default of render-web.mjs.
  read -r -a FRAME <<<"$(node -p 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).frame?.join(" ") ?? ""' "$DEST/scene.json")"
  # The battle scenes have their own bundle (battle_entry.ts).
  PAGE="$BUNDLE"
  case "$SCENE" in battle_*) PAGE="$WORK/battle.js" ;; esac
  # A label scene fails here when a distance, LOD level or label box differs
  # (`checkLabels` of entry.ts); the other scenes still run.
  if ! WEB_COMPARE_SCENE_NAME="$SCENE" WEB_COMPARE_SCENE_JSON="$DEST/scene.json" node "$HERE/render-web.mjs" "$PAGE" "$DEST/map.json" "$DEST/web.png" "${FRAME[@]}"; then
    echo "scene $SCENE: web render failed" >&2
    FAILED+=("$SCENE")
    continue
  fi
  # ROI gate: scene.json carries `roi` in the ROI scenes; there a missing /
  # empty `roi` is a FAIL (--require-roi), not a PASS.
  REQUIRE_ROI=()
  case " $ROI_SCENES " in *" $SCENE "*) REQUIRE_ROI=(--require-roi) ;; esac
  if grep -q '"roi"' "$DEST/scene.json"; then REQUIRE_ROI=(--require-roi); fi
  if ! node "$HERE/compare.mjs" "$DEST/web.png" "$DEST/rust.png" "$DEST/diff.png" --json "$DEST/metrics.json" --roi "$DEST/scene.json" "${REQUIRE_ROI[@]}" \
    --web-gl "$DEST/web-gl.json" --quality "${WEB_COMPARE_QUALITY:-medium}" --scene "$SCENE"; then
    FAILED+=("$SCENE")
  fi
  # Optional: copy the results into a run folder (e.g.
  # dyspozycje/autobot/runs/<ID>/web_compare/<scene>) when RUN_DIR is set.
  if [ -n "${RUN_DIR:-}" ]; then
    mkdir -p "$RUN_DIR/$SUB$SCENE"
    cp "$DEST/web.png" "$DEST/rust.png" "$DEST/diff.png" "$DEST/metrics.json" "$DEST/scene.json" "$DEST/web-gl.json" "$RUN_DIR/$SUB$SCENE/"
    echo "copied results to $RUN_DIR/$SUB$SCENE"
  fi
done
if [ "${#FAILED[@]}" -gt 0 ]; then
  echo "scenes over the thresholds or with a wrong reference: ${FAILED[*]}"
  exit 1
fi
echo "all scenes within the thresholds: $SCENES${WEB_COMPARE_QUALITY:+ (quality $WEB_COMPARE_QUALITY)}"
