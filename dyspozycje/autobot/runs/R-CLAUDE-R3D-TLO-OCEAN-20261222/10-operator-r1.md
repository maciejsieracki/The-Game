STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-TLO-OCEAN-20261222
GOAL: tło i mgła sceny przy oceanie jak web (pin 07d2fbd72, gra/src/render/scene.ts:3649-3652): background = palette.deepOcean przy widocznym backdropie (FOG_HIDDEN_COLOR przy ukrytym), scene.fog = null przy ukrytym backdropie; okno i offscreen.
ZMIANY/COMMIT (allowlista: rust-port/renderer/**, src-tauri/src/**, runs/<ID>/):
- rust-port/renderer/src/gpu/fog_of_war.rs: deep_ocean_clear_color() (0x487892), map_scene_background(scene) (deepOcean / FOG_HIDDEN_COLOR), backdrop_scene_fog(effects, show) (fog=None przy ukrytym oceanie), testy jednostkowe background_tests (2).
- rust-port/renderer/src/gpu.rs: re-eksport nowych funkcji.
- rust-port/renderer/src/gpu/session_map.rs: render_session_world_cached (offscreen z efektami) podaje backdrop_scene_fog(effects, show) — mgła sceny wyłączana przy ukrytym oceanie jak web :3652.
- src-tauri/src/gpu3d/scene.rs: SessionScene::world_batches czyści na map_scene_background(scene) zamiast CLEAR_COLOR (CLEAR_COLOR zostaje tylko dla klatki przed zbudowaniem sceny; komentarz poprawiony). Ścieżka okna używa FrameEffects::NONE (brak mgły sceny) — nie ma czego wyłączać.
- rust-port/renderer/tests/view_frame.rs: test gpu window_background_is_deep_ocean_only_with_the_backdrop (oba przypadki).
- rust-port/renderer/tests/gpu_session_shadow_cache.rs: referencja „uncached” używa backdrop_scene_fog(&fx, show) (mapa 168x120 z ukrytym oceanem — bez tego klatka referencyjna miała mgłę, której web nie ma; test padał po zmianie, to oczekiwany skutek).
- runs/<ID>/web_compare-przed, web_compare-po (PNG + metrics.json), 10-operator-r1.md.
- Offscreen: backdrop_clear pozostaje parametrem wywołującego (web_compare używa tła buildScene d4e0e8, nie setFog); deep_ocean_clear_color() dostępne dla wywołujących.
TESTY:
- PRZED web_compare: FULL MAE 0.96 RMSE 7.10 BAD 0.81% SSIM 0.9518; MASKED MAE 0.85 SSIM 0.9573 → PASS.
- PO web_compare: identycznie (rust.png bajtowo identyczny, cmp OK) → bez pogorszenia.
- renderer --features gpu + bez gpu: 220 przebiegów, 1671 passed, 0 failed (llvmpipe).
- clippy --all-targets -D warnings (gpu i bez): czysto. fmt --check OK (renderer, src-tauri).
- src-tauri --features gpu3d --lib: 67 passed; clippy --features gpu3d --lib -D warnings -A clippy::incompatible_msrv: czysto.
- git diff --check: OK. CARGO_TARGET_DIR (.target) usunięty.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
