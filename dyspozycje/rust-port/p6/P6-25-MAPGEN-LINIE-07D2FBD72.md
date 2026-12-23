# P6.25 generator map: zakresy linii webu w pinie 07d2fbd72 i stan modułów M00-M18

Temat: R-CLAUDE-D4-PLAN-P6-25-20261223 (D4, pozycja 16). Web: `gra/src/map/` w pinie `07d2fbd72f758705f8e1d59cc4968027ffbafe75`. Port: baza `a10691f043266e8d050438450dea9eceb604975b`.

Ten dokument zastępuje numery linii i statusy z dwóch starszych źródeł, które zostają bez zmian:

- tabela modułów w `dyspozycje/autobot/runs/R-RUSTPORT-P6-M00-MAPGEN-SZKIELET-Q1/p6-25-sec6-rows-m00-m18.txt`; czyta ją test `rust-port/engine/tests/p6_m00_skeleton.rs`, więc nie wolno jej usuwać,
- dawny plan `dyspozycje/rust-port/p6/P6-25-MAPA-GAP.md`, dostępny tylko w historii: `git show ae36d9ded:dyspozycje/rust-port/p6/P6-25-MAPA-GAP.md`.

Oba podawały linie webu z pinu `edb8fb561`. Opisy tematów, zależności i kolejność prac nadal są w dawnym planie.

## 1. Tabela modułów

Zakresy obejmują też komentarze, puste linie i deklaracje inne niż funkcje. LOC to niepuste linie zakresu, stary pin → nowy. Ścieżki portu są względem `rust-port/engine/src/domain/`. SHA leżą w historii bazy, a `D4-n` to pozycja działu D4 w `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md`.

- **zrobiony**: każda funkcja modułu z pinu ma odpowiednik w kodzie portu (sekcja 5) albo jawne „nie dotyczy".
- **częściowy**: brakuje funkcji lub reguły z pinu albo znana jest nienaprawiona różnica wyniku w zakresie modułu.
- **otwarty**: brak kodu. Żaden moduł nie ma dziś tego stanu.

| Moduł | Stary zakres (`edb8fb561`) | Nowy zakres (`07d2fbd72`) | LOC | Pliki portu | Stan | Dowód | Uwagi |
|---|---|---|---|---|---|---|---|
| M00 | brak | brak | 0 → 0 | `mapgen/mod.rs`<br>`mod.rs` | **zrobiony** | `6fb1e57bc`, `9ff69fd90` | moduły w `mapgen/mod.rs` i `domain/mod.rs`; `coast.rs` jest pustym szkieletem, bo jego zakres (M06B) powstał w `landsea.rs` |
| M01 | `earth-land-mask.generated.ts`: 1-417<br>`earth-land-mask.ts`: 21-26, 28-31, 33-36, 51-52, 79-96, 98-127, 147-170<br>`gen-helpers.ts`: 33-232, 237-251 | `earth-land-mask.generated.ts`: 1-417<br>`earth-land-mask.ts`: 21-26, 28-31, 33-36, 51-52, 79-96, 98-127, 147-170<br>`gen-helpers.ts`: 33-232, 237-251 | 682 → 682 | `map_generator.rs`<br>`mapgen/landsea.rs`<br>`mapgen/prims.rs` | **zrobiony** | `7fe46f7f4`, `0bb8a6f22` | port w silniku mają wszystkie funkcje poza `climateZoneAt`; używa jej tylko render i tam jest jej port (`rust-port/renderer/src/decor/style.rs`). Treść webu bez zmian |
| M02 | `deposit-era.ts`: 1-46<br>`generator.ts`: 762-818, 844<br>`newGameMapDefaults.ts`: 1-743<br>`riverGenSwitch.ts`: 1-83 | `deposit-era.ts`: 1-46<br>`generator.ts`: 770-826, 852<br>`newGameMapDefaults.ts`: 1-750<br>`riverGenSwitch.ts`: 1-83 | 814 → 821 | `mapgen/generate.rs`<br>`mapgen/params.rs`<br>`mapgen/rivers_e2/generate.rs` | **zrobiony** | `c1a87d4fe`, `faca762c3` | w pinie zmienił się tylko komentarz. Reguła epoki złóż istnieje, ale nowa sesja jej nie woła po generacji: D4-22 |
| M03 | `earth-land-mask.ts`: 1-20, 27, 32, 37-50, 53-78, 97, 128-146<br>`gen-helpers.ts`: 252-824 | `earth-land-mask.ts`: 1-20, 27, 32, 37-50, 53-78, 97, 128-146<br>`gen-helpers.ts`: 252-824 | 591 → 591 | `mapgen/masks.rs`<br>`mapgen/prims.rs` | **zrobiony** | `1a3321054`, `18cc444f7` | treść webu bez zmian |
| M04 | `gen-helpers.ts`: 233-236, 825-1407 | `gen-helpers.ts`: 233-236, 825-1407 | 534 → 534 | `mapgen/masks.rs`<br>`mapgen/terrain_class.rs` | **zrobiony** | `c64e29ad4`, `8c33fb364` | treść webu bez zmian |
| M05A | `gen-helpers.ts`: 1408-2365 | `gen-helpers.ts`: 1408-2365 | 883 → 883 | `mapgen/generate.rs`<br>`mapgen/relief.rs` | **częściowy** | `44af0e3e3`, D4-25 | wszystkie funkcje mają port, ale na części seedów relief różni się od webu o kilka heksów; przyczyny nie ustalono, może leżeć w innym module |
| M05B | `gen-helpers.ts`: 2366-3185 | `gen-helpers.ts`: 2366-3185 | 778 → 778 | `mapgen/relief.rs` | **częściowy** | `a8d74a51b`, D4-25 | jak M05A |
| M06A | `gen-helpers.ts`: 3186-4374 | `gen-helpers.ts`: 3186-4524 | 1118 → 1265 | `mapgen/generate.rs`<br>`mapgen/landsea.rs`<br>`mapgen/params.rs`<br>`mapgen/terrain_class.rs` | **zrobiony** | `456a8e11a`, `7eb3c0eaa`, `039b91bc9` | ostatni commit przenosi nową `topUpPangeaLandFraction` ze stałymi |
| M06B | `gen-helpers.ts`: 4375-5120 | `gen-helpers.ts`: 4525-5266 | 693 → 689 | `mapgen/landsea.rs` | **zrobiony** | `deb8055e4`, `eaf57a2e0` | kod w `landsea.rs`, nie w `coast.rs` |
| M07A | `gen-helpers.ts`: 5121-6068 | `gen-helpers.ts`: 5267-6219 | 879 → 884 | `mapgen/cluster_compute.rs`<br>`mapgen/generate.rs`<br>`mapgen/relief.rs`<br>`mapgen/rivers_a.rs`<br>`mapgen/rivers_a/fields.rs`<br>`mapgen/rivers_a/grow.rs`<br>`mapgen/rivers_a/profile.rs`<br>`mapgen/rivers_a/walk.rs` | **zrobiony** | `4e6c4a74d`, `5a0c92e78`, `232d8945b` | zmieniona `estimateLandCentroidFromSeed` ma wektory funkcji sprzed zmiany; zgodność potwierdza tylko test całej mapy |
| M07B | `gen-helpers.ts`: 6069-7249 | `gen-helpers.ts`: 6220-7400 | 1093 → 1093 | `mapgen/relief.rs`<br>`mapgen/rivers_a.rs`<br>`mapgen/rivers_a/grow.rs`<br>`mapgen/rivers_b/astar.rs`<br>`mapgen/rivers_b/coast_grow.rs`<br>`mapgen/rivers_b/edges.rs`<br>`mapgen/rivers_b/extend.rs`<br>`mapgen/rivers_b/meander.rs`<br>`mapgen/rivers_b/quotas.rs`<br>`mapgen/rivers_b/sources.rs`<br>`mapgen/rivers_b/trace.rs`<br>`mapgen/rivers_b/trace_coast.rs`<br>`mapgen/rivers_b/turn.rs`<br>`mapgen/rivers_b/window.rs` | **zrobiony** | `ee67ccaab`, `4dbd4cff4`, `ffaf8407a`, `b96a53685` | treść webu bez zmian |
| M07C | `gen-helpers.ts`: 7250-8337 | `gen-helpers.ts`: 7401-8488 | 1010 → 1010 | `mapgen/rivers_a/render_trim.rs`<br>`mapgen/rivers_c/medium.rs`<br>`mapgen/rivers_c/path.rs`<br>`mapgen/rivers_c/perp.rs`<br>`mapgen/rivers_c/trib_trace.rs`<br>`mapgen/rivers_c/tributary.rs`<br>`mapgen/rivers_c/wrap.rs` | **zrobiony** | `edbd939e9`, `4d129b5ea` | D4-2; wektory z pinu |
| M07D | `gen-helpers.ts`: 8338-9558 | `gen-helpers.ts`: 8489-9710 | 1141 → 1142 | `mapgen/generate.rs`<br>`mapgen/relief.rs`<br>`mapgen/rivers_a/grow.rs`<br>`mapgen/rivers_d.rs`<br>`mapgen/rivers_d/checks.rs`<br>`mapgen/rivers_d/coast_gap.rs`<br>`mapgen/rivers_d/grid.rs`<br>`mapgen/rivers_d/prune.rs` | **zrobiony** | `beb6d2649`, `d63449b49` | D4-3; wektory z pinu |
| M07E1 | `gen-helpers.ts`: 9559-10530 | `gen-helpers.ts`: 9711-10684 | 893 → 895 | `mapgen/rivers_c/trib_trace.rs`<br>`mapgen/rivers_d/coast_gap.rs`<br>`mapgen/rivers_e1.rs`<br>`mapgen/rivers_e1/interior.rs`<br>`mapgen/rivers_e1/perf.rs`<br>`mapgen/rivers_e1/place.rs`<br>`mapgen/rivers_e1/proximity.rs`<br>`mapgen/rivers_e2.rs` | **zrobiony** | `0f7e9f60d`, `b812be34e` | D4-4; wektory z pinu |
| M07E2 | `gen-helpers.ts`: 10531-11928 | `gen-helpers.ts`: 10685-12086 | 1302 → 1306 | `mapgen/rivers_e2.rs`<br>`mapgen/rivers_e2/generate.rs`<br>`mapgen/rivers_e2/topup.rs` | **zrobiony** | `473d90bc3`, `d3a9285fd`, `20b323b97` | wektory z pinu |
| M08 | `gen-helpers.ts`: 11929-12474 | `gen-helpers.ts`: 12087-12684 | 511 → 562 | `mapgen/coverage.rs`<br>`mapgen/deposits.rs` | **zrobiony** | `24cf53797`, `3eec27aa6` | wektory z pinu, razem z nową `relocateForestHorses`. Utrata gliny i koni w stanie sesji leży poza modułem: D4-21 |
| M09 | `cluster-spawn.ts`: 71-165, 194-208<br>`clusters.ts`: 38-58, 168-175, 1346-1350, 1538-1542, 1544-1552, 1770-1800, 1847-1867, 1869-1873, 1875-1892, 1894-1904, 1906-1967, 1969-2030, 2032-2139, 2141-2165 | `cluster-spawn.ts`: 71-165, 194-208<br>`clusters.ts`: 39-59, 171-178, 1394-1398, 1629-1633, 1635-1643, 1866-1896, 1943-1963, 1965-1969, 1971-1988, 1990-2000, 2002-2063, 2065-2126, 2128-2235, 2237-2261 | 484 → 484 | `mapgen/cluster_rivals.rs` | **zrobiony** | `958c250b0` | treść webu bez zmian |
| M10 | `clusters.ts`: 59-126, 145-167, 176-1345<br>`startScoring.ts`: 1-142 | `clusters.ts`: 60-127, 148-170, 179-1393<br>`startScoring.ts`: 1-142 | 1283 → 1326 | `mapgen/cluster_mass.rs` | **zrobiony** | `081359dec`, `b554d888d` | drugi commit przenosi omijanie terenu polarnego; `clusters.ts` od pinu tego commitu (23dd158e9) się nie zmienił |
| M11 | `clusters.ts`: 1351-1537, 1543, 1553-1769, 1801-1846, 1868, 1874, 1893, 1905, 1968, 2031, 2140, 2166-3361 | `clusters.ts`: 1399-1628, 1634, 1644-1865, 1897-1942, 1964, 1970, 1989, 2001, 2064, 2127, 2236, 2262-3461 | 1517 → 1567 | `mapgen/cluster_layout.rs` | **zrobiony** | `a7263f4ea`, `039b91bc9`, `b554d888d` | dwa ostatnie commity przenoszą nową separację stolic |
| M12 | `cluster-spawn.ts`: 54-69, 166-188, 210-445<br>`clusters.ts`: 127-144, 3362-4250 | `cluster-spawn.ts`: 54-69, 166-188, 210-446<br>`clusters.ts`: 128-147, 3462-4373 | 1126 → 1152 | `mapgen/cluster_compute.rs` | **częściowy** | `5b98ed1cc`, `b554d888d`, D4-24 | `buildClusterSpawnPlan` w pinie ma jeden zbiór użytych nazw miast, a port w bazie tego dokumentu zbiór na cywilizację. Poprawka jest gotowa na gałęzi `claude-d4-nazwy-miast-klaster-fc` (5bba5e869), niewłączona do bazy |
| M13 | `gen-helpers.ts`: 12475-12561<br>`villages.ts`: 1-214 | `gen-helpers.ts`: 12685-12771<br>`villages.ts`: 1-214 | 263 → 263 | `mapgen/landsea.rs`<br>`mapgen/prims.rs`<br>`mapgen/starts.rs`<br>`mapgen/villages.rs` | **zrobiony** | `fa1b07aef`, `5f0376fcc` | wektory z pinu. Zbieranie wiosek w sesji to osobny zakres: D4-9 |
| M14 | `range-hexes.ts`: 1-115<br>`territory-work.ts`: 1-166<br>`territory.ts`: 1-145<br>`wonder-placement.ts`: 1-119 | `range-hexes.ts`: 1-141<br>`territory-work.ts`: 1-173<br>`territory.ts`: 1-309<br>`wonder-placement.ts`: 1-119 | 503 → 690 | `terrain.rs`<br>`territory.rs`<br>`wonder_placement.rs` | **zrobiony** | `ffc28657f`, `33ca78668` | drugi commit przenosi promienie 5 i 3 oraz pierwszeństwo miast. Indeks właściciela heksu z pinu to optymalizacja bez zmiany wyniku, nieprzenoszona |
| M15 | `improvement-build.ts`: 1559-1569<br>`road-movement.ts`: 1-84 | `improvement-build.ts`: 1744-1754<br>`road-movement.ts`: 1-84 | 87 → 87 | `roads.rs` | **zrobiony** | `1e80d5549` | treść webu bez zmian |
| M16 | `improvement-build.ts`: 50-1558 | `freshwater.ts`: 1-172<br>`improvement-build.ts`: 55-1743 | 1398 → 1726 | `freshwater.rs`<br>`improvement_build.rs` | **częściowy** | `c6b5f7978`, `3eda454eb`, `cc7bbf00f`, `039b91bc9` | brakuje reguły z pinu: poza złożem stadnina wymaga zbudowanej własnej stadniny na sąsiednim heksie. Nie ma też komunikatu blokady stadniny ani `listTypes`, czyli listy ulepszeń dla panelu budowy (sekcja 4). Żadna pozycja D4 tego nie obejmuje |
| M17 | `mapSnapshot.ts`: 1-404 | `mapSnapshot.ts`: 1-404 | 380 → 380 | `map_snapshot.rs` | **zrobiony** | `cb2bb34a1` | treść webu bez zmian |
| M18 | `generator.ts`: 100-761, 819-843, 845-848 | `generator.ts`: 102-769, 827-851, 853-856 | 646 → 652 | `mapgen/generate.rs`<br>`playable_map_gen.rs` | **zrobiony** | `7404302d1`, `09d087b3e`, `552b823b9` | D4-5 i D4-6; test 9 map z pinu. Szersze porównanie map trwa w D4-14 |

Pełne ID tematów:

- M00: `R-RUSTPORT-P6-M00-MAPGEN-SZKIELET-Q1`
- M01: `R-RUSTPORT-P6-M01-RDZEN-WERYFIKACJA-Q1`
- M02: `R-RUSTPORT-P6-M02-PARAMETRY-NOWEJ-GRY-Q1`
- M03: `R-RUSTPORT-P6-M03-MASKI-CENTRA-UZUPELNIENIE-Q1`
- M04: `R-RUSTPORT-P6-M04-TEREN-KLASYFIKACJA-GRANICE-Q1`
- M05A: `R-RUSTPORT-P6-M05A-RELIEF-A-MASY-POKRYCIE-Q1`
- M05B: `R-RUSTPORT-P6-M05B-RELIEF-B-POKRYCIE-PASMA-Q1`
- M06A: `R-RUSTPORT-P6-M06A-LAD-MORZE-WYBRZEZE-A-Q1`
- M06B: `R-RUSTPORT-P6-M06B-LAD-MORZE-WYBRZEZE-B-Q1`
- M07A: `R-RUSTPORT-P6-M07A-RZEKI-A-SCIEZKI-POLA-Q1`
- M07B: `R-RUSTPORT-P6-M07B-RZEKI-B-TRACE-Q1`
- M07C: `R-RUSTPORT-P6-M07C-RZEKI-C-DOPLYWY-SREDNIE-Q1`
- M07D: `R-RUSTPORT-P6-M07D-RZEKI-D-WALIDACJA-PRZYCINANIE-Q1`
- M07E1: `R-RUSTPORT-P6-M07E1-RZEKI-E1-UZUPELNIENIA-Q1`
- M07E2: `R-RUSTPORT-P6-M07E2-RZEKI-E2-GENERATE-RIVERS-Q1`
- M08: `R-RUSTPORT-P6-M08-ZLOZA-LAS-FAIRPLAY-Q1`
- M09: `R-RUSTPORT-P6-M09-KLASTRY-RYWALE-MIN-Q1`
- M10: `R-RUSTPORT-P6-M10-KLASTRY-MASY-BRAMKI-Q1`
- M11: `R-RUSTPORT-P6-M11-KLASTRY-UKLAD-STOLIC-Q1`
- M12: `R-RUSTPORT-P6-M12-KLASTRY-COMPUTE-SPAWN-PLAN-Q1`
- M13: `R-RUSTPORT-P6-M13-STARTY-WIOSKI-Q1`
- M14: `R-RUSTPORT-P6-M14-TERYTORIUM-ZASIEG-CUDA-Q1`
- M15: `R-RUSTPORT-P6-M15-DROGI-RUCH-REGULY-Q1`
- M16: `R-RUSTPORT-P6-M16-ULEPSZENIA-BUDOWA-REGULY-Q1`
- M17: `R-RUSTPORT-P6-M17-SNAPSHOT-MAPY-Q1`
- M18: `R-RUSTPORT-P6-M18-GENERATE-MAP-ORKIESTRACJA-Q1`

## 2. Zmiany w webie między pinami

Deklaracje poziomu pliku: dodane 58 (w tym funkcji 31), usunięte 0, zmienione 38. „Zmieniona" znaczy inną treść po pominięciu komentarzy i odstępów. Moduł „-" oznacza plik spoza tabeli P6-25.

### Dodane

