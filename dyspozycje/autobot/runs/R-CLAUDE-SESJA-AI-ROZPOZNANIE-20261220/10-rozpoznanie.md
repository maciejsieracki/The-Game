# R-CLAUDE-SESJA-AI-ROZPOZNANIE-20261220 — rozpoznanie (tylko odczyt), runda 1/5

Pin webu: `07d2fbd72` (`gra/src/**`, czytane przez `git show`; numery linii = ten pin). Port: drzewo tego worktree
(`rust-port/engine/src/**`, `src-tauri/frontend-v2/src/**`). Zmian kodu: BRAK. Cargo: nie uruchamiano.
Skróty: `main.ts` = `gra/src/main.ts`; `cs` = `gra/src/game/cluster-start.ts`; `csp` = `gra/src/map/cluster-spawn.ts`.

## 0. Wniosek w jednym akapicie

Web nigdy nie rozmieszcza rywali AI funkcją `computeStartPlacements` (to tylko wartość początkowa, `main.ts:2229`, nadpisywana).
Prawdziwa ścieżka nowej gry: `doStartGame` → `applyClusterStartPlan` (`main.ts:45176` → `:10842`) → `buildClusterStartPlan`
(`cs:135`) → `buildClusterSpawnPlan` (`csp:216`) → `computeClusters`. Gracz startuje BEZ miasta i BEZ jednostek (`setup.ts:476-480`,
`csp:212`); dopiero założenie pierwszego miasta gracza (`main.ts:16499-16503`) daje mu jednostki startowe oraz spawnuje miasta-państwa
własnej cywilizacji i obce klastry. Port ma algorytmy (compute_clusters, build_cluster_spawn_plan, build_cluster_start_plan, find_best_player_start_hex)
już przeniesione i przetestowane na wektorach, ale **nic z tego nie jest wpięte w `PlayableGame::new`** — sesja portu ma 1 gracza,
1 stolicę gracza, 1 jednostkę `Warrior` i zero AI (`playable.rs` `from_params_and_plan`, `playable.rs:1244` nn.).

## 1. Tabela web ↔ port

