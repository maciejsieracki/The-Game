# DISPATCH R-CLAUDE-MAPGEN-M13-B-20261221 (część B M13; A = starts.rs, zintegrowane d3d1c19bc)
GOAL: port 1:1 `gra/src/map/villages.ts` (pin 07d2fbd72, 214 linii: expectedStartCityCount, villageHutsPerCityMultiplier, targetVillageHutCount, placeVillages) do `rust-port/engine/src/domain/mapgen/villages.rs` (dziś szkielet), z wektorami z uruchomionego weba.
WZORZEC: jak M13-A (`tests/p6_m13_a.rs`, `tests/p6_m13_vectors/`): generator .mjs na pinie, porównanie pełnych wyników i dokładnej liczby rand(), floaty bitowo, mutacje ręczne (min. 10, wszystkie mają wywalać test). Nagłówek `//!` z pełnym ID (test p6_m00_skeleton).
ALLOWLISTA: `rust-port/engine/src/domain/mapgen/villages.rs` (+ ewentualnie podmoduły `villages/`), `rust-port/engine/tests/p6_m13_b.rs`, `rust-port/engine/tests/p6_m13_b_vectors/**`, generator wektorów obok. NIE ruszać mod.rs poza dodaniem podmodułu jeśli konieczne, starts.rs, gra/.
TESTY: p6_m13_b, p6_m00_skeleton, fmt --check, clippy -D warnings, git diff --check. Cargo: --locked, CARGO_TARGET_DIR w worktree, CARGO_INCREMENTAL=0, DEBUG=0; usuń target po bramce.
KOD: nowe nazwy po angielsku (ECHO E1), komentarz z odwołaniem do linii pinu.
ZAKAZY: push, PR, merge, deploy.