| Moduł | Plik | Linie w pinie | Nazwa | Powód przypisania | Port |
|---|---|---|---|---|---|
| M06A | `gen-helpers.ts` | 3705-3837 | `topUpPangeaLandFraction` | udział lądu Pangei; leży w starym zakresie M06A | mapgen/landsea.rs:1893 `top_up_pangea_land_fraction` |
| M06A | `gen-helpers.ts` | 3840-3840 | `PANGEA_TOPUP_MARGIN_MIN_D` | stała topUpPangeaLandFraction | mapgen/landsea.rs:1879 `PANGEA_TOPUP_MARGIN_MIN_D` |
| M06A | `gen-helpers.ts` | 3841-3841 | `PANGEA_TOPUP_MARGIN_RING_CEIL` | stała topUpPangeaLandFraction | mapgen/landsea.rs:1881 `PANGEA_TOPUP_MARGIN_RING_CEIL` |
| M06A | `gen-helpers.ts` | 3844-3844 | `PANGEA_TOPUP_DEFICIT_PHASE2_FRACTION` | stała topUpPangeaLandFraction | mapgen/landsea.rs:1883 `PANGEA_TOPUP_DEFICIT_PHASE2_FRACTION` |
| M06A | `gen-helpers.ts` | 3845-3845 | `PANGEA_TOPUP_PHASE2_MAX_ROUNDS` | stała topUpPangeaLandFraction | mapgen/landsea.rs:1885 `PANGEA_TOPUP_PHASE2_MAX_ROUNDS` |
| M08 | `gen-helpers.ts` | 12634-12669 | `relocateForestHorses` | złoża koni; leży w starym zakresie M08 | mapgen/coverage.rs:237 `relocate_forest_horses` |
| M10 | `clusters.ts` | 378-395 | `polarProximityTier` | leży w starym zakresie M10 (za regionMassDominance) | mapgen/cluster_mass.rs:1410 `polar_proximity_tier` |
| M10 | `clusters.ts` | 787-790 | `dropPolarHexCandidates` | woła ją pickBestLocalLandSpawn i pickCenterInMassSpread (M10) | mapgen/cluster_mass.rs:1439 `drop_polar_hex_candidates` |
| M11 | `clusters.ts` | 1533-1542 | `capitalMinSeparationProportional` | woła ją capitalMinSeparationForMap (M11) | mapgen/cluster_layout.rs:286 `capital_min_separation_proportional` |
| M11 | `clusters.ts` | 1545-1550 | `capitalSepFeasibleCap` | woła ją capitalMinSeparationForMap (M11) | mapgen/cluster_layout.rs:299 `capital_sep_feasible_cap` |
| M11 | `clusters.ts` | 1552-1552 | `CAPITAL_SEP_AREA_FACTOR` | stała capitalSepFeasibleCap | mapgen/cluster_layout.rs:294 `CAPITAL_SEP_AREA_FACTOR` |
| M11 | `clusters.ts` | 1553-1553 | `CAPITAL_SEP_AREA_FACTOR_SMALL` | stała capitalSepFeasibleCap | mapgen/cluster_layout.rs:296 `CAPITAL_SEP_AREA_FACTOR_SMALL` |
| M14 | `range-hexes.ts` | 55-55 | `ParsedHexKeys` | typ parsedHexKeysOf | stała lub typ, bez osobnego wpisu |
| M14 | `range-hexes.ts` | 56-56 | `parsedHexKeysCache` | pamięć podręczna parsedHexKeysOf | stała lub typ, bez osobnego wpisu |
| M14 | `range-hexes.ts` | 62-76 | `parsedHexKeysOf` | woła ją collectTerritoryHexKeysByOwner (M14) | nie dotyczy (pamięć podręczna webu; parsowanie klucza: territory.rs:137 `parse_hex_key`) |
| M14 | `territory.ts` | 75-75 | `FORT_TERRITORY_RADIUS` | stała cityTerritoryRadius | `zasieg_terytorium` w `rust-port/engine/data/terrain-improvements.json` |
| M14 | `territory.ts` | 77-77 | `OUTPOST_TERRITORY_RADIUS` | stała cityTerritoryRadius | `zasieg_terytorium` w `rust-port/engine/data/terrain-improvements.json` |
| M14 | `territory.ts` | 166-166 | `HexOwnerCell` | indeks właściciela heksu | stała lub typ, bez osobnego wpisu |
| M14 | `territory.ts` | 167-171 | `NodesEntry` | indeks właściciela heksu | stała lub typ, bez osobnego wpisu |
| M14 | `territory.ts` | 172-172 | `NODES_ENTRY_MAX` | indeks właściciela heksu | stała lub typ, bez osobnego wpisu |
| M14 | `territory.ts` | 173-173 | `nodesEntries` | indeks właściciela heksu | stała lub typ, bez osobnego wpisu |
| M14 | `territory.ts` | 174-174 | `nodesEntrySeq` | indeks właściciela heksu | stała lub typ, bez osobnego wpisu |
| M14 | `territory.ts` | 175-175 | `NO_ORDER` | indeks właściciela heksu | stała lub typ, bez osobnego wpisu |
| M14 | `territory.ts` | 177-177 | `ownerIndexPack` | indeks właściciela heksu | nie dotyczy (indeks wydajnościowy webu, wynik = territoryOwnerAt) |
| M14 | `territory.ts` | 179-179 | `NodeLike` | indeks właściciela heksu | stała lub typ, bez osobnego wpisu |
| M14 | `territory.ts` | 180-180 | `nodeKind` | indeks właściciela heksu | nie dotyczy (indeks wydajnościowy webu) |
| M14 | `territory.ts` | 183-217 | `nodesEntryFor` | indeks właściciela heksu | nie dotyczy (indeks wydajnościowy webu) |
| M14 | `territory.ts` | 223-226 | `territoryNodesContentId` | indeks właściciela heksu | nie dotyczy (klucz pamięci podręcznej webu) |
| M14 | `territory.ts` | 236-273 | `territoryOwnerIndex` | indeks właściciela heksu | nie dotyczy (indeks wydajnościowy webu) |
| M14 | `territory.ts` | 280-289 | `territoryOwnerLookup` | indeks właściciela heksu | territory.rs:229 `territory_owner_at` |
| M16 | `freshwater.ts` | 19-21 | `NEIGHBORS` | nowy plik: woda słodka dla irygacji i farm | freshwater.rs:14 `NEIGHBORS` |
| M16 | `freshwater.ts` | 23-23 | `EMPTY_SET` | nowy plik: woda słodka dla irygacji i farm | stała lub typ, bez osobnego wpisu |
| M16 | `freshwater.ts` | 26-26 | `__riverHexSetCache` | nowy plik: woda słodka dla irygacji i farm | stała lub typ, bez osobnego wpisu |
| M16 | `freshwater.ts` | 29-29 | `__lakeHexSetCache` | nowy plik: woda słodka dla irygacji i farm | stała lub typ, bez osobnego wpisu |
| M16 | `freshwater.ts` | 32-44 | `getRiverPathHexSet` | nowy plik: woda słodka dla irygacji i farm | freshwater.rs:87 `river_path_hex_set` |
| M16 | `freshwater.ts` | 46-48 | `isWaterHex` | nowy plik: woda słodka dla irygacji i farm | freshwater.rs:16 `is_water` |
| M16 | `freshwater.ts` | 54-108 | `getLakeHexSet` | nowy plik: woda słodka dla irygacji i farm | freshwater.rs:22 `lake_hex_set` |
| M16 | `freshwater.ts` | 111-113 | `isLakeHex` | nowy plik: woda słodka dla irygacji i farm | freshwater.rs:22 `lake_hex_set` |
| M16 | `freshwater.ts` | 116-124 | `isLakeAdjacent` | nowy plik: woda słodka dla irygacji i farm | freshwater.rs:110 `is_lake_adjacent` |
| M16 | `freshwater.ts` | 127-136 | `hasRiverWaterAccess` | nowy plik: woda słodka dla irygacji i farm | freshwater.rs:124 `has_river_water_access` |
| M16 | `freshwater.ts` | 143-148 | `hasFreshwaterAccess` | nowy plik: woda słodka dla irygacji i farm | freshwater.rs:143 `has_freshwater_access` |
| M16 | `freshwater.ts` | 157-167 | `isFreshwaterReservedHex` | nowy plik: woda słodka dla irygacji i farm | freshwater.rs:149 `is_freshwater_reserved_hex` |
| M16 | `freshwater.ts` | 170-172 | `invalidateFreshwaterCache` | nowy plik: woda słodka dla irygacji i farm | nie dotyczy (czyszczenie WeakMap webu) |
| M16 | `improvement-build.ts` | 904-914 | `builtStudHexKeys` | reguła budowy stadniny | BRAK |
| M16 | `improvement-build.ts` | 922-932 | `hasBuiltOwnStudNeighbor` | reguła budowy stadniny | BRAK |
| M16 | `improvement-build.ts` | 950-965 | `isHexNearRiver` | wydzielona z createQualifier.isRiverAdjacent (M16) | improvement_build.rs:1128 `is_river_adjacent` |
| M16 | `improvement-build.ts` | 993-1009 | `roadAdjacencyOk` | wydzielona z createQualifier.isRoadQualified (M16) | improvement_build.rs:1097 `is_road_qualified` |
| M16 | `improvement-build.ts` | 1015-1026 | `roadBuildBlockReason` | opis reguły qualifies('droga') (M16) | improvement_build.rs:1192 `road_build_block_reason` |
| M16 | `improvement-build.ts` | 1523-1548 | `buildCandidateHexKeys` | wydzielona z createImprovementBuildApi (M16) | improvement_build.rs:1654 `create_improvement_build_api` |
| M16 | `improvement-build.ts` | 1551-1556 | `isHexInPlayerTerritoryForState` | logika createQualifier.inPlayerTerritory (M16) | improvement_build.rs:1084 `in_player_territory` |
| M16 | `improvement-build.ts` | 1563-1603 | `getStadninaBuildBlockReason` | komunikat blokady budowy, jak getForestBuildBlockReason (M16) | BRAK |
| - | `map-attack-city.ts` | 50-64 | `armyLeaderForSelection` | plik poza tabelą P6-25 (atak na miasto) | poza zakresem |
| - | `terrain-names.ts` | 14-24 | `TerenRow` | nowy plik: nazwy terenów, bez udziału generatora | poza zakresem |
| - | `terrain-names.ts` | 26-35 | `TEREN_TABLE` | nowy plik: nazwy terenów, bez udziału generatora | poza zakresem |
| - | `terrain-names.ts` | 38-40 | `TEREN_LABEL_PL` | nowy plik: nazwy terenów, bez udziału generatora | poza zakresem |
| - | `terrain-names.ts` | 43-45 | `TEREN_MINIMAP_KEY` | nowy plik: nazwy terenów, bez udziału generatora | poza zakresem |
| - | `terrain-names.ts` | 48-50 | `TEREN_DANE_LABEL_TO_ENUM` | nowy plik: nazwy terenów, bez udziału generatora | poza zakresem |
| - | `terrain-names.ts` | 53-57 | `TEREN_MOVEMENT_KEY_ALIASES` | nowy plik: nazwy terenów, bez udziału generatora | poza zakresem |

### Usunięte

Brak usuniętych deklaracji poziomu pliku.

### Zmienione

W żadnej z nich nie przybyła ani nie ubyła nazwana funkcja wewnętrzna.

| Moduł | Plik | Linie stare | Linie w pinie | Nazwa |
|---|---|---|---|---|
| M12 | `cluster-spawn.ts` | 216-438 | 216-439 | `buildClusterSpawnPlan` |
| M12 | `clusters.ts` | 128-144 | 129-147 | `ClusterPlacement` |
| M10 | `clusters.ts` | 584-589 | 613-620 | `SpawnLandCandidate` |
| M10 | `clusters.ts` | 591-613 | 622-646 | `sortSpawnLandCandidates` |
| M10 | `clusters.ts` | 616-668 | 649-703 | `sortSpawnCandidatesWithSpreadBias` |
| M10 | `clusters.ts` | 748-785 | 793-831 | `pickBestLocalLandSpawn` |
| M10 | `clusters.ts` | 916-986 | 962-1033 | `pickCenterInMassSpread` |
| M10 | `clusters.ts` | 1146-1344 | 1193-1392 | `placeClusterCentersAcrossLandmasses` |
| M11 | `clusters.ts` | 1485-1493 | 1561-1582 | `capitalMinSeparationForMap` |
| M11 | `clusters.ts` | 1522-1530 | 1602-1611 | `clusterCenterPlacementSepForMap` |
| M11 | `clusters.ts` | 1697-1768 | 1788-1864 | `pickSpawnHexWithCapitalGates` |
| M11 | `clusters.ts` | 2195-2265 | 2291-2361 | `pickCapitalHexInRegion` |
| M11 | `clusters.ts` | 2320-2349 | 2416-2446 | `buildClusterCities` |
| M11 | `clusters.ts` | 2455-2587 | 2552-2685 | `enforceLocalLandDominance` |
| M11 | `clusters.ts` | 2597-2652 | 2695-2752 | `buildClusterCitiesWithLandGate` |
| M12 | `clusters.ts` | 3373-4250 | 3473-4373 | `computeClusters` |
| M07A | `gen-helpers.ts` | 5982-6014 | 6132-6165 | `estimateLandCentroidFromSeed` |
| M07D | `gen-helpers.ts` | 8443-8485 | 8594-8637 | `buildOceanReachableRiverHexKeys` |
| M07E1 | `gen-helpers.ts` | 10343-10376 | 10495-10529 | `bfsNearestRiverHexOnLowland` |
| M07E1 | `gen-helpers.ts` | 10379-10422 | 10532-10576 | `bfsLowlandRiverPath` |
| M07E2 | `gen-helpers.ts` | 10532-10558 | 10686-10713 | `maxDryLowlandPatchSize` |
| M07E2 | `gen-helpers.ts` | 10679-10736 | 10834-10892 | `fillDryLowlandPatches` |
| M07E2 | `gen-helpers.ts` | 10767-10794 | 10923-10951 | `findAllOversizedDryLandPatches` |
| M07E2 | `gen-helpers.ts` | 10796-10821 | 10953-10979 | `findLargestDryLowlandPatch` |
| M18 | `generator.ts` | 148-756 | 150-764 | `generateMap` |
| M16 | `improvement-build.ts` | 133-146 | 138-153 | `ImprovementBuildCallbacks` |
| M16 | `improvement-build.ts` | 770-805 | 780-815 | `depositAllowsPlayerImprovement` |
| M16 | `improvement-build.ts` | 890-896 | 934-940 | `buildRiverHexSet` |
| M16 | `improvement-build.ts` | 920-1166 | 1028-1272 | `createQualifier` |
| M16 | `improvement-build.ts` | 1415-1557 | 1613-1742 | `createImprovementBuildApi` |
| - | `map-attack-city.ts` | 31-41 | 32-44 | `ResolveEnemyCityClickInput` |
| - | `map-attack-city.ts` | 83-155 | 106-180 | `resolveEnemyCityClick` |
| - | `minimap.ts` | 77-86 | 79-79 | `TEREN_KEY` |
| M14 | `range-hexes.ts` | 28-50 | 28-53 | `collectTerritoryHexKeysByOwner` |
| M14 | `territory-work.ts` | 37-46 | 37-53 | `makeTerritoryWorkableFilter` |
| M14 | `territory.ts` | 37-37 | 38-47 | `TerritoryNode` |
| M14 | `territory.ts` | 74-78 | 89-93 | `cityTerritoryRadius` |
| M14 | `territory.ts` | 106-125 | 122-160 | `territoryOwnerAt` |

## 3. Wyjątki

- Zakresy modułów nie nachodzą na siebie, a każda deklaracja leży w całości w jednym module, tym samym co w starej tabeli.
- Niezmienione linie, które przeszły do innego modułu: 4. Stara granica M06B i M07A przecinała komentarz nad `auditMapTerrainData` (stare linie 5117-5120, w pinie 5267-5270). Komentarz należy teraz do M07A, razem z funkcją.
- Zakresy jednoliniowe (np. w M02, M03, M11) pochodzą ze starego podziału; to głównie puste linie między deklaracjami.
- Poza modułami, jak w starej tabeli: importy i nagłówki części plików oraz deklaracje z listy niżej.

| Plik | Deklaracje bez modułu |
|---|---|
| `cluster-spawn.ts` | `ClusterSpawnSlot`, `ForeignTypeClusterGroup`, `capitalOf`, `pickSecondHumanStartHex`, `displayLabelForSlot` |
| `genWorker.ts` | `GenWorkerRequest`, `GenWorkerResponse`, `kod poziomu pliku` |
| `improvement-build.ts` | `HexWithZloze` |
| `map-attack-city.ts` | `MapEnemyCityClickAction`, `isCivilianUnit`, `ResolveEnemyCityClickInput`, `armyLeaderForSelection`, `adjacentPlayerAttackers`, `resolveAttacker`, `resolveEnemyCityClick` |
| `mapGenAsync.ts` | `yieldMain`, `generujSwiatAsync`, `generujSwiatInWorker`, `generujSwiatOnMainWithYields` |
| `mapGenProgress.ts` | `MAP_GEN_PHASE_TOTAL`, `MapGenProgressCallback`, `MAP_GEN_PHASE_LABELS`, `reportMapGenPhase`, `MapGenPhaseKey`, `MapGenPhaseTimings`, `MAP_GEN_PHASE_KEYS`, `createMapGenTimer` |
| `minimap.ts` | `MinimapHexData`, `MinimapMarkerData`, `MinimapData`, `MinimapCityInput`, `MinimapUnitInput`, `MinimapCameraInput`, `GetMinimapDataOptions`, `TEREN_KEY`, `DEFAULT_CITY_COLOR`, `DEFAULT_OUTPOST_COLOR`, `DEFAULT_UNIT_COLOR`, `MinimapFogState`, `hexFogState`, `isMinimapMarkerVisible`, `computeViewport`, `MinimapHexRef`, `_mmCacheMap`, `_mmHexes`, `_mmKeys`, `_mmRefs`, `ensureMinimapCache`, `getMinimapData` |
| `road-network.ts` | `ROAD_DIRS`, `ROAD_MASK_NONE`, `ROAD_MASK_FULL`, `ROAD_NODE_MIN_ARMS`, `ROAD_ARM_WIDTH_RATIO`, `ROAD_NODE_RADIUS_RATIO`, `SQRT3`, `roadDirBit`, `roadMaskHasDir`, `computeRoadMask`, `roadMaskArms`, `roadArmCount`, `roadMaskHasNode`, `roadMaskIsLonePatch`, `roadPortOffset`, `roadPortRotationY`, `roadArmLength`, `roadHexesToRefresh` |
| `terrain-names.ts` | `TerenRow`, `TEREN_TABLE`, `TEREN_LABEL_PL`, `TEREN_MINIMAP_KEY`, `TEREN_DANE_LABEL_TO_ENUM`, `TEREN_MOVEMENT_KEY_ALIASES` |
| `territory-border.ts` | `HEX_DIRS`, `BorderLoopPoint`, `BorderEdge`, `fixNegativeZeroString`, `borderVertexKey`, `hexCornerWorld`, `collectTerritoryBoundaryEdges`, `AdjEntry`, `buildAdjacency`, `pickNextEdge`, `traceTerritoryBoundaryLoops`, `computeTerritoryBorderLoops`, `makeAxialHexCenterFn` |

## 4. Braki portu wykryte przy aktualizacji

| Moduł | Funkcja webu | Skutek |
|---|---|---|
| M16 | `builtStudHexKeys`, `hasBuiltOwnStudNeighbor` | od epoki Żelaza port pozwala postawić stadninę poza złożem konia, gdy jest trasa handlowa z końmi lub 50 koni w magazynie, bez sąsiedniej stadniny (`is_livestock_unlocked_for_placement_hex` nie zna tego warunku); web wymaga jej od 2026-11-11 (`8f67bbcc4`) |
| M16 | `getStadninaBuildBlockReason` | brak komunikatu, dlaczego stadniny nie da się postawić |
| M16 | `listTypes` wewnątrz `createImprovementBuildApi` (1655-1685) | port nie składa listy ulepszeń dla panelu budowy (nazwa, koszt, dostępność, powód blokady); pominięte świadomie w temacie M16 i odłożone do jego rundy 2. Brakuje też używanej tylko tam `getImprovementLockHint` (`gra/src/game/improvement-tech.ts`, poza zakresem M16) |
| M12 | `buildClusterSpawnPlan` | plan może powtórzyć nazwę miasta między cywilizacjami; nazwy w sesji były zgodne z webem w pomiarze D4-24 |

## 5. Funkcje modułów: linie w pinie i miejsce w porcie

Linie bez komentarza nad funkcją. „Wchłonięte" oznacza logikę wewnątrz wskazanej funkcji portu, a „nie dotyczy" kod, którego generator w porcie nie potrzebuje: diagnostykę, pasek postępu, mechanizmy przeglądarki, pamięć podręczną i indeksy wydajnościowe webu, funkcje używane tylko poza generatorem oraz funkcje bez wołających. Miejsce w porcie wskazuje odpowiednik; wierność opisuje Dodatek A w `dyspozycje/autobot/runs/R-CLAUDE-D4-STAN-MAPGEN-20261223/STAN-MAPGEN.md`.

