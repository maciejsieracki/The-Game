# 22 — Operator, runda 4/5 · R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224 (pozycja 38, dział D3 SILNIK-DTO, z PANELE-DANE-SILNIK)
GOAL: naprawić ustalenia Final Control rundy 3 (`21-final-control-r3.md`) w granicach dispatchu (`00-dispatch.md`, dopiski rund); ustalenia 2, 3 i 6 zostają jako decyzje orkiestratora (sekcja 6); bez pushu, merge, PR i deployu; `gra/` nietknięte (web tylko przez `git show 07d2fbd72`).
ZMIANY/COMMIT: commit na `claude-wip/d3-katalog` (pełny SHA w polu `commit` wyniku; ten plik jest w tym commicie, więc nie podaje własnego SHA). Baza: `aa0ac80f6`. Zawartość: sekcja 3.
TESTY: sekcja 4 (PRZED obok PO). Wszystkie testy zielone; mutacje Rust czerwienią testy.
BLOKADY: (1) decyzje orkiestratora D1–D6 (sekcja 6) przed integracją, w tym synchronizacja danych silnika z pinem (D1) i zakres allowlisty (D2); (2) konflikty `git merge-tree` z aktualnym origin `b433567d7` (w r4 Operatora `b0c0a948b`; tip przesunął się): 9 plików, nie scalałem (zakaz merge w dispatchu; sekcja 5); (3) długie bramki i MSRV tylko w CI (sekcja 4).
RUNDY: 4/5
NASTĘPNY KROK: Evaluator (runda 4, ten sam ID) → Final Control (runda 4). Decyzje D1–D5 przez orkiestratora przed integracją. Rozstrzygnięcie konfliktów z origin należy do integracji orkiestratora.
DEPLOY/PUSH: NIE WYKONANO

## 0. Wniosek

Ustalenie A (główne, przyczyna FAIL w r3) jest naprawione w kodzie testów: wektory z pinu dla czterech kluczy (`units`, `counters`, `tech`, `terrainImprovements`) są w `static_catalog_web_vectors.json` (sekcja `pinData`, pełne rekordy z pinu), a test `engine_data_matches_the_pin_record_by_record_except_the_named_divergences` porównuje rekord po rekordzie z jawną listą `KNOWN_STATIC_DATA_DIVERGENCES` (80 wpisów: units 35, counters 1, tech 32, terrainImprovements 12). Lista jest dokładna: nowa rozbieżność i nieaktualny wpis są obie błędem. Tabela pin vs silnik jest w sekcji 2.

Rozbieżności danych NIE zostały usunięte: dane silnika (`rust-port/engine/data/*.json`) nie były zmieniane, bo dispatch tego zakazuje, a ich synchronizacja z pinem to osobny temat (D1). Dopóki D1 nie jest rozstrzygnięte, katalog podaje wartości silnika, a nie webowe (np. Falanga `meleeAttack` 5 zamiast 7).

GOAL pkt 1 („wartości równe pinowi”) NIE JEST SPEŁNIONY dla czterech kluczy: `units` (35 z 75 rekordów), `counters` (brakuje 1 rekordu), `tech` (32 z 32 rekordów różnią się: pole `id` i treść), `terrainImprovements` (12 z 24 rekordów). Test rekordowy te rozbieżności nazywa, ale ich nie zamyka. Druga część pkt 1 (żadne pole czytane przez panele nie jest `undefined`) NIE jest spełniona dla `wiki` (sekcja 7). Decyzje: D1 i D6 (sekcja 6).

Mutacje Rust (ustalenie 8) wykonane: pominięty rekord i zła epoka kosztu czerwienią testy. Komentarze dekodera i `main.ts` poprawione (ustalenie 7b, 7c).

## 1. Rozstrzygnięcie ustaleń Final Control r3 (numer = numer ustalenia)

1. NAPRAW (ustalenie A, K5 i GOAL): wykonane.
   - `static_catalog_gen_web_vectors.mjs`: nowa stała `DIFFERENT_DATA_FILES` i wynik `pinData` (pełne rekordy z `git show 07d2fbd72:gra/data/{units,counters,tech,terrain-improvements}.json`). Hash `pinHashes` bez zmian (te cztery pliki nie są równe pinowi, więc nie są hashowane).
   - Regeneracja: przed zmianą generator odtwarzał obecny plik bajt w bajt; po zmianie różnica to wyłącznie nowy klucz `pinData` (+6503 linie, zero usuniętych linii, istniejące klucze równe).
   - `static_catalog_contract.rs`: test `engine_data_matches_the_pin_record_by_record_except_the_named_divergences` (porównanie rekord po rekordzie, także obecność rekordu po jednej stronie, pola najwyższego poziomu `tech.json` i `_`-pól `terrain-improvements.json`), lista `KNOWN_STATIC_DATA_DIVERGENCES` i test `known_static_data_divergences_name_each_record_once`.
   - Porównanie wartości, nie reprezentacji: liczby są kanonizowane (`91` i `91.0` to ta sama wartość, tak jak w JS). Pierwszy przebieg testu był czerwony właśnie przez reprezentację liczb (`serde_json` porównywał `91` z `91.0`); poprawione przed commitem. Ten czerwony przebieg potwierdza, że porównanie jest czułe.
   - Tabela pin vs silnik: sekcja 2.
