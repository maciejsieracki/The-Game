# 00-dispatch — R-CLAUDE-MAPGEN-M07E2-B-20261221 (część B, plan ROZPOZNANIE MAPGEN-PARYTET §6 #2)

DOMAIN: GAME · generator map pod 3D → KAŻDY etap OPUS 5.5 effort LOW (zasada 2026-12-21) · BAZA: wip HEAD (po M07E2-A)

## GOAL
Wierny port 1:1 z pinu 07d2fbd72 (gen-helpers.ts): enforceHardRiverGridStarts :10981, listUnfilledRiverGridCells :11148, ensureRiverGridAndProximity :11172,
bootstrapMainRiversFromCoast :11271, generatePhase1MainRivers :11362, generatePhase3ShortRivers :11498, ensureMassRiverGridCoverage :11547, generateRivers :11683-11928
→ rust-port/engine/src/domain/mapgen/rivers_e2.rs (lub rivers_e2/**). Dodatkowo domknij 5 przeżyłych mutacji z M07E2-A (wektory z dużym max_len, dużą masą lądu, ≥6 przebiegów enforce) — patrz runs/R-CLAUDE-MAPGEN-M07E2-A-20261221/raport-1*.md.

## ZROBIONE (nie powtarzać)
M07E2-A (11 funkcji, test p6_m07e2_a, wektory tests/p6_m07e2_a_vectors/), M07C/D/E1, M08-A/C, M13.

## Kryteria końca
Wektory z uruchomionego kodu web na pinie (generator .mjs jak w A): generate_rivers na pełnych mapach (min. 2 typy świata × 2 seedy, w tym 168×120 jeśli wykonalne czasowo) = web (ścieżki, rodzaje, zużycie rand); testy per funkcja; test mutacyjny stałych PRZED/PO; czas testu ≤ ok. 2 min debug (raportuj).
cargo test p6_m07e2_* zielone; clippy -D warnings, fmt, diff --check. Nowy kod po angielsku, komentarz pin:linia. Sesja NIE przełączana.

## Allowlista
rust-port/engine/src/domain/mapgen/rivers_e2.rs, rivers_e2/**, mapgen/mod.rs (deklaracje), rust-port/engine/tests/p6_m07e2_*.rs, rust-port/engine/tests/p6_m07e2_*_vectors/**, runs/<ID>/**.
Zakazy: gra/, renderer, src-tauri, engine/data; push/merge/PR; git add -A. CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, usunąć po bramce.