### M01 (19)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `earth-land-mask.ts` | 29-31 | `earthNorthOceanRows` | mapgen/prims.rs:459 `earth_north_ocean_rows` |  |
| `earth-land-mask.ts` | 34-36 | `earthSouthOceanRows` | mapgen/prims.rs:464 `earth_south_ocean_rows` |  |
| `earth-land-mask.ts` | 80-96 | `sampleEarthTemplateLand` | mapgen/prims.rs:532 `sample_earth_template_land` |  |
| `earth-land-mask.ts` | 99-127 | `earthHexToTemplateNorm` | mapgen/prims.rs:558 `earth_hex_to_template_norm` |  |
| `earth-land-mask.ts` | 148-170 | `earthTemplateLandAt` | mapgen/prims.rs:605 `earth_template_land_at` |  |
| `gen-helpers.ts` | 57-65 | `mulberry32` | map_generator.rs:206 `Mulberry32` | typ z metodą losującą |
| `gen-helpers.ts` | 72-80 | `buildPermTable` | mapgen/prims.rs:57 `build_perm_table` |  |
| `gen-helpers.ts` | 83-86 | `cosLerp` | mapgen/prims.rs:70 `cos_lerp` |  |
| `gen-helpers.ts` | 89-106 | `valueNoise2D` | mapgen/prims.rs:278 `value_noise_2d` |  |
| `gen-helpers.ts` | 109-118 | `fbm` | mapgen/prims.rs:300 `fbm` |  |
| `gen-helpers.ts` | 135-140 | `hexDistanceAxial` | mapgen/prims.rs:319 `hex_distance_axial` |  |
| `gen-helpers.ts` | 152-154 | `isWaterTerrainLocal` | mapgen/landsea.rs:53 `is_water_terrain_local`; mapgen/prims.rs:346 `is_water_terrain_local` |  |
| `gen-helpers.ts` | 157-159 | `hexKey` | mapgen/prims.rs:332 `hex_key` |  |
| `gen-helpers.ts` | 193-213 | `climateBandAt` | mapgen/prims.rs:361 `climate_band_at` |  |
| `gen-helpers.ts` | 216-221 | `climateZoneAt` | nie dotyczy | funkcja renderu, nie generatora: w webie woła ją tylko `render/mapRenderStyle.ts:isWarmJungleForestHex`; port: `climate_zone_at` w `rust-port/renderer/src/decor/style.rs` |
| `gen-helpers.ts` | 223-225 | `isPolarClimateBand` | mapgen/prims.rs:341 `is_polar_climate_band` |  |
| `gen-helpers.ts` | 228-231 | `latitudinalOceanBufferRows` | mapgen/prims.rs:351 `latitudinal_ocean_buffer_rows` |  |
| `gen-helpers.ts` | 238-242 | `climateForestThreshold` | mapgen/prims.rs:397 `climate_forest_threshold` |  |
| `gen-helpers.ts` | 244-246 | `canAssignClimateDesert` | mapgen/prims.rs:410 `can_assign_climate_desert` |  |

### M02 (67)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `deposit-era.ts` | 11-16 | `zlozeMinEraFor` | mapgen/params.rs:1341 `zloze_min_era_for` |  |
| `deposit-era.ts` | 18-23 | `isDepositVisible` | mapgen/params.rs:1354 `is_deposit_visible` |  |
| `deposit-era.ts` | 25-28 | `visibleZloze` | mapgen/params.rs:1366 `visible_zloze` |  |
| `deposit-era.ts` | 30-38 | `ensureDepositEraMeta` | mapgen/params.rs:1372 `ensure_deposit_era_meta` |  |
| `deposit-era.ts` | 40-46 | `countHiddenMetalDeposits` | mapgen/params.rs:1387 `count_hidden_metal_deposits` |  |
| `generator.ts` | 798-800 | `normMenuLabel` | wchłonięte | wchłonięte w `rozmiar_from_menu_label` (params.rs) |
| `generator.ts` | 806-815 | `rozmiarFromMenuLabel` | mapgen/params.rs:254 `rozmiar_from_menu_label` |  |
| `generator.ts` | 817-820 | `rozmiarToDims` | mapgen/params.rs:267 `rozmiar_to_dims` |  |
| `generator.ts` | 823-825 | `menuLabelToDims` | mapgen/params.rs:273 `menu_label_to_dims` |  |
| `newGameMapDefaults.ts` | 56-58 | `normLabel` | mapgen/params.rs:47 `norm_pl_menu_label` | alias normPlMenuLabel |
| `newGameMapDefaults.ts` | 61-69 | `mapSizeLabelFromDims` | mapgen/params.rs:305 `map_size_label_from_dims` |  |
| `newGameMapDefaults.ts` | 71-74 | `mapSizeLabelFromMenuLabel` | mapgen/params.rs:322 `map_size_label_from_menu_label` |  |
| `newGameMapDefaults.ts` | 77-80 | `aktywneTypyFromMapLabel` | mapgen/params.rs:432 `aktywne_typy_from_map_label` |  |
| `newGameMapDefaults.ts` | 85-96 | `defaultRywaleFromMapLabel` | mapgen/params.rs:438 `default_rywale_from_map_label` |  |
| `newGameMapDefaults.ts` | 109-122 | `rywaleMenuForMapLabel` | mapgen/params.rs:448 `rywale_menu_for_map_label` |  |
| `newGameMapDefaults.ts` | 125-128 | `typSwiataFromMenuLabel` | mapgen/params.rs:479 `typ_swiata_from_menu_label` |  |
| `newGameMapDefaults.ts` | 144-151 | `normQualityLabel` | mapgen/params.rs:65 `norm_quality_label` |  |
| `newGameMapDefaults.ts` | 154-159 | `qualityTierFromLabel` | mapgen/params.rs:551 `quality_tier_from_label` |  |
| `newGameMapDefaults.ts` | 161-165 | `qualityTierToLabel` | mapgen/params.rs:565 `quality_tier_to_label` |  |
| `newGameMapDefaults.ts` | 177-179 | `bundledMapQualityPreset` | mapgen/params.rs:582 `bundled_map_quality_preset` |  |
| `newGameMapDefaults.ts` | 182-184 | `bundledMapQualityFromLabel` | mapgen/params.rs:590 `bundled_map_quality_from_label` |  |
| `newGameMapDefaults.ts` | 187-190 | `isLargeMapMenuLabel` | mapgen/params.rs:595 `is_large_map_menu_label` |  |
| `newGameMapDefaults.ts` | 197-202 | `densityTierFromLabel` | mapgen/params.rs:606 `density_tier_from_label` |  |
| `newGameMapDefaults.ts` | 204-208 | `densityTierToLabel` | mapgen/params.rs:620 `density_tier_to_label` |  |
| `newGameMapDefaults.ts` | 227-242 | `worldGenerationPresetFromLabels` | mapgen/params.rs:657 `world_generation_preset_from_labels` |  |
| `newGameMapDefaults.ts` | 245-247 | `densityMultiplier` | mapgen/params.rs:680 `density_multiplier` |  |
| `newGameMapDefaults.ts` | 250-252 | `maxRiversFromDensity` | mapgen/params.rs:685 `max_rivers_from_density` |  |
| `newGameMapDefaults.ts` | 264-271 | `maxRiversForMapAndDensity` | mapgen/params.rs:695 `max_rivers_for_map_and_density` |  |
| `newGameMapDefaults.ts` | 274-278 | `riverMinPathLengthForTier` | mapgen/params.rs:708 `river_min_path_length_for_tier` |  |
| `newGameMapDefaults.ts` | 281-285 | `riverGridCellSizeForTier` | mapgen/params.rs:713 `river_grid_cell_size_for_tier` |  |
| `newGameMapDefaults.ts` | 298-301 | `riverGridTraceMinLen` | mapgen/params.rs:722 `river_grid_trace_min_len` |  |
| `newGameMapDefaults.ts` | 306-308 | `riverMapAreaScale` | mapgen/params.rs:733 `river_map_area_scale` |  |
| `newGameMapDefaults.ts` | 333-335 | `clamp` | mapgen/params.rs:763 `clamp` |  |
| `newGameMapDefaults.ts` | 338-390 | `resolveRiverMapParams` | mapgen/params.rs:784 `resolve_river_map_params` |  |
| `newGameMapDefaults.ts` | 392-404 | `resolveRiverTraceForMap` | mapgen/params.rs:880 `resolve_river_trace_for_map` |  |
| `newGameMapDefaults.ts` | 407-416 | `riverTraceLimitsForMap` | mapgen/params.rs:892 `river_trace_limits_for_map` |  |
| `newGameMapDefaults.ts` | 422-424 | `desertNoiseThresholdFromTier` | mapgen/params.rs:916 `desert_noise_threshold_from_tier` |  |
| `newGameMapDefaults.ts` | 427-429 | `forestNoiseThresholdFromTier` | mapgen/params.rs:921 `forest_noise_threshold_from_tier` |  |
| `newGameMapDefaults.ts` | 432-434 | `mountainNoiseThresholdFromTier` | mapgen/params.rs:928 `mountain_noise_threshold_from_tier` |  |
| `newGameMapDefaults.ts` | 437-439 | `highlandNoiseThresholdFromTier` | mapgen/params.rs:933 `highland_noise_threshold_from_tier` |  |
| `newGameMapDefaults.ts` | 471-477 | `defaultLandFractionPercentForTyp` | mapgen/params.rs:979 `default_land_fraction_percent_for_typ` |  |
| `newGameMapDefaults.ts` | 479-484 | `resolveLandFraction` | mapgen/params.rs:996 `resolve_land_fraction` |  |
| `newGameMapDefaults.ts` | 486-495 | `scaleMaxRiversForLand` | mapgen/params.rs:1007 `scale_max_rivers_for_land` |  |
| `newGameMapDefaults.ts` | 497-525 | `resolveWorldGenNumbers` | mapgen/params.rs:1029 `resolve_world_gen_numbers` |  |
| `newGameMapDefaults.ts` | 539-544 | `clampMiastaPanstwaCount` | mapgen/params.rs:1065 `clamp_miasta_panstwa_count` |  |
| `newGameMapDefaults.ts` | 550-555 | `maxCivTypesForStartEpoch` | mapgen/params.rs:1085 `max_civ_types_for_start_epoch` |  |
| `newGameMapDefaults.ts` | 557-572 | `clampTypyTripleToEpoch` | mapgen/params.rs:1099 `clamp_typy_triple_to_epoch` |  |
| `newGameMapDefaults.ts` | 602-607 | `normStartEpochId` | mapgen/params.rs:377 `norm_start_epoch_id` |  |
| `newGameMapDefaults.ts` | 609-617 | `tripleFromDefault` | mapgen/params.rs:1135 `triple_from_default` |  |
| `newGameMapDefaults.ts` | 631-637 | `fallbackTypyTriple` | mapgen/params.rs:1160 `fallback_typy_triple` |  |
| `newGameMapDefaults.ts` | 640-658 | `civTypesTripleForMapLabel` | mapgen/params.rs:1180 `civ_types_triple_for_map_label` |  |
| `newGameMapDefaults.ts` | 660-663 | `mapMenuTierIndex` | mapgen/params.rs:1156 `map_menu_tier_index` |  |
| `newGameMapDefaults.ts` | 665-675 | `miastaPanstwaTriple` | mapgen/params.rs:1194 `miasta_panstwa_triple` |  |
| `newGameMapDefaults.ts` | 677-679 | `typyCywilizacjiTriple` | mapgen/params.rs:1180 `civ_types_triple_for_map_label` | alias |
| `newGameMapDefaults.ts` | 681-693 | `menuBundleFromTriple` | mapgen/params.rs:1220 `menu_bundle_from_triple` |  |
| `newGameMapDefaults.ts` | 696-700 | `defaultMiastaPanstwaFromMapLabel` | mapgen/params.rs:1260 `default_miasta_panstwa_from_map_label` |  |
| `newGameMapDefaults.ts` | 702-710 | `miastaPanstwaMenuForMapLabel` | mapgen/params.rs:1270 `miasta_panstwa_menu_for_map_label` |  |
| `newGameMapDefaults.ts` | 719-729 | `defaultCivTypesFromMapLabel` | mapgen/params.rs:1281 `default_civ_types_from_map_label` |  |
| `newGameMapDefaults.ts` | 731-747 | `civTypesMenuForMapLabel` | mapgen/params.rs:1297 `civ_types_menu_for_map_label` |  |
| `riverGenSwitch.ts` | 18-20 | `setRiverGenEnabledOverride` | nie dotyczy | przełącznik przeglądarkowy; odpowiednik `RiverGenSwitch.enabled` (generate.rs:685) |
| `riverGenSwitch.ts` | 22-24 | `setRiverGenPhaseOverride` | nie dotyczy | j.w. `RiverGenSwitch.phase` |
| `riverGenSwitch.ts` | 26-30 | `parse01` | mapgen/params.rs:1439 `parse01` |  |
| `riverGenSwitch.ts` | 32-35 | `parsePhase` | mapgen/params.rs:1452 `parse_phase` |  |
| `riverGenSwitch.ts` | 38-54 | `getRiverGenEnabled` | mapgen/generate.rs:686 `RiverGenSwitch` | pole enabled; odczyt URL i localStorage nie dotyczy |
| `riverGenSwitch.ts` | 57-74 | `getRiverGenPhase` | mapgen/generate.rs:686 `RiverGenSwitch` | pole phase |
| `riverGenSwitch.ts` | 76-78 | `isRiverGenMainOnly` | mapgen/generate.rs:875 `pass_rivers` | wchłonięte: warunek main_only |
| `riverGenSwitch.ts` | 81-83 | `isRiverGenFull` | mapgen/rivers_e2/generate.rs:1659 `generate_rivers` | wchłonięte: warunek fazy |

### M03 (27)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `earth-land-mask.ts` | 38-49 | `earthPolarOceanRows` | mapgen/prims.rs:446 `earth_polar_ocean_rows` |  |
| `earth-land-mask.ts` | 54-57 | `earthPlayableInnerHeight` | mapgen/prims.rs:434 `earth_playable_inner_height` |  |
| `earth-land-mask.ts` | 59-62 | `earthPlayableInnerWidth` | mapgen/prims.rs:440 `earth_playable_inner_width` |  |
| `earth-land-mask.ts` | 65-69 | `earthLandMapRows` | mapgen/prims.rs:469 `earth_land_map_rows` |  |
| `earth-land-mask.ts` | 71-77 | `bitAt` | mapgen/prims.rs:524 `earth_mask_bit_at` |  |
| `earth-land-mask.ts` | 130-136 | `earthSubsampleGrid` | mapgen/prims.rs:579 `earth_subsample_grid` |  |
| `earth-land-mask.ts` | 139-145 | `earthLandFractionThreshold` | mapgen/prims.rs:590 `earth_land_fraction_threshold` |  |
| `gen-helpers.ts` | 268-278 | `defaultShapeParams` | mapgen/masks.rs:813 `default_shape_params` |  |
| `gen-helpers.ts` | 284-291 | `landMaskAt` | mapgen/masks.rs:830 `land_mask_at` |  |
| `gen-helpers.ts` | 324-328 | `continentCenterCount` | mapgen/masks.rs:868 `continent_center_count` |  |
| `gen-helpers.ts` | 334-393 | `buildContinentCenters` | mapgen/masks.rs:888 `build_continent_centers` |  |
| `gen-helpers.ts` | 399-423 | `buildFiveZoneContinentCenters` | mapgen/masks.rs:974 `build_five_zone_continent_centers` |  |
| `gen-helpers.ts` | 426-442 | `nearestContinentZoneIndex` | mapgen/masks.rs:1007 `nearest_continent_zone_index` |  |
| `gen-helpers.ts` | 444-453 | `secondNearestContinentDist` | mapgen/masks.rs:1022 `second_nearest_continent_dist` |  |
| `gen-helpers.ts` | 460-489 | `landMaskKontynenty` | mapgen/masks.rs:1051 `land_mask_kontynenty` |  |
| `gen-helpers.ts` | 499-510 | `mapIsotropicFromCenter` | mapgen/masks.rs:1094 `map_isotropic_from_center` |  |
| `gen-helpers.ts` | 513-524 | `normToIsotropic` | mapgen/masks.rs:1103 `norm_to_isotropic` |  |
| `gen-helpers.ts` | 543-545 | `pangeaLandT` | mapgen/masks.rs:1129 `pangea_land_t` |  |
| `gen-helpers.ts` | 553-582 | `pangeaLandLayoutParams` | mapgen/masks.rs:1135 `pangea_land_layout_params` |  |
| `gen-helpers.ts` | 584-627 | `buildPangeaBlobCenters` | mapgen/masks.rs:1195 `build_pangea_blob_centers` |  |
| `gen-helpers.ts` | 630-649 | `pangeaBlobScore` | mapgen/masks.rs:1245 `pangea_blob_score` |  |
| `gen-helpers.ts` | 656-685 | `landMaskPangea` | mapgen/masks.rs:1286 `land_mask_pangea` |  |
| `gen-helpers.ts` | 693-724 | `buildSixteenGridIslandCenters` | mapgen/masks.rs:1348 `build_sixteen_grid_island_centers` |  |
| `gen-helpers.ts` | 727-732 | `islandGridCellIndex` | mapgen/masks.rs:1394 `island_grid_cell_index` |  |
| `gen-helpers.ts` | 735-746 | `assignIslandGridIndices` | mapgen/masks.rs:1403 `assign_island_grid_indices` |  |
| `gen-helpers.ts` | 753-793 | `landMaskWyspy` | mapgen/masks.rs:1415 `land_mask_wyspy` |  |
| `gen-helpers.ts` | 812-823 | `landMaskZiemia` | mapgen/masks.rs:1487 `land_mask_ziemia` |  |

### M04 (28)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `gen-helpers.ts` | 233-236 | `isInLatitudinalOceanBuffer` | mapgen/terrain_class.rs:465 `is_in_latitudinal_ocean_buffer` |  |
| `gen-helpers.ts` | 861-869 | `reliefElevGates` | mapgen/terrain_class.rs:484 `relief_elev_gates` |  |
| `gen-helpers.ts` | 889-891 | `terenCoverageCellSize` | mapgen/terrain_class.rs:496 `teren_coverage_cell_size` |  |
| `gen-helpers.ts` | 899-904 | `hashInt3` | mapgen/terrain_class.rs:505 `hash_int3` |  |
| `gen-helpers.ts` | 911-915 | `terrainCellBias` | mapgen/terrain_class.rs:516 `terrain_cell_bias` |  |
| `gen-helpers.ts` | 917-921 | `terrainRownLakaJitter` | mapgen/terrain_class.rs:524 `terrain_rown_laka_jitter` |  |
| `gen-helpers.ts` | 923-967 | `classifyTerrain` | mapgen/terrain_class.rs:533 `classify_terrain` |  |
| `gen-helpers.ts` | 973-1004 | `classifyTerrainFlat` | mapgen/terrain_class.rs:595 `classify_terrain_flat` |  |
| `gen-helpers.ts` | 1012-1075 | `reapplyForestOverlay` | mapgen/terrain_class.rs:643 `reapply_forest_overlay` |  |
| `gen-helpers.ts` | 1109-1161 | `reapplyLandTerrain` | mapgen/terrain_class.rs:781 `reapply_land_terrain` |  |
| `gen-helpers.ts` | 1172-1174 | `reliefLandFractions` | mapgen/terrain_class.rs:868 `relief_land_fractions` |  |
| `gen-helpers.ts` | 1183-1185 | `mapBorderWidth` | mapgen/masks.rs:741 `map_border_width`; mapgen/terrain_class.rs:904 `map_border_width` |  |
| `gen-helpers.ts` | 1191-1195 | `marginLandCapForBorderDistance` | mapgen/masks.rs:753 `margin_land_cap_for_border_distance`; mapgen/terrain_class.rs:909 `margin_land_cap_for_border_distance` |  |
| `gen-helpers.ts` | 1198-1202 | `marginScatterScore` | mapgen/terrain_class.rs:926 `margin_scatter_score` |  |
| `gen-helpers.ts` | 1204-1211 | `countLandNeighborsInSet` | mapgen/terrain_class.rs:937 `count_land_neighbors_in_set` |  |
| `gen-helpers.ts` | 1213-1227 | `keysAtBorderDistance` | mapgen/terrain_class.rs:951 `keys_at_border_distance` |  |
| `gen-helpers.ts` | 1233-1284 | `applyMarginalLandZoneCaps` | mapgen/terrain_class.rs:982 `apply_marginal_land_zone_caps` |  |
| `gen-helpers.ts` | 1287-1289 | `isInMapMarginZone` | mapgen/terrain_class.rs:1084 `is_in_map_margin_zone` |  |
| `gen-helpers.ts` | 1294-1300 | `landMaskBorderFade` | mapgen/masks.rs:765 `land_mask_border_fade` |  |
| `gen-helpers.ts` | 1303-1310 | `mapCenterRadialBias` | mapgen/terrain_class.rs:1107 `map_center_radial_bias` |  |
| `gen-helpers.ts` | 1313-1324 | `mapEdgeRectFade` | mapgen/masks.rs:775 `map_edge_rect_fade` |  |
| `gen-helpers.ts` | 1326-1332 | `mapCenterDistanceNorm` | mapgen/terrain_class.rs:1144 `map_center_distance_norm` |  |
| `gen-helpers.ts` | 1334-1336 | `hexBorderDistance` | mapgen/masks.rs:746 `hex_border_distance`; mapgen/terrain_class.rs:1153 `hex_border_distance` |  |
| `gen-helpers.ts` | 1338-1341 | `isInMapBorder` | mapgen/terrain_class.rs:1158 `is_in_map_border` |  |
| `gen-helpers.ts` | 1344-1355 | `isReliefCandidateHex` | mapgen/terrain_class.rs:1164 `is_relief_candidate_hex` |  |
| `gen-helpers.ts` | 1357-1366 | `countMapBorderHexes` | mapgen/terrain_class.rs:1172 `count_map_border_hexes` |  |
| `gen-helpers.ts` | 1369-1385 | `findLandInMapBorder` | mapgen/terrain_class.rs:1187 `find_land_in_map_border` |  |
| `gen-helpers.ts` | 1388-1406 | `enforceMapBorderOcean` | mapgen/terrain_class.rs:1207 `enforce_map_border_ocean` |  |

