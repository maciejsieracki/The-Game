STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-RZEKI-OKNO-LOD-20261222
GOAL: okno 3D rysuje rzeki sesji jak web: zoomFlags.rivers (LOD) + mgła/riverRevealKeys/landReveal sesji.
ZMIANY/COMMIT: oceniono 9ed28d5f3 vs baza 568d624c1. Diff (10 plików) w allowliście: renderer/src/{gpu.rs,gpu/rivers.rs,gpu/session_map.rs,view/frame.rs}, renderer/tests/gpu_rivers.rs, src-tauri/src/gpu3d/{scene.rs,runtime.rs}, runs/<ID>/ (raport + 2 PNG). Engine/gra/ nietknięte. Przeczytano cały diff: MapScene zapamiętuje riverRevealKeys ostatniej klatki; map_scene_river_batches zwraca pusto przy !zoom.rivers, w innym wypadku RiverFog z last_fog + klucze; runtime przelicza zoomFlags z dystansu kamery i przebudowuje obiekty tylko przy zmianie flag (jak `level === currentZoomLod`). Brak zmian w ewaluatorze.
TESTY (własny świeży worktree, prywatny CARGO_TARGET_DIR usunięty): renderer fmt 0; clippy -D warnings bez gpu 0, z gpu 0; testy gpu_rivers 4, gpu_session_objects 2, shadow_cache 1, view_frame 7, reveal_l12 28 OK ("zoom rivers: base (2,144), revealed (8,408), full idx 408"); lib 114, gpu lib 124 OK. src-tauri fmt 0; clippy --features gpu3d --lib --tests -D warnings -A clippy::incompatible_msrv 0; test --features gpu3d --lib 67/67 OK — sesja 168x120: 115 wstęg, bez mgły (115,24264), z mgłą (5,660), okno z 217 kluczami (5,660); LOD0-3 rzeki są, LOD4 brak; GPU 10194 px różnicy LOD0 vs LOD4. git diff --check 0. Wyniki identyczne z raportem Operatora.
UWAGI (bez wpływu na werdykt): w prawdziwej sesji klucze startowe nie dodają quadów ponad mgłę (5,660 w obu) — efekt kluczy dowiedziony fiksturą renderera; zoomFlags liczone z shadows=false (okno nie czyta tej flagi).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
