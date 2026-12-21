STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-MAPGEN-M13-A-20261221
GOAL: wierny port 1:1 czesci startowej M13 (pozycje startowe) do rust-port/engine/src/domain/mapgen/starts.rs, pin 07d2fbd72
ZMIANY/COMMIT: d3d1c19bcdb1dee5231d48661c0fc1f7531fabab (worktree /tmp/claude-0/s/652261097068/op-m13a-wt, galaz claude-wip/m13-a)
  - rust-port/engine/src/domain/mapgen/starts.rs (compute_start_positions, compute_start_positions_counted, StartPosition, StartOpts); mod.rs bez zmian
  - rust-port/engine/tests/p6_m13_a.rs (3 testy)
  - rust-port/engine/tests/p6_m13_vectors/gen_m13_vectors.mjs (generator z uruchomionego weba, wycina doslownie funkcje z pinu)
  - rust-port/engine/tests/p6_m13_vectors/web-starts.json (533 kB, 30 map, 330 przypadkow; generator deterministyczny, dwa przebiegi = ten sam MD5 a2b43a02...)
TESTY:
  PRZED: p6_m00_skeleton 5/5 ok; starts.rs = 3-liniowy szkielet; testow p6_m13* = 0.
  PO: cargo test --locked --test 'p6_m13*' --test p6_m00_skeleton: skeleton 5/5 ok, p6_m13_a 3/3 ok (starts_match_web_vectors, invariants_sorted_land_unique_and_deterministic, defaults_and_edge_cases).
  cargo fmt --check czysto; cargo clippy --locked --all-targets -- -D warnings czysto (po zamianie 2x sort_by -> sort_by_key); git diff --check czysto.
  Pokrycie: mapy pusta/bez ladu/1 heks/linie/ujemne i duze wspolrzedne w losowej kolejnosci wstawiania, 14 map heksowych, 3x(30x22, 26x20 tasowana, 12x9), 168x120; ziarna 0,1,-5,2^33+7,1.5,1e20,-1e10,0x85ebca6b,2^31,2^32 itd.; 26 wariantow opts (minCount/minDist/absMinDist, w tym ujemne i abs>min). Porownanie: pelna lista wynikowa + dokladna liczba rand() (rc) dla kazdego przypadku.
  Mutacje reczne (16, na starts.rs, kazda przywrocona; plik == kopia przed mutacjami): ZABITE 16/16: xor ziarna, d>= -> d>, < dist -> <=, tasowanie od n-1 -> n-2, j=floor(rand*i), domyslne minCount/minDist/absMinDist (3), brak sortowania wyniku, sortowanie r,q, brak sortowania kluczy, sortowanie kluczy tekstowe, Gory jako lad, brak dopelniania, brak break po minCount, dopelnianie >= -> >.
BLOKADY: brak.
UWAGI / ODSTEPSTWA (do oceny):
  1. NUMERY LINII Z TABELI P6-25 SA NIEAKTUALNE: dispatch/tabela podaja gen-helpers.ts:12475-12561, ale w pinie tam leza ensureDepositGridCoverage (:12479) i forestGridCoverageRatio (:12538), a nie starty. Prawdziwy zakres "starty" to sekcja 7: StartPosition + computeStartPositions, :12681-:12771 (przeniesione). Wpisane w naglowku starts.rs i p6_m13_a.rs.
  2. LUKA W PLANIE: funkcje gen-helpers.ts:12479-12680 (ensureDepositGridCoverage, forestGridCoverageRatio, ensureForestGridCoverage, stripDepositsFromWater, relocateForestHorses, countDepositsOnWater) NIE nalezą do zadnego wiersza tabeli (M08 konczy sie na :12474, M13 wg tabeli blednie wskazywal :12475-12561), poza allowlista tego tematu (deposits.rs / relief.rs). Wymaga osobnego tematu (propozycja: M08-C; zaleznosci: capMountainRangeClusterSize, groupLandMassKeys, landHexesByCoverageCell, eligibleForestLandCount, hexDistanceAxial) - decyzja orkiestratora.
  3. Dodatkowe API poza webem: compute_start_positions_counted (zwraca licznik rand()), compute_start_positions deleguje.
  4. Zalozenia typow: seed jako f64 (ToInt32 przez js_to_int32), opcje jako i64 | None; wspolrzedne z TerrainHex::q/r (web: hex.coords), klucze HexRecord kanoniczne "q,r" (niekanoniczne -> (0,0) w sortowaniu; w webie NaN).
  5. Czesc B (villages.ts:1-214 -> villages.rs) nie ruszana (osobny dispatch).
  6. Sprzatanie: usunieto przypadkowy rust-port/engine/target (build bez CARGO_TARGET_DIR w jednym wywolaniu), katalogi /tmp/m13-a-*.
RUNDY: 1/5
NASTEPNY KROK: Evaluator R1 (worktree op-m13a-wt, commit d3d1c19b); po integracji dispatch M13-B (villages) i decyzja co do luki z pkt 2.
DEPLOY/PUSH: NIE WYKONANO
