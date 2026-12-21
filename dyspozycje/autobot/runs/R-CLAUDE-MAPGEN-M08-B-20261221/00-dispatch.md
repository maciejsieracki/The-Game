# DISPATCH R-CLAUDE-MAPGEN-M08-B-20261221 (generator map pod 3D: OPUS low wszystkie etapy)
GOAL: port 1:1 topUpRiverGridCoverage (gen-helpers.ts :11932-:12079, pin 07d2fbd72) wg planu runs/R-CLAUDE-MAPGEN-PARYTET-ROZP*/ROZPOZNANIE.md §6, z wektorami z uruchomionego kodu web (wzór: tests/p6_m07e2_b_vectors/gen_e2_b_vectors.mjs). Dodatkowo: naprawa pre-existing FAIL p6_m00_skeleton — brak nagłówka „Temat wlasciciel:” w rust-port/engine/src/.../rivers_e2.rs (i nowych plikach rivers_e2/*), w formacie jak inne moduły mapgen.
ZROBIONE (nie powtarzać): M07E2-A (11 funkcji), M07E2-B (generateRivers + 7 etapów, 188 wektorów), M18-A, M08-C, M13-B.
ALLOWLISTA: rust-port/engine/src/mapgen/** (lub odpowiednik), rust-port/engine/tests/p6_m08_b*, nagłówki rivers_e2*, runs/<ID>/.
Mutacje stałych: zabite lub dowód równoważności. CARGO_TARGET_DIR prywatny w worktree, usuwany po bramce. Nowy kod po angielsku.
BRAMKI: cargo test p6_m08_b, p6_m07e2_a/b, p6_m00_skeleton; clippy -D warnings; fmt; diff --check.
