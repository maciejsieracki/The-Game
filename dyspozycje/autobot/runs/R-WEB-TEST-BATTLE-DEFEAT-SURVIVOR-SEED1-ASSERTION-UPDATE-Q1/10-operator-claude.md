STATUS: PASS
DOMAIN: GAME-TEST
TEMAT: R-WEB-TEST-BATTLE-DEFEAT-SURVIVOR-SEED1-ASSERTION-UPDATE-Q1
GOAL: test battle-defeat-survivor-retreat-browser-test jest zielony na d12fdc95e i nadal wykrywa regresje (mutacja).
ZMIANY/COMMIT: edf1bcdf5 (tylko gra/tools/battle-defeat-survivor-retreat-browser-test.cjs, +4/-1). Brak zmian w gra/src. Allowlista zachowana.
  Zmiana: przypadek ziarna 1 (pole/skip) dostaje flage zeroSurvOk; asercja dla niego: loserSurvivorsExported===0 && loserOnMap===0 && loserDeadStillOnMap===0. Ziarna 2..10 i pozostale przypadki bez zmian.
TESTY:
  1) PRZED zmiana (d12fdc95e): BROWSER FAIL 1 -- jedyny czerwony przypadek: field/skip seed 1 (0 ocalalych przegranego, loserOnMap 0, dead 28, deadOnMap 0). Pozostale 12 przypadkow PASS.
  2) PO zmianie (edf1bcdf5): BROWSER PASS. Wszystkie przypadki zielone; seed 1: surv 0, loserOnMap 0, deadOnMap 0.
     DIAG (nie bramka): pole/skip ziarna 1..10 bitew z ocalalym przegranego = 4/10 (na bazie d12fdc95e). UWAGA: dispatch podaje zmierzone 3/10 dla bazy; zmierzone teraz 4/10. Roznica nieustalona; diagnostyka nie jest bramka.
  3) MUTACJA (wykonana, cofnieta): w src/game/post-battle-map.ts (applyManualSurvivors) przegrany zostaje na mapie (nie usuwany z world). Wynik: FAIL na seed 1 (FAIL case zeroSurvOk), takze seed 2..10 i instant -> BROWSER FAIL 11. Test wykrywa regresje. Plik przywrocony z kopii, cmp identyczny, grep MUTACJA = 0.
     ODCHYLENIE: dispatch wskazuje battleScene.ts; logika usuwania przegranego jest w src/game/post-battle-map.ts (harness wywoluje applyPostBattleMap). Mutacja zrobiona tam.
  4) tsc --noEmit: 1 blad, znany: src/ui/eventViewport.ts(38,24) TS2488 (nie naprawiany).
  5) logic-test.cjs: LOGIC OK (213/213).
  Instalacja: npm ci w gra/ (node_modules, gitignored, nie commitowane). Nie uruchamiano npm run build/dev/export-data.
BLOKADY: brak. Uwaga srodowiskowa: agent-proxy zablokowal android.clients.google.com (nieistotne dla testu).
RUNDY: 1/5
NASTEPNY KROK: Evaluator (SONNET) -- weryfikacja commita edf1bcdf5 i raportu; po PASS -> Final Control.
UWAGI-DLA-ORKIESTRATORA: (a) rozbieznosc diagnostyki 4/10 vs 3/10 w dispatchu (bez wplywu na bramke); (b) mutacja w post-battle-map.ts a nie battleScene.ts -- dispatch do korekty, jesli Evaluator wymaga sciezki z dispatchu.
DEPLOY/PUSH: NIE WYKONANO