| # | Element | Web (plik:linia) | Port (plik:linia) | Stan |
|---|---|---|---|---|
| 1 | Liczba miast-państw (klaster gracza) | `_menuCityStates = clamp(params.cityStatesCount \|\| parseInt(rivals) \|\| default(mapa))`, `"off"` → 0 (`main.ts:44436-44443`); jako `rywaleNaKlaster` do planu (`main.ts:45176`) | pole `city_states_count` (`playable.rs:137`, default 6 `:170`), flaga `cityStatesCount:NOT_IMPLEMENTED` (`playable.rs:193`); front przekazuje (`frontend-v2/src/main.ts:81`) | niewpięte |
| 2 | Pole `rivals` | web duplikuje `cityStatesCount` (`newGameFlow.ts:2166`, `rivals: String(cityStatesCount…)`) | `rivals: u16` default 6 (`playable.rs:123,158`), `rivals:NOT_IMPLEMENTED` (`:184`); front celowo pomija (`frontend-v2/src/main.ts:61-62`) | niewpięte; semantyka = alias miast-państw |
| 3 | Liczba cywilizacji (typów na mapie) | `_menuCivTypesCount = params.civTypesCount \|\| defaultCivTypesFromMapLabel` (`main.ts:44429`), jako `aktywneTypy` (`main.ts:10861`); clamp do puli epoki (`gra/src/ui/newGameFlow.ts:2177-2180`, `gra/src/map/newGameMapDefaults.ts:547-572`) | pole `civ_types_count` (`playable.rs:136`, default 6 `:169`, walidacja `>0` `:242`), `civTypesCount:NOT_IMPLEMENTED` (`:192`); `aktywne_typy_from_map_label`, `max_civ_types_for_start_epoch` są (`mapgen/params.rs:432`, `:1085`) | niewpięte |
| 4 | Wybór cywilizacji rywali | `preferredCivIds = _menuSelectedAiCivIds` (`main.ts:44430`, `:45178`), cap = `civ_types_count − 1` (`gra/src/ui/aiCivPicker.ts:17-22`, `gra/src/ui/newGameFlow.ts:635-643`), puste = deterministyczny `ROSTER_KLUCZE`/losowanie z seeda | `selected_ai_civ_ids` (`playable.rs:142`), flaga NOT_IMPLEMENTED (`:197`); `compute_clusters`/`build_cluster_spawn_plan` przyjmują `preferred_civ_ids` (`mapgen/cluster_compute.rs:413`, `:1343`) | algorytm gotowy, brak wpięcia |
| 5 | Rozmieszczenie stolicy gracza | `findBestPlayerStartHex` (`startScoring.ts:102-142`) tylko dla `computeStartPlacements`; realnie stolica gracza = wynik `pickSpawnHexWithCapitalGates` z bramką masy lądu ≥70%/R=3 i separacją stolic (`csp:279-327`) → `plan.playerStartHex` (`main.ts:10875`) | `find_best_player_start_hex` (`mapgen/cluster_mass.rs:2817`) użyte w `playable_map_gen.rs:122,151`; **to NIE jest algorytm weba dla stolicy** (web: `buildClusterSpawnPlan`); port ma `build_cluster_spawn_plan` (`cluster_compute.rs:1343`) bez wywołania z sesji | rozjazd: port używa funkcji z `computeStartPlacements`, web — planu klastra |
| 6 | Rozmieszczenie stolic obcych cywilizacji | sloty z `placement.klastry`, bramka lokalnego lądu i `minCapitalSep` (`csp:329-406`), kolizja dystansu miast `MIN_CITY_DISTANCE` / 3 dla PM (`cs:191-221`) | `build_cluster_start_plan` (`start_position.rs:302`), `min_city_distance*` (`:177`, `:187`) | gotowe, niewpięte |
| 7 | Nazwy miast AI | `pickNextCityName` z globalnym zbiorem zużytych (`cs:195-230`, `main.ts:11334-11339`) | trait `CityNamePicker` (`start_position.rs:146`), puli i funkcje w `city_names.rs:157,223,255` — **brak implementacji traitu** | luka |
| 8 | Jednostki startowe gracza | po założeniu 1. miasta: `Zwiadowca` + `playerStartUnitCount(diff)` × `Wojownik` (easy 2 / normal 1 / hard 0) (`main.ts:11227-11233`, `:16499`; `ai-difficulty-bonus.ts:151-155`, `AI_DIFFICULTY_BONUS_UNIT_TYPE='Wojownik'` `:14`, stała zwiadowcy `main.ts:9610`, funkcja `grantStartingScout` `main.ts:11241`) | start: 1 × `PlayableUnitKind::Warrior` na sąsiedzie stolicy (`playable.rs:389-391`, `playable_map_gen.rs:122-127`); brak wariantu zwiadowcy, brak skali z trudności | odstępstwo + luka |
| 9 | Stolica gracza | NIE istnieje na starcie; zakłada gracz (`main.ts:16405`, `:16479-16499`; `csp:212`) | zakładana od razu (`playable.rs` `from_params_and_plan`: `PlayableCity {is_capital:true}`); port nie ma ścieżki zakładania miasta (`playable.rs:1849-1850`, komentarz) | **świadome odstępstwo portu** (zob. ABC-1) |
| 10 | Jednostki miast-państw / stolic AI | PM gracza: `cityStateStartUnitCount(_menuCityStateDifficulty)` 0/1/2 (`main.ts:11169-11174`, `ai-difficulty-bonus.ts:144-148`); obce PM: `foreignCityStateStartUnitCount` 2/1/0 (`main.ts:11345-11350`, `ai-difficulty-bonus.ts:158-162`); stolica major AI: skaut + `planMajorAiDifficultyStartBonuses` (jednostki + kolonie) (`main.ts:11241-11299`, `:11374-11376`) | brak odpowiedników w `engine/src` (grep: 0 trafień poza `turn_economy_wire.rs`) | luka |
| 11 | Spawn PM gracza (same-type) | odroczony do założenia stolicy gracza: `spawnPendingSameTypeRivals(q,r,ownerId)` (`main.ts:11057`, wywołanie `:16502`), kandydaci `buildSameTypeRivalCandidateHexes` (`csp:140`) | `build_same_type_rival_candidate_hexes` (`mapgen/cluster_rivals.rs:687`), `build_same_type_rival_slots` (`:643`) | gotowe, niewpięte |
| 12 | Spawn obcych klastrów | `pendingForeignSpawnCities = plan.spawnCities` (`main.ts:10900`) → `spawnPendingForeignClusters` po 1. mieście gracza (`:11304`, `:16503`), `foundCityAt(..., isCS)` + `finalizeCityFounding` | `ClusterStartPlan.spawn_cities` (`start_position.rs:109-130`) | brak konsumenta |
| 13 | Rejestr AI (rosterowy) | `aiOwnerCivMap`, `ownerDisplayName`, `simplifiedDiplomacyOwners`, `foreignTypeOwners`, `typCityCopyOwners`, `clusterCapitalOwnerIds`, kolejki `pendingSameTypeRival*` (`main.ts:10899-10943`) | `PlayableState` ma tylko `players: Vec<PlayablePlayer>` (`playable.rs:355-360`) — brak tych rejestrów; `ClusterStartPlan` je zwraca jako `Vec` w kolejności wstawiania (`start_position.rs:109-130`) | luka stanu/zapisu |
| 14 | Epoka i badania startowe AI | `setupAiOwnerEpoch` → `initOwnerEra`, `grantTechEpokWczesniejszych`, `aiResearchDone` (`main.ts:2582-2587`, `:10938`, `:45185`) | `researched_techs_by_owner` (`playable.rs:799`), `ai_treasury_by_owner` (`:544`); nic nie ustawiane przy starcie | luka |
| 15 | Stan dyplomacji na starcie | `startRelations` gracz↔AI (`cs:237`, `main.ts:10980-10986`, `startRelationForPair` `diplomacy-layers.ts:44-57`) + `majorPairStartRelations` dla wszystkich par major↔major (`cs:380-404`, `main.ts:10991-11001`, `startRelationForMajorPair` `diplomacy-layers.ts:60-77`), zawsze `status:'neutralni'`; wszystko przez `applyWiarygodnoscD4ToRelation` | `start_relation_for_pair` (`start_position.rs:196`) JEST; **`startRelationForMajorPair`, `majorPairStartRelations`, `startRelationForPlayerSameCivCityState` (`diplomacy-layers.ts:93-101`) i `…AiMajorSameCivCityState` (`:107`) NIE są przeniesione** (grep: 0); magazyn: `DiplomacyState.relations` (`diplomacy.rs:1654-1656`) | częściowo |
| 16 | Przestrzeń `ownerId` | web: człowiek = 0 (`human-owners.ts:21`), AI od 1 (`csp:334`, `cs:350`) | port: człowiek = 1 (`playable.rs:44`), mapowanie `rust = web + 1` (`turn_war_inputs.rs:81,150-157`); plan portu numeruje AI od 1 (`cluster_compute.rs:1487`) — **kolizja z graczem (id 1)** po wpięciu bez przesunięcia | ryzyko (decyzja techniczna: przesunięcie +1 przy wpięciu) |
| 17 | Mgła startowa / podgląd | `seedStartingFog` (`main.ts:12869`), `startRevealRadiusForDifficulty` (`startScoring.ts:17-23`), promień wokół `playerStartHex` do czasu 1. miasta (`main.ts:12886-12895`) | `PlayableFogSession::for_new_game` (`playable.rs:1146`), `start_reveal.rs` | jest dla gracza; AI nie dotyczy |
| 18 | Domyślne wartości liczby miast-państw / cywilizacji | web: floor 1, `0` tylko przy `cityStateDifficultyOverride==='off'` (`gra/src/map/newGameMapDefaults.ts:539-544`, `main.ts:44436`); defaulty z macierzy mapa×epoka (`newGameMapDefaults.ts:586-593`, `:696-729`) | `StartGameParams::default` 6/6 (`playable.rs:169-170`); stub UI: `ui-params.json:153-160,190-197` (opts `["6"]`/`["7"]`); front: fallback `get('city_states_count','0')` → `cityStatesCountRaw: 0` (`newGameFlow.ts:2471,2483`) → Rust clamp 0→1 (`params.rs:1065-1076`) | zob. §3 (Q27) |