### M05A (52)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `gen-helpers.ts` | 1411-1437 | `groupLandMassKeys` | mapgen/relief.rs:196 `group_land_mass_keys` |  |
| `gen-helpers.ts` | 1440-1457 | `computeLandMassCentroid` | mapgen/relief.rs:236 `compute_land_mass_centroid` |  |
| `gen-helpers.ts` | 1472-1537 | `continentCenterSquare` | mapgen/relief.rs:294 `continent_center_square` |  |
| `gen-helpers.ts` | 1540-1553 | `hexDistanceToCenterSquare` | mapgen/relief.rs:380 `hex_distance_to_center_square` |  |
| `gen-helpers.ts` | 1555-1559 | `isForestEligibleTerrain` | mapgen/generate.rs:736 `is_forest_eligible_terrain`; mapgen/relief.rs:407 `is_forest_eligible_terrain` |  |
| `gen-helpers.ts` | 1565-1582 | `landPartitionKeysForDistribution` | mapgen/generate.rs:745 `land_partition_keys_for_distribution`; mapgen/relief.rs:419 `land_partition_keys_for_distribution` |  |
| `gen-helpers.ts` | 1607-1618 | `applyReliefToLandKeys` | mapgen/relief.rs:522 `apply_relief_to_land_keys` |  |
| `gen-helpers.ts` | 1620-1623 | `reliefBonusCapMountain` | mapgen/relief.rs:461 `relief_bonus_cap_mountain` |  |
| `gen-helpers.ts` | 1625-1628 | `reliefBonusCapHighland` | mapgen/relief.rs:467 `relief_bonus_cap_highland` |  |
| `gen-helpers.ts` | 1636-1639 | `reliefSpreadCapMountain` | mapgen/relief.rs:506 `relief_spread_cap_mountain` |  |
| `gen-helpers.ts` | 1641-1644 | `reliefSpreadCapHighland` | mapgen/relief.rs:512 `relief_spread_cap_highland` |  |
| `gen-helpers.ts` | 1646-1683 | `applyIronMountainsToLandKeys` | mapgen/relief.rs:569 `apply_iron_mountains_to_land_keys` |  |
| `gen-helpers.ts` | 1685-1722 | `applyCopperHighlandsToLandKeys` | mapgen/relief.rs:612 `apply_copper_highlands_to_land_keys` |  |
| `gen-helpers.ts` | 1724-1745 | `pickSpreadReliefKeys` | mapgen/relief.rs:658 `pick_spread_relief_keys` |  |
| `gen-helpers.ts` | 1750-1770 | `applyReliefByNoiseRank` | mapgen/relief.rs:694 `apply_relief_by_noise_rank` |  |
| `gen-helpers.ts` | 1782-1784 | `minMountainsIronCell` | mapgen/relief.rs:733 `min_mountains_iron_cell` |  |
| `gen-helpers.ts` | 1786-1788 | `minHighlandsCopperCell` | mapgen/relief.rs:738 `min_highlands_copper_cell` |  |
| `gen-helpers.ts` | 1799-1803 | `waterCoverageCellSize` | mapgen/relief.rs:753 `water_coverage_cell_size` |  |
| `gen-helpers.ts` | 1809-1813 | `ironCoverageCellSize` | mapgen/relief.rs:758 `iron_coverage_cell_size` |  |
| `gen-helpers.ts` | 1819-1823 | `copperCoverageCellSize` | mapgen/relief.rs:763 `copper_coverage_cell_size` |  |
| `gen-helpers.ts` | 1828-1830 | `reliefCoverageCellSize` | mapgen/relief.rs:768 `relief_coverage_cell_size` |  |
| `gen-helpers.ts` | 1833-1835 | `fairPlayResourceCellSize` | mapgen/relief.rs:773 `fair_play_resource_cell_size` |  |
| `gen-helpers.ts` | 1838-1842 | `forestCoverageCellSize` | mapgen/generate.rs:730 `forest_coverage_cell_size`; mapgen/relief.rs:778 `forest_coverage_cell_size` |  |
| `gen-helpers.ts` | 1844-1846 | `minLandHexesForFairPlayCell` | mapgen/generate.rs:733 `min_land_hexes_for_fair_play_cell`; mapgen/relief.rs:783 `min_land_hexes_for_fair_play_cell` |  |
| `gen-helpers.ts` | 1848-1850 | `minLandHexesForReliefCell` | mapgen/relief.rs:788 `min_land_hexes_for_relief_cell` |  |
| `gen-helpers.ts` | 1852-1861 | `countMountainsInCell` | mapgen/relief.rs:801 `count_mountains_in_cell` |  |
| `gen-helpers.ts` | 1863-1872 | `countHighlandsInCell` | mapgen/relief.rs:809 `count_highlands_in_cell` |  |
| `gen-helpers.ts` | 1874-1879 | `cellHasMountain` | mapgen/relief.rs:817 `cell_has_mountain` |  |
| `gen-helpers.ts` | 1881-1886 | `cellHasHighland` | mapgen/relief.rs:822 `cell_has_highland` |  |
| `gen-helpers.ts` | 1889-1895 | `cellHasIronPackage` | mapgen/relief.rs:827 `cell_has_iron_package` |  |
| `gen-helpers.ts` | 1898-1904 | `cellHasCopperPackage` | mapgen/relief.rs:836 `cell_has_copper_package` |  |
| `gen-helpers.ts` | 1907-1912 | `cellHasReliefPackage` | mapgen/relief.rs:845 `cell_has_relief_package` |  |
| `gen-helpers.ts` | 1920-1927 | `eligibleReliefLandCount` | mapgen/relief.rs:851 `eligible_relief_land_count` |  |
| `gen-helpers.ts` | 1930-1935 | `eligibleDepositLandCount` | mapgen/relief.rs:858 `eligible_deposit_land_count` |  |
| `gen-helpers.ts` | 1938-1948 | `cellCanHostDepositPackage` | mapgen/relief.rs:863 `cell_can_host_deposit_package` |  |
| `gen-helpers.ts` | 1950-1960 | `eligibleForestLandCount` | mapgen/relief.rs:876 `eligible_forest_land_count` |  |
| `gen-helpers.ts` | 1962-1978 | `ironGridCoverageRatio` | mapgen/relief.rs:915 `iron_grid_coverage_ratio` |  |
| `gen-helpers.ts` | 1980-1996 | `copperGridCoverageRatio` | mapgen/relief.rs:927 `copper_grid_coverage_ratio` |  |
| `gen-helpers.ts` | 1999-2009 | `reliefGridCoverageRatio` | mapgen/relief.rs:940 `relief_grid_coverage_ratio` |  |
| `gen-helpers.ts` | 2011-2022 | `assertReliefGridCoverage` | mapgen/relief.rs:962 `assert_relief_grid_coverage` |  |
| `gen-helpers.ts` | 2024-2064 | `pickReliefForceHex` | mapgen/relief.rs:999 `pick_relief_force_hex` |  |
| `gen-helpers.ts` | 2066-2120 | `forceReliefTypeInCell` | mapgen/relief.rs:1069 `force_relief_type_in_cell` |  |
| `gen-helpers.ts` | 2122-2134 | `forceIronMountainsInCell` | mapgen/relief.rs:1166 `force_iron_mountains_in_cell` |  |
| `gen-helpers.ts` | 2136-2148 | `forceCopperHighlandsInCell` | mapgen/relief.rs:1189 `force_copper_highlands_in_cell` |  |
| `gen-helpers.ts` | 2151-2162 | `forceReliefInCell` | mapgen/relief.rs:1212 `force_relief_in_cell` |  |
| `gen-helpers.ts` | 2192-2194 | `isDepositProtectedFromOverflowCap` | mapgen/relief.rs:1251 `is_deposit_protected_from_overflow_cap` |  |
| `gen-helpers.ts` | 2196-2231 | `capMountainOverflowInCell` | mapgen/relief.rs:1313 `cap_mountain_overflow_in_cell` |  |
| `gen-helpers.ts` | 2233-2268 | `capHighlandOverflowInCell` | mapgen/relief.rs:1336 `cap_highland_overflow_in_cell` |  |
| `gen-helpers.ts` | 2270-2283 | `capIronCellReliefSpread` | mapgen/relief.rs:1358 `cap_iron_cell_relief_spread` |  |
| `gen-helpers.ts` | 2286-2294 | `capReliefOverflowInCell` | mapgen/relief.rs:1378 `cap_relief_overflow_in_cell` |  |
| `gen-helpers.ts` | 2296-2329 | `ensureMassIronGridCoverage` | mapgen/relief.rs:1477 `ensure_mass_iron_grid_coverage` |  |
| `gen-helpers.ts` | 2331-2364 | `ensureMassCopperGridCoverage` | mapgen/relief.rs:1502 `ensure_mass_copper_grid_coverage` |  |

### M05B (12)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `gen-helpers.ts` | 2371-2436 | `ensureReliefGridCoverage` | mapgen/relief.rs:2139 `ensure_relief_grid_coverage` |  |
| `gen-helpers.ts` | 2492-2519 | `findSameTerrainClusters` | mapgen/relief.rs:1667 `find_same_terrain_clusters` |  |
| `gen-helpers.ts` | 2522-2545 | `connectedComponentsWithin` | mapgen/relief.rs:1703 `connected_components_within` |  |
| `gen-helpers.ts` | 2562-2602 | `capMountainRangeClusterSize` | mapgen/relief.rs:1734 `cap_mountain_range_cluster_size` |  |
| `gen-helpers.ts` | 2618-2628 | `capReliefClusterSizeSafetyNet` | mapgen/relief.rs:1786 `cap_relief_cluster_size_safety_net` |  |
| `gen-helpers.ts` | 2631-2648 | `mountainRangeSeedCandidates` | mapgen/relief.rs:1797 `mountain_range_seed_candidates` |  |
| `gen-helpers.ts` | 2657-2688 | `walkMountainRange` | mapgen/relief.rs:1828 `walk_mountain_range` |  |
| `gen-helpers.ts` | 2699-2723 | `bfsExpandExclusion` | mapgen/relief.rs:1872 `bfs_expand_exclusion` |  |
| `gen-helpers.ts` | 2738-2749 | `isExcludedForRegrow` | mapgen/relief.rs:1906 `is_excluded_for_regrow` |  |
| `gen-helpers.ts` | 2757-2794 | `walkMountainRangeAvoiding` | mapgen/relief.rs:1926 `walk_mountain_range_avoiding` |  |
| `gen-helpers.ts` | 2830-2936 | `regrowLostMountainClusters` | mapgen/relief.rs:1979 `regrow_lost_mountain_clusters` |  |
| `gen-helpers.ts` | 2965-3184 | `growMountainRanges` | mapgen/relief.rs:2245 `grow_mountain_ranges` |  |

### M06A (45)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `gen-helpers.ts` | 3186-3200 | `assignContinentIndices` | mapgen/landsea.rs:867 `assign_continent_indices` |  |
| `gen-helpers.ts` | 3202-3205 | `parseHexKey` | mapgen/terrain_class.rs:232 `parse_hex_key` |  |
| `gen-helpers.ts` | 3207-3231 | `sortLandKeysForErosion` | mapgen/generate.rs:170 `sort_land_keys_for_erosion`; mapgen/landsea.rs:895 `sort_land_keys_for_erosion` |  |
| `gen-helpers.ts` | 3234-3241 | `isLandTerrain` | mapgen/landsea.rs:64 `is_land_terrain` |  |
| `gen-helpers.ts` | 3249-3251 | `isLandOrCoast` | mapgen/landsea.rs:72 `is_land_or_coast` |  |
| `gen-helpers.ts` | 3254-3262 | `defaultLandFractionForTyp` | mapgen/params.rs:967 `default_land_fraction_for_typ` |  |
| `gen-helpers.ts` | 3268-3276 | `countLandSeaHexes` | mapgen/landsea.rs:101 `count_land_sea_hexes` |  |
| `gen-helpers.ts` | 3288-3291 | `erodeTerrainRank` | mapgen/landsea.rs:124 `erode_terrain_rank` |  |
| `gen-helpers.ts` | 3294-3301 | `countMorseNeighbors` | mapgen/landsea.rs:140 `count_morse_neighbors` |  |
| `gen-helpers.ts` | 3304-3311 | `countLandNeighbors` | mapgen/landsea.rs:150 `count_land_neighbors` |  |
| `gen-helpers.ts` | 3313-3317 | `isCoastalLandHex` | mapgen/landsea.rs:160 `is_coastal_land_hex` |  |
| `gen-helpers.ts` | 3319-3323 | `isCoastalMorseHex` | mapgen/landsea.rs:168 `is_coastal_morse_hex` |  |
| `gen-helpers.ts` | 3325-3330 | `setHexToMorze` | mapgen/terrain_class.rs:965 `set_hex_to_morze` |  |
| `gen-helpers.ts` | 3332-3336 | `setHexToLaka` | mapgen/terrain_class.rs:974 `set_hex_to_laka` |  |
| `gen-helpers.ts` | 3339-3357 | `enforceLatitudinalOceanBuffer` | mapgen/landsea.rs:474 `enforce_latitudinal_ocean_buffer` |  |
| `gen-helpers.ts` | 3360-3374 | `climateBandBaseTerrain` | mapgen/landsea.rs:503 `climate_band_base_terrain` |  |
| `gen-helpers.ts` | 3380-3413 | `applyClimateBandsToHexes` | mapgen/landsea.rs:542 `apply_climate_bands_to_hexes` |  |
| `gen-helpers.ts` | 3418-3432 | `enforceEarthTemplateOnHexes` | mapgen/landsea.rs:577 `enforce_earth_template_on_hexes` |  |
| `gen-helpers.ts` | 3444-3529 | `applyLandFractionByScore` | mapgen/landsea.rs:956 `apply_land_fraction_by_score` |  |
| `gen-helpers.ts` | 3532-3546 | `rebalanceLandFractionWithMargins` | mapgen/landsea.rs:1082 `rebalance_land_fraction_with_margins` |  |
| `gen-helpers.ts` | 3551-3600 | `erodePangeaBboxLowScoreRim` | mapgen/landsea.rs:1123 `erode_pangea_bbox_low_score_rim` |  |
| `gen-helpers.ts` | 3606-3661 | `carvePangeaLongSideGulfs` | mapgen/landsea.rs:1193 `carve_pangea_long_side_gulfs` |  |
| `gen-helpers.ts` | 3667-3695 | `rebalanceLandFractionPangea` | mapgen/landsea.rs:1794 `rebalance_land_fraction_pangea` |  |
| `gen-helpers.ts` | 3705-3837 | `topUpPangeaLandFraction` | mapgen/landsea.rs:1893 `top_up_pangea_land_fraction` |  |
| `gen-helpers.ts` | 3851-3935 | `applyLandFractionByContinent` | mapgen/landsea.rs:1291 `apply_land_fraction_by_continent` |  |
| `gen-helpers.ts` | 3941-4029 | `rebalanceLandSeaRatio` | mapgen/landsea.rs:2115 `rebalance_land_sea_ratio` |  |
| `gen-helpers.ts` | 4032-4034 | `isDryLandTerrain` | mapgen/landsea.rs:77 `is_dry_land_terrain` |  |
| `gen-helpers.ts` | 4044-4066 | `applyCoastRing` | mapgen/landsea.rs:176 `apply_coast_ring` |  |
| `gen-helpers.ts` | 4073-4096 | `applyDoubleCoastRing` | mapgen/landsea.rs:201 `apply_double_coast_ring` |  |
| `gen-helpers.ts` | 4099-4115 | `findDryLandTouchingSea` | mapgen/landsea.rs:227 `find_dry_land_touching_sea` |  |
| `gen-helpers.ts` | 4125-4173 | `sanitizeCoastHexes` | mapgen/landsea.rs:246 `sanitize_coast_hexes` |  |
| `gen-helpers.ts` | 4176-4211 | `oceanConnectedWaterKeys` | mapgen/landsea.rs:295 `ocean_connected_water_keys` |  |
| `gen-helpers.ts` | 4213-4246 | `oceanConnectedMorseKeys` | mapgen/landsea.rs:300 `ocean_connected_morse_keys` |  |
| `gen-helpers.ts` | 4259-4271 | `findInlandWaterHexes` | mapgen/landsea.rs:344 `find_inland_water_hexes` |  |
| `gen-helpers.ts` | 4273-4282 | `findInlandSeaHexes` | mapgen/landsea.rs:354 `find_inland_sea_hexes` |  |
| `gen-helpers.ts` | 4287-4300 | `removeInlandWaterPools` | mapgen/landsea.rs:365 `remove_inland_water_pools` |  |
| `gen-helpers.ts` | 4306-4333 | `purgeDesertEnclaveWater` | mapgen/landsea.rs:608 `purge_desert_enclave_water` |  |
| `gen-helpers.ts` | 4339-4362 | `fillEnclosedWaterByLandNeighbors` | mapgen/landsea.rs:379 `fill_enclosed_water_by_land_neighbors` |  |
| `gen-helpers.ts` | 4365-4376 | `purgeInlandWaterForMultiLandTyp` | mapgen/landsea.rs:738 `purge_inland_water_for_multi_land_typ` |  |
| `gen-helpers.ts` | 4382-4420 | `applyJaggedCoastNoise` | mapgen/landsea.rs:802 `apply_jagged_coast_noise` |  |
| `gen-helpers.ts` | 4426-4464 | `removeSmallInlandWaterPools` | mapgen/landsea.rs:414 `remove_small_inland_water_pools` |  |
| `gen-helpers.ts` | 4470-4476 | `removeInlandSeaPools` | mapgen/landsea.rs:461 `remove_inland_sea_pools` |  |
| `gen-helpers.ts` | 4479-4483 | `pangeaAnnularMaxCorridorWidth` | mapgen/landsea.rs:1431 `pangea_annular_max_corridor_width` |  |
| `gen-helpers.ts` | 4488-4514 | `groupDryLandMassKeys` | mapgen/landsea.rs:1458 `group_dry_land_mass_keys` |  |
| `gen-helpers.ts` | 4521-4523 | `isPangeaBridgeWater` | mapgen/landsea.rs:1446 `is_pangea_bridge_water` |  |

