# 00-dispatch — R-CLAUDE-MAPGEN-M07E1-B-20261221 (implementacja część B, SONNET)

GOAL: wierny port 1:1 reszty zakresu M07E1 (gen-helpers.ts przy pinie 07d2fbd72, od riverGridCellAvgSeaDist :10196 do :10530,
bez expandRiverSourceCandidates :10473 — już w A) do rust-port/engine/src/domain/mapgen/rivers_e1.rs / rivers_e1/**.
Baza: część A (merge 842c0c08b; raporty dyspozycje/autobot/runs/R-CLAUDE-MAPGEN-M07E1-A-20261221/). Uwaga z A: trySubdivideDryPatch woła
tryForceCellRiverConnection z zakresu E2 — wstrzyknij jako callback albo przenieś wyprzedzająco tę jedną funkcję (1:1, z wektorami); opisz decyzję.
Uwaga FC A: dodaj wektor obserwujący granicę filtra mas >=5 w refill (wyspa 4/5/6 heksów), jeśli wykonalne.
Wzór: generator wektorów z uruchomionego weba na pinie, test tests/p6_m07e1_b.rs + tests/p6_m07e1_vectors/**, dokładna liczba rand(), bity score, mutacje ręczne.
Allowlista: mapgen/rivers_e1.rs, mapgen/rivers_e1/**, mapgen/mod.rs (deklaracje), tests/p6_m07e1_*.rs, tests/p6_m07e1_vectors/**, generator.
NIE ruszaj playable.rs, first_city.rs, save_load.rs, bridge.rs, ai_* (trwające TURA-AI-A).
Bramki: cargo test --locked --test 'p6_m07*' --test p6_m00_skeleton; fmt --check; clippy -D warnings; git diff --check.
Env: CARGO_TARGET_DIR=/tmp/claude-0/s/652261097068/civ3-target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0.
Bez pushu, PR, merge, deploy.
