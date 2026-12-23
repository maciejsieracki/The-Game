# STAN-MAPGEN: generator map webu kontra port Rust i sesja

Temat: R-CLAUDE-D4-STAN-MAPGEN-20261223 (D4, pozycja 1; tylko odczyt).
Baza: `5aa0efdb94417e67f092d17a29505f7cdf74b92e`. Web: pin `07d2fbd72f758705f8e1d59cc4968027ffbafe75`, pliki `gra/src/map/**` i `gra/src/main.ts`.
Dokument zastępuje tabelę z `R-CLAUDE-MAPGEN-PARYTET-ROZP-20261221/ROZPOZNANIE.md` (baza `21f0926e0`).
Skróty ścieżek portu: `D/` = `rust-port/engine/src/domain/`, `T/` = `rust-port/engine/tests/`.

## 1. Wnioski

1. Port `generateMap` jest kompletny: każda funkcja webu na ścieżce generacji ma odpowiednik w Rust albo jawne „nie dotyczy" (diagnostyka, pasek postępu, profilowanie). Nowa sesja wywołuje wierny generator `mapgen::generate::generate`.
2. **Mapa nowej gry w porcie nie jest jednak mapą webu, nawet przy ustawieniach domyślnych.** Sesja pomija `worldDensity`, gdy wszystkie poziomy są „Normalnie", a web przekazuje je zawsze. Od samej obecności tego pola zależy mnożnik rzadkości złóż (1,35 zamiast 1). Skutek: na mapie Standardowej (seed 42) port ma 1758 złóż, web 2242, a dodatkowo różni się teren 16 heksów i położenie wiosek. To jedyna przyczyna różnicy w terenie, lesie, złożach i startach dla parametrów domyślnych (sekcja 4, L1).
3. Trudność, liczba cywilizacji, liczba miast-państw i wyłącznik chatek nie docierają do generatora, więc liczba wiosek jest zawsze domyślna dla rozmiaru mapy (L2).
4. Sesja gubi część wyniku generatora: 8 terenów staje się 4, a złoża gliny i koni zapisane jako nakładka (ok. 25% złóż) nie trafiają do stanu (L4, L5). Rzeki, złoża i wioski w stanie służą dziś tylko do rysowania: ruch, plony, bitwa i AI ich nie czytają (L6, L7).
5. Stara ścieżka `generate_map_opts` działa w sesji wyłącznie dla sejwów bez znacznika `mapGenerator`, przy zakładaniu pierwszego miasta (sekcja 6).

Stan pozycji D4 2-20: 5 domkniętych (2, 3, 4, 5, 12), 4 częściowe (6, 10, 11, 13), 10 otwartych (sekcja 5).

## 2. Łańcuch wywołań od startu sesji

| Krok | Web | Port |
|---|---|---|
| start gry | `doStartGame` `main.ts:44904` | `EngineCommand::CreateSession` `rust-port/engine/src/bridge.rs:1599-1607` → `PlayableGame::new` `D/playable.rs:1539` → `new_with_entropy` `:1545` |
| seed | `main.ts:44942` | `D/playable.rs:1549-1551`, `random_session_seed` `D/playable_map_gen.rs:580` |
| opcje | literał `genOpts` `main.ts:44956-44964` | `session_gen_opts` `D/playable_map_gen.rs:113-139` → `session_world_gen_options` `:156-165` |
| generacja | `generujSwiatAsync` `mapGenAsync.ts:19` → `genWorker.ts:34` → `generujSwiat` `generator.ts:837` → `generateMap` `:150` | `generate_session_map_with_clusters` `D/playable_map_gen.rs:509` → `generate_session_map_inner` `:518` (znacznik FAITHFUL `:530`) → `session_generated_map_with_features` `:182` → `generate` `:224` → `D/mapgen/generate.rs:765` |
| wynik → stan | `map = newMap` `main.ts:44972`, `ensureDepositEraMeta` `:44973` | `hex_record_to_generated_map` (`D/playable_map_gen.rs:225`), `map_features_of_world` `:257`, `playable_map_from_generated` `:463` |
| start gracza i AI | `applyClusterStartPlan` `main.ts:45176` → `buildClusterStartPlan` `:10855` → `buildClusterSpawnPlan` | `build_session_cluster_start_plan` `D/playable_map_gen.rs:371` → `build_cluster_spawn_plan` (`D/mapgen/cluster_compute.rs:1343`) → `build_cluster_start_plan` |
| pierwsze miasto | `tryFoundPlayerCityAt` | `found_first_city` `D/playable/first_city.rs:94` → `regenerate_session_generated_map` `:112` (ta sama mapa; pamięć podręczna `D/playable_map_gen.rs:322-324`) |

`generate` woła etapy w kolejności webu. Porównanie treści obu plików:

| Etap | Web `generator.ts` | Port `D/mapgen/generate.rs` |
|---|---|---|
| przygotowanie, przebieg 1 | 158-284 | `prepare_and_classify` 207-402 |
| 1a-1e ląd/morze, relief | 286-361 | `pass_land_sea` 423-526 |
| 3-3h-pre: sanity, pasma, klimat | 363-425 | `pass_relief_and_sanity` 529-611 |
| 3h-coast | 428-480 | `pass_coast` 614-677 |
| rzeki | 483-573 | `pass_rivers` 846-932 |
| relief-final, las, złoża | 578-645 | `pass_relief_forest_deposits` 971-1003 |
| starty | 648-653 | 799-807 |
| wioski | 655-686 | `pass_villages` 1006-1059 |
| bramki końcowe, konie | 689-742 | `pass_final_gates` 1062-1077 |

Numery linii webu w komentarzach `generate.rs` (np. `generator.ts:142-742`) są o 7-22 linie mniejsze niż w pinie; kod jest zgodny, komentarze nie.

## 3. Tabela modułów

„Dowód" liczy tylko testy porównujące z wektorami z uruchomionego webu. E2E = `T/p6_m18_b_generate.rs`: 8 map 76×52 (4 typy × seedy 1234, 987654) i jedna 168×120 (Kontynenty, 1234), porównane teren, nakładki, rzeki z krawędziami, złoża, ścieżki, starty, wioski i liczba wywołań `rand()`. **Wszystkie wektory E2E powstały bez `genOpts`**, więc nie dowodzą zgodności mapy z kreatora.

| Web (plik:linie) | Funkcje / na ścieżce G | Port | Sesja i łańcuch | Test i źródło wektorów | Luka |
|---|---|---|---|---|---|
| `generator.ts:150-764` `generateMap` | 1 / 1 | `D/mapgen/generate.rs:192-1077` | T: sekcja 2 | `p6_m18_a_generate`, `p6_m18_b_generate`; pin 07d2fbd72 | L1, L2, L3 (dane wejściowe) |
| `generator.ts:798-851` rozmiary, `generujSwiat` | 5 / 4 | `D/mapgen/params.rs`, `D/playable_map_gen.rs:182,427` | T | `p6_m02_generator`; edb8fb56, treść bez zmian | brak |
| `gen-helpers.ts:57-1407` prymitywy, maski, klasyfikacja | w 448 / 379 | `prims.rs`, `masks.rs`, `terrain_class.rs` | T przez `prepare_and_classify` | `p6_m01_*`, `p6_m03_*`, `p6_m04_*`; edb8fb56 + E2E | brak |
| `gen-helpers.ts:1408-3185` relief, pokrycie | j.w. | `relief.rs` | T: `generate.rs:510,584,592,936-947` | `p6_m05a_*`, `p6_m05b_*`; edb8fb56 + E2E | brak |
| `gen-helpers.ts:3186-5229` ląd/morze, wybrzeże | j.w. | `landsea.rs` (`coast.rs` pusty, 3 linie) | T: `generate.rs:423-677` | `p6_m06a*`, `p6_m06b*`; edb8fb56; `topUpPangeaLandFraction`: `p6_repin4_vectors`, 23dd158e9; + E2E | martwy plik `coast.rs` (K6) |
| `gen-helpers.ts:5230-7249` rzeki A, B | j.w. | `rivers_a.rs`, `rivers_a/`, `rivers_b/` | T: `generate_rivers` `generate.rs:865` | `p6_m07a_*`, `p6_m07b*`; edb8fb56 / 4bbef081d + E2E | wektory `estimateLandCentroidFromSeed` sprzed zmiany webu; funkcja pokryta E2E |
| `gen-helpers.ts:7250-8484` rzeki C (M07C) | j.w. | `rivers_c/` | T j.w. | `p6_m07c_a`, `p6_m07c_b`; 07d2fbd72 + E2E | brak |
| `gen-helpers.ts:8485-9954` rzeki D (M07D) | j.w. | `rivers_d.rs`, `rivers_d/` | T: `generate.rs:884-913` i przez `generate_rivers` | `p6_m07d_a`, `p6_m07d_b`; 07d2fbd72 + E2E | brak |
| `gen-helpers.ts:9955-10530` rzeki E1 (M07E1) | j.w. | `rivers_e1.rs`, `rivers_e1/` | T: `generate.rs:921` i przez `generate_rivers` | `p6_m07e1_a`, `p6_m07e1_b`; 07d2fbd72 + E2E | brak |
| `gen-helpers.ts:10531-12222` `generateRivers`, `topUpRiverGridCoverage` | j.w. | `rivers_e2.rs`, `rivers_e2/generate.rs`, `rivers_e2/topup.rs` | T: `generate.rs:865,896` | `p6_m07e2_a`, `p6_m07e2_b`, `p6_m08_b`; 07d2fbd72 + E2E | brak |
| `gen-helpers.ts:12224-12703` złoża, pokrycie, konie | j.w. | `deposits.rs`, `coverage.rs` | T: `generate.rs:953,965,994,1076` | `p6_m08_a`, `p6_m08_c`; 07d2fbd72 + E2E | L1 (mnożnik), L5 (utrata w stanie) |
| `gen-helpers.ts:12705-12771` `computeStartPositions` | j.w. | `starts.rs` | T: `generate.rs:799` | `p6_m13_a`; 07d2fbd72 + E2E | web nie czyta `startPositions` poza generatorem; wynik wpływa tylko na wioski |
| `villages.ts:28-214` | 7 / 7 | `villages.rs` | T: `generate.rs:1046` | `p6_m13_b`; 07d2fbd72 + E2E | L2 (cel), L7 (zdejmowanie) |
| `newGameMapDefaults.ts:56-747` | 50 / 29 | `params.rs` | T: `generate.rs:216-217,859,993,1014-1025`; reszta zasila katalog kreatora | `p6_m02_new_game`, `p6_m02_quality`; edb8fb56, treść bez zmian | L1-L3 dotyczą wołającego, nie funkcji |
| `riverGenSwitch.ts:18-83` | 8 / 6 | `RiverGenSwitch` `generate.rs:685-698`; odczyt przeglądarkowy `params.rs:1439-1510` | T jako stała: włączone, `main+medium` | `p6_m02_deposit_river`; edb8fb56, treść bez zmian | nadpisania URL/localStorage: nie dotyczy |
| `startScoring.ts:29-142` | 7 / 0 | `cluster_mass.rs:2743-2871` | T tylko awaryjnie: `D/playable_map_gen.rs:560,602`, gdy brak planu klastra | `p6_m10_start_scoring`; wektory z 23dd158e9, treść bez zmian | pozycja 11 |
| `clusters.ts` (102 funkcje) | 102 / 0 | `cluster_mass.rs`, `cluster_layout.rs`, `cluster_compute.rs`, `cluster_rivals.rs` | T: `D/playable_map_gen.rs:379` | `p6_m09`-`p6_m12`, `p6_1c_start_cluster`; wektory zregenerowane z 23dd158e9 (`08ba9f38d`), treść bez zmian do pinu | brak testu na mapach pinu 07d2fbd72 |
| `cluster-spawn.ts:71-516` | 9 / 0 | `cluster_compute.rs:1343` (plan), `cluster_rivals.rs`, `D/start_position.rs` | T j.w. (`pickSecondHumanStartHex` N: hot-seat, `D/playable_map_gen.rs:415`) | `p6_m12_spawn`; 23dd158e9 | `buildClusterSpawnPlan` zmienił się po tym pinie: K3 |
| `wonder-placement.ts:28-119` | 6 / 0 | `D/wonder_placement.rs` | N w generacji; T w ramce renderu (`D/render_frame.rs:1406`) | `p6_m14_wonder`; edb8fb56, treść bez zmian | góry sesji to `Hills`, więc cud może stanąć w górach (L4) |
| `mapGenAsync.ts`, `genWorker.ts` | 4 + procedura / 0 | brak | nie dotyczy: Web Worker, w Rust wywołanie bezpośrednie | - | asynchroniczność okna ładowania poza zakresem |
| zależności ścieżki G: `earth-land-mask.ts`, `mapGenProgress.ts`, `map-gen-params-loader.ts`, `e-start-params-loader.ts`, `norm-pl-label.ts`, `civ-entry-epoch.ts` | 38 / 38 | `prims.rs:434-605`, `params.rs`, `relief.rs`, `deposits.rs:263`, `D/unit_epoch.rs` | T (postęp i pomiar czasu: nie dotyczy) | `p6_m01_*`, `p6_m02_*`, `p6_1_civ_entry_epoch` + E2E | brak |

Pełna lista funkcji: Dodatek A.

### Kompletność

Niezależny licznik `^(export )?(async )?function` w pinie daje dla 11 plików 646 funkcji. Tabela w Dodatku A ma dla nich 646 wierszy, a ponadto strzałkową `yieldMain` i procedurę `self.onmessage`, które ten licznik pomija. Dochodzi 38 funkcji z sześciu innych plików, do których sięga `generateMap`, w tym cztery funkcje loadera wołane tylko w inicjalizatorach stałych, które generator czyta (`mapGenResourceBaselineRarity`, `mapGenRiverScale`, `mapGenRozmiarDims`, `mapGenAllDepositRarities`). Razem 686 wierszy. Funkcje na ścieżce wyznaczyło drzewo składni TypeScript z rozwiązywaniem symboli po wszystkich 541 plikach `gra/src`; graf obejmuje inicjalizatory stałych i kod poziomu modułu. Osobne wiersze mają zależności `generateMap`; zależności samych klastrów spoza 11 plików (nazwy miast i cywilizacji, `mapGenCapitalSepShortSideCoef`, trzy funkcje z `units/setup.ts`) nie leżą na tej ścieżce i wierszy nie mają.

Na ścieżce generacji i klastrów bez bezpośredniego dowodu z webu pozostają trzy funkcje: `eStartTypyCywilizacji` (gałąź zapasowa), `oceanConnectedMorseKeys` (tylko audyt) i `polarProximityTier`. Funkcje oznaczone „pośr." mają wektory tylko przez funkcję wołającą. 15 funkcji ścieżki rzek, m.in. `trySubdivideDryPatch`, `generatePhase3ShortRivers` i `addTributariesForMainRiver`, nie wykonało się w żadnym przypadku E2E; mają własne wektory.

## 4. Luki

Pomiar L1-L3: uruchomiony kod webu z pinu, trzy zestawy `genOpts` na tę samą mapę. „Opcje portu" to dokładnie to, co buduje `session_world_gen_options` dla parametrów domyślnych. Zgodność generatora Rust z webem dla takiego wejścia wynika z E2E; samego Rusta w tym temacie nie uruchamiano (NIE_ZMIERZONO wprost).

| Mapa | Złoża web / opcje portu | Heksy z innym terenem | z inną nazwą złoża | z inną nakładką | Wioski na innych heksach |
|---|---|---|---|---|---|
| Malenki Kontynenty 1234 | 502 / 384 | 3 | 389 | 152 | 54 |
| Malenki Kontynenty 42 | 506 / 374 | 0 | 362 | 160 | 0 |
| Malenki Pangea 1234 | 506 / 387 | 0 | 414 | 133 | 0 |
| Malenki Pangea 42 | 603 / 457 | 0 | 471 | 206 | 0 |
| Malenki Wyspy 1234 | 887 / 721 | 7 | 756 | 275 | 0 |
| Malenki Wyspy 42 | 837 / 674 | 3 | 651 | 279 | 0 |
| Malenki Ziemia 1234 | 252 / 203 | 0 | 184 | 76 | 0 |
| Malenki Ziemia 42 | 238 / 194 | 2 | 194 | 105 | 46 |
| Standardowy Kontynenty 42 | 2242 / 1758 | 16 | 1835 | 754 | 134 |

„Wioski na innych heksach" liczy heksy, na których wioska jest tylko w jednej z map. Ścieżki rzek są identyczne we wszystkich 9 przypadkach. Po dodaniu samego `worldDensity` = „Normalnie" do opcji portu wszystkie kolumny spadają do zera.

| Nr | Luka | Web | Port | Pozycja D4 |
|---|---|---|---|---|
| L1 | `worldDensity` pomijane przy samych „Normalnie"; mnożnik złóż 1 zamiast 1,35 | `main.ts:44444,44957`; warunek `newGameMapDefaults.ts:512-514`; `map-gen-params.json:19` | `D/playable_map_gen.rs:126` (`preset != default`); skutek `D/mapgen/params.rs:1038-1042`, `generate.rs:993-1001` | 6 |
| L2 | `difficulty`, `civTypesCount`, `cityStatesCount`, `villageRewardsEnabled` nie docierają do generatora | `main.ts:44960-44963`; użycie `generator.ts:661-682` | `D/playable_map_gen.rs:157-164` (`..default()`); użycie gotowe w `generate.rs:1011-1030` | 6 (trudność, chatki), 10 (liczby) |
| L3 | Ziemia: web przekazuje udział lądu 0,20, port pomija równy domyślnemu i bierze 0,21 | `main.ts:44959`, `newGameMapDefaults.ts:471-483` | `D/playable_map_gen.rs:129-137` | 6 (bez skutku na 2 zmierzonych seedach) |
| L4 | 8 terenów + las → 4 warianty; góry i polarny stają się przejezdne, bo `Hills`/`Plains` | `types/hex.ts`; koszty `units/setup.ts:619-657` | `playable_terrain_of` `D/playable_map_gen.rs:451-460`, `PlayableTerrain` `D/playable.rs:279-290` | 7 |
| L5 | złoża zapisane tylko w nakładce (glina, koń) nie trafiają do stanu | `hex.nakladka`, `map/mapSnapshot.ts` | `map_features_of_world` czyta tylko `zloze` (`D/playable_map_gen.rs:286-287`); `hex_record_to_generated_map` zostawia z nakładki samą flagę lasu | 7 lub 8 |
| L6 | rzeki i złoża nie wpływają na ruch, plony, bitwę, budowę i wybór miejsca na miasto przez AI | `terrainMoveCost` `units/setup.ts:638-644`; `game/economy.ts:446`; `ui/hexContextTooltip.ts:266`; `game/ai.ts:1445-1491` | `D/ai_turn_core.rs:1066-1097`; pełna lista w pozycji 8 | 8 |
| L7 | wioski nigdy nie znikają i nie dają nagród, a AI ich nie szuka | `checkVillageRewardAt` `main.ts:31794-31802`; sejw `:46704-46717`; AI `game/ai.ts:1371,4373,4427,4601,5754` | brak kodu; stan `D/playable.rs:352-356`; zwiad AI `D/ai_turn_core.rs:1270-1291` | 9 |
| L8 | brak `ensureDepositEraMeta` po generacji: na 9 mapach z tabeli wyżej 10-86 złóż cyny bez `zlozeMinEra` (pomiar niżej) | `main.ts:44973`, `map/deposit-era.ts:30` | funkcja istnieje (`D/mapgen/params.rs:1372`), bez wołającego poza testami; `D/render_frame.rs:440` oddaje pole puste | 8 |

Miara L8 (web z pinu, heksy, którym `ensureDepositEraMeta` dopisuje `zlozeMinEra` zaraz po `generateMap`; wszystkie to cyna): opcje portu / opcje webu.

| Mapa | Kontynenty 1234 | Kontynenty 42 | Pangea 1234 | Pangea 42 | Wyspy 1234 | Wyspy 42 | Ziemia 1234 | Ziemia 42 | Standardowy Kontynenty 42 |
|---|---|---|---|---|---|---|---|---|---|
| Malenki, a w ostatniej kolumnie Standardowy | 23 / 24 | 21 / 21 | 30 / 30 | 25 / 33 | 56 / 55 | 49 / 51 | 10 / 11 | 15 / 11 | 86 / 80 |

