STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-KATALOG-K2-A-20261221
GOAL: availability-batch w get_new_game_catalog (engine/bridge), front w czesci B
ZMIANY/COMMIT: de3881404936024184dddf106ba49e90b209c408 (rust-port/engine/src/bridge.rs, rust-port/engine/tests/bridge_contract.rs). Nowe wejscie civ_availability_batch: Vec<{startEpochs, selectedEpochId}>, odpowiedz newGameCatalog.civAvailabilityBatch: Vec<bool> w kolejnosci zapytan; regula is_civ_available_at_game_epoch bez zmian; pojedyncze civAvailableAtEpoch nietkniete. Dopisano civ_availability_batch: None w istniejacych literalach.
TESTY: PRZED (pomiar w tescie, 75 komorek cywilizacja x epoka): 75 wywolan, 4 786 058 B lacznie. PO: 1 wywolanie, 64 194 B. cargo test --locked --test bridge_contract 30/30 ok (w tym nowy ..._availability_batch_equals_single_queries_in_one_call: batch == pojedyncze, pusty batch = [], brak pola gdy niezadane); cargo fmt --check ok; cargo clippy --locked --all-targets -D warnings ok; git diff --check ok.
BLOKADY: brak. Front (B) musi zbudowac macierz zapytan i uzyc civAvailabilityBatch; src-tauri/src bez zmian (komenda ta sama).
RUNDY: 1/5
NASTEPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
