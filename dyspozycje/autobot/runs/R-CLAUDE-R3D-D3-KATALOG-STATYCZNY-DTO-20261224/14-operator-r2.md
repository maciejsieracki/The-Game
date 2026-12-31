# R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224 — raport Operatora, runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224 (pozycja 38, dział D3 SILNIK-DTO)
GOAL: front dostaje z silnika katalog statyczny (`GetStaticCatalog`): dane gry z plików silnika bez zmian, wartości wyliczane i stałe równe pinowi `07d2fbd72` (wektory weba), każde pole czytane przez panele dostarczone albo nazwane luką z dowodem. Stan: 26 z 27 pól czytanych z luk dostarczono; jedyna luka `wiki` (nazwana, z dowodem).
Źródło kryteriów: `20-dispatch-r2.md` (commit f119f05bf) — rozstrzygnięcia 1–4, GOAL doprecyzowany, kryteria 1, 3, 5 zmienione.
ZMIANY/COMMIT: commit w `claude-wip/d3-katalog` (SHA w polu `commit` wyniku); allowlista + wymuszone zmiany poza nią (sekcja 6).
TESTY: patrz sekcja 5 (wszystkie bramki z 00 i 20 uruchomione; wyniki z kodami wyjścia).
BLOKADY: (1) `wiki` — dane `gra/src/data/wikiBundle.json` istnieją na pinie, w silniku brak; dodanie pliku danych jest poza tematem (NIE: pliki danych) — luka z dowodem wg rozstrzygnięcia 2. (2) Rozjazd danych `units`, `counters`, `tech`, `terrainImprovements` wobec weba: nie blokada (rozstrzygnięcie 1), praca D6. (3) `merge-tree` z bazą `origin/rust-port-wip/civ3-claude-20261220` ma konflikt TYLKO w generowanym `rust-port/engine/tests/suites/README.md` (sekcja 7).
RUNDY: 2/5
NASTĘPNY KROK: Evaluator (runda 2) → Final Control → integracja orkiestratora (po READY). Przy integracji: `python3 rust-port/engine/tests/suites/generate.py` (regeneracja README po scaleniu z bazą).
DEPLOY/PUSH: NIE WYKONANO

## 0. Wniosek

Runda 1 zablokowała temat na dwóch sprawach: (a) cztery klucze mają dane różne od weba, (b) zakres 12 kluczy był za wąski. Rozstrzygnięcie 1 i 2 (`20-dispatch-r2.md`) przesuwa dane różne do pracy D6 i ustala zakres na wszystkie pola czytane przez panele. Ta runda:

- dostarcza wszystkie 12 kluczy z listy dispatchu (dane surowe i wartości wyliczane);
- dostarcza 26 z 27 pól czytanych przez panele, których r1 nie miał (stałe i etykiety, z kodem weba na pinie jako źródłem wartości);
- nazywa jedną lukę z dowodem: `wiki`.

Status PASS-WITH-NOTES: kryteria 1–8 spełnione (uzasadnienie w sekcji 8); GOAL spełniony z wyjątkiem `wiki`, którego pole zostaje `undefined` w produkcji tak jak przed zmianą.

## 1. Tabela pól (kryterium 1; zastępuje tabele r1 §1)

Legenda: **DOSTARCZONE-WEKTOR** = wartość równa kodowi weba na pinie (wektor generatora); **DOSTARCZONE-DANE** = surowy JSON z pliku silnika (równość z pinem liczona skrótem FNV-1a kanonicznego JSON-a, albo świadomie różna — D6); **LUKA-Z-DOWODEM** = nazwana luka; **NIECZYTANE** = panele tego nie czytają (nie dostarczane, nie są luką).

### 1a. Dane gry i wartości wyliczane (12 kluczy dispatchu + pola pokrewne)

