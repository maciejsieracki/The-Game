STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-MAPGEN-M18-B-20261222
GOAL: generate.rs po generate_until_coast — rzeki (generateRivers), topUp, złoża/wioski itd. w kolejności generator.ts:482-742; wektory całej mapy z uruchomionego kodu web (4 typy × 2 seedy 76×52 + 1× 168×120).
ZMIANY/COMMIT: ad51e8244d8d2978a82bc704b5d09c3b1abedff1 (gałąź claude-wip/m18-b, baza 201bef8b5)
  - rust-port/engine/src/domain/mapgen/generate.rs: nowe `generate()`, `generate_with_switch()`, `GeneratedWorld`
    { hexes, deposits (DepositMeta), river_paths, river_path_kinds, start_positions, villages, rand_calls },
    `RiverGenSwitch` (domyślnie jak web w node: włączone, faza main+medium), `ForestHooks` (ForestOverlayHooks
    na realnych portach gen-helpers). Kolejność 1:1: clearRiverMarks → generateRivers → strip/prune×4 → topUp →
    ensureRiverOutlets → flatten → refill ujść → cap+relief floor → reapplyForestOverlay → ensureForestGridCoverage
    → placeDeposits → ensureDepositGridCoverage → strip → computeStartPositions → placeVillages (seed^0x5eed) →
    [Ziemia: szablon, cap+floor, złoża] → outlets → finalizeCoast(2) → outlets → cap+floor → las → złoża → cap+floor
    → relocateForestHorses. Jeden wspólny strumień rand (GenRng z M18-A).
  - tests/p6_m18_b_generate.rs (5 testów) + tests/p6_m18_b_vectors/{gen_m18_b_vectors.mjs, web-m18-b.json, web-m18-b-big.json}.
    Generator wektorów: git archive pinu do katalogu tymczasowego, kopia generator.ts z licznikiem rand, esbuild, pełny generateMap.
  - Odstępstwa: brak (diagnostyka reportMapGenPhase/genTimer/snapPangeaBagelAudit/console pominięte — bez wpływu na hexes).
    `margin: wgn.riverTrace.margin` nie jest czytany przez port generateRivers (M07E2) — opisane w kodzie.
TESTY:
  PRZED (release, baza 201bef8b5): p6_m18_a_generate 4/4 ok, p6_m00_skeleton 5/5 ok; p6_m18_b — nie istniał.
  PO (debug, profil bramki): p6_m18_a_generate 4/4 ok; p6_m18_b_generate 5/5 ok (143 s, z tego 168×120 ~140 s);
     p6_m00_skeleton 5/5 ok. Release: p6_m18_b 5/5 ok (42 s).
  Porównanie pełne vs web: teren, nakładka, flagi i krawędzie rzek, zloze/zlozeMinEra, riverPaths, riverPathKinds,
     startPositions, wioski, liczba wywołań rand() — identyczne we wszystkich 9 przypadkach
     (np. kontynenty/1234 168×120: rand=453448, 225 ścieżek; Rust release 41 s vs web node 150-169 s).
  clippy --lib + 3 testy bramki -D warnings: 0 ostrzeżeń. cargo fmt --check: OK. git diff --check: OK.
  Uwaga: `clippy --all-targets` w tym worktree pada na tests/bridge_contract.rs (include_str src-tauri — brak w sparse-checkout); niezwiązane z tematem.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (runda 1). Potem SESJA-MAPA-A (przełączenie sesji na generate) — poza tym tematem.
DEPLOY/PUSH: NIE WYKONANO