### M06B (23)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `gen-helpers.ts` | 4525-4621 | `ensurePangeaSingleContinent` | mapgen/landsea.rs:1497 `ensure_pangea_single_continent` |  |
| `gen-helpers.ts` | 4623-4634 | `pangeaLandCentroid` | mapgen/landsea.rs:1631 `pangea_land_centroid` |  |
| `gen-helpers.ts` | 4637-4660 | `pangeaRadialDryLandSteps` | mapgen/landsea.rs:1653 `pangea_radial_dry_land_steps` |  |
| `gen-helpers.ts` | 4662-4674 | `pangeaSeaHexIsAnnularCorridor` | mapgen/landsea.rs:1688 `pangea_sea_hex_is_annular_corridor` |  |
| `gen-helpers.ts` | 4680-4699 | `measurePangeaAnnularCorridorHexes` | nie dotyczy | diagnostyka audytu Pangei, bez wpływu na `hexes` |
| `gen-helpers.ts` | 4712-4714 | `startPangeaBagelAudit` | nie dotyczy | diagnostyka |
| `gen-helpers.ts` | 4716-4720 | `takePangeaBagelAuditSnaps` | nie dotyczy | diagnostyka |
| `gen-helpers.ts` | 4722-4739 | `snapPangeaBagelAudit` | nie dotyczy | diagnostyka (no-op bez startu audytu); pominięte w generate.rs:22-23 |
| `gen-helpers.ts` | 4745-4796 | `fillPangeaAnnularSeaCorridors` | mapgen/landsea.rs:1709 `fill_pangea_annular_sea_corridors` |  |
| `gen-helpers.ts` | 4799-4803 | `maxOceanBayDepth` | mapgen/landsea.rs:2256 `max_ocean_bay_depth` |  |
| `gen-helpers.ts` | 4809-4846 | `morseDepthFromMapBorder` | mapgen/landsea.rs:668 `morse_depth_from_map_border` |  |
| `gen-helpers.ts` | 4851-4868 | `trimEnclosedOceanOnly` | mapgen/landsea.rs:715 `trim_enclosed_ocean_only` |  |
| `gen-helpers.ts` | 4874-4905 | `purgeReliefValleyWater` | mapgen/landsea.rs:2271 `purge_relief_valley_water` |  |
| `gen-helpers.ts` | 4911-4931 | `trimDeepOceanBays` | mapgen/landsea.rs:2314 `trim_deep_ocean_bays` |  |
| `gen-helpers.ts` | 4937-4972 | `finalizeCoastAndInlandWater` | mapgen/landsea.rs:2322 `finalize_coast_and_inland_water` |  |
| `gen-helpers.ts` | 4990-5051 | `thickenCoastAndSmoothInlets` | mapgen/landsea.rs:2369 `thicken_coast_and_smooth_inlets` |  |
| `gen-helpers.ts` | 5065-5090 | `flattenFalseCoastalRiverNotches` | mapgen/landsea.rs:2475 `flatten_false_coastal_river_notches` |  |
| `gen-helpers.ts` | 5096-5139 | `removeTinyLandIslands` | mapgen/landsea.rs:2634 `remove_tiny_land_islands` |  |
| `gen-helpers.ts` | 5142-5150 | `minTinyIslandHexesForTyp` | mapgen/landsea.rs:2620 `min_tiny_island_hexes_for_typ` |  |
| `gen-helpers.ts` | 5156-5174 | `countOpenOceanLandSpecks` | mapgen/landsea.rs:2701 `count_open_ocean_land_specks` |  |
| `gen-helpers.ts` | 5177-5197 | `purgeOpenOceanLandSpecks` | mapgen/landsea.rs:2754 `purge_open_ocean_land_specks` |  |
| `gen-helpers.ts` | 5200-5219 | `finalizeLandMassAfterCoast` | mapgen/landsea.rs:2714 `finalize_land_mass_after_coast` |  |
| `gen-helpers.ts` | 5229-5265 | `enforceTargetDryLandFraction` | mapgen/landsea.rs:2524 `enforce_target_dry_land_fraction` |  |

### M07A (45)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `gen-helpers.ts` | 5271-5318 | `auditMapTerrainData` | mapgen/rivers_a/walk.rs:349 `audit_map_terrain_data` |  |
| `gen-helpers.ts` | 5337-5342 | `riversQuotaForLandMass` | mapgen/rivers_a/fields.rs:131 `rivers_quota_for_land_mass` |  |
| `gen-helpers.ts` | 5344-5348 | `hexAxialDistance` | mapgen/relief.rs:147 `hex_axial_distance`; mapgen/rivers_a.rs:134 `hex_axial_distance` |  |
| `gen-helpers.ts` | 5354-5379 | `purgeOceanInsideEarthLandMask` | mapgen/rivers_a.rs:152 `purge_ocean_inside_earth_land_mask` |  |
| `gen-helpers.ts` | 5394-5408 | `purgeStrayLandOutsideEarthMask` | mapgen/rivers_a.rs:196 `purge_stray_land_outside_earth_mask` |  |
| `gen-helpers.ts` | 5411-5426 | `landRiverRenderPath` | mapgen/rivers_a.rs:398 `land_river_render_path` |  |
| `gen-helpers.ts` | 5429-5439 | `countMediumInlandLandHexes` | mapgen/rivers_a.rs:426 `count_medium_inland_land_hexes` |  |
| `gen-helpers.ts` | 5445-5459 | `mediumRiverRenderPath` | mapgen/rivers_a.rs:437 `medium_river_render_path` |  |
| `gen-helpers.ts` | 5462-5531 | `coastalRiverRenderPath` | mapgen/rivers_a.rs:451 `coastal_river_render_path` |  |
| `gen-helpers.ts` | 5533-5539 | `hasLandNeighborTouchingSea` | mapgen/rivers_a.rs:378 `has_land_neighbor_touching_sea` |  |
| `gen-helpers.ts` | 5542-5547 | `hasMorzeNeighborForRiverRender` | mapgen/rivers_a.rs:388 `has_morze_neighbor_for_river_render` |  |
| `gen-helpers.ts` | 5550-5562 | `assertRiverPathAdjacent` | mapgen/rivers_a.rs:225 `assert_river_path_adjacent` |  |
| `gen-helpers.ts` | 5565-5587 | `splitAdjacentRiverChains` | mapgen/rivers_a.rs:237 `split_adjacent_river_chains` |  |
| `gen-helpers.ts` | 5590-5604 | `sanitizeRiverPath` | mapgen/rivers_a.rs:261 `sanitize_river_path` |  |
| `gen-helpers.ts` | 5607-5615 | `riverPathHasRevisitedHex` | mapgen/rivers_a.rs:283 `river_path_has_revisited_hex` |  |
| `gen-helpers.ts` | 5618-5659 | `repairRiverPathAdjacency` | mapgen/rivers_a.rs:318 `repair_river_path_adjacency` |  |
| `gen-helpers.ts` | 5685-5687 | `mediumTributarySpacingHex` | mapgen/rivers_a.rs:73 `medium_tributary_spacing_hex` |  |
| `gen-helpers.ts` | 5693-5698 | `mediumTributaryMinNetLen` | mapgen/rivers_a.rs:78 `medium_tributary_min_net_len` |  |
| `gen-helpers.ts` | 5704-5708 | `mainRiverCoastMouthMaxGapForDims` | mapgen/rivers_a.rs:90 `main_river_coast_mouth_max_gap_for_dims` |  |
| `gen-helpers.ts` | 5711-5727 | `riverPathRespectsSeaBuffer` | mapgen/rivers_a/fields.rs:20 `river_path_respects_sea_buffer` |  |
| `gen-helpers.ts` | 5730-5743 | `canRiverDrainStep` | mapgen/rivers_a/walk.rs:28 `can_river_drain_step` |  |
| `gen-helpers.ts` | 5745-5761 | `isRiverDrainageGoal` | mapgen/rivers_a/walk.rs:52 `is_river_drainage_goal` |  |
| `gen-helpers.ts` | 5764-5787 | `buildSeaDistanceField` | mapgen/cluster_compute.rs:243 `build_sea_distance_field`; mapgen/generate.rs:739 `build_sea_distance_field` |  |
| `gen-helpers.ts` | 5790-5817 | `buildOpenOceanDistanceField` | mapgen/rivers_a/fields.rs:60 `build_open_ocean_distance_field` |  |
| `gen-helpers.ts` | 5824-5827 | `rpNow` | nie dotyczy | profilowanie czasu |
| `gen-helpers.ts` | 5853-5867 | `rpEnsure` | nie dotyczy | profilowanie czasu |
| `gen-helpers.ts` | 5869-5871 | `resetRiverProfileStats` | mapgen/rivers_a/profile.rs:54 `reset_river_profile_stats` |  |
| `gen-helpers.ts` | 5873-5875 | `getRiverProfileStats` | mapgen/rivers_a/profile.rs:60 `get_river_profile_stats` |  |
| `gen-helpers.ts` | 5877-5902 | `formatRiverProfileReport` | mapgen/rivers_a/profile.rs:115 `format_river_profile_report` |  |
| `gen-helpers.ts` | 5911-5929 | `buildRiverFieldCache` | mapgen/rivers_a/fields.rs:116 `build_river_field_cache` |  |
| `gen-helpers.ts` | 5931-5940 | `inferMapDimsFromHexes` | mapgen/rivers_a/walk.rs:76 `infer_map_dims_from_hexes` |  |
| `gen-helpers.ts` | 5942-5944 | `isReliefRiverSource` | mapgen/rivers_a/walk.rs:93 `is_relief_river_source` |  |
| `gen-helpers.ts` | 5947-5967 | `pathEndsAtSea` | mapgen/rivers_a/walk.rs:100 `path_ends_at_sea` |  |
| `gen-helpers.ts` | 5997-5999 | `isReliefTerrain` | mapgen/rivers_a.rs:116 `is_relief_terrain` |  |
| `gen-helpers.ts` | 6012-6027 | `canRiverFlowThrough` | mapgen/rivers_a.rs:296 `can_river_flow_through` |  |
| `gen-helpers.ts` | 6029-6031 | `riverStepDir` | mapgen/rivers_a/walk.rs:130 `river_step_dir` |  |
| `gen-helpers.ts` | 6033-6035 | `sameRiverDir` | mapgen/rivers_a/walk.rs:135 `same_river_dir` |  |
| `gen-helpers.ts` | 6037-6050 | `reconstructRiverPath` | mapgen/rivers_a/walk.rs:145 `reconstruct_river_path` |  |
| `gen-helpers.ts` | 6053-6122 | `growRiverInlandBeforeDrainage` | mapgen/rivers_a/grow.rs:414 `grow_river_inland_before_drainage` |  |
| `gen-helpers.ts` | 6125-6127 | `riverHexDirDelta` | mapgen/rivers_a/walk.rs:140 `river_hex_dir_delta` |  |
| `gen-helpers.ts` | 6132-6165 | `estimateLandCentroidFromSeed` | mapgen/rivers_a/walk.rs:168 `estimate_land_centroid_from_seed` |  |
| `gen-helpers.ts` | 6167-6175 | `estimateLandCentroidFromMouth` | mapgen/rivers_a/walk.rs:247 `estimate_land_centroid_from_mouth` |  |
| `gen-helpers.ts` | 6177-6190 | `scoreRiverStepTowardCentroid` | mapgen/rivers_a/walk.rs:259 `score_river_step_toward_centroid` |  |
| `gen-helpers.ts` | 6192-6206 | `scoreRiverStepTowardCenterSquare` | mapgen/rivers_a/walk.rs:282 `score_river_step_toward_center_square` |  |
| `gen-helpers.ts` | 6208-6218 | `scoreRiverStepTowardLandCenter` | mapgen/rivers_a/walk.rs:308 `score_river_step_toward_land_center` |  |

### M07B (39)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `gen-helpers.ts` | 6221-6230 | `riverGrowStepPassesSep` | mapgen/rivers_a/grow.rs:222 `river_grow_step_passes_sep` |  |
| `gen-helpers.ts` | 6249-6278 | `collectCoastInlandGrowCandidates` | mapgen/rivers_b/coast_grow.rs:44 `collect_coast_inland_grow_candidates` |  |
| `gen-helpers.ts` | 6299-6326 | `collectInlandDrainGrowCandidates` | mapgen/rivers_a/grow.rs:321 `collect_inland_drain_grow_candidates` |  |
| `gen-helpers.ts` | 6332-6379 | `growRiverFromCoastInland` | mapgen/rivers_b/coast_grow.rs:148 `grow_river_from_coast_inland` |  |
| `gen-helpers.ts` | 6384-6424 | `traceRiverFromCoast` | mapgen/rivers_b/trace_coast.rs:30 `trace_river_from_coast` |  |
| `gen-helpers.ts` | 6427-6489 | `greedyRiverDrainToSea` | mapgen/rivers_b/trace_coast.rs:116 `greedy_river_drain_to_sea` |  |
| `gen-helpers.ts` | 6538-6633 | `aStarRiverToSea` | mapgen/rivers_b/astar.rs:104 `a_star_river_to_sea` |  |
| `gen-helpers.ts` | 6636-6671 | `findRiverMeanderStep` | mapgen/rivers_b/meander.rs:18 `find_river_meander_step` |  |
| `gen-helpers.ts` | 6677-6717 | `injectRiverMeanders` | mapgen/rivers_b/extend.rs:26 `inject_river_meanders` |  |
| `gen-helpers.ts` | 6720-6751 | `extendRiverToMinimumLength` | mapgen/rivers_b/extend.rs:82 `extend_river_to_minimum_length` |  |
| `gen-helpers.ts` | 6753-6795 | `extendRiverToWybrzeze` | mapgen/rivers_b/extend.rs:126 `extend_river_to_wybrzeze` |  |
| `gen-helpers.ts` | 6798-6851 | `finishRiverMouthAtSea` | mapgen/rivers_b/extend.rs:184 `finish_river_mouth_at_sea` |  |
| `gen-helpers.ts` | 6858-6969 | `traceRiver` | mapgen/rivers_b/trace.rs:35 `trace_river` |  |
| `gen-helpers.ts` | 6972-7002 | `traceRiverForGridFill` | mapgen/rivers_b/trace.rs:209 `trace_river_for_grid_fill` |  |
| `gen-helpers.ts` | 7005-7014 | `isRiverLandTerrain` | mapgen/relief.rs:154 `is_river_land_terrain`; mapgen/rivers_a.rs:121 `is_river_land_terrain` |  |
| `gen-helpers.ts` | 7017-7044 | `collectFoothillRiverSources` | mapgen/rivers_b/sources.rs:17 `collect_foothill_river_sources` |  |
| `gen-helpers.ts` | 7050-7073 | `collectPlainSpringSources` | mapgen/rivers_b/sources.rs:54 `collect_plain_spring_sources` |  |
| `gen-helpers.ts` | 7076-7091 | `collectRiverSources` | mapgen/rivers_b/sources.rs:91 `collect_river_sources` |  |
| `gen-helpers.ts` | 7093-7107 | `capRiverQuotas` | mapgen/rivers_b/quotas.rs:9 `cap_river_quotas` |  |
| `gen-helpers.ts` | 7110-7136 | `pickSpreadRiverSources` | mapgen/rivers_b/sources.rs:115 `pick_spread_river_sources` |  |
| `gen-helpers.ts` | 7139-7147 | `neighborDirIndex` | mapgen/rivers_a/grow.rs:40 `neighbor_dir_index` |  |
| `gen-helpers.ts` | 7154-7157 | `signedRiverDirDelta` | mapgen/rivers_a/grow.rs:52 `signed_river_dir_delta` |  |
| `gen-helpers.ts` | 7159-7166 | `pathSegmentDirs` | mapgen/rivers_a/grow.rs:62 `path_segment_dirs` |  |
| `gen-helpers.ts` | 7168-7174 | `pathSignedTurnDeltas` | mapgen/rivers_a/grow.rs:74 `path_signed_turn_deltas` |  |
| `gen-helpers.ts` | 7177-7199 | `isRiverWindowTurnAllowed` | mapgen/rivers_a/grow.rs:83 `is_river_window_turn_allowed` |  |
| `gen-helpers.ts` | 7202-7212 | `riverSegmentUnitVector` | mapgen/rivers_b/turn.rs:18 `river_segment_unit_vector` |  |
| `gen-helpers.ts` | 7215-7223 | `riverPathHasSharpUTurn` | mapgen/rivers_b/turn.rs:37 `river_path_has_sharp_u_turn` |  |
| `gen-helpers.ts` | 7226-7242 | `riverPathViolatesTurnWindow` | mapgen/rivers_b/turn.rs:53 `river_path_violates_turn_window` |  |
| `gen-helpers.ts` | 7245-7270 | `sanitizeRiverTurnWindow` | mapgen/rivers_b/window.rs:17 `sanitize_river_turn_window` |  |
| `gen-helpers.ts` | 7273-7276 | `canReceiveRiverYieldMark` | mapgen/rivers_b/edges.rs:17 `can_receive_river_yield_mark` |  |
| `gen-helpers.ts` | 7278-7285 | `markRiverEdge` | mapgen/rivers_b/edges.rs:27 `mark_river_edge` |  |
| `gen-helpers.ts` | 7288-7294 | `markRiverEdgePair` | mapgen/rivers_b/edges.rs:51 `mark_river_edge_pair` |  |
| `gen-helpers.ts` | 7297-7299 | `riverHexCornerStep` | mapgen/rivers_b/edges.rs:71 `river_hex_corner_step` |  |
| `gen-helpers.ts` | 7301-7311 | `walkRiverHexPerimeter` | mapgen/rivers_b/edges.rs:81 `walk_river_hex_perimeter` |  |
| `gen-helpers.ts` | 7317-7343 | `riverCornersAlongHexEdges` | mapgen/rivers_b/edges.rs:100 `river_corners_along_hex_edges` |  |
| `gen-helpers.ts` | 7346-7350 | `riverEdgeBetweenCorners` | mapgen/rivers_b/edges.rs:150 `river_edge_between_corners` |  |
| `gen-helpers.ts` | 7353-7362 | `riverTransitEdgeIndices` | mapgen/rivers_b/edges.rs:162 `river_transit_edge_indices` |  |
| `gen-helpers.ts` | 7365-7380 | `simplifyRiverRenderPath` | mapgen/rivers_b/edges.rs:179 `simplify_river_render_path` |  |
| `gen-helpers.ts` | 7383-7399 | `markRiverTransitEdgesOnPath` | mapgen/rivers_b/edges.rs:211 `mark_river_transit_edges_on_path` |  |

