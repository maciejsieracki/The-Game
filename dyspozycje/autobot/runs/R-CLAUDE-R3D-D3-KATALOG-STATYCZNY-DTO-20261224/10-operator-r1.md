# R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224 — raport Operatora, runda 1/5

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224
GOAL: Front dostaje z silnika pełny katalog statyczny, którego wartości są równe danym i regułom weba na pinie 07d2fbd72; żadne pole czytane przez panele nie jest w produkcji undefined ani zaślepką; czego silnik nie zna, jest nazwane.
ZMIANY/COMMIT: brak zmian kodu (allowlista nietknięta, `git status` przed commitem: tylko pliki runDir). Commit obejmuje wyłącznie dwa pliki w `dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224/`: ten raport i `10-operator-r1-zgodnosc-danych.txt`. SHA — patrz pole `commit` wyniku.
TESTY: brak nowych testów (brak zmian kodu, więc brak mutacji). Bramki: patrz sekcja 4. Pomiar PO = pomiar PRZED (kod nie zmieniony).
BLOKADY: patrz sekcja 0 (4 blokady, z czego 2 wymagają decyzji orkiestratora o zakresie/tematach).
RUNDY: 1/5
NASTĘPNY KROK: osobny temat synchronizacji danych silnika do pinu web (pliki danych są poza allowlistą tego tematu), decyzja o zakresie (12 kluczy z dispatchu vs pełne 62 pola) i runda 2 dla kluczy o równych danych (sekcja 6).
DEPLOY/PUSH: NIE WYKONANO

Uwaga o ścieżkach: dispatch podaje dane weba jako `gra/src/data/*.json`. Na pinie 07d2fbd72 pliki JSON są w `gra/data/*.json` (`gra/src/data/` ma tylko loadery `*.ts` i `wikiBundle.json`). Ta rozbieżność nie zmienia wniosków.

## 0. Wniosek (dlaczego BLOK)

1. Cel wymaga wartości równych webowi. Cztery klucze z listy dispatchu (`units`, `counters`, `tech`, `terrainImprovements`) mają w silniku dane RÓŻNE od pinu web (sekcja 2). Web rozstrzyga (reguła WEB ROZSTRZYGA), więc to nie jest decyzja właściciela, tylko synchronizacja danych. Pliki danych są na liście NIE tego tematu i poza allowlistą, więc nie wolno ich tu zmienić.
2. Lista 12 kluczy z dispatchu jest niepełna. Pomiar (sekcja 1) pokazuje, że w produkcji brakuje 28 z 34 pól `constants`, 10 z 10 pól `labels` oraz 8 pól najwyższego poziomu (`contentHash`, `powerParams`, `wiki`, `unitCategory`, `unitCategoryNameOnly`, `techTerrainUnlockLabels`, `terrainImprovementWorkCost`, `buildings`/`wonders`). Dispatch mówi o „12 kluczach”, a realny zakres to 62 pola DTO. To wymaga decyzji o zakresie tematu.
3. Osobne, już działające w produkcji rozjechanie: `ui-params.json` (pole `nowa_gra.ustawienia`, dziś dostarczane przez `uiParams`) różni się od weba (sekcja 2). Kreator nowej gry pokazuje w produkcji inne dane niż web.
4. Bramka `bridge-contract-engine` nie została zakończona (przerwana limitem 300 s; sekcja 4).

## 1. Pomiar PRZED — każde pole StaticCatalogDto

Źródła po stronie frontu: `src-tauri/frontend-v2/src/viewmodel/types.ts` (typy), `src/main.ts:151-160` (instalacja), `src/controller/staticCatalog.ts`. Produkcja dostaje z `GetNewGameCatalog` (`rust-port/engine/src/bridge.rs:408-420`, `NewGameCatalogDto`) pola: `civs`, `cityNamesPools`, `eStartParams`, `uiParams`, `constants` (tylko 5 pól: `newGameDefaultPlayerCivId`, `newGameDefaultStartEpochId`, `newGameDefaultRenderQuality`, `maxTypyCywilizacjiMenu`, `landFractionPercentOpts`; `bridge.rs:583-589`). `main.ts:158-160` dokleja `constants.fogExploredBrightness` z frontu (`FOG_EXPLORED_BRIGHTNESS`), nie z silnika.

