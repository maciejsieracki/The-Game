STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-MAPGEN-M07E1-A-20261221
GOAL: wierny port 1:1 pierwszej polowy zakresu M07E1 (R-RUSTPORT-P6-M07E1-RZEKI-E1-UZUPELNIENIA-Q1, gen-helpers.ts pin 07d2fbd72) do rust-port/engine/src/domain/mapgen/rivers_e1*
ZMIANY/COMMIT: 842c0c08bd68b6203ca3e7870d770a2ed7cf1e78 (gałąź claude-wip/m07e1-a, baza cbefa478c). Pliki (allowlista):
  - rust-port/engine/src/domain/mapgen/rivers_e1.rs (nagłówek A/B, helpery komórek/proximity)
  - rust-port/engine/src/domain/mapgen/rivers_e1/perf.rs, rivers_e1/place.rs
  - rust-port/engine/tests/p6_m07e1_a.rs
  - rust-port/engine/tests/p6_m07e1_vectors/gen_e1_a_vectors.mjs, web-rivers-e1-a.json (4,9 MB)
  mapgen/mod.rs bez zmian (deklaracja `pub mod rivers_e1` już była). Nie ruszano playable.rs/first_city.rs/save_load.rs/bridge.rs ani gra/.
GRANICA A/B (pin 07d2fbd72): zakres :9559-:10530; :9559-:9714 + tryPlaceMainRiverAtMouth (:9824) + riverTraceBudgetForSeaDist (:10035) + addPathKeysToSet (:10280) już zrobił M07D (nie duplikowane). Pozostałe :9715-:10530 podzielone:
  A = :9715-:10194 (refillMainRiverCoastMouthGapsOnMap .. pangeaCoastRiverGrowthCap) + expandRiverSourceCandidates (:10473-:10493, wciągnięte wyprzedzająco, bo woła je tryPlaceMainRiverFromCoast).
  B = :10196 (riverGridCellAvgSeaDist) .. :10530 (bfsNearestRiverHexOnLowland), bez expandRiverSourceCandidates.
  UWAGA dla B: trySubdivideDryPatch (:10385) woła tryForceCellRiverConnection (:10581, zakres M07E2) – trzeba wstrzyknąć/zmienić kolejność. ensurePangeaInteriorMainRivers (:10210) potrzebuje callbacku pushMain (użyć GridPushFn z place.rs) i traceRiver (rivers_b::trace) + riverSepIndex w ctx.
PORTOWANE FUNKCJE (A): refillMainRiverCoastMouthGapsOnMap (:9715), setMassRiverTargets (:9796), collectCoastMouthCandidates (:9806), tryPlaceMainRiverFromCoast (:9874), tryPlaceGridSource (:9909), landMassHasMainRiver (:9955), cellHasMainRiverSource (:9971), cellHasMainRiver (:9986), cellHasRiverSource (:9995), minLandHexesForRiverCell (:10017), RIVER_PROXIMITY_MAX_DIST/riverProximityMaxDist/riverProximityEnforceTarget (:10022-:10033), isPangeaSingleMass/RiverPerfCtx/buildRiverPerfCtx/progi mas/riverRoundProfile/idleBreakLimit/massRiverCoveragePasses/riverProximityMaxRounds/effectiveTopUpPasses/effectiveFeederPasses/riverAggressivePerf (:10049-:10155), pangeaBootstrapRiverTarget/pangeaMaxGridCellsToProcess/pangeaBootstrapMaxConsecutiveFails/pangeaBootstrapMouthMinSep/pangeaCoastRiverGrowthCap (:10156-:10194), expandRiverSourceCandidates (:10473). isTooCloseToRiverSource (:10003) – reużyty z rivers_c::trib_trace (już był).
DECYZJE TECHNICZNE:
  - ctx.pushMain/pushTributary/pushMedium/pushShort (domknięcia weba) = jawne callbacki: GridPushers/GridPushFn (tryPlaceGridSource) i PushMainFn z M07D (tryPlaceMainRiverFromCoast).
  - tryPlaceMainRiverFromCoast: mainKeys = arg ?? ctx.mainKeysCache ?? collect; alias cache-ctx obsłużony jak w top_up_once (cache wyjmowany z ctx na czas wywołania).
  - Sortowanie ujść z komparatorem losującym: js_array_sort_by (TimSort V8), kolejność i liczba rand() zgodne z webem (potwierdzone rc).
  - refill: ctx.pushMain z refill jest w webie nadpisywane przez gapPushMain w topUp...Once, więc nie jest portowane (nigdy nie wołane); mass_center_square per masa liczone przed budową ctx; mainKeysCache wędruje między masami.
  - massRiverCoveragePasses: końcowy return weba jest nieosiągalny (unia profili wyczerpana) – w Rust brak.