| Pole | Czyta front (plik:linia) | Źródło na pinie 07d2fbd72 | Źródło w silniku | Stan |
|---|---|---|---|---|
| `buildings` | entityCards/registry.ts:32 i in. | `gra/data/buildings.json` | `data/buildings.json` (surowy) | DOSTARCZONE-DANE, skrót = pin |
| `wonders` | registry.ts:178 | `gra/data/wonders.json` | `data/wonders.json` (surowy) | DOSTARCZONE-DANE, skrót = pin |
| `units` | registry.ts:102, technologyAdapter.ts:136, techDiscoveryNotice.ts:355 | `gra/data/units.json` | `data/units.json` (75 rekordów) | DOSTARCZONE-DANE; RÓŻNE od weba (D6), test: 75 rekordów, pola bez strat |
| `counters` | unitAdapter.ts:51 | `gra/data/counters.json` | `data/counters.json` (17 rekordów) | DOSTARCZONE-DANE; RÓŻNE (D6), bez strat |
| `tech` | diplomacyTradeBasket.ts:448, registry.ts:82, technologyAdapter.ts:108 | `gra/data/tech.json` | `data/tech.json` (32 technologie) | DOSTARCZONE-DANE; RÓŻNE (D6), bez strat |
| `terrainImprovements` | improvementAdapter.ts:74,91, registry.ts:57 | `gra/data/terrain-improvements.json` | `data/terrain-improvements.json` | DOSTARCZONE-DANE; RÓŻNE (D6), bez strat |
| `powerParams` | (nieczytane przez panele) | `gra/data/power-params.json` | `data/power-params.json` | DOSTARCZONE-DANE, skrót = pin |
| `unitCategory` | unitRecruitCard.ts:89, brandAssets.ts:177, unitInfographic.ts:99; staticCatalog.ts:45 | `categoryOf(Jednostka, 'Rola (linia)', Super-jednostka === 'TAK', Typ)`: `gra/src/units/setup.ts:246` (r1 podał :239 — linia nieaktualna) | `domain/static_catalog_view.rs::unit_category` (port gałąź po gałęzi) | DOSTARCZONE-WEKTOR: 124 wejścia (75 rekordów silnika + 49 syntetycznych pokrywających gałęzie i diakrytyki) |
| `unitCategoryNameOnly` | techDiscoveryNotice.ts:386, technologyAdapter.ts:215, cityPanel.ts:6403 | `categoryOf(id, '', false, undefined)`, `setup.ts:246` | j.w. | DOSTARCZONE-WEKTOR: 75 nazw |
| `techTerrainUnlockLabels` | sciencePicker.ts:127, techTreeView.ts:174 | `terrainUnlockLabelsForTech`: `gra/src/game/improvement-tech.ts:129-138` (pin) | port `readMeta`/`requiredTechIds`/`normalizeTech` na danych silnika (`ulepszenia-budowa.json`: `wiele_tech`, `kanoniczne`, `brak_wymagania`; kolejność kluczy z `ImprovementCatalog`) | DOSTARCZONE-WEKTOR: 33 technologie (puste listy też) |
| `terrainImprovementWorkCost` | improvementAdapter.ts:99 | `scaleTerrainImprovementWorkCost(koszt_praca, epoka)`: `gra/src/game/terrain-improvements.ts:108-115`; karta podaje `epoka` z wiersza: `gra/src/ui/entityCards/improvementAdapter.ts:175` (pin) | `domain::improvements::scale_terrain_improvement_work_cost` (silnik, ponownie użyte) | DOSTARCZONE-WEKTOR: 22 klucze z numerycznym `koszt_praca` |
| `constants.handelSurowceKeys` | diplomacyTradeBasket.ts:464 | `diplomacyHandelSurowceCatalog` i `HANDEL_SUROWCE_CENA_ROW`: `gra/src/game/diplomacy-value-catalog.ts:258-274`, `readHandelSurowceParam` :278 | tabela 15 wierszy 1:1 z pinu + `econ-params.json` `handel_surowce[*].normal` (≥0, skończone) | DOSTARCZONE-WEKTOR: 15 kluczy w kolejności pinu |
| `constants.researchQueueMax` | scienceHubHud.ts:98 | `RESEARCH_QUEUE_MAX = 4`: `gra/src/game/playerState.ts:82` | `player-state-params.json` `research_queue_max` | DOSTARCZONE-WEKTOR (4) |
| `constants.mapGenPhaseLabels` | perfReport.ts:109, sceneTimingReport.ts:20 | `MAP_GEN_PHASE_LABELS`: `gra/src/map/mapGenProgress.ts:16-27` | literal 1:1 z pinu (silnik nie ma; w i18n/locales brak tych tekstów — sprawdzone grepem) | DOSTARCZONE-WEKTOR: 10/10, kolejność kluczy |
| `labels.powerHudLabelPl` | ui/power-labels.ts:21 | `mocLabel()`: `gra/src/ui/power-labels.ts` + `readStr` `gra/src/game/power-options.ts:34` | `power-params.json` `opcje.hud_etykieta.wartosc`, `readStr` (trim, pusty → „Moc”) | DOSTARCZONE-WEKTOR: „Moc” |

