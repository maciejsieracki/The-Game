STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-WYDAJNOSC-DUZA-MAPA-20261222
GOAL: zmierzyć czas klatki okna 3D dla 168x120 po FoundFirstCity (start/maxZoom × low/medium/high+MSAA), porównać ze strategią webu, wdrożyć oczywiste braki parytetu i zmierzyć przed/po.
ZMIANY/COMMIT: cbef8784ffc70f24e2e992241d5026e3acf61813 (gałąź claude-wip/r3d-perf, baza fc29ce173)
  - rust-port/renderer/src/gpu/draw.rs: GpuFrameCache + render_batches_persistent_target (shader, layouty, pipeline'y, uniform, cele MSAA/głębi, ShadowMapCache i bufory batchy po kluczu treści trzymane między klatkami; nieużyte bufory zwalniane po klatce). Ścieżka bez cache bez zmian.
  - rust-port/renderer/src/gpu.rs: re-eksport nowych typów.
  - src-tauri/src/gpu3d/runtime.rs: WorldDrawList (lista świata składana przy reload/zmianie LOD, billboardy etykiet/ikon wstawiane na klatkę w miejscu sprzed nieba) + GpuFrameCache w World::render; testy.
  - rust-port/renderer/tests/gpu_frame_cache.rs (nowy).
  - dyspozycje/autobot/runs/R-CLAUDE-R3D-WYDAJNOSC-DUZA-MAPA-20261222/10-pomiary.md (tabela przed/po + porównanie z webem).
  - scene.rs NIE zmieniany.
POMIAR (release, llvmpipe, 1280x800, średnia 5 klatek): klatka CPU+GPU PRZED 133–216 ms → PO 28–60 ms (3,6–5,8x); start/Medium 146→39 ms, start/High+MSAA 216→60 ms, maxZoom/Medium 161→28 ms. Batche/draw calle/trójkąty bez zmian: 538/538/442802. Czas GPU osobno: NIE_ZMIERZONO (llvmpipe = CPU, brak timestamp query).
WEB (pin 07d2fbd72): teren/dekor InstancedMesh z frustumCulled=false (scene.ts:1789-1977); „chunki” C3 (scene.ts:1455-1466, 2212-2239) to porcjowanie budowy w czasie, nie chunki renderu → brak frustum cullingu = parytet. Luka = przebudowa wszystkich zasobów GPU i nowa mapa cieni co klatkę (three.js trzyma je między render) — naprawiona.
TESTY:
  PRZED (baza fc29ce173, stash): renderer bez gpu 795 passed/0 failed; renderer --features gpu 892 passed/0 failed/1 ignored; src-tauri --features gpu3d --lib 73 passed/0 failed.
  PO: renderer bez gpu 795/0; renderer --features gpu 893/0/1 ignored (+gpu_frame_cache; uruchomione przed mechaniczną poprawką clippy type_complexity — po niej gpu_frame_cache ponownie 1/1 OK, pełny zestaw gpu NIE ponowiony); src-tauri --features gpu3d --lib 74 passed/0 failed/1 ignored (nowy test regresji large_map_draw_list_is_cached_and_frames_match: zakres 400..=600 batchy, obraz cached == bez cache bajt w bajt, 2. klatka 0 uploadów; ignored = pomiar perf_large_map_frame_times).
  clippy -D warnings: renderer (z gpu i bez) 0; src-tauri --features gpu3d --lib --tests (-A clippy::incompatible_msrv) 0. cargo fmt --check 0 (oba). git diff --check 0.
BLOKADY: brak.
UWAGI: (1) klucz cache to 64-bit hash treści (nie kryptograficzny) — kolizja teoretycznie możliwa, praktycznie pomijalna; (2) markery oblężenia nadal składane co klatkę w scene.rs::city_alert_batches (poza zakresem, scene.rs nietknięty), ich bufory uploadowane tylko przy zmianie treści; (3) rozrzut pomiarów legacy między przebiegami ±30% (współdzielona maszyna); (4) natywnie nie uruchamiano.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (OPUS low).
DEPLOY/PUSH: NIE WYKONANO