## 2. Dokładna kolejność zdarzeń startu w webie (do odtworzenia)

1. `applyMenuParams` (`main.ts:44413-44443`): civId, `civTypesCount`, `selectedAiCivIds`, `cityStates` (clamp), trudności PM (`:44385-44412`).
2. `doStartGame` (`:44904`): mapa `generujSwiatAsync(seed, …, {civTypesCount, cityStatesCount, difficulty, …})` (`:44956-44963`; opcje generatora to temat MAPGEN-D/E, nie tu).
3. `applyClusterStartPlan(_menuCivId, newSeed, _menuCityStates, {preferredCivIds, …})` (`:45176`): czyści wszystkie rejestry AI/dyplomacji (`:10899-10975`), wypełnia z planu (`:10936-10943`), ustawia relacje startowe (`:10980-11001`).
4. `initAllAiOwnersForNewGame(epochId)` (`:45185`, `:2590`) → epoka i badania AI; `seedStartingFog` (`:45200`).
5. Pętla gry: gracz zakłada 1. miasto (`:16479`) → `grantPlayerStartUnits` (`:16499`) → `spawnPendingSameTypeRivals` (`:16502`, PM gracza + jednostki wg `cityStateStartUnitCount`) → `spawnPendingForeignClusters` (`:16503`, obce klastry; stolica major dostaje `grantDifficultyStartBonusesForMajorCapital` `:11375`).