### 1b. Stałe i etykiety dodane w tej rundzie (rozstrzygnięcie 2: pola czytane przez panele)

Wartości liczy kod weba transpilowany z pinu (`static_catalog_gen_web_vectors.mjs`, moduły REAL) albo stała/literał z pinu (wektor w `labelsExtra`/`constantsExtra`). Literal tam, gdzie web ma stałą bez źródła w danych silnika.

| Pole | Czyta (plik:linia) | Pin (definicja) | Źródło w porcie | Stan |
|---|---|---|---|---|
| `constants.maxProcentNauka` | empireDetailPanel.ts:40 | `MAX_PROCENT_NAUKA = 60`, `cities.ts:557` | literal | WEKTOR = 60 |
| `constants.minPodzialPracyBudynkiPercent` | k04b-podzial.ts:12 | `MIN_PODZIAL_PRACY_BUDYNKI_PERCENT = 50`, `cities.ts:432` | literal | WEKTOR = 50 |
| `constants.maxPodzialPracyBudynkiPercent` | k04b-podzial.ts:12 | `MAX_PODZIAL_PRACY_BUDYNKI_PERCENT = 100`, `cities.ts:433` | literal | WEKTOR = 100 |
| `constants.maxProcentPuliImperium` | buildModeHud.ts:36, empireDetailPanel.ts:41 | `MAX_PROCENT_PULI_IMPERIUM = 100 - MIN…`, `cities.ts:454` | `100 - 50` | WEKTOR = 50 |
| `constants.maxUlepszeniaPracaAutoPercent` | buildModeHud.ts:37 | `MAX_ULEPSZENIA_PRACA_AUTO_PERCENT = 100`, `cities.ts:228` | literal | WEKTOR = 100 |
| `constants.handelPctStep` | empireDetailPanel.ts:39 | `HANDEL_PCT_STEP = 10`, `cities.ts:554` | literal | WEKTOR = 10 |
| `constants.wyzywienieMin/Max/Step` | empireDetailPanel.ts:45-47 | `WYZYWIENIE_MIN = 0`, `_MAX = 6`, `_STEP = 0.5`, `population-growth-v85.ts:28,29,45` | literal | WEKTOR = 0 / 6 / 0,5 |
| `constants.citizenUpkeepRatePerCitizen` | empireDetailPanel.ts:48 | `CITIZEN_UPKEEP_RATE_PER_CITIZEN = 1.0`, `citizen-resource-upkeep.ts:150` | literal | WEKTOR = 1 |
| `constants.barbarianCooperationDefaultDurationTurns` | diplomacyTradeBasket.ts:48 | `BARBARIAN_COOPERATION_DEFAULT_DURATION_TURNS = 10`, `diplomacy-barbarian-cooperation.ts:25` | literal | WEKTOR = 10 |
| `constants.progDominacjiPower` | victoryScreen.ts:50 | `PROG_DOMINACJI_POWER = eStartProgDominacjiPower()`, `victory.ts:39`; funkcja `e-start-params-loader.ts:137` | `e-start-params.json` `zwyciestwo.prog_dominacji_power`, zakres (0,1), inaczej 0,5 (reguła webowa) | WEKTOR = 0,5 (dane = pin) |
| `constants.tempoGry` | techTreeView.ts:507, diplomacyNegotiationModal.ts:13 | `TEMPO_GRY`, `tech-tempo.ts:22` | `tech.json` `tempo_gry` (bez pól `_`) | WEKTOR {szybka 1, standardowa 2, dluga 4} |
| `constants.zywnoscNaPn` | diplomacyTradeBasket.ts:46 | `diplomacyZywnoscNaPn()`, `diplomacy-value-catalog.ts:124`; odczyt `_reguly` = `diplomacy.json` `wartosc_katalog` | `diplomacy.json` `wartosc_katalog.pn_zywnosc.jednostki_na_pn` (strict) | WEKTOR = 1 |
| `constants.progDarRelacja` | diplomacyTradeBasket.ts:45 | `diplomacyProgDarRelacja()`, `diplomacy-value-catalog.ts:750` (`prog_dar_relacja`, poziom `normal`) | `diplomacy.json` `pn_relacja.prog_dar_relacja` (strict) | WEKTOR = 30 |
| `constants.handelZaufaniePerTura` | diplomacyTradeBasket.ts:47 | `diplomacyHandelZaufaniePerTura()`, `diplomacy-value-catalog.ts:763` | `diplomacy.json` `pn_relacja.dobra_wola_zaufanie_per_tura` (strict) | WEKTOR = 1 |
| `constants.audienceMultiOwnActionIds` | diplomacyAudience.ts:57 | `uiActionAllowsMultipleOwnOnTable`: `gra/src/game/diplomacy-audience-actions.ts:132-134` (`actionId === '14'`) | literal `["14"]` | WEKTOR = ["14"] (wyznaczony wywołaniami 0–200) |
| `constants.miastoAkcjeDozwolone` | diplomacyTradeBasket.ts:55 | `MIASTO_AKCJE_DOZWOLONE`, `diplomacy-value-catalog.ts:830` | literal `["pokoj","wasal"]` | WEKTOR |
| `labels.podzialPracyPulaLbl` | empireDetailPanel.ts:42 | `PODZIAL_PRACY_PULA_LBL`, `cities.ts:511` | tekst 1:1 | WEKTOR |
| `labels.podzialPracyPulaPelna` | empireDetailPanel.ts:43 | `PODZIAL_PRACY_PULA_LBL_PELNA`, `cities.ts:513` | tekst 1:1 | WEKTOR |
| `labels.podzialPracyPulaTip` | empireDetailPanel.ts:44 | `PODZIAL_PRACY_PULA_TIP`, `cities.ts:515` | tekst 1:1 | WEKTOR |
| `labels.traktatHandlowyLabel` | diplomacyAudience.ts:48, diplomacyNegotiationModal.ts:17 | `TRAKTAT_HANDLOWY_LABEL`, `diplomacy-display.ts:280` | tekst 1:1 | WEKTOR |
| `labels.resourceAccessTradeWithdrawnReason` | diplomacyAudience.ts:50 | `RESOURCE_ACCESS_TRADE_WITHDRAWN_REASON`, `diplomacy-proposals.ts:432` | tekst 1:1 | WEKTOR |
| `labels.resourceKeyLabels` | diplomacyTradeBasket.ts:63 | `RESOURCE_KEY_LABEL`, `diplomacy-display.ts:425` (nieeksportowany — literal obiektu z pinu, wektor z tego samego pliku) | mapa 1:1 (15 kluczy) | WEKTOR |
| `labels.stockResourceLabels` | empireDetailPanel.ts:62, k04-stock.ts:69 | `STOCK_RESOURCE_LABEL`, `building-stock-cost.ts:143` | mapa 1:1 (15 kluczy) | WEKTOR |
| `labels.daninaGenitive` | empireDetailPanel.ts:63 | `daninaLabelGenitive()` → `'podatku'`, `danina-nazwa.ts:17` | literal | WEKTOR |