Legenda statusu:
- PODAJE = pole jest w produkcji dziś (źródło: GetNewGameCatalog).
- PODAJE-ROZB = pole jest w produkcji, ale wartości różnią się od weba.
- FRONT = wartość dokleja front, nie silnik.
- BLOK-DANE = silnik ma dane różne od weba (sekcja 2); nie da się dostarczyć równych wartości bez synchronizacji danych.
- DODAJĘ = źródło istnieje w silniku (dane lub funkcja), ale nie jest wystawione w katalogu.
- LUKA-PORT = brak w silniku; czysty odczyt lub stała z weba do przeniesienia 1:1.
- LUKA-? = brak trafienia w przeszukaniu silnika (snake_case, `rust-port/engine/src`, `rust-port/engine/data`, `rust-port/view-model/src`, `src-tauri/src`) i brak w katalogu.
- Linie weba: cytowane tylko te, które sprawdzono na pinie (oznaczone `pin`). Pozostałe to cytat z komentarza w `types.ts` i NIE są zweryfikowane na pinie.

### 1a. Pola najwyższego poziomu (18)

| Pole | Czyta front (plik:linia) | Web (pin) | Silnik dziś | Status |
|---|---|---|---|---|
| contentHash | brak odczytu | — | brak | LUKA-? (nieczytane) |
| buildings | entityCards/registry.ts:32, buildingAdapter.ts:66, technologyAdapter.ts:135 (5 odczytów) | gra/data/buildings.json (SAME) | BUILDINGS_JSON (`data/buildings_tech.rs:23`), nie w katalogu | DODAJĘ (dane równe) |
| units | registry.ts:102, technologyAdapter.ts:136, techDiscoveryNotice.ts:355 (4) | gra/data/units.json | units.json | BLOK-DANE (52 wartości różne) |
| tech | diplomacyTradeBasket.ts:448, registry.ts:82, technologyAdapter.ts:108 (7) | gra/data/tech.json | TECH_JSON (`buildings_tech.rs:25`) | BLOK-DANE (6 wartości tekstowych różne; +32 pola `id` tylko w silniku) |
| terrainImprovements | improvementAdapter.ts:74,91, registry.ts:57 (5) | gra/data/terrain-improvements.json | terrain-improvements.json (`loader.rs:218`) | BLOK-DANE (17 wartości różne, w tym lodzie_rybackie.bonus) |
| wonders | registry.ts:178 (1) | gra/data/wonders.json (SAME) | WONDERS_JSON (`buildings_tech.rs:24`) | DODAJĘ (dane równe) |
| counters | unitAdapter.ts:51 (1) | gra/data/counters.json | counters.json | BLOK-DANE (18 vs 17 wierszy; 7 wartości różne) |
| civs | civBrandDisplay.ts:33, leaderPortraits.ts:22, newGameFlow.ts:66 | gra/data/civs.json (SAME) | `civs` w NewGameCatalogDto | PODAJE (równe) |
| cityNamesPools | newGameFlow.ts:66-67 | city-names-pools.json (SAME) | `cityNamesPools` | PODAJE (równe) |
| powerParams | brak odczytu | power-params.json (SAME) | power-params.json (`units_combat.rs:499`) | DODAJĘ (nieczytane przez front) |
| uiParams | uiParams.ts:19 | gra/data/ui-params.json | `uiParams` | PODAJE-ROZB (nowa_gra: 17 vs 15 pozycji; etykieta [6] różna) |
| wiki | wikiHubHud.ts:76 | gra/src/data/wikiBundle.json | brak trafienia | LUKA-? |
| constants | 34 pól, patrz 1b | — | 5 pól z `bridge.rs:583-589` + FRONT (`fogExploredBrightness`) | patrz 1b |
| labels | 10 pól, patrz 1c | — | brak | LUKA (0 z 10) |
| unitCategory | unitRecruitCard.ts:89, icons/brandAssets.ts:177, unitInfographic.ts:99, unitInfoCard.ts (przez `unitCategoryFromCatalog`, controller/staticCatalog.ts:45) | categoryOf: gra/src/units/setup.ts:246 (pin; komentarz w types.ts podaje :239 — nieaktualna linia) | brak (`diplomacy.rs` ma tylko trafienie na nazwę) | BLOK-DANE (zależy od units) + DODAJĘ funkcji |
| unitCategoryNameOnly | jw. (ten sam helper, tryb withDef=false) | categoryOf(id,'',false,undefined) | brak | BLOK-DANE (zależy od units) |
| techTerrainUnlockLabels | sciencePicker.ts:127, techTreeView.ts:174 | terrainUnlockLabelsForTech: gra/src/game/improvement-tech.ts:129-138 (pin) | brak | LUKA-PORT (dane wejściowe równe: nazwa, epoka, tech, typ, wycinka nie są w różnicach) |
| terrainImprovementWorkCost | improvementAdapter.ts:99 | scaleTerrainImprovementWorkCost: gra/src/game/terrain-improvements.ts:108-115 (pin); karta używa `epoka` z wiersza (improvementAdapter.ts:175, pin) | `improvement_build.rs`, `improvements.rs` (trafienie na nazwę; równość funkcji NIE ZWERYFIKOWANA) | LUKA-PORT + DODAJĘ; dane wejściowe (koszt_praca, epoka) równe |

