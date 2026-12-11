STATUS: PASS-WITH-NOTES
DOMAIN: GAME (obrona integracji; zmiana wyłącznie w teście, bez zmian kodu gry)
TEMAT: R-WEB-INTEG-LAKES-ON-RIVERS-FALA992-Q1
GOAL: usunąć czerwień map-lakes-end-test na kandydacie ee3aa8271 i odpowiedzieć na zarzuty Evaluatora.
ZMIANY/COMMIT: gra/tools/map-lakes-end-test.cjs (BASE_RIVER i komentarze: baza 1a571aee1 -> 118dbc683). Kod gry bez zmian.
TESTY:
- Kandydat ee3aa8271 przed poprawką: map-lakes-end-test 22 PASS / 3 FAIL (rzeki 3287/497/f43965fd vs stała 2844/704/2cefeb92).
- Pomiar na main 118dbc683 bez jezior (generujSwiat, seed 42, Kontynenty, suwaki rzek/lasu/pustyni/rzeźby = high): rzeki 3287, ścieżki 497, hash f43965fd. Identyczne z kandydatem, czyli jeziora nie zmieniają rzek.
- Po poprawce: map-lakes-end-test 25 PASS / 0 FAIL, exit 0.
- Zarzut 2, mutacja isOpenSeaHex -> return true (src/map/freshwater.ts, przywrócone po pomiarze, git status czysty): map-lakes-no-ships-test czerwony (10 linii FAIL, exit 1); naval-water-access-gate-test 40 pass / 0 fail (exit 0).
- Nie uruchomiono pełnej listy bramek z dispatchu (tsc, pozostałe testy, world-density, hash-identity, vite). Zarzut dotyczył wyłącznie dwóch testów; pełna bramka należy do kolejnej rundy integracji.
BLOKADY: brak.
RUNDY: 1/5 (obrona)
NASTĘPNY KROK: Evaluator ponownie: map-lakes-end-test zielony; pełny zestaw bramek przy integracji.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty
1. PRZYJMUJĘ i poprawiłem. Stała BASE_RIVER była z bazy 1a571aee1 sprzed FALI 992. Zaktualizowana do wartości zmierzonych na main 118dbc683 (3287 / 497 / f43965fd). Asercje pozostają dokładnymi równościami, więc test nie został osłabiony.
2. ODRZUCAM jako blokujące, z dowodem: mutację isOpenSeaHex wykrywa map-lakes-no-ships-test (10 FAIL), a naval-water-access-gate-test pozostaje zielony bez zmian. Uwaga nie wymaga poprawki w tej rundzie. Jeśli orkiestrator chce, dopisanie asercji behawioralnej do naval-water-access-gate-test to osobny drobny temat.

## UWAGI-DLA-ORKIESTRATORA
- Do sprawdzenia w integracji: czy kandydat zawiera wszystkie zmiany main 118dbc683 w generatorze (merge-base potwierdzony: main jest przodkiem kandydata).
- Środowisko: w worktree zainstalowano gra/node_modules przez npm ci --ignore-scripts (katalog ignorowany przez git).