Pole `constants.fogExploredBrightness` dokleja front (`main.ts`), pola `civs`, `cityNamesPools`, `uiParams` i pięć stałych nowej gry przychodzą z `GetNewGameCatalog` bez zmian.

### 1c. Luka z dowodem i pola nieczytane

| Pole | Stan | Dowód |
|---|---|---|
| `wiki` (czyta `wikiHubHud.ts:76`) | LUKA-Z-DOWODEM | Pin: `gra/src/data/wikiBundle.json` (blob 07d2fbd72, 1 216 187 B). Silnik: brak danej (grep `wikiBundle`/`poradnik` w `rust-port/engine` — 0 trafień). Dodanie pliku danych jest poza tematem (NIE: pliki danych). Pole zostaje `undefined` jak przed zmianą. |
| `contentHash` | NIECZYTANE | Front: tylko `types.ts:214` i `mockCatalog.ts:15` (MOCK). |
| `epochNumberToName`, `improvementKeys`, `cityBuildingPrereq`, `waterAccessBuildingIds`, `cityPanelRangeDepositLabels`, `handelZlozeCenaBaza`, `porBandLabels` | NIECZYTANE | Zero odczytów w `src` (grep). Nie dostarczane. |

Pola r1 oznaczone „wg komentarza” (`types.ts`) zastąpione linią pinu w tabelach 1a–1c. Korekta: `categoryOf` jest na pinie w `setup.ts:246`, nie `:239`.