### M07C (40)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `gen-helpers.ts` | 7405-7416 | `syncRiverEdgeBonusHexes` | mapgen/rivers_c/path.rs:27 `sync_river_edge_bonus_hexes` |  |
| `gen-helpers.ts` | 7419-7436 | `markRiverPath` | mapgen/rivers_c/path.rs:69 `mark_river_path` |  |
| `gen-helpers.ts` | 7442-7464 | `riverSegmentEdgeMarks` | mapgen/rivers_c/path.rs:92 `river_segment_edge_marks` |  |
| `gen-helpers.ts` | 7474-7512 | `trimRiverPathRings` | mapgen/rivers_c/path.rs:119 `trim_river_path_rings` |  |
| `gen-helpers.ts` | 7515-7533 | `finalizeMainRiverPath` | mapgen/rivers_c/path.rs:163 `finalize_main_river_path` |  |
| `gen-helpers.ts` | 7541-7553 | `appendJunctionDownstreamHex` | mapgen/rivers_c/path.rs:206 `append_junction_downstream_hex` |  |
| `gen-helpers.ts` | 7560-7574 | `tributaryTouchesOceanReachable` | mapgen/rivers_c/path.rs:234 `tributary_touches_ocean_reachable` |  |
| `gen-helpers.ts` | 7580-7603 | `finalizeTributaryPath` | mapgen/rivers_c/tributary.rs:104 `finalize_tributary_path` |  |
| `gen-helpers.ts` | 7606-7617 | `pathTouchesMainNetwork` | mapgen/rivers_c/path.rs:254 `path_touches_main_network` |  |
| `gen-helpers.ts` | 7623-7634 | `trimMediumTailAlongMain` | mapgen/rivers_a/render_trim.rs:19 `trim_medium_tail_along_main` |  |
| `gen-helpers.ts` | 7639-7652 | `isMediumJoinTargetHex` | mapgen/rivers_c/wrap.rs:14 `is_medium_join_target_hex` |  |
| `gen-helpers.ts` | 7655-7662 | `isHexWrapTriplet` | mapgen/rivers_c/wrap.rs:34 `is_hex_wrap_triplet` |  |
| `gen-helpers.ts` | 7667-7679 | `riverPathHasJoinHexWrap` | mapgen/rivers_c/wrap.rs:47 `river_path_has_join_hex_wrap` |  |
| `gen-helpers.ts` | 7684-7695 | `riverPathHasBranchHexWrap` | mapgen/rivers_c/wrap.rs:68 `river_path_has_branch_hex_wrap` |  |
| `gen-helpers.ts` | 7700-7716 | `trimMediumJoinHexWrap` | mapgen/rivers_c/wrap.rs:87 `trim_medium_join_hex_wrap` |  |
| `gen-helpers.ts` | 7721-7736 | `trimMediumBranchHexWrap` | mapgen/rivers_c/wrap.rs:115 `trim_medium_branch_hex_wrap` |  |
| `gen-helpers.ts` | 7739-7758 | `pickPerpDirTowardLandCenter` | mapgen/rivers_c/perp.rs:20 `pick_perp_dir_toward_land_center` |  |
| `gen-helpers.ts` | 7761-7767 | `mainFlowDirIndex` | mapgen/rivers_c/perp.rs:59 `main_flow_dir_index` |  |
| `gen-helpers.ts` | 7770-7776 | `perpendicularHexDirections` | mapgen/rivers_c/perp.rs:69 `perpendicular_hex_directions` |  |
| `gen-helpers.ts` | 7779-7786 | `localMainFlowDirAt` | mapgen/rivers_c/perp.rs:80 `local_main_flow_dir_at` |  |
| `gen-helpers.ts` | 7789-7803 | `mediumPathEndHasRiverJunction` | mapgen/rivers_c/tributary.rs:142 `medium_path_end_has_river_junction` |  |
| `gen-helpers.ts` | 7806-7824 | `mediumEndsOrphanOnFlatLand` | mapgen/rivers_c/tributary.rs:167 `medium_ends_orphan_on_flat_land` |  |
| `gen-helpers.ts` | 7845-7912 | `collectMediumTributaryGrowCandidates` | mapgen/rivers_c/tributary.rs:226 `collect_medium_tributary_grow_candidates` |  |
| `gen-helpers.ts` | 7917-7979 | `growMediumTributaryFromMain` | mapgen/rivers_c/tributary.rs:357 `grow_medium_tributary_from_main` |  |
| `gen-helpers.ts` | 7982-7986 | `mediumPathStartsOnMain` | mapgen/rivers_c/tributary.rs:466 `medium_path_starts_on_main` |  |
| `gen-helpers.ts` | 7989-7995 | `mediumTributaryNetHexCount` | mapgen/rivers_c/tributary.rs:474 `medium_tributary_net_hex_count` |  |
| `gen-helpers.ts` | 8000-8073 | `generateMediumTributariesFromMainRivers` | mapgen/rivers_c/medium.rs:79 `generate_medium_tributaries_from_main_rivers` |  |
| `gen-helpers.ts` | 8076-8093 | `buildMediumRouteTargetKeys` | mapgen/rivers_c/medium.rs:233 `build_medium_route_target_keys` |  |
| `gen-helpers.ts` | 8096-8117 | `traceMediumRiver` | mapgen/rivers_c/medium.rs:262 `trace_medium_river` |  |
| `gen-helpers.ts` | 8123-8191 | `finalizeMediumPath` | mapgen/rivers_c/medium.rs:296 `finalize_medium_path` |  |
| `gen-helpers.ts` | 8194-8203 | `trimMediumRenderPathAtMain` | mapgen/rivers_a/render_trim.rs:41 `trim_medium_render_path_at_main` |  |
| `gen-helpers.ts` | 8208-8247 | `finalizeShortPath` | mapgen/rivers_c/medium.rs:411 `finalize_short_path` |  |
| `gen-helpers.ts` | 8249-8293 | `networkDownstreamNeighbor` | mapgen/rivers_c/tributary.rs:45 `network_downstream_neighbor` |  |
| `gen-helpers.ts` | 8296-8304 | `stripRiverMarksFromOpenSea` | mapgen/rivers_c/trib_trace.rs:29 `strip_river_marks_from_open_sea` |  |
| `gen-helpers.ts` | 8307-8311 | `clearRiverMarks` | mapgen/rivers_c/trib_trace.rs:43 `clear_river_marks` |  |
| `gen-helpers.ts` | 8317-8321 | `tributaryCountForLength` | mapgen/rivers_c/trib_trace.rs:53 `tributary_count_for_length` |  |
| `gen-helpers.ts` | 8324-8378 | `aStarRiverToTarget` | mapgen/rivers_c/trib_trace.rs:88 `a_star_river_to_target` |  |
| `gen-helpers.ts` | 8380-8406 | `findTributarySource` | mapgen/rivers_c/trib_trace.rs:174 `find_tributary_source` |  |
| `gen-helpers.ts` | 8408-8428 | `traceTributary` | mapgen/rivers_c/trib_trace.rs:215 `trace_tributary` |  |
| `gen-helpers.ts` | 8430-8483 | `addTributariesForMainRiver` | mapgen/rivers_c/trib_trace.rs:245 `add_tributaries_for_main_river` |  |

### M07D (44)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `gen-helpers.ts` | 8493-8498 | `riverCoverageCellSize` | mapgen/rivers_d.rs:54 `river_coverage_cell_size` |  |
| `gen-helpers.ts` | 8504-8509 | `riverTributaryCellSize` | mapgen/rivers_d.rs:66 `river_tributary_cell_size` |  |
| `gen-helpers.ts` | 8511-8524 | `landHexesByCoverageCell` | mapgen/generate.rs:754 `land_hexes_by_coverage_cell`; mapgen/relief.rs:168 `land_hexes_by_coverage_cell` |  |
| `gen-helpers.ts` | 8541-8550 | `cellHasRiverHex` | mapgen/rivers_d.rs:102 `cell_has_river_hex` |  |
| `gen-helpers.ts` | 8552-8554 | `coverageCellIndex` | mapgen/rivers_d.rs:109 `coverage_cell_index` |  |
| `gen-helpers.ts` | 8556-8564 | `isSparseMainCoverageCell` | mapgen/rivers_d.rs:119 `is_sparse_main_coverage_cell` |  |
| `gen-helpers.ts` | 8566-8572 | `collectRiverHexKeys` | mapgen/rivers_d.rs:139 `collect_river_hex_keys` |  |
| `gen-helpers.ts` | 8575-8587 | `collectPathHexKeysForKinds` | mapgen/rivers_d.rs:149 `collect_path_hex_keys_for_kinds` |  |
| `gen-helpers.ts` | 8589-8591 | `isNonMainRiverKind` | mapgen/rivers_d.rs:131 `is_non_main_river_kind` |  |
| `gen-helpers.ts` | 8594-8637 | `buildOceanReachableRiverHexKeys` | mapgen/rivers_d.rs:181 `build_ocean_reachable_river_hex_keys` |  |
| `gen-helpers.ts` | 8640-8655 | `verifyRiverNetworkConnectivity` | mapgen/rivers_d/checks.rs:37 `verify_river_network_connectivity` |  |
| `gen-helpers.ts` | 8660-8715 | `pruneOrphanRiverPaths` | mapgen/rivers_d/prune.rs:80 `prune_orphan_river_paths` |  |
| `gen-helpers.ts` | 8725-8735 | `pathReachesRealSea` | mapgen/rivers_d/prune.rs:139 `path_reaches_real_sea` |  |
| `gen-helpers.ts` | 8745-8764 | `pruneRiversNotReachingRealSea` | mapgen/rivers_d/prune.rs:159 `prune_rivers_not_reaching_real_sea` |  |
| `gen-helpers.ts` | 8771-8785 | `ensureRiverOutlets` | mapgen/rivers_d/prune.rs:210 `ensure_river_outlets` |  |
| `gen-helpers.ts` | 8788-8794 | `scrubStrayRiverHexMarks` | mapgen/rivers_d/prune.rs:199 `scrub_stray_river_hex_marks` |  |
| `gen-helpers.ts` | 8797-8804 | `riverEdgeMarkedBoth` | mapgen/rivers_d/checks.rs:55 `river_edge_marked_both` |  |
| `gen-helpers.ts` | 8813-8839 | `checkRiverEdgeContinuity` | mapgen/rivers_d/checks.rs:70 `check_river_edge_continuity` |  |
| `gen-helpers.ts` | 8846-8891 | `checkTributaryJunctions` | mapgen/rivers_d/checks.rs:111 `check_tributary_junctions` |  |
| `gen-helpers.ts` | 8894-8934 | `pruneInvalidShortRiverPaths` | mapgen/rivers_d/prune.rs:228 `prune_invalid_short_river_paths` |  |
| `gen-helpers.ts` | 8937-9017 | `pruneInvalidMediumRiverPaths` | mapgen/rivers_d/prune.rs:306 `prune_invalid_medium_river_paths` |  |
| `gen-helpers.ts` | 9024-9054 | `checkNoRiverRings` | mapgen/rivers_d/checks.rs:176 `check_no_river_rings` |  |
| `gen-helpers.ts` | 9056-9070 | `countRiverOutletsToSea` | mapgen/rivers_d/checks.rs:214 `count_river_outlets_to_sea` |  |
| `gen-helpers.ts` | 9072-9087 | `medianRiverPathLength` | mapgen/rivers_d/checks.rs:236 `median_river_path_length` |  |
| `gen-helpers.ts` | 9089-9095 | `collectRiverPathHexKeys` | mapgen/rivers_d.rs:168 `collect_river_path_hex_keys` |  |
| `gen-helpers.ts` | 9097-9124 | `rankNetworkJunctionCandidates` | mapgen/rivers_d/grid.rs:44 `rank_network_junction_candidates` |  |
| `gen-helpers.ts` | 9196-9211 | `nearestRiverHexDistance` | mapgen/rivers_a/grow.rs:200 `nearest_river_hex_distance` |  |
| `gen-helpers.ts` | 9214-9234 | `isPathTooCloseToRiverHexes` | mapgen/rivers_d/grid.rs:90 `is_path_too_close_to_river_hexes` |  |
| `gen-helpers.ts` | 9237-9247 | `cellHasRiverSourceInCell` | mapgen/rivers_d/grid.rs:115 `cell_has_river_source_in_cell` |  |
| `gen-helpers.ts` | 9254-9267 | `pathHasValidRiverOutlet` | mapgen/rivers_d/grid.rs:125 `path_has_valid_river_outlet` |  |
| `gen-helpers.ts` | 9310-9385 | `buildGridRouteCandidates` | mapgen/rivers_d/grid.rs:220 `build_grid_route_candidates` |  |
| `gen-helpers.ts` | 9388-9396 | `pickPhase2Route` | mapgen/rivers_d/grid.rs:385 `pick_phase2_route` |  |
| `gen-helpers.ts` | 9399-9414 | `pickGeographicLongestRoute` | mapgen/rivers_d/grid.rs:401 `pick_geographic_longest_route` |  |
| `gen-helpers.ts` | 9417-9427 | `collectMassCoastalLandKeys` | mapgen/rivers_d/coast_gap.rs:98 `collect_mass_coastal_land_keys` |  |
| `gen-helpers.ts` | 9430-9450 | `collectMassOceanCoastalLandKeys` | mapgen/rivers_d/coast_gap.rs:113 `collect_mass_ocean_coastal_land_keys` |  |
| `gen-helpers.ts` | 9453-9465 | `buildCoastalAdjacency` | mapgen/rivers_d/coast_gap.rs:137 `build_coastal_adjacency` |  |
| `gen-helpers.ts` | 9468-9491 | `largestCoastalComponent` | mapgen/rivers_d/coast_gap.rs:157 `largest_coastal_component` |  |
| `gen-helpers.ts` | 9494-9519 | `coveredCoastalKeysFromMainRivers` | mapgen/rivers_d/coast_gap.rs:197 `covered_coastal_keys_from_main_rivers` |  |
| `gen-helpers.ts` | 9522-9546 | `coastalMouthDistances` | mapgen/rivers_d/coast_gap.rs:234 `coastal_mouth_distances` |  |
| `gen-helpers.ts` | 9548-9562 | `worstCoastalMouthGap` | mapgen/rivers_d/coast_gap.rs:268 `worst_coastal_mouth_gap` |  |
| `gen-helpers.ts` | 9565-9574 | `farthestUncoveredCoastalHexes` | mapgen/rivers_d/coast_gap.rs:289 `farthest_uncovered_coastal_hexes` |  |
| `gen-helpers.ts` | 9577-9598 | `worstMainRiverCoastMouthGapOnMass` | mapgen/rivers_d/coast_gap.rs:318 `worst_main_river_coast_mouth_gap_on_mass` |  |
| `gen-helpers.ts` | 9601-9677 | `topUpMainRiverCoastMouthGapsOnce` | mapgen/rivers_d/coast_gap.rs:511 `top_up_main_river_coast_mouth_gaps_once` |  |
| `gen-helpers.ts` | 9680-9709 | `topUpMainRiverCoastMouthGaps` | mapgen/rivers_d/coast_gap.rs:620 `top_up_main_river_coast_mouth_gaps` |  |

### M07E1 (49)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `gen-helpers.ts` | 9715-9794 | `refillMainRiverCoastMouthGapsOnMap` | mapgen/rivers_e1/place.rs:322 `refill_main_river_coast_mouth_gaps_on_map` |  |
| `gen-helpers.ts` | 9796-9803 | `setMassRiverTargets` | mapgen/rivers_e1/place.rs:72 `set_mass_river_targets` |  |
| `gen-helpers.ts` | 9806-9821 | `collectCoastMouthCandidates` | mapgen/rivers_e1/place.rs:81 `collect_coast_mouth_candidates` |  |
| `gen-helpers.ts` | 9824-9871 | `tryPlaceMainRiverAtMouth` | mapgen/rivers_d/coast_gap.rs:393 `try_place_main_river_at_mouth` |  |
| `gen-helpers.ts` | 9874-9907 | `tryPlaceMainRiverFromCoast` | mapgen/rivers_e1/place.rs:211 `try_place_main_river_from_coast` |  |
| `gen-helpers.ts` | 9909-9952 | `tryPlaceGridSource` | mapgen/rivers_e1/place.rs:234 `try_place_grid_source` |  |
| `gen-helpers.ts` | 9955-9968 | `landMassHasMainRiver` | mapgen/rivers_e1.rs:43 `land_mass_has_main_river` |  |
| `gen-helpers.ts` | 9971-9983 | `cellHasMainRiverSource` | mapgen/rivers_e1.rs:64 `cell_has_main_river_source` |  |
| `gen-helpers.ts` | 9986-9992 | `cellHasMainRiver` | mapgen/rivers_e1.rs:85 `cell_has_main_river` |  |
| `gen-helpers.ts` | 9995-10001 | `cellHasRiverSource` | mapgen/rivers_e1.rs:95 `cell_has_river_source` |  |
| `gen-helpers.ts` | 10003-10015 | `isTooCloseToRiverSource` | mapgen/rivers_c/trib_trace.rs:65 `is_too_close_to_river_source` |  |
| `gen-helpers.ts` | 10017-10019 | `minLandHexesForRiverCell` | mapgen/rivers_e1.rs:101 `min_land_hexes_for_river_cell` |  |
| `gen-helpers.ts` | 10024-10026 | `riverProximityMaxDist` | mapgen/rivers_e1.rs:109 `river_proximity_max_dist` |  |
| `gen-helpers.ts` | 10029-10032 | `riverProximityEnforceTarget` | mapgen/rivers_e1.rs:114 `river_proximity_enforce_target` |  |
| `gen-helpers.ts` | 10035-10046 | `riverTraceBudgetForSeaDist` | mapgen/rivers_d/coast_gap.rs:83 `river_trace_budget_for_sea_dist` |  |
| `gen-helpers.ts` | 10049-10051 | `isPangeaSingleMass` | mapgen/rivers_e1/perf.rs:51 `is_pangea_single_mass` |  |
| `gen-helpers.ts` | 10063-10076 | `buildRiverPerfCtx` | mapgen/rivers_e1/perf.rs:56 `build_river_perf_ctx` |  |
| `gen-helpers.ts` | 10085-10094 | `riverRoundProfile` | mapgen/rivers_e1/perf.rs:75 `river_round_profile` |  |
| `gen-helpers.ts` | 10096-10101 | `idleBreakLimit` | mapgen/rivers_e1/perf.rs:92 `idle_break_limit` |  |
| `gen-helpers.ts` | 10104-10118 | `massRiverCoveragePasses` | mapgen/rivers_e1/perf.rs:113 `mass_river_coverage_passes` |  |
| `gen-helpers.ts` | 10120-10130 | `riverProximityMaxRounds` | mapgen/rivers_e1/perf.rs:123 `river_proximity_max_rounds` |  |
| `gen-helpers.ts` | 10132-10139 | `effectiveTopUpPasses` | mapgen/rivers_e1/perf.rs:141 `effective_top_up_passes` |  |
| `gen-helpers.ts` | 10141-10148 | `effectiveFeederPasses` | mapgen/rivers_e1/perf.rs:152 `effective_feeder_passes` |  |
| `gen-helpers.ts` | 10151-10153 | `riverAggressivePerf` | mapgen/rivers_e1/perf.rs:163 `river_aggressive_perf` |  |
| `gen-helpers.ts` | 10156-10162 | `pangeaBootstrapRiverTarget` | mapgen/rivers_e1/perf.rs:168 `pangea_bootstrap_river_target` |  |
| `gen-helpers.ts` | 10165-10172 | `pangeaMaxGridCellsToProcess` | mapgen/rivers_e1/perf.rs:181 `pangea_max_grid_cells_to_process` |  |
| `gen-helpers.ts` | 10175-10177 | `pangeaBootstrapMaxConsecutiveFails` | mapgen/rivers_e1/perf.rs:191 `pangea_bootstrap_max_consecutive_fails` |  |
| `gen-helpers.ts` | 10180-10185 | `pangeaBootstrapMouthMinSep` | mapgen/rivers_e1/perf.rs:196 `pangea_bootstrap_mouth_min_sep` |  |
| `gen-helpers.ts` | 10188-10193 | `pangeaCoastRiverGrowthCap` | mapgen/rivers_e1/perf.rs:208 `pangea_coast_river_growth_cap` |  |
| `gen-helpers.ts` | 10196-10204 | `riverGridCellAvgSeaDist` | mapgen/rivers_e1/proximity.rs:25 `river_grid_cell_avg_sea_dist` |  |
| `gen-helpers.ts` | 10210-10278 | `ensurePangeaInteriorMainRivers` | mapgen/rivers_e1/interior.rs:36 `ensure_pangea_interior_main_rivers` |  |
| `gen-helpers.ts` | 10280-10282 | `addPathKeysToSet` | mapgen/rivers_d/coast_gap.rs:76 `add_path_keys_to_set` |  |
| `gen-helpers.ts` | 10284-10289 | `dryPatchEnforceMaxRounds` | mapgen/rivers_e1/proximity.rs:37 `dry_patch_enforce_max_rounds` |  |
| `gen-helpers.ts` | 10291-10296 | `proximityMopRounds` | mapgen/rivers_e1/proximity.rs:47 `proximity_mop_rounds` |  |
| `gen-helpers.ts` | 10299-10305 | `cellEligibleForRiverPlacement` | mapgen/rivers_e1/proximity.rs:57 `cell_eligible_for_river_placement` |  |
| `gen-helpers.ts` | 10308-10310 | `isRiverProximityWalkTerrain` | mapgen/rivers_e1/proximity.rs:68 `is_river_proximity_walk_terrain` |  |
| `gen-helpers.ts` | 10313-10364 | `computeRiverProximityStats` | mapgen/rivers_e1/proximity.rs:95 `compute_river_proximity_stats` |  |
| `gen-helpers.ts` | 10367-10374 | `maxLandHexDistanceToRiver` | mapgen/rivers_e1/proximity.rs:186 `max_land_hex_distance_to_river` |  |
| `gen-helpers.ts` | 10377-10382 | `findFarthestLandFromRiver` | mapgen/rivers_e1/proximity.rs:195 `find_farthest_land_from_river` |  |
| `gen-helpers.ts` | 10385-10401 | `trySubdivideDryPatch` | mapgen/rivers_e1/interior.rs:155 `try_subdivide_dry_patch` |  |
| `gen-helpers.ts` | 10404-10430 | `assertRiverGridCoverage` | mapgen/rivers_e1/proximity.rs:217 `assert_river_grid_coverage` |  |
| `gen-helpers.ts` | 10433-10462 | `riverGridCoverageRatio` | mapgen/rivers_e1/proximity.rs:254 `river_grid_coverage_ratio` |  |
| `gen-helpers.ts` | 10464-10471 | `countRiverGridCellsNeeded` | mapgen/rivers_e1/proximity.rs:307 `count_river_grid_cells_needed` |  |
| `gen-helpers.ts` | 10473-10492 | `expandRiverSourceCandidates` | mapgen/rivers_e1/place.rs:108 `expand_river_source_candidates` |  |
| `gen-helpers.ts` | 10495-10529 | `bfsNearestRiverHexOnLowland` | mapgen/rivers_e1/proximity.rs:322 `bfs_nearest_river_hex_on_lowland` |  |
| `gen-helpers.ts` | 10532-10576 | `bfsLowlandRiverPath` | mapgen/rivers_e2.rs:92 `bfs_lowland_river_path` |  |
| `gen-helpers.ts` | 10581-10668 | `tryForceCellRiverConnection` | mapgen/rivers_e2.rs:359 `try_force_cell_river_connection` |  |
| `gen-helpers.ts` | 10674-10676 | `isDryLandWithoutRiver` | mapgen/rivers_e2.rs:155 `is_dry_land_without_river` |  |
| `gen-helpers.ts` | 10679-10683 | `isDryLowlandPatchHex` | mapgen/rivers_e2.rs:160 `is_dry_lowland_patch_hex` |  |

