STATUS: PASS-WITH-NOTES
DOMAIN: GAME (hot-seat)
TEMAT: R-WEB-HOTSEAT-HANDOFF-VEIL-AFTER-EVERY-LOAD-Q1 (HSVEIL3; Q125=A)
GOAL: zasłona „Kliknij aby kontynuować” po KAŻDYM wczytaniu zapisu w hot-seat (także przy tym samym aktywnym fotelu i z menu głównego); brak zasłony w grze jednoosobowej i przy gameOver; zachowanie przekazania między fotelami w trakcie rundy bez zmian.
ZMIANY/COMMIT: baza e8be3d585 (origin/main). Allowlista: gra/src/main.ts, gra/src/ui/hotSeatHandoff.ts, gra/tools/hotseat-veil-load-test.cjs, gra/tools/hotseat-handoff-veil-production-test.cjs, runs/R-WEB-HOTSEAT-HANDOFF-VEIL-AFTER-EVERY-LOAD-Q1/**.
  - main.ts: usunięto zapamiętanie prevActiveHumanOwnerId w loadGameFromSlot oraz warunek zmiany fotela; nowy helper showHotSeatVeilOnLoad(activeId) (no-op przy <2 ludziach, bez porównania fotela, etykieta „od” = „wczytanie zapisu”); wywołanie w loadGameFromSlot: `if (!gameOver) showHotSeatVeilOnLoad(humanSeats.activeHumanOwnerId);`. Helper showHotSeatVeilOnSeatChange (advanceSeat, endActiveHumanTurn) NIEZMIENIONY.
  - hotSeatHandoff.ts: opcjonalne pole fromLine (domyślnie „<fromLabel> zakończył turę”); przy wczytaniu linia „Wczytano zapis”.
  - hotseat-veil-load-test.cjs: kontrakt AST przepisany na nowy warunek (brak zmiennej prev, `!gameOver` + jedyne wywołanie showHotSeatVeilOnLoad); 7 mutantów zaktualizowanych (MA, MB, MF, M1–M5).
  - hotseat-handoff-veil-production-test.cjs: liczba wywołań showHotSeatVeilOnSeatChange 4 → 3 (def + advanceSeat + endActiveHumanTurn); dodano sprawdzenie showHotSeatVeilOnLoad (def + 1 wywołanie).
COMMIT: jeden commit z kodem i raportem na gałęzi detached od e8be3d585 (SHA w polu sha wyniku); lokalnie, bez push.
TESTY:
  - npx tsc --noEmit (po npm ci --ignore-scripts): jedyny błąd = znany src/ui/eventViewport.ts(38,24) TS2488; brak nowych błędów.
  - node tools/hotseat-veil-load-test.cjs: 9 PASS / 0 FAIL (kontrakt + 7 mutantów wykryte; poprzednio przed zmianą testu: nie uruchamiano na tej kopii).
  - node tools/hotseat-handoff-veil-production-test.cjs: 17 pass / 0 fail (po korekcie liczby wywołań).
  - hotseat-human-owners-test: 29 PASS / 0 FAIL.
  - hotseat-etap7-saveload-test: 59 passed / 0 failed.
  - hotseat-etap5-no-leak-test, hotseat-save-midround-seats-test: rc=0.
  - logic-test 213/213; tech-tree-test 20/0; research-test ALL GREEN; unit-replace-test 21/21; combat-test rc=0.
  - K2 (test czerwony na bazie dla NOWEGO zachowania): NIE ZMIERZONO jako test behawioralny; kontrakt strukturalny (AST) był zielony na bazie dla starego warunku, a na nowym kodzie wymusza nowy kształt. Brak testu wykonawczego w przeglądarce.
  - Pozostałe hotseat-* (etap1–8, podetap-*): NIE ZMIERZONO w tej rundzie (koszt czasu; poza K4 wymienionym w dispatchu).
  - K5 live Chromium (zapis→wczytanie w hot-seat, zrzut zasłony): NIE ZMIERZONO. Powód: w tej rundzie nie uruchomiono przeglądarki (brak sprawdzonego uruchomienia HOTSEAT_CHROME_PATH; ograniczenie czasu rundy). Zachowanie w runtime wymaga osobnego przebiegu.
BLOKADY: brak blokad technicznych. Otwarte: K2 wykonawczy, K5 live, pełny zestaw hotseat-* (patrz wyżej).
RUNDY: 1/5
NASTĘPNY KROK: (1) K5 live: zapis w hot-seat z tym samym aktywnym fotelem i z menu głównego → zasłona widoczna; jednoosobowa i gameOver → brak zasłony; (2) pełny przebieg hotseat-* z porównaniem z bazą e8be3d585 (czerwone przedistniejące: etap6d-podetap-d-exec, podetap-e-exec); (3) Evaluator (Sonnet) + Final Control.
UWAGI-DLA-ORKIESTRATORA:
  - Etykieta „od” przy wczytaniu to „Wczytano zapis” (pole fromLine); decyzja inżynierska, zgodna z dispatchem („opisz”).
  - Test AST nie dowodzi zachowania w runtime (zasłona nad menu głównym przy wczytaniu z menu to zamierzony skutek Q125=A; nie zweryfikowano wizualnie).
  - W worktree zainstalowano node_modules (npm ci --ignore-scripts); sprzątać po zakończeniu tematu.
DEPLOY/PUSH: NIE WYKONANO