2. DECYZJA ORKIESTRATORA (synchronizacja danych): nie rozstrzygam, nie zmieniam danych. Patrz D1.
3. NAPRAW (ustalenie B, K2, nazwy pól): opisane w tabeli (sekcja 2). Nazwy pól `units` i `counters` są jak w pinie. `terrainImprovements`: brak `zastosowanie_surowca` w 8 rekordach i różne wartości pól w 4 kolejnych (sekcja 2). `tech`: dodatkowe pole `id` w 32 rekordach (pin go nie ma). Front nie czyta `zastosowanie_surowca` (`grep -rn zastosowanie_surowca src-tauri/frontend-v2/src` daje zero trafień). Czy któryś panel czyta `tech.id`, w tym temacie nie sprawdzono. Dane pozostają jak w silniku (D1).
4. DECYZJA ORKIESTRATORA (allowlista, zarzut 2): nie zmieniałem dispatchu. Patrz D2.
5. DECYZJA ORKIESTRATORA (odchylenia, zarzut 3): nie zmieniałem kodu `bridge.rs` ani `bridge_contract.rs`. Patrz D3.
6. DECYZJA ORKIESTRATORA (i18n, zarzut 6): patrz D4. Przepisałem po angielsku komentarze, które sam zmieniłem lub dopisałem w `main.ts` i `staticCatalogRead.ts` oraz nowe doc-komentarze w `static_catalog_contract.rs`.
7. NAPRAW (nity):
   - (a) `contentHash` w `StaticCatalogDto` (`src-tauri/frontend-v2/src/viewmodel/types.ts:208`): z wymaganego na opcjonalne jest poszerzeniem, nie zawężeniem. Opisane jako odchylenie w sekcji 7. Ścieżka `rust-port/src/viewmodel/types.ts` z ustalenia jest błędna; poprawna to `src-tauri/frontend-v2/src/viewmodel/types.ts`. Korekta Obrony r4 (zarzut 5): pole usunięto z interfejsu (`src-tauri/frontend-v2/src/viewmodel/types.ts:206-208`) i z `MOCK_STATIC_CATALOG` (`controller/mockCatalog.ts:14-15`); patrz sekcja 7.
   - (b) `main.ts` (blok `installed`): trzy rzutowania `as` (`units` → `as UnitDefDto[]`, `civs` → `as CivsCatalogDto`, `newGameDefaultRenderQuality` → `as QualityTierDto`) są nazwane w komentarzu nad blokiem, z uwagą, że dekoder sprawdza tylko, że `units` jest listą. Zmiana wyłącznie komentarza.
   - (c) `staticCatalogRead.ts`: doc-komentarz `decodeStaticCatalogResponse` przepisany tak, by nie przeceniał walidacji (wymienia, co jest sprawdzane, i wprost co nie: rekordy wewnątrz sekcji danych). Komentarz nad `return catalog as unknown as StaticCatalogBridgeDto` wyjaśnia rzutowanie. Kod bez zmian.
   - (d) `wiki: undefined` to nazwana luka (`KNOWN_STATIC_CATALOG_GAPS = ["wiki"]`, `rust-port/view-model/src/static_catalog.rs:21`), spoza 12 kluczy. Bez zmian, opisane.
   - (e) `controller/k07bWiring.ts:156` (`data.porBandLabels`): pre-existing, poza tematem, nie dotykane (patrz punkt 9).
8. NAPRAW (mutacje Rust, K8): wykonane dwie mutacje, obie czerwienią testy; plik przywrócony z kopii i potwierdzony `cmp`. Wyniki w sekcji 4.
9. pre-existing, poza tematem: `k07bWiring.ts:156` nie zmieniane; nic w `src` nie ustawia `porBandLabels`.

## 2. Tabela pin vs silnik (ustalenia A i B)

Porównanie: `git show 07d2fbd72:gra/data/<plik>` (pin) z `rust-port/engine/data/<plik>` (silnik, równy wbudowanemu `include_str!`). Wartości, nie reprezentacje (`91` = `91.0`). Liczby w tabeli: rekordy z różnicą; pola liczone po rekordach.

| Klucz (plik) | Rekordy pin / silnik | Klucz rekordu | Rekordy z różnicą | Pola różne (liczba rekordów) | Przykłady (pin → silnik) |
|---|---|---|---|---|---|
| `units` (`units.json`) | 75 / 75, nazwy i kolejność równe | `Jednostka` | 35 | Tech 27; fieldPower 9; Top3 3; Epoka 2; Historia 2; po 1: Atak, Obrona, Przebicie, Bonus vs Spearman %, meleeAttack, meleeDefence, piercing | Falanga meleeAttack 7 → 5; Falanga Bonus vs Spearman % 30 → 0; Konnica Epoka Żelazo → Brąz, Tech Sztuka wojenna → Jeździectwo; Procarz fieldPower 16 → 12 |
| `counters` (`counters.json`) | 18 / 17 | `Typ atakujący` \| `Cel (typ)` \| `Rodzaj (Atak/Obrona)` | 1 (brak w silniku) | rekord Falangite → Spearman, Atak, +30%, potwierdzone | brak rekordu w silniku |
| `tech` (`tech.json`, `technologie`) | 32 / 32; pola najwyższego poziomu równe | `Technologia` | 32 | `id` 32 (silnik dodaje, pin nie ma); „Odblokowuje budynek” 5; „Uwagi” 1 | Murarstwo: „Warsztat kamieniarski; Mury kamienne; Stela / Pomnik” → „Warsztat kamieniarski; Stela / Pomnik”; Oblężnictwo „Uwagi” (silnik ma dodatkowo Katapultę) |
| `terrainImprovements` (`terrain-improvements.json`) | 24 / 24; `_meta` równe | klucz ulepszenia | 12 | `zastosowanie_surowca` 8, brak w silniku (glinianka, kamieniolom, tartak, warzelnia_soli, kopalnia_miedzi, kopalnia_zelaza, kopalnia_cyny, kopalnia_zlota); `warunek` 3 (stadnina, droga, droga_brukowana); `uwagi` 2 (droga, droga_brukowana); `bonus` 1 (lodzie_rybackie); `surowiecOdblokowany_uwaga` 1 (kopalnia_zlota) | lodzie_rybackie `bonus` {zywnosc 6, praca 6, handel 6} → {zywnosc 2, praca 3, handel 3} |

Zgodne z pinem wartościowo (objęte hashem FNV-1a, `equal_data_files_hash_to_the_pin`): `buildings` (44 rekordy), `wonders` (4), `power-params` (8).

Ustalone w tej rundzie: wszystkie cztery klucze mają wektory z pinu i rekordową asercję. Ich wartości różnią się od pinu i tę różnicę nazywa lista `KNOWN_STATIC_DATA_DIVERGENCES`. Nazwy pól: `units` i `counters` jak w pinie; `tech` i `terrainImprovements` różnią się (sekcja 1, pkt 3). Pełna lista 80 wpisów jest w `static_catalog_contract.rs` (wygenerowana z tego samego porównania, które wykonuje test).

