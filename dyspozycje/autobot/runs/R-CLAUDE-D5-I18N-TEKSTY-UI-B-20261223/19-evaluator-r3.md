# 19-evaluator-r3 — R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223

STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223
GOAL: W trybie EN na sprawdzonych ekranach nie ma widocznych polskich tekstów interfejsu poza jawną, uzasadnioną listą; w trybie PL każdy tekst jest bajt w bajt taki jak przed zmianą.
Oceniany commit: 08713fff342cba4b7573da16d2824d4bf78b6943 (gałąź claude-wip/d5-teksty-ui-b). Baza diffu: 5c99618085850e45c80cb586928b6dd54aaa44e0. Worktree oceny: eval-18N-TEKSTY-UI-B-20261223-r3 (własny, detached; usunięty po ocenie).

## ZMIANY/COMMIT

- 30 plików, +2946 / −106. Wszystkie w allowliście: runs/R-CLAUDE-D5-…/ (raporty, TSV), locales/{pl,en}/ (common, ui-b4, ui-panels3), src-tauri/frontend-v2/src/ui/ (diplomacyPanel.ts, armyListHud.ts, sideListHud.css.ts, cityPanel/k04-stock.ts, k04b-queue.ts, k04b-stock.ts), tools/dom-harness/ (i18n-panels-*), tools/i18n-visible-text{,-lib,-scan,.test}.mjs/.allow.json.
- Brak zmian w gra/, Rust, workflow, tools/pin-manifest.json, tools/repin-*.json, WERSJE.md.
- Uwaga zakresu (nie wada): k04-stock.ts dostał nową funkcję stockResourceText (linie 76–81) i import dataSlug/dataText. To mechanizm K3, a nie tylko podmiana literałów; akceptowalne.

## TESTY (własny worktree, npm ci w src-tauri/frontend-v2, wyniki z własnych uruchomień)

| bramka | wynik |
|---|---|
| npm run typecheck | rc 0 |
| npm run check | rc 0; verify-repin-ui3-copies niezgodnych=0; verify-repin-r4-exclusions niezgodnych=0 |
| npm run test:i18n | rc 0 |
| npm run harness:i18n | WYNIK: PASS |
| npm run harness:newgame | rc 0; oczekiwane=124, nieoczekiwane=0 |
| node --test (domyślne wykrywanie testów) | 281/281 |
| npm run harness:i18n:mutate | 12/12 CZERWONE (M1–M12, każda „oczekiwane”) |
| git diff --check 5c99618…08713fff | FAIL, rc 2: białe znaki na końcu linii 2, 206 i 220 w runs/…/15-przeglad-dto-r3.tsv. Operator w 18-operator-r3.md podał rc 0 — to nieprawda. |
| cargo | nie dotyczy (brak zmian w Rust), nic do usunięcia |

## BLOKADY

Brak zewnętrznych blokad. Blokada wewnętrzna: bramka git diff --check nie przechodzi (ustalenie 1). K7 (CI na gałęzi) — NIE WYKONANO, zgodnie z dispatchem.

## USTALENIA

1. [bramka] git diff --check nie przechodzi. `dyspozycje/autobot/runs/R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223/15-przeglad-dto-r3.tsv:2`, `:206`, `:220` — białe znaki na końcu linii. Poprawka: usunąć końcowe spacje/tabulatory w tych trzech liniach; ponownie `git diff --check 5c99618085850e45c80cb586928b6dd54aaa44e0 <nowy SHA>` ma dać rc 0. Poprawić tabelę testów w 18-operator-r3.md (rc 0 → rc 2 przed poprawką).