### M07E2 (16)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `gen-helpers.ts` | 10686-10713 | `maxDryLowlandPatchSize` | mapgen/rivers_e2.rs:204 `max_dry_lowland_patch_size` |  |
| `gen-helpers.ts` | 10716-10784 | `tryDrainDryPatchFromRelief` | mapgen/rivers_e2.rs:520 `try_drain_dry_patch_from_relief` |  |
| `gen-helpers.ts` | 10787-10832 | `tryForceRiverThroughDryPatch` | mapgen/rivers_e2.rs:627 `try_force_river_through_dry_patch` |  |
| `gen-helpers.ts` | 10834-10892 | `fillDryLowlandPatches` | mapgen/rivers_e2.rs:691 `fill_dry_lowland_patches` |  |
| `gen-helpers.ts` | 10895-10921 | `enforceMaxDryLowlandPatches` | mapgen/rivers_e2.rs:809 `enforce_max_dry_lowland_patches` |  |
| `gen-helpers.ts` | 10923-10951 | `findAllOversizedDryLandPatches` | mapgen/rivers_e2.rs:224 `find_all_oversized_dry_land_patches` |  |
| `gen-helpers.ts` | 10953-10979 | `findLargestDryLowlandPatch` | mapgen/rivers_e2.rs:251 `find_largest_dry_lowland_patch` |  |
| `gen-helpers.ts` | 10981-11145 | `enforceHardRiverGridStarts` | mapgen/rivers_e2/generate.rs:389 `enforce_hard_river_grid_starts` |  |
| `gen-helpers.ts` | 11148-11166 | `listUnfilledRiverGridCells` | mapgen/rivers_e2/generate.rs:340 `list_unfilled_river_grid_cells` |  |
| `gen-helpers.ts` | 11172-11268 | `ensureRiverGridAndProximity` | mapgen/rivers_e2/generate.rs:658 `ensure_river_grid_and_proximity` |  |
| `gen-helpers.ts` | 11271-11359 | `bootstrapMainRiversFromCoast` | mapgen/rivers_e2/generate.rs:808 `bootstrap_main_rivers_from_coast` |  |
| `gen-helpers.ts` | 11362-11495 | `generatePhase1MainRivers` | mapgen/rivers_e2/generate.rs:1199 `generate_phase1_main_rivers` |  |
| `gen-helpers.ts` | 11498-11545 | `generatePhase3ShortRivers` | mapgen/rivers_e2/generate.rs:1370 `generate_phase3_short_rivers` |  |
| `gen-helpers.ts` | 11547-11676 | `ensureMassRiverGridCoverage` | mapgen/rivers_e2/generate.rs:1000 `ensure_mass_river_grid_coverage` |  |
| `gen-helpers.ts` | 11683-11930 | `generateRivers` | mapgen/rivers_e2/generate.rs:1659 `generate_rivers` |  |
| `gen-helpers.ts` | 11935-12081 | `topUpRiverGridCoverage` | mapgen/rivers_e2/topup.rs:73 `top_up_river_grid_coverage` |  |

### M08 (20)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `gen-helpers.ts` | 12224-12280 | `placeDeposits` | mapgen/deposits.rs:392 `place_deposits` |  |
| `gen-helpers.ts` | 12290-12294 | `depositRuleById` | mapgen/deposits.rs:494 `deposit_rule_by_id` |  |
| `gen-helpers.ts` | 12296-12301 | `hexCarriesDepositType` | mapgen/deposits.rs:502 `hex_carries_deposit_type` |  |
| `gen-helpers.ts` | 12303-12313 | `cellCarriesDepositType` | mapgen/deposits.rs:519 `cell_carries_deposit_type` |  |
| `gen-helpers.ts` | 12316-12318 | `nakladkaBlocksDepositSpawn` | mapgen/deposits.rs:362 `nakladka_blocks_deposit_spawn` |  |
| `gen-helpers.ts` | 12320-12327 | `hexCanAcceptDeposit` | mapgen/deposits.rs:537 `hex_can_accept_deposit` |  |
| `gen-helpers.ts` | 12329-12339 | `applyDepositToHex` | mapgen/deposits.rs:367 `apply_deposit_to_hex` |  |
| `gen-helpers.ts` | 12341-12343 | `forceDepositOnHex` | mapgen/deposits.rs:556 `force_deposit_on_hex` |  |
| `gen-helpers.ts` | 12345-12375 | `prepareTerrainForDeposit` | mapgen/deposits.rs:566 `prepare_terrain_for_deposit` |  |
| `gen-helpers.ts` | 12377-12406 | `pickDepositBootstrapHex` | mapgen/deposits.rs:586 `pick_deposit_bootstrap_hex` |  |
| `gen-helpers.ts` | 12408-12421 | `forceDepositInCell` | mapgen/deposits.rs:644 `force_deposit_in_cell` |  |
| `gen-helpers.ts` | 12423-12445 | `pickDepositForceHex` | mapgen/deposits.rs:615 `pick_deposit_force_hex` |  |
| `gen-helpers.ts` | 12447-12455 | `cellHasForest` | mapgen/deposits.rs:667 `cell_has_forest` |  |
| `gen-helpers.ts` | 12457-12474 | `depositGridCoverageRatio` | mapgen/deposits.rs:676 `deposit_grid_coverage_ratio` |  |
| `gen-helpers.ts` | 12479-12536 | `ensureDepositGridCoverage` | mapgen/coverage.rs:51 `ensure_deposit_grid_coverage` |  |
| `gen-helpers.ts` | 12538-12553 | `forestGridCoverageRatio` | mapgen/coverage.rs:117 `forest_grid_coverage_ratio` |  |
| `gen-helpers.ts` | 12558-12601 | `ensureForestGridCoverage` | mapgen/coverage.rs:145 `ensure_forest_grid_coverage` |  |
| `gen-helpers.ts` | 12608-12618 | `stripDepositsFromWater` | mapgen/coverage.rs:203 `strip_deposits_from_water` |  |
| `gen-helpers.ts` | 12634-12669 | `relocateForestHorses` | mapgen/coverage.rs:237 `relocate_forest_horses` |  |
| `gen-helpers.ts` | 12672-12679 | `countDepositsOnWater` | mapgen/coverage.rs:299 `count_deposits_on_water` |  |

### M09 (16)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `cluster-spawn.ts` | 71-79 | `landHexesFromMap` | mapgen/cluster_rivals.rs:625 `land_hexes_from_game_map` |  |
| `cluster-spawn.ts` | 81-86 | `mapCenterFromGameMap` | mapgen/cluster_rivals.rs:634 `map_center_from_game_map` |  |
| `cluster-spawn.ts` | 91-134 | `buildSameTypeRivalSlots` | mapgen/cluster_rivals.rs:643 `build_same_type_rival_slots` |  |
| `cluster-spawn.ts` | 140-165 | `buildSameTypeRivalCandidateHexes` | mapgen/cluster_rivals.rs:687 `build_same_type_rival_candidate_hexes` |  |
| `cluster-spawn.ts` | 195-208 | `groupForeignTypeClusters` | mapgen/cluster_rivals.rs:720 `group_foreign_type_clusters` |  |
| `clusters.ts` | 171-178 | `shuffleInPlace` | mapgen/cluster_rivals.rs:147 `shuffle_in_place` |  |
| `clusters.ts` | 1395-1398 | `clusterPackRadius` | mapgen/cluster_rivals.rs:157 `cluster_pack_radius` |  |
| `clusters.ts` | 1635-1643 | `passesForeignClusterBufferGate` | mapgen/cluster_rivals.rs:167 `passes_foreign_cluster_buffer_gate` |  |
| `clusters.ts` | 1867-1896 | `landPoolNearCore` | mapgen/cluster_rivals.rs:178 `land_pool_near_core` |  |
| `clusters.ts` | 1944-1963 | `hexesAtDistance` | mapgen/cluster_rivals.rs:236 `hexes_at_distance` |  |
| `clusters.ts` | 1975-1988 | `computeSameTypeRivalHalfPlaneAxis` | mapgen/cluster_rivals.rs:260 `compute_same_type_rival_half_plane_axis` |  |
| `clusters.ts` | 1991-2000 | `isInSameTypeRivalHalfPlane` | mapgen/cluster_rivals.rs:285 `is_in_same_type_rival_half_plane` |  |
| `clusters.ts` | 2007-2063 | `packCityStatesHubChain` | mapgen/cluster_rivals.rs:301 `pack_city_states_hub_chain` |  |
| `clusters.ts` | 2071-2126 | `packNearestLegalLand` | mapgen/cluster_rivals.rs:386 `pack_nearest_legal_land` |  |
| `clusters.ts` | 2132-2235 | `packCityStatesAroundCapital` | mapgen/cluster_rivals.rs:462 `pack_city_states_around_capital` |  |
| `clusters.ts` | 2240-2261 | `packRivalCitiesAroundCore` | mapgen/cluster_rivals.rs:590 `pack_rival_cities_around_core` |  |

### M10 (47)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `clusters.ts` | 89-96 | `rosterKluczeForStartEpoch` | mapgen/cluster_mass.rs:817 `roster_klucze_for_start_epoch` |  |
| `clusters.ts` | 155-162 | `mapSizeLabel` | mapgen/cluster_mass.rs:867 `map_size_label` |  |
| `clusters.ts` | 164-169 | `aktywneTypyFromSize` | mapgen/cluster_mass.rs:882 `aktywne_typy_from_size` |  |
| `clusters.ts` | 195-212 | `reorderRosterByPreference` | mapgen/cluster_mass.rs:835 `reorder_roster_by_preference` |  |
| `clusters.ts` | 253-258 | `qualifyingMassThreshold` | mapgen/cluster_mass.rs:988 `qualifying_mass_threshold` |  |
| `clusters.ts` | 261-266 | `foreignSpawnMassThreshold` | mapgen/cluster_mass.rs:994 `foreign_spawn_mass_threshold` |  |
| `clusters.ts` | 269-276 | `massQualifiesForForeignSpawn` | mapgen/cluster_mass.rs:1000 `mass_qualifies_for_foreign_spawn` |  |
| `clusters.ts` | 279-289 | `buildMassHexIndex` | mapgen/cluster_mass.rs:1013 `build_mass_hex_index` |  |
| `clusters.ts` | 302-307 | `createMassLandCache` | mapgen/cluster_mass.rs:1032 `create_mass_land_cache` |  |
| `clusters.ts` | 309-317 | `massLandCacheFromMasses` | mapgen/cluster_mass.rs:1037 `mass_land_cache_from_masses` |  |
| `clusters.ts` | 321-325 | `resolveMassLandCache` | mapgen/cluster_mass.rs:1056 `resolve_mass_land_cache` |  |
| `clusters.ts` | 327-334 | `massContainingHex` | mapgen/cluster_mass.rs:1064 `mass_containing_hex` |  |
| `clusters.ts` | 340-364 | `regionMassDominance` | mapgen/cluster_mass.rs:1078 `region_mass_dominance` |  |
| `clusters.ts` | 366-371 | `isSpawnHabitableTerrain` | mapgen/cluster_mass.rs:1133 `is_spawn_habitable_terrain` |  |
| `clusters.ts` | 378-395 | `polarProximityTier` | mapgen/cluster_mass.rs:1410 `polar_proximity_tier` |  |
| `clusters.ts` | 402-422 | `localLandFraction` | mapgen/cluster_mass.rs:1146 `local_land_fraction` |  |
| `clusters.ts` | 424-432 | `passesLocalLandGate` | mapgen/cluster_mass.rs:1181 `passes_local_land_gate` |  |
| `clusters.ts` | 438-462 | `developmentSpaceScore` | mapgen/cluster_mass.rs:1193 `development_space_score` |  |
| `clusters.ts` | 465-468 | `massTypeCap` | mapgen/cluster_mass.rs:1231 `mass_type_cap` |  |
| `clusters.ts` | 477-566 | `allocateTypyToMasses` | mapgen/cluster_mass.rs:1247 `allocate_typy_to_masses` |  |
| `clusters.ts` | 569-578 | `qualifyingMassIndicesForSpawn` | mapgen/cluster_mass.rs:1350 `qualifying_mass_indices_for_spawn` |  |
| `clusters.ts` | 581-589 | `massSizeAtHex` | mapgen/cluster_mass.rs:1360 `mass_size_at_hex` |  |
| `clusters.ts` | 595-611 | `passesPlayerStartMassGate` | mapgen/cluster_mass.rs:1366 `passes_player_start_mass_gate` |  |
| `clusters.ts` | 622-646 | `sortSpawnLandCandidates` | mapgen/cluster_mass.rs:1474 `sort_spawn_land_candidates` |  |
| `clusters.ts` | 649-703 | `sortSpawnCandidatesWithSpreadBias` | mapgen/cluster_mass.rs:1519 `sort_spawn_candidates_with_spread_bias` |  |
| `clusters.ts` | 705-718 | `pickTiedSpawnLandCandidate` | mapgen/cluster_mass.rs:1607 `pick_tied_spawn_land_candidate` |  |
| `clusters.ts` | 720-745 | `playerStartCandidatesOnMasses` | mapgen/cluster_mass.rs:1629 `player_start_candidates_on_masses` |  |
| `clusters.ts` | 752-780 | `pickPlayerClusterCenter` | mapgen/cluster_mass.rs:1665 `pick_player_cluster_center` |  |
| `clusters.ts` | 787-790 | `dropPolarHexCandidates` | mapgen/cluster_mass.rs:1439 `drop_polar_hex_candidates` |  |
| `clusters.ts` | 793-831 | `pickBestLocalLandSpawn` | mapgen/cluster_mass.rs:1713 `pick_best_local_land_spawn` |  |
| `clusters.ts` | 833-854 | `assignVoronoiRegions` | mapgen/cluster_mass.rs:1785 `assign_voronoi_regions` |  |
| `clusters.ts` | 857-885 | `groupHabitableMasses` | mapgen/cluster_mass.rs:1807 `group_habitable_masses` |  |
| `clusters.ts` | 887-892 | `massCentroid` | mapgen/cluster_mass.rs:1840 `mass_centroid` |  |
| `clusters.ts` | 895-913 | `pickCenterInMass` | mapgen/cluster_mass.rs:1854 `pick_center_in_mass` |  |
| `clusters.ts` | 915-956 | `pickCenterInMassWithLandGate` | mapgen/cluster_mass.rs:1891 `pick_center_in_mass_with_land_gate` |  |
| `clusters.ts` | 962-1033 | `pickCenterInMassSpread` | mapgen/cluster_mass.rs:1973 `pick_center_in_mass_spread` |  |
| `clusters.ts` | 1036-1051 | `pickCenterOnLandPoolSpread` | mapgen/cluster_mass.rs:2094 `pick_center_on_land_pool_spread` |  |
| `clusters.ts` | 1056-1129 | `balanceClusterSpread` | mapgen/cluster_mass.rs:2128 `balance_cluster_spread` |  |
| `clusters.ts` | 1134-1186 | `enforceQuarterSpreadOnCenters` | mapgen/cluster_mass.rs:2242 `enforce_quarter_spread_on_centers` |  |
| `clusters.ts` | 1193-1392 | `placeClusterCentersAcrossLandmasses` | mapgen/cluster_mass.rs:2401 `place_cluster_centers_across_landmasses` |  |
| `startScoring.ts` | 17-23 | `startRevealRadiusForDifficulty` | mapgen/cluster_mass.rs:2734 `start_reveal_radius_for_difficulty` |  |
| `startScoring.ts` | 29-31 | `hexAt` | wchłonięte | wchłonięte: `GeneratedMap::tile` w cluster_mass.rs |
| `startScoring.ts` | 33-35 | `hasRiver` | mapgen/cluster_mass.rs:2743 `has_river` |  |
| `startScoring.ts` | 37-39 | `isArable` | mapgen/cluster_mass.rs:2747 `is_arable` |  |
| `startScoring.ts` | 41-45 | `canFoundOnTerrain` | mapgen/cluster_mass.rs:2751 `can_found_on_terrain` |  |
| `startScoring.ts` | 51-95 | `scoreCityStartHex` | mapgen/cluster_mass.rs:2757 `score_city_start_hex` |  |
| `startScoring.ts` | 102-142 | `findBestPlayerStartHex` | mapgen/cluster_mass.rs:2817 `find_best_player_start_hex` |  |

### M11 (50)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `clusters.ts` | 1401-1403 | `clusterCityStateRadius` | mapgen/cluster_layout.rs:140 `cluster_city_state_radius` |  |
| `clusters.ts` | 1409-1412 | `clusterHubChainReachHex` | mapgen/cluster_layout.rs:145 `cluster_hub_chain_reach_hex` |  |
| `clusters.ts` | 1418-1427 | `capitalMinSeaDist` | mapgen/cluster_layout.rs:151 `capital_min_sea_dist` |  |
| `clusters.ts` | 1433-1435 | `capitalMaxSeaDist` | mapgen/cluster_layout.rs:164 `capital_max_sea_dist` |  |
| `clusters.ts` | 1443-1451 | `capitalMinSeaDistForMap` | mapgen/cluster_layout.rs:176 `capital_min_sea_dist_for_map` |  |
| `clusters.ts` | 1453-1461 | `capitalMaxSeaDistForMap` | mapgen/cluster_layout.rs:184 `capital_max_sea_dist_for_map` |  |
| `clusters.ts` | 1464-1466 | `clusterCohesionMaxHex` | mapgen/cluster_layout.rs:192 `cluster_cohesion_max_hex` |  |
| `clusters.ts` | 1468-1474 | `seaDistAt` | mapgen/cluster_layout.rs:197 `sea_dist_at`; mapgen/cluster_layout.rs:197 `sea_dist_at` |  |
| `clusters.ts` | 1476-1483 | `passesMinSeaDistGate` | mapgen/cluster_layout.rs:202 `passes_min_sea_dist_gate`; mapgen/cluster_layout.rs:202 `passes_min_sea_dist_gate` |  |
| `clusters.ts` | 1486-1497 | `passesCapitalSeaBandGate` | mapgen/cluster_layout.rs:208 `passes_capital_sea_band_gate` |  |
| `clusters.ts` | 1500-1512 | `capitalSeaBandPenalty` | mapgen/cluster_layout.rs:228 `capital_sea_band_penalty`; mapgen/cluster_layout.rs:228 `capital_sea_band_penalty` |  |
| `clusters.ts` | 1518-1527 | `capitalMinSeparation` | mapgen/cluster_layout.rs:250 `capital_min_separation` |  |
| `clusters.ts` | 1533-1542 | `capitalMinSeparationProportional` | mapgen/cluster_layout.rs:286 `capital_min_separation_proportional` |  |
| `clusters.ts` | 1545-1550 | `capitalSepFeasibleCap` | mapgen/cluster_layout.rs:299 `capital_sep_feasible_cap` |  |
| `clusters.ts` | 1561-1582 | `capitalMinSeparationForMap` | mapgen/cluster_layout.rs:321 `capital_min_separation_for_map_pin` |  |
| `clusters.ts` | 1589-1591 | `clusterBodySeparation` | mapgen/cluster_layout.rs:364 `cluster_body_separation` |  |
| `clusters.ts` | 1597-1599 | `clusterCenterPlacementSep` | mapgen/cluster_layout.rs:369 `cluster_center_placement_sep` |  |
| `clusters.ts` | 1602-1611 | `clusterCenterPlacementSepForMap` | mapgen/cluster_layout.rs:387 `cluster_center_placement_sep_for_map_civ` |  |
| `clusters.ts` | 1613-1621 | `clusterBodySeparationForMap` | mapgen/cluster_layout.rs:378 `cluster_body_separation_for_map` |  |
| `clusters.ts` | 1624-1627 | `clusterBodyBufferRadius` | mapgen/cluster_layout.rs:411 `cluster_body_buffer_radius` |  |
| `clusters.ts` | 1646-1655 | `landQuadrantIndex` | mapgen/cluster_layout.rs:423 `land_quadrant_index`; mapgen/cluster_layout.rs:423 `land_quadrant_index` |  |
| `clusters.ts` | 1657-1667 | `countCentersPerQuadrant` | mapgen/cluster_layout.rs:430 `count_centers_per_quadrant`; mapgen/cluster_layout.rs:430 `count_centers_per_quadrant` |  |
| `clusters.ts` | 1670-1675 | `minimumSpreadQuartersRequired` | mapgen/cluster_layout.rs:439 `minimum_spread_quarters_required`; mapgen/cluster_layout.rs:439 `minimum_spread_quarters_required` |  |
| `clusters.ts` | 1680-1691 | `preferredQuadrantsForSpread` | mapgen/cluster_layout.rs:451 `preferred_quadrants_for_spread`; mapgen/cluster_layout.rs:451 `preferred_quadrants_for_spread` |  |
| `clusters.ts` | 1694-1720 | `clusterCenterQuadrantSpread` | mapgen/cluster_layout.rs:474 `cluster_center_quadrant_spread`; mapgen/cluster_layout.rs:474 `cluster_center_quadrant_spread` |  |
| `clusters.ts` | 1722-1731 | `passesMinCapitalSeparationGate` | mapgen/cluster_layout.rs:516 `passes_min_capital_separation_gate` |  |
| `clusters.ts` | 1734-1745 | `minCapitalSeparationDistance` | mapgen/cluster_layout.rs:528 `min_capital_separation_distance`; mapgen/cluster_layout.rs:528 `min_capital_separation_distance` |  |
| `clusters.ts` | 1769-1780 | `seaDistRescueLadder` | mapgen/cluster_layout.rs:651 `sea_dist_rescue_ladder` |  |
| `clusters.ts` | 1788-1864 | `pickSpawnHexWithCapitalGates` | mapgen/cluster_layout.rs:682 `pick_spawn_hex_with_capital_gates` |  |
| `clusters.ts` | 1898-1941 | `poissonPickCities` | mapgen/cluster_layout.rs:853 `poisson_pick_cities` |  |
| `clusters.ts` | 2271-2277 | `centroidOf` | mapgen/cluster_layout.rs:938 `centroid_of` |  |
| `clusters.ts` | 2279-2285 | `isFarEnough` | mapgen/cluster_layout.rs:955 `is_far_enough` |  |
| `clusters.ts` | 2291-2361 | `pickCapitalHexInRegion` | mapgen/cluster_layout.rs:969 `pick_capital_hex_in_region` |  |
| `clusters.ts` | 2367-2402 | `buildClusterLayoutWithEdgeCapital` | mapgen/cluster_layout.rs:1126 `build_cluster_layout_with_edge_capital` |  |
| `clusters.ts` | 2404-2414 | `layoutToClusterCities` | mapgen/cluster_layout.rs:1186 `layout_to_cluster_cities` |  |
| `clusters.ts` | 2416-2446 | `buildClusterCities` | mapgen/cluster_layout.rs:1192 `build_cluster_cities` |  |
| `clusters.ts` | 2452-2499 | `buildClusterCitiesSimpleFallback` | mapgen/cluster_layout.rs:1246 `build_cluster_cities_simple_fallback` |  |
| `clusters.ts` | 2505-2550 | `assignTypesToClusterCenters` | mapgen/cluster_layout.rs:1327 `assign_types_to_cluster_centers` |  |
| `clusters.ts` | 2552-2685 | `enforceLocalLandDominance` | mapgen/cluster_layout.rs:1397 `enforce_local_land_dominance` |  |
| `clusters.ts` | 2687-2693 | `clusterCapitalPos` | mapgen/cluster_layout.rs:1635 `cluster_capital_pos` |  |
| `clusters.ts` | 2695-2752 | `buildClusterCitiesWithLandGate` | mapgen/cluster_layout.rs:1645 `build_cluster_cities_with_land_gate` |  |
| `clusters.ts` | 2754-2757 | `clusterCapitalHex` | mapgen/cluster_layout.rs:1747 `cluster_capital_hex` |  |
| `clusters.ts` | 2760-2904 | `enforceHardCapitalSeparationOnKlastry` | mapgen/cluster_layout.rs:1861 `enforce_hard_capital_separation_on_klastry` |  |
| `clusters.ts` | 2907-2909 | `allClusterCities` | mapgen/cluster_layout.rs:1995 `all_cluster_cities` |  |
| `clusters.ts` | 2912-2924 | `foreignBuffersForCluster` | mapgen/cluster_layout.rs:2000 `foreign_buffers_for_cluster` |  |
| `clusters.ts` | 2927-2937 | `foreignRepackAnchor` | mapgen/cluster_layout.rs:2023 `foreign_repack_anchor` |  |
| `clusters.ts` | 2943-3065 | `repackClusterStateCitiesIfSparse` | mapgen/cluster_layout.rs:2047 `repack_cluster_state_cities_if_sparse` |  |
| `clusters.ts` | 3067-3092 | `repackAllSparseClusterStateCities` | mapgen/cluster_layout.rs:2201 `repack_all_sparse_cluster_state_cities` |  |
| `clusters.ts` | 3098-3334 | `enforceClusterBodySeparationOnKlastry` | mapgen/cluster_layout.rs:2265 `enforce_cluster_body_separation_on_klastry` |  |
| `clusters.ts` | 3340-3456 | `enforceQuarterSpreadOnKlastry` | mapgen/cluster_layout.rs:2486 `enforce_quarter_spread_on_klastry` |  |

