STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-PIXELRATIO-20261223
GOAL: okno 3D renderuje w skali ekranu jak web: devicePixelRatio z limitem presetu (i LOD zoomu), przy starcie i przy zmianie DPI.
ZMIANY/COMMIT: 6218c5819e62a855b09eef3a3bda75cd55fb2e7d (gałąź claude-wip/r3d-pixelratio, baza 2d2388173)
- rust-port/renderer/src/gpu/quality.rs: QualityEffects::zoom_pixel_ratio(dpr, mul) = effectivePixelRatio(preset.pixelRatioMax, zoomFlags.pixelRatioMul)
  web @07d2fbd72: zoomLod.ts:117-120 `return Math.min(cap, Math.max(0.75, baseMax * mul));`, scene.ts:3243 `renderer.setPixelRatio(effectivePixelRatio(preset.pixelRatioMax, zoomFlags.pixelRatioMul));` (wołane z setZoomLod :3516-3523 przy zmianie poziomu), start scene.ts:1630 `Math.min(window.devicePixelRatio, preset.pixelRatioMax)` (= wzór przy mul=1, bo pixelRatioMax ∈ {1,2,2}, mapRenderStyle.ts:134-156). NaN/≤0 DPR → 1.
- src-tauri/src/gpu3d/scene.rs: pole zoom_pixel_ratio_mul, set_zoom_flags(&ZoomLodFlags), pixel_ratio(dpr); zachowane przy przebudowie detail-quality.
- src-tauri/src/gpu3d/runtime.rs: frame_pixel_ratio → scene.pixel_ratio(scale okna); set_zoom_lod i sync sceny wołają set_zoom_flags. Okno już wcześniej przekazywało scale_factor (mod.rs:547 start, :610 ScaleFactorChanged) → render_target_size.
- Testy: quality.rs zoom_pixel_ratio_matches_web_for_every_dpr_preset_and_level (DPR 1/1.5/2/3 × low/medium/high × 5 poziomów LOD); runtime.rs session_pixel_ratio_follows_scale_and_zoom_without_leaking_targets (prawdziwa sesja, cel renderu, licznik tekstur wgpu ≤ baza+1 po 20 zmianach; część GPU wykonana, nie SKIPPED).
Stan przed: port miał tylko min(dpr, max) — ignorował pixelRatioMul LOD (różnica przy oddaleniu, np. high/DPR3/poziom2: web 1.3, port 2.0).
TESTY (PRZED → PO):
- renderer cargo test (bez gpu): 808 passed/0 failed/1 ignored → 808/0/1
- renderer cargo test --features gpu: 918/0/2 → 919/0/2
- renderer clippy --all-targets --features gpu -D warnings: OK → OK; fmt: OK → OK
- src-tauri cargo test --features gpu3d --lib gpu3d: 75/0/1 → 76/0/1
- src-tauri clippy --features gpu3d --lib --tests -D warnings: FAIL → FAIL (ten sam, istniejący błąd incompatible_msrv w rust-port/engine/src/bridge.rs:34, zadanie CLIPPY-MSRV-BRIDGE); z `-A clippy::incompatible_msrv` PO: rc=0
- src-tauri fmt: OK → OK; git diff --check: OK → OK
- Czas klatki: NIE_ZMIERZONO (brak natywnego okna; zmiana zmniejsza tylko rozmiar celu przy oddaleniu)
BLOKADY: brak. Uwaga: clippy src-tauri czerwony już na bazie (poza allowlistą).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
