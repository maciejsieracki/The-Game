STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-TEREN-A-20261221
GOAL: pierwsza prawdziwa klatka mapy offscreen — potok terenu rysuje geometrię z CPU (terrain::build_terrain: pryzmy heksów, wybrzeże, ocean/ramka) z kolorami jak web, kamera domyślna weba, PNG mapy testowej.
ZMIANY/COMMIT: 15ef517d756ba1b16c4d7f9c3ef2adbfc70649b5 (gałąź claude-wip/r3d-teren-a, baza 018b80b20)
  - rust-port/renderer/src/gpu/terrain.rs (nowy): terrain_batches(&TerrainScene) -> Vec<TerrainBatch> (kolejność: ocean, 4 belki ramki, pryzmy wg TerenBazowy, warstwy wybrzeża), render_terrain(ctx,w,h,scene,camera,clear) -> RgbaImage; kolor instancji = material.color × instanceColor (liniowo, jak three: diffuseColor *= vColor), cel Rgba8UnormSrgb (sprzętowe kodowanie sRGB = outputColorSpace SRGB), Depth32Float, cull Back (FrontSide).
  - rust-port/renderer/src/gpu/terrain.wgsl (nowy): instancjonowanie macierz 4×vec4 + kolor.
  - rust-port/renderer/src/gpu.rs: pub mod terrain + reeksport (także read_texture_rgba8).
  - rust-port/renderer/tests/gpu_terrain.rs (nowy).
  Kolory/jitter NIE przepisane od nowa — użyte istniejące, testowane parytetem moduły terrain/* (jittered_terrain_color, blended, LAKA/ROWNINA_SHADES, roblox_terrain_hex; scene.ts:209-232, 484-519, 1764-1791, 2315-2337 przy 07d2fbd72). Kamera: CameraController::for_world_map + far_clip_roblox (scene.ts:3065, 3084).
  Bez zmian w scene/terrain/material.rs, engine, src-tauri, front, gra/.
TESTY:
  PRZED (baza 018b80b20, CARGO_TARGET_DIR=civ3-target): cargo test --features gpu: 85 binarek, 764 passed, 0 failed, 1 ignored; cargo test (bez gpu): 758 passed, 0 failed.
  PO: cargo test --features gpu: 86 binarek, 768 passed (+4 gpu_terrain), 0 failed, 1 ignored; cargo test: 758 passed, 0 failed (gpu_terrain pusty bez feature); cargo clippy --all-targets -D warnings z --features gpu i bez: czysto; cargo fmt --check OK; git diff --check OK.
  gpu_terrain (adapter llvmpipe Vulkan, Mesa 25.2.8): fixture_scene_has_every_terrain_and_coast; terrain_frame_hex_colours_match (40 środków heksów lądu, tolerancja ±2/kanał: sprzętowy sRGB vs LinearToSRGB z wykładnikiem 0.41666 i zaokrąglenie f32); terrain_frame_has_no_background_inside_land (280 próbek: środek + 6 punktów 0.6R, oraz 0 pikseli tła w całej klatce); terrain_frame_is_deterministic (2 rendery bajt w bajt). SKIPPED przy braku adaptera jak w OFFSCREEN-A.
  PNG: /tmp/claude-0/s/652261097068/civ3-target/gpu_terrain/terrain_fixture.png, kopia scratchpad/r3d-teren-a/terrain_fixture.png, MD5 d6b92fc67dd34b51adcaa3ea850f98f9 (obejrzany: mapa 10×8, ocean, ramka, plaże, płycizny).
BLOKADY: brak. Uwagi (zakres B/kolejne tematy): brak oświetlenia Lambert (hemisphere+directional), ACES tone mapping (scene.ts:1643-1644), cieni, mgły wojny (set_fog niewywołane), brył gór/wzgórz (geometrie poza modułem terrain); kolory to więc albedo, nie piksele z Chromium — porównanie z webem to R3D-OFFSCREEN-B. CARGO_TARGET_DIR użyty wg zadania (civ3-target), nie z dispatchu (r3d-teren-target) — target do sprzątnięcia przez orkiestratora.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (SONNET)
DEPLOY/PUSH: NIE WYKONANO