## 2a. Tabela pól `StaticCatalogDto` (kryterium 1; zarzut 2 Evaluatora r4)

Zakres: wszystkie pola interfejsu `StaticCatalogDto` (`src-tauri/frontend-v2/src/viewmodel/types.ts:206`) po Obronie r4: 15 pól najwyższego poziomu, 28 pól `constants` i 9 pól `labels` = 52 wiersze. Skróty: `ui/` = `src-tauri/frontend-v2/src/ui/`, `controller/` = `src-tauri/frontend-v2/src/controller/`, `svw.rs` = `rust-port/engine/src/domain/static_catalog_view.rs`, `br.rs` = `rust-port/engine/src/bridge.rs`, `vm` = `rust-port/view-model/src/static_catalog.rs`, `gra/` = pin `07d2fbd72`. Czytający: tylko kod produkcyjny (bez `*.test.mjs` i atrap). Wektory: `rust-port/engine/tests/static_catalog_web_vectors.json` (klucze `constantsExtra`, `labelsExtra` i najwyższego poziomu) i testy w `static_catalog_contract.rs`. Obrona r4 nie zmieniała kodu Rust, więc wyniki tych testów pochodzą z bramki Operatora na `133ff7da2` (59/59).

Statusy: PODAJE = dostarczane przed tematem (kreator nowej gry, `br.rs`); DODAJĘ = dostarczane przez `get_static_catalog` w tym temacie; FRONT = stała frontu, nie z silnika; LUKA = nazwana luka. „DIFF” = rozbieżność z pinem, nazwana (D1 lub poza tematem), nie zamknięta.