## 2. Zgodność danych z pinem (wartości, nie bajty)

- Równe: `buildings`, `wonders`, `powerParams` — kanoniczny JSON (klucze posortowane, liczby całkowite bez zapisu dziesiętnego), FNV-1a 64: `9657fa9addf2373c`, `7b911e6332deb668`, `93890396c9b935c6` — te same skróty liczy generator z pinu i test Rust (`equal_data_files_hash_to_the_pin`).
- Różne (nie przypinane, D6): `units` (52 wartości w 27 rekordach), `counters` (różnica liczby rekordów: pin 18, silnik 17 — brakuje rekordu `Falangite → Spearman, +30%, Atak`, który jest w pinie na indeksie 13; pozostałe rekordy silnika są podzbiorem pinu; w porównaniu pozycyjnym indeksy 13–16 różnią się w 6 polach (`Typ atakujący`, `Bonus`, `Cel (typ)`), co jest skutkiem przesunięcia po brakującym rekordzie, a nie zmianą wartości tego samego rekordu; „7” z poprzedniej wersji tego zapisu było nierozpisane — przeliczenie: 6 różnic pól + 1 brakujący rekord; plik danych należy do D6 i nie jest zmieniany), `tech` (6 wartości + 32 pola `id` tylko w silniku), `terrainImprovements` (17 wartości). Test `different_data_files_are_carried_without_loss` sprawdza równość wartości JSON z plikiem silnika (rekord po rekordzie, pole po polu), nie z webem.
- `unitCategory` i `techTerrainUnlockLabels` są liczone z danych silnika: zgodność z webem dla konkretnych nazw zależy od tych danych (nazwy, role, `Typ`, `tech` są równe w r1; różne pola nie wpływają na kategorię).

## 3. Rozmiar, czas i wywołania (kryterium 3)

- Osobna komenda `get_static_catalog` (nie rozszerzenie `GetNewGameCatalog`), bez sesji, bez `StateChanged`, stan w `result` lekki (kafle mapy puste, jak w `GetNewGameCatalog`).
- Pomiar (`measure_static_catalog_size_and_build_time`, profil testowy, pojedynczy przebieg): 488 875 B JSON; budowa katalogu 5,4 ms; serializacja 1,2 ms. Poprzednia odpowiedź nowej gry: ok. 55 kB (r1 §3, pomiar pośredni).
- Front: jedno wywołanie na start (`createStaticCatalogReader`, cache; po błędzie ponawia). Jedyne miejsce wywołania: `main.ts` przed instalacją katalogu. Moduły czytające katalog ładują się po instalacji (kolejność `main.ts` bez zmian).
- Dekodowanie po stronie frontu nie zostało zmierzone (poza zakresem pomiaru Rust).

## 4. Co wdrożono