2. [GOAL, K2/K3] Etykiety surowców magazynu bez kluczy Fluent zostają po polsku w EN. Klucze braz, zelazo, cegla, ceramika, stal, wegiel istnieją w danych silnika (`rust-port/engine/data/derived/building-cost-params.json`, magazyn.etykiety: „Brąz”, „Żelazo”, „Cegła”, „Ceramika”, „Stal”, „Węgiel”), ale nie mają ani `tile-resource-*`, ani `stock-resource-*` w `locales/{pl,en}/common.ftl`. `stockResourceText` (`src-tauri/frontend-v2/src/ui/cityPanel/k04-stock.ts:76–81`) spada wtedy na etykietę DTO, więc w EN widać „Brąz”, „Żelazo”, „Cegła”, „Ceramika”, „Stal”, „Węgiel”. Ścieżka jest osiągalna: `formatResourceUpkeepSummary` (k04-stock.ts:94, użycie k04d-gospodarka.ts:113), `buildingStockCostChipsHtml` (k04-stock.ts:108–111), `k04b-stock.ts:38` i `:101`, `k04b-queue.ts:131`. Operator uzasadnił to „brak klucza → etykieta DTO (jak dotąd)”. K3 wymaga tłumaczenia po stronie UI, gdy klucz surowca istnieje; zmiana DTO nie jest potrzebna.
   Poprawka: w `locales/pl/common.ftl` dodać `stock-resource-braz = Brąz`, `stock-resource-zelazo = Żelazo`, `stock-resource-cegla = Cegła`, `stock-resource-ceramika = Ceramika`, `stock-resource-stal = Stal`, `stock-resource-wegiel = Węgiel` (PL dokładnie jak etykieta DTO, więc bajt w bajt bez zmian); w `locales/en/common.ftl` odpowiedniki EN (np. Bronze, Iron, Brick, Pottery, Steel, Coal). Rozszerzyć scenę `stock-resource-labels` (`src-tauri/frontend-v2/tools/dom-harness/i18n-panels-entry.ts:341–360`) o te surowce w plExpect/enExpect i dopisać mutację na jednym z nich. Dopisać wiersze do inwentaryzacji jako klasa c.

3. [K1, GOAL] Inwentaryzacja źródła (b) jest niekompletna, co operator sam przyznał.
   (a) `15-przeglad-dto-r3.tsv`, blok A: 191 z 203 pól tekstowych DTO ma klasę „nie-zbadana” (pozycja 24).
   (b) Blok C (komunikaty mostu w logach, teksty z Rusta w widoku, pola zagnieżdżone) nie objęty przeglądem.
   (c) W `11-inwentaryzacja-r3.tsv` nie ma żadnego wiersza dla etykiet magazynu z DTO. Cegła, Węgiel, Stal i Ceramika nie występują w pliku wcale, a Brąz i Żelazo tylko z innych ścieżek. To dokładnie błąd z ustalenia 2.
   (d) Wpisy zdarzeń: `src/ui/sidePanelEventTabs.ts:61–63` (wzorce „casus belli”, „pokoj zawarty”, „wypowiada wojn” dodane do allow.json jako klasa a). Są to klasyfikatory treści zdarzeń silnika, a eventTabOf przypisuje te zdarzenia do zakładek panelu bocznego. Treść zdarzeń w EN nie została zbadana.
   K1 („tabela inwentaryzacji kompletna dla obu źródeł”) nie jest spełnione.
   Poprawka: zbadać wszystkie 203 pola DTO (użycie plik:linia i klasa) i ująć teksty silnika (w tym etykiety magazynu i treść zdarzeń) w tabeli inwentaryzacji. Jeśli któraś część zostaje niezbadana, nie zamykać K1 i zawęzić GOAL wprost do wymienionych sprawdzonych ekranów, z listą ekranów niesprawdzonych.

4. [K1, reguła przeciw samooszukiwaniu] 55 wierszy `11-inwentaryzacja-r3.tsv` ma klasę b z uzasadnieniem „b: valueLabel / i18nValues KEYS” bez miejsca rysowania plik:linia. Dispatch (runda 2, pkt 2) wymaga miejsca użycia dla a i b; reguła zbiorcza jest dozwolona tylko zapisana i sprawdzona próbą 20 wierszy. W runs/ nie ma zapisu takiej próby (brak trafień na „próbą”/„20 wierszy”). Sama reguła wygląda poprawnie (Brąz, Żelazo, Kamień, Podatek, Wojna, Wrogi, Buduj, Ulepsz są w `src/ui/i18nValues.ts` KEYS), ale nie jest udokumentowana.
   Poprawka: uzupełnić dla 55 wierszy miejsce rysowania (plik:linia wywołania valueLabel) albo spisać regułę i wynik próby 20 wierszy w kolejnym raporcie operatora.