Miara L5 z wektorów M18-B (bez `genOpts`): nakładki gliny i koni to 97 z 384 złóż (Kontynenty 1234, 76×52) i 450 z 1617 (168×120). Żadna z nich nie ma pola `zloze`.

## 5. Pozycje D4 2-20

Wszystkie podane SHA integracji sprawdzono: `git merge-base --is-ancestor <SHA> 5aa0efdb9` = prawda.

| Poz. | Stan | Dowód i konkretna reszta |
|---|---|---|
| 2 M07C | DOMKNIĘTA | `edbd939e9f36716891c98bf6ca16c548e589718c` (A), `4d129b5ea2a8bf96dfa0eaafa54a5df270c3e9eb` (B). Reszta: brak |
| 3 M07D | DOMKNIĘTA | `beb6d264943717e45d85b4a06cf50f4a713092a7` (A), `d63449b49f5d5565fc6a33e8cae5b8f324325d0d` (B). Reszta: brak |
| 4 M07E1 | DOMKNIĘTA | `0f7e9f60da267cc38541769fb1f98fa33075a96f` (A), `b812be34e7e21ff6727875b7288dff14dd308490` (B). Reszta: brak |
| 5 M18 | DOMKNIĘTA | `7404302d143085433d9be3f4bf8cf9819248a68c` (A), `09d087b3e6e87de93900363202dcd57b9a640171` (B); zależności M07E2 `473d90bc308c32a6eee0ff1e6f06151344647d01`, `d3a9285fd5215a246787c7b34d00c9ee6a5e3cc5`, M08 `24cf537977270b543bb813f17a1cfa92942f094b`, `20b323b97cb84aa83a0db267ae0ff3cd78e34a21`, `3eec27aa6cc789cefa22b0cc571087b099398c77`, M13 `fa1b07aef99d7b68b444b4675fcb0a29afb3c2fc`, `5f0376fcc2e7a4619bc745da70068466c2dc4f0d`. Testy z niedomyślnymi `genOpts` należą do pozycji 6 i 14 |
| 6 GENOPTS-GENERATE | CZĘŚCIOWA | Jest: gęstości inne niż domyślne, udział lądu, etykieta rozmiaru (`5d05e63890fcdfd491e3a756cd6fbacea8fe04ac`, `f211501a523aee7f7361d0266911d7328aacb418`). Reszta: L1, L3 oraz trudność i chatki z L2 (`D/playable_map_gen.rs:77-91,113-165`; `GenOpts` nie ma tych pól: `D/map_generator.rs:340`); `NOT_IMPLEMENTED` w `D/playable.rs:214-221`; brak wektorów całej mapy z `genOpts` kreatora |
| 7 TERENY-8 | OTWARTA | L4. Rzutowanie `D/playable_map_gen.rs:451-460`; typ `D/playable.rs:279-290`. Odwzorowania u konsumentów: `D/playable_movement.rs:64-71`, `D/render_frame.rs:380-385,1350-1356,1419-1426`, `D/siege_battle_apply.rs:826-829`, `D/turn_war_inputs.rs:592-597`, `D/ai_turn_core.rs:1067-1071` (ocena heksu pod miasto: wszystko poza `Hills` liczone jak Równina, także las) i `:1121` (pomija tylko wodę), `D/ai_turn_attack.rs:285-290` (teren bitwy AI), `D/ai_auto_siege.rs:264-268`, `D/playable.rs:2530-2535` (rzut na `TerrainDto`, zapis gry), `D/save_migrations.rs:239-250` (`TerrainDto` też nie ma gór: przejezdne wszystko poza wodą), `D/siege_battle_apply.rs:1585-1588` (odwrót po bitwie: góry przejezdne). Przejezdność z samego `Water`: `is_passable` `D/playable.rs:286-290`, czytane w `D/ai_turn_exec.rs:558`, `D/playable_map_gen.rs:399,476`. Bez wołającego w sesji, ale z tym samym typem: `D/barbarians.rs:151-174` (tylko testy; las i woda dają błąd) i `D/ai_turn_exec.rs:150-157` (przez `build_ai_turn_input` `:326`, której nic nie woła). Lista: `grep PlayableTerrain::` po `rust-port/engine/src`, bez `fixture_session_map` i kodu testów. Sejw z „Forest" wymaga migracji |
| 8 RZEKI-ZLOZA-PLONY | OTWARTA | Dane w stanie są od `ee78b826481b7f9ee2cc9ef4f41ef15da601298a` (D2-A), czyta je tylko `snapshot_map_of` (`D/render_frame.rs:394-455`). Reszta: ruch `ruch_hex_of` `D/playable_movement.rs:77-91` (`rzeka` zawsze false, choć koszt rzeki jest gotowy w `D/pathfinding.rs:993-1000`); panel plonów `D/tile_yield_view.rs:132-142` (`river_present`, `zloze` puste); budowa ulepszeń `D/render_frame.rs:1450-1475`; teren bitwy `rzeka: false` `D/siege_battle_apply.rs:1068`; AI przy wyborze miejsca na miasto: `hex_city_score` `D/ai_turn_core.rs:1066-1097` (wołane `:1140`) nie ma premii za rzekę ani za złoża i deficyty, które daje web `game/ai.ts:1481-1491` (premie za glinę i rudę czytają nakładkę, więc zależą też od L5); ruch AI korzysta z tego samego `ruch_hex_of`; L5 i L8. Struktura `AiMap` (`D/ai_turn_exec.rs:193-200`) też nie ma tych pól, ale sesja jej nie używa. Moduły ekonomii tury czytają `river_present` i `zloze` (`D/turn_economy_loop.rs:589-592`), ale sesja nie symuluje fazy Economy, więc plony tury zależą też od działu D6 |
| 9 WIOSKI-ZDEJMOWANIE | OTWARTA | L7. Brak w porcie: zdjęcie po wejściu jednostki, nagrody, zbiór zebranych wiosek w sejwie. Sesja nie ma czego zdejmować „przy generacji": web też stawia wioski w generatorze i usuwa dopiero po wejściu jednostki. `RuchHex.wioska` `D/pathfinding.rs:774-781` zawsze false. AI nie idzie po wioski: `scout_step` `D/ai_turn_core.rs:1270-1291` tylko oddala się od miasta, a web `planScoutExploreStep` `game/ai.ts:1371-1382` (wołane `:4373`) najpierw kieruje zwiadowcę do najbliższej wioski; brak też marszu jednostek bojowych (web `:4427-4437` w fazie wyścigu, `:4601-4610` później) i miast-państw do wiosek na własnym terytorium (web `:5517-5530,5754`). Port zna fazę wyścigu (`D/ai_turn_core.rs:1468`), lecz używa jej tylko do kolejności zwiadowców i pominięcia patrolu (`:1587,1727`) |
| 10 CIV-PM-COUNT | CZĘŚCIOWA | Plan klastrów dostaje obie liczby: `D/playable.rs:1563-1564` → `D/playable_map_gen.rs:384-385`. Reszta: generator (wioski) ich nie dostaje, L2. „Trudność miast-państw: Wyłączone" nie zeruje liczby: web `main.ts:44436-44438`, port przekazuje `cityStatesCount` bez sprawdzenia `off` (`D/start_found.rs:62-69` traktuje `off` jak brak wyboru), a kreator wysyła wartość ≥ 1 (`src-tauri/frontend-v2/src/ui/newGameFlow.ts:2305-2307`) |
| 11 START-HEX | CZĘŚCIOWA | `find_best_player_start_hex` jest wierne (`p6_m10_start_scoring`), wpięte w `e1a488996aea69e10c35b5b73be584abb4c939ee`. W nowej grze web i port biorą start z planu klastra; `findBestPlayerStartHex` web woła tylko w `computeStartPlacements` (`units/setup.ts:522`) przy mapie startowej strony (`main.ts:2229`), a port tylko awaryjnie (`D/playable_map_gen.rs:560`). Gdy planu brak, web daje heks (0,0), port heks z punktacji. Reszta: test seedów na mapach pinu dla ścieżki `compute_clusters` → `player_start_hex` |
| 12 SEED-0 | DOMKNIĘTA | `e1a488996aea69e10c35b5b73be584abb4c939ee`. `D/playable.rs:1549-1551`, `D/playable_map_gen.rs:580-594`; testy `seed_zero_losuje_seed_jak_web_math_random_i_zapisuje_go_w_stanie` i `seed_niezerowy_jest_deterministyczny_i_zachowany_w_stanie` w `T/playable_map_generation.rs`. Świadoma różnica: wylosowane 0 staje się 1. `generate(0)` daje 42 jak web |
| 13 PRZELACZENIE-SESJI | CZĘŚCIOWA | Przełączenie: `e46f50e4cc7a11305e788e0cdbd86be856698f8a`. Sejw zapisuje mapę i znacznik; round-trip pól rzek/złóż/wiosek: `T/session_map_features.rs` `save_and_load_keep_map_features`. Reszta: usunięcie starej ścieżki (sekcja 6) wymaga decyzji o sejwach bez znacznika |
| 14 MAPA-ZLOTA-SEEDY | OTWARTA | Są 2 seedy × 4 typy na 76×52 i 1 seed na 168×120, bez `genOpts`. Brak 5 seedów × 3 rozmiarów, brak 108×74 i porównania mapy sesji z webem. `T/playable_mapgen_d1b.rs:98-112` to złote skróty portu, nie webu; naprawa L1 może je zmienić (teren i las pojedynczych heksów) |
| 15 WYDAJNOSC-GEN | OTWARTA | Dostępny tylko pomiar z raportu SESJA-MAPA-A (Obrona r2): 168×120 23,0 → 11,4 s. Web w wektorach M18-B: 150,5 s w node, na innej maszynie lub przy innym obciążeniu, więc liczby nie są porównywalne. Porównanie na jednej maszynie: NIE_ZMIERZONO |
| 16 PLAN-P6-25 | OTWARTA | `P6-25-MAPA-GAP.md` nie ma w drzewie bazy ani w dostępnej historii; zostały wiersze `dyspozycje/autobot/runs/R-RUSTPORT-P6-M00-MAPGEN-SZKIELET-Q1/p6-25-sec6-rows-m00-m18.txt`, czytane przez `T/p6_m00_skeleton.rs`. Numery są stare: `gen-helpers.ts` 12561 → 12771 linii, `clusters.ts` 4250 → 4373, `generator.ts` 848 → 856 |
| 17 KONTYNENTY-WYSPY | OTWARTA | Funkcje udziału lądu mają wektory (`p6_m06a5_*`, `p6_m06a6_pangea`, `p6_m06b2_enforce`), brak mapy całościowej dla skrajnych 20% i 80%. Przepływ suwaka do generatora działa (`D/playable_map_gen.rs:128-162`), z wyjątkiem L3 |
| 18 BIOMY-KLIMAT | OTWARTA | Brak statystyki. Równość bajtowa terenu z E2E dotyczy 9 map; najpierw L1, bo zmienia pojedyncze heksy |
| 19 ZLOZA-ROZKLAD | OTWARTA | Brak statystyki. L1 zaniża liczbę złóż o 18-26% na 9 zmierzonych mapach, L5 usuwa ze stanu glinę i konie |
| 20 RAPORT-PARYTET-MAPGEN | OTWARTA | Zależy od pozostałych pozycji |

Proponowana kolejność: 6 razem z 10 (jedno miejsce w kodzie), potem 14, dalej 7, 8, 9. Naprawa L1 zmieni mapę dla sesji ze znacznikiem 1 utworzonych wcześniej, a jeszcze przed założeniem pierwszego miasta: `found_first_city` odtworzy ją z nowymi opcjami. Rozwiązaniem technicznym jest osobny numer znacznika.

## 6. Pozostałe użycia starej ścieżki

| Miejsce | Użycie | Powód |
|---|---|---|
| `D/playable_map_gen.rs:192-196` | jedyne produkcyjne wywołanie `generate_map_opts`, gdy znacznik = `SESSION_MAP_GENERATOR_LEGACY` | odtworzenie mapy starego sejwu |
| `D/playable_map_gen.rs:147` | stała LEGACY = 0 | znacznik |
| `D/playable.rs:898-899` | `#[serde(default)] map_generator` → 0 przy braku pola | sejwy sprzed `e46f50e4c` |
| `D/playable/first_city.rs:112-118` | `regenerate_session_generated_map` ze znacznikiem z planu | potrzebny pełny teren (góry, polarny), którego stan nie ma; po pozycji 7 zbędne |
| `D/map_generator.rs:317-333` | `MapGenerator::generate`, `generate_map` → `generate_map_opts` | publiczne API bez wołającego w sesji; eksport `rust-port/engine/src/lib.rs:54-57`, `D/mod.rs:273` |
| `D/map_generator.rs:389` i dalej | uproszczony rdzeń z kopiami masek i klasyfikacji (`:558,670,891,943,980,986`) | ciało starej ścieżki; typy `GeneratedMap`, `Terrain`, `Mulberry32`, `GenOpts` z tego pliku są nadal potrzebne |
| `rust-port/engine/benches/engine_modules.rs:46` | `generate_map(32, 24, ..)` | benchmark mierzy stary rdzeń, nie generator sesji |
| `T/playable_mapgen_d1b.rs:66-95,246-267` | znacznik LEGACY, `generate_map` | złote skróty i sejw bez znacznika |
| `T/map_generator.rs`, `T/mapgen_gen_opts.rs`, `T/parity_suite.rs:67,89` | `generate_map`, `generate_map_opts` | testy starego rdzenia |

Nowe sesje dostają zawsze znacznik FAITHFUL (`D/playable.rs:930,986`; generacja `D/playable_map_gen.rs:530`). Osobną, testową ścieżką jest `fixture_session_map` (`D/playable_map_gen.rs:728`), używana przy `fixture_map` w `bridge.rs:1575,1601`.

## 7. Kandydaci (spoza rejestru, bez rozpoczynania prac)

- K1. „Trudność miast-państw: Wyłączone" nie działa w sesji (opis w pozycji 10). Skutek w grze: miasta-państwa powstają mimo wyłączenia. Można dołączyć do pozycji 10.
- K2. `ruch_hex_of` ma komentarz „brak rzek w stanie" (`D/playable_movement.rs:73-76`), nieprawdziwy od D2-A. Podobnie komentarze `D/render_frame.rs:1428-1434` i nagłówek `D/playable_map_gen.rs:1-9`.
- K3. `buildClusterSpawnPlan` w pinie 07d2fbd72 ma już jeden globalny zbiór nazw miast (`cluster-spawn.ts:408-416`), port trzyma zbiór per cywilizacja (`D/mapgen/cluster_compute.rs:1566-1570`). Ostateczne nazwy sesji nadaje potem `StartCityNamePicker` z globalnym zbiorem; czy wynik jest równy webowi: NIE_ZMIERZONO.
- K4. Benchmark `engine_modules.rs:46` warto przenieść na `mapgen::generate::generate` (związek z pozycją 15).
- K5. Numery linii webu w komentarzach `generate.rs` i `playable_map_gen.rs` nie pasują do pinu.
- K6. `D/mapgen/coast.rs` jest pusty, a jego zakres leży w `landsea.rs`. Usunięcie wymaga zmiany wierszy P6-25, bo `p6_m00_skeleton` sprawdza listę plików.
- K7. Pole `pin` w JSON wektorów M09-M12 i P6.1C ma wartość `edb8fb56`, choć pliki zregenerowano z 23dd158e9 (commit `08ba9f38d`).

## 8. Metoda i ograniczenia

- Web wypakowany z pinu przez `git archive`; funkcje, linie i graf wywołań z kompilatora TypeScript 5.4. Generator uruchomiony w node 22 przez esbuild, pokrycie funkcji z profilera V8.
- Osiągalność w Rust wyznaczył skrypt po nazwach z rozstrzyganiem `use` i pliku. To przybliżenie: wszystkie pary „web na ścieżce, port nieosiągalny" przejrzano ręcznie (uwagi w Dodatku A). Kolumna „sesja" nie mówi, że funkcja wykona się przy każdych parametrach.
- Uwagi „bez wołających w gra/src" i lista „web: plik:linie" pochodzą z tego samego grafu: odwołania w całym `gra/src` (także `main.ts`, `ui`, `render`, `game`), bez importów, typów i odwołań funkcji do samej siebie.
- „W" oznacza, że plik testu z wektorami wymienia funkcję; nie oceniano pokrycia gałęzi. Porównanie pinów dotyczy treści danej funkcji bez jej zależności.
- Testów Rust nie uruchamiano (temat bez cargo); ich zielony stan pochodzi z raportów Final Control i nie był tu potwierdzany.

## Dodatek A. Funkcja po funkcji

Legenda: **ścieżka** G = osiągalna z `generateMap`, K = z `buildClusterSpawnPlan`, S = z `findBestPlayerStartHex`, `-` = żadna z nich. **sesja** T = osiągalna z `PlayableGame::new_with_entropy` lub `found_first_city` ścieżką bez `generate_map_opts`; T* = sesja wykonuje to samo przez funkcję wewnętrzną podaną w uwadze; N = nie; nd = nie dotyczy. **dowód** E2E = web wykonał funkcję w 9 przypadkach M18-B, a cała mapa portu jest z nimi porównana; W = plik testu z wektorami webu odwołuje się do funkcji, po `@` pin kodu webu, a treść funkcji nie zmieniła się między tym pinem i `07d2fbd72`; W-STARY = treść zmieniła się po pinie wektorów; pośr. = funkcja prywatna, wektory ma tylko wołająca; niezmierzona = brak dowodu. `*` przy nazwie = eksportowana. Ścieżki portu względem `rust-port/engine/src/domain/`.

### generator.ts (6)

| linia | funkcja | ścieżka | port | sesja | dowód | uwaga |
|---|---|---|---|---|---|---|
| 150-764 | `generateMap`* | G | mapgen/generate.rs:765 | T | E2E; W p6_m18_a_generate@07d2fbd72, p6_m18_b_generate@07d2fbd72 | `generate`; opcje z sesji niepełne (luki L1-L3) |
| 798-800 | `normMenuLabel` | G | (wchłonięte) | T | E2E | wchłonięte w `rozmiar_from_menu_label` (params.rs) |
| 806-815 | `rozmiarFromMenuLabel`* | G | mapgen/params.rs:254 | T | E2E; W p6_m02_generator@edb8fb56 |  |
| 817-820 | `rozmiarToDims`* | G | mapgen/params.rs:267 | T | E2E; W p6_m02_generator@edb8fb56 |  |
| 823-825 | `menuLabelToDims`* | G | mapgen/params.rs:273 | T | E2E; W p6_m02_generator@edb8fb56 |  |
| 837-851 | `generujSwiat`* | - | playable_map_gen.rs:182 | T | niezmierzona | `session_generated_map_with_features`; losowanie seeda 0 wcześniej w playable.rs:1549-1551 |

### gen-helpers.ts (448)