Uwaga o kolejności: relacje startowe (krok 3) powstają PRZED istnieniem miast AI; miasta AI powstają dopiero w kroku 5.

## 3. Q27 — „port ma 0 zamiast 1/2” (weryfikacja)

- **Web NIE ma domyślnego 0 ani 1/2 w ścieżce menu.** Dolny próg miast-państw to 1; 0 tylko przez `cityStateDifficultyOverride==='off'` (`main.ts:44436`, `gra/src/map/newGameMapDefaults.ts:539-544`). Wartości `civTypesCount: 3 / cityStatesCount: 1` i `0` występują wyłącznie w parametrach scenariuszy playtestowych (`main.ts:45276-45277`, `:45559-45560`, `:45784-45785`) — nie są wartością domyślną gry.
- **Realny default weba** = funkcja rozmiaru mapy: PM `defaultMiastaPanstwaFromMapLabel` (`gra/src/map/newGameMapDefaults.ts:696-700`; tabela `:586-593`, default 3/4/5/6/7/8 wg rozmiaru, najpierw nadpisanie Panel-E `eStartMiastaPanstwa`), cywilizacje `defaultCivTypesFromMapLabel` (`:719-729`). Konkretna liczba dla „Standardowy” zależy od Panel-E i macierzy — **NIE_ZMIERZONO** (nie uruchamiano ani webu, ani `cargo`). Dane portu: `engine/data/derived/mapgen-nowa-gra.json` (`miasta_panstwa.menu_wg_rozmiaru`, `typy_cywilizacji.domyslne_wg_rozmiaru_fallback`).
- **Skąd „0” w porcie:** front, zanim dostanie katalog z Rust, czyta `get('city_states_count','0')` (`newGameFlow.ts:2471`) i wysyła `cityStatesCountRaw: 0` (`:2483`); Rust klampuje do 1 (`params.rs:1065-1076`, `bridge.rs:1062-1067`). Natomiast do silnika (`StartGameParams`) idzie wartość z suwaka (`frontend-v2/src/main.ts:80-81`), a przy braku pola serde użyje `6/6` (`playable.rs:115`, `:169-170`). Stub `ui-params.json` ma jedną opcję („6”/„7”), więc UI na tej ścieżce nie odzwierciedla menu webu (`menu_wg_rozmiaru`).
- **Wniosek:** nie ma jednego „0 zamiast 1/2”; są trzy niespójne źródła defaultów (stub JSON 6/7, serde 6/6, front fallback 0→1) wobec jednego źródła weba (funkcje rozmiaru mapy). Parytet = jedno źródło w Rust (`default_miasta_panstwa_from_map_label`, `default_civ_types_from_map_label` — istnieją, `params.rs:1260`, `:1281`) i użycie go w `StartGameParams` oraz w UI.