5. [rejestr, niska waga] „Standardowy”: `18-operator-r3.md` pkt 3 klasyfikuje wszystkie miejsca (newGameFlow.ts:838, 856, 1286, 2249, 2251, 2498) jako a, a `11-inwentaryzacja-r3.tsv` te same linie jako b (settingOptionText, data-setting-*-opt-*). Wpis w allow.json wymaga jednej, rozdzielonej klasy. Poprawka: rozdzielić per linia — fallback wartości (a) i rysowanie przez settingOptionText (b) — i ujednolicić oba pliki.

6. [rejestr] `18-operator-r3.md` pkt 5 podaje jako produkcyjne miejsce rysowania „Buduj” `k04b-queue.ts:126` (appendBuildActionButtonsK04b). Ta funkcja nie ma wywołań w src (grep: tylko definicja w k04b-queue.ts:97). Zgodnie z inwentaryzacją rzeczywista ścieżka to `k06b-kolejki.ts:439` i `:447` (buildLabel → valueLabel). Poprawić uzasadnienie wierszy `k05b-karty.ts:203` i `:620` oraz pkt 5 raportu. Klasyfikacja „nieosiągalne” pozostaje, zmienia się tylko dowód.

7. [nit] `sideListHud.css.ts:121–123` oraz wiersz auto-eksploracja (linia 122) są klasą c, ale `armyStatusBadge` nie ma wywołań w src (tylko scena harnessu `army-status-badges` i komentarze). Produkcyjna plakietka armii to `ARMY_STATUS_BADGE` w `armyListHud.ts`, a ta część jest poprawna. Poprawić opis uzasadnienia, nie blokuje.

## CO ZWERYFIKOWANO JAKO POPRAWNE (bez zastrzeżeń)

- K2 dla klasy c: 9 wierszy klasy c (diplomacyPanel.ts:207–210; sideListHud.css.ts:121–123 i 122; armyListHud.ts:33) przeniesionych do Fluent. Chińczycy i Grecy usunięte z allow.json; Hunowie i Egipcjanie nie są w allow.json.
- PL bajt w bajt: wartości tile-resource-* (drewno, kamien, glina, ruda, ruda_zelaza, ruda_cyny, sol, zloto, kon) są równe etykietom DTO w PL; stock-resource-zloto = „Złoto (surowiec)” zachowuje PL linii plonów kafelka.
- K6: scen przypadków dla diplomacy-placeholder, army-status-badges, stock-resource-labels i army-list-autoexplore jest 4 i wszystkie przechodzą; mutacje M10–M12 są czerwone.
- K4/K5: wzrost stale 64 → 71 dotyczy tylko nowych scen listy armii (main.ts nie wywołuje refreshArmyListHudIfOpen) i jest opisany jako pozycja 23. Przyjmuję to jako klasę „stale”, nie jako ukryte podniesienie wyłączeń.
- Klasa a: losowa próba 12 wierszy (np. sidePanelEventTabs.ts:56, cameraFocusPanels.ts:98 „Rownina” jako klucz kolorów minimapy, wikiHubHud.ts:548, hud.ts:1513) potwierdza klasę a: identyfikatory, klucze, wartości wewnętrzne.
- Trailery commitu: commit ma wariant z reguły sesji (Co-Authored-By: Claude Haiku 5.5 + Claude-Session). Dispatch podaje inny wariant. Rozstrzyga orkiestrator; nie jest to wada oceniana tutaj.

## NASTĘPNY KROK

Operator, runda 4/5, ten sam TEMAT, ten sam worktree: naprawić ustalenia 1–4 (blokujące), potem 5–7 (rejestr). Następnie Evaluator r4 na nowym SHA. K7 (CI na gałęzi) pozostaje do wykonania przez dział.

RUNDY: 3/5 (następna: 4/5)
DEPLOY/PUSH: NIE WYKONANO