| linia | funkcja | ścieżka | port | sesja | dowód | uwaga |
|---|---|---|---|---|---|---|
| 57-65 | `mulberry32`* | GK | map_generator.rs:Mulberry32 (typ) | T | E2E | strumień współdzielony przez `GenRng` (generate.rs:100-125) |
| 72-80 | `buildPermTable`* | G | mapgen/prims.rs:57 | T | E2E; W p6_m01_prims@edb8fb56, p6_m03_centers@edb8fb56 |  |
| 83-86 | `cosLerp`* | G | mapgen/prims.rs:70 | T | E2E; W p6_m01_prims@edb8fb56 |  |
| 89-106 | `valueNoise2D`* | G | mapgen/prims.rs:278 | T | E2E; W p6_m01_prims@edb8fb56 |  |
| 109-118 | `fbm`* | G | mapgen/prims.rs:300 | T | E2E; W p6_m01_prims@edb8fb56 |  |
| 135-140 | `hexDistanceAxial`* | GK | mapgen/prims.rs:319 | T | E2E; W p6_m13_b@07d2fbd72, p6_m01_prims@edb8fb56 |  |
| 152-154 | `isWaterTerrainLocal` | GK | mapgen/landsea.rs:53<br>mapgen/prims.rs:346 | T | E2E; W p6_m08_a@07d2fbd72, p6_m08_c@07d2fbd72 |  |
| 157-159 | `hexKey`* | GK | mapgen/prims.rs:332 | T | E2E; W p6_m07e1_a@07d2fbd72, p6_m07e1_b@07d2fbd72 |  |
| 193-213 | `climateBandAt`* | G | mapgen/prims.rs:361 | T | E2E; W p6_m01_climate@edb8fb56 |  |
| 216-221 | `climateZoneAt`* | - | - | nd | — | nie dotyczy generacji: jedyny wołający `render/mapRenderStyle.ts:isWarmJungleForestHex`; brak portu pod tą nazwą |
| 223-225 | `isPolarClimateBand`* | G | mapgen/prims.rs:341 | T | E2E; W p6_m01_climate@edb8fb56 | const fn, wołana w prims.rs:401 |
| 228-231 | `latitudinalOceanBufferRows`* | G | mapgen/prims.rs:351 | T | E2E; W p6_m01_earth_mask@edb8fb56, p6_m06a3_climate@edb8fb56 |  |
| 233-236 | `isInLatitudinalOceanBuffer`* | G | mapgen/terrain_class.rs:465 | T | E2E; W p6_m04_border@edb8fb56 |  |
| 238-242 | `climateForestThreshold` | - | mapgen/prims.rs:397 | N | W p6_m01_climate@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 244-246 | `canAssignClimateDesert` | G | mapgen/prims.rs:410 | T | E2E; W p6_m01_climate@edb8fb56 |  |
| 268-278 | `defaultShapeParams`* | G | mapgen/masks.rs:813 | T | E2E; W p6_m03_centers@edb8fb56, p6_m03_masks@edb8fb56 |  |
| 284-291 | `landMaskAt`* | - | mapgen/masks.rs:830 | N | W p6_m03_centers@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 324-328 | `continentCenterCount`* | G | mapgen/masks.rs:868 | T | E2E; W p6_m03_centers@edb8fb56 |  |
| 334-393 | `buildContinentCenters`* | G | mapgen/masks.rs:888 | T | E2E; W p6_m03_centers@edb8fb56 |  |
| 399-423 | `buildFiveZoneContinentCenters`* | G | mapgen/masks.rs:974 | T | E2E; W p6_m03_centers@edb8fb56, p6_m03_masks@edb8fb56 |  |
| 426-442 | `nearestContinentZoneIndex`* | G | mapgen/masks.rs:1007 | T | E2E; W p6_m03_centers@edb8fb56 |  |
| 444-453 | `secondNearestContinentDist` | G | mapgen/masks.rs:1022 | T | E2E; W p6_m03_centers@edb8fb56 |  |
| 460-489 | `landMaskKontynenty`* | G | mapgen/masks.rs:1051 | T | E2E; W p6_m03_masks@edb8fb56, p6_m03_strait@edb8fb56 |  |
| 499-510 | `mapIsotropicFromCenter`* | G | mapgen/masks.rs:1094 | T | E2E; W p6_m03_centers@edb8fb56 |  |
| 513-524 | `normToIsotropic` | G | mapgen/masks.rs:1103 | T | E2E; W p6_m03_centers@edb8fb56 |  |
| 543-545 | `pangeaLandT` | G | mapgen/masks.rs:1129 | T | E2E; W p6_m03_centers@edb8fb56, p6_m03_edges@edb8fb56 |  |
| 553-582 | `pangeaLandLayoutParams`* | G | mapgen/masks.rs:1135 | T | E2E; W p6_m03_centers@edb8fb56, p6_m03_edges@edb8fb56 |  |
| 584-627 | `buildPangeaBlobCenters`* | G | mapgen/masks.rs:1195 | T | E2E; W p6_m03_centers@edb8fb56, p6_m03_masks@edb8fb56 |  |
| 630-649 | `pangeaBlobScore` | G | mapgen/masks.rs:1245 | T | E2E; W p6_m03_masks@edb8fb56 |  |
| 656-685 | `landMaskPangea`* | G | mapgen/masks.rs:1286 | T | E2E; W p6_m03_masks@edb8fb56 |  |
| 693-724 | `buildSixteenGridIslandCenters`* | G | mapgen/masks.rs:1348 | T | E2E; W p6_m03_centers@edb8fb56, p6_m03_masks@edb8fb56 |  |
| 727-732 | `islandGridCellIndex`* | G | mapgen/masks.rs:1394 | T | E2E; W p6_m03_centers@edb8fb56 |  |
| 735-746 | `assignIslandGridIndices`* | G | mapgen/masks.rs:1403 | T | E2E; W p6_m03_centers@edb8fb56 |  |
| 753-793 | `landMaskWyspy`* | G | mapgen/masks.rs:1415 | T | E2E; W p6_m03_masks@edb8fb56 |  |
| 812-823 | `landMaskZiemia`* | G | mapgen/masks.rs:1487 | T | E2E; W p6_m03_masks@edb8fb56 |  |
| 861-869 | `reliefElevGates` | G | mapgen/terrain_class.rs:484 | T | E2E; W p6_m04_classify@edb8fb56 |  |
| 889-891 | `terenCoverageCellSize`* | G | mapgen/terrain_class.rs:496 | T | E2E; W p6_m04_classify@edb8fb56 |  |
| 899-904 | `hashInt3` | G | mapgen/terrain_class.rs:505 | T | E2E; W p6_m04_classify@edb8fb56, p6_m06a3_climate@edb8fb56 |  |
| 911-915 | `terrainCellBias`* | G | mapgen/terrain_class.rs:516 | T | E2E; W p6_m04_classify@edb8fb56 |  |
| 917-921 | `terrainRownLakaJitter` | G | mapgen/terrain_class.rs:524 | T | E2E; W p6_m04_classify@edb8fb56 |  |
| 923-967 | `classifyTerrain`* | G | mapgen/terrain_class.rs:533 | T | E2E; W p6_m04_classify@edb8fb56 |  |
| 973-1004 | `classifyTerrainFlat`* | G | mapgen/terrain_class.rs:595 | T | E2E; W p6_m04_classify@edb8fb56 |  |
| 1012-1075 | `reapplyForestOverlay`* | G | mapgen/terrain_class.rs:643 | T | E2E; W p6_m04_reapply@edb8fb56 |  |
| 1109-1161 | `reapplyLandTerrain`* | G | mapgen/terrain_class.rs:781 | T | E2E; W p6_m04_reapply@edb8fb56 |  |
| 1172-1174 | `reliefLandFractions`* | G | mapgen/terrain_class.rs:868 | T | E2E; W p6_m04_classify@edb8fb56 |  |
| 1183-1185 | `mapBorderWidth`* | G | mapgen/masks.rs:741<br>mapgen/terrain_class.rs:904 | T | E2E; W p6_m03_masks@edb8fb56, p6_m04_classify@edb8fb56 |  |
| 1191-1195 | `marginLandCapForBorderDistance`* | G | mapgen/masks.rs:753<br>mapgen/terrain_class.rs:909 | T | E2E; W p6_m03_masks@edb8fb56, p6_m04_border@edb8fb56 |  |
| 1198-1202 | `marginScatterScore` | G | mapgen/terrain_class.rs:926 | T | E2E; W p6_m04_border@edb8fb56 |  |
| 1204-1211 | `countLandNeighborsInSet` | G | mapgen/terrain_class.rs:937 | T | E2E; W p6_m04_border@edb8fb56 |  |
| 1213-1227 | `keysAtBorderDistance` | G | mapgen/terrain_class.rs:951 | T | E2E; W p6_m04_border@edb8fb56 |  |
| 1233-1284 | `applyMarginalLandZoneCaps`* | G | mapgen/terrain_class.rs:982 | T | E2E; W p6_m04_border@edb8fb56 |  |
| 1287-1289 | `isInMapMarginZone`* | - | mapgen/terrain_class.rs:1084 | N | W p6_m04_border@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 1294-1300 | `landMaskBorderFade`* | G | mapgen/masks.rs:765 | T | E2E; W p6_m03_edges@edb8fb56, p6_m03_masks@edb8fb56 |  |
| 1303-1310 | `mapCenterRadialBias`* | - | mapgen/terrain_class.rs:1107 | N | W p6_m04_border@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 1313-1324 | `mapEdgeRectFade`* | G | mapgen/masks.rs:775 | T | E2E; W p6_m03_edges@edb8fb56, p6_m03_masks@edb8fb56 |  |
| 1326-1332 | `mapCenterDistanceNorm` | G | mapgen/terrain_class.rs:1144 | T | E2E; W p6_m04_border@edb8fb56 |  |
| 1334-1336 | `hexBorderDistance`* | G | mapgen/masks.rs:746<br>mapgen/terrain_class.rs:1153 | T | E2E; W p6_m03_masks@edb8fb56, p6_m04_border@edb8fb56 |  |
| 1338-1341 | `isInMapBorder`* | G | mapgen/terrain_class.rs:1158 | T | E2E; W p6_m04_border@edb8fb56 |  |
| 1344-1355 | `isReliefCandidateHex` | G | mapgen/terrain_class.rs:1164 | T | E2E; W p6_m04_border@edb8fb56 |  |
| 1357-1366 | `countMapBorderHexes`* | - | mapgen/terrain_class.rs:1172 | N | W p6_m04_border@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 1369-1385 | `findLandInMapBorder`* | - | mapgen/terrain_class.rs:1187 | N | W p6_m04_border@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 1388-1406 | `enforceMapBorderOcean`* | G | mapgen/terrain_class.rs:1207 | T | E2E; W p6_m04_border@edb8fb56 |  |
| 1411-1437 | `groupLandMassKeys`* | G | mapgen/relief.rs:196 | T | E2E; W p6_m05a_masses@edb8fb56 |  |
| 1440-1457 | `computeLandMassCentroid`* | G | mapgen/relief.rs:236 | T | E2E; W p6_m07d_b@07d2fbd72, p6_m07e1_a@07d2fbd72 |  |
| 1472-1537 | `continentCenterSquare`* | G | mapgen/relief.rs:294 | T | E2E; W p6_m07c_a@07d2fbd72, p6_m07c_b@07d2fbd72 |  |
| 1540-1553 | `hexDistanceToCenterSquare`* | G | mapgen/relief.rs:380 | T | E2E; W p6_m05a_masses@edb8fb56 |  |
| 1555-1559 | `isForestEligibleTerrain` | G | mapgen/generate.rs:736<br>mapgen/relief.rs:407 | T | E2E; W p6_m04_reapply@edb8fb56 |  |
| 1565-1582 | `landPartitionKeysForDistribution`* | G | mapgen/generate.rs:745<br>mapgen/relief.rs:419 | T | E2E; W p6_m04_reapply@edb8fb56, p6_m05a_masses@edb8fb56 |  |
| 1607-1618 | `applyReliefToLandKeys` | G | mapgen/relief.rs:522 | T | E2E; W p6_m05a_relief@edb8fb56 |  |
| 1620-1623 | `reliefBonusCapMountain` | G | mapgen/relief.rs:461 | T | E2E |  |
| 1625-1628 | `reliefBonusCapHighland` | G | mapgen/relief.rs:467 | T | E2E |  |
| 1636-1639 | `reliefSpreadCapMountain` | G | mapgen/relief.rs:506 | T | E2E |  |
| 1641-1644 | `reliefSpreadCapHighland` | G | mapgen/relief.rs:512 | T | E2E |  |
| 1646-1683 | `applyIronMountainsToLandKeys` | G | mapgen/relief.rs:569 | T | E2E; W p6_m05a_relief@edb8fb56 |  |
| 1685-1722 | `applyCopperHighlandsToLandKeys` | G | mapgen/relief.rs:612 | T | E2E; W p6_m05a_relief@edb8fb56 |  |
| 1724-1745 | `pickSpreadReliefKeys` | G | mapgen/relief.rs:658 | T | E2E; W p6_m05a_masses@edb8fb56 |  |
| 1750-1770 | `applyReliefByNoiseRank`* | G | mapgen/relief.rs:694 | T | E2E; W p6_m05a_relief@edb8fb56 |  |
| 1782-1784 | `minMountainsIronCell`* | G | mapgen/relief.rs:733 | T | E2E |  |
| 1786-1788 | `minHighlandsCopperCell`* | G | mapgen/relief.rs:738 | T | E2E |  |
| 1799-1803 | `waterCoverageCellSize`* | - | mapgen/relief.rs:753 | N | niezmierzona | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 1809-1813 | `ironCoverageCellSize`* | G | mapgen/relief.rs:758 | T | E2E |  |
| 1819-1823 | `copperCoverageCellSize`* | G | mapgen/relief.rs:763 | T | E2E |  |
| 1828-1830 | `reliefCoverageCellSize`* | - | mapgen/relief.rs:768 | N | niezmierzona | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 1833-1835 | `fairPlayResourceCellSize`* | G | mapgen/relief.rs:773 | T | E2E; W p6_m08_c@07d2fbd72 |  |
| 1838-1842 | `forestCoverageCellSize`* | G | mapgen/generate.rs:730<br>mapgen/relief.rs:778 | T | E2E; W p6_m08_c@07d2fbd72, p6_m04_reapply@edb8fb56 |  |
| 1844-1846 | `minLandHexesForFairPlayCell`* | G | mapgen/generate.rs:733<br>mapgen/relief.rs:783 | T | E2E; W p6_m04_reapply@edb8fb56 |  |
| 1848-1850 | `minLandHexesForReliefCell`* | G | mapgen/relief.rs:788 | T | E2E |  |
| 1852-1861 | `countMountainsInCell` | G | mapgen/relief.rs:801 | T | E2E; W p6_m05a_masses@edb8fb56 |  |
| 1863-1872 | `countHighlandsInCell` | G | mapgen/relief.rs:809 | T | E2E; W p6_m05a_masses@edb8fb56 |  |
| 1874-1879 | `cellHasMountain` | - | mapgen/relief.rs:817 | N | W p6_m05a_masses@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: gen-helpers.ts:cellHasReliefPackage |
| 1881-1886 | `cellHasHighland` | - | mapgen/relief.rs:822 | N | W p6_m05a_masses@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: gen-helpers.ts:cellHasReliefPackage |
| 1889-1895 | `cellHasIronPackage`* | G | mapgen/relief.rs:827 | T | E2E; W p6_m05a_masses@edb8fb56 |  |
| 1898-1904 | `cellHasCopperPackage`* | G | mapgen/relief.rs:836 | T | E2E; W p6_m05a_masses@edb8fb56 |  |
| 1907-1912 | `cellHasReliefPackage`* | - | mapgen/relief.rs:845 | N | W p6_m05a_masses@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 1920-1927 | `eligibleReliefLandCount` | G | mapgen/relief.rs:851 | T | E2E; W p6_m05a_masses@edb8fb56 |  |
| 1930-1935 | `eligibleDepositLandCount` | G | mapgen/relief.rs:858 | T | E2E; W p6_m05a_masses@edb8fb56 |  |
| 1938-1948 | `cellCanHostDepositPackage` | G | mapgen/relief.rs:863 | T | E2E; W p6_m05a_masses@edb8fb56 |  |
| 1950-1960 | `eligibleForestLandCount` | G | mapgen/relief.rs:876 | T | E2E; W p6_m05a_masses@edb8fb56 |  |
| 1962-1978 | `ironGridCoverageRatio`* | - | mapgen/relief.rs:915 | N | W p6_m05a_masses@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: gen-helpers.ts:reliefGridCoverageRatio |
| 1980-1996 | `copperGridCoverageRatio`* | - | mapgen/relief.rs:927 | N | W p6_m05a_masses@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: gen-helpers.ts:reliefGridCoverageRatio |
| 1999-2009 | `reliefGridCoverageRatio`* | - | mapgen/relief.rs:940 | N | W p6_m05a_masses@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: gen-helpers.ts:assertReliefGridCoverage |
| 2011-2022 | `assertReliefGridCoverage`* | - | mapgen/relief.rs:962 | N | W p6_m05a_masses@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 2024-2064 | `pickReliefForceHex` | G | mapgen/relief.rs:999 | T | E2E; W p6_m05a_cover@edb8fb56 |  |
| 2066-2120 | `forceReliefTypeInCell` | G | mapgen/relief.rs:1069 | T | E2E; W p6_m05a_cover@edb8fb56 |  |
| 2122-2134 | `forceIronMountainsInCell` | G | mapgen/relief.rs:1166 | T | E2E; W p6_m05a_cover@edb8fb56 |  |
| 2136-2148 | `forceCopperHighlandsInCell` | G | mapgen/relief.rs:1189 | T | E2E; W p6_m05a_cover@edb8fb56 |  |
| 2151-2162 | `forceReliefInCell` | - | mapgen/relief.rs:1212 | N | W p6_m05a_cover@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 2192-2194 | `isDepositProtectedFromOverflowCap` | G | mapgen/relief.rs:1251 | T | E2E |  |
| 2196-2231 | `capMountainOverflowInCell` | G | mapgen/relief.rs:1313 | T | E2E; W p6_m05a_cover@edb8fb56 |  |
| 2233-2268 | `capHighlandOverflowInCell` | G | mapgen/relief.rs:1336 | T | E2E; W p6_m05a_cover@edb8fb56 |  |
| 2270-2283 | `capIronCellReliefSpread` | G | mapgen/relief.rs:1358 | T | E2E; W p6_m05a_cover@edb8fb56 |  |
| 2286-2294 | `capReliefOverflowInCell` | - | mapgen/relief.rs:1378 | N | W p6_m05a_cover@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 2296-2329 | `ensureMassIronGridCoverage` | G | mapgen/relief.rs:1477 | T | E2E; W p6_m05a_cover@edb8fb56 |  |
| 2331-2364 | `ensureMassCopperGridCoverage` | G | mapgen/relief.rs:1502 | T | E2E; W p6_m05a_cover@edb8fb56 |  |
| 2371-2436 | `ensureReliefGridCoverage`* | G | mapgen/relief.rs:2139 | T | E2E; W p6_m05b_grow@edb8fb56 |  |
| 2492-2519 | `findSameTerrainClusters` | G | mapgen/relief.rs:1667 | T | E2E; W p6_m05b_helpers@edb8fb56 |  |
| 2522-2545 | `connectedComponentsWithin` | G | mapgen/relief.rs:1703 | T | E2E; W p6_m05b_helpers@edb8fb56 |  |
| 2562-2602 | `capMountainRangeClusterSize` | G | mapgen/relief.rs:1734 | T | E2E; W p6_m05b_helpers@edb8fb56 |  |
| 2618-2628 | `capReliefClusterSizeSafetyNet`* | G | mapgen/relief.rs:1786 | T | E2E; W p6_m05b_grow@edb8fb56 |  |
| 2631-2648 | `mountainRangeSeedCandidates` | G | mapgen/relief.rs:1797 | T | E2E; W p6_m05b_helpers@edb8fb56 |  |
| 2657-2688 | `walkMountainRange` | G | mapgen/relief.rs:1828 | T | E2E; W p6_m05b_helpers@edb8fb56 |  |
| 2699-2723 | `bfsExpandExclusion` | G | mapgen/relief.rs:1872 | T | E2E; W p6_m05b_helpers@edb8fb56 |  |
| 2738-2749 | `isExcludedForRegrow` | G | mapgen/relief.rs:1906 | T | E2E; W p6_m05b_helpers@edb8fb56 |  |
| 2757-2794 | `walkMountainRangeAvoiding` | G | mapgen/relief.rs:1926 | T | E2E; W p6_m05b_helpers@edb8fb56 |  |
| 2830-2936 | `regrowLostMountainClusters` | G | mapgen/relief.rs:1979 | T | E2E; W p6_m05b_helpers@edb8fb56 |  |
| 2965-3184 | `growMountainRanges`* | G | mapgen/relief.rs:2245 | T | E2E; W p6_m05b_grow@edb8fb56 |  |
| 3186-3200 | `assignContinentIndices`* | G | mapgen/landsea.rs:867 | T | E2E; W p6_m06a5_landfrac@edb8fb56 |  |
| 3202-3205 | `parseHexKey` | GK | mapgen/terrain_class.rs:232 | T | E2E; W p6_m04_border@edb8fb56 |  |
| 3207-3231 | `sortLandKeysForErosion` | G | mapgen/generate.rs:170<br>mapgen/landsea.rs:895 | T | E2E; W p6_m04_border@edb8fb56, p6_m06a5_landfrac@edb8fb56 |  |
| 3234-3241 | `isLandTerrain`* | G | mapgen/landsea.rs:64 | T | E2E; W p6_m06a_landsea@edb8fb56 |  |
| 3249-3251 | `isLandOrCoast`* | G | mapgen/landsea.rs:72 | T* | E2E; W p6_m06a_landsea@edb8fb56 | port wyspy woła równoważny warunek `!is_water_terrain_local` (landsea.rs:2634) |
| 3254-3262 | `defaultLandFractionForTyp`* | G | mapgen/params.rs:967 | T | E2E; W p6_m06a_landsea@edb8fb56 |  |
| 3268-3276 | `countLandSeaHexes`* | G | mapgen/landsea.rs:101 | T | E2E; W p6_m06a_landsea@edb8fb56 |  |
| 3288-3291 | `erodeTerrainRank` | G | mapgen/landsea.rs:124 | T | E2E; W p6_m04_border@edb8fb56, p6_m06a_landsea@edb8fb56 |  |
| 3294-3301 | `countMorseNeighbors` | G | mapgen/landsea.rs:140 | T | E2E; W p6_m04_border@edb8fb56, p6_m06a_landsea@edb8fb56 |  |
| 3304-3311 | `countLandNeighbors` | G | mapgen/landsea.rs:150 | T | E2E; W p6_m06a_landsea@edb8fb56 |  |
| 3313-3317 | `isCoastalLandHex` | G | mapgen/landsea.rs:160 | T | E2E; W p6_m08_a@07d2fbd72, p6_m06a_landsea@edb8fb56 |  |
| 3319-3323 | `isCoastalMorseHex` | G | mapgen/landsea.rs:168 | T | E2E; W p6_m06a_landsea@edb8fb56 |  |
| 3325-3330 | `setHexToMorze` | G | mapgen/terrain_class.rs:965 | T | E2E; W p6_m04_border@edb8fb56 |  |
| 3332-3336 | `setHexToLaka` | G | mapgen/terrain_class.rs:974 | T | E2E; W p6_m04_border@edb8fb56 |  |
| 3339-3357 | `enforceLatitudinalOceanBuffer`* | G | mapgen/landsea.rs:474 | T | E2E; W p6_m06a3_climate@edb8fb56 |  |
| 3360-3374 | `climateBandBaseTerrain` | G | mapgen/landsea.rs:503 | T | E2E; W p6_m06a3_climate@edb8fb56 |  |
| 3380-3413 | `applyClimateBandsToHexes`* | G | mapgen/landsea.rs:542 | T | E2E; W p6_m06a3_climate@edb8fb56 |  |
| 3418-3432 | `enforceEarthTemplateOnHexes`* | G | mapgen/landsea.rs:577 | T | E2E; W p6_m06a3_climate@edb8fb56 |  |
| 3444-3529 | `applyLandFractionByScore`* | G | mapgen/landsea.rs:956 | T | E2E; W p6_m06a5_landfrac@edb8fb56, p6_m06a5_landfrac_edge@edb8fb56 |  |
| 3532-3546 | `rebalanceLandFractionWithMargins`* | G | mapgen/landsea.rs:1082 | T | E2E; W p6_m06a5_landfrac@edb8fb56, p6_m06a5_landfrac_edge@edb8fb56 |  |
| 3551-3600 | `erodePangeaBboxLowScoreRim` | G | mapgen/landsea.rs:1123 | T | E2E; W p6_m06a6_pangea@edb8fb56 |  |
| 3606-3661 | `carvePangeaLongSideGulfs` | G | mapgen/landsea.rs:1193 | T | E2E; W p6_m06a6_pangea@edb8fb56 |  |
| 3667-3695 | `rebalanceLandFractionPangea`* | G | mapgen/landsea.rs:1794 | T | E2E; W p6_m06a9_landsea@edb8fb56 |  |
| 3705-3837 | `topUpPangeaLandFraction`* | G | mapgen/landsea.rs:1893 | T | E2E; W p6_repin4_vectors@23dd158e9 |  |
| 3851-3935 | `applyLandFractionByContinent`* | G | mapgen/landsea.rs:1291 | T | E2E; W p6_m06a6_pangea@edb8fb56 |  |
| 3941-4029 | `rebalanceLandSeaRatio`* | - | mapgen/landsea.rs:2115 | N | W p6_m06a9_edge@edb8fb56, p6_m06a9_landsea@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 4032-4034 | `isDryLandTerrain`* | G | mapgen/landsea.rs:77 | T | E2E; W p6_m06a_landsea@edb8fb56 |  |
| 4044-4066 | `applyCoastRing`* | G | mapgen/landsea.rs:176 | T | E2E; W p6_m06a_landsea@edb8fb56 |  |
| 4073-4096 | `applyDoubleCoastRing`* | G | mapgen/landsea.rs:201 | T | E2E; W p6_m06a_landsea@edb8fb56 |  |
| 4099-4115 | `findDryLandTouchingSea`* | G | mapgen/landsea.rs:227 | T | E2E; W p6_m06a_landsea@edb8fb56 |  |
| 4125-4173 | `sanitizeCoastHexes`* | G | mapgen/landsea.rs:246 | T | E2E; W p6_m06a_landsea@edb8fb56 |  |
| 4176-4211 | `oceanConnectedWaterKeys`* | G | mapgen/landsea.rs:295 | T | E2E; W p6_m07c_b@07d2fbd72, p6_m07d_a@07d2fbd72 |  |
| 4213-4246 | `oceanConnectedMorseKeys` | G | mapgen/landsea.rs:300 | N | niezmierzona | w webie na ścieżce tylko przez audyt `snapPangeaBagelAudit` |
| 4259-4271 | `findInlandWaterHexes`* | G | mapgen/landsea.rs:344 | T | E2E; W p6_m06a_landsea@edb8fb56 |  |
| 4273-4282 | `findInlandSeaHexes`* | G | mapgen/landsea.rs:354 | N | W p6_m06a_landsea@edb8fb56 | w webie na ścieżce tylko przez audyt `snapPangeaBagelAudit` |
| 4287-4300 | `removeInlandWaterPools`* | G | mapgen/landsea.rs:365 | T | E2E; W p6_m06a2_landsea@edb8fb56 |  |
| 4306-4333 | `purgeDesertEnclaveWater`* | G | mapgen/landsea.rs:608 | T | E2E; W p6_m06a4_landsea@edb8fb56 |  |
| 4339-4362 | `fillEnclosedWaterByLandNeighbors`* | G | mapgen/landsea.rs:379 | T | E2E; W p6_m06a2_landsea@edb8fb56 |  |
| 4365-4376 | `purgeInlandWaterForMultiLandTyp`* | G | mapgen/landsea.rs:738 | T | E2E; W p6_m06a4_chan@edb8fb56, p6_m06a4_trim@edb8fb56 |  |
| 4382-4420 | `applyJaggedCoastNoise`* | G | mapgen/landsea.rs:802 | T | E2E; W p6_m06a4_jagged@edb8fb56 |  |
| 4426-4464 | `removeSmallInlandWaterPools`* | G | mapgen/landsea.rs:414 | T | E2E; W p6_m06a2_landsea@edb8fb56 |  |
| 4470-4476 | `removeInlandSeaPools`* | G | mapgen/landsea.rs:461 | T | E2E; W p6_m06a2_landsea@edb8fb56 |  |
| 4479-4483 | `pangeaAnnularMaxCorridorWidth` | G | mapgen/landsea.rs:1431 | T | E2E; W p6_m06a7_annular@edb8fb56 |  |
| 4488-4514 | `groupDryLandMassKeys` | G | mapgen/landsea.rs:1458 | T | E2E; W p6_m06a8_landsea@edb8fb56, p6_m06a8_pomiary@edb8fb56 |  |
| 4521-4523 | `isPangeaBridgeWater` | G | mapgen/landsea.rs:1446 | T | E2E; W p6_m06a7_annular@edb8fb56 |  |
| 4525-4621 | `ensurePangeaSingleContinent`* | G | mapgen/landsea.rs:1497 | T | E2E; W p6_m06a8_landsea@edb8fb56, p6_m06a8_pomiary@edb8fb56 |  |
| 4623-4634 | `pangeaLandCentroid` | G | mapgen/landsea.rs:1631 | T | E2E |  |
| 4637-4660 | `pangeaRadialDryLandSteps` | G | mapgen/landsea.rs:1653 | T | E2E |  |
| 4662-4674 | `pangeaSeaHexIsAnnularCorridor` | G | mapgen/landsea.rs:1688 | T | E2E |  |
| 4680-4699 | `measurePangeaAnnularCorridorHexes`* | G | - | nd | — | diagnostyka audytu Pangei, bez wpływu na `hexes` |
| 4712-4714 | `startPangeaBagelAudit`* | - | - | nd | — | diagnostyka |
| 4716-4720 | `takePangeaBagelAuditSnaps`* | - | - | nd | — | diagnostyka |
| 4722-4739 | `snapPangeaBagelAudit`* | G | - | nd | — | diagnostyka (no-op bez startu audytu); pominięte w generate.rs:22-23 |
| 4745-4796 | `fillPangeaAnnularSeaCorridors`* | G | mapgen/landsea.rs:1709 | T | E2E; W p6_m06a9_edge@edb8fb56, p6_m06a9_landsea@edb8fb56 |  |
| 4799-4803 | `maxOceanBayDepth`* | - | mapgen/landsea.rs:2256 | N | W p6_m06b1_ocean@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 4809-4846 | `morseDepthFromMapBorder`* | G | mapgen/landsea.rs:668 | T | E2E; W p6_m06a4_trim@edb8fb56 |  |
| 4851-4868 | `trimEnclosedOceanOnly`* | G | mapgen/landsea.rs:715 | T | E2E; W p6_m06a4_trim@edb8fb56 |  |
| 4874-4905 | `purgeReliefValleyWater`* | G | mapgen/landsea.rs:2271 | T | E2E; W p6_m06b1_coast@edb8fb56 |  |
| 4911-4931 | `trimDeepOceanBays`* | G | mapgen/landsea.rs:2314 | T | E2E; W p6_m06b1_coast@edb8fb56 |  |
| 4937-4972 | `finalizeCoastAndInlandWater`* | G | mapgen/landsea.rs:2322 | T | E2E; W p6_m06b1_boundary@edb8fb56, p6_m06b1_coast@edb8fb56 |  |
| 4990-5051 | `thickenCoastAndSmoothInlets`* | G | mapgen/landsea.rs:2369 | T | E2E; W p6_m06b1_coast@edb8fb56 |  |
| 5065-5090 | `flattenFalseCoastalRiverNotches`* | G | mapgen/landsea.rs:2475 | T | E2E; W p6_m06b1_coast@edb8fb56 |  |
| 5096-5139 | `removeTinyLandIslands`* | G | mapgen/landsea.rs:2634 | T | E2E; W p6_m06b2_finalize@edb8fb56, p6_m06b2_tiny@edb8fb56 |  |
| 5142-5150 | `minTinyIslandHexesForTyp`* | G | mapgen/landsea.rs:2620 | T | E2E; W p6_m06b2_finalize@edb8fb56, p6_m06b2_tiny@edb8fb56 |  |
| 5156-5174 | `countOpenOceanLandSpecks`* | - | mapgen/landsea.rs:2701 | N | W p6_m06b2_specks@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: gen-helpers.ts:auditMapTerrainData |
| 5177-5197 | `purgeOpenOceanLandSpecks`* | G | mapgen/landsea.rs:2754 | T | E2E; W p6_m06b2_finalize@edb8fb56, p6_m06b2_specks@edb8fb56 |  |
| 5200-5219 | `finalizeLandMassAfterCoast`* | G | mapgen/landsea.rs:2714 | T | E2E; W p6_m06b2_finalize@edb8fb56 |  |
| 5229-5265 | `enforceTargetDryLandFraction`* | G | mapgen/landsea.rs:2524 | T | E2E; W p6_m06b2_enforce@edb8fb56 |  |
| 5271-5318 | `auditMapTerrainData`* | - | mapgen/rivers_a/walk.rs:349 | N | W p6_m07a_walk@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 5337-5342 | `riversQuotaForLandMass`* | - | mapgen/rivers_a/fields.rs:131 | N | W p6_m07a_rivers_a@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 5344-5348 | `hexAxialDistance` | G | mapgen/relief.rs:147<br>mapgen/rivers_a.rs:134 | T | E2E |  |
| 5354-5379 | `purgeOceanInsideEarthLandMask`* | G | mapgen/rivers_a.rs:152 | T | E2E; W p6_m07a_rivers_a@edb8fb56 |  |
| 5394-5408 | `purgeStrayLandOutsideEarthMask`* | G | mapgen/rivers_a.rs:196 | T | E2E; W p6_m07a_rivers_a@edb8fb56 |  |
| 5411-5426 | `landRiverRenderPath`* | - | mapgen/rivers_a.rs:398 | N | W p6_m07a_rivers_a@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: render/scene.ts:1318 |
| 5429-5439 | `countMediumInlandLandHexes`* | G | mapgen/rivers_a.rs:426 | T | E2E; W p6_m07a_rivers_a@edb8fb56 |  |
| 5445-5459 | `mediumRiverRenderPath`* | - | mapgen/rivers_a.rs:437 | N | W p6_m07a_rivers_a@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: render/scene.ts:1317 |
| 5462-5531 | `coastalRiverRenderPath`* | - | mapgen/rivers_a.rs:451 | N | W p6_m07a_rivers_a@edb8fb56, p6_m07a_rivers_a_caps@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 5533-5539 | `hasLandNeighborTouchingSea` | - | mapgen/rivers_a.rs:378 | N | niezmierzona | poza ścieżką `generateMap`/klastrów; web: gen-helpers.ts:coastalRiverRenderPath |
| 5542-5547 | `hasMorzeNeighborForRiverRender` | - | mapgen/rivers_a.rs:388 | N | niezmierzona | poza ścieżką `generateMap`/klastrów; web: gen-helpers.ts:coastalRiverRenderPath |
| 5550-5562 | `assertRiverPathAdjacent`* | - | mapgen/rivers_a.rs:225 | N | W p6_m07a_rivers_a@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: gen-helpers.ts:landRiverRenderPath, gen-helpers.ts:mediumRiverRenderPath |
| 5565-5587 | `splitAdjacentRiverChains`* | - | mapgen/rivers_a.rs:237 | N | W p6_m07a_rivers_a@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 5590-5604 | `sanitizeRiverPath`* | G | mapgen/rivers_a.rs:261 | T | E2E; W p6_m07a_rivers_a@edb8fb56 |  |
| 5607-5615 | `riverPathHasRevisitedHex`* | - | mapgen/rivers_a.rs:283 | N | W p6_m07a_rivers_a@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 5618-5659 | `repairRiverPathAdjacency`* | G | mapgen/rivers_a.rs:318 | T | E2E; W p6_m07a_rivers_a@edb8fb56, p6_m07a_rivers_a_caps@edb8fb56 |  |
| 5685-5687 | `mediumTributarySpacingHex`* | G | mapgen/rivers_a.rs:73 | T | E2E; W p6_m07a_rivers_a@edb8fb56 |  |
| 5693-5698 | `mediumTributaryMinNetLen`* | G | mapgen/rivers_a.rs:78 | T | E2E; W p6_m07a_rivers_a@edb8fb56 |  |
| 5704-5708 | `mainRiverCoastMouthMaxGapForDims`* | G | mapgen/rivers_a.rs:90 | T | E2E; W p6_m07a_rivers_a@edb8fb56, p6_m07a_rivers_a_caps@edb8fb56 |  |
| 5711-5727 | `riverPathRespectsSeaBuffer`* | G | mapgen/rivers_a/fields.rs:20 | T | E2E; W p6_m07a_rivers_a@edb8fb56 |  |
| 5730-5743 | `canRiverDrainStep` | G | mapgen/rivers_a/walk.rs:28 | T | E2E; W p6_m07a_walk@edb8fb56 |  |
| 5745-5761 | `isRiverDrainageGoal` | G | mapgen/rivers_a/walk.rs:52 | T | E2E; W p6_m07a_walk@edb8fb56 |  |
| 5764-5787 | `buildSeaDistanceField`* | GK | mapgen/cluster_compute.rs:243<br>mapgen/generate.rs:739 | T | E2E; W p6_m07c_b@07d2fbd72, p6_m07d_b@07d2fbd72 |  |
| 5790-5817 | `buildOpenOceanDistanceField`* | G | mapgen/rivers_a/fields.rs:60 | T | E2E; W p6_m07d_b@07d2fbd72, p6_m07e1_a@07d2fbd72 |  |
| 5824-5827 | `rpNow` | G | - | nd | — | profilowanie czasu |
| 5853-5867 | `rpEnsure` | G | - | nd | — | profilowanie czasu |
| 5869-5871 | `resetRiverProfileStats`* | - | mapgen/rivers_a/profile.rs:54 | N | W p6_m07a_grow@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 5873-5875 | `getRiverProfileStats`* | - | mapgen/rivers_a/profile.rs:60 | N | W p6_m07a_grow@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: gen-helpers.ts:formatRiverProfileReport |
| 5877-5902 | `formatRiverProfileReport`* | - | mapgen/rivers_a/profile.rs:115 | N | niezmierzona | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 5911-5929 | `buildRiverFieldCache`* | G | mapgen/rivers_a/fields.rs:116 | T | E2E; W p6_m07a_rivers_a@edb8fb56 |  |
| 5931-5940 | `inferMapDimsFromHexes` | G | mapgen/rivers_a/walk.rs:76 | T | W p6_m07a_walk@edb8fb56 |  |
| 5942-5944 | `isReliefRiverSource` | G | mapgen/rivers_a/walk.rs:93 | T | E2E; W p6_m07a_walk@edb8fb56 |  |
| 5947-5967 | `pathEndsAtSea`* | G | mapgen/rivers_a/walk.rs:100 | T | E2E; W p6_m07a_walk@edb8fb56 |  |
| 5997-5999 | `isReliefTerrain` | G | mapgen/rivers_a.rs:116 | T | E2E |  |
| 6012-6027 | `canRiverFlowThrough` | G | mapgen/rivers_a.rs:296 | T | E2E; W p6_m07a_rivers_a_caps@edb8fb56 |  |
| 6029-6031 | `riverStepDir` | G | mapgen/rivers_a/walk.rs:130 | T | E2E; W p6_m07a_walk@edb8fb56 |  |
| 6033-6035 | `sameRiverDir` | G | mapgen/rivers_a/walk.rs:135 | T | E2E; W p6_m07a_walk@edb8fb56 |  |
| 6037-6050 | `reconstructRiverPath` | G | mapgen/rivers_a/walk.rs:145 | T | E2E; W p6_m07a_walk@edb8fb56 |  |
| 6053-6122 | `growRiverInlandBeforeDrainage` | G | mapgen/rivers_a/grow.rs:414 | T | E2E; W p6_m07a_grow@edb8fb56 |  |
| 6125-6127 | `riverHexDirDelta` | G | mapgen/rivers_a/walk.rs:140 | T | E2E; W p6_m07a_walk@edb8fb56 |  |
| 6132-6165 | `estimateLandCentroidFromSeed` | G | mapgen/rivers_a/walk.rs:168 | T | E2E; W-STARY p6_m07a_cap@edb8fb56, p6_m07a_grow@edb8fb56 |  |
| 6167-6175 | `estimateLandCentroidFromMouth` | G | mapgen/rivers_a/walk.rs:247 | T* | W p6_m07a_walk@edb8fb56 | sesja woła `estimate_land_centroid_from_seed` z limitem odwiedzin (rivers_b/coast_grow.rs) |
| 6177-6190 | `scoreRiverStepTowardCentroid` | G | mapgen/rivers_a/walk.rs:259 | T | E2E; W p6_m07a_walk@edb8fb56 |  |
| 6192-6206 | `scoreRiverStepTowardCenterSquare` | G | mapgen/rivers_a/walk.rs:282 | T | E2E; W p6_m07a_walk@edb8fb56 |  |
| 6208-6218 | `scoreRiverStepTowardLandCenter` | G | mapgen/rivers_a/walk.rs:308 | T | E2E; W p6_m07a_walk@edb8fb56 |  |
| 6221-6230 | `riverGrowStepPassesSep`* | G | mapgen/rivers_a/grow.rs:222 | T | E2E; W p6_m07a_grow@edb8fb56 |  |
| 6249-6278 | `collectCoastInlandGrowCandidates` | G | mapgen/rivers_b/coast_grow.rs:44 | T* | E2E; W p6_m07b2_coast@edb8fb56 | sesja woła prywatne `collect_candidates` (rivers_b/coast_grow.rs:56), wspólne ciało |
| 6299-6326 | `collectInlandDrainGrowCandidates` | G | mapgen/rivers_a/grow.rs:321 | T | E2E; W p6_m07a_grow@edb8fb56 |  |
| 6332-6379 | `growRiverFromCoastInland` | G | mapgen/rivers_b/coast_grow.rs:148 | T | E2E; W p6_m07b2_coast@edb8fb56, p6_m07b2_q2r4@edb8fb56 |  |
| 6384-6424 | `traceRiverFromCoast` | G | mapgen/rivers_b/trace_coast.rs:30 | T | E2E; W p6_m07b3_q3@4bbef081d |  |
| 6427-6489 | `greedyRiverDrainToSea` | G | mapgen/rivers_b/trace_coast.rs:116 | T | E2E; W p6_m07b3_q3@4bbef081d |  |
| 6538-6633 | `aStarRiverToSea` | G | mapgen/rivers_b/astar.rs:104 | T | E2E; W p6_m07b3_q3@4bbef081d |  |
| 6636-6671 | `findRiverMeanderStep` | G | mapgen/rivers_b/meander.rs:18 | T | E2E; W p6_m07b2_coast@edb8fb56, p6_m07b2_q2r4@edb8fb56 |  |
| 6677-6717 | `injectRiverMeanders` | G | mapgen/rivers_b/extend.rs:26 | T | E2E; W p6_m07b3_q3@4bbef081d |  |
| 6720-6751 | `extendRiverToMinimumLength` | G | mapgen/rivers_b/extend.rs:82 | T | E2E; W p6_m07b3_q3@4bbef081d |  |
| 6753-6795 | `extendRiverToWybrzeze` | G | mapgen/rivers_b/extend.rs:126 | T | E2E; W p6_m07b3_q3@4bbef081d |  |
| 6798-6851 | `finishRiverMouthAtSea` | G | mapgen/rivers_b/extend.rs:184 | T | E2E; W p6_m07b3_q3@4bbef081d |  |
| 6858-6969 | `traceRiver`* | G | mapgen/rivers_b/trace.rs:35 | T | E2E; W p6_m07b4_q4@4bbef081d |  |
| 6972-7002 | `traceRiverForGridFill` | G | mapgen/rivers_b/trace.rs:209 | T | E2E; W p6_m07b4_q4@4bbef081d |  |
| 7005-7014 | `isRiverLandTerrain` | G | mapgen/relief.rs:154<br>mapgen/rivers_a.rs:121 | T | E2E |  |
| 7017-7044 | `collectFoothillRiverSources` | - | mapgen/rivers_b/sources.rs:17 | N | W p6_m07b4_q4@4bbef081d | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 7050-7073 | `collectPlainSpringSources` | - | mapgen/rivers_b/sources.rs:54 | N | W p6_m07b4_q4@4bbef081d | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 7076-7091 | `collectRiverSources` | - | mapgen/rivers_b/sources.rs:91 | N | W p6_m07b4_q4@4bbef081d | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 7093-7107 | `capRiverQuotas` | - | mapgen/rivers_b/quotas.rs:9 | N | W p6_m07b4_q4@4bbef081d | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 7110-7136 | `pickSpreadRiverSources` | - | mapgen/rivers_b/sources.rs:115 | N | W p6_m07b4_q4@4bbef081d | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 7139-7147 | `neighborDirIndex` | G | mapgen/rivers_a/grow.rs:40 | T | E2E; W p6_m07a_grow@edb8fb56 |  |
| 7154-7157 | `signedRiverDirDelta` | G | mapgen/rivers_a/grow.rs:52 | T | E2E; W p6_m07a_grow@edb8fb56 |  |
| 7159-7166 | `pathSegmentDirs` | G | mapgen/rivers_a/grow.rs:62 | T | E2E; W p6_m07a_grow@edb8fb56 |  |
| 7168-7174 | `pathSignedTurnDeltas` | G | mapgen/rivers_a/grow.rs:74 | T | E2E; W p6_m07a_grow@edb8fb56 |  |
| 7177-7199 | `isRiverWindowTurnAllowed` | G | mapgen/rivers_a/grow.rs:83 | T | E2E; W p6_m07a_grow@edb8fb56 |  |
| 7202-7212 | `riverSegmentUnitVector`* | G | mapgen/rivers_b/turn.rs:18 | T | E2E; W p6_m07b_turn@edb8fb56 |  |
| 7215-7223 | `riverPathHasSharpUTurn`* | G | mapgen/rivers_b/turn.rs:37 | T | E2E; W p6_m07b_turn@edb8fb56 |  |
| 7226-7242 | `riverPathViolatesTurnWindow`* | G | mapgen/rivers_b/turn.rs:53 | T | E2E; W p6_m07b_turn@edb8fb56 |  |
| 7245-7270 | `sanitizeRiverTurnWindow` | G | mapgen/rivers_b/window.rs:17 | T | E2E; W p6_m07b2_edges@edb8fb56, p6_m07b2_q2r4@edb8fb56 |  |
| 7273-7276 | `canReceiveRiverYieldMark` | G | mapgen/rivers_b/edges.rs:17 | T | E2E; W p6_m07b2_edges@edb8fb56 |  |
| 7278-7285 | `markRiverEdge` | G | mapgen/rivers_b/edges.rs:27 | T | E2E; W p6_m07b2_edges@edb8fb56 |  |
| 7288-7294 | `markRiverEdgePair` | G | mapgen/rivers_b/edges.rs:51 | T | E2E; W p6_m07b2_edges@edb8fb56 |  |
| 7297-7299 | `riverHexCornerStep` | G | mapgen/rivers_b/edges.rs:71 | T | E2E; W p6_m07b2_edges@edb8fb56 |  |
| 7301-7311 | `walkRiverHexPerimeter` | G | mapgen/rivers_b/edges.rs:81 | T | E2E; W p6_m07b2_edges@edb8fb56 |  |
| 7317-7343 | `riverCornersAlongHexEdges` | G | mapgen/rivers_b/edges.rs:100 | T | E2E; W p6_m07b2_edges@edb8fb56, p6_m07b2_q2r4@edb8fb56 |  |
| 7346-7350 | `riverEdgeBetweenCorners` | G | mapgen/rivers_b/edges.rs:150 | T | E2E; W p6_m07b2_edges@edb8fb56 |  |
| 7353-7362 | `riverTransitEdgeIndices` | G | mapgen/rivers_b/edges.rs:162 | T | E2E; W p6_m07b2_edges@edb8fb56 |  |
| 7365-7380 | `simplifyRiverRenderPath` | G | mapgen/rivers_b/edges.rs:179 | T | E2E; W p6_m07b2_edges@edb8fb56, p6_m07b2_q2r4@edb8fb56 |  |
| 7383-7399 | `markRiverTransitEdgesOnPath` | G | mapgen/rivers_b/edges.rs:211 | T | E2E; W p6_m07b2_edges@edb8fb56 |  |
| 7405-7416 | `syncRiverEdgeBonusHexes`* | G | mapgen/rivers_c/path.rs:27 | T | E2E; W p6_m07c_a@07d2fbd72 |  |
| 7419-7436 | `markRiverPath` | G | mapgen/rivers_c/path.rs:69 | T | E2E; W p6_m07c_a@07d2fbd72, p6_m07c_b@07d2fbd72 |  |
| 7442-7464 | `riverSegmentEdgeMarks` | G | mapgen/rivers_c/path.rs:92 | T | E2E; W p6_m07c_a@07d2fbd72 |  |
| 7474-7512 | `trimRiverPathRings` | G | mapgen/rivers_c/path.rs:119 | T | E2E; W p6_m07c_a@07d2fbd72 |  |
| 7515-7533 | `finalizeMainRiverPath` | G | mapgen/rivers_c/path.rs:163 | T | E2E; W p6_m07c_a@07d2fbd72, p6_m07e1_a@07d2fbd72 |  |
| 7541-7553 | `appendJunctionDownstreamHex` | G | mapgen/rivers_c/path.rs:206 | T | E2E; W p6_m07c_a@07d2fbd72 |  |
| 7560-7574 | `tributaryTouchesOceanReachable` | G | mapgen/rivers_c/path.rs:234 | T | E2E; W p6_m07c_a@07d2fbd72 |  |
| 7580-7603 | `finalizeTributaryPath` | G | mapgen/rivers_c/tributary.rs:104 | T | E2E; W p6_m07c_b@07d2fbd72 |  |
| 7606-7617 | `pathTouchesMainNetwork` | G | mapgen/rivers_c/path.rs:254 | T | E2E; W p6_m07c_a@07d2fbd72 |  |
| 7623-7634 | `trimMediumTailAlongMain` | G | mapgen/rivers_a/render_trim.rs:19 | T | E2E |  |
| 7639-7652 | `isMediumJoinTargetHex` | G | mapgen/rivers_c/wrap.rs:14 | T | E2E; W p6_m07c_a@07d2fbd72 |  |
| 7655-7662 | `isHexWrapTriplet` | G | mapgen/rivers_c/wrap.rs:34 | T | E2E; W p6_m07c_a@07d2fbd72 |  |
| 7667-7679 | `riverPathHasJoinHexWrap`* | - | mapgen/rivers_c/wrap.rs:47 | N | W p6_m07c_a@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 7684-7695 | `riverPathHasBranchHexWrap`* | - | mapgen/rivers_c/wrap.rs:68 | N | W p6_m07c_a@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 7700-7716 | `trimMediumJoinHexWrap`* | G | mapgen/rivers_c/wrap.rs:87 | T | E2E; W p6_m07c_a@07d2fbd72 |  |
| 7721-7736 | `trimMediumBranchHexWrap`* | G | mapgen/rivers_c/wrap.rs:115 | T | E2E; W p6_m07c_a@07d2fbd72 |  |
| 7739-7758 | `pickPerpDirTowardLandCenter` | G | mapgen/rivers_c/perp.rs:20 | T | E2E; W p6_m07c_a@07d2fbd72 |  |
| 7761-7767 | `mainFlowDirIndex` | G | mapgen/rivers_c/perp.rs:59 | T | E2E; W p6_m07c_a@07d2fbd72 |  |
| 7770-7776 | `perpendicularHexDirections`* | G | mapgen/rivers_c/perp.rs:69 | T | E2E; W p6_m07c_a@07d2fbd72 |  |
| 7779-7786 | `localMainFlowDirAt` | G | mapgen/rivers_c/perp.rs:80 | T | E2E; W p6_m07c_a@07d2fbd72 |  |
| 7789-7803 | `mediumPathEndHasRiverJunction` | G | mapgen/rivers_c/tributary.rs:142 | T | W p6_m07c_b@07d2fbd72 |  |
| 7806-7824 | `mediumEndsOrphanOnFlatLand` | G | mapgen/rivers_c/tributary.rs:167 | T | W p6_m07c_b@07d2fbd72 |  |
| 7845-7912 | `collectMediumTributaryGrowCandidates` | G | mapgen/rivers_c/tributary.rs:226 | T | E2E; W p6_m07c_b@07d2fbd72 |  |
| 7917-7979 | `growMediumTributaryFromMain`* | G | mapgen/rivers_c/tributary.rs:357 | T | E2E; W p6_m07c_b@07d2fbd72 |  |
| 7982-7986 | `mediumPathStartsOnMain`* | G | mapgen/rivers_c/tributary.rs:466 | T | E2E |  |
| 7989-7995 | `mediumTributaryNetHexCount`* | G | mapgen/rivers_c/tributary.rs:474 | T | E2E |  |
| 8000-8073 | `generateMediumTributariesFromMainRivers` | G | mapgen/rivers_c/medium.rs:79 | T | E2E; W p6_m07c_b@07d2fbd72 |  |
| 8076-8093 | `buildMediumRouteTargetKeys` | G | mapgen/rivers_c/medium.rs:233 | T | E2E; W p6_m07c_b@07d2fbd72 |  |
| 8096-8117 | `traceMediumRiver` | G | mapgen/rivers_c/medium.rs:262 | T | E2E; W p6_m07c_b@07d2fbd72 |  |
| 8123-8191 | `finalizeMediumPath` | G | mapgen/rivers_c/medium.rs:296 | T | E2E; W p6_m07c_b@07d2fbd72 |  |
| 8194-8203 | `trimMediumRenderPathAtMain`* | - | mapgen/rivers_a/render_trim.rs:41 | N | niezmierzona | poza ścieżką `generateMap`/klastrów; web: render/scene.ts:1314 |
| 8208-8247 | `finalizeShortPath` | G | mapgen/rivers_c/medium.rs:411 | T | W p6_m07c_b@07d2fbd72 |  |
| 8249-8293 | `networkDownstreamNeighbor` | G | mapgen/rivers_c/tributary.rs:45 | T | E2E; W p6_m07c_b@07d2fbd72 |  |
| 8296-8304 | `stripRiverMarksFromOpenSea`* | G | mapgen/rivers_c/trib_trace.rs:29 | T | E2E; W p6_m07c_b@07d2fbd72 |  |
| 8307-8311 | `clearRiverMarks`* | G | mapgen/rivers_c/trib_trace.rs:43 | T | E2E; W p6_m07c_b@07d2fbd72 |  |
| 8317-8321 | `tributaryCountForLength` | G | mapgen/rivers_c/trib_trace.rs:53 | T | W p6_m07c_b@07d2fbd72 |  |
| 8324-8378 | `aStarRiverToTarget` | G | mapgen/rivers_c/trib_trace.rs:88 | T | E2E; W p6_m07c_b@07d2fbd72 |  |
| 8380-8406 | `findTributarySource` | G | mapgen/rivers_c/trib_trace.rs:174 | T | W p6_m07c_b@07d2fbd72 |  |
| 8408-8428 | `traceTributary` | G | mapgen/rivers_c/trib_trace.rs:215 | T | E2E; W p6_m07c_b@07d2fbd72 |  |
| 8430-8483 | `addTributariesForMainRiver` | G | mapgen/rivers_c/trib_trace.rs:245 | T | W p6_m07c_b@07d2fbd72 |  |
| 8493-8498 | `riverCoverageCellSize`* | - | mapgen/rivers_d.rs:54 | N | W p6_m07d_a@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 8504-8509 | `riverTributaryCellSize`* | - | mapgen/rivers_d.rs:66 | N | W p6_m07d_a@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 8511-8524 | `landHexesByCoverageCell`* | G | mapgen/generate.rs:754<br>mapgen/relief.rs:168 | T | E2E; W p6_m07d_a@07d2fbd72, p6_m08_a@07d2fbd72 |  |
| 8541-8550 | `cellHasRiverHex`* | G | mapgen/rivers_d.rs:102 | T | E2E; W p6_m07d_a@07d2fbd72 |  |
| 8552-8554 | `coverageCellIndex` | G | mapgen/rivers_d.rs:109 | T | E2E |  |
| 8556-8564 | `isSparseMainCoverageCell` | G | mapgen/rivers_d.rs:119 | T | E2E; W p6_m07d_a@07d2fbd72 |  |
| 8566-8572 | `collectRiverHexKeys` | G | mapgen/rivers_d.rs:139 | T | E2E; W p6_m07c_b@07d2fbd72 |  |
| 8575-8587 | `collectPathHexKeysForKinds`* | G | mapgen/rivers_d.rs:149 | T | E2E; W p6_m07c_b@07d2fbd72 |  |
| 8589-8591 | `isNonMainRiverKind` | G | mapgen/rivers_d.rs:131 | T | E2E |  |
| 8594-8637 | `buildOceanReachableRiverHexKeys`* | G | mapgen/rivers_d.rs:181 | T | E2E; W p6_m07c_b@07d2fbd72 |  |
| 8640-8655 | `verifyRiverNetworkConnectivity`* | - | mapgen/rivers_d/checks.rs:37 | N | W p6_m07d_a@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 8660-8715 | `pruneOrphanRiverPaths`* | G | mapgen/rivers_d/prune.rs:80 | T | E2E; W p6_m07d_a@07d2fbd72 |  |
| 8725-8735 | `pathReachesRealSea`* | G | mapgen/rivers_d/prune.rs:139 | T | E2E; W p6_m07d_a@07d2fbd72 |  |
| 8745-8764 | `pruneRiversNotReachingRealSea`* | G | mapgen/rivers_d/prune.rs:159 | T | E2E; W p6_m07d_a@07d2fbd72 |  |
| 8771-8785 | `ensureRiverOutlets`* | G | mapgen/rivers_d/prune.rs:210 | T | E2E; W p6_m07d_a@07d2fbd72 |  |
| 8788-8794 | `scrubStrayRiverHexMarks` | G | mapgen/rivers_d/prune.rs:199 | T | E2E |  |
| 8797-8804 | `riverEdgeMarkedBoth` | - | mapgen/rivers_d/checks.rs:55 | N | W p6_m07d_a@07d2fbd72 | poza ścieżką `generateMap`/klastrów; web: gen-helpers.ts:checkRiverEdgeContinuity |
| 8813-8839 | `checkRiverEdgeContinuity`* | - | mapgen/rivers_d/checks.rs:70 | N | W p6_m07d_a@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 8846-8891 | `checkTributaryJunctions`* | - | mapgen/rivers_d/checks.rs:111 | N | W p6_m07d_a@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 8894-8934 | `pruneInvalidShortRiverPaths` | G | mapgen/rivers_d/prune.rs:228 | T | E2E; W p6_m07d_a@07d2fbd72 |  |
| 8937-9017 | `pruneInvalidMediumRiverPaths`* | G | mapgen/rivers_d/prune.rs:306 | T | E2E; W p6_m07d_a@07d2fbd72 |  |
| 9024-9054 | `checkNoRiverRings`* | - | mapgen/rivers_d/checks.rs:176 | N | W p6_m07d_a@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 9056-9070 | `countRiverOutletsToSea`* | - | mapgen/rivers_d/checks.rs:214 | N | W p6_m07d_a@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 9072-9087 | `medianRiverPathLength`* | - | mapgen/rivers_d/checks.rs:236 | N | W p6_m07d_a@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 9089-9095 | `collectRiverPathHexKeys`* | G | mapgen/rivers_d.rs:168 | T | E2E; W p6_m07c_b@07d2fbd72 |  |
| 9097-9124 | `rankNetworkJunctionCandidates` | G | mapgen/rivers_d/grid.rs:44 | T | E2E; W p6_m07d_b@07d2fbd72 |  |
| 9196-9211 | `nearestRiverHexDistance`* | G | mapgen/rivers_a/grow.rs:200 | T | E2E; W p6_m07a_grow@edb8fb56 |  |
| 9214-9234 | `isPathTooCloseToRiverHexes` | G | mapgen/rivers_d/grid.rs:90 | T | E2E; W p6_m07d_b@07d2fbd72, p6_m07e1_a@07d2fbd72 |  |
| 9237-9247 | `cellHasRiverSourceInCell`* | - | mapgen/rivers_d/grid.rs:115 | N | W p6_m07d_b@07d2fbd72 | poza ścieżką `generateMap`/klastrów; web: gen-helpers.ts:assertRiverGridCoverage, gen-helpers.ts:riverGridCoverageRatio |
| 9254-9267 | `pathHasValidRiverOutlet`* | G | mapgen/rivers_d/grid.rs:125 | T | E2E; W p6_m07d_b@07d2fbd72 |  |
| 9310-9385 | `buildGridRouteCandidates` | G | mapgen/rivers_d/grid.rs:220 | T | E2E; W p6_m07d_b@07d2fbd72 |  |
| 9388-9396 | `pickPhase2Route` | G | mapgen/rivers_d/grid.rs:385 | T | E2E; W p6_m07d_b@07d2fbd72 |  |
| 9399-9414 | `pickGeographicLongestRoute` | G | mapgen/rivers_d/grid.rs:401 | T | W p6_m07d_b@07d2fbd72 |  |
| 9417-9427 | `collectMassCoastalLandKeys` | - | mapgen/rivers_d/coast_gap.rs:98 | N | W p6_m07d_b@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 9430-9450 | `collectMassOceanCoastalLandKeys` | G | mapgen/rivers_d/coast_gap.rs:113 | T | E2E; W p6_m07d_b@07d2fbd72 |  |
| 9453-9465 | `buildCoastalAdjacency` | G | mapgen/rivers_d/coast_gap.rs:137 | T | E2E; W p6_m07d_b@07d2fbd72 |  |
| 9468-9491 | `largestCoastalComponent` | G | mapgen/rivers_d/coast_gap.rs:157 | T | E2E; W p6_m07d_b@07d2fbd72 |  |
| 9494-9519 | `coveredCoastalKeysFromMainRivers` | G | mapgen/rivers_d/coast_gap.rs:197 | T | E2E; W p6_m07d_b@07d2fbd72 |  |
| 9522-9546 | `coastalMouthDistances` | G | mapgen/rivers_d/coast_gap.rs:234 | T | E2E; W p6_m07d_b@07d2fbd72 |  |
| 9548-9562 | `worstCoastalMouthGap` | G | mapgen/rivers_d/coast_gap.rs:268 | T | E2E; W p6_m07d_b@07d2fbd72 |  |
| 9565-9574 | `farthestUncoveredCoastalHexes` | G | mapgen/rivers_d/coast_gap.rs:289 | T | E2E; W p6_m07d_b@07d2fbd72 |  |
| 9577-9598 | `worstMainRiverCoastMouthGapOnMass`* | G | mapgen/rivers_d/coast_gap.rs:318 | T | E2E; W p6_m07d_b@07d2fbd72 |  |
| 9601-9677 | `topUpMainRiverCoastMouthGapsOnce` | G | mapgen/rivers_d/coast_gap.rs:511 | T | E2E; W p6_m07d_b@07d2fbd72 |  |
| 9680-9709 | `topUpMainRiverCoastMouthGaps` | G | mapgen/rivers_d/coast_gap.rs:620 | T | E2E; W p6_m07d_b@07d2fbd72 |  |
| 9715-9794 | `refillMainRiverCoastMouthGapsOnMap`* | G | mapgen/rivers_e1/place.rs:322 | T | E2E; W p6_m07e1_a@07d2fbd72, p6_m07e1_b@07d2fbd72 |  |
| 9796-9803 | `setMassRiverTargets` | G | mapgen/rivers_e1/place.rs:72 | T | E2E; W p6_m07e1_a@07d2fbd72, p6_m07e2_b@07d2fbd72 |  |
| 9806-9821 | `collectCoastMouthCandidates` | G | mapgen/rivers_e1/place.rs:81 | T | E2E; W p6_m07e1_a@07d2fbd72 |  |
| 9824-9871 | `tryPlaceMainRiverAtMouth` | G | mapgen/rivers_d/coast_gap.rs:393 | T | E2E |  |
| 9874-9907 | `tryPlaceMainRiverFromCoast` | G | mapgen/rivers_e1/place.rs:211 | T | E2E; W p6_m07e1_a@07d2fbd72 |  |
| 9909-9952 | `tryPlaceGridSource` | G | mapgen/rivers_e1/place.rs:234 | T | E2E; W p6_m07e1_a@07d2fbd72, p6_m07e2_b@07d2fbd72 |  |
| 9955-9968 | `landMassHasMainRiver`* | G | mapgen/rivers_e1.rs:43 | T | E2E; W p6_m07e1_a@07d2fbd72 |  |
| 9971-9983 | `cellHasMainRiverSource`* | G | mapgen/rivers_e1.rs:64 | T | E2E; W p6_m07e1_a@07d2fbd72 |  |
| 9986-9992 | `cellHasMainRiver` | - | mapgen/rivers_e1.rs:85 | N | W p6_m07e1_a@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 9995-10001 | `cellHasRiverSource` | - | mapgen/rivers_e1.rs:95 | N | W p6_m07e1_a@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 10003-10015 | `isTooCloseToRiverSource` | G | mapgen/rivers_c/trib_trace.rs:65 | T | E2E; W p6_m07c_b@07d2fbd72 |  |
| 10017-10019 | `minLandHexesForRiverCell`* | G | mapgen/rivers_e1.rs:101 | T | E2E; W p6_m07e1_a@07d2fbd72 |  |
| 10024-10026 | `riverProximityMaxDist`* | G | mapgen/rivers_e1.rs:109 | T | E2E; W p6_m07e1_a@07d2fbd72 |  |
| 10029-10032 | `riverProximityEnforceTarget` | G | mapgen/rivers_e1.rs:114 | T | E2E; W p6_m07e1_a@07d2fbd72 |  |
| 10035-10046 | `riverTraceBudgetForSeaDist` | G | mapgen/rivers_d/coast_gap.rs:83 | T | E2E; W p6_m07d_b@07d2fbd72 |  |
| 10049-10051 | `isPangeaSingleMass` | G | mapgen/rivers_e1/perf.rs:51 | T | E2E |  |
| 10063-10076 | `buildRiverPerfCtx` | G | mapgen/rivers_e1/perf.rs:56 | T | E2E; W p6_m07e1_a@07d2fbd72 |  |
| 10085-10094 | `riverRoundProfile` | G | mapgen/rivers_e1/perf.rs:75 | T | E2E; W p6_m07e1_a@07d2fbd72 |  |
| 10096-10101 | `idleBreakLimit` | - | mapgen/rivers_e1/perf.rs:92 | N | W p6_m07e1_a@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 10104-10118 | `massRiverCoveragePasses` | G | mapgen/rivers_e1/perf.rs:113 | N | W p6_m07e1_a@07d2fbd72 | w webie tylko licznik paska postępu (`gen-helpers.ts:11802-11808`) |
| 10120-10130 | `riverProximityMaxRounds` | G | mapgen/rivers_e1/perf.rs:123 | T | E2E; W p6_m07e1_a@07d2fbd72 |  |
| 10132-10139 | `effectiveTopUpPasses` | G | mapgen/rivers_e1/perf.rs:141 | T | E2E; W p6_m07e1_a@07d2fbd72 |  |
| 10141-10148 | `effectiveFeederPasses` | G | mapgen/rivers_e1/perf.rs:152 | T | W p6_m07e1_a@07d2fbd72 |  |
| 10151-10153 | `riverAggressivePerf` | G | mapgen/rivers_e1/perf.rs:163 | N | W p6_m07e1_a@07d2fbd72 | w webie tylko pasek postępu (`gen-helpers.ts:11813-11832`) |
| 10156-10162 | `pangeaBootstrapRiverTarget` | - | mapgen/rivers_e1/perf.rs:168 | N | W p6_m07e1_a@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 10165-10172 | `pangeaMaxGridCellsToProcess` | - | mapgen/rivers_e1/perf.rs:181 | N | W p6_m07e1_a@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 10175-10177 | `pangeaBootstrapMaxConsecutiveFails` | G | mapgen/rivers_e1/perf.rs:191 | T | W p6_m07e1_a@07d2fbd72 |  |
| 10180-10185 | `pangeaBootstrapMouthMinSep` | G | mapgen/rivers_e1/perf.rs:196 | T | E2E; W p6_m07e1_a@07d2fbd72 |  |
| 10188-10193 | `pangeaCoastRiverGrowthCap` | G | mapgen/rivers_e1/perf.rs:208 | T | E2E; W p6_m07e1_a@07d2fbd72 |  |
| 10196-10204 | `riverGridCellAvgSeaDist` | G | mapgen/rivers_e1/proximity.rs:25 | T | E2E; W p6_m07e1_b@07d2fbd72 |  |
| 10210-10278 | `ensurePangeaInteriorMainRivers` | G | mapgen/rivers_e1/interior.rs:36 | T | E2E; W p6_m07e1_b@07d2fbd72 |  |
| 10280-10282 | `addPathKeysToSet` | G | mapgen/rivers_d/coast_gap.rs:76 | T | E2E; W p6_m07e1_a@07d2fbd72, p6_m07e1_b@07d2fbd72 |  |
| 10284-10289 | `dryPatchEnforceMaxRounds` | G | mapgen/rivers_e1/proximity.rs:37 | T | W p6_m07e1_b@07d2fbd72 |  |
| 10291-10296 | `proximityMopRounds` | G | mapgen/rivers_e1/proximity.rs:47 | T | E2E; W p6_m07e1_b@07d2fbd72 |  |
| 10299-10305 | `cellEligibleForRiverPlacement` | G | mapgen/rivers_e1/proximity.rs:57 | T | E2E; W p6_m07e1_b@07d2fbd72 |  |
| 10308-10310 | `isRiverProximityWalkTerrain` | G | mapgen/rivers_e1/proximity.rs:68 | T | E2E |  |
| 10313-10364 | `computeRiverProximityStats` | G | mapgen/rivers_e1/proximity.rs:95 | T | E2E; W p6_m07e1_b@07d2fbd72 |  |
| 10367-10374 | `maxLandHexDistanceToRiver`* | - | mapgen/rivers_e1/proximity.rs:186 | N | W p6_m07e1_b@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 10377-10382 | `findFarthestLandFromRiver` | - | mapgen/rivers_e1/proximity.rs:195 | N | W p6_m07e1_b@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 10385-10401 | `trySubdivideDryPatch` | G | mapgen/rivers_e1/interior.rs:155 | T | W p6_m07e1_b@07d2fbd72 |  |
| 10404-10430 | `assertRiverGridCoverage`* | - | mapgen/rivers_e1/proximity.rs:217 | N | W p6_m07e1_b@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 10433-10462 | `riverGridCoverageRatio`* | - | mapgen/rivers_e1/proximity.rs:254 | N | W p6_m07e1_b@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 10464-10471 | `countRiverGridCellsNeeded` | - | mapgen/rivers_e1/proximity.rs:307 | N | W p6_m07e1_b@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 10473-10492 | `expandRiverSourceCandidates` | G | mapgen/rivers_e1/place.rs:108 | T | E2E; W p6_m07e1_a@07d2fbd72 |  |
| 10495-10529 | `bfsNearestRiverHexOnLowland` | G | mapgen/rivers_e1/proximity.rs:322 | T | E2E; W p6_m07e1_b@07d2fbd72 |  |
| 10532-10576 | `bfsLowlandRiverPath` | G | mapgen/rivers_e2.rs:92 | T | E2E; W p6_m07e2_a@07d2fbd72 |  |
| 10581-10668 | `tryForceCellRiverConnection` | G | mapgen/rivers_e2.rs:359 | T | E2E; W p6_m07e2_a@07d2fbd72, p6_m07e2_b@07d2fbd72 |  |
| 10674-10676 | `isDryLandWithoutRiver` | G | mapgen/rivers_e2.rs:155 | T | E2E; W p6_m07e2_a@07d2fbd72 |  |
| 10679-10683 | `isDryLowlandPatchHex` | G | mapgen/rivers_e2.rs:160 | T | E2E; W p6_m07e2_a@07d2fbd72 |  |
| 10686-10713 | `maxDryLowlandPatchSize`* | G | mapgen/rivers_e2.rs:204 | T | E2E; W p6_m07e2_a@07d2fbd72, p6_m07e2_b@07d2fbd72 |  |
| 10716-10784 | `tryDrainDryPatchFromRelief` | G | mapgen/rivers_e2.rs:520 | T | E2E; W p6_m07e2_a@07d2fbd72, p6_m07e2_b@07d2fbd72 |  |
| 10787-10832 | `tryForceRiverThroughDryPatch` | G | mapgen/rivers_e2.rs:627 | T | E2E; W p6_m07e2_a@07d2fbd72 |  |
| 10834-10892 | `fillDryLowlandPatches` | G | mapgen/rivers_e2.rs:691 | T* | E2E; W p6_m07e2_a@07d2fbd72 | sesja woła `fill_inner` (rivers_e2.rs, `enforce_max_dry_lowland_patches`) |
| 10895-10921 | `enforceMaxDryLowlandPatches` | G | mapgen/rivers_e2.rs:809 | T | E2E; W p6_m07e2_a@07d2fbd72, p6_m07e2_b@07d2fbd72 |  |
| 10923-10951 | `findAllOversizedDryLandPatches` | G | mapgen/rivers_e2.rs:224 | T* | W p6_m07e2_a@07d2fbd72 | sesja woła `find_oversized_inner` (rivers_e2.rs:234) |
| 10953-10979 | `findLargestDryLowlandPatch` | G | mapgen/rivers_e2.rs:251 | T | E2E; W p6_m07e2_a@07d2fbd72 |  |
| 10981-11145 | `enforceHardRiverGridStarts` | - | mapgen/rivers_e2/generate.rs:389 | N | W p6_m07e2_b@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 11148-11166 | `listUnfilledRiverGridCells` | G | mapgen/rivers_e2/generate.rs:340 | T | E2E; W p6_m07e2_b@07d2fbd72 |  |
| 11172-11268 | `ensureRiverGridAndProximity` | G | mapgen/rivers_e2/generate.rs:658 | T | E2E; W p6_m07e2_b@07d2fbd72 |  |
| 11271-11359 | `bootstrapMainRiversFromCoast` | G | mapgen/rivers_e2/generate.rs:808 | T | E2E; W p6_m07e2_b@07d2fbd72 |  |
| 11362-11495 | `generatePhase1MainRivers` | G | mapgen/rivers_e2/generate.rs:1199 | T | E2E; W p6_m07e2_b@07d2fbd72 |  |
| 11498-11545 | `generatePhase3ShortRivers` | G | mapgen/rivers_e2/generate.rs:1370 | T | W p6_m07e2_b@07d2fbd72 |  |
| 11547-11676 | `ensureMassRiverGridCoverage` | G | mapgen/rivers_e2/generate.rs:1000 | T | E2E; W p6_m07e2_b@07d2fbd72 |  |
| 11683-11930 | `generateRivers`* | G | mapgen/rivers_e2/generate.rs:1659 | T | E2E; W p6_m07e2_b@07d2fbd72, p6_m08_b@07d2fbd72 |  |
| 11935-12081 | `topUpRiverGridCoverage`* | G | mapgen/rivers_e2/topup.rs:73 | T | E2E; W p6_m08_b@07d2fbd72 |  |
| 12224-12280 | `placeDeposits`* | G | mapgen/deposits.rs:381 | T | E2E |  |
| 12290-12294 | `depositRuleById` | G | mapgen/deposits.rs:483 | T | E2E; W p6_m08_a@07d2fbd72 |  |
| 12296-12301 | `hexCarriesDepositType` | G | mapgen/deposits.rs:491 | T | E2E; W p6_m08_a@07d2fbd72 |  |
| 12303-12313 | `cellCarriesDepositType` | G | mapgen/deposits.rs:508 | T | E2E; W p6_m08_a@07d2fbd72 |  |
| 12316-12318 | `nakladkaBlocksDepositSpawn` | G | mapgen/deposits.rs:351 | T | E2E; W p6_m08_a@07d2fbd72 |  |
| 12320-12327 | `hexCanAcceptDeposit` | G | mapgen/deposits.rs:526 | T | E2E; W p6_m08_a@07d2fbd72 |  |
| 12329-12339 | `applyDepositToHex` | G | mapgen/deposits.rs:356 | T | E2E; W p6_m08_a@07d2fbd72 |  |
| 12341-12343 | `forceDepositOnHex` | G | mapgen/deposits.rs:545 | T | E2E |  |
| 12345-12375 | `prepareTerrainForDeposit` | G | mapgen/deposits.rs:555 | T | E2E; W p6_m08_a@07d2fbd72 |  |
| 12377-12406 | `pickDepositBootstrapHex` | G | mapgen/deposits.rs:575 | T | E2E; W p6_m08_a@07d2fbd72 |  |
| 12408-12421 | `forceDepositInCell` | G | mapgen/deposits.rs:633 | T | E2E; W p6_m08_a@07d2fbd72 |  |
| 12423-12445 | `pickDepositForceHex` | G | mapgen/deposits.rs:604 | T | E2E; W p6_m08_a@07d2fbd72 |  |
| 12447-12455 | `cellHasForest` | G | mapgen/deposits.rs:656 | T | E2E; W p6_m08_a@07d2fbd72 |  |
| 12457-12474 | `depositGridCoverageRatio`* | - | mapgen/deposits.rs:665 | N | W p6_m08_a@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 12479-12536 | `ensureDepositGridCoverage`* | G | mapgen/coverage.rs:51 | T | E2E; W p6_m08_c@07d2fbd72 |  |
| 12538-12553 | `forestGridCoverageRatio`* | - | mapgen/coverage.rs:117 | N | W p6_m08_c@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 12558-12601 | `ensureForestGridCoverage`* | G | mapgen/coverage.rs:145 | T | E2E; W p6_m08_c@07d2fbd72 |  |
| 12608-12618 | `stripDepositsFromWater`* | G | mapgen/coverage.rs:203 | T | E2E; W p6_m08_c@07d2fbd72 |  |
| 12634-12669 | `relocateForestHorses`* | G | mapgen/coverage.rs:237 | T | E2E; W p6_m08_c@07d2fbd72 |  |
| 12672-12679 | `countDepositsOnWater`* | - | mapgen/coverage.rs:299 | N | W p6_m08_c@07d2fbd72 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 12705-12771 | `computeStartPositions`* | G | mapgen/starts.rs:47 | T | E2E; W p6_m13_a@07d2fbd72 |  |