Engine (`rust-port/engine`):
- `src/domain/static_catalog_view.rs` (nowy): `static_catalog_from_sources` / `static_catalog_from_embedded`; port `categoryOf` i `normalizeForMatch` (tabela NFD dla U+00C0..U+017F z wektorów, 161 pozycji); `terrain_unlock_labels`, `terrain_improvement_work_costs`, `handel_surowce_keys`, `research_queue_max`, `tempo_gry`, `prog_dominacji_power`, `diplomacy_number` (strict), `power_hud_label_pl`, `pin_text_labels`, `map_gen_phase_labels`.
- `src/bridge.rs` (addytywnie): `EngineCommand::GetStaticCatalog` (`get_static_catalog`), pole-rodzeństwo `staticCatalog` w `BridgeResponse`, metoda adaptera `static_catalog` (realny: wbudowane pliki; mock: odrzuca), gałąź obsługi bez sesji. `Eq` usunięty z `BridgeResponse` i `BridgeDispatch` (f64 w katalogu; `PartialEq` zostaje).
- `src/domain/mod.rs`: rejestracja modułu.
- `tests/static_catalog_contract.rs` (nowy, 57 testów w `suite_g12`): wektory `categoryOf`, diakrytyki, skalowanie kosztów, mnożniki epoki, etykiety technologii, koszty ulepszeń, stałe i etykiety (w tym wszystkie pola `constantsExtra`/`labelsExtra`), skróty danych równych, dane różne bez strat, luki, kształt JSON camelCase, błędy wejścia (nazwane, bez zaślepek), zapytanie przez most, mock odrzuca, kształt komendy na drucie.
- `tests/static_catalog_gen_web_vectors.mjs` (nowy) + `tests/static_catalog_web_vectors.json` (zapis generatora, pin `07d2fbd72`).
- `tests/bridge_contract.rs`: wariant w `COMMAND_KINDS` (29→30), indeks, próbka.
- `tests/suites/g12.rs`, `tests/suites/README.md`: wynik `generate.py` (sprawdzone `--check`).

View-model (`rust-port/view-model`):
- `src/static_catalog.rs` (nowy): typowane DTO (`StaticCatalogConstantsDto`, `StaticCatalogLabelsDto`, `StaticCatalogComputedDto`, `MapGenPhaseLabelsDto`), `KNOWN_STATIC_CATALOG_GAPS = ["wiki"]`, `UNIT_CATEGORIES` (18), `validate_static_catalog_computed`.
- `src/lib.rs`: eksport. `tests/static_catalog_dto.rs` (nowy): kształt, `deny_unknown_fields`, walidacja, zbiór kategorii, luka.

Front (`src-tauri/frontend-v2/src`):
- `controller/staticCatalogRead.ts` (nowy): `decodeStaticCatalogResponse` (wersja, requestId, stan, każde pole i zakres), `createStaticCatalogReader` (koperta jak w `newGameCatalog.ts`, cache, ponawianie po błędzie).
- `controller/staticCatalogRead.test.mjs` (nowy, 9 testów), `controller/staticCatalogFixture.mjs` (nowy, atrapa).
- `controller/bridgeTypes.ts`: komenda `get_static_catalog`, `StaticCatalogBridgeDto`, pole `staticCatalog` w `EngineBridgeResponse`. `controller/commands.ts`: pole w `BridgeResponse`. `controller/bridgeTypes.typetest.ts`: 28 rodzajów, próbka, typy odpowiedzi.
- `main.ts`: po odczycie nowej gry odczyt katalogu statycznego (ten sam wzorzec błędu: ekran błędu połączenia), scalenie i instalacja przed modułami, `console.warn` z listą luk (`wiki`).

## 5. Bramki i wyniki (kody wyjścia)

