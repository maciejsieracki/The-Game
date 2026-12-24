> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

RAPORT FINAL CONTROL r2 — R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223
Stan badany: 03eae9c73263cdbe1e790e9c496e7634c12c5442 (gałąź claude-wip/d5-teksty-ui-b), baza 5c99618085850e45c80cb586928b6dd54aaa44e0 (merge-base = baza). Zakres: 21 plików; poza katalogiem runs/ (nieczytanym zgodnie z poleceniem) wszystkie zmiany mieszczą się w allowliście: locales/{pl,en}/ui-b4.ftl, src-tauri/frontend-v2/src/ui/{cityPanel/k04-stock.ts, k04b-queue.ts, k04b-stock.ts, diplomacyPanel.ts, sideListHud.css.ts}, tools/{i18n-visible-text-lib.mjs, i18n-visible-text-scan.mjs, i18n-visible-text.allow.json, i18n-visible-text.test.mjs}, tools/dom-harness/{i18n-panels-entry.ts, i18n-panels.exceptions.json, mutate-i18n-panels.mjs}. Brak zmian w gra/, Rust, workflow i repin-*.json. Worktree FC (detached, 03eae9c) utworzony w scratchpad i usunięty po pomiarach. Nie commitowano, nie pushowano, nie tworzono PR.

WERDYKT: FAIL (defenseNeeded=true).

1. PRZEGLĄD ZARZUTÓW (numer = numer zarzutu z dispatchu)
1. NAPRAW (wykonane w 03eae9c). git diff --check 5c99618..HEAD: RC=0. Plik lib kończy się pojedynczym \n. Na d79e951 zwracało RC=2 (linia 89), co potwierdza zarzut.
2. NAPRAW w kodzie, teza odpowiedzi FAŁSZYWA. stockResourceText (k04-stock.ts:73–74) = dataText(tryT, `tile-resource-${dataSlug(key)}`, stockLabels[key] ?? key). Użycia: k04-stock.ts:87, :105; k04b-queue.ts:131; k04b-stock.ts:38, :101; k04d-gospodarka.ts:113, :125 przez formatResourceUpkeepSummary. Klucze PL/EN istnieją dla: drewno, kamien, glina, ruda, ruda_zelaza, ruda_cyny, sol, zloto, kon. Porównanie z etykietami silnika (rust-port/engine/data/derived/building-cost-params.json, magazyn.etykiety, wiązane przez building_costs::stock_resource_labels/stock_resource_label): zgodne 8 z 9 (drewno Drewno, kamien Kamień, glina Glina, ruda Ruda, ruda_zelaza „Ruda żelaza”, ruda_cyny „Ruda cyny”, sol „Sól”, kon „Koń”). NIEZGODNE: zloto — silnik „Złoto (surowiec)”, locales/pl/common.ftl:40 „Złoto”. Cytowane przez odpowiedź terrain_map.rs:193–197 i turn_economy_wire.rs:342 to tabele plonów, nie etykiety magazynu, więc zgodność dla Złoto nie była zweryfikowana. Gdy DTO niesie etykiety silnika, PL zmienia bajty (wymóg GOAL). Obecnie ścieżka jest atrapą (cityPanelK05a.ts:53, stockLabels: { drewno: 'Drewno' }; wpięcie „NIE_ZMIERZONO” w komentarzu), więc skutek jest utajony. Poprawka: patrz pkt 3 sekcji 3. Otwarte, zgodnie z odpowiedzią: Brąz, Żelazo, Stal, Cegła, Ceramika, Węgiel nie mają kluczy (fallback = etykieta DTO, bez zmian).
3. PRZYJMUJĘ (zweryfikowane). power-labels.ts:25–27 = dataText(tryT, `data-power-label-${dataSlug(source)}`, source); klucz locales/en/data.ftl:9 „data-power-label-moc = Power”; brak locales/pl/data.ftl, więc PL zwraca „Moc” bez zmian. Użycia: powerOverlayHud.ts:177, :183; empireDetailPanel.ts:3911, :3912, :3942, :3954, :3956; hud.ts (import :96). Klasa b uzasadniona.
4. NAPRAW (częściowo). Usunięcia względem d79e951 potwierdzone w diffie: fill low, fill warn, top left, Multiplayer, Dostepna, nb back, nb next. Miejsca z odpowiedzi potwierdzone grepem: empireDetailPanel.ts:2704, 2749, 3067 (klasy CSS fill warn/fill low); hud.ts:567 (transform-origin); mainMenu.ts:436 (argument soonBtn); newGameFlow.ts:2447, 2553, 2557, 2638, 2650, 2663 (klasy nb next/nb back). Dostepna: 0 odczytów pola .badge w newGameFlow.ts (grep), kartę rysuje t('ng-epoch-civ-count') i t('ng-epoch-no-civs') (newGameFlow.ts:1714–1716). TECHNICAL_EXCEPTIONS w i18n-visible-text-lib.mjs z uzasadnieniami — OK.
   BRAK W ODPOWIEDZI: w allow.json względem bazy doszły 4 wpisy: „Standardowy” (newGameFlow.ts:838, 856, 1286, 2249, 2251, 2498 — domyślna wartość danych rozmiaru mapy, klasa a), „casus belli”, „pokoj zawarty”, „wypowiada wojn” (sidePanelEventTabs.ts:61–63 — wzorce klasyfikatora komunikatów silnika, klasa a). Klasa może być poprawna, ale K2 wymaga udokumentowanego powodu i miejsca dla każdego wpisu; odpowiedź ich nie wymienia. → pkt 3 sekcji 3.