### startScoring.ts (7)

| linia | funkcja | ścieżka | port | sesja | dowód | uwaga |
|---|---|---|---|---|---|---|
| 17-23 | `startRevealRadiusForDifficulty`* | - | mapgen/cluster_mass.rs:2734 | T | W p6_m10_start_scoring@23dd158e9 | poza ścieżką `generateMap`/klastrów; web: main.ts:3033,44381 |
| 29-31 | `hexAt` | S | (wchłonięte) | T | pośr. | wchłonięte: `GeneratedMap::tile` w cluster_mass.rs |
| 33-35 | `hasRiver` | S | mapgen/cluster_mass.rs:2743 | T | pośr. |  |
| 37-39 | `isArable` | S | mapgen/cluster_mass.rs:2747 | T | pośr. |  |
| 41-45 | `canFoundOnTerrain` | S | mapgen/cluster_mass.rs:2751 | T | pośr. |  |
| 51-95 | `scoreCityStartHex`* | S | mapgen/cluster_mass.rs:2757 | T | W p6_m10_start_scoring@23dd158e9 |  |
| 102-142 | `findBestPlayerStartHex`* | S | mapgen/cluster_mass.rs:2817 | T | W p6_m10_start_scoring@23dd158e9 |  |

### clusters.ts (102)