## 4. Brakujące elementy (lista)

**Poza zakresem SESJA-AI-A/B (hot-seat):** `ClusterStartPlan` (`rust-port/engine/src/domain/start_position.rs:112-113`, wypełniany `:448-502`) niesie też `second_player_start_hex` i `second_player_owner_id` (drugi gracz ludzki). Port tego nie obsługuje (frontend: `startNotice` „hot-seat nie jest dostępny”), więc pola te zostają nieużywane i nie wchodzą do żadnej z części A/B.

1. Wpięcie `build_cluster_spawn_plan` + `build_cluster_start_plan` w ścieżkę produkcyjną `PlayableGame::new` (dziś tylko `new_with_fixture_map` i testy; `playable_map_gen.rs:122` używa pojedynczego `find_best_player_start_hex`).
2. Stan sesji dla rejestru AI (§1 poz. 13) z kompatybilnością zapisu (`#[serde(default)]`, brak zmiany dla starych zapisów; `PlayableState` `playable.rs:593`).
3. Implementacja `CityNamePicker` nad `city_names.rs` (poz. 7) oraz zasilanie `civs` / `CityNamesPoolsData` w silniku.
4. Port `startRelationForMajorPair` + `majorPairStartRelations` + relacji PM-same-civ (poz. 15) i zapis relacji do `DiplomacyState.relations` w przestrzeni id portu.
5. Przesunięcie `ownerId` web→Rust (poz. 16) w całym wyniku planu (id AI, `pending*OwnerIds`, `clusterCapitalOwnerIds`).
6. Jednostki: wariant zwiadowcy (poz. 8), jednostki PM (0/1/2) i obcych PM (2/1/0), startowe bonusy stolic major AI (`planMajorAiDifficultyStartBonuses`, `ai-difficulty-bonus.ts`) — zależne od `difficulty`, które samo jest NOT_IMPLEMENTED (`playable.rs:182`) i prowadzone w osobnym temacie USTAW-TRUDNOSC (konflikt plików).
7. Epoka/badania AI na starcie (poz. 14).
8. Spawn: albo ścieżka „załóż miasto” (web), albo natychmiastowy spawn w `new` (zob. ABC-1).
9. Q27: jedno źródło defaultów (poz. 18).
10. Zdjęcie flag `rivals/civTypesCount/cityStatesCount/selectedAiCivIds:NOT_IMPLEMENTED` dopiero po zielonych testach (`playable.rs:184,192,193,197`) oraz aktualizacja `frontend-v2/src/main.ts:61-62` i `startNotice` (`:209`).
11. Testy wektorowe: pierwszy test z udziałem rywali AI na mapie z `generate_map` (dziś `tests/p6_m12_*` operują na `GeneratedMap`, bez `PlayableGame`).