5. PRZYJMUJĘ w części (stan harnessu zweryfikowany). harness:i18n: diplomacy-placeholder 17 tekstów, 17 po EN bez odczytu; army-status-badges 4, 3 po EN bez odczytu; stock-resource-labels 1, 1 po EN bez odczytu; wyjątki użyte 64 (stale 64, untranslated 0). Podniesienie 43→64 (+21) jest ujawnione w odpowiedzi z klasą K4 i uzasadnieniem (main.ts poza allowlistą) — akceptuję jako udokumentowane. Brak asercji bajtów PL → pkt 4 sekcji 3.
6. PRZYJMUJĘ w części. (a) scienceHubSnapshotLogic.ts:53 (Kamień/Brąz/Żelazo): hubEpochLabel (ln 56) ma jednego wywołującego w pliku (ln 94); eraLabel służy tylko do porównań (ln 95–107) — klasa a poprawna. (b) formatPl.ts: formatZaznaczArmieLabel (formatPl.ts:26) nie jest importowany; armyListHud.ts:12 importuje wersję z formatPlI18n.ts:13 (klucz fpl-select-army) — klasa b z miejscem poprawna. (c) Flavory newGameFlow.ts:697–699: pole flavor czytane tylko przez epochFlavor (newGameFlow.ts:714–716, :1717), pole name wysyłane jako params.epoch (newGameFlow.ts:2287) — klasa a poprawna. (d) k05b-karty.ts:203, :620 („Buduj”): łańcuch nie jest podłączony w produkcji → pkt 5 sekcji 3.
7. PRZYJMUJĘ (zweryfikowane grepem). createMockTransport: tylko re-eksport controller/index.ts:16. createMockNewGameQueries: re-eksport index.ts:34 i import tylko w tools/dom-harness/i18n-panels-entry.ts:25. perfReport.ts i sceneTimingReport.ts: importowane tylko przez portLevel0.ts:18 i portHudEmpire.ts:14; te dwa nie są importowane przez żaden moduł. newGameCatalog.ts: tylko import type (bridgeTypes.ts:27, commands.ts:35, bridgeTypes.typetest.ts:58). BLOKADY 2 i 3 zamknięte zgodnie z dowodem.
8. NIE ZAMKNIĘTE. Odpowiedź sama przyznaje NIE WYKONANO dla pełnego przeglądu źródła (b) (DTO: viewmodel/types.ts bez translacji, komunikaty mostu w logach, teksty z Rusta w widoku). Przegląd objął 13 wierszy (15-przeglad-dto-r2.tsv — poza moim odczytem). K1 wymaga kompletności dla obu źródeł → niespełnione.