| linia | funkcja | ścieżka | port | sesja | dowód | uwaga |
|---|---|---|---|---|---|---|
| 89-96 | `rosterKluczeForStartEpoch`* | K | mapgen/cluster_mass.rs:817 | T | W p6_m10_masses@23dd158e9 |  |
| 155-162 | `mapSizeLabel` | K | mapgen/cluster_mass.rs:867 | T | W p6_m10_masses@23dd158e9 |  |
| 164-169 | `aktywneTypyFromSize` | K | mapgen/cluster_mass.rs:882 | T | W p6_m10_masses@23dd158e9 |  |
| 171-178 | `shuffleInPlace` | K | mapgen/cluster_rivals.rs:147 | T | W p6_m09_rivals@23dd158e9 |  |
| 195-212 | `reorderRosterByPreference`* | K | mapgen/cluster_mass.rs:835 | T | W p6_m10_masses@23dd158e9 |  |
| 253-258 | `qualifyingMassThreshold` | - | mapgen/cluster_mass.rs:988 | N | W p6_m10_masses@23dd158e9 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 261-266 | `foreignSpawnMassThreshold`* | K | mapgen/cluster_mass.rs:994 | T | W p6_m10_masses@23dd158e9 |  |
| 269-276 | `massQualifiesForForeignSpawn`* | K | mapgen/cluster_mass.rs:1000 | T | W p6_m10_masses@23dd158e9 |  |
| 279-289 | `buildMassHexIndex` | SK | mapgen/cluster_mass.rs:1013 | T | pośr. |  |
| 302-307 | `createMassLandCache`* | K | mapgen/cluster_mass.rs:1032 | T | W p6_m10_masses@23dd158e9 |  |
| 309-317 | `massLandCacheFromMasses`* | SK | mapgen/cluster_mass.rs:1037 | T | W p6_m10_masses@23dd158e9, p6_m10_placement@23dd158e9 |  |
| 321-325 | `resolveMassLandCache` | SK | mapgen/cluster_mass.rs:1056 | T | pośr. |  |
| 327-334 | `massContainingHex` | SK | mapgen/cluster_mass.rs:1064 | T | pośr. |  |
| 340-364 | `regionMassDominance`* | - | mapgen/cluster_mass.rs:1078 | N | W p6_m10_masses@23dd158e9 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 366-371 | `isSpawnHabitableTerrain` | SK | mapgen/cluster_mass.rs:1133 | T | W p6_m10_masses@23dd158e9 |  |
| 378-395 | `polarProximityTier`* | K | mapgen/cluster_mass.rs:1410 | T | niezmierzona |  |
| 402-422 | `localLandFraction`* | SK | mapgen/cluster_mass.rs:1146 | T | W p6_m10_masses@23dd158e9 |  |
| 424-432 | `passesLocalLandGate`* | SK | mapgen/cluster_mass.rs:1181 | T | W p6_m10_masses@23dd158e9 |  |
| 438-462 | `developmentSpaceScore`* | SK | mapgen/cluster_mass.rs:1193 | T | W p6_m10_masses@23dd158e9 |  |
| 465-468 | `massTypeCap`* | K | mapgen/cluster_mass.rs:1231 | T | W p6_m10_masses@23dd158e9 |  |
| 477-566 | `allocateTypyToMasses`* | K | mapgen/cluster_mass.rs:1247 | T | W p6_m10_masses@23dd158e9 |  |
| 569-578 | `qualifyingMassIndicesForSpawn`* | K | mapgen/cluster_mass.rs:1350 | T | W p6_m10_masses@23dd158e9 |  |
| 581-589 | `massSizeAtHex`* | SK | mapgen/cluster_mass.rs:1360 | T | W p6_m10_masses@23dd158e9 |  |
| 595-611 | `passesPlayerStartMassGate`* | SK | mapgen/cluster_mass.rs:1366 | T | W p6_m10_masses@23dd158e9 |  |
| 622-646 | `sortSpawnLandCandidates` | K | mapgen/cluster_mass.rs:1474 | T | W p6_m10_placement@23dd158e9, p6_m11_integration@23dd158e9 |  |
| 649-703 | `sortSpawnCandidatesWithSpreadBias` | K | mapgen/cluster_mass.rs:1519 | T | W p6_m10_placement@23dd158e9, p6_m11_integration@23dd158e9 |  |
| 705-718 | `pickTiedSpawnLandCandidate` | K | mapgen/cluster_mass.rs:1607 | T | W p6_m10_placement@23dd158e9 |  |
| 720-745 | `playerStartCandidatesOnMasses` | K | mapgen/cluster_mass.rs:1629 | T | W p6_m10_placement@23dd158e9 |  |
| 752-780 | `pickPlayerClusterCenter`* | K | mapgen/cluster_mass.rs:1665 | T | W p6_m10_placement@23dd158e9 |  |
| 787-790 | `dropPolarHexCandidates` | K | mapgen/cluster_mass.rs:1439 | T | pośr. |  |
| 793-831 | `pickBestLocalLandSpawn` | K | mapgen/cluster_mass.rs:1713 | T | W p6_m10_placement@23dd158e9 |  |
| 833-854 | `assignVoronoiRegions` | K | mapgen/cluster_mass.rs:1785 | T | W p6_m10_placement@23dd158e9, p6_m11_layout@23dd158e9 |  |
| 857-885 | `groupHabitableMasses`* | SK | mapgen/cluster_mass.rs:1807 | T | W p6_m10_masses@23dd158e9, p6_m10_placement@23dd158e9 |  |
| 887-892 | `massCentroid` | - | mapgen/cluster_mass.rs:1840 | T | W p6_m07d_b@07d2fbd72, p6_m07e1_a@07d2fbd72 | poza ścieżką `generateMap`/klastrów; web: clusters.ts:pickCenterInMass, clusters.ts:pickCenterInMassWithLandGate |
| 895-913 | `pickCenterInMass` | - | mapgen/cluster_mass.rs:1854 | N | W p6_m10_placement@23dd158e9 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 915-956 | `pickCenterInMassWithLandGate` | - | mapgen/cluster_mass.rs:1891 | N | W p6_m10_placement@23dd158e9 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 962-1033 | `pickCenterInMassSpread` | K | mapgen/cluster_mass.rs:1973 | T | W p6_m10_placement@23dd158e9 |  |
| 1036-1051 | `pickCenterOnLandPoolSpread` | K | mapgen/cluster_mass.rs:2094 | T | W p6_m10_placement@23dd158e9 |  |
| 1056-1129 | `balanceClusterSpread` | K | mapgen/cluster_mass.rs:2128 | T | W p6_m10_placement@23dd158e9 |  |
| 1134-1186 | `enforceQuarterSpreadOnCenters` | K | mapgen/cluster_mass.rs:2242 | T | W p6_m10_placement@23dd158e9 |  |
| 1193-1392 | `placeClusterCentersAcrossLandmasses` | K | mapgen/cluster_mass.rs:2401 | T | W p6_m10_placement@23dd158e9, p6_m11_integration@23dd158e9 |  |
| 1395-1398 | `clusterPackRadius`* | K | mapgen/cluster_rivals.rs:157 | T | W p6_m09_rivals@23dd158e9 |  |
| 1401-1403 | `clusterCityStateRadius`* | - | mapgen/cluster_layout.rs:140 | N | W p6_m11_gates@23dd158e9 | poza ścieżką `generateMap`/klastrów; web: main.ts:41219,41242,41255 |
| 1409-1412 | `clusterHubChainReachHex`* | - | mapgen/cluster_layout.rs:145 | N | W p6_m11_gates@23dd158e9 | poza ścieżką `generateMap`/klastrów; web: clusters.ts:clusterCohesionMaxHex |
| 1418-1427 | `capitalMinSeaDist`* | K | mapgen/cluster_layout.rs:151 | T | W p6_m11_gates@23dd158e9 |  |
| 1433-1435 | `capitalMaxSeaDist`* | K | mapgen/cluster_layout.rs:164 | N | W p6_m11_gates@23dd158e9 | w webie wynik nieużywany: `maxSeaDist` w `computeClusters` (`clusters.ts:3578`) bez odczytu |
| 1443-1451 | `capitalMinSeaDistForMap`* | K | mapgen/cluster_layout.rs:176 | T | W p6_m11_gates@23dd158e9 |  |
| 1453-1461 | `capitalMaxSeaDistForMap`* | K | mapgen/cluster_layout.rs:184 | N | W p6_m11_gates@23dd158e9 | j.w. (`clusters.ts:3578` bez odczytu) |
| 1464-1466 | `clusterCohesionMaxHex`* | - | mapgen/cluster_layout.rs:192 | N | W p6_m11_gates@23dd158e9 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 1468-1474 | `seaDistAt`* | K | mapgen/cluster_layout.rs:197<br>mapgen/cluster_layout.rs:551 | T | W p6_m10_placement@23dd158e9, p6_m11_gates@23dd158e9 |  |
| 1476-1483 | `passesMinSeaDistGate`* | K | mapgen/cluster_layout.rs:202<br>mapgen/cluster_layout.rs:555 | T | W p6_m10_placement@23dd158e9, p6_m11_gates@23dd158e9 |  |
| 1486-1497 | `passesCapitalSeaBandGate`* | K | mapgen/cluster_layout.rs:208 | T | W p6_m11_gates@23dd158e9 |  |
| 1500-1512 | `capitalSeaBandPenalty`* | K | mapgen/cluster_layout.rs:228<br>mapgen/cluster_layout.rs:559 | T | W p6_m10_placement@23dd158e9, p6_m11_gates@23dd158e9 |  |
| 1518-1527 | `capitalMinSeparation`* | K | mapgen/cluster_layout.rs:250 | T | W p6_m11_gates@23dd158e9 |  |
| 1533-1542 | `capitalMinSeparationProportional`* | K | mapgen/cluster_layout.rs:286 | T | W p6_repin4_vectors@23dd158e9 |  |
| 1545-1550 | `capitalSepFeasibleCap` | K | mapgen/cluster_layout.rs:299 | T | pośr. |  |
| 1561-1582 | `capitalMinSeparationForMap`* | K | mapgen/cluster_layout.rs:321 | T | W p6_m11_gates@23dd158e9, p6_m12_compute@23dd158e9 | `capital_min_separation_for_map_pin` |
| 1589-1591 | `clusterBodySeparation`* | K | mapgen/cluster_layout.rs:364 | T | W p6_m11_gates@23dd158e9 |  |
| 1597-1599 | `clusterCenterPlacementSep`* | - | mapgen/cluster_layout.rs:369 | T | W p6_m11_gates@23dd158e9 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 1602-1611 | `clusterCenterPlacementSepForMap`* | K | mapgen/cluster_layout.rs:387 | T | W p6_m11_gates@23dd158e9 | `cluster_center_placement_sep_for_map_civ` |
| 1613-1621 | `clusterBodySeparationForMap`* | K | mapgen/cluster_layout.rs:378 | T | W p6_m11_gates@23dd158e9 |  |
| 1624-1627 | `clusterBodyBufferRadius`* | K | mapgen/cluster_layout.rs:411 | T | W p6_m11_gates@23dd158e9, p6_m11_repair@23dd158e9 |  |
| 1635-1643 | `passesForeignClusterBufferGate`* | K | mapgen/cluster_rivals.rs:167 | T | W p6_m09_rivals@23dd158e9 |  |
| 1646-1655 | `landQuadrantIndex`* | K | mapgen/cluster_layout.rs:423<br>mapgen/cluster_layout.rs:563 | T | W p6_m10_placement@23dd158e9, p6_m11_gates@23dd158e9 |  |
| 1657-1667 | `countCentersPerQuadrant` | K | mapgen/cluster_layout.rs:430<br>mapgen/cluster_layout.rs:567 | T | W p6_m10_placement@23dd158e9, p6_m11_gates@23dd158e9 |  |
| 1670-1675 | `minimumSpreadQuartersRequired`* | K | mapgen/cluster_layout.rs:439<br>mapgen/cluster_layout.rs:584 | T | W p6_m10_placement@23dd158e9, p6_m11_gates@23dd158e9 |  |
| 1680-1691 | `preferredQuadrantsForSpread` | K | mapgen/cluster_layout.rs:451<br>mapgen/cluster_layout.rs:576 | T | W p6_m10_placement@23dd158e9, p6_m11_gates@23dd158e9 |  |
| 1694-1720 | `clusterCenterQuadrantSpread`* | K | mapgen/cluster_layout.rs:474<br>mapgen/cluster_layout.rs:588 | T | W p6_m10_placement@23dd158e9, p6_m11_gates@23dd158e9 |  |
| 1722-1731 | `passesMinCapitalSeparationGate`* | K | mapgen/cluster_layout.rs:516 | T | W p6_m11_gates@23dd158e9, p6_m12_compute@23dd158e9 |  |
| 1734-1745 | `minCapitalSeparationDistance`* | K | mapgen/cluster_layout.rs:528<br>mapgen/cluster_layout.rs:596 | T | W p6_m10_placement@23dd158e9, p6_m11_gates@23dd158e9 |  |
| 1769-1780 | `seaDistRescueLadder`* | K | mapgen/cluster_layout.rs:651 | T | W p6_m11_gates@23dd158e9 |  |
| 1788-1864 | `pickSpawnHexWithCapitalGates`* | K | mapgen/cluster_layout.rs:682 | T | W p6_m11_gates@23dd158e9 |  |
| 1867-1896 | `landPoolNearCore` | K | mapgen/cluster_rivals.rs:178 | T | W p6_m09_rivals@23dd158e9 |  |
| 1898-1941 | `poissonPickCities` | - | mapgen/cluster_layout.rs:853 | N | W p6_m11_layout@23dd158e9 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 1944-1963 | `hexesAtDistance` | K | mapgen/cluster_rivals.rs:236 | T | W p6_m09_rivals@23dd158e9 |  |
| 1975-1988 | `computeSameTypeRivalHalfPlaneAxis`* | K | mapgen/cluster_rivals.rs:260 | T | W p6_m09_rivals@23dd158e9 |  |
| 1991-2000 | `isInSameTypeRivalHalfPlane`* | K | mapgen/cluster_rivals.rs:285 | T | W p6_m09_rivals@23dd158e9 |  |
| 2007-2063 | `packCityStatesHubChain`* | K | mapgen/cluster_rivals.rs:301 | T | W p6_m09_rivals@23dd158e9 |  |
| 2071-2126 | `packNearestLegalLand` | K | mapgen/cluster_rivals.rs:386 | T | W p6_m09_rivals@23dd158e9 |  |
| 2132-2235 | `packCityStatesAroundCapital`* | K | mapgen/cluster_rivals.rs:462 | T | W p6_m09_rivals@23dd158e9 |  |
| 2240-2261 | `packRivalCitiesAroundCore`* | K | mapgen/cluster_rivals.rs:590 | T | W p6_m09_rivals@23dd158e9 |  |
| 2271-2277 | `centroidOf` | K | mapgen/cluster_layout.rs:938 | T | W p6_m07a_walk@edb8fb56, p6_m07b2_coast@edb8fb56 |  |
| 2279-2285 | `isFarEnough` | - | mapgen/cluster_layout.rs:955 | N | W p6_m11_layout@23dd158e9 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 2291-2361 | `pickCapitalHexInRegion` | K | mapgen/cluster_layout.rs:969 | T | W p6_m11_layout@23dd158e9 |  |
| 2367-2402 | `buildClusterLayoutWithEdgeCapital`* | K | mapgen/cluster_layout.rs:1126 | T | W p6_m11_layout@23dd158e9 |  |
| 2404-2414 | `layoutToClusterCities` | K | mapgen/cluster_layout.rs:1186 | T | W p6_m11_layout@23dd158e9 |  |
| 2416-2446 | `buildClusterCities` | K | mapgen/cluster_layout.rs:1192 | T | W p6_m11_layout@23dd158e9 |  |
| 2452-2499 | `buildClusterCitiesSimpleFallback` | K | mapgen/cluster_layout.rs:1246 | T | W p6_m11_layout@23dd158e9 |  |
| 2505-2550 | `assignTypesToClusterCenters` | K | mapgen/cluster_layout.rs:1327 | T | W p6_m11_layout@23dd158e9 |  |
| 2552-2685 | `enforceLocalLandDominance` | K | mapgen/cluster_layout.rs:1397 | T | W p6_m11_layout@23dd158e9 |  |
| 2687-2693 | `clusterCapitalPos` | K | mapgen/cluster_layout.rs:1635 | T | W p6_m11_layout@23dd158e9 |  |
| 2695-2752 | `buildClusterCitiesWithLandGate` | K | mapgen/cluster_layout.rs:1645 | T | W p6_m11_layout@23dd158e9 |  |
| 2754-2757 | `clusterCapitalHex` | K | mapgen/cluster_layout.rs:1747 | T | W p6_m11_repair@23dd158e9, p6_m12_compute@23dd158e9 |  |
| 2760-2904 | `enforceHardCapitalSeparationOnKlastry` | K | mapgen/cluster_layout.rs:1861 | T | W p6_m11_repair@23dd158e9 |  |
| 2907-2909 | `allClusterCities` | K | mapgen/cluster_layout.rs:1995 | T | W p6_m11_repair@23dd158e9 |  |
| 2912-2924 | `foreignBuffersForCluster` | K | mapgen/cluster_layout.rs:2000 | T | W p6_m11_repair@23dd158e9 |  |
| 2927-2937 | `foreignRepackAnchor` | K | mapgen/cluster_layout.rs:2023 | T | W p6_m11_repair@23dd158e9 |  |
| 2943-3065 | `repackClusterStateCitiesIfSparse` | K | mapgen/cluster_layout.rs:2047 | T | W p6_m11_repair@23dd158e9 |  |
| 3067-3092 | `repackAllSparseClusterStateCities` | K | mapgen/cluster_layout.rs:2201 | T | W p6_m11_repair@23dd158e9 |  |
| 3098-3334 | `enforceClusterBodySeparationOnKlastry` | K | mapgen/cluster_layout.rs:2265 | T | W p6_m11_repair@23dd158e9 |  |
| 3340-3456 | `enforceQuarterSpreadOnKlastry` | K | mapgen/cluster_layout.rs:2486 | T | W p6_m11_repair@23dd158e9 |  |
| 3473-4373 | `computeClusters`* | K | mapgen/cluster_compute.rs:413 | T | W p6_m12_compute@23dd158e9, p6_m12_integration@23dd158e9 |  |

