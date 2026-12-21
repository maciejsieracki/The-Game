# 00-dispatch — R-CLAUDE-MAPGEN-M07E1-A-20261221 (implementacja część A, SONNET)

GOAL: wierny port 1:1 pierwszej połowy zakresu M07E1 (wiersz R-RUSTPORT-P6-M07E1-RZEKI-E1-UZUPELNIENIA-Q1 tabeli P6-25 §6:
`gra/src/.../gen-helpers.ts`:9559-10530 przy pinie 07d2fbd72) do `rust-port/engine/src/domain/mapgen/rivers_e1.rs` (+ ewentualnie podmoduły rivers_e1/*).
UWAGA: M07D-A/B (zintegrowane) już przeniosły :9097-:9714 oraz wyprzedzająco tryPlaceMainRiverAtMouth, riverTraceBudgetForSeaDist, addPathKeysToSet
(rivers_d/grid.rs, rivers_d/coast_gap.rs) — NIE duplikuj; reużyj. Wyznacz listę funkcji z :9559-10530 jeszcze nieprzeniesionych, podziel na pół
(A = pierwsza połowa wg kolejności w pliku; zapisz w raporcie granicę A/B w liniach pinu).
Wzór procesu: tematy M07C-A/B, M07D-A/B (generator wektorów z uruchomionego weba na pinie, test tests/p6_m07e1_a.rs + tests/p6_m07e1_vectors/**,
dokładna liczba wywołań rand(), porównanie bitowe score, mutacje ręczne). Nagłówek //! z pełnym ID właściciela (test p6_m00_skeleton!).

Allowlista: rust-port/engine/src/domain/mapgen/rivers_e1.rs, rivers_e1/**, mapgen/mod.rs (tylko deklaracja modułu), tests/p6_m07e1_*.rs,
tests/p6_m07e1_vectors/**, skrypt generatora wektorów (wzorem M07D). NIE ruszaj playable.rs/first_city.rs/save_load.rs/bridge.rs.
Bramki: cargo test --locked --test 'p6_m07*' --test p6_m00_skeleton; fmt --check; clippy -D warnings; git diff --check.
Env: CARGO_TARGET_DIR=/tmp/claude-0/s/652261097068/civ3-target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0.
Bez pushu, PR, merge, deploy.
