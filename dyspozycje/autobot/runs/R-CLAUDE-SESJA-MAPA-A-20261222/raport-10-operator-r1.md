STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-SESJA-MAPA-A-20261222
GOAL: sesja (PlayableGame::new / first_city) na wiernym generatorze mapgen::generate zamiast generate_map_opts.
ZMIANY/COMMIT: d325ff1613a6901e07dd7021697fcce349a38457 (claude-wip/sesja-mapa-a), allowlista dotrzymana:
- engine/src/domain/playable_map_gen.rs: session_generated_map (generate + hex_record_to_generated_map), session_world_gen_options (worldDensity, landFraction, mapSizeMenuLabel), markery SESSION_MAP_GENERATOR_LEGACY=0 / FAITHFUL=1.
- engine/src/domain/playable.rs: PlayableStartPlan.map_generator (#[serde(default)] -> stare sejwy = 0 = stary rdzeń, odtwarzają swoją mapę).
- playable/first_city.rs: regeneracja wg markera.
- tests/playable_map_generation.rs, tests/playable_mapgen_d1b.rs: oczekiwania na wiernym generatorze, nowe złote hashe (kontynenty 12345 = 0x2a390df2f583a3a8, pangea 777 = 0xa7a38f5545dc75fc, Malenki), stare złote hashe zostały dla ścieżki legacy; pustynia wg gęstości przestała być monotoniczna (63/64/63), test zmieniony na ograniczony dryf (≤8).
- Braki D2/E1: rzeki/wioski/złoża/startPositions generatora nie trafiają do PlayableTile (opisane w doc modułu).
TESTY:
- PRZED (before.log): lib 232 ok w 10,10 s; bridge_contract 1 FAILED (bridge_contract.rs:1522, left 6 right 2) już przed zmianą; przebieg bez --no-fail-fast zatrzymał się na nim.
- PO: cargo fmt --check OK; clippy --all-targets -D warnings OK; git diff --check OK.
- PO cargo test --no-fail-fast: lib 232 passed, 0 failed, ALE w 3063,65 s (było 10,10 s, ~300x wolniej). Kolejne binarki: kilka ok; przebieg przerwany ręcznie po ~60 min, bo całość przy tym tempie zajęłaby wiele godzin. Pełny wynik testów integracyjnych: NIE_ZMIERZONO.
BLOKADY:
- Wydajność: wierny generator (pełny pipeline generator.ts) w profilu debug na mapie Standardowy 168x120 jest bardzo wolny, a każdy test sesji tworzy mapę -> pełny cargo test engine i CI (limit czasu) praktycznie niewykonalne. Do decyzji orkiestratora (poza allowlistą lub zmiana zakresu): (A) opt-level dla profilu test/dev w Cargo.toml engine (poza allowlistą), (B) domyślny rozmiar mapy testów sesji -> Malenki / cache mapy per (rozmiar, typ, seed, opts) w sesji, (C) optymalizacja hot-pathów mapgen (osobny temat). Rekomendacja: A (najtańsze, bez zmiany gameplay) + pomiar.
RUNDY: 1/5
NASTĘPNY KROK: decyzja o wydajności (A/B/C), potem pełny cargo test engine PO i Evaluator.
DEPLOY/PUSH: NIE WYKONANO
