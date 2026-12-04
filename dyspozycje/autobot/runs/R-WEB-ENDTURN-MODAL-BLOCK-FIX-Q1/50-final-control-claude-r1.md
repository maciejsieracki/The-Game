STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-ENDTURN-MODAL-BLOCK-FIX-Q1
GOAL: Q62=A — koniec tury zablokowany przy otwartej audiencji, karcie technologii lub panelu armii; po zamknięciu działa.
ZMIANY/COMMIT: kandydat 538d07eef; merge-base --is-ancestor f3379986c -> 538d07eef: TAK. diff --stat: gra/src/main.ts +16 (3 bramki w canPlayerInitiateEndTurn), gra/tools/endturn-battle-deadlock-exec-test.cjs +73/-1, 2 raporty w runs/<ID>/. Zmiany w allowliście, brak zmian w gra/data.
TESTY (własny pomiar FC, npm ci + surowe wyjście): tsc --noEmit exit 0; endturn-battle-deadlock-exec-test 80 pass / 0 fail; logic-test 213/213; tech-tree-test 20/0; research-test 33/33; unit-replace-test 21/21; combat-test 6/6; unit-power-test 6/0. Live w przeglądarce NIE ZMIERZONO przez FC (Evaluator podał 12 przebiegów zgodnych z Q62=A — pomiar Evaluatora, nie mój). ai-test, save-block, vite build: NIE ponawiane przez FC; wyniki Evaluatora/Obrony (297/0, 26/0, REAL_FAIL=0, build exit 0) przyjęte jako ich pomiar.
OCENA ZARZUTÓW: 1 (brak asercji komunikatu) — trafny, naprawiony: 6 asercji M-HINT; gałęzie hint istnieją w main.ts (~:44065-44076); test przechodzi. 2 (mutacje tylko advanceSeat) — naprawiony: mutacje dla obu wejść, 6 mutantów czerwieni M. 3 (NIE ZMIERZONO) — zmierzalna część zmierzona; komunikat na żywo w przeglądarce nadal NIE ZMIERZONO (uwaga, nie blokada: test egzekucyjny wykonuje kod hintEndTurnBlocked z main.ts).
BLOKADY: brak.
RUNDY: 2/5.
NASTĘPNY KROK: integracja orkiestratora (merge 538d07eef + raport); deploy tylko po osobnej autoryzacji.
UWAGI-DLA-ORKIESTRATORA: przed deployem warto jednorazowo zobaczyć komunikat na żywo przy otwartej audiencji.
DEPLOY/PUSH: NIE WYKONANO
