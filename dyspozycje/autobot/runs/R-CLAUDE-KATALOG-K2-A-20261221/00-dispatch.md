# 00-dispatch — R-CLAUDE-KATALOG-K2-A-20261221 (implementacja część A, SONNET)

GOAL: K2 „availability-batch” z rozpoznania KATALOG-PAYLOAD (dyspozycje/autobot/runs/R-CLAUDE-KATALOG-PAYLOAD-ROZPOZNANIE-20261220/raport-1*.md — przeczytaj opis K2 i pomiary)
oraz ECHO D pkt 3: kreator nowej gry nie odpytuje dostępności (availability) pozycji pojedynczymi wywołaniami IPC, tylko jednym batchem.
Część A = engine/bridge: komenda/odpowiedź batch w rust-port/engine (bridge.rs + kontrakt), test kontraktowy w bridge_contract.rs
(wynik batch == wyniki pojedyncze dla każdej pozycji; pomiar liczby wywołań/rozmiaru). Część B (osobno) = front przełącza się na batch.
Parytet z webem (pin 07d2fbd72): reguły dostępności identyczne jak web — nie zmieniaj semantyki, tylko transport.
Jeśli rozpoznanie wskazuje, że K2 nie przynosi zysku (zmierz) — raport PASS z uzasadnieniem i bez zmian w kodzie.

Allowlista: rust-port/engine/src/bridge.rs, rust-port/engine/src/bridge/**, rust-port/engine/tests/bridge_contract.rs, src-tauri/src/** (tylko rejestracja komendy, jeśli potrzebna).
NIE ruszaj playable.rs, first_city.rs, save_load.rs, mapgen/* (trwające tematy SESJA-AI-C-A, MAPGEN-M07D-B).
Bramki: cargo test --locked --test bridge_contract; cargo fmt --check; cargo clippy --locked -- -D warnings; git diff --check.
Env: CARGO_TARGET_DIR=/tmp/claude-0/s/652261097068/civ3-target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0.
Bez pushu, PR, merge, deploy.
