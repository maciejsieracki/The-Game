STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-INTEG-RIVERS-LEVEL-RIVFIX1-Q1
GOAL: scalenie kandydata rzek 502f6108b0aafc578c5f40bba11d751e4bae4ce9 z origin/main 269880848 (F1009) jednym commitem merge --no-ff, bez ręcznych zmian kodu i bez osłabiania/odświeżania testów; komplet bramek zielony poza znaną czerwienią identyczną jak na main.
ZMIANY/COMMIT: obrona nie zmienia kodu ani testów (zakaz odświeżania pinów i osłabiania testów z dispatchu; allowlista = wynik scalenia 4c22b3204 + runs/). Commit tylko tego raportu. Kandydat do integracji: merge 4c22b3204 (bez zmian); czubek pracy Operatora = commit raportu obrony (SHA w polu sha wiadomości zwrotnej).
TESTY (surowe wyniki; logi w /tmp/claude-0/s/417498131966/scratchpad/rivfix1/):
- tsc --noEmit na kandydacie 885096e5a: EXIT=2, 13 błędów TS7006, wszystkie w src/ui/newGameFlow.ts. Na main 269880848 (tsc-main.log): EXIT=2, te same 13 błędów w src/ui/newGameFlow.ts. Diff kandydata vs main (gra/) to 4 pliki: gra/src/map/gen-helpers.ts, gra/tools/map-gen-hash-identity-test.cjs, gra/tools/river-interior-coverage-test.cjs, gra/tools/river-level-density-test.cjs; newGameFlow.ts nie jest w diffie.
- world-detail-coast-river-test (długi przebieg, timeout 9000 s, oba na tym samym obciążeniu): main 269880848: WD_EXIT=1, violations=48; kandydat 885096e5a: WD_EXIT=1, violations=48. Znana czerwień 48 POTWIERDZONA na obu. Uwaga: wartości szczegółowe różnią się (np. landTouchingSea 50 na main, 27 na kandydacie dla Kontynenty 42), liczba łamań identyczna.
- map-lakes-end-test: NIE ZMIENIANO (zarzut 1 przyjęty, patrz BLOKADY). Wynik r1: kandydat 22 PASS / 3 FAIL, main 25 PASS / 0 FAIL, pinowane wartości BASE_RIVER (3287 / 497 / f43965fd) vs kandydat 3725 / 626 / b5d4a2e3.
- newgame-defaults-test: main 269880848 EXIT=1 (base-newgame-defaults-test.log: strict mode violation w locatorze '.adv-lbl' „Bitwy”, resolved to 2 elements); kandydat EXIT=1 z tym samym błędem (merge-newgame-defaults-test.log). Diff kandydata nie dotyka UI ani tego testu.
- POMIAR CZASU Pangea 168x120, typ pangea, ziarno 42, rzeki Normalnie (medium), 3+3 przebiegi, sekwencyjnie, to samo środowisko (timing.log):
  main 269880848: 36403 ms (wstępny), 36462, 36693, 35856 ms; mediana 36462 ms; liczba ścieżek 434.
  kandydat 885096e5a: 37732, 36687, 36275 ms; mediana 36687 ms; liczba ścieżek 401 (zmiana zamierzona przez RIVFIX1).
  Różnica median: +225 ms = +0,6% (szum rzędu 1-3%, w zakresie szumu i poniżej +2,6% z Obrony kandydata).
  Uwaga: pierwszy przebieg main (36403 ms) był testem wstępnym, nie wchodzi do mediany (3 przebiegi main = 36462/36693/35856).
- map-gen-hash-identity-test, river-level-density-test, pozostałe river-*: wyniki z r1 bez zmian (nie powtarzano w obronie).
BLOKADY:
1. (zarzut 1, PRZYJĘTY, NIE NAPRAWIONY) map-lakes-end-test: 3 FAIL na pinach BASE_RIVER. Naprawa wymagałaby zmiany pinów w gra/tools/map-lakes-end-test.cjs, czyli odświeżenia testu, co dispatch zabrania, a gra/tools nie jest w allowliście. Wymagana DECYZJA ORKIESTRATORA: (a) osobny temat odświeżający piny do wartości kandydata 3725 / 626 / b5d4a2e3 (z przepisaniem komentarza „rzeki bez zmian względem bazy”, bo ta asercja przestaje być prawdziwa wobec bazy 118dbc683/main), albo (b) odrzucenie scalenia do czasu innej decyzji. Operator nie wybiera tu sam.
2. (zarzut 5, PRZYJĘTY, NIE NAPRAWIONY) Mutacja clearUnreachedRiverFlags (gen-helpers.ts l.9158, l.13681) nie jest wyłapana przez river-level-density-test i river-interior-coverage-test. Naprawa wymaga NOWEGO testu niezmiennika (każdy heks z rzeka.obecna leży na trasie albo jest osiągalny z morza) w gra/tools, czyli poza allowlistą tej rundy. Wymagana DECYZJA ORKIESTRATORA (rozszerzenie allowlisty albo osobny temat testowy). Nie zweryfikowano mutacji samodzielnie (przyjęto zarzut bez kontrmiaru).
ODRZUCONE Z DOWODEM:
- zarzut 3 (world-detail bez wyniku): PRZYJĘTY i ROZWIĄZANY pomiarem: obie strony 48 łamań = znana czerwień.
- zarzut 2 (brak pomiaru czasu): PRZYJĘTY i ROZWIĄZANY pomiarem: mediana 36462 ms (main) vs 36687 ms (kandydat), +0,6%.
- zarzut 4 (tsc czerwony): ODRZUCONY. Dowód: te same 13 błędów TS7006 w src/ui/newGameFlow.ts na main 269880848 (tsc-main.log) i na kandydacie; plik nie jest w diffie scalenia. Jest to „znana czerwień identyczna jak na main”, zgodnie z kryterium dispatchu.
- zarzut 6 (newgame-defaults-test czerwony): ODRZUCONY. Dowód: ten sam EXIT=1 i ten sam błąd na main (base-newgame-defaults-test.log) i na kandydacie; kandydat nie zmienia tego testu ani UI.
RUNDY: 2/5. Ostatni werdykt Evaluatora: BLOCK (6 zarzutów). Wynik obrony: 4 zarzuty zamknięte (2 pomiarem, 2 dowodem), 2 przyjęte i nierozwiązane w tej rundzie wymagają decyzji orkiestratora (pkt BLOKADY 1-2).
NASTĘPNY KROK: orkiestrator decyduje o pinach map-lakes-end-test (opcja a/b) i o teście niezmiennika clearUnreachedRiverFlags (allowlista). Po decyzji kolejna runda Operatora (zmiana tylko w gra/tools/ wg decyzji) i ponowne bramki. Do tego czasu merge 4c22b3204 NIE jest READY_FOR_DEPLOY.
UWAGI-DLA-ORKIESTRATORA: pomiary w katalogach scratch (kopie git archive main 269880848 i kandydata 885096e5a w scratchpad/rivfix1/base i /cand), bez zmian w repo. Worktree wf_7a300a07-base z r1 nadal do usunięcia.
DEPLOY/PUSH: NIE WYKONANO