### cluster-spawn.ts (9)

| linia | funkcja | ścieżka | port | sesja | dowód | uwaga |
|---|---|---|---|---|---|---|
| 71-79 | `landHexesFromMap` | K | mapgen/cluster_compute.rs (land_hexes_from_game_map) | T | pośr. |  |
| 81-86 | `mapCenterFromGameMap` | - | mapgen/cluster_rivals.rs:634 | T | W p6_m09_rivals@23dd158e9 | poza ścieżką `generateMap`/klastrów; web: cluster-spawn.ts:buildSameTypeRivalSlots, cluster-spawn.ts:buildSameTypeRivalCandidateHexes |
| 91-134 | `buildSameTypeRivalSlots`* | - | mapgen/cluster_rivals.rs:643 | N | W p6_m09_rivals@23dd158e9 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 140-165 | `buildSameTypeRivalCandidateHexes`* | - | mapgen/cluster_rivals.rs:687 | T | W p6_m09_rivals@23dd158e9 | poza ścieżką `generateMap`/klastrów; web: main.ts:11080 |
| 189-192 | `capitalOf` | K | mapgen/cluster_compute.rs (cluster_capital_hex) | T | pośr. |  |
| 195-208 | `groupForeignTypeClusters`* | K | mapgen/cluster_rivals.rs:720 | T | W p6_m09_rivals@23dd158e9 |  |
| 216-439 | `buildClusterSpawnPlan`* | K | mapgen/cluster_compute.rs:1343 | T | W-STARY p6_m12_spawn@23dd158e9 |  |
| 478-509 | `pickSecondHumanStartHex`* | - | start_position.rs:237 | T | W p6_1c_start_cluster@23dd158e9 | hot-seat: sesja podaje `second_human_civ_id: None` (playable_map_gen.rs:415) |
| 512-517 | `displayLabelForSlot`* | - | start_position.rs:276 | T | W p6_1c_start_cluster@23dd158e9 | poza ścieżką `generateMap`/klastrów; web: game/cluster-start.ts:233 |