## 5. Pytania ABC (do właściciela; tylko to, czego web nie rozstrzyga)

**ABC-1 — model startu: gdzie powstają miasta rywali i kiedy gracz dostaje stolicę.**
Opis: web startuje bez miasta i bez jednostek; gracz zakłada miasto ręcznie, dopiero wtedy spawnują się PM gracza i obce klastry (`main.ts:16479-16503`, `setup.ts:476-480`). Port od początku zakłada stolicę gracza i daje jedną jednostkę (`playable.rs` `from_params_and_plan`), a ścieżki „załóż miasto” nie ma (`playable.rs:1849-1850`). Odpowiedź zmienia zakres tematu SESJA-AI-B i pole stanu portu.
- **A. Ścieżka webowa 1:1** — start bez miasta; nowa komenda zakładania miasta; spawn rywali po 1. mieście. Zalety: pełny parytet. Wady: duży zakres (komenda, UI zakładania, nadpisanie dotychczasowych testów i kontraktu DTO stolicy), blokuje inne tematy.
- **B. Zostaje stolica gracza od startu, rywale spawnują się przy `new`** — stolica w `plan.playerStartHex`, miasta rywali od razu. Zalety: najmniejsza zmiana, bez nowej komendy. Wady: stan startu różni się od webu momentem spawnu i brakiem etapu „gracz wybiera miejsce”.
- **C. (Recommended) Jak B, ale z zachowaniem kolejności i skutków webu** — w `new` wykonać tę samą sekwencję co po założeniu stolicy (`main.ts:16499-16503`: jednostki startowe wg trudności, PM gracza, obce klastry, bonusy major), stolica na `plan.playerStartHex` zamiast `find_best_player_start_hex`. Zalety: stan po `new` równy stanowi webu tuż po założeniu stolicy w tym samym miejscu, zero nowej komendy. Wady: pozostaje świadome odstępstwo „brak ręcznego wyboru miejsca”.

**ABC-2 — zakres jednostek startowych przy braku `difficulty` w silniku.** `difficulty` jest NOT_IMPLEMENTED (`playable.rs:185`); liczba jednostek startowych zależy od niego (`ai-difficulty-bonus.ts:144-162`).
- **A. (Recommended) Przyjąć wartości webu dla `normal` (1/1/1) do czasu USTAW-TRUDNOSC, potem podpiąć** — zalety: brak blokady; wady: tymczasowa rozbieżność dla easy/hard (do domknięcia w USTAW-TRUDNOSC).
- **B. Czekać na USTAW-TRUDNOSC** — zalety: bez tymczasowości; wady: blokuje SESJA-AI-B.
- **C. Pominąć jednostki PM/major w tym temacie** — zalety: mały zakres; wady: AI bez wojska, gorszy parytet testów wojny.

Decyzje techniczne (bez pytania, wg reguły 9 i 11): przesunięcie `ownerId` +1 (`turn_war_inputs.rs:150-157`); `rivals` jako alias `cityStatesCount` zgodnie z webem (`newGameFlow.ts:2166`); `#[serde(default)]` dla nowych pól stanu.

## 6. Plan tematów implementacyjnych (dwie części, jedna naraz; model: Sonnet — kod silnika, nie `rust-port/renderer`)

