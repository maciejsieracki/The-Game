STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-RZEKI-OKNO-LOD-20261222
GOAL: okno 3D rysuje rzeki żywej sesji jak web: zoomFlags.rivers (applyZoomLodDecor) + riverRevealKeys/landReveal z mgły sesji.
ZMIANY/COMMIT: rust-port/renderer/src/{view/frame.rs,gpu/rivers.rs,gpu/session_map.rs,gpu.rs}, rust-port/renderer/tests/gpu_rivers.rs, src-tauri/src/gpu3d/{scene.rs,runtime.rs}, zrzuty okno-rzeki-lod0.png / okno-rzeki-lod4.png. SHA 9ed28d5f3dbc0e555765819eb23154c9153d54a1 (gałąź claude-wip/r3d-rzeki-lod). Zrzuty MD5: lod0 9a57d03c…, lod4 44e8a974…; CARGO_TARGET_DIR usunięty.
POMIAR PRZED: okno (SessionScene::object_batches na bazie 568d624c1) = tylko unit/city/outline — 0 batchy "river:"; session_object_batches: RiverFog land_reveal=false, reveal=None na sztywno, brak flagi zoomFlags.rivers.
POMIAR PO (sesja 168x120, domyślne parametry): wstęgi 115, bez mgły 115 batchy / 24264 indeksów; okno z mgłą + 217 kluczy startRevealKeys = 5 batchy / 660 indeksów; LOD0-3 rzeki są, LOD4 0; zbliżenie nad rzeką: 10194 px różnicy LOD0 vs LOD4 (GPU). Fikstura renderera: base (2,144), z riverRevealKeys (8,408), landReveal = pełne 408.
TESTY: renderer fmt/clippy -D warnings (bez i z gpu) OK; testy gpu_rivers 4, gpu_session_objects 2, shadow_cache 1, view_frame 7, reveal_l12 28 OK; lib 114 / gpu 124 OK. src-tauri fmt OK, clippy --features gpu3d --lib --tests -D warnings -A clippy::incompatible_msrv OK, test --features gpu3d --lib 67/67 OK. git diff --check OK.
BLOKADY: brak. Uwaga: zoomFlags liczone z bazowym shadows=false (okno nie czyta tej flagi).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