### villages.ts (7)

| linia | funkcja | ścieżka | port | sesja | dowód | uwaga |
|---|---|---|---|---|---|---|
| 40-44 | `expectedStartCityCount`* | G | mapgen/villages.rs:62 | T | E2E; W p6_m13_b@07d2fbd72 |  |
| 46-48 | `villageHutsPerCityMultiplier`* | G | mapgen/villages.rs:69 | T | E2E; W p6_m13_b@07d2fbd72 |  |
| 51-57 | `targetVillageHutCount`* | G | mapgen/villages.rs:74 | T | E2E; W p6_m13_b@07d2fbd72 |  |
| 92-95 | `lcgNext` | G | mapgen/villages.rs:113 | T | E2E |  |
| 103-105 | `isWaterTerrainLocal` | G | mapgen/landsea.rs:53<br>mapgen/prims.rs:346 | T | E2E; W p6_m08_a@07d2fbd72, p6_m08_c@07d2fbd72 |  |
| 108-115 | `isVillageExcludedTerrain` | G | mapgen/villages.rs:119 | T | E2E |  |
| 143-214 | `placeVillages`* | G | mapgen/villages.rs:125 | T | E2E; W p6_m13_b@07d2fbd72 |  |

### wonder-placement.ts (6)

| linia | funkcja | ścieżka | port | sesja | dowód | uwaga |
|---|---|---|---|---|---|---|
| 28-30 | `hexAt` | - | (wchłonięte) | N | niezmierzona | wchłonięte w wonder_placement.rs:66 (iteracja po liście heksów) |
| 32-35 | `isLandBuildable` | - | wonder_placement.rs:55 | N | niezmierzona | wołane z render_frame.rs:1406 (podświetlenie cudów), nie z generacji |
| 37-50 | `isOccupied` | - | wonder_placement.rs:60 | N | niezmierzona | wołane z render_frame.rs:1406 (podświetlenie cudów), nie z generacji |
| 53-81 | `listQualifyingWonderHexesForCity`* | - | wonder_placement.rs:66 | N | W p6_m14_wonder@edb8fb56 | wołane z render_frame.rs:1406 (podświetlenie cudów), nie z generacji |
| 93-110 | `listQualifyingWonderHexesForOwner`* | - | wonder_placement.rs:104 | N | W p6_m14_wonder@edb8fb56 | wołane z render_frame.rs:1406 (podświetlenie cudów), nie z generacji |
| 116-119 | `pickWonderHexForCity`* | - | wonder_placement.rs:132 | N | W p6_m14_wonder@edb8fb56 | bez wołającego w sesji |

