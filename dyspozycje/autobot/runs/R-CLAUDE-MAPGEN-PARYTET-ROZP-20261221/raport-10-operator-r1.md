# ROZPOZNANIE R-CLAUDE-MAPGEN-PARYTET-ROZP-20261221 (tylko odczyt, runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-MAPGEN-PARYTET-ROZP-20261221
GOAL: rzetelny stan generatora map portu vs web (pin `07d2fbd72`) i plan A/B domknięcia
ZMIANY/COMMIT: tylko ten dokument (`dyspozycje/autobot/runs/R-CLAUDE-MAPGEN-PARYTET-ROZP-20261221/ROZPOZNANIE.md`); kod bez zmian
TESTY: nie uruchamiano cargo (zgodnie z dispatchem); pomiary = grep/git show/analiza statyczna (skrypt Python po nazwach funkcji, patrz sekcja 1)
BLOKADY: brak (incydent: wolne miejsce na dysku chwilowo 0 MB — NIE czyszczono cudzych plików; stan 1,4 GB wolnego, 99% zajętości)
RUNDY: 1/5
NASTĘPNY KROK: Evaluator; potem orkiestrator wpisuje tematy z sekcji 6 do kolejki (M07E2-A/B, M08-B, M18-A/B, SESJA-MAPA-A/B)
DEPLOY/PUSH: NIE WYKONANO

Baza: worktree `bfbd641f1` (dispatch) na `rust-port-wip/civ3-claude-20261220` @ `21f0926e0`. Web: `git show 07d2fbd72:gra/src/map/{gen-helpers,generator,villages,startScoring,...}.ts`. Wcześniejsze rozpoznanie `R-CLAUDE-MAPGEN-E1-ROZPOZNANIE-20261221/10-rozpoznanie.md` (D2/E1 po stronie stanu sesji) jest uzupełnieniem — tu skupiam się na generatorze i na tym, co jest podłączone.

## 0. Wniosek w sześciu zdaniach

1. Port zawiera wierne funkcje web dla ok. 94% top-levelowych funkcji `gen-helpers.ts`: z 448 funkcji 418 ma odpowiednik w Rust po nazwie (+3 pod inną nazwą), 4 to diagnostyka audytu pangei, 2 profilowanie czasu, 1 render-only (`climateZoneAt`) — **realnie brakuje 20 funkcji**: cały `generateRivers` i jego pomocnicze (M07E2, `gen-helpers.ts:10532-11928`, w tym łatanie suchych płatów) oraz `topUpRiverGridCoverage` (M08-B, `:11935-12222`).
2. Brakuje także orkiestracji: `mapgen/generate.rs` (M18, `generator.ts:100-761`) to 3-liniowy szkielet. To jedyne miejsce, które składa maski, ląd/morze, relief, wybrzeże, rzeki, las, złoża, starty i wioski w kolejności webu (ok. 70 wywołań w `generateMap`, `generator.ts:216-742`).
3. **Sesja nie używa żadnej z tych wiernych funkcji.** `PlayableGame::new` -> `generate_map_opts` (`map_generator.rs:389`) to osobny, uproszczony „rdzeń” (1362 linie): własne kopie masek/klasyfikacji/klimatu (równe webowi dla poziomu `medium`), potem `mark_coast_tiles` (1 pierścień płytkiego morza zamiast `thickenCoastAndSmoothInlets`/`applyCoastRing`/`finalizeCoastAndInlandWater`) i `add_core_rivers` (BFS od co 17. góry/wzgórza do wody, `river: bool`, bez ścieżek, krawędzi ani rodzajów rzek). Z `mapgen/` rdzeń importuje tylko `params` i `prims` (`map_generator.rs:12-14`).
4. Spoza rdzenia sesja używa z `mapgen/`: `params` (rozmiary, gęstości, domyślne), `cluster_compute`/`cluster_layout`/`cluster_mass`/`cluster_rivals` (plan klastrów i `find_best_player_start_hex`, `playable_map_gen.rs:30-36`, `playable.rs:14`, `playable/first_city.rs:27`) oraz `rivers_a::render_trim` + `terrain_class::HexRecord` w `map_view.rs:48-53` (tylko render istniejących heksów, nie generacja).
5. Nigdy nie wołane w produkcji (tylko testy `tests/p6_m0*`/`p6_m1*`): `landsea.rs`, `relief.rs`, `masks.rs`, `coverage.rs`, `deposits.rs`, `starts.rs` (`compute_start_positions`), `villages.rs` (`place_villages`), cała rodzina `rivers_b..e1`. `grep` po `place_villages|compute_start_positions|place_deposits|ensure_deposit_grid|generate_rivers|finalize_coast_and_inland|apply_relief_by_noise_rank|grow_mountain_ranges|reapply_forest_overlay` poza `mapgen/` i testami: 0 trafień.
6. Konsekwencja dla gracza: mapa sesji ma te same szumy co web, ale bez ok. 60 przebiegów ląd/morze/relief/wybrzeże, bez rzek webowych (ścieżki, krawędzie, rodzaje main/medium/short/tributary), bez złóż, bez wiosek neutralnych, bez `startPositions` z `computeStartPositions`, bez `reapplyForestOverlay` (las = flaga z progu szumu), bez gwarancji fair-play (siatki reliefu/lasu/złóż). To „ta sama rodzina map”, nie ta sama mapa: porównanie 1:1 z webem dla danego seeda jest dziś niemożliwe.

## 1. Pomiar PRZED = PO (rozpoznanie bez zmian kodu)

| Wielkość | Wartość | Jak zmierzono |
|---|---|---|
| top-level funkcje `gen-helpers.ts` (pin) | 448 | `grep -nE '^(export )?(async )?function'` |
| z odpowiednikiem w Rust po nazwie snake_case | 418 (93%) | indeks `fn` w `rust-port/engine/src/**` |
| bez odpowiednika po nazwie | 30 = 20 realnych braków + 3 pod inną nazwą (`valueNoise2D`, `mulberry32`, `riverPathHasSharpUTurn`) + 1 render-only + 4 diagnostyka + 2 profilowanie | ręczna weryfikacja każdej z 30 |
| z odnośnikiem w `engine/tests/*.rs` | 405 z 418 | grep słowa w testach (to NIE jest dowód równości wektorów; sam test wektorów z webem to osobny pomiar — NIE_ZMIERZONO per funkcja) |
| funkcje wołane z kodu produkcyjnego sesji (poza `mapgen/` i `#[cfg(test)]`) | 6 rdzeniowych + 4 render (`landRiverRenderPath`, `mediumRiverRenderPath`, `trimMediumRenderPathAtMain`, + prims) | analiza wywołań |
| linie `mapgen/*` | 21 961 (razem z `map_generator.rs` 1362) | `wc -l` |
| szkielety puste (3 linie): `coast.rs`, `generate.rs`, `rivers_e2.rs` | 3 | `wc -l`; `coast.rs` jest pusty NIEPOTRZEBNIE — funkcje `gen-helpers.ts:4375-5120` żyją w `landsea.rs` (do ewentualnego usunięcia/uzupełnienia wiersza w P6-25) |
| wolne miejsce na dysku w trakcie pracy | 0 MB -> 1,4 GB (99%) | `df`; narzędzie zgłosiło „Disk full”; nie usuwałem cudzych plików |

## 2. Tabela etapów `generateMap` (generator.ts) — web vs port vs przełączenie

Legenda: **T** = wołane przez `PlayableGame::new` (przez `generate_map_opts`), **N** = nie. „Port” = istniejąca funkcja wierna; „rdzeń” = uproszczona kopia w `map_generator.rs`.

| Etap web (generator.ts:linie) | Funkcje web | Port wierny (plik) | Sesja | Luka / uwagi |
|---|---|---|---|---|
| :150-215 prep: seed, `resolveWorldGenNumbers`, `resolveLandFraction`, `defaultShapeParams`, centra stref | `buildFiveZone…`, `buildPangeaBlobCenters`, `buildSixteenGridIslandCenters`, `assignContinentIndices`, `assignIslandGridIndices` | `masks.rs`, `params.rs`, `landsea.rs` (`assign_continent_indices`) | **T (kopia rdzenia)** | Rdzeń ma własne kopie (`build_continent_centers` `:558` itd.) z goldenami (tests `map_generator.rs`, `p6_m02/m03`). Odchylenie świadome: progi terenu liczone jako przesunięcie względem stałych bazowych 0.75/0.60/0.63 (`TerrainThresholds::from_density` `:369`), a web bierze `resolveWorldGenNumbers` wprost i dobiera bramki elewacji wg `reliefElevGates(mtnTh)` (`gen-helpers.ts:861`) — dla `medium` zgodne, dla `low/high` relief bramki rdzenia (0.22/0.35) różnią się od webowych (0.10/0.15 lub 0.22/0.35 wg progu). `size_norm.max(1.0)` (rdzeń) vs brak klampu (web) — bez efektu dla rozmiarów menu (>=76). |
| :216-285 przebieg 1: maska + klasyfikacja terenu | `landMask*`, `classifyTerrain`, `terrainCellBias` | `masks.rs`, `terrain_class.rs` | **T (kopia rdzenia)** | Jw. Rdzeń robi las inline (`forest_noise > próg`), web nie ma lasu w przebiegu 1 (`classifyTerrain` zwraca `Nakladka.Brak`, las dopiero `reapplyForestOverlay` `:628`). |
| :286-362 przebiegi 1a-1e: zamknięte morza, wysepki, udział lądu, relief po randze szumu | `removeSmallInlandWaterPools`, `trimEnclosedOceanOnly`, `finalizeCoastAndInlandWater`, `removeTinyLandIslands`, `applyLandFractionByContinent`, `applyMarginalLandZoneCaps`, `applyJaggedCoastNoise`, `rebalanceLandFraction*`, `reapplyLandTerrain`, `applyReliefByNoiseRank`, `purgeReliefValleyWater`, … | `landsea.rs` (62 fn), `relief.rs` (64 fn), `terrain_class.rs` | **N** | Całość niepodłączona. Udział lądu z suwaka działa tylko przez `generate_map_opts` (zmiana progów maski), nie przez `applyLandFractionByContinent` (zmierzone w E1-ROZPOZNANIE: 20% = domyślne dla Kontynentów/Wysp; Pangea 20% -> 5,3% lądu). |
| :363-482 przebiegi 3..3h-post: sanity, 3d udział lądu, 3e-pre, 3g fair-play relief, 3g-bis pasma, klimat, 3h-coast | `ensureReliefGridCoverage`, `growMountainRanges`, `applyClimateBandsToHexes`, `thickenCoastAndSmoothInlets`, `applyCoastRing`, `enforceTargetDryLandFraction`, `topUpPangeaLandFraction`, `ensurePangeaSingleContinent`, … | `relief.rs`, `landsea.rs` | **N** (klimat: kopia rdzenia) | j.w. Rdzeń: `apply_climate_bands` + `mark_coast_tiles` w miejsce wszystkich tych przebiegów. |
| :483-577 rzeki: `generateRivers`, `stripRiverMarksFromOpenSea`, `pruneRiversNotReachingRealSea`, `pruneOrphanRiverPaths`, `topUpRiverGridCoverage`, `ensureRiverOutlets`, `flattenFalseCoastalRiverNotches`, `refillMainRiverCoastMouthGapsOnMap` | rodzina rzek | `rivers_a..e1` (ok. 7,5 tys. linii); `rivers_d/prune.rs`, `checks.rs`, `coast_gap.rs`, `rivers_e1/place.rs` | **N** | **Brak `generateRivers` (M07E2) i `topUpRiverGridCoverage` (M08-B).** Reszta (A-E1) jest, ale bez wejścia: nie ma kto złożyć łańcucha. Rdzeń: `add_core_rivers` — zupełnie inny algorytm (BFS). |
| :578-616 relief-final: `capReliefClusterSizeSafetyNet`, `ensureReliefGridCoverage` | `relief.rs` | **N** | niepodłączone |
| :617-632 las: `reapplyForestOverlay`, `ensureForestGridCoverage` | `terrain_class.rs`, `coverage.rs` | **N** | las rdzenia = flaga z progu szumu, bez partycji per wyspa/strefa i bez gwarancji fair-play |
| :633-648 złoża: `placeDeposits`, `ensureDepositGridCoverage`, `stripDepositsFromWater` | `deposits.rs` (M08-A), `coverage.rs` (M08-C) | **N** | web ma złoża; rdzeń i stan sesji (`PlayableTile`) w ogóle nie niosą złóż |
| :649-654 `computeStartPositions` | `starts.rs` (M13-A) | **N** | Sesja używa `find_best_player_start_hex` (`startScoring.ts:102`, port w `cluster_mass.rs:2817`) dla gracza — zgodnie z `units/setup.ts:522`; `startPositions` webu (>=5 punktów) nie są liczone (używane m.in. do wykluczeń wiosek) |
| :655-690 wioski: `expectedStartCityCount`, `targetVillageHutCount`, `placeVillages` | `villages.rs` (M13-B) | **N** | brak wiosek na mapie sesji (`wioska` nie istnieje w stanie); `DEFAULT` ustawienie `villageRewardsEnabled:NOT_IMPLEMENTED` w `playable.rs:218` |
| :691-742 ziemia: bramki końcowe, `ensureRiverOutlets` x2, fair-play-final, `relocateForestHorses` | `landsea.rs`, `coverage.rs` | **N** | j.w. |
| `generujSwiat`, rozmiary, `menuLabelToDims` (:798-856) | — | `params.rs:254-273` | **T** | zgodne |