| # | Pole | Czyta front (HEAD) | Linia weba (pin) | Źródło w silniku | Wartość względem pinu | Status |
|---|---|---|---|---|---|---|
| 1 | `buildings` | `ui/entityCards/registry.ts:32`, `ui/entityCards/buildingAdapter.ts:66`, `ui/techDiscoveryNotice.ts:354` | `gra/data/buildings.json` | `svw.rs:162` (`BUILDINGS_JSON`) | SAME (`equal_data_files_hash_to_the_pin`) | DODAJĘ |
| 2 | `units` | `ui/entityCards/registry.ts:102`, `ui/entityCards/technologyAdapter.ts:136`, `ui/techDiscoveryNotice.ts:355` | `gra/data/units.json` | `svw.rs:163` (`UNITS_JSON`) | DIFF 35 z 75 rekordów (D1) | DODAJĘ (dane: D1) |
| 3 | `tech` | `ui/entityCards/registry.ts:82`, `ui/entityCards/technologyAdapter.ts:108`, `ui/techTreeView.ts:163` | `gra/data/tech.json` | `svw.rs:164` (`TECH_JSON`) | DIFF 32 z 32 rekordów: pole `id`, 5× „Odblokowuje budynek”, 1× „Uwagi” (D1) | DODAJĘ (dane: D1) |
| 4 | `terrainImprovements` | `ui/entityCards/registry.ts:57`, `ui/entityCards/improvementAdapter.ts:74`, `ui/entityCards/technologyAdapter.ts:100` | `gra/data/terrain-improvements.json` | `svw.rs:165` | DIFF 12 z 24 rekordów (D1) | DODAJĘ (dane: D1) |
| 5 | `wonders` | `ui/entityCards/registry.ts:178` | `gra/data/wonders.json` | `svw.rs:166` (`WONDERS_JSON`) | SAME | DODAJĘ |
| 6 | `counters` | `ui/unitInfoCard.ts:28`, `ui/entityCards/unitAdapter.ts:51` | `gra/data/counters.json` | `svw.rs:167` (`COUNTERS_JSON`) | DIFF: brak 1 rekordu (Falangite / Spearman / Atak, D1) | DODAJĘ (dane: D1) |
| 7 | `civs` | `ui/leaderPortraits.ts:22`, `ui/civBrandDisplay.ts:33`, `ui/newGameFlow.ts:66` | `gra/data/civs.json` | `br.rs:662` (`CIVS_JSON`, kreator) | SAME | PODAJE |
| 8 | `cityNamesPools` | `ui/newGameFlow.ts:66-67,1331` | `gra/data/city-names-pools.json` | `br.rs:764` (kreator) | SAME | PODAJE |
| 9 | `powerParams` | 0 odczytów przez panel (tylko dekoder `controller/staticCatalogRead.ts:124`) | `gra/data/power-params.json` | `svw.rs:168` (`POWER_PARAMS_JSON`) | SAME | DODAJĘ (nieczytane) |
| 10 | `uiParams` | `ui/uiParams.ts:19` | `gra/data/ui-params.json` | `br.rs:801` (kreator, `ui_params`) | DIFF: `nowa_gra.ustawienia` 17 vs 15 (poz. [6]: „Wojna epoki” vs „Wojna epoki z udziałem gracza”); poza tematem | PODAJE-ROZB (przed tematem) |
| 11 | `wiki` | `ui/wikiHubHud.ts:76-78` | `gra/src/data/wikiBundle.json` | brak; `vm/static_catalog.rs:21` `KNOWN_STATIC_CATALOG_GAPS = ["wiki"]` | — | LUKA (nazwana; `main.ts:188` `wiki: undefined`; sekcja 7) |
| 12 | `unitCategory` | `ui/unitRecruitCard.ts:88,256`, `controller/staticCatalog.ts:45` | `gra/src/units/setup.ts:246` (`categoryOf`, z definicją) | `svw.rs:128` (`unit_category()` `:535`) | wektor `categoryOf` zielony (`category_of_matches_web_pin_for_every_vector`); wejście `units`: DIFF (D1) | DODAJĘ |
| 13 | `unitCategoryNameOnly` | `controller/staticCatalog.ts:45` (tryb `withDef=false`) | `gra/src/units/setup.ts:246` (`categoryOf(id,'',false,undefined)`) | `svw.rs:137` | wektor `categoryOfNameOnly` zielony (`category_of_name_only_matches_web_pin_for_every_unit_name`) | DODAJĘ |
| 14 | `techTerrainUnlockLabels` | `ui/techTreeView.ts:174`, `ui/sciencePicker.ts:127` | `gra/src/game/improvement-tech.ts:129` (`terrainUnlockLabelsForTech`) | `svw.rs:146` (`tech_terrain_unlock_labels` `:681`) | wektor `techUnlockLabels` zielony (`tech_terrain_unlock_labels_match_web_pin_and_cover_every_tech`) | DODAJĘ |
| 15 | `terrainImprovementWorkCost` | `ui/entityCards/improvementAdapter.ts:99` | `gra/src/game/terrain-improvements.ts:108` (`scaleTerrainImprovementWorkCost`); epoka z wiersza: `gra/src/game/improvement-tech.ts:105` (`row.epoka`) | `svw.rs:152` (`terrain_improvement_work_costs` `:729`) | wektor `terrainWorkCost` i `scaleImprovementWorkCost` zielony (`terrain_improvement_work_cost_matches_web_pin_for_every_key`) | DODAJĘ |
| 16 | `constants.handelPctStep` | `ui/empireDetailPanel.ts:39` | `gra/src/game/cities.ts:554` (`= 10`) | `svw.rs:180` | wektor `constantsExtra` (`constants_and_labels_match_web_pin`) | DODAJĘ |
| 17 | `constants.maxProcentNauka` | `ui/empireDetailPanel.ts:40` | `cities.ts:557` (`= 60`) | `svw.rs:175` | wektor `constantsExtra` | DODAJĘ |
| 18 | `constants.minPodzialPracyBudynkiPercent` | 0 odczytów przez panel (dekoder `staticCatalogRead.ts:34`) | `cities.ts:432` (`= 50`) | `svw.rs:176` | wektor `constantsExtra` | DODAJĘ (nieczytane) |
| 19 | `constants.maxPodzialPracyBudynkiPercent` | `ui/cityPanel/k04b-podzial.ts:12` | `cities.ts:433` (`= 100`) | `svw.rs:177` | wektor `constantsExtra` | DODAJĘ |
| 20 | `constants.maxProcentPuliImperium` | `ui/empireDetailPanel.ts:41`, `ui/buildModeHud.ts:36` | `cities.ts:454` (`= 100 - MIN = 50`) | `svw.rs:178` (`100.0 - 50.0`) | wektor `constantsExtra` | DODAJĘ |
| 21 | `constants.maxUlepszeniaPracaAutoPercent` | `ui/buildModeHud.ts:37` | `cities.ts:228` (`= 100`) | `svw.rs:179` | wektor `constantsExtra` | DODAJĘ |
| 22 | `constants.wyzywienieMin` | `ui/empireDetailPanel.ts:45` | `gra/src/game/population-growth-v85.ts:28` (`= 0`) | `svw.rs:181` | wektor `constantsExtra` | DODAJĘ |
| 23 | `constants.wyzywienieMax` | `ui/empireDetailPanel.ts:46` | `population-growth-v85.ts:29` (`= 6`) | `svw.rs:182` | wektor `constantsExtra` | DODAJĘ |
| 24 | `constants.wyzywienieStep` | `ui/empireDetailPanel.ts:47` | `population-growth-v85.ts:45` (`= 0.5`) | `svw.rs:183` | wektor `constantsExtra` | DODAJĘ |
| 25 | `constants.researchQueueMax` | `ui/scienceHubHud.ts:98` | `gra/src/game/playerState.ts:82` (`= 4`) | `svw.rs:172` (`research_queue_max` `:780`, `player-state-params.json`) | wektor `researchQueueMax` zielony (`research_queue_and_power_label_follow_their_source_rules`) | DODAJĘ |
| 26 | `constants.progDominacjiPower` | `ui/victoryScreen.ts:50` | `gra/src/game/victory.ts:39` (`eStartProgDominacjiPower()`, `gra/src/data/e-start-params-loader.ts:137`) | `svw.rs:186` (`prog_dominacji_power` `:210`) | wektor `constantsExtra` | DODAJĘ |
| 27 | `constants.citizenUpkeepRatePerCitizen` | `ui/empireDetailPanel.ts:48` | `gra/src/game/citizen-resource-upkeep.ts:150` (`= 1.0`) | `svw.rs:184` | wektor `constantsExtra` | DODAJĘ |
| 28 | `constants.barbarianCooperationDefaultDurationTurns` | `ui/diplomacyTradeBasket.ts:48` | `gra/src/game/diplomacy-barbarian-cooperation.ts:25` (`= 10`) | `svw.rs:185` | wektor `constantsExtra` | DODAJĘ |
| 29 | `constants.fogExploredBrightness` | `ui/minimapHud.ts:272` | `gra/src/game/visibility.ts:31` (`= 0.175`) | nie z silnika: front `controller/cameraFocusPanels.ts:31` (`= 0.175`), dopisane w `main.ts:205` | równe pinowi (0.175) | FRONT |
| 30 | `constants.mapGenPhaseTotal` | `ui/mapLoadingOverlay.ts:231` | `gra/src/map/mapGenProgress.ts:6` (`= 10`) | `svw.rs:173` | wektor `mapGenPhaseTotal` zielony | DODAJĘ |
| 31 | `constants.mapGenPhaseLabels` | `ui/perfReport.ts:109`, `ui/sceneTimingReport.ts:20` | `gra/src/map/mapGenProgress.ts:16` | `svw.rs:174` (`map_gen_phase_labels` `:795`) | wektor `mapGenPhaseLabels` zielony | DODAJĘ |
| 32 | `constants.tempoGry` | `ui/techTreeView.ts:507` | `gra/src/game/tech-tempo.ts:22` (`TEMPO_GRY`) | `svw.rs:187` (`tempo_gry` `:239`) | wektor `constantsExtra` | DODAJĘ |
| 33 | `constants.zywnoscNaPn` | `ui/diplomacyTradeBasket.ts:46` | `gra/src/game/diplomacy-value-catalog.ts:124` (`diplomacyZywnoscNaPn`) | `svw.rs:188` | wektor `constantsExtra` | DODAJĘ |
| 34 | `constants.progDarRelacja` | `ui/diplomacyTradeBasket.ts:45` | `diplomacy-value-catalog.ts:750` (`diplomacyProgDarRelacja`) | `svw.rs:192` | wektor `constantsExtra` | DODAJĘ |
| 35 | `constants.handelZaufaniePerTura` | `ui/diplomacyTradeBasket.ts:47` | `diplomacy-value-catalog.ts:763` (`diplomacyHandelZaufaniePerTura`) | `svw.rs:193` | wektor `constantsExtra` | DODAJĘ |
| 36 | `constants.handelSurowceKeys` | `ui/diplomacyTradeBasket.ts:464` | `diplomacy-value-catalog.ts:258` (`HANDEL_SUROWCE_CENA_ROW`), `:425` | `svw.rs:171` (`handel_surowce_keys` `:745`) | wektor `handelSurowceKeys` zielony (`handel_surowce_keys_drop_rows_without_a_valid_price`) | DODAJĘ |
| 37 | `constants.audienceMultiOwnActionIds` | `ui/diplomacyAudience.ts:57` | `gra/src/game/diplomacy-audience-actions.ts:132` | `svw.rs:197` (literał `["14"]`) | wektor `constantsExtra` | DODAJĘ |
| 38 | `constants.miastoAkcjeDozwolone` (opcjonalne) | `ui/diplomacyTradeBasket.ts:55` | `diplomacy-value-catalog.ts:830` (`MIASTO_AKCJE_DOZWOLONE`) | `svw.rs:198` (literał `["pokoj","wasal"]`) | wektor `constantsExtra` | DODAJĘ |
| 39 | `constants.newGameDefaultPlayerCivId` | `ui/newGameFlow.ts:60` | `gra/src/map/newGameMapDefaults.ts:131` (`eStartPlayerCivId()`) | `br.rs:608` → `mapgen/params.rs:408` (`e-start-params.json` `defaulty.player_civ_id`) | `e-start-params.json` SAME; `rzymianie` na obu; brak wektora kodu | PODAJE |
| 40 | `constants.newGameDefaultStartEpochId` | `ui/newGameFlow.ts:61` | `newGameMapDefaults.ts:134` (`eStartEpochId()`) | `br.rs:609` → `params.rs:413` (`start_epoch_id`) | jw.; `kamien` na obu | PODAJE |
| 41 | `constants.newGameDefaultRenderQuality` | `ui/newGameFlow.ts:62` | `newGameMapDefaults.ts:141` (`eStartRenderQualityBundled()`) | `br.rs:610` → `params.rs:535` (`render_quality_bundled`, `medium` na obu) | jw.; front rzutuje `as QualityTierDto` (`main.ts`, blok `installed`) | PODAJE |
| 42 | `constants.maxTypyCywilizacjiMenu` | `ui/newGameFlow.ts:63` | `newGameMapDefaults.ts:547` (`= 15`) | `br.rs:611` → `params.rs:1080` (`typy_cywilizacji.sufit_menu`, `derived/mapgen-nowa-gra.json`) | równe: 15 = 15 (sprawdzone w Obronie r4) | PODAJE |
| 43 | `constants.landFractionPercentOpts` | `ui/newGameFlow.ts:64` | `newGameMapDefaults.ts:460` (`[80,70,60,50,40,30,20]`) | `br.rs:612` → `params.rs:962` (`udzial_ladu.opcje_procent`) | równe: [80..20] = [80..20] (sprawdzone w Obronie r4) | PODAJE |
| 44 | `labels.podzialPracyPulaLbl` | `ui/empireDetailPanel.ts:42` | `gra/src/game/cities.ts:511` (`'Ulepszenia (pula)'`) | `svw.rs:260` (`pin_text_labels` `:257`) | wektor `labelsExtra` (`constants_and_labels_match_web_pin`) | DODAJĘ |
| 45 | `labels.podzialPracyPulaPelna` | `ui/empireDetailPanel.ts:43` | `cities.ts:513` (`'Ulepszenia (pula imperium)'`) | `svw.rs:261` | wektor `labelsExtra` | DODAJĘ |
| 46 | `labels.podzialPracyPulaTip` | `ui/empireDetailPanel.ts:44` | `cities.ts:515` | `svw.rs:262` | wektor `labelsExtra` | DODAJĘ |
| 47 | `labels.traktatHandlowyLabel` | `ui/diplomacyAudience.ts:48`, `ui/diplomacyNegotiationModal.ts:17` | `gra/src/game/diplomacy-display.ts:280` (`'Traktat handlowy'`) | `svw.rs:263` | wektor `labelsExtra` | DODAJĘ |
| 48 | `labels.resourceAccessTradeWithdrawnReason` | `ui/diplomacyAudience.ts:50` | `gra/src/game/diplomacy-proposals.ts:433` | `svw.rs:264` | wektor `labelsExtra` | DODAJĘ |
| 49 | `labels.powerHudLabelPl` | `ui/power-labels.ts:21` | `gra/src/game/power-options.ts:23` (`'Moc'`) | `svw.rs:126` i `:812` (`power_hud_label_pl`, z `power-params.json`) | wektor `powerHudLabelPl` zielony | DODAJĘ |
| 50 | `labels.resourceKeyLabels` | `ui/diplomacyTradeBasket.ts:63` | `gra/src/game/diplomacy-display.ts:425` (`RESOURCE_KEY_LABEL`) | `svw.rs:265` | wektor `labelsExtra` | DODAJĘ |
| 51 | `labels.stockResourceLabels` | `ui/empireDetailPanel.ts:62`, `ui/cityPanel/k04-stock.ts:69` | `gra/src/game/building-stock-cost.ts:143` (`STOCK_RESOURCE_LABEL`) | `svw.rs:282` | wektor `labelsExtra` | DODAJĘ |
| 52 | `labels.daninaGenitive` | `ui/empireDetailPanel.ts:63` | `gra/src/game/danina-nazwa.ts:17` (`'podatku'`) | `svw.rs:299` | wektor `labelsExtra` | DODAJĘ |

