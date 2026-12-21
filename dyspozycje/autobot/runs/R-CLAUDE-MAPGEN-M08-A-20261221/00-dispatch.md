# 00-dispatch — R-CLAUDE-MAPGEN-M08-A-20261221 (implementacja część A, SONNET)

GOAL: wierny port 1:1 pierwszej połowy zakresu M08 (wiersz R-RUSTPORT-P6-M08-ZLOZA-LAS-FAIRPLAY-Q1 tabeli P6-25 §6:
gen-helpers.ts:11929-12474 przy pinie 07d2fbd72 — złoża, las, fairplay) do rust-port/engine/src/domain/mapgen/deposits.rs (+ podmoduły deposits/**).
Zależności M02, M06B są w porcie (sprawdź reuse). Wyznacz listę funkcji w zakresie, podziel na pół (A = pierwsza połowa wg kolejności w pliku;
granica A/B w liniach pinu w raporcie). Wzór: M07D-A/B, M07E1-A (generator wektorów z uruchomionego weba na pinie, tests/p6_m08_a.rs +
tests/p6_m08_vectors/**, dokładna liczba rand(), bity, mutacje ręczne). Nagłówek //! z pełnym ID właściciela (test p6_m00_skeleton).
Allowlista: mapgen/deposits.rs, mapgen/deposits/**, mapgen/mod.rs (deklaracje), tests/p6_m08_*.rs, tests/p6_m08_vectors/**, generator.
NIE ruszaj rivers_e1* (trwa M07E1-B), playable.rs, ai_*, bridge.rs (trwa TURA-AI-A).
Bramki: cargo test --locked --test 'p6_m08*' --test p6_m00_skeleton; fmt --check; clippy -D warnings; git diff --check.
Env: CARGO_TARGET_DIR=/tmp/claude-0/s/652261097068/civ3-target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0.
Bez pushu, PR, merge, deploy.