## 3. Zestawienie modułów `mapgen/*` (stan portu, bez „statusów z czatu”)

| Moduł | Web (zakres) | Linie Rust | Testy | Przełączone w sesji | Uwaga |
|---|---|---|---|---|---|
| `prims.rs` | helpers :57-244 | 633 | `p6_m01_prims`, `p6_m02` | T | wspólne z rdzeniem |
| `params.rs` | `newGameMapDefaults.ts`, `map-gen-params` | 1522 | `p6_m01_params_shape`, `p6_m02_*` | T (część: dims, gęstości, domyślne) | `resolve_world_gen_numbers` `:1029` i `resolve_river_map_params` `:784` NIE używane w generacji |
| `masks.rs` (M03) | :268-1334 | 1502 | `p6_m03_*` | N (rdzeń ma kopie) | duplikat logiki — przy M18 wybrać `masks.rs` i usunąć kopie z `map_generator.rs` |
| `terrain_class.rs` (M04) | :233-3332 | 1231 | `p6_m04_*` | N (poza `HexRecord` w render) | |
| `relief.rs` (M05A/B) | :1411-2965 | 2525 | `p6_m05a/b_*` | N | |
| `landsea.rs` (M06A/B) | :152-5229 (+ :4375-5120 zamiast `coast.rs`) | 2772 | `p6_m06a*`, `p6_m06b*` | N | `coast.rs` szkielet zbędny |
| `rivers_a` (P4-1B/M07A) | :5271-6208 | 535 + 5 plików | `p6_m07a_*`, `p4_1b_river_trim` | T-render (`render_trim`, `landRiverRenderPath`, `mediumRiverRenderPath`) | generacja N |
| `rivers_b` (M07B) | :6081-7249 | 11 plików | `p6_m07b*` | N | |
| `rivers_c` (M07C A+B) | :7250-8484 | 6 plików | `p6_m07c_a/b` | N | M07C-A i B **zrobione w kodzie** (obie połowy: `path/perp/wrap/medium/trib_trace/tributary`) |
| `rivers_d` (M07D) | :8485-9400 + coast_gap | 246 + 4 pliki | `p6_m07d_*` | N | zrobione |
| `rivers_e1` (M07E1) | :9955-10495 | 117 + 4 pliki | `p6_m07e1_*` (3490 wektorów web) | N | zrobione |
| `rivers_e2.rs` (M07E2) | :10532-11928 | 3 | — | N | **BRAK** |
| `deposits.rs` (M08-A) | :12224-12457 | 703 | `p6_m08_a`, `p6_m02_deposit_river` | N | `placeDeposits`, `forceDepositOnHex` bez własnego wektora (wg nazw w testach) |
| `coverage.rs` (M08-C) | :12479-12680 | 310 | `p6_m08_c*` | N | zrobione |
| M08-B `topUpRiverGridCoverage` | :11935-12222 | — | — | N | **BRAK** (ma wejść do `rivers_e2.rs` lub nowego pliku) |
| `starts.rs` (M13-A) | :12705-12771 | 143 | `p6_m13_a` | N | zrobione; nie wołane |
| `villages.rs` (M13-B) | `villages.ts` | 213 | `p6_m13_b*` | N | zrobione; nie wołane |
| `cluster_*` (M09-M12) | `clusters.ts`, `cluster-spawn.ts`, `startScoring.ts` | 7874 | `p6_m09..m12`, `p6_1c_*` | **T** (plan klastrów, `find_best_player_start_hex`) | to jedyny wierny kawałek na ścieżce sesji; **uwaga:** operuje na `GeneratedMap` rdzenia (nie na `HexRecord`), więc po M18 trzeba zdecydować, które pole terenu czyta |
| `generate.rs` (M18) | `generator.ts:100-761` | 3 | — | N | **BRAK** |

Zadania z rejestru (zweryfikowane w kodzie, nie w czacie): M07C-A/B, M07D-A/B, M07E1-A/B, M08-A, M08-C, M13-A, M13-B są ZROBIONE w kodzie (tabela wyżej) — brak zadania zrobionego tylko „na papierze”. Q53 MAPGEN-D2 (rzeki/złoża w stanie): NIE zrobione (`PlayableTile` = {position, terrain(4), passable}). Q54 E1 (8 terenów): NIE zrobione (`PlayableTerrain` = 4 warianty); rdzeń `GeneratedMap` ma 8 terenów + `forest` — stratne jest tylko `playable_terrain_of` (`playable_map_gen.rs:264-273`). Q65 M07C..M18: M07C-M07E1 i M08-A/C zrobione, M07E2, M08-B i M18 brak. Q68 M08-B: brak. Q69 M07E2: brak. MAPGEN-A/B/C/D1-B: zrobione (`generate_map_opts` w sesji, rysowanie, `find_best_player_start_hex`, `GenOpts`).

## 4. Ryzyka i NIE_ZMIERZONO

- NIE_ZMIERZONO: zgodność wektorów każdej z 418 funkcji z webem (zmierzone tylko: istnieje test odwołujący się do nazwy). Zakładam, że FC poprzednich tematów (PASS/PASS-WITH-NOTES) sprawdził wektory.
- NIE_ZMIERZONO: czas `generateMap` w Rust dla 168×120 / 672×476 po złożeniu (web ma kilkadziesiąt przebiegów; budżety rzek `riverTraceBudgetForSeaDist` ok.).
- Ryzyko M18: wspólny strumień `rand()` — `growMountainRanges`, `generateRivers`, `ensureForestGridCoverage`, `ensureDepositGridCoverage` konsumują ten sam `rand` w ustalonej kolejności (`generator.ts:419,500,629,643`); port musi przekazywać JEDEN `Mulberry32` (nie kopie), inaczej rozjazd po pierwszym wywołaniu.
- Ryzyko adaptera: port ma dwa modele danych — `GeneratedMap { tiles: Vec<HexTile> }` (rdzeń, klastry) i `HexRecord` (`HashMap`-podobny z zachowaniem kolejności wstawiania, moduły wierne). M18 musi je przejść w obie strony; kolejność kluczy jest znacząca (`computeStartPositions` sortuje klucze liczbowo, ale inne funkcje iterują po kolejności wstawiania jak JS `Object.keys`).
- Skutek dla sejwów i goldenów: przełączenie zmienia KAŻDĄ mapę (seed -> inny układ). Zmieniają się golden `map_generator.rs`, `playable_map_generation.rs`, `playable_mapgen_d1b.rs`, `p6_1c_start_cluster`, `p6_1_first_player_city`, harness newgame. Sejwy zawierają tylko `PlayableMap` (nie seed->mapa) — wg E1-ROZPOZNANIE §3.3 stare sejwy nadal się wczytają; `regenerate_session_generated_map` (`first_city.rs:112`) przy starym sejwie wygeneruje inną mapę niż zapisana — wymaga decyzji (po E1 stan niesie pełny teren, więc regeneracja staje się zbędna).
- Duplikacja logiki masek/klasyfikacji w `map_generator.rs` vs `masks.rs`/`terrain_class.rs` — do usunięcia po M18 (osobny, mały temat sprzątający, bez zmiany wyników po przełączeniu).
- Wydajność `HexRecord`: `entries: Vec<(String, TerrainHex)>` + `HashMap<String, usize>` — klucze `String` "q,r" dla 20-80 tys. heksów (168×120 = 20 160; Ogromny 336×238 ≈ 80 tys.); może dominować czas; do pomiaru w M18-A (nie zgadywać).

## 5. Zależności

```
M07E2-A -> M07E2-B -> M08-B ----\
                                 > M18-B -> SESJA-MAPA-A -> SESJA-MAPA-B(+D2/E1 po stronie stanu)
M18-A (przebiegi 1..3h-coast) --/
E1-A -> E1-B (stan: 8 terenów + forest; niezależne od generatora)
D2-A (stan: rzeki/złoża/wioski) niezależne od generatora, wymaga E1-A tylko dla `playable.rs`
```
M07E2 i M18-A mają rozłączne pliki (`rivers_e2.rs` vs `generate.rs`), więc mogą iść równolegle (limit: 3D po jednym naraz nie dotyczy mapgen). M18-B zależy od M07E2-B i M08-B (wołają `generate_rivers` i `top_up_river_grid_coverage`).

## 6. Plan tematów A/B (rekomendacja, kolejność wykonania)

Model: programowanie wokół 3D = SONNET (Operator/Obrona/Evaluator/FC), jak w zasadzie modeli. Każdy temat dwuczęściowy, jedna część naraz.

