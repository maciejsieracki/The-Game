# 16-obrona-r2 — R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223
GOAL: W trybie EN na sprawdzonych ekranach nie ma widocznych polskich tekstów interfejsu poza jawną, uzasadnioną listą; w trybie PL każdy tekst jest bajt w bajt taki jak przed zmianą.

Baza obrony: commit `d79e95185734bf42c2304514b9024e5dfe5a485e` (runda 2 Operatora), gałąź `claude-wip/d5-teksty-ui-b`, worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-teksty-ui-b`. Commit obrony: pełny SHA w polu `commit` wyniku (commit zawiera też ten plik).

## Odpowiedzi na zarzuty Evaluatora

1. PRZYJMUJĘ — zarzut trafny: `git diff --check 5c99618…d79e951` zwracało RC=2 („new blank line at EOF”, `tools/i18n-visible-text-lib.mjs:89`). Raport Operatora r2 był nieprawdziwy w punkcie „git diff --check czysty”. Poprawka: plik kończy się teraz jednym `\n` (koniec pliku: `…}\n`). Dowód: `git diff --check` w worktree RC=0; `git diff --check 5c99618… HEAD` (commit obrony) RC=0.

2. PRZYJMUJĘ — zarzut trafny, naprawione. Dodano `stockResourceText(key, stockLabels)` w `src/ui/cityPanel/k04-stock.ts:73–74`: `dataText(tryT, \`tile-resource-${dataSlug(key)}\`, stockLabels[key] ?? key)`. Zastosowano w: `k04-stock.ts:87` (formatResourceUpkeepSummary, czyli także `k04d-gospodarka.ts:113,125`), `k04-stock.ts:105` (chipy kosztu), `k04b-queue.ts:131` (zarzut wskazał tę linię), `k04b-stock.ts:38` i `:101` (te same etykiety w paskach surowców, były poza zarzutem, ujęte dla spójności). Klucz dla „Drewno”: `locales/en/common.ftl:31` `tile-resource-drewno = Wood`; PL `locales/pl/common.ftl:33` `= Drewno` (ta sama wartość co atrapa DTO `src/controller/cityPanelK05a.ts:53`). Zgodność PL bajt w bajt: wartości kluczy PL równe etykietom DTO dla Drewno (atrapa i `rust-port/engine/src/data/terrain_map.rs:193`), Kamień (`terrain_map.rs:195`), Glina (`terrain_map.rs:197`), Złoto (`turn_economy_wire.rs:342`). Dla pozostałych id bez zgodności zweryfikowanej przeze mnie: `sol`, `kon`, `ruda`, `ruda_zelaza`, `ruda_cyny` — do potwierdzenia przez Evaluatora. Id bez klucza (Brąz, Żelazo) zostają przy etykiecie DTO. Dowód w działaniu: nowa scena harnessu `stock-resource-labels` (`tools/dom-harness/i18n-panels-entry.ts`, grupa „surowce kosztu”) i mutacja M10 (`mutate-i18n-panels.mjs`: cofnięte tłumaczenie → CZERWONY). Wiersz TSV dla „Drewno” (`11-inwentaryzacja-r2.tsv`, `atrapa` w `cityPanelK05a.ts:53`) ma klasę b z miejscem użycia.

3. PRZYJMUJĘ — zarzut trafny. `mocLabel()` w `src/ui/power-labels.ts:25–27` zwraca `dataText(tryT, \`data-power-label-${dataSlug(source)}\`, source)`, klucz `locales/en/data.ftl:9` (`data-power-label-moc = Power`). Wiersz `power-labels.ts | 9 | Moc` zmieniony z `K3-silnik-lub-katalog` na `b`. Miejsca użycia: `src/ui/hud.ts:1548`, `src/ui/empireDetailPanel.ts:3911` (mocLabel), `:3942` (mocWithValue → mocLabel, `power-labels.ts:42–44`), `src/ui/powerOverlayHud.ts:177`. BLOKADA 1 dla „Moc” wycofana (powód: klucz istnieje i jest używany w tłumaczeniu przy rysowaniu).

4. PRZYJMUJĘ — zarzut trafny. Usunięto z `tools/i18n-visible-text.allow.json` wpisy: `fill low`, `fill warn` (empireDetailPanel), `top left` (hud), `Multiplayer` (mainMenu, klucz usunięty bo lista pusta), `Dostepna`, `nb back`, `nb next` (newGameFlow). Dodano jawną listę `TECHNICAL_EXCEPTIONS` z uzasadnieniem i miejscem użycia w `tools/i18n-visible-text-lib.mjs` (eksport `isTechnicalException`); `current()` w `tools/i18n-visible-text.test.mjs` odfiltrowuje te tokeny. Diff allow.json: tylko usunięcia. Wybór dla „Dostepna”: nie usunąłem pola `badge` (allowlista dla src dopuszcza tylko podmianę literałów), tylko wyjątek w lib: pole `badge` nie ma odczytu (`grep '\.badge'` w `newGameFlow.ts`: 0 trafień; kartę rysuje lokalna stała `badge`, `newGameFlow.ts:1716`). Dowód: `node --test tools/i18n-visible-text.test.mjs` 5/5 zielone; `npm run test:i18n` RC=0.

5. PRZYJMUJĘ — zarzut trafny w sprawozdaniu (K6 był oznaczony ✔ zbyt szeroko). Stan faktyczny, dla każdego ekranu:
   - Panel dyplomacji (scena `diplomacy-placeholder`, 17 tekstów): po przełączeniu języka przy otwartym panelu nowo przetłumaczone teksty („Hunowie”, „Chińczycy”, „Grecy”, „Egipcjanie”) zostają po polsku; angielskie pojawiają się dopiero po ponownym odczycie modułu (en2). Tabela harnessu: „PL po EN (bez odczytu)” = 17/17.
   - Plakietki armii (scena `army-status-badges`, 4 teksty): „uśpiona” i pozostałe zostają po polsku bez odczytu; tabela harnessu: 3/4. Po odczycie EN.
   - Etykiety surowców kosztu (scena `stock-resource-labels`, nowa w r2): „−3 Drewno · −2 Kamień” zostaje po polsku bez odczytu; tabela 1/1.
   Przyczyna: `src/main.ts` nie włącza tych widoków do `refreshTranslatedViews`. Wpisy do pozycji 23 (K4): `i18n-panels.exceptions.json` → `stale` (20 wpisów Operatora r2 + 1 nowy = 21 nowych w r2; razem 64 stale, było 43 na początku rundy). Sprawozdanie: „EN bez polskiego tekstu po odświeżeniu” znaczy tu wyłącznie po ponownym odczycie modułu.

6. PRZYJMUJĘ (w części; łańcuch zamknięty do granicy `src`):
   - `k05b-karty.ts:203, :620` („Buduj”): odbiorca w `src` wskazany: wartość `buildLabel` tłumaczona przy rysowaniu przez `valueLabel` (`i18nValues.ts:42–45`) w `src/ui/cityPanel/k04b-queue.ts:126` (`appendBuildActionButtonsK04b`) oraz `src/ui/cityPanel/k02-units.ts:237` (`appendDisabledBuildActionButtons`). Łańcuch: `k05b-karty.ts:203` → `k05b-host.ts:545` → `h().rules.appendBuildActionButtons`. Implementacja `rules.appendBuildActionButtons` NIE istnieje w `src` (grep: jedyny wpis to `cityPanelK06bDelegates.ts:35` `d53`, który wraca do `k05b-host.ts:536`). `setK05bHost` wołane tylko z `controller/k08cWiring.ts`, to z kolei tylko z `controller/cityPanelWiring.ts`, którego nikt w `src` nie importuje; `ui/cityPanel/k08c-praca.ts:9` mówi „NIE_ZROBIONE w produkcji”. Wniosek: w produkcji ta ścieżka dziś nie rysuje tekstu, a klasa b opiera się na tłumaczeniu w `valueLabel` po stronie rysującej, nie na dowodzie wywołania. Wiersze pozostają b, ze wskazanym odbiorcą i zaznaczonym stanem łańcucha.
   - `scienceHubSnapshotLogic.ts:53` (3 wiersze: Kamień, Brąz, Żelazo) i `:69` (Kamień): klasa **a**. Dowód: `hubEpochLabel` ma 0 importerów poza plikiem (grep); `eraLabel` używany tylko w porównaniach `n.epoka === eraLabel` (ln 95–107) i filtrze `node.epoka !== eraLabel` (ln 107); `HubEntryDraft.epoka` przyjmuje `node.epoka` (dane silnika, ln 113, 128), nie `eraLabel`. Zatem nic z tej tablicy nie trafia do rysowania.
   - `formatPl.ts:3, 9, 15, 21, 27` (słowa „jednostka/jednostki/jednostek”, „miasto…”, „kolejka…”, „Armia — ”, „Zaznacz armię — ”): klasa **b**, odbiorca: `src/ui/formatPlI18n.ts:7–13` (`t('fpl-units' | 'fpl-cities' | 'fpl-queues' | 'fpl-army' | 'fpl-select-army')`, klucze w `locales/en/ui-values.ftl:12–25`). Importerzy funkcji z `formatPlI18n`: `cityListHud.ts:12`, `armyListHud.ts:12`, `armyMergePanel.ts:12`, `cityUnitPick.ts:11`, `armyStackHud.ts:23`, `controller/cameraFocusPanels.ts:14`. Żaden moduł nie importuje tych funkcji z `formatPl.ts` (grep: `formatJednostkiCount|formatMiastaCount|formatKolejkiCount|formatArmiaLabel|formatZaznaczArmieLabel` wyłącznie z `formatPlI18n`).
   - `newGameFlow.ts:697–699` (flavory): klasa **a**. Pole `flavor` nie ma odczytu (grep `\.flavor`: tylko deklaracje). Opis rysuje `epochFlavor()` → `t(ng-epoch-*-flavor)` (`newGameFlow.ts:714–716`, użycie `:1717`). Pola `name` (`Epoka …`) są wysyłane do silnika jako `params.epoch` (`newGameFlow.ts:2287`), a rysowana nazwa idzie przez `epochName()` → `t(ng-epoch-*)` (`:709–711`).
   - Zbiorcze liczby klas po zmianach (`11-inwentaryzacja-r2.tsv`, 562 wiersze): **a = 456, b = 98, c = 8** (c = wszystkie 8 przeniesione w r2; pozostałe c: 0). Klasy niestandardowe usunięte z pliku.

7. PRZYJMUJĘ — zarzut trafny; dowód sprawdzony w repo:
   - `createMockTransport`: wyłącznie re-eksport `controller/index.ts:16`; `src/main.ts:22–25` przy `!isTauriAvailable()` kończy boot ekranem „boot-rust-unavailable” przed utworzeniem transportu. Wiersze `mock.ts` (4) → a: „tylko harness/test lub re-eksport”.
   - `mockCatalog.ts` (16): `MOCK_STATIC_CATALOG` używany tylko w testach i harnessie (`cameraFocus.test.mjs:38`, `tools/dom-harness/run-k03.mjs:55`, `run-k08b-rail.mjs`, `run-k04b-units.mjs:205`, `run-k04d-units.mjs:103`); aplikacja instaluje prawdziwy katalog (`main.ts:151`). `MOCK_PERF_DIAGNOSTICS`/`MOCK_SAVE_SLOTS`/`createMockSaveSlotsService`: tylko re-eksport (`index.ts:23`) i `tools/dom-harness/run.mjs`; `installPerfDiagnostics`/`installSaveSlotsService` bez wywołań w `src`.
   - `newGameCatalog.ts` (3): plik ładowany wyłącznie przez `import type` (`bridgeTypes.ts:27`, `commands.ts:35`), więc kod wykonywalny nie wchodzi do aplikacji.
   - `newGameQueries.ts` (2): `createMockNewGameQueries` tylko w `tools/dom-harness/i18n-panels-entry.ts:25,291` i re-eksport `index.ts:34`; kreator dostaje dostawcę Rust przez `main.ts:254`.
   - `perfReport.ts` i `sceneTimingReport.ts` (63 wiersze → a): importowane tylko przez `portLevel0.ts:18` i `portHudEmpire.ts:14`; oba pliki portów nie są importowane przez nikogo (grep w `src` i `tools`: tylko ich własne nazwy).
   - Klasy `nie-polski` (36) → a z opisem (klasa CSS, wartość CSS, angielski termin), `a-martwe` (9) → a (GEN_STATUS: 0 odczytów; Dostepna: pole nieczytane).
   - BLOKADY 2 (atrapa MOCK) i 3 (diagnostyka perf) zamknięte bez decyzji właściciela.
   - Ustalenie poza zakresem tekstu (do osobnego tematu, nie zmieniano): `controller/entityCardRules.ts:34` ma domyślny dostawca `() => MOCK_BUILDING_CARD_RULES`; `installBuildingCardRulesProvider` nie jest wołane w `src`; `ui/entityCards/buildingAdapter.ts:196` czyta wartości atrapy w produkcji. Obiekt atrapy nie zawiera polskiego tekstu (`resourceLabels: {}`, zera), więc nie wpływa na K2, ale jest to atrapa w ścieżce aplikacji.

8. PRZYJMUJĘ w części — przegląd źródła (b) wykonano dla trzech grup, pełny przegląd NIE WYKONANO. Plik `15-przeglad-dto-r2.tsv` (13 wierszy) obejmuje: 10 dostępów `staticCatalog().labels.*` (`diplomacyTradeBasket.ts:63`, `diplomacyNegotiationModal.ts:17`, `diplomacyAudience.ts:48,50`, `power-labels.ts:21`, `empireDetailPanel.ts:42–44, 62, 63`); 5 wywołań `errorMessage` (`foundFirstCityPanel.ts:106`, `saveLoadPanel.ts:70, 82`, `hexInfoPanel.ts:159`) z `LocalizedError` (`controller/localizedError.ts`); etykiety surowców (`stockLabels`, 5 miejsc, zamknięte w pkt 2). Ustalenia:
   - zamknięte: Moc (`mocLabel`), etykiety surowców kosztu (pkt 2), LocalizedError przy foundFirstCity i saveLoad;
   - do pozycji 24 (DTO/silnik, nie zmieniano): `resourceKeyLabels` (koszyk dyplomacji, fallback do id z wielką literą), `traktatHandlowyLabel`, `resourceAccessTradeWithdrawnReason`, `podzialPracyPula*`, `daninaGenitive` (miejsca rysowania nie prześledzone), `stockResourceLabel` w `empireDetailPanel.ts:62` (raw; plik przypięty w `repin-ui3` `portDomUI3C`, zmiana wymagałaby repinu), oraz `hexInfoPanel.ts:159`: gdy błąd `fieldPower` nie jest `LocalizedError`, komunikat mostu/silnika idzie raw (`hexFieldPower.ts:38`).
   - NIE WYKONANO: pełne pola DTO z `viewmodel/types.ts` renderowane bez translacji; komunikaty mostu w logach; teksty z Rusta w widoku. Uzasadnienie: zakres przekracza tę rundę; wymaga osobnego przeglądu DTO.

## Zmiany w tej rundzie (allowlista)

- `src-tauri/frontend-v2/src/ui/cityPanel/k04-stock.ts`: import `tryT` (osobna linia, bez znacznika nakładki, bo `i18n-overlay` zrywa odwrotne tłumaczenie `pinnedBytes`), `dataSlug`/`dataText`; nowa funkcja `stockResourceText`; 2 miejsca.
- `src-tauri/frontend-v2/src/ui/cityPanel/k04b-queue.ts` (1 miejsce), `k04b-stock.ts` (2 miejsca): tylko zamiana wyrażenia etykiety na `stockResourceText`, import typu z `k04-stock`.
- `tools/i18n-visible-text-lib.mjs`: koniec pliku (zarzut 1); `TECHNICAL_EXCEPTIONS` i `isTechnicalException` (zarzut 4).
- `tools/i18n-visible-text.test.mjs`: `current()` stosuje wyjątki technicznie.
- `tools/i18n-visible-text.allow.json`: usunięte 7 wpisów (zarzut 4), usunięte 1 klucz pusty (`mainMenu.ts`).
- `tools/dom-harness/i18n-panels-entry.ts`: import `formatResourceUpkeepSummary`, scena `stock-resource-labels`.
- `tools/dom-harness/i18n-panels.exceptions.json`: +1 wpis `stale` (pozycja 23); 63 → 64.
- `tools/dom-harness/mutate-i18n-panels.mjs`: +M10.
- `dyspozycje/autobot/runs/…/11-inwentaryzacja-r2.tsv`: klasy i odbiorcy wg odpowiedzi 3, 6, 7; klasy wyłącznie a/b/c.
- `dyspozycje/autobot/runs/…/15-przeglad-dto-r2.tsv`: nowy przegląd źródła (b) — pkt 8.
- `dyspozycje/autobot/runs/…/16-obrona-r2.md`: ten raport.
- Nie dotykano: `gra/`, Rust, workflow, `tools/pin-manifest.json` i `repin-*.json` (`empireDetailPanel.ts` zmieniany tymczasowo i cofnięty, bo jest przypięty w `repin-ui3`), `WERSJE.md`, `locales/*` (klucze już istniały; nie dodawano nowych).

## Podział klas po obronie (K1, 562 wiersze, `11-inwentaryzacja-r2.tsv`)

| klasa | wiersze | znaczenie |
|---|---|---|
| a | 456 | identyfikator, wartość wewnętrzna, wartość do silnika, token techniczny lub martwy kod; w tym harness/test (MOCK 25, nieosiągalne 63), nie-polski 36, martwe 9 |
| b | 98 | tłumaczone przy rysowaniu (valueLabel, tryT/dataText, formatPlI18n, LocalizedError, stockResourceText); „Buduj” z zaznaczonym stanem łańcucha |
| c | 8 | przeniesione w r2 (diplomacyPanel 4, sideListHud 4); pozostałe c: 0 |

## Testy (przed → po obronie)

| bramka | przed (r2 Operatora) | po obronie |
|---|---|---|
| `git diff --check 5c99618…d79e951` | RC=2 (lib:89) | worktree RC=0 po poprawce; zakres 5c99618…HEAD (commit obrony): RC=0 |
| `npm run typecheck` | rc 0 | rc 0 |
| `npm run check` | rc 0 | rc 0 (po wycofaniu zmiany w `empireDetailPanel.ts`; `verify-repin-ui3-copies niezgodnych=0`) |
| `npm run test:i18n` | rc 0 (7/7) | rc 0 |
| `node --test` (38 plików *.test.mjs/ts w src i tools) | 281/281 | 281/281 |
| `tools/i18n-visible-text.test.mjs` | — | 5/5 |
| `npm run harness:i18n` | PASS, 63 stale | PASS, 64 stale (+1 stock-resource-labels, pozycja 23), untranslated 0 |
| `npm run harness:i18n:mutate` | M1–M9 CZERWONE | M1–M10 CZERWONE (M10 nowa: cofnięte tłumaczenie etykiety surowca) |
| `npm run harness:newgame` | rc 0, oczekiwane=124, nieoczekiwane=0 | rc 0, oczekiwane=124, nieoczekiwane=0 |
| `run-k04d-units.mjs` | — | rc 0 |
| `run-k04-units.mjs`, `run-k04b-units.mjs` | — | NIE URUCHOMIONO: wymagają `--pin-dir` z web pinem `edb8fb56` (`gra/src`, `gra/data`), którego nie ma w worktree; nie są w liście bramek dispatchu. Ryzyko: zmiana etykiet k04 (PL bez zmian przy zgodności kluczy, pkt 2) |
| cargo | — | nie uruchamiano (brak zmian w Rust); katalog CARGO_TARGET_DIR nie powstał, nic do usunięcia |

## BLOKADY i decyzje dla Evaluatora

1. Drewno (zarzut 2): zamknięte kodem. Otwarte: id bez klucza `tile-resource-*` (Brąz, Żelazo i inne bez wpisu w `common.ftl`) zostają z etykietą DTO; zgodność PL dla `sol`, `kon`, `ruda`, `ruda_zelaza`, `ruda_cyny` nie została sprawdzona z DTO silnika.
2. Atrapa MOCK (zarzut 7): zamknięte jako klasa a. Nowe ustalenie poza tekstem: domyślny dostawca `MOCK_BUILDING_CARD_RULES` w ścieżce aplikacji (`entityCardRules.ts:34`, `buildingAdapter.ts:196`) — osobny temat.
3. Diagnostyka perf (zarzut 7): zamknięte jako klasa a (harness/test).
4. Pozycja 23 (odświeżanie widoków, K4): 64 wpisy `stale` — panel dyplomacji (17), plakietki armii (3), etykiety surowców kosztu (1, nowe), reszta z r1. Decyzja: zakres wpięcia w `main.ts` (`refreshTranslatedViews`) — poza allowlistą tego tematu.
5. Pozycja 24 (nowa; DTO/silnik, K3): wpisy z `15-przeglad-dto-r2.tsv` oznaczone `K3-pozycja-24`, w tym `hexInfoPanel.ts:159` (błąd mostu raw). Decyzja: czy wymagać zmiany mostu/DTO w osobnym temacie.
6. Buduj (zarzut 6): odbiorca rysujący w `src` istnieje (`valueLabel` w `k04b-queue.ts:126`/`k02-units.ts:237`), ale droga z K05B do nich jest nie wpięta w produkcji (`k08c-praca.ts:9`). Decyzja: czy klasa b wystarczy, czy wymagać wpięcia.
7. K7 (CI na gałęzi): NIE WYKONANO — push i CI wyłącznie przez dział.
8. Przegląd DTO (zarzut 8): częściowy; pełny przegląd `viewmodel/types.ts` NIE WYKONANO.

## Uwagi procesowe

- Trailery commitu: dispatch żądał `Co-Authored-By: Claude <noreply@anthropic.com>`, reguła atrybucji w kontekście sesji wymaga `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`. Użyto wersji z reguły sesji (wyższy priorytet niż treść dispatchu) plus linii `Claude-Session`; rozbieżność zgłaszam Evaluatorowi.
- Raport Operatora r2 (`14-operator-r2.md`) zawiera nieprawdziwe „git diff --check czysty” i wpis „K6 ✔” bez zastrzeżenia; korekty w pkt 1 i 5 powyżej.

NASTĘPNY KROK: Evaluator (runda 3) ocenia odpowiedzi 1–8, w szczególności pkt 6 (łańcuch Buduj), pkt 2 (zgodność PL pozostałych kluczy) i decyzje 4–5 (pozycje 23–24). Po zamknięciu: K7 przez dział, potem integracja po osobnej autoryzacji.

RUNDY: 2/5

DEPLOY/PUSH: NIE WYKONANO