Podsumowanie tabeli (52 wiersze = 15 + 28 + 9): DODAJĘ 42 (najwyższy poziom 11: `buildings`, `units`, `tech`, `terrainImprovements`, `wonders`, `counters`, `powerParams`, `unitCategory`, `unitCategoryNameOnly`, `techTerrainUnlockLabels`, `terrainImprovementWorkCost`; `constants` 22; `labels` 9); PODAJE 8 (`civs`, `cityNamesPools`, `constants` 5 z kreatora: wiersze 39–43; `uiParams` jako PODAJE-ROZB: wiersz 10, rozbieżność poza tematem); FRONT 1 (`fogExploredBrightness`, wiersz 29); LUKA 1 (`wiki`, wiersz 11). Pola czytane przez panele i nieprzypisane do źródła: brak; jedyne wartości `undefined` w produkcji to `wiki` (sekcja 7). Pola bez czytelnika w panelu (`powerParams`, `minPodzialPracyBudynkiPercent`) są dostarczane, bo dekoder je sprawdza (`controller/staticCatalogRead.ts`).

## 3. Zmiany w plikach (allowlista)

Wszystkie pliki mieszczą się w allowliście dispatchu (`rust-port/engine/tests/` — nowe pliki `static_catalog_*`; `src-tauri/frontend-v2/src/main.ts` — tylko instalacja katalogu; `src-tauri/frontend-v2/src/controller/staticCatalogRead.ts` — nowy dekoder). Nie zmieniono `gra/`, plików danych, `WERSJE.md`, `playbook.json`, `bridge.rs`, `view-model`, `static_catalog_view.rs`.