### 1b. `constants` (34 pola)

| Pole | Czyta front (plik:linia) | Silnik dziś | Status |
|---|---|---|---|
| newGameDefaultPlayerCivId | newGameFlow.ts:60 | `bridge.rs:583-589` | PODAJE (wartość nie porównana z pinem) |
| newGameDefaultStartEpochId | newGameFlow.ts:61 | jw. | PODAJE (jw.) |
| newGameDefaultRenderQuality | newGameFlow.ts:62 | jw. | PODAJE (jw.) |
| maxTypyCywilizacjiMenu | newGameFlow.ts:63 | jw. | PODAJE (jw.) |
| landFractionPercentOpts | newGameFlow.ts:64 | jw. | PODAJE (jw.) |
| fogExploredBrightness | minimapHud.ts:272 | front `main.ts:160` | FRONT |
| researchQueueMax | scienceHubHud.ts:98 | player-state-params.json: `research_queue_max: 4` (`data/derived/player-state-params.json:20`); web RESEARCH_QUEUE_MAX = 4 (`gra/src/game/playerState.ts:82`, pin) | DODAJĘ (wartość równa) |
| progDominacjiPower | victoryScreen.ts:50 | `data/economy_society_part2.rs`, e-start-params.json | DODAJĘ (równość nie zweryfikowana) |
| handelPctStep | empireDetailPanel.ts:39 | `domain/state.rs:2355` (fn `handel_pct_step`) | DODAJĘ (równość nie zweryfikowana) |
| maxProcentNauka | empireDetailPanel.ts:40 | brak trafienia | LUKA-? |
| minPodzialPracyBudynkiPercent | 0 odczytów | `state.rs` (trafienie) | DODAJĘ (nieczytane) |
| maxPodzialPracyBudynkiPercent | 0 odczytów | `state.rs` (trafienie) | DODAJĘ (nieczytane) |
| maxProcentPuliImperium | buildModeHud.ts:36, empireDetailPanel.ts:41 | `state.rs` (fn) | DODAJĘ (równość nie zweryfikowana) |
| maxUlepszeniaPracaAutoPercent | buildModeHud.ts:37 | `state.rs` (fn) | DODAJĘ (równość nie zweryfikowana) |
| wyzywienieMin / Max / Step | empireDetailPanel.ts:45-47 | `city_growth.rs`, `derived.rs` | DODAJĘ (równość nie zweryfikowana) |
| citizenUpkeepRatePerCitizen | empireDetailPanel.ts:48 | brak trafienia | LUKA-? |
| handelZlozeCenaBaza | 0 odczytów | brak trafienia | LUKA-? (nieczytane) |
| barbarianCooperationDefaultDurationTurns | diplomacyTradeBasket.ts:48 | brak trafienia | LUKA-? |
| mapGenPhaseTotal | mapLoadingOverlay.ts:231 | brak; web `MAP_GEN_PHASE_TOTAL = 10` (`gra/src/map/mapGenProgress.ts:6`, pin) | LUKA-PORT (stała) |
| mapGenPhaseLabels | perfReport.ts:109, sceneTimingReport.ts:20 | brak; web `MAP_GEN_PHASE_LABELS` (`gra/src/map/mapGenProgress.ts:16-27`, pin; 10 kluczy w kolejności) | LUKA-PORT (stała) |
| epochNumberToName | 0 odczytów | `production_units.rs` (trafienie) | DODAJĘ (nieczytane) |
| improvementKeys | 0 odczytów | wiele trafień (`okolica.rs` itd.) | DODAJĘ (nieczytane) |
| cityBuildingPrereq | 0 odczytów | `building_costs.rs`, `production_units.rs` | DODAJĘ (nieczytane) |
| waterAccessBuildingIds | 0 odczytów | brak trafienia | LUKA-? (nieczytane) |
| cityPanelRangeDepositLabels | 0 odczytów | `resource_access/*.rs` (trafienie) | DODAJĘ (nieczytane) |
| tempoGry | techTreeView.ts:507 | trafienia w `derived.rs`, `buildings_tech.rs` (nie zweryfikowano wartości); web `TEMPO_GRY` = {szybka:1, standardowa:2, dluga:4} (`gra/src/game/tech-tempo.ts:22-26`, pin) | DODAJĘ (równość nie zweryfikowana) |
| zywnoscNaPn | diplomacyTradeBasket.ts:46 | brak trafienia | LUKA-? |
| progDarRelacja | diplomacyTradeBasket.ts:45 | `civilizations.rs`, `diplomacy_locks.rs` | DODAJĘ (równość nie zweryfikowana) |
| handelZaufaniePerTura | diplomacyTradeBasket.ts:47 | `civilizations.rs` (trafienie) | DODAJĘ (równość nie zweryfikowana) |
| handelSurowceKeys | diplomacyTradeBasket.ts:464 | brak trafienia; web: klucze `HANDEL_SUROWCE_CENA_ROW` (`gra/src/game/diplomacy-value-catalog.ts:258-274`, pin; 15 kluczy) filtrowane przez `readHandelSurowceParam` (`:278`) i `diplomacyHandelSurowiecCenaZaBlok` (`:425-431`, pin). Dane `handel_surowce` w econ-params.json są równe (sekcja 2) | LUKA-PORT (dane równe) |
| audienceMultiOwnActionIds | diplomacyAudience.ts:57 | brak trafienia | LUKA-? (web: `game/diplomacy-audience-actions.ts:132-134` wg komentarza, nie zweryfikowano na pinie) |
| miastoAkcjeDozwolone | diplomacyTradeBasket.ts:55 | brak trafienia | LUKA-? (pole opcjonalne; wg komentarza web `game/diplomacy-value-catalog.ts:830`, nie zweryfikowano) |

