# DISPATCH R-CLAUDE-MAPGEN-M08-C-20261221 (jednoczęściowy domknięcia luki planu; wykryte w M13-A)
GOAL: port 1:1 funkcji `gra/src/map/gen-helpers.ts:12479-12680` (pin 07d2fbd72): ensureDepositGridCoverage, forestGridCoverageRatio, ensureForestGridCoverage, stripDepositsFromWater, relocateForestHorses, countDepositsOnWater — do nowego modułu `rust-port/engine/src/domain/mapgen/coverage.rs`, z wektorami z uruchomionego weba.
KONTEKST: deposits.rs (M08-A, `DepositMeta` poza `TerrainHex`) — użyj tych typów. Zweryfikuj zakres linii na pinie przed pracą.
WZORZEC: jak M08-A/M13-A: generator .mjs na pinie, dokładna liczba rand(), floaty bitowo, ≥10 mutacji ręcznych, nagłówek `//!` z pełnym ID.
ALLOWLISTA: `rust-port/engine/src/domain/mapgen/coverage.rs` (+ `coverage/`), `rust-port/engine/src/domain/mapgen/mod.rs` (tylko `pub mod coverage;`), `rust-port/engine/tests/p6_m08_c.rs`, `rust-port/engine/tests/p6_m08_c_vectors/**`, generator. Nie ruszać villages.rs, starts.rs, deposits.rs (tylko odczyt), gra/.
TESTY: p6_m08_c, p6_m08_a, p6_m00_skeleton, fmt, clippy -D warnings, git diff --check; cargo jak w M13-B.
KOD: po angielsku (ECHO E1). ZAKAZY: push, PR, merge, deploy.
