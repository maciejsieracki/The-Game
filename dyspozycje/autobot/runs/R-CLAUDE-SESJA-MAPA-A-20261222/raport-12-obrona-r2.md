STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-SESJA-MAPA-A-20261222
GOAL: sesja (PlayableGame::new / first_city) na wiernym generatorze mapgen::generate; CI rust-engine.yml wyraźnie poniżej limitu 90 min; crate'y zależne (client, src-tauri) zmierzone.
ZMIANY/COMMIT: 9d62af7c332daec6f5515872417a55d850ae75d0 (rodzic 9d9d47ad9, gałąź claude-wip/sesja-mapa-a). Pliki:
  - rust-port/engine/src/domain/mapgen/rivers_a/walk.rs: estimate_land_centroid_from_seed na kluczach liczbowych (ta sama kolejność BFS, limit, test przejścia) + memo centroidu składowej (CentroidMemoScope, tylko dla ziaren lądowych, składowa zamknięta poniżej limitu; sumy liczb całkowitych w f64 są dokładne, więc wynik bitowo ten sam).
  - rivers_e2/generate.rs, rivers_e2/topup.rs: CentroidMemoScope na czas generate_rivers / top_up_river_grid_coverage (tam teren się nie zmienia; zmieniają się tylko znaczniki rzek - sprawdzone grepem: jedyne zapisy terrain w rivers_* to funkcje purge wołane wyłącznie z generate.rs).
  - rivers_b/trace.rs: trace_river_for_grid_fill liczy centroid raz dla wszystkich prób min_len (te same, niezmienne hexes), przywraca opts.land_centroid.
  - rivers_b/coast_grow.rs: klucze rzek parsowane raz na wzrost (wewnętrzny collect_candidates; publiczne API bez zmian).
  - rivers_a/grow.rs: river_grow_step_passes_sep z wczesnym wyjściem (ta sama odpowiedź logiczna).
  - src-tauri/Cargo.toml: [profile.dev.package.civ-engine] opt-level = 2 (dopuszczone dopiskiem RUNDA 2 „analogicznie dla src-tauri”).
  - rust-port/client/Cargo.toml: BEZ ZMIAN (poza allowlistą; pomiar niżej pokazuje, że nie jest konieczne).
TESTY:
  - Profil (gdb, próbkowanie): wąskie gardło = top_up_river_grid_coverage -> enforce_max_dry_lowland_patches -> try_drain_dry_patch_from_relief -> trace_relaxed_to_sea -> estimate_land_centroid_from_seed (BFS ~1,7 ms na wywołanie, ~6000 wywołań) oraz nearest_river_hex_distance (parsowanie kluczy). Zmiana opt-level silnika 1->2 dała tylko 17,0->15,9 s, więc problem był algorytmiczny.
  - Mapa sesji 168x120 (session_generated_map, tymczasowy test usunięty): 23,0 s -> 11,4 s.
  - Parytet bajt w bajt: 24 binarki p6_m07a*/b*/c*/d*/e1*/e2*, p6_m08_a/b/c, p6_m18_a_generate, p6_m18_b_generate - wszystkie ok (log scratchpad/sm/r2-obrona-rivers.log); po ostatniej poprawce (alias typu) ponownie p6_m18_b, p6_m07a_walk, playable_map_generation ok.
  - Pełny silnik (4 rdzenie, CARGO_INCREMENTAL=0, debug=0): build --tests --all-targets 687 s (11,5 min); cargo test --locked --all-targets --no-fail-fast 1678 s (28 min; Operator r2: ~72 min, baza e84ec2d56: suma binarek 2044 s). Wynik: 4770 passed, 1 failed = tauri_shell_wires_the_same_command_and_event_contract (tests/bridge_contract.rs:1522), stan zastany identyczny jak w bazie (before.log:372). Log: scratchpad/sm/r2-obrona-full.log.
  - clippy --locked --all-targets -D warnings: ok (po aliasie typu CentroidBfs). cargo fmt --check: ok. git diff --check: ok.
  - rust-port/client (opt-level 0, bez profilu): cargo test --no-fail-fast 94 passed / 0 failed, 10 min 47 s razem z budową (advance_turn_cpu_snapshot 93 s, engine_bridge_renderer 86 s, save_load_client 104 s, siege_battle_client 245 s). Kończą się; client nie jest w żadnym workflow CI. Log: r2-obrona-client-opt0.log.
  - src-tauri (z nowym profilem): cargo test --locked --lib: 21 passed / 0 failed, testy 42,9 s (budowa 6 min 53 s). W worktree trzeba było dodać sparse-checkout `locales` i `src-tauri` (civ-i18n include_str!). Log: r2-obrona-srctauri.log.
BLOKADY / UWAGI:
  - Czas joba CI rust-engine.yml na runnerze (2 rdzenie, CARGO_BUILD_JOBS=2): NIE_ZMIERZONO. Szacunek: budowa ~16,5 min (pomiar Operatora przy 2 jobach) + testy 28 min x ~1,5 (2 zamiast 4 rdzeni) ≈ 42 min + parity_suite/clippy/bench ≈ 65-75 min przy limicie 90 min. Margines realny, ale potwierdzi go dopiero przebieg CI po pushu (orkiestrator). Timeout CI nie był zmieniany.
  - Profil src-tauri wpływa na `tauri dev` (szybsze „Nowa gra”); build release bez zmian.
RUNDY: 2/5
NASTĘPNY KROK: Evaluator rundy 2 (ocena 9d62af7c3), potem FC; po integracji odczyt czasu joba rust-engine.yml w CI.
DEPLOY/PUSH: NIE WYKONANO