### 1c. `labels` (10 pól)

| Pole | Czyta front | Silnik dziś | Status |
|---|---|---|---|
| podzialPracyPulaLbl | empireDetailPanel.ts:42 | `state.rs` (trafienie) | DODAJĘ (równość nie zweryfikowana) |
| podzialPracyPulaPelna | empireDetailPanel.ts:43 | brak | LUKA-? |
| podzialPracyPulaTip | empireDetailPanel.ts:44 | `state.rs` (trafienie) | DODAJĘ (równość nie zweryfikowana) |
| porBandLabels | 0 odczytów | brak | LUKA-? (nieczytane) |
| traktatHandlowyLabel | diplomacyAudience.ts:48, diplomacyNegotiationModal.ts:17 | brak; web `TRAKTAT_HANDLOWY_LABEL` (`game/diplomacy-display.ts:279`, wg komentarza) | LUKA-PORT |
| resourceAccessTradeWithdrawnReason | diplomacyAudience.ts:50 | brak | LUKA-? |
| powerHudLabelPl | power-labels.ts:21 | power-params.json `opcje.hud_etykieta.wartosc` = "Moc" (równe z domyślną webową `hudEtykietaPl` = 'Moc', `gra/src/game/power-options.ts:23,45`, pin) | DODAJĘ (wartość równa) |
| resourceKeyLabels | diplomacyTradeBasket.ts:63 | brak | LUKA-PORT (web `RESOURCE_KEY_LABEL`, `game/diplomacy-display.ts:416-432`, wg komentarza) |
| stockResourceLabels | empireDetailPanel.ts:62 | `building_costs.rs` (trafienie) | DODAJĘ (równość nie zweryfikowana) |
| daninaGenitive | empireDetailPanel.ts:63 | brak | LUKA-PORT (web `daninaLabelGenitive`, `game/danina-nazwa.ts:17-19`, wg komentarza) |