### R-CLAUDE-SESJA-AI-A-20261220 — rejestr AI, plan klastra w `new`, relacje startowe (dane i stan, bez spawnu jednostek)
- Allowlista: `rust-port/engine/src/domain/playable.rs`, `rust-port/engine/src/domain/playable_map_gen.rs`, `rust-port/engine/src/domain/start_position.rs`, nowy `rust-port/engine/src/domain/start_diplomacy.rs` (port `startRelationForMajorPair`, `majorPairStartRelations`, relacje PM-same-civ), nowy `rust-port/engine/src/domain/start_city_names.rs` (impl `CityNamePicker`), `rust-port/engine/src/domain/mod.rs`, `rust-port/engine/tests/p6_sesja_ai_a.rs`, `dyspozycje/autobot/runs/R-CLAUDE-SESJA-AI-A-20261220/**`. Konflikt: nie dotykać plików USTAW-SZYBKOSC/TRUDNOSC (`turn_war_inputs.rs`) — zgłosić zależność.
- Zakres: (1) `generate_session_map` → plan klastra (`build_cluster_spawn_plan`) z `aktywne_typy = civ_types_count`, `rywale = city_states_count`, `preferred_civ_ids = selected_ai_civ_ids`; stolica gracza z planu (z fallbackiem jak web `capPos`); (2) `build_cluster_start_plan` z `CityNamePicker`; (3) nowe pola stanu (rejestr AI, kolejki pending, `startRelations` → `DiplomacyState.relations`) z `serde(default)`; (4) przesunięcie id +1; (5) `majorPairStartRelations`; (6) `new_with_fixture_map` bez zmian zachowania.
- Kryteria końca: test(y) potwierdzające, że dla seeda/mapy z wektora `p6_m12` stan `PlayableGame` ma te same sloty/ownerów/relacje co `build_cluster_start_plan` po przesunięciu id; stary zapis wczytuje się bez zmian (bajt w bajt dla stanu bez AI); `cargo test -p civ-engine --locked` zielone, `cargo fmt --check`, `git diff --check`; flagi NOT_IMPLEMENTED nietknięte do części B.

### R-CLAUDE-SESJA-AI-B-20261220 — spawn miast i jednostek rywali, flagi, front (po ABC-1/ABC-2 i po integracji A)
- Allowlista: `playable.rs`, `playable_map_gen.rs`, nowy `rust-port/engine/src/domain/start_spawn.rs` (spawn miast AI i jednostek), `rust-port/engine/src/bridge.rs` (tylko przekazanie parametrów, jeśli potrzebne), `src-tauri/frontend-v2/src/main.ts` (`createParams`, `startNotice` `:61-62`, `:209`), `src-tauri/frontend-v2/src/ui/newGameFlow.ts` (źródło defaultów, `:2471`), `rust-port/engine/data/ui-params.json` (opcje menu z `menu_wg_rozmiaru`, `:153-197`), testy `rust-port/engine/tests/p6_sesja_ai_b.rs`, `dyspozycje/autobot/runs/R-CLAUDE-SESJA-AI-B-20261220/**`.
- Zakres: spawn wg wybranej odpowiedzi ABC-1; wariant jednostki zwiadowcy (jeśli kontrakt DTO to dopuszcza — inaczej zgłosić jako ABC); jednostki PM/obcych PM i bonusy major wg ABC-2; epoka/badania AI na starcie; zdjęcie flag `rivals/civTypesCount/cityStatesCount/selectedAiCivIds:NOT_IMPLEMENTED`; jedno źródło defaultów (Q27).
- Kryteria końca: sesja z `civ_types_count=N`, `city_states_count=M` ma na mapie dokładnie tyle miast/właścicieli AI, ile zwraca plan (z dopuszczalnym odrzuceniem kolizji dystansu, jak `cs:221`); `selected_ai_civ_ids` wpływa na typy rywali; relacje startowe wszystkich par major↔major istnieją; testy silnika i front (`tsc`, testy `frontend-v2`) zielone; brak zmian w `gra/`.

## 7. Pomiary

- PRZED: worktree `op-ai-wt`, `git status` czysty na `3f8080c2d`; brak plików `rust-port/engine/src/**` zmienianych; liczba trafień testowych: nie uruchamiano (zakaz cargo w dispatchu).
- PO: jedyna zmiana = ten plik; `git diff --check` czysty (zob. raport operatora).
- NIE_ZMIERZONO: wartości defaultów dla „Standardowy” (Panel-E), liczba AI faktycznie powstających na mapach referencyjnych, zachowanie `compute_clusters` na mapie sesji 168×120.
