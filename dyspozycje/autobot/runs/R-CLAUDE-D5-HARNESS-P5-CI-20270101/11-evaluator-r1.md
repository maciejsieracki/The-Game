STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-P5-CI-20270101
GOAL: Poz. 126: harnessy run-level1a, run-level2, run-c4, run-cycles, run-hud-empire, run-cityux poza CI. Wpiąć w CI zielone (na przypiętym pinie), czerwone zostawić z dokładnym powodem; bramki zielone.
ZMIANY/COMMIT: Oceniany commit b202191d405030e866744ee8eb7dbebcc49a4fd1 (gałąź claude-wip/d5-p5ci, parent 67bfb2e18d = dispatch, baza 4263d5993111). Diff = 3 pliki w allowliście: .github/workflows/frontend-v2.yml (+2), src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json (wpis run-cityux usunięty, 5 wpisów czerwonych przepisanych z konkretnymi liczbami), tools/bramki-przed-push.map.json (run-cityux w bramce frontend-v2-harnesy-k + wzorzec argv + opis). Poza allowlistą: brak. Brak zmian w gra/, src/controller, Rust, WERSJE.md. Brak push/merge/PR. Raport Operatora 10-operator-r1.md istnieje jako plik untracked w worktree (zgodnie z opisem Operatora, poza commitem).
TESTY:
  Świeży worktree na b202191d40 (usunięty po pomiarach), npm ci w src-tauri/frontend-v2, pin edb8fb56 z git archive gra/src gra/data. Pomiary jsdom, bez przeglądarki, równolegle z innymi tematami (czasy real zawyżone, user = CPU):
  | harness | EXIT | wynik (mój pomiar) | real / user |
  | run-cityux | 0 | 164 przyp., 0 różnic, jsdomErrors 0, consoleErrors 0, asercje_v2 5/5 | 4,6 s / 4,8 s |
  | run-c4 | 1 | 1649 przyp., 22 różnice (renderer 12, buildingAdapter 10), jsdomErrors 75 | 17,6 s / 16,3 s |
  | run-cycles | 1 | 6394 przyp., 2735 różnic (diplomacyTradeBasket 1592, hexContextTooltip 920, diplomacyAudience 162, sidePanelHud 56, preBattle 4, sidePanelEventFilter 1) | 183 s / 172 s |
  | run-hud-empire | 1 | 927 przyp., 842 różnice (empireDetailPanel 720, hud 112, empireDetailTypes 10) | 136 s / 69 s |
  | run-level1a | 1 | 3618 przyp., 496 różnic (unitCardStatus 282, unitRecruitCard 79, siegeMapPanel 114, diplomacyDealDisplay 4, + armyMergePanel 12, powerOverlayHud 4, empireOverlayHud 1), jsdomErrors 0 | 7,8 s / 9,5 s |
  | run-level2 | 1 | 1784 przyp., 485 różnic (armyStackHud 237, buildModeHud 138, diploListHud 49, armySplitPanel 23, armyMergePickPanel 20, unitPanelHud 12, unitActionBarHtml 4, techTreeView 2), jsdomErrors 354, consoleErrors 150 | 74 s / 66 s |
  Zgodność z commitem: liczby przypadków, różnic, jsdomErrors i EXIT zgadzają się z opisami w dom-harness-ci-exceptions.json dla wszystkich pięciu czerwonych harnessów (poza niżej wymienioną niepełną listą modułów run-level1a). Wpis "Epoka Epoka 4" (c4, headerChips pinu) potwierdzony w logu.
  Bramki (we własnym worktree, na b202191d40):
  - actionlint .github/workflows/frontend-v2.yml: rc 0.
  - node tools/check-dom-harness-ci.mjs (w src-tauri/frontend-v2): ok, harness files z CI 67, run-*.mjs poza CI z wpisem 16.
  - node --test check-dom-harness-ci.test.mjs, check-frontend-ci-paths.test.mjs, k-odstepstwa.test.mjs: 45/45 pass.
  - node --test tools/bramki-przed-push.test.mjs, bramki-dlugie.test.mjs, test-sh-uruchomione.test.mjs, web-compare-lokalnie.test.mjs, check-web-pins-ci.test.mjs: 142/142 pass; check-web-pins-ci.test.mjs osobno 9/9 pass.
  - git diff --check 4263d599..HEAD: czysto (rc 0).
  - node tools/i18n/check-new-code-en.mjs --base 4263d599… --head HEAD: 0 trafień, 2 linie w 1 pliku sprawdzone.
  - JSON: tools/bramki-przed-push.map.json i dom-harness-ci-exceptions.json parsują się.
  - check-web-pins-ci.mjs wymaga logu probe z CI (--job, --log); bez logu nie uruchomiono, patrz BLOKADY.
  Nie uruchomiono: cargo (brak zmian w Rust), natywnej aplikacji Tauri, przeglądarki, mutacji (poza zakresem).
BLOKADY:
  - Nie wykonano weryfikacji kroków straży CI READ_PROBE / WEB_PINS_PROBE dla nowego kroku run-cityux (wymaga logu probe z przebiegu CI). Pin (pin-manifest, edb8fb56) jest na liście web-pins.tsv dla frontend-v2, więc wg treści pliku powinno przejść; potwierdzić na przebiegu CI.
  - Pięć czerwonych harnessów nie naprawionych (poza zakresem rundy 1, zgodnie z K2). Analiza względem web 07d2fbd72 nie jest jeszcze zrobiona; to zadanie na następną rundę.
  - Brak blokad wymagających decyzji człowieka.
RUNDY: 1/10
NASTĘPNY KROK: Final Control R1 (ocena zgodna z PASS-WITH-NOTES; poprawki nit opcjonalne, patrz findings). Potem integracja orkiestratora, jeśli FC przepuści. Osobny temat na analizę czerwonych harnessów względem web 07d2fbd72.
DEPLOY/PUSH: NIE WYKONANO

FINDINGS (dla Obrony; żadne nie blokuje K1–K3):
1. src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json:run-level1a — lista modułów w powodzie sumuje się do 479 z 496 różnic. Brakuje armyMergePanel.ts 12, powerOverlayHud.ts 4, empireOverlayHud.ts 1. Poprawka: dopisać te trzy moduły do opisu (nit, w zakresie tematu).
2. tools/bramki-przed-push.map.json:frontend-v2-harnesy-k (opis) — "run-cityux ok. 4,0 s real, 4,9 s user" i "Pomiar CI-like: ok. 3,7 s wall" sprzed dodania harnessu. Mój pomiar 4,6 s / 4,8 s (warunki obciążenia inne niż u Operatora, który podał też 5,1 s / 5,3 s w K2). Poprawka: podać zakres pomiarów albo zaktualizować łączny czas całej bramki o run-cityux (nit).
3. Process (nie kod): workflow nie zachowuje raportu Operatora w commicie; 10-operator-r1.md jest untracked w worktree. Zgodne z opisem Operatora, nie wymaga zmiany w kodzie; Final Control powinien go mieć w pliku przy oddaniu.
