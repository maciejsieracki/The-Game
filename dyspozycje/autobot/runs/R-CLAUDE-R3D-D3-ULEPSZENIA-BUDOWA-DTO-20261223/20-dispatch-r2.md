# DISPATCH R-CLAUDE-R3D-D3-ULEPSZENIA-BUDOWA-DTO-20261223, round 2 (D3 item 2, includes WYCINKA-LASU-DTO)
ROUND: 2/10. DOMAIN: GAME (3D data). MODEL: sonnet/high for all roles.
TRIGGER: round 1 (10..12-*.md) ended without code because the engine had no clearing state. D6-21 is now on wip, so the source exists.
BASE: 19fb18e793 (D3 shared branch merged with wip 528d00362; it touches render_frame.rs, so this topic is stacked on it). Branch claude-wip/d3-wycinka.

## GOAL
render_session carries, per hex, "forest clearing in progress" from PlayableGame::hex_clearing, so that the 3D side (D1, separate topic) can draw exactly what web draws. Nothing beyond web.

## Reference (web pin 07d2fbd72, verify each line yourself)
- gra/src/main.ts:16958-16973 spawnClearingMesh: one visual layer ['wyrab'], buildImprovementVisual(layers, {}, ROAD_MASK_NONE), position axialToWorld(q,r,HEX_R), y = improvementMeshPlacement(q,r,['wyrab']).
- :16975-16983 syncClearingMeshesFromState: one mesh per key of hexClearingStates, for EVERY owner; :16949-16956 removal.
- :16651-16690 start (player), :40180-40196 start (automation), :47318 save load; :38710-38755 end after ticks; :16172-16173 and :16199-16200 early end (city founded / forest removed under city).
- turnsLeft does not change the image (checked in round 1). Do not add it unless web draws or shows it on the map; if a hover panel shows it, list it as a candidate, do not add.
- Model itself: gra/src/render/improvements.ts:359 `case 'wyrab': return wyrab();`. Write in the report a detailed description of that model (parts, shapes, sizes, colors, offsets, with file:line) as input for D1. Do not draw it here.
- Also check fog: does web hide the clearing mesh on unexplored / non-visible hexes? Follow web and cite lines.

## ACCEPTANCE (TRUE/FALSE)
1. A field on the hex DTO (compact and full format) set from PlayableGame::hex_clearing through session_render_frame; absent/false otherwise.
2. Test drives the engine through commands: start, next turn, finish after 3 turns, undo in the same turn, city founded on the hex, save/load. The test must fail when the source wiring is removed. No injected DTO values.
3. The gap entry "hexState[] wycinka w toku" in render_frame.rs (RenderFrameGap) is removed or corrected.
4. Compact payload stays under the 500 000 B limit (payload_limit -- --ignored, report the largest value); if the wire layout changes, update the front decoder and its tests.
5. Web-vs-port table in the report: every clearing start/end path with web line and port source.
6. Green: engine tests (cargo test, whole crate), view-model and client if touched, src-tauri --lib and --lib --features gpu3d, front node tests and tsc if the decoder changes, clippy -D warnings, fmt, node tools/bramki-przed-push.mjs (KOD-EN: comments and test names in English).

## ALLOWLIST
rust-port/engine/src/** only render DTO and its data source (not domain/mapgen/**, no game rules); rust-port/view-model/src/** only this field; src-tauri/src/render_payload.rs; DTO decoder in src-tauri/frontend-v2 only if the wire format changes; tests of these modules (tests/suites via python3 tests/suites/generate.py); this run directory.
NOT: src-tauri/src/gpu3d/** (D2), rust-port/renderer/src/** (D1), gra/.

## RULES
Cargo: cargo +1.100.1, CARGO_INCREMENTAL=0, CARGO_PROFILE_DEV_DEBUG=0, CARGO_PROFILE_TEST_DEBUG=0, CARGO_BUILD_JOBS=2, private CARGO_TARGET_DIR under scratchDir, delete it after gates (disk is shared and small). No npm run build/dev in gra/. No git add -A. No push, merge, PR, deploy. Never stop processes by name pattern. Commit footer without model names: Co-Authored-By: Claude <noreply@anthropic.com>. Reports in Polish. A gate that was not run is reported as not checked, never as green.
