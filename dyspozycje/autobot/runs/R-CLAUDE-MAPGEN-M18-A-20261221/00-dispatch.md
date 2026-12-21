# 00-dispatch — R-CLAUDE-MAPGEN-M18-A-20261221 (plan ROZPOZNANIE MAPGEN-PARYTET §6 #4)

DOMAIN: GAME · generator map pod 3D → KAŻDY etap OPUS 5.5 effort LOW · BAZA: wip HEAD

## GOAL
mapgen/generate.rs (dziś szkielet 3 linie): orkiestracja generator.ts @07d2fbd72 linie 100-482 (prep, przebiegi 1..3h-coast): adapter GeneratedMap<->HexRecord, JEDEN wspólny Mulberry32 (strumień rand jak web), terrain_scratch, typy świata.
Bez przełączenia sesji (to SESJA-MAPA-A), bez rzek (M07E2-B trwa w rivers_e2 — NIE dotykaj).

## ZROBIONE (nie powtarzać)
mapgen/* funkcje 418/448 (landsea, relief, masks, coverage, deposits, starts, villages, rivers_a..e1, rivers_e2 część A). Patrz runs/R-CLAUDE-MAPGEN-PARYTET-ROZP-20261221/ROZPOZNANIE.md.

## Kryteria końca
Test p6_m18_a*: stan hexes po przebiegu 3h-coast = web dla 4 typów świata × 2 seedy (wektory z uruchomionego generator.ts na pinie, z hakiem przerwania po 3h; generator .mjs w tests/…_vectors/), zgodne zużycie rand; czas testu raportowany; cargo test p6_m18_a* zielone; clippy -D warnings, fmt, diff --check. Nowy kod po angielsku, komentarze pin:linia.

## Allowlista
rust-port/engine/src/domain/mapgen/generate.rs, mapgen/generate/**, mapgen/types.rs (tylko dodanie typów), mapgen/mod.rs (deklaracje), rust-port/engine/tests/p6_m18_a*.rs, tests/p6_m18_a*_vectors/**, runs/<ID>/**.
Zakazy: gra/, rivers_e2*, renderer, src-tauri, playable*; push/merge/PR; git add -A. CARGO_TARGET_DIR prywatny, CARGO_INCREMENTAL=0, usunąć po bramce.
