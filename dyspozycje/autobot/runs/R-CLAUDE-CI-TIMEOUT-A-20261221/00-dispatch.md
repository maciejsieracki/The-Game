# 00-dispatch — R-CLAUDE-CI-TIMEOUT-A-20261221 (poprawka CI, część A, SONNET)

GOAL: wg dyspozycje/autobot/runs/R-CLAUDE-CI-ODCZYT-2-20261221/raport-1*.md: oba joby rust-engine.yml (Linux, Windows) są anulowane
limitem `timeout-minutes: 20` (rust-engine.yml:27 i :82) w kroku „All engine targets” (zdążyło 248/~577 i 159/~577 binarek), więc Clippy/bench/smoke nie ruszają.
Decyzja techniczna orkiestratora: podnieść timeout-minutes do 90 dla obu jobów i ustawić w env kroku testów/joba profil szybszej kompilacji testów
tylko jeśli nie zmienia semantyki (np. CARGO_PROFILE_TEST_DEBUG=0 już jest — sprawdź; NIE zmieniaj opt-level bez pomiaru lokalnego czasu
p6_8i_pick i p6_k5loop_wiring_a_pin przed/po — jeśli mierzysz, raportuj liczby). Rozważ `cancel-in-progress` — zostaw jak jest (decyzja: bez zmian).
Nie wyłączaj ani nie #[ignore] żadnych testów.
Allowlista: .github/workflows/rust-engine.yml (ew. rust-port/engine/Cargo.toml [profile.test] tylko z pomiarem). Weryfikacja: parse YAML, git diff --check,
(jeśli Cargo.toml) cargo test --locked --test p6_8i_pick z czasem przed/po.
Env: CARGO_TARGET_DIR=/tmp/claude-0/s/652261097068/civ3-target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0.
Bez pushu, PR, merge, deploy.
