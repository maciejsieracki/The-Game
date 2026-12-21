# 00-dispatch — R-CLAUDE-MAPGEN-M13-A-20261221 (implementacja część A, SONNET)

GOAL: wierny port 1:1 części startowej M13 (wiersz R-RUSTPORT-P6-M13-STARTY-WIOSKI-Q1 tabeli P6-25 §6): gen-helpers.ts:12475-12561
przy pinie 07d2fbd72 (starty) do rust-port/engine/src/domain/mapgen/starts.rs. Część B (osobno) = villages.ts:1-214 → villages.rs.
Zależności M06B (teren) i M10 (cluster_mass) są w porcie — reużyj. Wzór procesu: M08-A / M07E1-A (generator wektorów z uruchomionego weba na pinie,
tests/p6_m13_a.rs + tests/p6_m13_vectors/**, dokładna liczba rand(), bity floatów, mutacje ręczne). Nagłówek //! z pełnym ID właściciela (p6_m00_skeleton).
Allowlista: mapgen/starts.rs, mapgen/starts/**, mapgen/mod.rs (deklaracje), tests/p6_m13_*.rs, tests/p6_m13_vectors/**, generator.
NIE ruszaj rivers_e1* (M07E1-B), deposits*, playable.rs, ai_*, bridge.rs (TURA-AI-A), tests p6_siege_* (CI-NORM-TERRAIN).
Bramki: cargo test --locked --test 'p6_m13*' --test p6_m00_skeleton; fmt --check; clippy -D warnings; git diff --check.
Env: CARGO_TARGET_DIR=/tmp/claude-0/s/652261097068/civ3-target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0.
Bez pushu, PR, merge, deploy.