- `rust-port/engine/tests/static_catalog_gen_web_vectors.mjs`: `DIFFERENT_DATA_FILES`, `pinData`, komentarz nagłówka (+12/−1).
- `rust-port/engine/tests/static_catalog_web_vectors.json`: nowy klucz `pinData` (+6503, zero usuniętych).
- `rust-port/engine/tests/static_catalog_contract.rs`: import `BTreeSet`, `Map`; nagłówek (bullet o danych różnych od weba); `KNOWN_STATIC_DATA_DIVERGENCES` (80 wpisów), helpery (`keyed`, `non_record_fields`, `record_divergences`, `normalized`), test rekord po rekordzie, test unikalności listy. Usunięto tylko zmieniony bullet nagłówka i dwa importy, zastąpione rozszerzonymi.
- `src-tauri/frontend-v2/src/main.ts`: wyłącznie komentarze (blok `installed`).
- `src-tauri/frontend-v2/src/controller/staticCatalogRead.ts`: wyłącznie komentarze (doc `decodeStaticCatalogResponse`, komentarz przy rzutowaniu końcowym).
- Obrona r4 (zarzut 5): `src-tauri/frontend-v2/src/viewmodel/types.ts` (usunięte pole `contentHash`, −2 linie) i `src-tauri/frontend-v2/src/controller/mockCatalog.ts` (usunięte `contentHash` z `MOCK_STATIC_CATALOG`, −1 linia). Zapis: `24-obrona-r4.md`.
- `dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224/22-operator-r4.md`: ten raport.

Niecommitowane, nie moje (z rund 2–3, untracked, nie dodawane do commita): `16-obrona-r2.md`, `19-evaluator-r3.md`, `20-obrona-r3.md`, `21-final-control-r3.md`.

## 4. Bramki (wynik PRZED obok PO)

PRZED = stan `aa0ac80f6` według `21-final-control-r3.md`. PO = ten przebieg (commit w polu `commit`).

| Bramka | PRZED | PO |
|---|---|---|
| `cargo test --locked --test suite_g12 static_catalog` | 57 passed, rc 0 | 59 passed, 0 failed, rc 0 (w tym 2 nowe testy) |
| `cargo test --locked --test suite_g12` (pełna grupa) | 557 passed, 0 failed, 1 ignored | 559 passed, 0 failed, 1 ignored, rc 0 |
| `cargo test --locked --test bridge_contract` | 67/67 | 67/67, rc 0 |
| `cargo test --locked --test suite_guard` | 7/7 | 7/7, rc 0 |
| `cargo test --locked` (view-model) | rc 0 | rc 0, wszystkie grupy zielone |
| `cargo fmt --check` (engine) | rc 0 | rc 0 (po formatowaniu pliku kontraktu) |
| `cargo clippy --locked --test suite_g12 -- -D warnings` | nie uruchomiono | rc 0 (cel: lib i test suite_g12; nie `--all-targets` dla całego engine) |
| `npx tsc --noEmit` (frontend-v2) | rc 0 | rc 0 |
| `npm run check` (frontend-v2) | rc 0 | rc 0 (wszystkie weryfikatory: 0 niezgodnych) |
| `node --test` cztery pliki ogniskowe (`staticCatalogRead`, `main.cityPanel`, `main.diploList`, `main.newgame-error`) | 63/63 | 63/63, rc 0 |
| `node --test` wszystkie `*.test.mjs` z `src` i `tools` | 724 pass, 1 skip, 1 plik SIGKILL (726 testów) | 734 testy, 733 pass, 1 skip, 0 fail, rc 0; 80 plików (53 w `src`, 27 w `tools`). Korekta Obrony r4 (zarzut 4): poprzedni wpis „686 testów, 60 plików” był błędny; pomiar: `find src tools -name '*.test.mjs'` (80) i `node --test` na tych plikach (`/tmp/claude-0/s/895838939024/scratchpad/katalog-node-test.txt`) |
| `tools/i18n/check-new-code-en.mjs --mode warn --base d86cc2de0` | rc 0, 464 | rc 0, 464 (sekcja 6, D4) |
| `git diff --check` | rc 0 | rc 0 |
| `node tools/bramki-przed-push.mjs` (bramki szybkie) | nie uruchomiono | rc 0: zielone `git-diff-check`, `i18n-kod-en`, `bridge-contract-engine`, `frontend-v2-typecheck`, `engine-inputs-clippy`; długie (`engine-testy`, `engine-clippy`, `view-model-clippy`, `client-clippy`, `renderer-*`, `src-tauri-clippy`, harnessy Playwright, `msrv.yml`) NIE URUCHOMIONO, zrobi je CI |
| `git merge-tree HEAD origin/rust-port-wip/civ3-claude-20261220` | (r3: origin `d86cc2de0`, bez konfliktów po scaleniu) | 9 konfliktów vs origin `b433567d7` (sekcja 5; w r4 Operatora odczyt `b0c0a948b`) |

