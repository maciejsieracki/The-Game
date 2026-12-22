# DISPATCH R-CLAUDE-MAPGEN-M18-B-20261222 (generator map pod 3D: OPUS low wszystkie etapy)
GOAL: M18-B wg ROZPOZNANIE.md §6 (runs/R-CLAUDE-MAPGEN-PARYTET-ROZP*): dokończenie generate.rs po generate_until_coast (M18-A 19ab1b6fc) — wywołanie rzek (M07E2 generate_rivers), topUp (M08-B 3ca02a488), wiosek/złóż (M13) w kolejności jak generator.ts; wektory całej mapy z uruchomionego kodu web (≥4 typy świata × 2 seedy, 76×52, plus 1× 168×120).
ALLOWLISTA: rust-port/engine/src/mapgen/** (generate.rs i wpięcia), rust-port/engine/tests/p6_m18_b*, runs/<ID>/. NIE przełączać sesji (to SESJA-MAPA-A).
ZROBIONE: M07E2-A/B, M08-B, M08-C, M13-B, M18-A.
CARGO_TARGET_DIR prywatny w worktree, usuwany po bramce. Nowy kod po angielsku. Parytet 1:1 z webem (pin 07d2fbd72): najpierw kod web (git show/grep), odstępstwa tylko udokumentowane.
BRAMKI: cargo test p6_m18_a, p6_m18_b, p6_m00_skeleton; clippy -D warnings; fmt; diff --check.