Rust (worktree, `CARGO_TARGET_DIR` prywatny, usunięty po bramkach):
- `view-model`: `cargo fmt --check` 0; `cargo clippy --all-targets -D warnings` 0; `cargo test --locked` 0 (170 testów, 0 błędów); `cargo +1.88.0 check --locked` 0.
- `engine`: `cargo fmt --check` 0; `cargo clippy --all-targets -D warnings` 0; `cargo test --lib` 0 (268); `cargo test --test bridge_contract --test suite_guard` 0 (67 + 7); `cargo test --test suite_g12` 0 (592 passed, 0 failed, 1 ignored — stan wyjściowy); `cargo +1.88.0 check --locked` 0.
- `rust-port/client`: `cargo check --locked --all-targets` 0.
- `src-tauri`: `cargo check --locked --lib` 0 (moduł `bridge` włączany przez `#[path]`).

Front (`src-tauri/frontend-v2`, `npm ci` w worktree):
- `npx tsc --noEmit` 0 (wraz z typetestami mostu).
- `npm run check` 0 (wszystkie weryfikacje kopii pinów i kompletności portu).
- `node --test` wszystkich `*.test.mjs` z `src` i `tools` (77 plików): 678 testów, 677 zielonych, 0 błędów, 1 pominięty (pomiar na żądanie, stan wyjściowy).

Bramki przed pushem (`node tools/bramki-przed-push.mjs`): zielone `git-diff-check`, `i18n-kod-en` (tryb warn), `bridge-contract-engine` (cargo, 67 testów), `frontend-v2-typecheck`, `engine-inputs-clippy`; **nie uruchomiono** (długie, tylko CI): `bridge-contract-cjs`, `engine-clippy`, `engine-testy`, `view-model-clippy`, `client-clippy`, `renderer-*`, `src-tauri-clippy`, `frontend-v2` (pełny), `tauri-windows-check`. Ich odpowiedniki zostały uruchomione ręcznie powyżej, poza `bridge-contract-cjs` (kontrakt JS, CI).

`git fetch origin` 0; `git merge-tree --write-tree HEAD origin/rust-port-wip/civ3-claude-20261220`: rc 1 (sekcja 7).

Mutacje (kryterium 8; `katalog-mutate-r2.py`: podmiana fragmentu w pliku silnika, test, przywrócenie z kopii, `cmp`):

| Mutacja | Co psuje | Test | Wynik |
|---|---|---|---|
| M1 | kategoria `osadnik` wyłączona | `category_of_matches_web_pin_for_every_vector` | RED (1 failed) |
| M2 | wiersz `zloto` usunięty z cennika (długość tablicy 14) | `constants_and_labels_match_web_pin` | RED |
| M3 | koszt ulepszenia bez mnożnika epoki | `terrain_improvement_work_cost_matches_web_pin_for_every_key` | RED |
| M4 | pominięty pierwszy rekord `units` | `computed_values_are_exactly_the_engine_records` | RED |
| M5 | zaślepka `research_queue_max` (`unwrap_or(0)`) | `missing_or_invalid_input_is_a_named_error_not_a_silent_default` | RED |
| M6 | odwrócona kolejność etykiet technologii | `tech_terrain_unlock_labels_match_web_pin_and_cover_every_tech` | RED |
| M7 | zakres `prog_dominacji_power` (×2) | `constants_and_labels_match_web_pin` | RED |
| M8 | zaślepka `zywnosc_na_pn` (`unwrap_or(1)`) | `missing_or_invalid_input_is_a_named_error_not_a_silent_default` | RED |

Wszystkie osiem: `restored=True`, plik zgodny z kopią (`cmp`). Pierwsze przebiegi mutacji zostały unieważnione (błąd nazwy testu w filtrze, wyścig z edycją pliku) i powtórzone na końcowym kodzie.

## 6. Zmiany poza allowlistą (wymuszone; do potwierdzenia przez Evaluatora)