| # | Temat | Zakres (web) | Allowlista (pliki) | Zależy od | Kryterium końca |
|---|---|---|---|---|---|
| 1 | **MAPGEN-M07E2-A** | pomocnicze suchych płatów i łączenia: `bfsLowlandRiverPath` :10532, `tryForceCellRiverConnection` :10581, `isDryLandWithoutRiver` :10674, `isDryLowlandPatchHex` :10679, `maxDryLowlandPatchSize` :10686, `tryDrainDryPatchFromRelief` :10716, `tryForceRiverThroughDryPatch` :10787, `fillDryLowlandPatches` :10834, `enforceMaxDryLowlandPatches` :10895, `findAllOversizedDryLandPatches` :10923, `findLargestDryLowlandPatch` :10953 | `mapgen/rivers_e2.rs` (+ podkatalog `rivers_e2/`), `tests/p6_m07e2_a*`, wektory web | M07E1 (zrobione) | wektory web (ten sam seed/mapa wejściowa -> identyczne `hexes` i zużycie `rand`) |
| 2 | **MAPGEN-M07E2-B** | `enforceHardRiverGridStarts` :10981, `listUnfilledRiverGridCells` :11148, `ensureRiverGridAndProximity` :11172, `bootstrapMainRiversFromCoast` :11271, `generatePhase1MainRivers` :11362, `generatePhase3ShortRivers` :11498, `ensureMassRiverGridCoverage` :11547, **`generateRivers` :11683-11928** | `mapgen/rivers_e2*`, `tests/p6_m07e2_b*` | #1 | `generate_rivers` na pełnej mapie = web (ścieżki, rodzaje, `rand`) |
| 3 | **MAPGEN-M08-B** | `topUpRiverGridCoverage` :11935-12222 | `mapgen/rivers_e2/topup.rs` lub `rivers_d/grid.rs` (zdecydować wg zależności), testy | #2 | wektory web |
| 4 | **MAPGEN-M18-A** | `generate.rs`: adapter `GeneratedMap`<->`HexRecord`, przebiegi `generator.ts:150-482` (prep, 1..3h-coast), JEDEN `Mulberry32`, `terrain_scratch`, typy świata | `mapgen/generate.rs`, `mapgen/types.rs`, testy `p6_m18_a*` (porównanie `hexes` po 3h-coast z webem dla 4 typów × 2 seedów) | niezależne od #1-3 | etap pośredni = web; **bez przełączenia sesji** (feature-flag w teście) |
| 5 | **MAPGEN-M18-B** | `generator.ts:483-742`: rzeki, flatten, relief-final, las, złoża, `computeStartPositions`, wioski, bramki końcowe, `relocateForestHorses`; wynik `GeneratedWorld { hexes, river_paths, river_path_kinds, start_positions, villages }` | `mapgen/generate.rs`, testy `p6_m18_b*` (pełna mapa vs web, 168×120, 4 typy) | #2, #3, #4 | pełna mapa = web (hash `hexes`) dla 4 typów × 2 seedów |
| 6 | **SESJA-MAPA-A** | podłączenie: `playable_map_gen.rs` woła `generate` zamiast `generate_map_opts`; `GeneratedMap` rozszerzony o rzeki/złoża/wioski (adapter z `GeneratedWorld`); klastry/`find_best_player_start_hex` czytają nowy teren; golden-y przepisane; usunięcie duplikatów masek/klasyfikacji z `map_generator.rs` | `playable_map_gen.rs`, `map_generator.rs`, `playable/first_city.rs`, testy | #5 + SESJA-AI-C-A zintegrowane | mapa sesji = web (poza modelem 4 terenów) |
| 7 | **E1-A/B** (Q54) | patrz E1-ROZPOZNANIE §5 | `playable.rs`, DTO | SESJA-AI-C-A | 8 terenów + `forest` w stanie |
| 8 | **D2-A/B** (Q53) | rzeki/złoża/wioski w `PlayableTile`, sejw, DTO, render | `playable.rs`, `render_frame.rs`, `playable_movement.rs`, front | #6, #7 | gra widzi rzeki/złoża z wiernej generacji |
| 9 | **MAPGEN-SPRZATANIE** | usunięcie `coast.rs`, zbędnych kopii w `map_generator.rs`, aktualizacja tabeli P6-25 (Q112) | `mapgen/mod.rs`, `map_generator.rs`, `dyspozycje/rust-port/*` | #6 | brak martwego kodu |

Uwagi do podziału: #4 można ruszyć NATYCHMIAST równolegle z #1 (rozłączne pliki, nie wymaga rzek). #5 jest największy (ok. 260 linii web orkiestracji + 700 linii rzek-wejście); jeśli Operator nie zmieści się w jednej rundzie — rozbić na B1 (`:483-616`, rzeki+relief-final) i B2 (`:617-742`, las/złoża/starty/wioski/bramki).

## 7. Decyzje do właściciela (ABC, jeśli orkiestrator uzna za potrzebne)

Brak decyzji produktowych wymaganych dla M07E2/M08-B/M18 (zasada 9/11: parytet z webem, bez pytań). Do rozstrzygnięcia przez orkiestratora w dispatchu SESJA-MAPA-A (decyzja techniczna, wpis do `REJESTR-RUST.md`): co z istniejącymi sejwami po zmianie generatora — rekomendacja: sejw niesie pełny stan (po E1), więc regeneracja z seeda przy wczytaniu jest niepotrzebna; stare sejwy z `regenerate_session_generated_map` zachować na ścieżce migracji tylko do wersji, w której pole terenu jest niepełne.

## 8. Dodatek A — tabela funkcja web -> port (wszystkie 448 funkcji `gen-helpers.ts`)

Kolumny: `sesja` = T/N wg sekcji 0; `testy` = liczba plików `engine/tests/*.rs` z odwołaniem do nazwy (nie dowód wektorów). Funkcje w `prims.rs` oznaczone „T (prims…)” są używane przez kod produkcyjny, ale nie każda przez rdzeń generatora. Kilka trafień po nazwie w innych plikach niż `mapgen/` (np. `buildSeaDistanceField` -> `cluster_compute.rs`) to prywatne kopie w klastrach, nie port generatora — dla nich wierny port jest w `rivers_a/fields.rs`.