Podsumowanie pomiaru 1: w produkcji jest 6 z 34 pól `constants` (5 z silnika + 1 z frontu), 0 z 10 `labels`, 3 z 18 pól najwyższego poziomu (`civs`, `cityNamesPools`, `uiParams`). Front czyta pola nieobecne w produkcji bez walidacji: `staticCatalog().constants.X` daje cicho `undefined` (np. `empireDetailPanel.ts:39`, `scienceHubHud.ts:98`); odczyt pola z nieobecnego obiektu `labels` rzuca TypeError (np. `diplomacyAudience.ts:48`). Dla kreatora nowej gry moduł `newGameFlow.ts` jest ładowany dynamicznie po instalacji (`main.ts:580`), więc jego pięć odczytów przy ewaluacji działa; dla pozostałych modułów nie ustalono w tej rundzie, kiedy są ewaluowane.

## 2. Zgodność danych silnika z pinem web (wartości, nie bajty)

Metoda: `rust-port/engine/data/<plik>.json` porównane z `gra/data/<plik>.json` z pinu (`git show 07d2fbd72:...`) rekurencyjnie po wartościach JSON (skrypt `katalog-compare.py` w scratchpadzie; pełny wynik w `10-operator-r1-zgodnosc-danych.txt`). Różnice liczone bez limitu, osobno dla pól `id` dodanych tylko przez silnik.

| Plik | Wynik | Co dokładnie różni się | Wpływ na katalog |
|---|---|---|---|
| buildings.json | SAME | — | DODAJĘ możliwe |
| wonders.json | SAME | — | DODAJĘ możliwe |
| civs.json | SAME | — | PODAJE |
| city-names-pools.json | SAME | — | PODAJE |
| e-start-params.json | SAME | — | PODAJE |
| power-params.json | SAME | — | powerHudLabelPl, powerParams |
| econ-params.json | DIFF (5) | web-only: `budynek_huta_braz_epoka2/3_przepustowosc`; `budynek_huta_przepustowosc.opis` (tekst); silnik-only: `globalne.ai_rush_jednostka_max_na_ture`, `ai_rush_jednostka_rezerwa_zlota`. Sekcja `handel_surowce` — równa | handelSurowceKeys: dane równe |
| units.json | DIFF (52 wartości w 27 rekordach) | Atak, Obrona, Przebicie, fieldPower, Epoka, Tech, „Bonus vs Spearman %”, teksty Top3 — np. rekord [10] web: Atak 7, Obrona 12, Tech „Sztuka wojenna”; silnik: Atak 6, Obrona 10, Tech „Hutnictwo żelaza” | BLOK: units, unitCategory, unitCategoryNameOnly |
| counters.json | DIFF (7) | web 18 wierszy, silnik 17; wiersze [13]-[16] różne (Bonus, Typ atakujący, Cel (typ)) | BLOK: counters |
| tech.json | DIFF (6 wartości + 32 pola `id` tylko w silniku) | `Odblokowuje budynek` w [1], [15], [20], [25], [31]; `Uwagi` w [25]. Pole `id` nie istnieje w webie (kształt) | BLOK: tech |
| terrain-improvements.json | DIFF (17) | `lodzie_rybackie.bonus` handel 6 vs 3, praca 6 vs 3, zywnosc 6 vs 2; brak `zastosowanie_surowca` w silniku (6 wierszy); teksty `uwagi`/`warunek`/`surowiecOdblokowany_uwaga`. Pola `koszt_praca`, `epoka`, `tech`, `nazwa`, `typ`, `wycinka` — równe | BLOK: terrainImprovements (raw). terrainImprovementWorkCost i techTerrainUnlockLabels: dane wejściowe równe |
| ui-params.json | DIFF (2) | `nowa_gra.ustawienia`: web 17 pozycji, silnik 15; pozycja [6] label: web „Wojna epoki”, silnik „Wojna epoki z udziałem gracza” | PODAJE-ROZB (uiParams, produkcja dziś) |
| resources.json | DIFF (17) | 15 pól `id` tylko w silniku; `Uwagi` [8], [9] (tekst) | poza katalogiem dziś |
| society-params.json | DIFF (9) | 9 pól `id` tylko w silniku (`religie_cywilizacji`) | poza katalogiem dziś |
| terrain-yields.json | DIFF (1) | `terrain_modifiers[1].Uwagi` (tekst: „podatek” vs „handel”) | poza katalogiem dziś |
| combat-params.json | DIFF (8) | web-only: `oblężenie.militia_*` (6 pól i opisy); `militia_pop_fraction` 1.0 vs 0.2; opis `ranged_damage_mult` | poza katalogiem dziś |
| ai-params.json | DIFF (53) | web-only: `ai_wojna_armia_szuka_armii_*`, `sklad_armii_*`, `propozycja_wymiany_surowcow_cooldown_tur`, `tury_do_pokoju_po_prosbie` | poza katalogiem dziś |
| terrain-combat, terrain-movement, citizen-resource-upkeep, civ-ai, civ-matrix, civ-params, diplomacy, diplomacy-acceptance-points, epoka-ludnosc-manpower, map-gen-params, miasto-params, auto-battle-params | SAME | — | — |
| 12 plików bez kopii w silniku | ENGINE-ABSENT | army-consolidation-params, building-cards-top5, city-administrator-params, civ-music, diplomacy-aggressor-params, diplomacy-tick-params, diplomacy-war-peace-params, siege-engine-params, tech-cards-top5, war-allin-params, war-rules-params, war-weariness-params | poza zakresem (nie czyta ich katalog) |