1. Harnessy rozruchu `main.*.test.mjs` (5 plików), `controller/*.test.mjs` (4 pliki), `viewRefresh.fixture.mjs` — po jednej gałęzi `get_static_catalog` w fałszywym silniku oraz nowy plik `controller/staticCatalogFixture.mjs`. Bez tego 151 testów nie przechodziło, bo `main.ts` teraz czyta katalog statyczny. Asercji nie zmieniano. W sześciu plikach gałąź wpisano w łańcuch `else if` (poprawka po błędzie kolejności).
2. `bridge.rs`: usunięty `Eq` z `BridgeResponse` i `BridgeDispatch` (f64 w katalogu). Client i src-tauri kompilują się.
3. `bridge_contract.rs`: wariant w tablicy (29→30), indeks i próbka — dopisanie, zgodnie z kontraktem testu.
4. `tests/suites/g12.rs` i `README.md`: wynik generatora, nie ręczna edycja.
5. `main.ts`: poza instalacją również `console.warn` z listą luk (diagnostyka deweloperska; tekst po polsku jak w `perfReport.ts`).

## 7. Ryzyka i uwagi dla Evaluatora

- `merge-tree` z aktualną bazą `origin/rust-port-wip/civ3-claude-20261220` (przesunięta od r1, merge-base `8f71daa90`) ma konflikt wyłącznie w generowanym `rust-port/engine/tests/suites/README.md`. Kod nie koliduje. Rozwiązanie: po scaleniu uruchomić `python3 tests/suites/generate.py` i zaktualizować plik. Nie scalano (dispatch).
- Dwa piny w repo: metadane `data/derived/ulepszenia-reguly.json` i `player-state-params.json` odwołują się do `edb8fb56`, a dispatch i wektory używają `07d2fbd72`. Dane z obu pinów są zgodne dla pól użytych w tym temacie (r1 §2), ale rozjazd do wyjaśnienia przez D6.
- Teksty etykiet (`mapGenPhaseLabels`, `podzialPracyPula*`, `RESOURCE_*`) są w Ruście jako 1:1 literały z pinu, bo w i18n/locales nie ma dla nich kluczy (grep). To nie jest nowe polskie zdanie, lecz kopia wzorca.
- `wiki` pozostaje `undefined` (`wikiHubHud.ts:76` czyta `wikiBundle.poradnik`); to stan sprzed zmiany, nazwany w `gaps` i w ostrzeżeniu konsoli.
- Dane różne od weba (`units`, `counters`, `tech`, `terrainImprovements`) trafiają do frontu jako dane silnika (D6). Test przypina liczbę rekordów i brak strat, nie wartości web.
- Pomiar rozmiaru i czasu: pojedynczy przebieg w profilu testowym, nie benchmark (dispatch: DTO-BENCH to osobny temat).
- Trailer commitu: dispatch wymaga `Co-Authored-By: Claude <noreply@anthropic.com>` bez nazwy modelu; przyjęto dispatch (projektowa reguła tematu).
- `.target/` usunięty po bramkach. `src-tauri/frontend-v2/node_modules/` i `src-tauri/gen/` zostały w worktree (ignorowane przez `.gitignore`).

## 8. Ocena kryteriów (20-dispatch-r2.md)

1. Tabela uzupełniona i porównana z pinem: TAK (sekcja 1; luka `wiki` z dowodem; nieczytane nazwane).
2. Dwanaście kluczy dostarczonych przez silnik; luka z dowodem tylko dla `wiki`: TAK.
3. Osobna komenda bez sesji, pomiar rozmiaru i czasu, wywołania: TAK.
4. Wartości wyliczane z funkcji silnika albo 1:1 z pinu: TAK (sekcja 1a–1b, `terrainImprovementWorkCost` z epoką z wiersza).
5. Wektory z kodu weba dla stałych, wartości wyliczanych i danych równych; dane różne bez utrwalania różnic: TAK (`static_catalog_web_vectors.json`, testy `static_catalog_contract`).
6. `main.ts` instaluje katalog przed modułami; dekoder sprawdza kształt; błąd jest widoczny: TAK.
7. Istniejące testy zielone bez zmiany asercji: TAK (sekcja 5; zmiany fixture w sekcji 6).
8. Mutacje: każda czerwieni test: TAK (8/8).

Status PASS-WITH-NOTES, nie PASS: jedna luka czytana (`wiki`) pozostaje w produkcji `undefined` i wymaga decyzji o danych (plik poza tematem). Notatki w sekcji 7.

Odpowiedzi na zarzuty: nie dotyczy (runda Operatora).