| web (gen-helpers.ts:linia) | funkcja | port (plik:linia) | sesja | testy (pliki tests/) | luka |
|---|---|---|---|---|---|
| 57 | `mulberry32` | port: map_generator.rs `Mulberry32` (struct) + prims.rs:48 `mulberry32_unit` (T) | - | - | - |
| 72 | `buildPermTable` | `mapgen/prims.rs:57` | T (rdzeń `generate_map_opts`) | 5 |  |
| 83 | `cosLerp` | `mapgen/prims.rs:70` | T (rdzeń `generate_map_opts`) | 1 |  |
| 89 | `valueNoise2D` | port istnieje pod inną nazwą: mapgen/prims.rs:278 `value_noise_2d` (T: używane przez generate_map_opts) | - | - | - |
| 109 | `fbm` | `mapgen/prims.rs:300` | T (rdzeń `generate_map_opts`) | 1 |  |
| 135 | `hexDistanceAxial` | `mapgen/prims.rs:319` | T (rdzeń `generate_map_opts`) | 2 |  |
| 152 | `isWaterTerrainLocal` | `mapgen/landsea.rs:53` | N | 5 | brak luki w porcie; niepodłączone |
| 157 | `hexKey` | `mapgen/prims.rs:332` | T (prims; współdzielone) | 18 |  |
| 193 | `climateBandAt` | `map_generator.rs:891` | T (rdzeń `generate_map_opts`) | 2 |  |
| 216 | `climateZoneAt` | BRAK; konsument webu to tylko render (mapRenderStyle.ts:777, dżungla) - niepotrzebne w generatorze | - | - | - |
| 223 | `isPolarClimateBand` | `mapgen/prims.rs:341` | T (prims; współdzielone) | 1 |  |
| 228 | `latitudinalOceanBufferRows` | `mapgen/prims.rs:351` | T (prims; współdzielone) | 3 |  |
| 233 | `isInLatitudinalOceanBuffer` | `mapgen/terrain_class.rs:465` | N | 1 | brak luki w porcie; niepodłączone |
| 238 | `climateForestThreshold` | `mapgen/prims.rs:397` | T (prims; współdzielone) | 1 |  |
| 244 | `canAssignClimateDesert` | `mapgen/prims.rs:410` | T (prims; współdzielone) | 1 |  |
| 268 | `defaultShapeParams` | `mapgen/masks.rs:813` | N | 2 | brak luki w porcie; niepodłączone |
| 284 | `landMaskAt` | `mapgen/masks.rs:830` | N | 1 | brak luki w porcie; niepodłączone |
| 324 | `continentCenterCount` | `mapgen/masks.rs:868` | N | 2 | brak luki w porcie; niepodłączone |
| 334 | `buildContinentCenters` | `map_generator.rs:558` | T (rdzeń `generate_map_opts`) | 1 |  |
| 399 | `buildFiveZoneContinentCenters` | `mapgen/masks.rs:974` | N | 2 | brak luki w porcie; niepodłączone |
| 426 | `nearestContinentZoneIndex` | `mapgen/masks.rs:1007` | N | 1 | brak luki w porcie; niepodłączone |
| 444 | `secondNearestContinentDist` | `mapgen/masks.rs:1022` | N | 1 | brak luki w porcie; niepodłączone |
| 460 | `landMaskKontynenty` | `mapgen/masks.rs:1051` | N | 2 | brak luki w porcie; niepodłączone |
| 499 | `mapIsotropicFromCenter` | `mapgen/masks.rs:1094` | N | 1 | brak luki w porcie; niepodłączone |
| 513 | `normToIsotropic` | `mapgen/masks.rs:1103` | N | 1 | brak luki w porcie; niepodłączone |
| 543 | `pangeaLandT` | `mapgen/masks.rs:1129` | N | 2 | brak luki w porcie; niepodłączone |
| 553 | `pangeaLandLayoutParams` | `mapgen/masks.rs:1135` | N | 2 | brak luki w porcie; niepodłączone |
| 584 | `buildPangeaBlobCenters` | `mapgen/masks.rs:1195` | N | 2 | brak luki w porcie; niepodłączone |
| 630 | `pangeaBlobScore` | `mapgen/masks.rs:1245` | N | 1 | brak luki w porcie; niepodłączone |
| 656 | `landMaskPangea` | `mapgen/masks.rs:1286` | N | 1 | brak luki w porcie; niepodłączone |
| 693 | `buildSixteenGridIslandCenters` | `mapgen/masks.rs:1348` | N | 2 | brak luki w porcie; niepodłączone |
| 727 | `islandGridCellIndex` | `mapgen/masks.rs:1394` | N | 1 | brak luki w porcie; niepodłączone |
| 735 | `assignIslandGridIndices` | `mapgen/masks.rs:1403` | N | 1 | brak luki w porcie; niepodłączone |
| 753 | `landMaskWyspy` | `mapgen/masks.rs:1415` | N | 1 | brak luki w porcie; niepodłączone |
| 812 | `landMaskZiemia` | `mapgen/masks.rs:1487` | N | 1 | brak luki w porcie; niepodłączone |
| 861 | `reliefElevGates` | `mapgen/terrain_class.rs:484` | N | 1 | brak luki w porcie; niepodłączone |
| 889 | `terenCoverageCellSize` | `mapgen/terrain_class.rs:496` | N | 1 | brak luki w porcie; niepodłączone |
| 899 | `hashInt3` | `map_generator.rs:986` | T (rdzeń `generate_map_opts`) | 2 |  |
| 911 | `terrainCellBias` | `map_generator.rs:980` | T (rdzeń `generate_map_opts`) | 1 |  |
| 917 | `terrainRownLakaJitter` | `mapgen/terrain_class.rs:524` | N | 1 | brak luki w porcie; niepodłączone |
| 923 | `classifyTerrain` | `map_generator.rs:943` | T (rdzeń `generate_map_opts`) | 1 |  |
| 973 | `classifyTerrainFlat` | `mapgen/terrain_class.rs:595` | N | 1 | brak luki w porcie; niepodłączone |
| 1012 | `reapplyForestOverlay` | `mapgen/terrain_class.rs:643` | N | 1 | brak luki w porcie; niepodłączone |
| 1109 | `reapplyLandTerrain` | `mapgen/terrain_class.rs:781` | N | 1 | brak luki w porcie; niepodłączone |
| 1172 | `reliefLandFractions` | `mapgen/terrain_class.rs:868` | N | 1 | brak luki w porcie; niepodłączone |
| 1183 | `mapBorderWidth` | `mapgen/masks.rs:741` | N | 2 | brak luki w porcie; niepodłączone |
| 1191 | `marginLandCapForBorderDistance` | `mapgen/masks.rs:753` | N | 3 | brak luki w porcie; niepodłączone |
| 1198 | `marginScatterScore` | `mapgen/terrain_class.rs:926` | N | 1 | brak luki w porcie; niepodłączone |
| 1204 | `countLandNeighborsInSet` | `mapgen/terrain_class.rs:937` | N | 1 | brak luki w porcie; niepodłączone |
| 1213 | `keysAtBorderDistance` | `mapgen/terrain_class.rs:951` | N | 1 | brak luki w porcie; niepodłączone |
| 1233 | `applyMarginalLandZoneCaps` | `mapgen/terrain_class.rs:982` | N | 1 | brak luki w porcie; niepodłączone |
| 1287 | `isInMapMarginZone` | `mapgen/terrain_class.rs:1084` | N | 1 | brak luki w porcie; niepodłączone |
| 1294 | `landMaskBorderFade` | `map_generator.rs:670` | T (rdzeń `generate_map_opts`) | 4 |  |
| 1303 | `mapCenterRadialBias` | `mapgen/terrain_class.rs:1107` | N | 1 | brak luki w porcie; niepodłączone |
| 1313 | `mapEdgeRectFade` | `mapgen/masks.rs:775` | N | 3 | brak luki w porcie; niepodłączone |
| 1326 | `mapCenterDistanceNorm` | `mapgen/terrain_class.rs:1144` | N | 1 | brak luki w porcie; niepodłączone |
| 1334 | `hexBorderDistance` | `mapgen/masks.rs:746` | N | 2 | brak luki w porcie; niepodłączone |
| 1338 | `isInMapBorder` | `mapgen/terrain_class.rs:1158` | N | 1 | brak luki w porcie; niepodłączone |
| 1344 | `isReliefCandidateHex` | `mapgen/terrain_class.rs:1164` | N | 1 | brak luki w porcie; niepodłączone |
| 1357 | `countMapBorderHexes` | `mapgen/terrain_class.rs:1172` | N | 1 | brak luki w porcie; niepodłączone |
| 1369 | `findLandInMapBorder` | `mapgen/terrain_class.rs:1187` | N | 1 | brak luki w porcie; niepodłączone |
| 1388 | `enforceMapBorderOcean` | `mapgen/terrain_class.rs:1207` | N | 1 | brak luki w porcie; niepodłączone |
| 1411 | `groupLandMassKeys` | `mapgen/relief.rs:196` | N | 1 | brak luki w porcie; niepodłączone |
| 1440 | `computeLandMassCentroid` | `mapgen/relief.rs:236` | N | 4 | brak luki w porcie; niepodłączone |
| 1472 | `continentCenterSquare` | `mapgen/relief.rs:294` | N | 11 | brak luki w porcie; niepodłączone |
| 1540 | `hexDistanceToCenterSquare` | `mapgen/relief.rs:380` | N | 1 | brak luki w porcie; niepodłączone |
| 1555 | `isForestEligibleTerrain` | `mapgen/relief.rs:407` | N | 2 | brak luki w porcie; niepodłączone |
| 1565 | `landPartitionKeysForDistribution` | `mapgen/relief.rs:419` | N | 2 | brak luki w porcie; niepodłączone |
| 1607 | `applyReliefToLandKeys` | `mapgen/relief.rs:522` | N | 1 | brak luki w porcie; niepodłączone |
| 1620 | `reliefBonusCapMountain` | `mapgen/relief.rs:461` | N | 1 | brak luki w porcie; niepodłączone |
| 1625 | `reliefBonusCapHighland` | `mapgen/relief.rs:467` | N | 1 | brak luki w porcie; niepodłączone |
| 1636 | `reliefSpreadCapMountain` | `mapgen/relief.rs:506` | N | 1 | brak luki w porcie; niepodłączone |
| 1641 | `reliefSpreadCapHighland` | `mapgen/relief.rs:512` | N | 1 | brak luki w porcie; niepodłączone |
| 1646 | `applyIronMountainsToLandKeys` | `mapgen/relief.rs:569` | N | 1 | brak luki w porcie; niepodłączone |
| 1685 | `applyCopperHighlandsToLandKeys` | `mapgen/relief.rs:612` | N | 1 | brak luki w porcie; niepodłączone |
| 1724 | `pickSpreadReliefKeys` | `mapgen/relief.rs:658` | N | 1 | brak luki w porcie; niepodłączone |
| 1750 | `applyReliefByNoiseRank` | `mapgen/relief.rs:694` | N | 1 | brak luki w porcie; niepodłączone |
| 1782 | `minMountainsIronCell` | `mapgen/relief.rs:733` | N | 1 | brak luki w porcie; niepodłączone |
| 1786 | `minHighlandsCopperCell` | `mapgen/relief.rs:738` | N | 1 | brak luki w porcie; niepodłączone |
| 1799 | `waterCoverageCellSize` | `mapgen/relief.rs:753` | N | 1 | brak luki w porcie; niepodłączone |
| 1809 | `ironCoverageCellSize` | `mapgen/relief.rs:758` | N | 1 | brak luki w porcie; niepodłączone |
| 1819 | `copperCoverageCellSize` | `mapgen/relief.rs:763` | N | 1 | brak luki w porcie; niepodłączone |
| 1828 | `reliefCoverageCellSize` | `mapgen/relief.rs:768` | N | 1 | brak luki w porcie; niepodłączone |
| 1833 | `fairPlayResourceCellSize` | `mapgen/relief.rs:773` | N | 2 | brak luki w porcie; niepodłączone |
| 1838 | `forestCoverageCellSize` | `mapgen/relief.rs:778` | N | 3 | brak luki w porcie; niepodłączone |
| 1844 | `minLandHexesForFairPlayCell` | `mapgen/relief.rs:783` | N | 2 | brak luki w porcie; niepodłączone |
| 1848 | `minLandHexesForReliefCell` | `mapgen/relief.rs:788` | N | 1 | brak luki w porcie; niepodłączone |
| 1852 | `countMountainsInCell` | `mapgen/relief.rs:801` | N | 1 | brak luki w porcie; niepodłączone |
| 1863 | `countHighlandsInCell` | `mapgen/relief.rs:809` | N | 1 | brak luki w porcie; niepodłączone |
| 1874 | `cellHasMountain` | `mapgen/relief.rs:817` | N | 1 | brak luki w porcie; niepodłączone |
| 1881 | `cellHasHighland` | `mapgen/relief.rs:822` | N | 1 | brak luki w porcie; niepodłączone |
| 1889 | `cellHasIronPackage` | `mapgen/relief.rs:827` | N | 1 | brak luki w porcie; niepodłączone |
| 1898 | `cellHasCopperPackage` | `mapgen/relief.rs:836` | N | 1 | brak luki w porcie; niepodłączone |
| 1907 | `cellHasReliefPackage` | `mapgen/relief.rs:845` | N | 1 | brak luki w porcie; niepodłączone |
| 1920 | `eligibleReliefLandCount` | `mapgen/relief.rs:851` | N | 1 | brak luki w porcie; niepodłączone |
| 1930 | `eligibleDepositLandCount` | `mapgen/relief.rs:858` | N | 1 | brak luki w porcie; niepodłączone |
| 1938 | `cellCanHostDepositPackage` | `mapgen/relief.rs:863` | N | 1 | brak luki w porcie; niepodłączone |
| 1950 | `eligibleForestLandCount` | `mapgen/relief.rs:876` | N | 1 | brak luki w porcie; niepodłączone |
| 1962 | `ironGridCoverageRatio` | `mapgen/relief.rs:915` | N | 1 | brak luki w porcie; niepodłączone |
| 1980 | `copperGridCoverageRatio` | `mapgen/relief.rs:927` | N | 1 | brak luki w porcie; niepodłączone |
| 1999 | `reliefGridCoverageRatio` | `mapgen/relief.rs:940` | N | 1 | brak luki w porcie; niepodłączone |
| 2011 | `assertReliefGridCoverage` | `mapgen/relief.rs:962` | N | 1 | brak luki w porcie; niepodłączone |
| 2024 | `pickReliefForceHex` | `mapgen/relief.rs:999` | N | 1 | brak luki w porcie; niepodłączone |
| 2066 | `forceReliefTypeInCell` | `mapgen/relief.rs:1069` | N | 1 | brak luki w porcie; niepodłączone |
| 2122 | `forceIronMountainsInCell` | `mapgen/relief.rs:1166` | N | 1 | brak luki w porcie; niepodłączone |
| 2136 | `forceCopperHighlandsInCell` | `mapgen/relief.rs:1189` | N | 1 | brak luki w porcie; niepodłączone |
| 2151 | `forceReliefInCell` | `mapgen/relief.rs:1212` | N | 1 | brak luki w porcie; niepodłączone |
| 2192 | `isDepositProtectedFromOverflowCap` | `mapgen/relief.rs:1251` | N | 1 | brak luki w porcie; niepodłączone |
| 2196 | `capMountainOverflowInCell` | `mapgen/relief.rs:1313` | N | 1 | brak luki w porcie; niepodłączone |
| 2233 | `capHighlandOverflowInCell` | `mapgen/relief.rs:1336` | N | 1 | brak luki w porcie; niepodłączone |
| 2270 | `capIronCellReliefSpread` | `mapgen/relief.rs:1358` | N | 1 | brak luki w porcie; niepodłączone |
| 2286 | `capReliefOverflowInCell` | `mapgen/relief.rs:1378` | N | 1 | brak luki w porcie; niepodłączone |
| 2296 | `ensureMassIronGridCoverage` | `mapgen/relief.rs:1477` | N | 1 | brak luki w porcie; niepodłączone |
| 2331 | `ensureMassCopperGridCoverage` | `mapgen/relief.rs:1502` | N | 1 | brak luki w porcie; niepodłączone |
| 2371 | `ensureReliefGridCoverage` | `mapgen/relief.rs:2139` | N | 1 | brak luki w porcie; niepodłączone |
| 2492 | `findSameTerrainClusters` | `mapgen/relief.rs:1667` | N | 1 | brak luki w porcie; niepodłączone |
| 2522 | `connectedComponentsWithin` | `mapgen/relief.rs:1703` | N | 1 | brak luki w porcie; niepodłączone |
| 2562 | `capMountainRangeClusterSize` | `mapgen/relief.rs:1734` | N | 1 | brak luki w porcie; niepodłączone |
| 2618 | `capReliefClusterSizeSafetyNet` | `mapgen/relief.rs:1786` | N | 1 | brak luki w porcie; niepodłączone |
| 2631 | `mountainRangeSeedCandidates` | `mapgen/relief.rs:1797` | N | 1 | brak luki w porcie; niepodłączone |
| 2657 | `walkMountainRange` | `mapgen/relief.rs:1828` | N | 1 | brak luki w porcie; niepodłączone |
| 2699 | `bfsExpandExclusion` | `mapgen/relief.rs:1872` | N | 1 | brak luki w porcie; niepodłączone |
| 2738 | `isExcludedForRegrow` | `mapgen/relief.rs:1906` | N | 1 | brak luki w porcie; niepodłączone |
| 2757 | `walkMountainRangeAvoiding` | `mapgen/relief.rs:1926` | N | 1 | brak luki w porcie; niepodłączone |
| 2830 | `regrowLostMountainClusters` | `mapgen/relief.rs:1979` | N | 1 | brak luki w porcie; niepodłączone |
| 2965 | `growMountainRanges` | `mapgen/relief.rs:2245` | N | 1 | brak luki w porcie; niepodłączone |
| 3186 | `assignContinentIndices` | `mapgen/landsea.rs:867` | N | 1 | brak luki w porcie; niepodłączone |
| 3202 | `parseHexKey` | `mapgen/terrain_class.rs:232` | N (kolizja nazwy z innym `parse_hex_key`) | 1 |  |
| 3207 | `sortLandKeysForErosion` | `mapgen/landsea.rs:895` | N | 3 | brak luki w porcie; niepodłączone |
| 3234 | `isLandTerrain` | `mapgen/landsea.rs:64` | N | 1 | brak luki w porcie; niepodłączone |
| 3249 | `isLandOrCoast` | `mapgen/landsea.rs:72` | N | 1 | brak luki w porcie; niepodłączone |
| 3254 | `defaultLandFractionForTyp` | `mapgen/landsea.rs:82` | N | 1 | brak luki w porcie; niepodłączone |
| 3268 | `countLandSeaHexes` | `mapgen/landsea.rs:101` | N | 1 | brak luki w porcie; niepodłączone |
| 3288 | `erodeTerrainRank` | `mapgen/landsea.rs:124` | N | 2 | brak luki w porcie; niepodłączone |
| 3294 | `countMorseNeighbors` | `mapgen/landsea.rs:140` | N | 2 | brak luki w porcie; niepodłączone |
| 3304 | `countLandNeighbors` | `mapgen/landsea.rs:150` | N | 1 | brak luki w porcie; niepodłączone |
| 3313 | `isCoastalLandHex` | `mapgen/landsea.rs:160` | N | 2 | brak luki w porcie; niepodłączone |
| 3319 | `isCoastalMorseHex` | `mapgen/landsea.rs:168` | N | 1 | brak luki w porcie; niepodłączone |
| 3325 | `setHexToMorze` | `mapgen/terrain_class.rs:965` | N | 1 | brak luki w porcie; niepodłączone |
| 3332 | `setHexToLaka` | `mapgen/terrain_class.rs:974` | N | 1 | brak luki w porcie; niepodłączone |
| 3339 | `enforceLatitudinalOceanBuffer` | `mapgen/landsea.rs:474` | N | 1 | brak luki w porcie; niepodłączone |
| 3360 | `climateBandBaseTerrain` | `mapgen/landsea.rs:503` | N | 1 | brak luki w porcie; niepodłączone |
| 3380 | `applyClimateBandsToHexes` | `mapgen/landsea.rs:542` | N | 1 | brak luki w porcie; niepodłączone |
| 3418 | `enforceEarthTemplateOnHexes` | `mapgen/landsea.rs:577` | N | 1 | brak luki w porcie; niepodłączone |
| 3444 | `applyLandFractionByScore` | `mapgen/landsea.rs:956` | N | 2 | brak luki w porcie; niepodłączone |
| 3532 | `rebalanceLandFractionWithMargins` | `mapgen/landsea.rs:1082` | N | 2 | brak luki w porcie; niepodłączone |
| 3551 | `erodePangeaBboxLowScoreRim` | `mapgen/landsea.rs:1123` | N | 1 | brak luki w porcie; niepodłączone |
| 3606 | `carvePangeaLongSideGulfs` | `mapgen/landsea.rs:1193` | N | 1 | brak luki w porcie; niepodłączone |
| 3667 | `rebalanceLandFractionPangea` | `mapgen/landsea.rs:1794` | N | 1 | brak luki w porcie; niepodłączone |
| 3705 | `topUpPangeaLandFraction` | `mapgen/landsea.rs:1893` | N | 1 | brak luki w porcie; niepodłączone |
| 3851 | `applyLandFractionByContinent` | `mapgen/landsea.rs:1291` | N | 1 | brak luki w porcie; niepodłączone |
| 3941 | `rebalanceLandSeaRatio` | `mapgen/landsea.rs:2115` | N | 2 | brak luki w porcie; niepodłączone |
| 4032 | `isDryLandTerrain` | `mapgen/landsea.rs:77` | N | 1 | brak luki w porcie; niepodłączone |
| 4044 | `applyCoastRing` | `mapgen/landsea.rs:176` | N | 1 | brak luki w porcie; niepodłączone |
| 4073 | `applyDoubleCoastRing` | `mapgen/landsea.rs:201` | N | 1 | brak luki w porcie; niepodłączone |
| 4099 | `findDryLandTouchingSea` | `mapgen/landsea.rs:227` | N | 1 | brak luki w porcie; niepodłączone |
| 4125 | `sanitizeCoastHexes` | `mapgen/landsea.rs:246` | N | 1 | brak luki w porcie; niepodłączone |
| 4176 | `oceanConnectedWaterKeys` | `mapgen/landsea.rs:295` | N | 8 | brak luki w porcie; niepodłączone |
| 4213 | `oceanConnectedMorseKeys` | `mapgen/landsea.rs:300` | N | 0 | brak luki w porcie; niepodłączone |
| 4259 | `findInlandWaterHexes` | `mapgen/landsea.rs:344` | N | 1 | brak luki w porcie; niepodłączone |
| 4273 | `findInlandSeaHexes` | `mapgen/landsea.rs:354` | N | 1 | brak luki w porcie; niepodłączone |
| 4287 | `removeInlandWaterPools` | `mapgen/landsea.rs:365` | N | 1 | brak luki w porcie; niepodłączone |
| 4306 | `purgeDesertEnclaveWater` | `mapgen/landsea.rs:608` | N | 1 | brak luki w porcie; niepodłączone |
| 4339 | `fillEnclosedWaterByLandNeighbors` | `mapgen/landsea.rs:379` | N | 1 | brak luki w porcie; niepodłączone |
| 4365 | `purgeInlandWaterForMultiLandTyp` | `mapgen/landsea.rs:738` | N | 2 | brak luki w porcie; niepodłączone |
| 4382 | `applyJaggedCoastNoise` | `mapgen/landsea.rs:802` | N | 1 | brak luki w porcie; niepodłączone |
| 4426 | `removeSmallInlandWaterPools` | `mapgen/landsea.rs:414` | N | 1 | brak luki w porcie; niepodłączone |
| 4470 | `removeInlandSeaPools` | `mapgen/landsea.rs:461` | N | 1 | brak luki w porcie; niepodłączone |
| 4479 | `pangeaAnnularMaxCorridorWidth` | `mapgen/landsea.rs:1431` | N | 1 | brak luki w porcie; niepodłączone |
| 4488 | `groupDryLandMassKeys` | `mapgen/landsea.rs:1458` | N | 2 | brak luki w porcie; niepodłączone |
| 4521 | `isPangeaBridgeWater` | `mapgen/landsea.rs:1446` | N | 1 | brak luki w porcie; niepodłączone |
| 4525 | `ensurePangeaSingleContinent` | `mapgen/landsea.rs:1497` | N | 2 | brak luki w porcie; niepodłączone |
| 4623 | `pangeaLandCentroid` | `mapgen/landsea.rs:1631` | N | 0 | brak luki w porcie; niepodłączone |
| 4637 | `pangeaRadialDryLandSteps` | `mapgen/landsea.rs:1653` | N | 0 | brak luki w porcie; niepodłączone |
| 4662 | `pangeaSeaHexIsAnnularCorridor` | `mapgen/landsea.rs:1688` | N | 0 | brak luki w porcie; niepodłączone |
| 4680 | `measurePangeaAnnularCorridorHexes` | BRAK; diagnostyka audytu pangei (nie wpływa na wynik) - POMIJAMY | - | - | - |
| 4712 | `startPangeaBagelAudit` | BRAK; diagnostyka - POMIJAMY | - | - | - |
| 4716 | `takePangeaBagelAuditSnaps` | BRAK; diagnostyka - POMIJAMY | - | - | - |
| 4722 | `snapPangeaBagelAudit` | BRAK; diagnostyka (no-op poza audytem) - POMIJAMY | - | - | - |
| 4745 | `fillPangeaAnnularSeaCorridors` | `mapgen/landsea.rs:1709` | N | 2 | brak luki w porcie; niepodłączone |
| 4799 | `maxOceanBayDepth` | `mapgen/landsea.rs:2256` | N | 1 | brak luki w porcie; niepodłączone |
| 4809 | `morseDepthFromMapBorder` | `mapgen/landsea.rs:668` | N | 1 | brak luki w porcie; niepodłączone |
| 4851 | `trimEnclosedOceanOnly` | `mapgen/landsea.rs:715` | N | 1 | brak luki w porcie; niepodłączone |
| 4874 | `purgeReliefValleyWater` | `mapgen/landsea.rs:2271` | N | 1 | brak luki w porcie; niepodłączone |
| 4911 | `trimDeepOceanBays` | `mapgen/landsea.rs:2314` | N | 1 | brak luki w porcie; niepodłączone |
| 4937 | `finalizeCoastAndInlandWater` | `mapgen/landsea.rs:2322` | N | 2 | brak luki w porcie; niepodłączone |
| 4990 | `thickenCoastAndSmoothInlets` | `mapgen/landsea.rs:2369` | N | 1 | brak luki w porcie; niepodłączone |
| 5065 | `flattenFalseCoastalRiverNotches` | `mapgen/landsea.rs:2475` | N | 1 | brak luki w porcie; niepodłączone |
| 5096 | `removeTinyLandIslands` | `mapgen/landsea.rs:2634` | N | 2 | brak luki w porcie; niepodłączone |
| 5142 | `minTinyIslandHexesForTyp` | `mapgen/landsea.rs:2620` | N | 2 | brak luki w porcie; niepodłączone |
| 5156 | `countOpenOceanLandSpecks` | `mapgen/landsea.rs:2701` | N | 1 | brak luki w porcie; niepodłączone |
| 5177 | `purgeOpenOceanLandSpecks` | `mapgen/landsea.rs:2754` | N | 2 | brak luki w porcie; niepodłączone |
| 5200 | `finalizeLandMassAfterCoast` | `mapgen/landsea.rs:2714` | N | 1 | brak luki w porcie; niepodłączone |
| 5229 | `enforceTargetDryLandFraction` | `mapgen/landsea.rs:2524` | N | 1 | brak luki w porcie; niepodłączone |
| 5271 | `auditMapTerrainData` | `mapgen/rivers_a/walk.rs:322` | N | 1 | brak luki w porcie; niepodłączone |
| 5337 | `riversQuotaForLandMass` | `mapgen/rivers_a/fields.rs:131` | N | 1 | brak luki w porcie; niepodłączone |
| 5344 | `hexAxialDistance` | `mapgen/rivers_a.rs:134` | N | 0 | brak luki w porcie; niepodłączone |
| 5354 | `purgeOceanInsideEarthLandMask` | `mapgen/rivers_a.rs:152` | N | 1 | brak luki w porcie; niepodłączone |
| 5394 | `purgeStrayLandOutsideEarthMask` | `mapgen/rivers_a.rs:196` | N | 1 | brak luki w porcie; niepodłączone |
| 5411 | `landRiverRenderPath` | `mapgen/rivers_a.rs:398` | T-render (map_view.rs) | 1 |  |
| 5429 | `countMediumInlandLandHexes` | `mapgen/rivers_a.rs:426` | N | 1 | brak luki w porcie; niepodłączone |
| 5445 | `mediumRiverRenderPath` | `mapgen/rivers_a.rs:437` | T-render (map_view.rs) | 2 |  |
| 5462 | `coastalRiverRenderPath` | `mapgen/rivers_a.rs:451` | N | 2 | brak luki w porcie; niepodłączone |
| 5533 | `hasLandNeighborTouchingSea` | `mapgen/rivers_a.rs:378` | N | 0 | brak luki w porcie; niepodłączone |
| 5542 | `hasMorzeNeighborForRiverRender` | `mapgen/rivers_a.rs:388` | N | 0 | brak luki w porcie; niepodłączone |
| 5550 | `assertRiverPathAdjacent` | `mapgen/rivers_a.rs:225` | N | 1 | brak luki w porcie; niepodłączone |
| 5565 | `splitAdjacentRiverChains` | `mapgen/rivers_a.rs:237` | N | 1 | brak luki w porcie; niepodłączone |
| 5590 | `sanitizeRiverPath` | `mapgen/rivers_a.rs:261` | N | 1 | brak luki w porcie; niepodłączone |
| 5607 | `riverPathHasRevisitedHex` | `mapgen/rivers_a.rs:283` | N | 1 | brak luki w porcie; niepodłączone |
| 5618 | `repairRiverPathAdjacency` | `mapgen/rivers_a.rs:318` | N | 2 | brak luki w porcie; niepodłączone |
| 5685 | `mediumTributarySpacingHex` | `mapgen/rivers_a.rs:73` | N | 1 | brak luki w porcie; niepodłączone |
| 5693 | `mediumTributaryMinNetLen` | `mapgen/rivers_a.rs:78` | N | 1 | brak luki w porcie; niepodłączone |
| 5704 | `mainRiverCoastMouthMaxGapForDims` | `mapgen/rivers_a.rs:90` | N | 2 | brak luki w porcie; niepodłączone |
| 5711 | `riverPathRespectsSeaBuffer` | `mapgen/rivers_a/fields.rs:20` | N | 1 | brak luki w porcie; niepodłączone |
| 5730 | `canRiverDrainStep` | `mapgen/rivers_a/walk.rs:28` | N | 1 | brak luki w porcie; niepodłączone |
| 5745 | `isRiverDrainageGoal` | `mapgen/rivers_a/walk.rs:52` | N | 1 | brak luki w porcie; niepodłączone |
| 5764 | `buildSeaDistanceField` | `mapgen/rivers_a/fields.rs:45` (wierny, N); prywatna wersja na `GeneratedMap`: `cluster_compute.rs:243` (T, klastry) | N / T-klastry | 9 | wierny port niepodłączony |
| 5790 | `buildOpenOceanDistanceField` | `mapgen/rivers_a/fields.rs:60` | N | 5 | brak luki w porcie; niepodłączone |
| 5824 | `rpNow` | BRAK; profilowanie czasu - POMIJAMY | - | - | - |
| 5853 | `rpEnsure` | BRAK; profilowanie - POMIJAMY | - | - | - |
| 5869 | `resetRiverProfileStats` | `mapgen/rivers_a/profile.rs:54` | N | 1 | brak luki w porcie; niepodłączone |
| 5873 | `getRiverProfileStats` | `mapgen/rivers_a/profile.rs:60` | N | 1 | brak luki w porcie; niepodłączone |
| 5877 | `formatRiverProfileReport` | `mapgen/rivers_a/profile.rs:115` | N | 0 | brak luki w porcie; niepodłączone |
| 5911 | `buildRiverFieldCache` | `mapgen/rivers_a/fields.rs:116` | N | 1 | brak luki w porcie; niepodłączone |
| 5931 | `inferMapDimsFromHexes` | `mapgen/rivers_a/walk.rs:76` | N | 1 | brak luki w porcie; niepodłączone |
| 5942 | `isReliefRiverSource` | `mapgen/rivers_a/walk.rs:93` | N | 1 | brak luki w porcie; niepodłączone |
| 5947 | `pathEndsAtSea` | `mapgen/rivers_a/walk.rs:100` | N | 1 | brak luki w porcie; niepodłączone |
| 5997 | `isReliefTerrain` | `mapgen/rivers_a.rs:116` | N | 0 | brak luki w porcie; niepodłączone |
| 6012 | `canRiverFlowThrough` | `mapgen/rivers_a.rs:296` | N | 1 | brak luki w porcie; niepodłączone |
| 6029 | `riverStepDir` | `mapgen/rivers_a/walk.rs:130` | N | 1 | brak luki w porcie; niepodłączone |
| 6033 | `sameRiverDir` | `mapgen/rivers_a/walk.rs:135` | N | 1 | brak luki w porcie; niepodłączone |
| 6037 | `reconstructRiverPath` | `mapgen/rivers_a/walk.rs:145` | N | 1 | brak luki w porcie; niepodłączone |
| 6053 | `growRiverInlandBeforeDrainage` | `mapgen/rivers_a/grow.rs:399` | N | 1 | brak luki w porcie; niepodłączone |
| 6125 | `riverHexDirDelta` | `mapgen/rivers_a/walk.rs:140` | N | 1 | brak luki w porcie; niepodłączone |
| 6132 | `estimateLandCentroidFromSeed` | `mapgen/rivers_a/walk.rs:168` | N | 3 | brak luki w porcie; niepodłączone |
| 6167 | `estimateLandCentroidFromMouth` | `mapgen/rivers_a/walk.rs:220` | N | 1 | brak luki w porcie; niepodłączone |
| 6177 | `scoreRiverStepTowardCentroid` | `mapgen/rivers_a/walk.rs:232` | N | 1 | brak luki w porcie; niepodłączone |
| 6192 | `scoreRiverStepTowardCenterSquare` | `mapgen/rivers_a/walk.rs:255` | N | 1 | brak luki w porcie; niepodłączone |
| 6208 | `scoreRiverStepTowardLandCenter` | `mapgen/rivers_a/walk.rs:281` | N | 1 | brak luki w porcie; niepodłączone |
| 6221 | `riverGrowStepPassesSep` | `mapgen/rivers_a/grow.rs:222` | N | 1 | brak luki w porcie; niepodłączone |
| 6249 | `collectCoastInlandGrowCandidates` | `mapgen/rivers_b/coast_grow.rs:43` | N | 1 | brak luki w porcie; niepodłączone |
| 6299 | `collectInlandDrainGrowCandidates` | `mapgen/rivers_a/grow.rs:306` | N | 1 | brak luki w porcie; niepodłączone |
| 6332 | `growRiverFromCoastInland` | `mapgen/rivers_b/coast_grow.rs:129` | N | 2 | brak luki w porcie; niepodłączone |
| 6384 | `traceRiverFromCoast` | `mapgen/rivers_b/trace_coast.rs:30` | N | 1 | brak luki w porcie; niepodłączone |
| 6427 | `greedyRiverDrainToSea` | `mapgen/rivers_b/trace_coast.rs:116` | N | 1 | brak luki w porcie; niepodłączone |
| 6538 | `aStarRiverToSea` | `mapgen/rivers_b/astar.rs:104` | N | 1 | brak luki w porcie; niepodłączone |
| 6636 | `findRiverMeanderStep` | `mapgen/rivers_b/meander.rs:18` | N | 2 | brak luki w porcie; niepodłączone |
| 6677 | `injectRiverMeanders` | `mapgen/rivers_b/extend.rs:26` | N | 1 | brak luki w porcie; niepodłączone |
| 6720 | `extendRiverToMinimumLength` | `mapgen/rivers_b/extend.rs:82` | N | 1 | brak luki w porcie; niepodłączone |
| 6753 | `extendRiverToWybrzeze` | `mapgen/rivers_b/extend.rs:126` | N | 1 | brak luki w porcie; niepodłączone |
| 6798 | `finishRiverMouthAtSea` | `mapgen/rivers_b/extend.rs:184` | N | 1 | brak luki w porcie; niepodłączone |
| 6858 | `traceRiver` | `mapgen/rivers_b/trace.rs:32` | N | 1 | brak luki w porcie; niepodłączone |
| 6972 | `traceRiverForGridFill` | `mapgen/rivers_b/trace.rs:206` | N | 1 | brak luki w porcie; niepodłączone |
| 7005 | `isRiverLandTerrain` | `mapgen/rivers_a.rs:121` | N | 0 | brak luki w porcie; niepodłączone |
| 7017 | `collectFoothillRiverSources` | `mapgen/rivers_b/sources.rs:17` | N | 1 | brak luki w porcie; niepodłączone |
| 7050 | `collectPlainSpringSources` | `mapgen/rivers_b/sources.rs:54` | N | 1 | brak luki w porcie; niepodłączone |
| 7076 | `collectRiverSources` | `mapgen/rivers_b/sources.rs:91` | N | 1 | brak luki w porcie; niepodłączone |
| 7093 | `capRiverQuotas` | `mapgen/rivers_b/quotas.rs:9` | N | 1 | brak luki w porcie; niepodłączone |
| 7110 | `pickSpreadRiverSources` | `mapgen/rivers_b/sources.rs:115` | N | 1 | brak luki w porcie; niepodłączone |
| 7139 | `neighborDirIndex` | `mapgen/rivers_a/grow.rs:40` | N | 1 | brak luki w porcie; niepodłączone |
| 7154 | `signedRiverDirDelta` | `mapgen/rivers_a/grow.rs:52` | N | 1 | brak luki w porcie; niepodłączone |
| 7159 | `pathSegmentDirs` | `mapgen/rivers_a/grow.rs:62` | N | 1 | brak luki w porcie; niepodłączone |
| 7168 | `pathSignedTurnDeltas` | `mapgen/rivers_a/grow.rs:74` | N | 1 | brak luki w porcie; niepodłączone |
| 7177 | `isRiverWindowTurnAllowed` | `mapgen/rivers_a/grow.rs:83` | N | 1 | brak luki w porcie; niepodłączone |
| 7202 | `riverSegmentUnitVector` | `mapgen/rivers_b/turn.rs:18` | N | 1 | brak luki w porcie; niepodłączone |
| 7215 | `riverPathHasSharpUTurn` | port istnieje: mapgen/rivers_b/turn.rs:37 `river_path_has_sharp_u_turn` (nazwa z "u_turn") | - | - | - |
| 7226 | `riverPathViolatesTurnWindow` | `mapgen/rivers_b/turn.rs:53` | N | 1 | brak luki w porcie; niepodłączone |
| 7245 | `sanitizeRiverTurnWindow` | `mapgen/rivers_b/window.rs:17` | N | 2 | brak luki w porcie; niepodłączone |
| 7273 | `canReceiveRiverYieldMark` | `mapgen/rivers_b/edges.rs:17` | N | 1 | brak luki w porcie; niepodłączone |
| 7278 | `markRiverEdge` | `mapgen/rivers_b/edges.rs:27` | N | 1 | brak luki w porcie; niepodłączone |
| 7288 | `markRiverEdgePair` | `mapgen/rivers_b/edges.rs:51` | N | 1 | brak luki w porcie; niepodłączone |
| 7297 | `riverHexCornerStep` | `mapgen/rivers_b/edges.rs:71` | N | 1 | brak luki w porcie; niepodłączone |
| 7301 | `walkRiverHexPerimeter` | `mapgen/rivers_b/edges.rs:81` | N | 1 | brak luki w porcie; niepodłączone |
| 7317 | `riverCornersAlongHexEdges` | `mapgen/rivers_b/edges.rs:100` | N | 2 | brak luki w porcie; niepodłączone |
| 7346 | `riverEdgeBetweenCorners` | `mapgen/rivers_b/edges.rs:150` | N | 1 | brak luki w porcie; niepodłączone |
| 7353 | `riverTransitEdgeIndices` | `mapgen/rivers_b/edges.rs:162` | N | 1 | brak luki w porcie; niepodłączone |
| 7365 | `simplifyRiverRenderPath` | `mapgen/rivers_b/edges.rs:179` | N | 2 | brak luki w porcie; niepodłączone |
| 7383 | `markRiverTransitEdgesOnPath` | `mapgen/rivers_b/edges.rs:211` | N | 1 | brak luki w porcie; niepodłączone |
| 7405 | `syncRiverEdgeBonusHexes` | `mapgen/rivers_c/path.rs:27` | N | 1 | brak luki w porcie; niepodłączone |
| 7419 | `markRiverPath` | `mapgen/rivers_c/path.rs:69` | N | 4 | brak luki w porcie; niepodłączone |
| 7442 | `riverSegmentEdgeMarks` | `mapgen/rivers_c/path.rs:92` | N | 1 | brak luki w porcie; niepodłączone |
| 7474 | `trimRiverPathRings` | `mapgen/rivers_c/path.rs:119` | N | 1 | brak luki w porcie; niepodłączone |
| 7515 | `finalizeMainRiverPath` | `mapgen/rivers_c/path.rs:163` | N | 3 | brak luki w porcie; niepodłączone |
| 7541 | `appendJunctionDownstreamHex` | `mapgen/rivers_c/path.rs:206` | N | 1 | brak luki w porcie; niepodłączone |
| 7560 | `tributaryTouchesOceanReachable` | `mapgen/rivers_c/path.rs:234` | N | 1 | brak luki w porcie; niepodłączone |
| 7580 | `finalizeTributaryPath` | `mapgen/rivers_c/tributary.rs:104` | N | 1 | brak luki w porcie; niepodłączone |
| 7606 | `pathTouchesMainNetwork` | `mapgen/rivers_c/path.rs:254` | N | 1 | brak luki w porcie; niepodłączone |
| 7623 | `trimMediumTailAlongMain` | `mapgen/rivers_a/render_trim.rs:19` | N | 0 | brak luki w porcie; niepodłączone |
| 7639 | `isMediumJoinTargetHex` | `mapgen/rivers_c/wrap.rs:14` | N | 1 | brak luki w porcie; niepodłączone |
| 7655 | `isHexWrapTriplet` | `mapgen/rivers_c/wrap.rs:34` | N | 1 | brak luki w porcie; niepodłączone |
| 7667 | `riverPathHasJoinHexWrap` | `mapgen/rivers_c/wrap.rs:47` | N | 1 | brak luki w porcie; niepodłączone |
| 7684 | `riverPathHasBranchHexWrap` | `mapgen/rivers_c/wrap.rs:68` | N | 1 | brak luki w porcie; niepodłączone |
| 7700 | `trimMediumJoinHexWrap` | `mapgen/rivers_c/wrap.rs:87` | N | 1 | brak luki w porcie; niepodłączone |
| 7721 | `trimMediumBranchHexWrap` | `mapgen/rivers_c/wrap.rs:115` | N | 1 | brak luki w porcie; niepodłączone |
| 7739 | `pickPerpDirTowardLandCenter` | `mapgen/rivers_c/perp.rs:20` | N | 1 | brak luki w porcie; niepodłączone |
| 7761 | `mainFlowDirIndex` | `mapgen/rivers_c/perp.rs:59` | N | 1 | brak luki w porcie; niepodłączone |
| 7770 | `perpendicularHexDirections` | `mapgen/rivers_c/perp.rs:69` | N | 1 | brak luki w porcie; niepodłączone |
| 7779 | `localMainFlowDirAt` | `mapgen/rivers_c/perp.rs:80` | N | 1 | brak luki w porcie; niepodłączone |
| 7789 | `mediumPathEndHasRiverJunction` | `mapgen/rivers_c/tributary.rs:142` | N | 1 | brak luki w porcie; niepodłączone |
| 7806 | `mediumEndsOrphanOnFlatLand` | `mapgen/rivers_c/tributary.rs:167` | N | 1 | brak luki w porcie; niepodłączone |
| 7845 | `collectMediumTributaryGrowCandidates` | `mapgen/rivers_c/tributary.rs:226` | N | 1 | brak luki w porcie; niepodłączone |
| 7917 | `growMediumTributaryFromMain` | `mapgen/rivers_c/tributary.rs:357` | N | 1 | brak luki w porcie; niepodłączone |
| 7982 | `mediumPathStartsOnMain` | `mapgen/rivers_c/tributary.rs:466` | N | 0 | brak luki w porcie; niepodłączone |
| 7989 | `mediumTributaryNetHexCount` | `mapgen/rivers_c/tributary.rs:474` | N | 0 | brak luki w porcie; niepodłączone |
| 8000 | `generateMediumTributariesFromMainRivers` | `mapgen/rivers_c/medium.rs:79` | N | 1 | brak luki w porcie; niepodłączone |
| 8076 | `buildMediumRouteTargetKeys` | `mapgen/rivers_c/medium.rs:233` | N | 1 | brak luki w porcie; niepodłączone |
| 8096 | `traceMediumRiver` | `mapgen/rivers_c/medium.rs:262` | N | 1 | brak luki w porcie; niepodłączone |
| 8123 | `finalizeMediumPath` | `mapgen/rivers_c/medium.rs:296` | N | 1 | brak luki w porcie; niepodłączone |
| 8194 | `trimMediumRenderPathAtMain` | `mapgen/rivers_a/render_trim.rs:41` | T-render (map_view.rs) | 2 |  |
| 8208 | `finalizeShortPath` | `mapgen/rivers_c/medium.rs:411` | N | 1 | brak luki w porcie; niepodłączone |
| 8249 | `networkDownstreamNeighbor` | `mapgen/rivers_c/tributary.rs:45` | N | 1 | brak luki w porcie; niepodłączone |
| 8296 | `stripRiverMarksFromOpenSea` | `mapgen/rivers_c/trib_trace.rs:29` | N | 1 | brak luki w porcie; niepodłączone |
| 8307 | `clearRiverMarks` | `mapgen/rivers_c/trib_trace.rs:43` | N | 1 | brak luki w porcie; niepodłączone |
| 8317 | `tributaryCountForLength` | `mapgen/rivers_c/trib_trace.rs:53` | N | 1 | brak luki w porcie; niepodłączone |
| 8324 | `aStarRiverToTarget` | `mapgen/rivers_c/trib_trace.rs:88` | N | 1 | brak luki w porcie; niepodłączone |
| 8380 | `findTributarySource` | `mapgen/rivers_c/trib_trace.rs:174` | N | 1 | brak luki w porcie; niepodłączone |
| 8408 | `traceTributary` | `mapgen/rivers_c/trib_trace.rs:215` | N | 1 | brak luki w porcie; niepodłączone |
| 8430 | `addTributariesForMainRiver` | `mapgen/rivers_c/trib_trace.rs:245` | N | 1 | brak luki w porcie; niepodłączone |
| 8493 | `riverCoverageCellSize` | `mapgen/rivers_d.rs:54` | N | 1 | brak luki w porcie; niepodłączone |
| 8504 | `riverTributaryCellSize` | `mapgen/rivers_d.rs:66` | N | 1 | brak luki w porcie; niepodłączone |
| 8511 | `landHexesByCoverageCell` | `mapgen/rivers_d.rs:80` | N | 4 | brak luki w porcie; niepodłączone |
| 8541 | `cellHasRiverHex` | `mapgen/rivers_d.rs:102` | N | 1 | brak luki w porcie; niepodłączone |
| 8552 | `coverageCellIndex` | `mapgen/rivers_d.rs:109` | N | 0 | brak luki w porcie; niepodłączone |
| 8556 | `isSparseMainCoverageCell` | `mapgen/rivers_d.rs:119` | N | 1 | brak luki w porcie; niepodłączone |
| 8566 | `collectRiverHexKeys` | `mapgen/rivers_d.rs:139` | N | 1 | brak luki w porcie; niepodłączone |
| 8575 | `collectPathHexKeysForKinds` | `mapgen/rivers_d.rs:149` | N | 1 | brak luki w porcie; niepodłączone |
| 8589 | `isNonMainRiverKind` | `mapgen/rivers_d.rs:131` | N | 0 | brak luki w porcie; niepodłączone |
| 8594 | `buildOceanReachableRiverHexKeys` | `mapgen/rivers_d.rs:181` | N | 1 | brak luki w porcie; niepodłączone |
| 8640 | `verifyRiverNetworkConnectivity` | `mapgen/rivers_d/checks.rs:37` | N | 1 | brak luki w porcie; niepodłączone |
| 8660 | `pruneOrphanRiverPaths` | `mapgen/rivers_d/prune.rs:80` | N | 1 | brak luki w porcie; niepodłączone |
| 8725 | `pathReachesRealSea` | `mapgen/rivers_d/prune.rs:139` | N | 1 | brak luki w porcie; niepodłączone |
| 8745 | `pruneRiversNotReachingRealSea` | `mapgen/rivers_d/prune.rs:159` | N | 1 | brak luki w porcie; niepodłączone |
| 8771 | `ensureRiverOutlets` | `mapgen/rivers_d/prune.rs:210` | N | 1 | brak luki w porcie; niepodłączone |
| 8788 | `scrubStrayRiverHexMarks` | `mapgen/rivers_d/prune.rs:199` | N | 0 | brak luki w porcie; niepodłączone |
| 8797 | `riverEdgeMarkedBoth` | `mapgen/rivers_d/checks.rs:55` | N | 1 | brak luki w porcie; niepodłączone |
| 8813 | `checkRiverEdgeContinuity` | `mapgen/rivers_d/checks.rs:70` | N | 1 | brak luki w porcie; niepodłączone |
| 8846 | `checkTributaryJunctions` | `mapgen/rivers_d/checks.rs:111` | N | 1 | brak luki w porcie; niepodłączone |
| 8894 | `pruneInvalidShortRiverPaths` | `mapgen/rivers_d/prune.rs:228` | N | 1 | brak luki w porcie; niepodłączone |
| 8937 | `pruneInvalidMediumRiverPaths` | `mapgen/rivers_d/prune.rs:306` | N | 1 | brak luki w porcie; niepodłączone |
| 9024 | `checkNoRiverRings` | `mapgen/rivers_d/checks.rs:176` | N | 1 | brak luki w porcie; niepodłączone |
| 9056 | `countRiverOutletsToSea` | `mapgen/rivers_d/checks.rs:214` | N | 1 | brak luki w porcie; niepodłączone |
| 9072 | `medianRiverPathLength` | `mapgen/rivers_d/checks.rs:236` | N | 1 | brak luki w porcie; niepodłączone |
| 9089 | `collectRiverPathHexKeys` | `mapgen/rivers_d.rs:168` | N | 1 | brak luki w porcie; niepodłączone |
| 9097 | `rankNetworkJunctionCandidates` | `mapgen/rivers_d/grid.rs:44` | N | 1 | brak luki w porcie; niepodłączone |
| 9196 | `nearestRiverHexDistance` | `mapgen/rivers_a/grow.rs:200` | N | 1 | brak luki w porcie; niepodłączone |
| 9214 | `isPathTooCloseToRiverHexes` | `mapgen/rivers_d/grid.rs:90` | N | 3 | brak luki w porcie; niepodłączone |
| 9237 | `cellHasRiverSourceInCell` | `mapgen/rivers_d/grid.rs:115` | N | 1 | brak luki w porcie; niepodłączone |
| 9254 | `pathHasValidRiverOutlet` | `mapgen/rivers_d/grid.rs:125` | N | 1 | brak luki w porcie; niepodłączone |
| 9310 | `buildGridRouteCandidates` | `mapgen/rivers_d/grid.rs:220` | N | 1 | brak luki w porcie; niepodłączone |
| 9388 | `pickPhase2Route` | `mapgen/rivers_d/grid.rs:385` | N | 1 | brak luki w porcie; niepodłączone |
| 9399 | `pickGeographicLongestRoute` | `mapgen/rivers_d/grid.rs:401` | N | 1 | brak luki w porcie; niepodłączone |
| 9417 | `collectMassCoastalLandKeys` | `mapgen/rivers_d/coast_gap.rs:98` | N | 1 | brak luki w porcie; niepodłączone |
| 9430 | `collectMassOceanCoastalLandKeys` | `mapgen/rivers_d/coast_gap.rs:113` | N | 1 | brak luki w porcie; niepodłączone |
| 9453 | `buildCoastalAdjacency` | `mapgen/rivers_d/coast_gap.rs:137` | N | 1 | brak luki w porcie; niepodłączone |
| 9468 | `largestCoastalComponent` | `mapgen/rivers_d/coast_gap.rs:157` | N | 1 | brak luki w porcie; niepodłączone |
| 9494 | `coveredCoastalKeysFromMainRivers` | `mapgen/rivers_d/coast_gap.rs:197` | N | 1 | brak luki w porcie; niepodłączone |
| 9522 | `coastalMouthDistances` | `mapgen/rivers_d/coast_gap.rs:234` | N | 1 | brak luki w porcie; niepodłączone |
| 9548 | `worstCoastalMouthGap` | `mapgen/rivers_d/coast_gap.rs:268` | N | 1 | brak luki w porcie; niepodłączone |
| 9565 | `farthestUncoveredCoastalHexes` | `mapgen/rivers_d/coast_gap.rs:289` | N | 1 | brak luki w porcie; niepodłączone |
| 9577 | `worstMainRiverCoastMouthGapOnMass` | `mapgen/rivers_d/coast_gap.rs:318` | N | 1 | brak luki w porcie; niepodłączone |
| 9601 | `topUpMainRiverCoastMouthGapsOnce` | `mapgen/rivers_d/coast_gap.rs:511` | N | 1 | brak luki w porcie; niepodłączone |
| 9680 | `topUpMainRiverCoastMouthGaps` | `mapgen/rivers_d/coast_gap.rs:620` | N | 1 | brak luki w porcie; niepodłączone |
| 9715 | `refillMainRiverCoastMouthGapsOnMap` | `mapgen/rivers_e1/place.rs:322` | N | 2 | brak luki w porcie; niepodłączone |
| 9796 | `setMassRiverTargets` | `mapgen/rivers_e1/place.rs:72` | N | 1 | brak luki w porcie; niepodłączone |
| 9806 | `collectCoastMouthCandidates` | `mapgen/rivers_e1/place.rs:81` | N | 1 | brak luki w porcie; niepodłączone |
| 9824 | `tryPlaceMainRiverAtMouth` | `mapgen/rivers_d/coast_gap.rs:393` | N | 0 | brak luki w porcie; niepodłączone |
| 9874 | `tryPlaceMainRiverFromCoast` | `mapgen/rivers_e1/place.rs:211` | N | 1 | brak luki w porcie; niepodłączone |
| 9909 | `tryPlaceGridSource` | `mapgen/rivers_e1/place.rs:234` | N | 1 | brak luki w porcie; niepodłączone |
| 9955 | `landMassHasMainRiver` | `mapgen/rivers_e1.rs:43` | N | 1 | brak luki w porcie; niepodłączone |
| 9971 | `cellHasMainRiverSource` | `mapgen/rivers_e1.rs:64` | N | 1 | brak luki w porcie; niepodłączone |
| 9986 | `cellHasMainRiver` | `mapgen/rivers_e1.rs:85` | N | 1 | brak luki w porcie; niepodłączone |
| 9995 | `cellHasRiverSource` | `mapgen/rivers_e1.rs:95` | N | 1 | brak luki w porcie; niepodłączone |
| 10003 | `isTooCloseToRiverSource` | `mapgen/rivers_c/trib_trace.rs:65` | N | 1 | brak luki w porcie; niepodłączone |
| 10017 | `minLandHexesForRiverCell` | `mapgen/rivers_e1.rs:101` | N | 1 | brak luki w porcie; niepodłączone |
| 10024 | `riverProximityMaxDist` | `mapgen/rivers_e1.rs:109` | N | 1 | brak luki w porcie; niepodłączone |
| 10029 | `riverProximityEnforceTarget` | `mapgen/rivers_e1.rs:114` | N | 1 | brak luki w porcie; niepodłączone |
| 10035 | `riverTraceBudgetForSeaDist` | `mapgen/rivers_d/coast_gap.rs:83` | N | 1 | brak luki w porcie; niepodłączone |
| 10049 | `isPangeaSingleMass` | `mapgen/rivers_e1/perf.rs:51` | N | 0 | brak luki w porcie; niepodłączone |
| 10063 | `buildRiverPerfCtx` | `mapgen/rivers_e1/perf.rs:56` | N | 1 | brak luki w porcie; niepodłączone |
| 10085 | `riverRoundProfile` | `mapgen/rivers_e1/perf.rs:75` | N | 1 | brak luki w porcie; niepodłączone |
| 10096 | `idleBreakLimit` | `mapgen/rivers_e1/perf.rs:92` | N | 1 | brak luki w porcie; niepodłączone |
| 10104 | `massRiverCoveragePasses` | `mapgen/rivers_e1/perf.rs:113` | N | 1 | brak luki w porcie; niepodłączone |
| 10120 | `riverProximityMaxRounds` | `mapgen/rivers_e1/perf.rs:123` | N | 1 | brak luki w porcie; niepodłączone |
| 10132 | `effectiveTopUpPasses` | `mapgen/rivers_e1/perf.rs:141` | N | 1 | brak luki w porcie; niepodłączone |
| 10141 | `effectiveFeederPasses` | `mapgen/rivers_e1/perf.rs:152` | N | 1 | brak luki w porcie; niepodłączone |
| 10151 | `riverAggressivePerf` | `mapgen/rivers_e1/perf.rs:163` | N | 1 | brak luki w porcie; niepodłączone |
| 10156 | `pangeaBootstrapRiverTarget` | `mapgen/rivers_e1/perf.rs:168` | N | 1 | brak luki w porcie; niepodłączone |
| 10165 | `pangeaMaxGridCellsToProcess` | `mapgen/rivers_e1/perf.rs:181` | N | 1 | brak luki w porcie; niepodłączone |
| 10175 | `pangeaBootstrapMaxConsecutiveFails` | `mapgen/rivers_e1/perf.rs:191` | N | 1 | brak luki w porcie; niepodłączone |
| 10180 | `pangeaBootstrapMouthMinSep` | `mapgen/rivers_e1/perf.rs:196` | N | 1 | brak luki w porcie; niepodłączone |
| 10188 | `pangeaCoastRiverGrowthCap` | `mapgen/rivers_e1/perf.rs:208` | N | 1 | brak luki w porcie; niepodłączone |
| 10196 | `riverGridCellAvgSeaDist` | `mapgen/rivers_e1/proximity.rs:25` | N | 1 | brak luki w porcie; niepodłączone |
| 10210 | `ensurePangeaInteriorMainRivers` | `mapgen/rivers_e1/interior.rs:36` | N | 1 | brak luki w porcie; niepodłączone |
| 10280 | `addPathKeysToSet` | `mapgen/rivers_d/coast_gap.rs:76` | N | 2 | brak luki w porcie; niepodłączone |
| 10284 | `dryPatchEnforceMaxRounds` | `mapgen/rivers_e1/proximity.rs:37` | N | 1 | brak luki w porcie; niepodłączone |
| 10291 | `proximityMopRounds` | `mapgen/rivers_e1/proximity.rs:47` | N | 1 | brak luki w porcie; niepodłączone |
| 10299 | `cellEligibleForRiverPlacement` | `mapgen/rivers_e1/proximity.rs:57` | N | 1 | brak luki w porcie; niepodłączone |
| 10308 | `isRiverProximityWalkTerrain` | `mapgen/rivers_e1/proximity.rs:68` | N | 0 | brak luki w porcie; niepodłączone |
| 10313 | `computeRiverProximityStats` | `mapgen/rivers_e1/proximity.rs:95` | N | 1 | brak luki w porcie; niepodłączone |
| 10367 | `maxLandHexDistanceToRiver` | `mapgen/rivers_e1/proximity.rs:186` | N | 1 | brak luki w porcie; niepodłączone |
| 10377 | `findFarthestLandFromRiver` | `mapgen/rivers_e1/proximity.rs:195` | N | 1 | brak luki w porcie; niepodłączone |
| 10385 | `trySubdivideDryPatch` | `mapgen/rivers_e1/interior.rs:155` | N | 1 | brak luki w porcie; niepodłączone |
| 10404 | `assertRiverGridCoverage` | `mapgen/rivers_e1/proximity.rs:217` | N | 1 | brak luki w porcie; niepodłączone |
| 10433 | `riverGridCoverageRatio` | `mapgen/rivers_e1/proximity.rs:254` | N | 1 | brak luki w porcie; niepodłączone |
| 10464 | `countRiverGridCellsNeeded` | `mapgen/rivers_e1/proximity.rs:307` | N | 1 | brak luki w porcie; niepodłączone |
| 10473 | `expandRiverSourceCandidates` | `mapgen/rivers_e1/place.rs:108` | N | 1 | brak luki w porcie; niepodłączone |
| 10495 | `bfsNearestRiverHexOnLowland` | `mapgen/rivers_e1/proximity.rs:322` | N | 1 | brak luki w porcie; niepodłączone |
| 10532 | `bfsLowlandRiverPath` | BRAK (`rivers_e2.rs` = szkielet 3 linie) | N | 0 | M07E2 do portu |
| 10581 | `tryForceCellRiverConnection` | BRAK (`rivers_e2.rs` = szkielet 3 linie) | N | 0 | M07E2 do portu |
| 10674 | `isDryLandWithoutRiver` | BRAK (`rivers_e2.rs` = szkielet 3 linie) | N | 0 | M07E2 do portu |
| 10679 | `isDryLowlandPatchHex` | BRAK (`rivers_e2.rs` = szkielet 3 linie) | N | 0 | M07E2 do portu |
| 10686 | `maxDryLowlandPatchSize` | BRAK (`rivers_e2.rs` = szkielet 3 linie) | N | 0 | M07E2 do portu |
| 10716 | `tryDrainDryPatchFromRelief` | BRAK (`rivers_e2.rs` = szkielet 3 linie) | N | 0 | M07E2 do portu |
| 10787 | `tryForceRiverThroughDryPatch` | BRAK (`rivers_e2.rs` = szkielet 3 linie) | N | 0 | M07E2 do portu |
| 10834 | `fillDryLowlandPatches` | BRAK (`rivers_e2.rs` = szkielet 3 linie) | N | 0 | M07E2 do portu |
| 10895 | `enforceMaxDryLowlandPatches` | BRAK (`rivers_e2.rs` = szkielet 3 linie) | N | 0 | M07E2 do portu |
| 10923 | `findAllOversizedDryLandPatches` | BRAK (`rivers_e2.rs` = szkielet 3 linie) | N | 0 | M07E2 do portu |
| 10953 | `findLargestDryLowlandPatch` | BRAK (`rivers_e2.rs` = szkielet 3 linie) | N | 0 | M07E2 do portu |
| 10981 | `enforceHardRiverGridStarts` | BRAK (`rivers_e2.rs` = szkielet 3 linie) | N | 0 | M07E2 do portu |
| 11148 | `listUnfilledRiverGridCells` | BRAK (`rivers_e2.rs` = szkielet 3 linie) | N | 0 | M07E2 do portu |
| 11172 | `ensureRiverGridAndProximity` | BRAK (`rivers_e2.rs` = szkielet 3 linie) | N | 0 | M07E2 do portu |
| 11271 | `bootstrapMainRiversFromCoast` | BRAK (`rivers_e2.rs` = szkielet 3 linie) | N | 0 | M07E2 do portu |
| 11362 | `generatePhase1MainRivers` | BRAK (`rivers_e2.rs` = szkielet 3 linie) | N | 0 | M07E2 do portu |
| 11498 | `generatePhase3ShortRivers` | BRAK (`rivers_e2.rs` = szkielet 3 linie) | N | 0 | M07E2 do portu |
| 11547 | `ensureMassRiverGridCoverage` | BRAK (`rivers_e2.rs` = szkielet 3 linie) | N | 0 | M07E2 do portu |
| 11683 | `generateRivers` | BRAK (`rivers_e2.rs` = szkielet 3 linie) | N | 0 | M07E2 do portu |
| 11935 | `topUpRiverGridCoverage` | BRAK | N | 0 | M08-B do portu |
| 12224 | `placeDeposits` | `mapgen/deposits.rs:381` | N | 0 | brak luki w porcie; niepodłączone |
| 12290 | `depositRuleById` | `mapgen/deposits.rs:483` | N | 1 | brak luki w porcie; niepodłączone |
| 12296 | `hexCarriesDepositType` | `mapgen/deposits.rs:491` | N | 1 | brak luki w porcie; niepodłączone |
| 12303 | `cellCarriesDepositType` | `mapgen/deposits.rs:508` | N | 1 | brak luki w porcie; niepodłączone |
| 12316 | `nakladkaBlocksDepositSpawn` | `mapgen/deposits.rs:351` | N | 1 | brak luki w porcie; niepodłączone |
| 12320 | `hexCanAcceptDeposit` | `mapgen/deposits.rs:526` | N | 1 | brak luki w porcie; niepodłączone |
| 12329 | `applyDepositToHex` | `mapgen/deposits.rs:356` | N | 1 | brak luki w porcie; niepodłączone |
| 12341 | `forceDepositOnHex` | `mapgen/deposits.rs:545` | N | 0 | brak luki w porcie; niepodłączone |
| 12345 | `prepareTerrainForDeposit` | `mapgen/deposits.rs:555` | N | 1 | brak luki w porcie; niepodłączone |
| 12377 | `pickDepositBootstrapHex` | `mapgen/deposits.rs:575` | N | 1 | brak luki w porcie; niepodłączone |
| 12408 | `forceDepositInCell` | `mapgen/deposits.rs:633` | N | 1 | brak luki w porcie; niepodłączone |
| 12423 | `pickDepositForceHex` | `mapgen/deposits.rs:604` | N | 1 | brak luki w porcie; niepodłączone |
| 12447 | `cellHasForest` | `mapgen/deposits.rs:656` | N | 1 | brak luki w porcie; niepodłączone |
| 12457 | `depositGridCoverageRatio` | `mapgen/deposits.rs:665` | N | 1 | brak luki w porcie; niepodłączone |
| 12479 | `ensureDepositGridCoverage` | `mapgen/coverage.rs:51` | N | 1 | brak luki w porcie; niepodłączone |
| 12538 | `forestGridCoverageRatio` | `mapgen/coverage.rs:117` | N | 1 | brak luki w porcie; niepodłączone |
| 12558 | `ensureForestGridCoverage` | `mapgen/coverage.rs:145` | N | 1 | brak luki w porcie; niepodłączone |
| 12608 | `stripDepositsFromWater` | `mapgen/coverage.rs:203` | N | 1 | brak luki w porcie; niepodłączone |
| 12634 | `relocateForestHorses` | `mapgen/coverage.rs:237` | N | 1 | brak luki w porcie; niepodłączone |
| 12672 | `countDepositsOnWater` | `mapgen/coverage.rs:299` | N | 1 | brak luki w porcie; niepodłączone |
| 12705 | `computeStartPositions` | `mapgen/starts.rs:47` | N | 1 | brak luki w porcie; niepodłączone |
