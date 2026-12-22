STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-SESJA-MAPA-A-20261222
GOAL: sesja (PlayableGame::new / first_city) na wiernym generatorze mapgen::generate; pełny cargo test silnika zmierzony do końca (dopisek RUNDA 2: wariant A, opt-level).
ZMIANY/COMMIT: 9d9d47ad9a26756d98937df1c2030809e0f1112f na d325ff161 (claude-wip/sesja-mapa-a). Pliki:
- rust-port/engine/Cargo.toml: tylko profile — [profile.dev] opt-level=1, [profile.dev.package."*"] opt-level=2 (profile.test dziedziczy). Bez zmian zależności, Cargo.lock bez zmian.
- engine/src/domain/playable_map_gen.rs: session_generated_map (ścieżka FAITHFUL) z ograniczoną pamięcią (8 wpisów) wyników generate po kluczu (map_size, world_type, seed, GenOpts). Generator deterministyczny -> wynik bajt w bajt ten sam; oszczędza drugi przebieg przy first_city (regenerate) i w testach. Generacja poza blokadą listy (OnceLock na klucz).
- engine/tests/p6_sesja_ai_a.rs: test niezależnego przeliczenia planu używał starego generate_map -> teraz session_generated_map(..FAITHFUL) z session_gen_opts. To była regresja rundy 1 niewykryta, bo pełny cargo test wtedy nie doszedł do końca.
- Algorytm generatora i rozmiary map w testach bez zmian.
TESTY:
- PRZED (baza e84ec2d56, before.log): lib 232 ok w 10,1 s; bridge_contract.rs:1522 FAILED (left 6, right 2).
- Runda 1 (d325ff161, debug opt0): lib 232 ok w 3063 s.
- Pomiary rundy 2 (lib, 232 ok): opt1 bez pamięci 616 s; opt1 + pamięć 123 s; opt2 + pamięć 122 s (budowa lib 156 s vs 189 s -> zostaje opt1).
- Profil jednego generate 168x120 (opt2, instrumentacja tymczasowa, wycofana): classify 0,04 s, land/sea 0,5 s, relief 0,7 s, coast 0,1 s, RZEKI 35 s, reszta <1 s. Rzeki = ~95% czasu, opt-level prawie nie pomaga -> kandydat na osobny temat optymalizacji (wariant C), bez zmiany wyniku.
- PO pełny `cargo test --locked --all-targets --no-fail-fast` (r2-after.log): 599 wyników, 4769 passed, 2 failed: bridge_contract (stan zastany, identyczny z bazą: :1522 left 6 right 2) oraz p6_sesja_ai_a (naprawione w tym commicie; ponownie: 12 passed w 82 s). Czas testów 4342 s; budowa --all-targets 989 s.
- cargo fmt --all --check OK; cargo clippy --all-targets -D warnings OK; git diff --check OK.
BLOKADY / UWAGI:
- CI rust-engine.yml (timeout-minutes: 90 na job): lokalnie (4 rdzenie) budowa ~16,5 min + testy ~72 min ≈ 89 min, a job dodatkowo uruchamia parity_suite, clippy i bench release -> wysokie ryzyko przekroczenia 90 min. Najdłuższe: p4_1i6_dlugi 477 s, lib 129 s, bridge_contract 102 s, ~50 binarek sesyjnych po 40-55 s (każdy proces generuje mapę od nowa ~37 s, z czego rzeki 35 s). Do decyzji orkiestratora: temat optymalizacji pass_rivers (C) lub podniesienie timeout CI.
- D2/E1 (rzeki/wioski/złoża/startPositions generatora nie w PlayableTile) bez zmian, jak w rundzie 1.
RUNDY: 2/5 (wg dopisku RUNDA 2 w dispatchu; zadanie Workflow oznaczone 1/5)
NASTĘPNY KROK: Evaluator na 9d9d47ad9.
DEPLOY/PUSH: NIE WYKONANO
