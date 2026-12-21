# 00-dispatch — R-CLAUDE-MAPGEN-M07E2-A-20261221 (część A z planu ROZPOZNANIE MAPGEN-PARYTET §6 #1)

DOMAIN: GAME · Operator/Obrona/Evaluator/FC: SONNET (engine, nie renderer)
BAZA: wip po integracji R-CLAUDE-MAPGEN-PARYTET-ROZP-20261221 (patrz runs/R-CLAUDE-MAPGEN-PARYTET-ROZP-20261221/ROZPOZNANIE.md)

## GOAL
Wierny port 1:1 z pinu 07d2fbd72 (gra/src/.../gen-helpers.ts, git show) funkcji suchych płatów i łączenia rzek:
bfsLowlandRiverPath :10532, tryForceCellRiverConnection :10581, isDryLandWithoutRiver :10674, isDryLowlandPatchHex :10679,
maxDryLowlandPatchSize :10686, tryDrainDryPatchFromRelief :10716, tryForceRiverThroughDryPatch :10787, fillDryLowlandPatches :10834,
enforceMaxDryLowlandPatches :10895, findAllOversizedDryLandPatches :10923, findLargestDryLowlandPatch :10953
do rust-port/engine/src/domain/mapgen/rivers_e2.rs (dziś szkielet 3 linie; dopuszczalny podkatalog rivers_e2/).

## ZROBIONE (nie powtarzać)
M07C-A/B, M07D-A/B, M07E1-A/B, M08-A/C, M13-A/B — używaj ich funkcji, nie duplikuj.

## Kryteria końca
Wektory z webu (ten sam seed/mapa wejściowa → identyczne hexes i zużycie rand) dla każdej funkcji, testy tests/p6_m07e2_a*.rs;
sposób generowania wektorów jak w istniejących testach M07E1 (node/tsx na pinie, skrypt w runs/<ID>/ lub tests/vectors). PRZED/PO.
cargo test engine --test p6_m07e2_a* zielone; clippy -D warnings, fmt, diff --check. Nowy kod/nazwy po angielsku, odnośnik pin:linia w komentarzu.
Sesja NIE przełączana (to SESJA-MAPA-A).

## Allowlista
rust-port/engine/src/domain/mapgen/rivers_e2.rs, rust-port/engine/src/domain/mapgen/rivers_e2/**, rust-port/engine/src/domain/mapgen/mod.rs (tylko deklaracja modułu),
rust-port/engine/tests/p6_m07e2_a*.rs, rust-port/engine/tests/vectors/m07e2_a/** (lub odpowiednik konwencji), runs/<ID>/**.
Zakazy: gra/, push/merge/PR, git add -A. CARGO_TARGET_DIR prywatny w worktree, CARGO_INCREMENTAL=0, debug=0; usunąć target po bramce.
