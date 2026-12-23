STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-GRANICE-STREF-20261222
GOAL: granice państw na mapie 3D jak web; r3 (wg dopisku dispatchu): merge --no-ff f668ff23a z zachowaniem granic + zaznaczenia + picku, CI run.sh all łapie borders z --require-roi.
ZMIANY/COMMIT: 95388d11a2d009253ed123fb358abb9b997ad6ff (merge, rodzice aaa021ab8 + f668ff23a) na claude-wip/r3d-granice. Pliki rozwiązane: src-tauri/src/gpu3d/scene.rs (importy: map_scene_territory_batches + SiegeBatchCache, usunięty nieużywany scene_batches; testy window_draws_territory_borders_of_the_live_session i window_pick_hex_uses_terrain_meshes oba zachowane), rust-port/renderer/tools/web_compare/run.sh (wersja CI z f668ff23a + ROI_SCENES="cities units borders"). Pasy granic dalej w object_batches.
TESTY: PRZED: merge = 2 konflikty (scene.rs 3 hunki, run.sh 4 hunki). PO: src-tauri --features gpu3d --lib 81 passed/0 failed/1 ignored (w tym granice i pick); renderer --features gpu 905/0; renderer bez gpu 802/0; clippy src-tauri (-D warnings -A clippy::incompatible_msrv) OK; clippy renderer --features gpu --all-targets OK; fmt OK (oba); diff --check OK. run.sh --list-scenes = "terrain rivers fog cities units large borders", --list-roi-scenes = "cities units borders" (borders także automatycznie z "roi" w scene.json). WEB_COMPARE_SCENES=all run.sh rc=0, borders frame=PASS roi=PASS (36 prostokątów), "all scenes within the thresholds".
BLOKADY: brak. Uwaga: prompt mówi "Runda 1/5", dispatch ma dopisek RUNDA 3 — wykonano GOAL r3.
RUNDY: 3/5 (wg dispatchu; prompt workflow: 1/5)
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
