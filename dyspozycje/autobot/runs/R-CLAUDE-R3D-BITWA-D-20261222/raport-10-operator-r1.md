STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-BITWA-D-20261222
GOAL: domknięcie sceny bitwy 3D wg uwag FC BITWA-C: BattleCamera jak web, playback walki, cienie sceny bitwy, komentarz gpu/decor.rs:32; emisja RenderLayersDto.battle w silniku tylko w allowliście.
ZMIANY/COMMIT: 6c96dd28e00a816d73cc870118b27eb8685da415 (gałąź claude-wip/r3d-bitwa-d, baza e84ec2d56). Pliki (allowlista): renderer/src/gpu.rs, gpu/{battle,draw,effects,offscreen,pick,decor}.rs, renderer/tests/{gpu_battle,gpu_shadow_flags}.rs, src-tauri/src/gpu3d/battle.rs.
 - Kamera: trait DrawCamera (matrixWorld+projectionMatrix) w gpu/draw.rs; potok siatek i project_to_pixel przyjmują PickCamera lub BattleCamera. Bitwa w oknie map3d rysowana przez field.camera (pozycja/kwaternion z _applyCamera, battleScene.ts:3436-3437), aspekt = w/h jak _syncRendererSize (:8554-8564). Usunięte BATTLE_CAMERA_DIST/overview w src-tauri; battle_overview_camera zostaje tylko dla starych testów.
 - Cienie: web ma w bitwie shadowMap.enabled=true zawsze (:3415, PCFSoft), NIE czyta ustawienia jakości — więc parytet = zawsze włączone (nie wg QualityTier). battle_shadow: słońce :3448-3462 (pos cx+20,70,cz-30; target cx,0,cz; 2048²; near 1; far 220; ±0.6·W / ±0.7·H) — dodane ShadowSettings.extent_y (world map: extent_y=extent, bez zmiany zachowania). Flagi cast/receive węzłów przeniesione do etykiet partii (battle/cr|c-|-r|--) + 4 wiersze WEB_SHADOW_FLAGS.
 - Mgła: FogExp2(0x05070b, 0.005) (:3468) w battle_effects.
 - decor.rs:32 komentarz poprawiony.
TESTY (PRZED, baza e84ec2d56: kamera = PickCamera overview, FrameEffects::NONE w bitwie — stan z raportów BITWA-C; pełnych bramek PRZED nie uruchamiano ponownie, NIE_ZMIERZONO liczb PRZED):
 PO: renderer `cargo test` bez gpu: 785 passed / 0 failed; `--features gpu` (llvmpipe Vulkan): 858 passed / 0 failed, w tym gpu_battle 7/7 (4 nowe: battle_shadow_is_the_web_sun_shadow, battle_batch_labels_carry_node_shadow_flags, battle_camera_view_matrices_follow_the_target_aspect, battle_camera_frame_renders_units_where_projected); gpu_shadow_flags OK. clippy renderer (gpu i bez, --all-targets, -D warnings): czysto. src-tauri `cargo test --features gpu3d --lib`: 64 passed / 0 failed. clippy src-tauri: 1 błąd MSRV w rust-port/engine/src/bridge.rs:34 — istniejący przed tematem (zgłoszony w BITWA-C), poza allowlistą. cargo fmt --check (oba): OK. git diff --check: OK. Natywna aplikacja: nie uruchamiana (zakaz).
BLOKADY / ODSTĘPSTWA:
 (E1) Playback walki (BattlePlayback → SceneCall) NIE wpięty do rysowania: wymaga mapowania SceneCall na węzły sceny i zegara klatek w pętli okna — osobny temat (np. BITWA-E).
 (E2) Emisja RenderLayersDto.battle przez silnik: ścieżka rust-port/engine/src/render* nie istnieje; DTO battle żyje w view-model/bridge — poza allowlistą, nie ruszane.
 (N1) Światła bitwy: nadal SceneLights::web_roblox (nie ambient/hemi/sun/fill bitwy) i brak ACES tone mappingu bitwy — odstępstwo z BITWA-B/C, nie w zakresie dispatchu.
 (N2) Kamerą bitwy jednostki są małe (domyślny dystans playSpan·0.92): w teście zmiana ≥1 px wokół rzutu jednostki (przy overview 12–13 px) — zgodne z kadrem webu.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