### M12 (2)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `cluster-spawn.ts` | 216-439 | `buildClusterSpawnPlan` | mapgen/cluster_compute.rs:1343 `build_cluster_spawn_plan` |  |
| `clusters.ts` | 3473-4373 | `computeClusters` | mapgen/cluster_compute.rs:413 `compute_clusters` |  |

### M13 (8)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `gen-helpers.ts` | 12705-12771 | `computeStartPositions` | mapgen/starts.rs:47 `compute_start_positions` |  |
| `villages.ts` | 40-44 | `expectedStartCityCount` | mapgen/villages.rs:62 `expected_start_city_count` |  |
| `villages.ts` | 46-48 | `villageHutsPerCityMultiplier` | mapgen/villages.rs:69 `village_huts_per_city_multiplier` |  |
| `villages.ts` | 51-57 | `targetVillageHutCount` | mapgen/villages.rs:74 `target_village_hut_count` |  |
| `villages.ts` | 92-95 | `lcgNext` | mapgen/villages.rs:113 `lcg_next` |  |
| `villages.ts` | 103-105 | `isWaterTerrainLocal` | mapgen/landsea.rs:53 `is_water_terrain_local`; mapgen/prims.rs:346 `is_water_terrain_local` |  |
| `villages.ts` | 108-115 | `isVillageExcludedTerrain` | mapgen/villages.rs:119 `is_village_excluded_terrain` |  |
| `villages.ts` | 143-214 | `placeVillages` | mapgen/villages.rs:125 `place_villages` |  |

### M14 (28)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `range-hexes.ts` | 28-53 | `collectTerritoryHexKeysByOwner` | territory.rs:469 `collect_territory_hex_keys_by_owner` |  |
| `range-hexes.ts` | 62-76 | `parsedHexKeysOf` | nie dotyczy | pamięć podręczna webu; parsowanie klucza: territory.rs:137 `parse_hex_key` |
| `range-hexes.ts` | 79-98 | `collectCultureRangeHexKeys` | territory.rs:493 `collect_culture_range_hex_keys` |  |
| `range-hexes.ts` | 101-141 | `collectReligionRangeHexKeys` | territory.rs:523 `collect_religion_range_hex_keys` |  |
| `territory-work.ts` | 10-20 | `buildTerritoryNodesFromCities` | territory.rs:303 `build_territory_nodes_from_cities` |  |
| `territory-work.ts` | 26-34 | `isTerritoryHexOwnedBy` | territory.rs:311 `is_territory_hex_owned_by` |  |
| `territory-work.ts` | 37-53 | `makeTerritoryWorkableFilter` | territory.rs:324 `make_territory_workable_filter` |  |
| `territory-work.ts` | 62-66 | `cityCenterKeys` | territory.rs:340 `city_center_keys` |  |
| `territory-work.ts` | 84-99 | `isReczneKeyLegal` | territory.rs:346 `is_reczne_key_legal` |  |
| `territory-work.ts` | 113-160 | `reconcileWorkedTilesForOwner` | territory.rs:370 `reconcile_worked_tiles_for_owner` |  |
| `territory-work.ts` | 163-173 | `reconcileAllWorkedTiles` | territory.rs:416 `reconcile_all_worked_tiles` |  |
| `territory.ts` | 57-61 | `axialDistance` | terrain.rs:241 `axial_distance` |  |
| `territory.ts` | 89-93 | `cityTerritoryRadius` | terrain.rs:273 `city_territory_radius` | promienie 5 i 3 z terrain-improvements.json |
| `territory.ts` | 107-112 | `isInTerritory` | territory.rs:216 `is_in_territory` |  |
| `territory.ts` | 122-160 | `territoryOwnerAt` | territory.rs:229 `territory_owner_at` |  |
| `territory.ts` | 177-177 | `ownerIndexPack` | nie dotyczy | indeks wydajnościowy webu, wynik = territoryOwnerAt |
| `territory.ts` | 180-180 | `nodeKind` | nie dotyczy | indeks wydajnościowy webu |
| `territory.ts` | 183-217 | `nodesEntryFor` | nie dotyczy | indeks wydajnościowy webu |
| `territory.ts` | 223-226 | `territoryNodesContentId` | nie dotyczy | klucz pamięci podręcznej webu |
| `territory.ts` | 236-273 | `territoryOwnerIndex` | nie dotyczy | indeks wydajnościowy webu |
| `territory.ts` | 280-289 | `territoryOwnerLookup` | territory.rs:229 `territory_owner_at` | web: ten sam wynik przez indeks |
| `territory.ts` | 297-309 | `isPlayerTerritoryHex` | territory.rs:272 `is_player_territory_hex` |  |
| `wonder-placement.ts` | 28-30 | `hexAt` | wchłonięte | wchłonięte w wonder_placement.rs:66 (iteracja po liście heksów) |
| `wonder-placement.ts` | 32-35 | `isLandBuildable` | wonder_placement.rs:55 `is_land_buildable` |  |
| `wonder-placement.ts` | 37-50 | `isOccupied` | wonder_placement.rs:60 `is_occupied` |  |
| `wonder-placement.ts` | 53-81 | `listQualifyingWonderHexesForCity` | wonder_placement.rs:66 `list_qualifying_wonder_hexes_for_city` |  |
| `wonder-placement.ts` | 93-110 | `listQualifyingWonderHexesForOwner` | wonder_placement.rs:104 `list_qualifying_wonder_hexes_for_owner` |  |
| `wonder-placement.ts` | 116-119 | `pickWonderHexForCity` | wonder_placement.rs:132 `pick_wonder_hex_for_city` |  |

### M15 (4)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `improvement-build.ts` | 1745-1751 | `collectRoadKeys` | roads.rs:97 `collect_road_keys` |  |
| `road-movement.ts` | 59-61 | `isRoadImprovementKey` | roads.rs:40 `is_road_improvement_key` |  |
| `road-movement.ts` | 64-67 | `hexHasRoad` | roads.rs:46 `hex_has_road` |  |
| `road-movement.ts` | 73-84 | `applyRoadMovementModifier` | roads.rs:54 `apply_road_movement_modifier` |  |

### M16 (57)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `freshwater.ts` | 32-44 | `getRiverPathHexSet` | freshwater.rs:87 `river_path_hex_set` |  |
| `freshwater.ts` | 46-48 | `isWaterHex` | freshwater.rs:16 `is_water` |  |
| `freshwater.ts` | 54-108 | `getLakeHexSet` | freshwater.rs:22 `lake_hex_set` |  |
| `freshwater.ts` | 111-113 | `isLakeHex` | freshwater.rs:22 `lake_hex_set` | wchłonięte: przynależność do zbioru |
| `freshwater.ts` | 116-124 | `isLakeAdjacent` | freshwater.rs:110 `is_lake_adjacent` |  |
| `freshwater.ts` | 127-136 | `hasRiverWaterAccess` | freshwater.rs:124 `has_river_water_access` |  |
| `freshwater.ts` | 143-148 | `hasFreshwaterAccess` | freshwater.rs:143 `has_freshwater_access` |  |
| `freshwater.ts` | 157-167 | `isFreshwaterReservedHex` | freshwater.rs:149 `is_freshwater_reserved_hex` |  |
| `freshwater.ts` | 170-172 | `invalidateFreshwaterCache` | nie dotyczy | czyszczenie WeakMap webu |
| `improvement-build.ts` | 219-221 | `stripImprovementsWhenForestRemoved` | improvement_build.rs:295 `strip_improvements_when_forest_removed` |  |
| `improvement-build.ts` | 262-265 | `isLegacyFarmOnForestLayer` | improvement_build.rs:305 `is_legacy_farm_on_forest_layer` |  |
| `improvement-build.ts` | 268-274 | `stripLegacyFarmOnForest` | improvement_build.rs:313 `strip_legacy_farm_on_forest` |  |
| `improvement-build.ts` | 319-342 | `planLegacyFarmOnForestRemoval` | improvement_build.rs:352 `plan_legacy_farm_on_forest_removal` |  |
| `improvement-build.ts` | 354-368 | `removeLegacyFarmsOnForest` | improvement_build.rs:407 `remove_legacy_farms_on_forest` |  |
| `improvement-build.ts` | 394-397 | `isFarmBaseTerrain` | improvement_build.rs:429 `is_farm_base_terrain` |  |
| `improvement-build.ts` | 421-423 | `isStadninaBlockedOnForest` | improvement_build.rs:437 `is_stadnina_blocked_on_forest` |  |
| `improvement-build.ts` | 484-489 | `isImprovementBlockedOnForest` | improvement_build.rs:442 `is_improvement_blocked_on_forest` |  |
| `improvement-build.ts` | 504-508 | `getImprovementForestBlockHint` | improvement_build.rs:457 `get_improvement_forest_block_hint` |  |
| `improvement-build.ts` | 523-527 | `isOwceBaseTerrain` | improvement_build.rs:470 `is_owce_base_terrain` |  |
| `improvement-build.ts` | 585-612 | `improvementsReplacedByBuild` | improvement_build.rs:514 `improvements_replaced_by_build` |  |
| `improvement-build.ts` | 614-620 | `existingAfterSimulatedRemoval` | improvement_build.rs:549 `existing_after_simulated_removal` |  |
| `improvement-build.ts` | 627-669 | `computeImprovementBuildImpact` | improvement_build.rs:558 `compute_improvement_build_impact` |  |
| `improvement-build.ts` | 672-681 | `formatImprovementBuildImpactList` | improvement_build.rs:601 `format_improvement_build_impact_list` |  |
| `improvement-build.ts` | 727-729 | `isMineImprovementKey` | improvement_build.rs:619 `is_mine_improvement_key` |  |
| `improvement-build.ts` | 735-742 | `isImprovementVisibleInBuildPanel` | improvement_build.rs:857 `is_improvement_visible_in_build_panel` |  |
| `improvement-build.ts` | 745-750 | `isTarasyCiv` | improvement_build.rs:624 `is_tarasy_civ` |  |
| `improvement-build.ts` | 753-757 | `hasBlockingDepositForFarm` | improvement_build.rs:634 `has_blocking_deposit_for_farm` |  |
| `improvement-build.ts` | 760-764 | `hexHasRudaDeposit` | nie dotyczy | w pinie bez wołających |
| `improvement-build.ts` | 767-770 | `hexHasClayDeposit` | improvement_build.rs:639 `hex_has_clay_deposit` |  |
| `improvement-build.ts` | 773-777 | `hexHasDepositReserve` | improvement_build.rs:675 `hex_has_deposit_reserve` |  |
| `improvement-build.ts` | 780-815 | `depositAllowsPlayerImprovement` | improvement_build.rs:683 `deposit_allows_player_improvement` |  |
| `improvement-build.ts` | 818-848 | `canAddFoodLayer` | improvement_build.rs:707 `can_add_food_layer` |  |
| `improvement-build.ts` | 850-853 | `keysOnPlacedHex` | improvement_build.rs:1011 `keys_on_placed_hex` |  |
| `improvement-build.ts` | 855-869 | `getHexLayers` | improvement_build.rs:1156 `hex_layers` |  |
| `improvement-build.ts` | 871-873 | `isFoodKey` | improvement_build.rs:485 `is_food_layer_key` |  |
| `improvement-build.ts` | 875-890 | `buildPlacedImprovementsMap` | improvement_build.rs:1156 `hex_layers` | wchłonięte |
| `improvement-build.ts` | 892-898 | `hexNeighbors` | improvement_build.rs:1025 `hex_neighbors` |  |
| `improvement-build.ts` | 904-914 | `builtStudHexKeys` | BRAK |  |
| `improvement-build.ts` | 922-932 | `hasBuiltOwnStudNeighbor` | BRAK |  |
| `improvement-build.ts` | 934-940 | `buildRiverHexSet` | improvement_build.rs:1037 `Qualifier` | wchłonięte: pole river_hex_set |
| `improvement-build.ts` | 950-965 | `isHexNearRiver` | improvement_build.rs:1128 `is_river_adjacent` |  |
| `improvement-build.ts` | 969-972 | `readWorkCost` | improvement_build.rs:987 `read_work_cost` |  |
| `improvement-build.ts` | 981-983 | `hasAnimalDeposit` | improvement_build.rs:745 `has_animal_deposit` |  |
| `improvement-build.ts` | 985-987 | `hexZloze` | improvement_build.rs:152 `BuildHex` | wchłonięte: pole zloze |
| `improvement-build.ts` | 993-1009 | `roadAdjacencyOk` | improvement_build.rs:1097 `is_road_qualified` |  |
| `improvement-build.ts` | 1015-1026 | `roadBuildBlockReason` | improvement_build.rs:1192 `road_build_block_reason` |  |
| `improvement-build.ts` | 1028-1272 | `createQualifier` | improvement_build.rs:1037 `Qualifier` | reguły w qualifies; bez warunku sąsiedniej stadniny |
| `improvement-build.ts` | 1275-1281 | `buildImprovementQualifier` | improvement_build.rs:1051 `build_improvement_qualifier` |  |
| `improvement-build.ts` | 1287-1355 | `galleryTerrainEligible` | improvement_build.rs:1412 `gallery_terrain_eligible` |  |
| `improvement-build.ts` | 1358-1376 | `galleryComboEligible` | improvement_build.rs:1453 `gallery_combo_eligible` |  |
| `improvement-build.ts` | 1382-1398 | `galleryComboShowModel` | improvement_build.rs:1477 `gallery_combo_show_model` |  |
| `improvement-build.ts` | 1421-1466 | `scanForestPlacement` | improvement_build.rs:1515 `scan_forest_placement` |  |
| `improvement-build.ts` | 1473-1511 | `getForestBuildBlockReason` | improvement_build.rs:1583 `get_forest_build_block_reason` |  |
| `improvement-build.ts` | 1523-1548 | `buildCandidateHexKeys` | improvement_build.rs:1654 `create_improvement_build_api` | wchłonięte; margines stały 1 (4 używa tylko brakujący komunikat stadniny) |
| `improvement-build.ts` | 1551-1556 | `isHexInPlayerTerritoryForState` | improvement_build.rs:1084 `in_player_territory` |  |
| `improvement-build.ts` | 1563-1603 | `getStadninaBuildBlockReason` | BRAK |  |
| `improvement-build.ts` | 1613-1742 | `createImprovementBuildApi` | improvement_build.rs:1654 `create_improvement_build_api` | bez `listTypes` (1655-1685), sekcja 4 |

### M17 (4)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `mapSnapshot.ts` | 92-94 | `emptySparse` | map_snapshot.rs:196 `empty` |  |
| `mapSnapshot.ts` | 204-298 | `serializeMapForSave` | map_snapshot.rs:318 `serialize_map_for_save` |  |
| `mapSnapshot.ts` | 301-352 | `buildGameMapFromSnapshot` | map_snapshot.rs:463 `build_game_map_from_snapshot` |  |
| `mapSnapshot.ts` | 365-404 | `isValidMapSnapshot` | map_snapshot.rs:613 `is_valid_map_snapshot` |  |

### M18 (2)

| Plik | Linie | Funkcja | Port | Uwaga |
|---|---|---|---|---|
| `generator.ts` | 150-764 | `generateMap` | mapgen/generate.rs:765 `generate` |  |
| `generator.ts` | 837-851 | `generujSwiat` | playable_map_gen.rs:257 `session_generated_world` | losowanie seeda 0 w playable.rs |

## 6. Odtworzenie

Skrypty i dane leżą w `dyspozycje/autobot/runs/R-CLAUDE-D4-PLAN-P6-25-20261223/`:

```bash
python3 licz_linie.py <katalog pakietu typescript>   # zakresy, dodane i zmienione deklaracje, kontrole
python3 porty.py                                     # miejsce funkcji w porcie
python3 zrob_dokument.py                             # ten plik
python3 kontrola_losowa.py                           # losowe funkcje z dokumentu wobec git show pinu
```

Skrypt dopasowuje deklaracje po nazwie z drzewa składni TypeScript, a linie poza deklaracjami po treści. Ręczne są trzy pliki: `nowe-przypisania.json` (moduł nowych deklaracji), `porty-wyjatki.tsv` (odpowiedniki o innej nazwie) i `stany.json` (stan i dowód).