Mutacje Rust (ustalenie 8), wykonane w tym przebiegu, plik `static_catalog_view.rs` przywrócony z kopii `orig-static_catalog_view.rs` i potwierdzony `cmp`:

| Mutacja | Miejsce | Czerwone testy | Wynik |
|---|---|---|---|
| M1: pominięty rekord | `unit_rows` (`static_catalog_view.rs`): `.skip(1)`, pomija Wojownika | `computed_values_are_exactly_the_engine_records`; `missing_or_invalid_input_is_a_named_error_not_a_silent_default` | rc 101; przywrócono |
| M2: zła epoka kosztu | `terrain_improvement_work_costs`: epoka `row.epoka + 1.0` | `terrain_improvement_work_cost_matches_web_pin_for_every_key` | rc 101; przywrócono |

Mutacje frontu (zaślepka czerwieni 4 testy, pominięty check `units` czerwieni test 3) były wykonane i przywrócone w r3, nie powtarzano ich.

Nie uruchomiono (uczciwie): `cargo clippy --all-targets` dla samego engine (pokrycie częściowe przez `engine-inputs-clippy` w `bramki-przed-push`, zielone); `cargo +1.88.0 check --locked` (MSRV, osobny toolchain, pełna przebudowa poza budżetem rundy; w tym temacie zmiany Rust to kod testowy w istniejącym module, bez nowych konstrukcji poza stabilnymi); `cargo check` client i src-tauri (zmiana Rust ograniczona do testów engine, bez zmiany API); długie bramki z listy `bramki-przed-push` (tylko CI). Katalog `.target` usunięty po bramkach (`rm -rf`); bramka przed pushem używała własnego katalogu tymczasowego.

## 5. Konflikty z aktualnym origin (`merge-tree`)

`git fetch origin` (rc 0) w Obronie r4 przyniósł `origin/rust-port-wip/civ3-claude-20261220` = `b433567d7` (w r4 Operatora odczyt `b0c0a948b`: tip przesunął się po zakończeniu rundy). `git merge-tree --write-tree HEAD origin/rust-port-wip/civ3-claude-20261220` na `b433567d7`: rc 1, 9 konfliktów (`grep -c '^CONFLICT'` = 9; te same pliki co w r4 Operatora):

- `rust-port/engine/src/domain/mod.rs`
- `rust-port/engine/tests/bridge_contract.rs`
- `rust-port/engine/tests/suites/README.md`
- `rust-port/engine/tests/suites/g08.rs`, `g09.rs`, `g10.rs`, `g11.rs`, `g12.rs`
- `src-tauri/frontend-v2/src/main.cameraKeys.test.mjs`

Nie scalałem i nie rozstrzygałem: dispatch zakazuje merge, a rozstrzygnięcie należy do integracji orkiestratora (D5). Konflikty dotyczą głównie list modułów i tablic indeksów poleceń (wspólne z innymi tematami), a nie logiki katalogu.

## 6. Decyzje dla orkiestratora (przed integracją)

- D1 (ustalenie 2, najważniejsze): synchronizacja danych silnika z pinem: `units` (35 rekordów), `counters` (brak 1 rekordu), `tech` (`id` i 5 treści), `terrainImprovements` (12 rekordów; w tym 8 brakujących `zastosowanie_surowca`, `lodzie_rybackie`). Poza allowlistą tego tematu. Do czasu decyzji katalog niesie wartości silnika, nie webowe. Opcje: (a) osobny temat na sync danych, rozstrzygnięty przed integracją (rekomendowane: panele dostaną wartości webowe); (b) przyjęcie rozbieżności jako stanu znanego, z listą `KNOWN_STATIC_DATA_DIVERGENCES` jako zapisem.
- D2 (zarzut 2, ustalenie 4): allowlista poza dispatchem: 12 harnessów `controller/cityAttack.test.mjs`, `cityPick.test.mjs`, `mapWindowKeys.test.mjs`, `siegeEnd.test.mjs`; `src/main.cameraFocus.test.mjs`, `main.cameraKeys.test.mjs`, `main.language.test.mjs`, `main.mapState.test.mjs`, `main.mapView.test.mjs`, `main.cityPanel.test.mjs`, `main.diploList.test.mjs`, `viewRefresh.fixture.mjs`; atrapa `controller/staticCatalogFixture.mjs` (+55); `controller/mockCatalog.ts` (−7, skutek typu `StaticCatalogDto`). Każdy harness ma +2 −0 (stub `get_static_catalog`), bez usuniętych asercji; przyczyna: `load()` przy starcie (`main.ts:165`). FC rekomenduje rozszerzenie allowlisty; zapis w dispatchu lub w runie. Operator nie zmieniał allowlisty sam. Doprecyzowanie (Obrona r4, zarzut 1): poza allowlistą są wyłącznie osiem plików z zarzutu 1 (`src/main.*.test.mjs` ×7 i `src/viewRefresh.fixture.mjs`). Wkład tematu w każdy z nich to +2 −0 względem `d86cc2de0` (`git diff --numstat d86cc2de0 HEAD -- <plik>`). Harnessy w `controller/` są w allowlist. Obrona nie rozszerza allowlisty.
- D3 (zarzut 3, ustalenie 5): odchylenie od addytywności, dwie części. (a) `COMMAND_KINDS` w `bridge_contract.rs:34`: baza `138211cab` ma 29 wpisów, HEAD 32 (`git diff 138211cab HEAD`). Rozbicie: +`build_improvement`, +`undo_improvement` to wpisy wip spoza bazy (`d86cc2de0:bridge_contract.rs:59-60`; w `138211cab` brak; drugi rodzic scalenia `5cf32b529^2` je ma) i to one przesuwają indeksy poleceń od pozycji 25 (przenumerowanie). Wkład tematu to jeden wpis: `get_static_catalog` dopisany NA KOŃCU tablicy (indeks 31, `bridge_contract.rs:66,104`), bez przesunięcia poprzednich indeksów. (b) `BridgeResponse` (`bridge.rs:824-826`) i `BridgeDispatch` (`bridge.rs:1564-1565`) tracą `Eq` (`d86cc2de0` miał je: `bridge.rs:798`, `:1442`). Przyczyna: `BridgeResponse.static_catalog: Option<StaticCatalogDto>` (`bridge.rs:879`) zawiera `f64` (`vm/static_catalog.rs:61` `max_procent_nauka: f64`, przez `svw.rs:28` `constants`). `f64` nie implementuje `Eq`, więc `derive(Eq)` nie skompiluje się: odchylenie jest wymuszone, nie wybrane. Zapisać w decyzji orkiestratora jako odchylenie. Testy: `bridge_contract` 67/67 (bramka Operatora na `133ff7da2`).
- D4 (zarzut 6, ustalenie 6): i18n `check-new-code-en` w trybie warn: rc 0, 464 trafień w repo (bez zmiany względem FC r3). W plikach tematu (liczba trafień): `static_catalog_view.rs` 69, view-model `static_catalog.rs` 32, `bridgeTypes.ts` 21, `staticCatalogRead.test.mjs` 20, `static_catalog_contract.rs` 20, `static_catalog_gen_web_vectors.mjs` 14, `staticCatalogRead.ts` 11, `bridge.rs` 9, `main.ts` 4, `staticCatalogFixture.mjs` 4, `types.ts` 2, `bridgeTypes.typetest.ts` 2, `static_catalog_dto.rs` (view-model tests) 2. Część to literały danych (nazwy jednostek i technologii z polskimi znakami, np. w `KNOWN_STATIC_DATA_DIVERGENCES`) oraz wiersze już istniejące. Decyzja: przetłumaczyć w temacie albo osobny temat w rejestrze.
- D5 (konflikty): sekcja 5. Rozstrzygnięcie w integracji orkiestratora; rekomendacja: najpierw scalić origin w osobnej gałęzi integracyjnej, nie w tym temacie.
- D6 (zarzut 6, `wiki`): `wiki: undefined` (`main.ts:188`) czyta `ui/wikiHubHud.ts:76-78` przy ewaluacji modułu. Do wyboru: (a) dostawa `wiki` (`gra/src/data/wikiBundle.json` na pinie) jako nowa pozycja silnika, poza 12 kluczami dispatchu, więc poza zakresem tego tematu; (b) akceptacja luki z zapisem ryzyka (sekcja 7) i warunkiem: `portLevel2` nie podpinać przed dostawą `wiki`. Obrona nie wybiera (b) sama.