Wniosek dla celu: cztery klucze listy dispatchu (`units`, `counters`, `tech`, `terrainImprovements`) NIE mogą dać wartości równych webowi bez synchronizacji danych. `buildings`, `wonders`, `powerHudLabelPl`, `researchQueueMax` i dane wejściowe `handelSurowceKeys`, `techTerrainUnlockLabels`, `terrainImprovementWorkCost` są równe. Rozbieżności nie zostały naprawione (zakaz zmiany plików danych), zgłaszam je.

## 3. Rozmiar odpowiedzi i wywołania (NAJPIERW pkt 3)

- Odpowiedź dziś (`GetNewGameCatalog`): proxy 54 615 B = kompaktowy JSON (UTF-8) czterech pól obecnych w produkcji z kopii w silniku: civs 28 633, city-names-pools 18 602, e-start-params 3 166, ui-params 4 214. To NIE jest zmierzony rozmiar odpowiedzi (nie uruchomiono silnika; brak `queries`, `constants`, nagłówka).
- Dane, które dołożyłby katalog (kompaktowe bajty plików źródłowych, bez narzutu DTO): units 224 543, buildings 115 158, tech 44 760, wonders 44 624, terrain-improvements 44 716, power-params 4 885, counters 2 091 = 480 777 B, czyli ok. 9× obecnej odpowiedzi. Kreator nowej gry nie czyta `units`/`buildings`/`tech`/`wonders` przy starcie. Dispatch każe rozważyć osobną komendę odczytu, jeśli to mierzalnie spowalnia kreator. Sam rozmiar wskazuje, że dołożenie tych danych do odpowiedzi kreatora podwoiłoby lub więcej jego ładunek, więc przemawia za osobną komendą; spowolnienia nie zmierzono (sekcja „Czas zbudowania”).
- Czas zbudowania odpowiedzi: NIE ZMIERZONO. Pomiar wymaga kompilacji silnika i osobnego harnessu (test wywołujący bridge), a kod nie był zmieniany; bez tego nie podaję liczby.
- Wywołania z frontu: `createNewGameCatalogReader` ma 2 miejsca wywołania w `main.ts`: start (`main.ts:151`, `load()` raz) i odczyt per etykieta rozmiaru mapy (`main.ts:231`, cache w `catalogReads` `main.ts:211-234`). Liczba realnych żądań IPC w sesji: 1 przy starcie plus po jednym na każdą etykietę, ale nie więcej niż raz na etykietę (cache).

