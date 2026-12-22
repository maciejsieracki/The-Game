STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-WYDAJNOSC-DUZA-MAPA-20261222
GOAL: pomiar czasu klatki okna 3D 168x120 (start/maxZoom x Low/Medium/High+MSAA), porównanie ze strategią webu, wdrożenie oczywistych braków parytetu z pomiarem przed/po.
ZMIANY/COMMIT: oceniany cbef8784f (baza fc29ce173). Diff = 5 plików, wszystkie w allowliście: renderer/src/gpu.rs, renderer/src/gpu/draw.rs (+514, GpuFrameCache + render_batches_persistent_target), renderer/tests/gpu_frame_cache.rs (nowy), src-tauri/src/gpu3d/runtime.rs, runs/<ID>/10-pomiary.md. scene.rs nietknięty. git diff --check czysty.
PRZEGLĄD KODU: lista świata (WorldDrawList) przebudowywana w reload() i set_zoom_lod() — jedyne miejsca zmiany terenu/mgły (refresh) i objects; billboardy wstawiane per klatka przed niebem i zdejmowane. Cache buforów po hashu treści, nieużyte zwalniane po klatce; mapa cieni przez ShadowMapCache (shadow_scene_key). Ścieżka CPU-readback teraz = persistent + read_texture_rgba8 (wcześniej scene.render) — równoważna wg testu bajt w bajt.
TESTY (własny worktree eval-...-r1, prywatny CARGO_TARGET_DIR, usunięty):
  renderer --features gpu: 893 passed / 0 failed; renderer bez gpu: 795/0 (zgodne z raportem; pełny zestaw gpu po poprawce clippy — teraz zmierzony).
  src-tauri --features gpu3d --lib: 74 passed / 0 failed / 1 ignored; test regresji large_map_draw_list_is_cached_and_frames_match przeszedł bez SKIPPED (realny GPU headless).
  clippy -D warnings: renderer gpu i bez gpu (all-targets) 0; src-tauri gpu3d --lib --tests (-A incompatible_msrv) 0. cargo fmt --check 0.
  Pomiar perf_large_map_frame_times (release, llvmpipe) powtórzony: legacy 168–212 ms → cached 29–57 ms; 538/538/442802 bez zmian. Zgodne z 10-pomiary.md w granicach szumu.
BLOKADY: brak.
UWAGI (nie blokują): (1) test regresji ma szeroki zakres 400..=600 batchy zamiast dokładnej wartości 538 — wykryje tylko duży dryf; (2) czas GPU osobno NIE_ZMIERZONO (llvmpipe) — jawnie opisane; (3) mesh_key hashuje całą treść batchy co klatkę (CPU ~0,3 ms wliczone w pomiar); (4) markery oblężenia nadal składane co klatkę w scene.rs (osobny temat R3D-OBLEZENIE-CACHE); (5) porównanie z webem (InstancedMesh frustumCulled=false, chunki C3 = porcjowanie budowy) przyjęte na podstawie raportu, niepowtórzone przez git grep.
RUNDY: 1/5
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