## 7. Odchylenia (do zapisu w decyzji orkiestratora)

- `contentHash` w `StaticCatalogDto`: w bazie `138211cab` pole było wymagane (`git show 138211cab:src-tauri/frontend-v2/src/viewmodel/types.ts`, linia 214), w r4 Operatora opcjonalne (poszerzenie typu, zarzut 5). Obrona r4 USUNĘŁA pole z interfejsu (`types.ts:206-208`) i z `MOCK_STATIC_CATALOG` (`controller/mockCatalog.ts:14-15`). Usunięcie jest odchyleniem od bazy (wymagane pole zniknęło), uzasadnionym: brak producenta w silniku i brak czytelnika w `src` (`grep -rn contentHash src-tauri/frontend-v2/src`: 0 trafień po zmianie). Siedem harnessów `tools/dom-harness/*.mjs` ustawia je w obiektach JS bez typu (bez wpływu na `tsc`; poza allowlistą, nie zmieniane). Dodanie wymaganego pola w `main.ts` wymagałoby wymyślonej wartości, więc nie wybrano tej drogi. `tsc --noEmit` rc 0.
- `BridgeResponse` i `BridgeDispatch` bez `Eq` (`bridge.rs`): sekcja 6, D3.
- `COMMAND_KINDS` 29 → 30 (r2) i 32 po scaleniu z origin (`bridge_contract.rs`): sekcja 6, D3.
- Luka `wiki` (`KNOWN_STATIC_CATALOG_GAPS = ["wiki"]`): nazwana, `wiki: undefined` w `main.ts:188`, poza 12 kluczami. RYZYKO (Obrona r4, zarzut 6): `ui/wikiHubHud.ts:76-78` czyta `staticCatalog().wiki` przy ewaluacji modułu (`wikiBundle.poradnik`, `wikiBundle.encyklopedia`), więc `undefined` daje `TypeError` w chwili załadowania modułu. Moduł nie jest ładowany dziś: `ui/portLevel2.ts` nie ma importerów (`grep -rn portLevel2 src-tauri/frontend-v2/src`: tylko jego własny plik i komentarze). Komentarz `portLevel2.ts:5-8` (dynamiczny import z `main.ts`) jest nieaktualny; plik poza allowlistą, nie zmieniany. Podpięcie `portLevel2` przed dostawą `wiki` da `TypeError`. GOAL pkt 1 nie jest spełniony dla `wiki`. Decyzja: D6.
- Dekoder sprawdza typy sekcji i wartości computed/constants/labels, ale nie rekordy wewnątrz `buildings`, `units`, `counters`, `tech`, `terrainImprovements`, `wonders`, `powerParams`. Ostatnie rzutowanie (`as unknown as StaticCatalogBridgeDto`) przepuszcza je bez walidacji. Opisane w komentarzu dekodera (zamiast poprzedniego przecenienia).
- Dane silnika różne od pinu w czterech kluczach (sekcja 2): zapisane w `KNOWN_STATIC_DATA_DIVERGENCES`, do rozstrzygnięcia w D1.

## 8. Uwagi procesowe

- Stopka commita: zgodnie z atrybucją systemową dla tej sesji (`Co-Authored-By: Claude <model> <noreply@anthropic.com>`), a nie `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Linia `Claude-Session` bez zmian. Zmiana wynika z konfliktu dwóch instrukcji; dispatch jest tekstem skryptu, nie decyzją właściciela.
- Commit wykonany lokalnie (`git -c user.name=Claude -c user.email=noreply@anthropic.com`), `git add` wyłącznie konkretnych plików z sekcji 3. Bez pushu, merge, PR i deployu.
- Worktree tematu nie usuwano. Katalog `.target` usunięto po bramkach.
- Ustalenie 9 (`k07bWiring.ts:156`) pozostaje otwarte jako pre-existing poza tematem.
