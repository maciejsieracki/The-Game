# 00-dispatch — R-CLAUDE-SKELETON-M07C-20261221 (porządek, jednoczęściowy, SONNET)

GOAL: test `rust-port/engine/tests/p6_m00_skeleton.rs` (2 testy) pada na bazie wip (zgłoszone przez Operatora/Evaluatora/FC KATALOG-PAYLOAD-B):
nagłówek `rust-port/engine/src/domain/mapgen/rivers_c.rs` nie spełnia wymogu ID tematu M07C-B wg tego testu.
Ustal dokładny wymóg testu, popraw WYŁĄCZNIE nagłówki/komentarze modułów mapgen (bez zmiany logiki), tak by p6_m00_skeleton był zielony.
Nie osłabiaj testu. Jeśli problem dotyczy też innych plików mapgen/* — popraw je tak samo, ale NIE ruszaj plików, które edytuje trwający temat
MAPGEN-M07D-B (sprawdź `git log` gałęzi claude-wip/m07d-b; w razie kolizji zgłoś BLOCK z listą).

Allowlista: rust-port/engine/src/domain/mapgen/*.rs (tylko komentarze nagłówkowe //!).
Bramki: cargo test --locked --test p6_m00_skeleton; cargo fmt --check; git diff --check. Env cargo: CARGO_TARGET_DIR=/tmp/claude-0/s/652261097068/civ3-target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0.
Bez pushu, PR, merge, deploy.