### newGameMapDefaults.ts (50)

| linia | funkcja | ścieżka | port | sesja | dowód | uwaga |
|---|---|---|---|---|---|---|
| 56-58 | `normLabel` | - | - | N | niezmierzona | sesja dostaje klucz `typSwiata`; `world_type_of` (playable_map_gen.rs:437) |
| 61-69 | `mapSizeLabelFromDims`* | G | mapgen/params.rs:305 | T | E2E; W p6_m02_new_game@edb8fb56, p6_m10_masses@23dd158e9 |  |
| 71-74 | `mapSizeLabelFromMenuLabel`* | G | mapgen/params.rs:322 | T | E2E; W p6_m02_new_game@edb8fb56 |  |
| 77-80 | `aktywneTypyFromMapLabel`* | - | mapgen/params.rs:432 | N | W p6_m02_new_game@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: newGameMapDefaults.ts:rywaleMenuForMapLabel |
| 85-96 | `defaultRywaleFromMapLabel`* | - | mapgen/params.rs:438 | N | W p6_m02_new_game@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: newGameMapDefaults.ts:rywaleMenuForMapLabel |
| 109-122 | `rywaleMenuForMapLabel`* | - | mapgen/params.rs:448 | N | W p6_m02_new_game@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 125-128 | `typSwiataFromMenuLabel`* | - | mapgen/params.rs:479 | N | W p6_m02_new_game@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: main.ts:9809,44364, ui/newGameFlow.ts:470,476,1645,2169 |
| 144-151 | `normQualityLabel` | - | mapgen/params.rs:65 | N | W p6_m02_generator@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: newGameMapDefaults.ts:qualityTierFromLabel, newGameMapDefaults.ts:isLargeMapMenuLabel |
| 154-159 | `qualityTierFromLabel`* | - | mapgen/params.rs:551 | N | W p6_m02_quality@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: newGameMapDefaults.ts:bundledMapQualityFromLabel |
| 161-165 | `qualityTierToLabel`* | - | mapgen/params.rs:565 | N | W p6_m02_quality@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: main.ts:29297,29299,29300,30302 i dalsze, ui/newGameFlow.ts:2110,2112 |
| 177-179 | `bundledMapQualityPreset`* | - | mapgen/params.rs:582 | N | W p6_m02_quality@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: newGameMapDefaults.ts:bundledMapQualityFromLabel |
| 182-184 | `bundledMapQualityFromLabel`* | - | mapgen/params.rs:590 | N | W p6_m02_quality@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: ui/newGameFlow.ts:2111 |
| 187-190 | `isLargeMapMenuLabel`* | - | mapgen/params.rs:595 | N | W p6_m02_quality@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 197-202 | `densityTierFromLabel`* | - | mapgen/params.rs:606 | N | W p6_m02_new_game@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: newGameMapDefaults.ts:worldGenerationPresetFromLabels |
| 204-208 | `densityTierToLabel`* | - | mapgen/params.rs:620 | N | W p6_m02_new_game@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: game/playtestMapaSwiata.ts:70,71,72,73 i dalsze |
| 227-242 | `worldGenerationPresetFromLabels`* | - | mapgen/params.rs:657 | N | W p6_m02_new_game@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: ui/newGameFlow.ts:2120 |
| 245-247 | `densityMultiplier`* | G | mapgen/params.rs:680 | T | E2E; W p6_m02_new_game@edb8fb56 |  |
| 250-252 | `maxRiversFromDensity`* | G | mapgen/params.rs:685 | T | E2E; W p6_m02_new_game@edb8fb56 |  |
| 264-271 | `maxRiversForMapAndDensity`* | G | mapgen/params.rs:695 | T | E2E; W p6_m02_new_game@edb8fb56 |  |
| 274-278 | `riverMinPathLengthForTier`* | G | mapgen/params.rs:708 | T | E2E; W p6_m02_new_game@edb8fb56 |  |
| 281-285 | `riverGridCellSizeForTier`* | G | mapgen/params.rs:713 | T | E2E; W p6_m02_new_game@edb8fb56 |  |
| 298-301 | `riverGridTraceMinLen`* | - | mapgen/params.rs:722 | N | W p6_m02_new_game@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 306-308 | `riverMapAreaScale`* | G | mapgen/params.rs:733 | T | E2E; W p6_m02_new_game@edb8fb56 |  |
| 333-335 | `clamp` | G | mapgen/params.rs:763 | T | E2E |  |
| 338-390 | `resolveRiverMapParams`* | G | mapgen/params.rs:784 | T | E2E; W p6_m07e1_a@07d2fbd72, p6_m07e1_b@07d2fbd72 |  |
| 392-404 | `resolveRiverTraceForMap`* | G | mapgen/params.rs:880 | T | E2E; W p6_m02_new_game@edb8fb56 |  |
| 407-416 | `riverTraceLimitsForMap`* | G | mapgen/params.rs:892 | T | E2E; W p6_m02_new_game@edb8fb56 |  |
| 422-424 | `desertNoiseThresholdFromTier`* | G | mapgen/params.rs:916 | T | E2E; W p6_m02_new_game@edb8fb56 |  |
| 427-429 | `forestNoiseThresholdFromTier`* | G | mapgen/params.rs:921 | T | E2E; W p6_m02_new_game@edb8fb56 |  |
| 432-434 | `mountainNoiseThresholdFromTier`* | G | mapgen/params.rs:928 | T | E2E; W p6_m02_new_game@edb8fb56 |  |
| 437-439 | `highlandNoiseThresholdFromTier`* | G | mapgen/params.rs:933 | T | E2E; W p6_m02_new_game@edb8fb56 |  |
| 471-477 | `defaultLandFractionPercentForTyp`* | - | mapgen/params.rs:979 | T | W p6_m02_new_game@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: main.ts:44756,44839, ui/newGameFlow.ts:470,476 |
| 479-484 | `resolveLandFraction`* | G | mapgen/params.rs:996 | T | E2E; W p6_m02_new_game@edb8fb56 |  |
| 486-495 | `scaleMaxRiversForLand`* | - | mapgen/params.rs:1007 | N | W p6_m02_new_game@edb8fb56 | poza ścieżką `generateMap`/klastrów; bez wołających w gra/src |
| 497-525 | `resolveWorldGenNumbers`* | G | mapgen/params.rs:1029 | T | E2E; W p6_m02_new_game@edb8fb56 |  |
| 539-544 | `clampMiastaPanstwaCount`* | G | mapgen/params.rs:1065 | T | E2E; W p6_m02_new_game@edb8fb56 |  |
| 550-555 | `maxCivTypesForStartEpoch`* | G | mapgen/params.rs:1085 | T | W p6_m02_new_game@edb8fb56 |  |
| 557-572 | `clampTypyTripleToEpoch` | - | mapgen/params.rs:1099 | N | niezmierzona | poza ścieżką `generateMap`/klastrów; web: newGameMapDefaults.ts:civTypesMenuForMapLabel |
| 602-607 | `normStartEpochId` | G | mapgen/params.rs:377 | T | E2E |  |
| 609-617 | `tripleFromDefault` | G | mapgen/params.rs:1135 | T | pośr. |  |
| 631-637 | `fallbackTypyTriple` | G | mapgen/params.rs:1160 | T | pośr. |  |
| 640-658 | `civTypesTripleForMapLabel`* | G | mapgen/params.rs:1180 | T | E2E; W p6_m02_new_game@edb8fb56 |  |
| 660-663 | `mapMenuTierIndex` | G | mapgen/params.rs:1156 | T | pośr. |  |
| 665-675 | `miastaPanstwaTriple` | G | mapgen/params.rs:1194 | T | pośr. |  |
| 677-679 | `typyCywilizacjiTriple` | G | - | T | E2E | alias `civTypesTripleForMapLabel` |
| 681-693 | `menuBundleFromTriple` | - | mapgen/params.rs:1220 | N | niezmierzona | poza ścieżką `generateMap`/klastrów; web: newGameMapDefaults.ts:miastaPanstwaMenuForMapLabel, newGameMapDefaults.ts:civTypesMenuForMapLabel |
| 696-700 | `defaultMiastaPanstwaFromMapLabel`* | G | mapgen/params.rs:1260 | T | E2E; W p6_m02_new_game@edb8fb56 |  |
| 702-710 | `miastaPanstwaMenuForMapLabel`* | - | mapgen/params.rs:1270 | N | W p6_m02_new_game@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: ui/newGameFlow.ts:759 |
| 719-729 | `defaultCivTypesFromMapLabel`* | G | mapgen/params.rs:1281 | T | E2E; W p6_m02_new_game@edb8fb56 |  |
| 731-747 | `civTypesMenuForMapLabel`* | - | mapgen/params.rs:1297 | N | W p6_m02_new_game@edb8fb56 | poza ścieżką `generateMap`/klastrów; web: ui/newGameFlow.ts:777 |

### riverGenSwitch.ts (8)

| linia | funkcja | ścieżka | port | sesja | dowód | uwaga |
|---|---|---|---|---|---|---|
| 18-20 | `setRiverGenEnabledOverride`* | - | - | nd | — | przełącznik przeglądarkowy; odpowiednik `RiverGenSwitch.enabled` (generate.rs:685) |
| 22-24 | `setRiverGenPhaseOverride`* | - | - | nd | — | j.w. `RiverGenSwitch.phase` |
| 26-30 | `parse01` | G | mapgen/params.rs:1439 | N | W p6_m02_deposit_river@edb8fb56 | odczyt URL/localStorage; sesja używa `RiverGenSwitch::default()` |
| 32-35 | `parsePhase` | G | mapgen/params.rs:1452 | N | W p6_m02_deposit_river@edb8fb56 | j.w. |
| 38-54 | `getRiverGenEnabled`* | G | mapgen/generate.rs:691 | T | E2E | stała: `enabled = true` |
| 57-74 | `getRiverGenPhase`* | G | mapgen/generate.rs:691 | T | E2E | stała: `main+medium` |
| 76-78 | `isRiverGenMainOnly`* | G | mapgen/generate.rs:854 | T | E2E | warunek `switch.phase == Main` |
| 81-83 | `isRiverGenFull`* | G | - | T | E2E | warunek fazy w rivers_e2/generate.rs |

### mapGenAsync.ts (4)

| linia | funkcja | ścieżka | port | sesja | dowód | uwaga |
|---|---|---|---|---|---|---|
| 16-16 | `yieldMain` | - | - | nd | — | oddanie wątku przeglądarki |
| 19-32 | `generujSwiatAsync`* | - | - | nd | — | Web Worker + fallback; w Rust wywołanie bezpośrednie |
| 34-84 | `generujSwiatInWorker` | - | - | nd | — | j.w. |
| 87-98 | `generujSwiatOnMainWithYields` | - | - | nd | — | j.w. |

### genWorker.ts (1)

| linia | funkcja | ścieżka | port | sesja | dowód | uwaga |
|---|---|---|---|---|---|---|
| 28-45 | `self.onmessage (procedura, nie funkcja nazwana)` | - | - | nd | — | Web Worker; w Rust wywołanie bezpośrednie |

### data/map-gen-params-loader.ts (13)

| linia | funkcja | ścieżka | port | sesja | dowód | uwaga |
|---|---|---|---|---|---|---|
| 85-87 | `tierKey` | G | mapgen/relief.rs:1542 | T | E2E |  |
| 96-99 | `mapGenResourceMult`* | G | mapgen/params.rs:680 | T | E2E | wchłonięte w `density_multiplier` |
| 101-104 | `mapGenResourceBaselineRarity`* | G | mapgen/params.rs:911 | T | W p6_m02_new_game@edb8fb56 | `resource_baseline_rarity_mult`; web przez stałą `RESOURCE_BASELINE_RARITY_MULT` (newGameMapDefaults.ts:419), użyta :513; sesja jej nie stosuje przy domyślnych opcjach (L1) |
| 106-111 | `mapGenMaxRiversBase`* | G | mapgen/params.rs:685 | T | E2E | wchłonięte w `max_rivers_from_density` |
| 113-120 | `mapGenRiverScale`* | G | mapgen/params.rs:689 | T | W p6_m02_new_game@edb8fb56 | `river_scale_by_size`; web przez stałą `RIVER_SCALE_BY_SIZE` (newGameMapDefaults.ts:255-261); wektory przez `max_rivers_for_map_and_density` |
| 122-127 | `mapGenDesertThreshold`* | G | mapgen/params.rs:916 | T | E2E | wchłonięte |
| 129-134 | `mapGenForestThreshold`* | G | mapgen/params.rs:921 | T | E2E | wchłonięte |
| 136-141 | `mapGenMountainThreshold`* | G | mapgen/params.rs:928 | T | E2E | wchłonięte |
| 143-148 | `mapGenHighlandThreshold`* | G | mapgen/params.rs:933 | T | E2E | wchłonięte |
| 154-164 | `mapGenReliefOverflowCapFrac`* | G | mapgen/relief.rs:495 | T | E2E |  |
| 167-190 | `mapGenMountainRangeParams`* | G | mapgen/relief.rs:1612 | T | E2E |  |
| 211-222 | `mapGenRozmiarDims`* | G | mapgen/params.rs:240 | T | W p6_m02_generator@edb8fb56 | `rozmiar_dims`; web przez stałą `ROZMIAR_DIMS` (generator.ts:786) |
| 245-254 | `mapGenAllDepositRarities`* | G | mapgen/deposits.rs:263 | T | E2E; W p6_m08_a@07d2fbd72 | `data_rarity`; web przez stałą `DEPOSIT_RULES` (gen-helpers.ts:12203-12207) |

### util/norm-pl-label.ts (1)

| linia | funkcja | ścieżka | port | sesja | dowód | uwaga |
|---|---|---|---|---|---|---|
| 2-10 | `normPlMenuLabel`* | G | mapgen/params.rs:47 | T | E2E; W p6_m02_generator@edb8fb56 |  |

### data/e-start-params-loader.ts (6)

| linia | funkcja | ścieżka | port | sesja | dowód | uwaga |
|---|---|---|---|---|---|---|
| 51-53 | `normMenuLabel` | G | mapgen/params.rs:344 | T | E2E | wchłonięte w `skala_row` |
| 55-66 | `skalaRow` | G | mapgen/params.rs:344 | T | E2E |  |
| 90-95 | `normEpochId` | G | mapgen/params.rs:377 | T | E2E | `norm_start_epoch_id` |
| 97-113 | `eStartTypyCywilizacjiPerEpoka`* | G | mapgen/params.rs:1180 | T | E2E | wchłonięte w `civ_types_triple_for_map_label` |
| 115-120 | `eStartTypyCywilizacji`* | G | mapgen/params.rs:365 | T | niezmierzona |  |
| 122-124 | `eStartMiastaPanstwa`* | G | mapgen/params.rs:360 | T | E2E |  |

### game/civ-entry-epoch.ts (4)

| linia | funkcja | ścieżka | port | sesja | dowód | uwaga |
|---|---|---|---|---|---|---|
| 21-24 | `gameEpochIndex`* | GK | unit_epoch.rs:143 | T | W p6_1_civ_entry_epoch@edb8fb56 |  |
| 27-43 | `getCivEpokaWejscia`* | GK | unit_epoch.rs:161 | T | W p6_1_civ_entry_epoch@edb8fb56 | `civ_entry_epoch` |
| 48-52 | `isCivAvailableAtGameEpoch`* | GK | unit_epoch.rs:175 | T | W p6_1_civ_entry_epoch@edb8fb56 |  |
| 55-62 | `civIdsAvailableAtGameEpoch`* | GK | unit_epoch.rs:182 | T | W p6_1_civ_entry_epoch@edb8fb56 |  |

### earth-land-mask.ts (12)

| linia | funkcja | ścieżka | port | sesja | dowód | uwaga |
|---|---|---|---|---|---|---|
| 29-31 | `earthNorthOceanRows`* | G | mapgen/prims.rs:459 | T | E2E; W p6_m01_earth_mask@edb8fb56, p6_m03_earth@edb8fb56 |  |
| 34-36 | `earthSouthOceanRows`* | G | mapgen/prims.rs:464 | T | E2E; W p6_m01_earth_mask@edb8fb56, p6_m03_earth@edb8fb56 |  |
| 38-49 | `earthPolarOceanRows` | G | mapgen/prims.rs:446 | T | E2E; W p6_m01_earth_mask@edb8fb56, p6_m03_earth@edb8fb56 |  |
| 54-57 | `earthPlayableInnerHeight` | G | mapgen/prims.rs:434 | T | E2E; W p6_m01_earth_mask@edb8fb56, p6_m03_earth@edb8fb56 |  |
| 59-62 | `earthPlayableInnerWidth` | G | mapgen/prims.rs:440 | T | E2E; W p6_m01_earth_mask@edb8fb56, p6_m03_earth@edb8fb56 |  |
| 65-69 | `earthLandMapRows` | G | mapgen/prims.rs:469 | T | E2E; W p6_m01_earth_mask@edb8fb56, p6_m03_earth@edb8fb56 |  |
| 71-77 | `bitAt` | G | mapgen/prims.rs:524 | T | E2E | `earth_mask_bit_at` |
| 80-96 | `sampleEarthTemplateLand`* | G | mapgen/prims.rs:532 | T | E2E; W p6_m01_earth_mask@edb8fb56 |  |
| 99-127 | `earthHexToTemplateNorm`* | G | mapgen/prims.rs:558 | T | E2E; W p6_m01_earth_mask@edb8fb56 |  |
| 130-136 | `earthSubsampleGrid` | G | mapgen/prims.rs:579 | T | E2E; W p6_m01_earth_mask@edb8fb56, p6_m03_earth@edb8fb56 |  |
| 139-145 | `earthLandFractionThreshold` | G | mapgen/prims.rs:590 | T | E2E; W p6_m01_earth_mask@edb8fb56, p6_m03_earth@edb8fb56 |  |
| 148-170 | `earthTemplateLandAt`* | G | mapgen/prims.rs:605 | T | E2E; W p6_m01_earth_mask@edb8fb56 |  |

### mapGenProgress.ts (2)

| linia | funkcja | ścieżka | port | sesja | dowód | uwaga |
|---|---|---|---|---|---|---|
| 33-47 | `reportMapGenPhase`* | G | - | nd | — | pasek postępu |
| 70-101 | `createMapGenTimer`* | G | - | nd | — | pomiar czasu faz |