## 4. Bramki (stan PRZED = stan PO)

- `git fetch origin`: OK (rc 0).
- `git merge-tree --write-tree HEAD origin/rust-port-wip/civ3-claude-20261220`: rc 0, bez konfliktu (drzewo `226005c0`).
- `node tools/bramki-przed-push.mjs` (`timeout 300`): rc 124 (limit czasu). Wyniki:
  - `git-diff-check`: ZIELONA.
  - `i18n-kod-en`: ZIELONA.
  - `bridge-contract-engine` (`cargo test --locked --test bridge_contract`): PRZERWANA limitem czasu, status NIESPRAWDZONE (2).
  - pozostałe bramki (engine-testy, engine/view-model/client/renderer/src-tauri clippy, msrv, frontend-v2 typecheck): NIE URUCHOMIONO (dłuższe niż limit; część tylko w CI, zgodnie z raportem skryptu).
  - Uwaga: lista „zmienionych plików” skryptu (29) obejmuje pliki innych tematów (PREBATTLE, siege_battle_client). Baza skryptu to `origin/rust-port-wip/civ3-claude-20261220` (8f71daa90), a HEAD gałęzi zawiera WIP z 138211cab. Ten wynik nie jest specyficzny dla tematu.
- Gates kodowe z dispatchu (`tsc --noEmit`, `npm run check`, `node --test`, `cargo check`/`clippy`/`fmt`, `cargo +1.88.0 check --locked`): NIE URUCHOMIONE — brak zmian kodu. Nie tworzono `CARGO_TARGET_DIR`, więc nie ma czego usuwać; worktree po bramkach czyste.
- `git diff --check` na commicie raportu: patrz wynik commita (wykonany przed commitem).

## 5. Mutacje

Nie dotyczy (brak testów kontraktu w tej rundzie). NIE WYKONANO.

## 6. Rekomendacja dla rundy 2 (decyzja orkiestratora)

1. Osobny temat (poza allowlistą tego tematu): synchronizacja `rust-port/engine/data/{units,counters,tech,terrain-improvements,ui-params}.json` do wartości `gra/data/*.json` na pinie 07d2fbd72. Trzeba też zdecydować o dodatkowych polach `id` w `tech`, `resources`, `society-params` (kształt różny od weba). Zmiana asercji w testach danych wymaga osobnej zgody.
2. Zakres: decyzja, czy D3-38 obejmuje pełne 62 pola (rekomendacja: tak, bo front czyta je z modułów, a zostawienie `constants`/`labels` jako undefined jest cichą awarią), czy rozbić na tematy.
3. Runda 2 może już teraz wystawić klucze o równych danych: `buildings`, `wonders`, `powerHudLabelPl`, `researchQueueMax`, `handelSurowceKeys` (port z `diplomacy-value-catalog.ts`), `mapGenPhaseLabels`/`mapGenPhaseTotal` (stałe), `techTerrainUnlockLabels` i `terrainImprovementWorkCost` (czyste odczyty; najpierw zweryfikować funkcję `scaleImprovementWorkCost` FALA2 na pinie). Zakaz uznania klucza za dostarczony bez porównania wartości (sekcja 2 wskazuje, które wartości już są równe).
4. Osobno do zgłoszenia: `uiParams` (kreator nowej gry) dziś pokazuje dane różne od weba — błąd w produkcji niezależny od tego tematu.
5. Drobne: komentarz w `types.ts` cytuje `categoryOf` pod `units/setup.ts:239`, a na pinie jest pod `:246`.

## 7. Pliki

- Ten raport: `dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224/10-operator-r1.md`
- Pełne porównanie wartości: `dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224/10-operator-r1-zgodnosc-danych.txt`
- Skrypt porównania (scratchpad, nie w repo): `/tmp/claude-0/s/895838939024/scratchpad/katalog-compare.py`
- Wyjście bramek (scratchpad): `/tmp/claude-0/s/895838939024/scratchpad/katalog-tmp/bramki.txt`