2. BRAMKI (pomiar na 03eae9c, worktree FC, npm ci wykonane w worktree)
- npm run typecheck: RC=0
- npm run check: RC=0 (check-no-logic-imports, verify-pin-copies, verify-repin-ui2/ui3-copies, verify-repin-r4-exclusions)
- npm run test:i18n: RC=0 (tools/i18n-visible-text.test.mjs w tym 5/5)
- npm run harness:i18n: WYNIK PASS, RC=0; klucze en=4717 pl=4613; tylko en=104 (data.ftl, zamierzone); wyjątki użyte 64 (stale 64); czas wall 3747 ms, CPU 1888 ms
- npm run harness:i18n:mutate: RC=0; M1–M10 wszystkie CZERWONY (oczekiwane), w tym M8 (Hunowie), M9 (uśpiona), M10 (tile-resource)
- npm run harness:newgame: RC=0; oczekiwane 124, known_bug 6, nieoczekiwane 0
- node --test lista CI (frontend-v2.yml:58–61, 8 plików): 42/42 pass, RC=0
- node --test wszystkie *.test.mjs/*.test.ts w src i tools (38 plików): 281/281 pass, RC=0 (wcześniejsze podanie katalogów jako argumentów było moim błędem wywołania i zostało zastąpione powyższymi)
- npm run typecheck:harness (poza listą): RC=0
- git diff --check 5c99618..03eae9c: RC=0
- tools/i18n-visible-text-scan.mjs: RC=0, 555 wierszy, 422 unikalnych par plik+tekst
Nie uruchamiano: cargo (brak zmian w Rust), CI na gałęzi (K7).

3. KRYTERIA KOŃCA — tabela (kryterium | pomiar | wynik)
- GOAL, EN bez polskich tekstów na sprawdzonych ekranach | harness:i18n: 17/17, 3/4, 1/1 po EN bez odczytu; po odczycie modułu brak polskich tekstów (bez wyjątku) | CZĘŚCIOWO: do odczytu zostaje PL (K4, poz. 23)
- GOAL, PL bajt w bajt | 8 kluczy ui-b4 zgodnych z literałami sprzed zmiany (porównanie git diff); stock 8 z 9 zgodnych w magazynie, zloto: „Złoto” ≠ „Złoto (surowiec)” | NIESPEŁNIONE (zloto, utajone)
- K1 | przegląd DTO NIE WYKONANO wg odpowiedzi (13 wierszy); liczby per klasa 456/98/8 — niezweryfikowane bez odczytu katalogu raportów; skaner 555 wierszy | NIESPEŁNIONE
- K2 | c usunięte z allow.json: Chińczycy, Grecy (git diff base→HEAD); moved: Hunowie, Chińczycy, Grecy, Egipcjanie, w garnizonie, ufortyfikowana w polu, uśpiona, auto-eksploracja (PL = literały, EN dodane); 4 nowe wpisy allow.json bez udokumentowanego a/b | CZĘŚCIOWO (dokumentacja 4 wpisów)
- K3 | nazwy/klucze danych nietknięte (EPOCHS.name → params.epoch); Drewno/Moc tłumaczone po stronie UI; nazw nacji brak istniejących kluczy (grep: Hunowie/Huns tylko w ui-b4); pozycja 24 — treść raportu niemierzona | CZĘŚCIOWO (zloto; przegląd DTO niekompletny)
- K4 | harness: wyjątki stale 64 (poprzednio 43); pozycja 23 w raporcie — niemierzalna bez odczytu raportu | SPEŁNIONE w kodzie; raport NIE MIERZONY
- K5 | check RC=0; repin-r4-exclusions.json i pin-manifest.json bez zmian; podniesienie stale +21 z klasą K4 w odpowiedzi | SPEŁNIONE Z ZASTRZEŻENIEM (uzasadnienie w odpowiedzi, nie w allow/exceptions)
- K6 | 3 nowe sceny (diplomacy-placeholder, army-status-badges, stock-resource-labels); mutacje M8–M10 czerwone; brak asercji PL-bajt przeciw literałom | CZĘŚCIOWO (EN tak; PL bez zmian nie asertowane)
- K7 | CI na gałęzi po pushu | NIE MIERZALNE tutaj (NIE WYKONANO zgodnie z dispatchem)
- Bramki (7 z dispatchu) | patrz sekcja 2 | SPEŁNIONE
- GRANICE (allowlista, bez gra/, Rust, workflow, repin) | git diff --stat base→HEAD | SPEŁNIONE
- Limit ok. 80 klasy c | c = 8 wg odpowiedzi, niezweryfikowane bez TSV | NIE MIERZALNE tutaj
- Dopisek pkt 1 (skaner AST przez typescript) | tools/i18n-visible-text-scan.mjs importuje typescript; RC=0 | SPEŁNIONE
- Dopisek pkt 4 (bramka łapie kandydatów bez polskich znaków, reason bez-znakow) | scanner: 50 wierszy bez-znakow | SPEŁNIONE (w skanerze); gate i18n-visible-text — nie zweryfikowano osobno
- Dopisek pkt 3 (sprawdzić klucze data.ftl przed Fluent) | grep locales: brak kluczy dla nazw nacji | SPEŁNIONE
- Reguła przeciw samooszukiwaniu (ekrany sprawdzone) | zakres deklaracji w raporcie niemierzalny bez odczytu runs/ | NIE MIERZALNE tutaj

4. USTALENIA DO NAPRAWY (kolejna runda, to samo ID i gałąź)
- pkt 1 (ważne): locales/pl/common.ftl:40 → „Złoto (surowiec)”; EN common.ftl:38 bez zmian lub „Gold (resource)”; dodać zloto do sceny stock-resource-labels (tools/dom-harness/i18n-panels-entry.ts:331–344); skorygować w raporcie tezę o zgodności dla Złoto (wskazać building-cost-params.json magazyn.etykiety, nie terrain_map.rs / turn_economy_wire.rs).
- pkt 2: dokończyć przegląd DTO (źródło b) z wierszami TSV i miejscem użycia, albo jawnie wpisać każdą pozycję jako nie zbadaną z uzasadnieniem.
- pkt 3: każdy z 4 nowych wpisów allow.json (Standardowy, casus belli, pokoj zawarty, wypowiada wojn) udokumentować w raporcie z klasą a i miejscem użycia albo usunąć.
- pkt 4: asercje PL-bajt dla trzech scen (diplomacy: Hunowie, Chińczycy, Grecy, Egipcjanie; army: w garnizonie, ufortyfikowana w polu, uśpiona, auto-eksploracja; stock: etykiety z pkt 1) i ponowna mutacja M10.
- pkt 5 (nit): k05b-karty.ts:203, :620 — oznaczyć jako „nieosiągalne w produkcji (harness)” z dowodem importów albo przeklasyfikować.
- pkt 6: podać polecenie i sposób zliczenia dające 562 wiersze (a 456, b 98, c 8) albo skorygować liczby.

5. UWAGI POZA ZAKRESEM (nie zarzuty tego tematu)
- controller/entityCardRules.ts:34–36: domyślny dostawca MOCK_BUILDING_CARD_RULES; installBuildingCardRulesProvider wołany tylko w tools/dom-harness/run-c4.mjs:149 i run-repin-ui2d.mjs:135, nie w src. Odczyt w ui/entityCards/buildingAdapter.ts:196. Osiągalność w produkcji nie prześledzona; bez polskiego tekstu.
- Zakres nowego helpera stockResourceText (k04-stock.ts) wykracza poza frazę allowlisty „tylko podmiana literałów”, ale wynika z K3; nit, bez wymogu poprawki.

6. ZAPIS RAPORTU
Nie zapisano pliku .md (zakaz zapisu raportów .md w tej sesji); treść zwrócona w polu report. Nie czytano katalogu runs/ (zgodnie z poleceniem), więc liczby per klasa, pozycje 23/24 i deklaracje ekranów z raportu nie zostały zmierzone.

NASTĘPNY KROK: runda 3 Operatora (kolejność: pkt 1, 4, 3, 2, 5, 6 z sekcji 4); po poprawkach ponowne bramki i pomiar K1–K6 przez FC.
DEPLOY/PUSH: NIE WYKONANO
