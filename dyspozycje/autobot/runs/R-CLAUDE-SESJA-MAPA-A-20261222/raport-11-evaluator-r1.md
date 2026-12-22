STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-SESJA-MAPA-A-20261222
GOAL: sesja na wiernym generatorze mapgen::generate; pełny cargo test silnika zmierzony; CI nie wydłużone ponad limit (dopisek RUNDA 2).
ZMIANY/COMMIT: oceniany 9d9d47ad9 (rodzic d325ff161, baza e84ec2d56). Diff vs e84ec2d56: 7 plików, wszystkie w allowliście (engine/src, engine/tests, engine/Cargo.toml tylko [profile.*], bez zmian zależności).
TESTY (własny worktree, usunięty):
- cargo fmt --all --check OK; git diff --check e84ec2d56..9d9d47ad OK.
- cargo test --locked --test p6_sesja_ai_a: 12 passed w 98,4 s (budowa+test 7m18s na 4 rdzeniach).
- clippy i pełny cargo test: NIE_ZMIERZONO samodzielnie (koszt ~90 min); przyjęte z raportu Operatora (r2-after.log: 4769 passed, 2 failed — bridge_contract:1522 zastany jak w bazie, p6_sesja_ai_a naprawione, potwierdzone wyżej).
BLOKADY / USTALENIA:
1. Kryterium dopisku RUNDA 2 "CI rust-engine.yml nie wydłuży się ponad dzisiejszy limit" NIESPEŁNIONE: wg pomiaru Operatora build 16,5 min + testy 72 min ≈ 89 min przy timeout-minutes: 90, a job dodatkowo robi parity_suite, clippy, bench --release (.github/workflows/rust-engine.yml:29, job Windows :131 też 90 min). Praktycznie pewny timeout CI. Wąskie gardło: pass_rivers ~35 s na mapę, każda binarka testowa generuje mapę od nowa.
2. Profile w rust-port/engine/Cargo.toml działają tylko gdy engine jest korzeniem budowy. rust-port/client/tests (advance_turn_cpu_snapshot.rs, engine_bridge_renderer.rs, siege_battle_client.rs) i src-tauri/src/lib.rs tworzą sesje przez PlayableGame::new na opt-level 0 -> ok. 300x wolniej (lib engine na opt0: 3063 s). Nie zmierzono wpływu; dopisek dopuszczał analogiczny profil dla src-tauri "jeśli konieczne" — nie zbadano.
Oczekiwana poprawka: (a) zmierzyć czas testów client/src-tauri po zmianie i dodać profile tam, gdzie potrzebne (client/Cargo.toml, src-tauri/Cargo.toml — wymaga potwierdzenia allowlisty dla client); (b) sprowadzić czas joba CI wyraźnie poniżej 90 min bez zmiany wyniku generatora — np. optymalizacja pass_rivers (wynik bajt w bajt, osobny temat C) albo decyzja orkiestratora o podniesieniu timeout CI. To decyzja zakresu dla orkiestratora.
RUNDY: 1/5 (Evaluator; Operator w rundzie 2 dopisku)
NASTĘPNY KROK: Obrona / decyzja orkiestratora ws. CI i crate'ów zależnych.
DEPLOY/PUSH: NIE WYKONANO