TESTY:
  PRZED (baza cbefa478c): rivers_e1.rs = 3 linie szkieletu, 0 funkcji, 0 wektorów E1, 0 testów E1. Pozostałe testy M07 niezmienione (kod poza rivers_e1 nie ruszany) – osobnego uruchomienia bazy NIE ZMIERZONO.
  PO: nowy test p6_m07e1_a: 1 test, 4566 przypadków z wektorów weba (perf 780, pangea 480, cells 510, expand 390, mouths 390, targets 276, from_coast 521, grid_src 798, refill 421) + 2250 scen/165 map (9x9, 30x22, 14x14..26x20 wyspy, 168x120, 76x52, 230x165 = large-map perf); 3 ziarna. Wyniki porównane: bitowo (centroidy), dokładna liczba rand() (rc), sciezki, rodzaje, usedSources, mainKeysCache, diff rzek, log wywołań push*. Czas ~28 s (debug).
  Bramki: cargo fmt --check OK; cargo clippy --locked --all-targets -- -D warnings OK (po dodaniu #[allow(too_many_arguments)] w helperze testu); git diff --cached --check OK;
  cargo test --locked --no-fail-fast --test 'p6_m07*' --test p6_m00_skeleton: wszystkie binarki OK (m07a x5, m07b2 x3, m07b3, m07b4, m07b_turn, m07c_a, m07c_b, m07d_a, m07d_b, m07e1_a, skeleton 5/5). Uwaga: przebieg zbiorczy w tle został przerwany po p6_m07b4_q4 (zabity proces), pozostałe binarki uruchomione osobno – wszystkie zielone.
  Nietrywialność (progi w teście): perf 4 profile ≥50, pangea_sep 5/6/8 ≥30, cells true/false ≥30-50, from_coast_ok dla 4 wariantów (alias/sep/none/sepnocache) ≥20, grid_src_ok dla 5 trybów ≥5 (ok_short 11), push main/trib/medium/short acc+rej, refill_some/multi ≥100.
  MUTACJE RĘCZNE (w tmp, przywrócone; cmp = brak śladu): WYKRYTE: próg 2000→2001 w riverRoundProfile; znak komparatora sortowania ujść; limit ujść large-map 8→9; usunięcie zwrotu cache do ctx (alias); max dist krótkiej 5→6; 1.85→1.8 w pangeaCoastRiverGrowthCap; radius 1..=r→1..r w expand; guard !pangeaSingleMass; usunięcie deduplikacji `seen`; soft accept refill 2→6. NIEWYKRYTE (uzasadnione równoważne): (1) tie w reduce `>=`→`>` (main-only/short): buildGridRouteCandidates daje maks. po 1 kandydacie danego rodzaju → remis niemożliwy; (2) soft accept refill 2→3: ścieżka dł. 2 i tak odrzucana przez finalize (RIVER_MIN_MAIN_LEN=3); (3) filtr mas ≥5→≥6 i ≥7: masa 5 heksów ma coastal ≤5 ≤ maxGap(5), a wyspy 6-7 heksów w wektorach nie przyjmują rzeki (bufor morza), więc granica nieobserwowalna – ryzyko niskie, ale NIE udowodnione.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (SONNET) rundy 1; potem M07E1-B (od riverGridCellAvgSeaDist :10196; uwaga o trySubdivideDryPatch wyżej).
DEPLOY/PUSH: NIE WYKONANO
