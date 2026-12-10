STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-SHARED-WAR-BYPASS-WAR-LIMIT-Q1
GOAL: przyłączenie komputera do wspólnej wojny (Q120=A) nie jest blokowane limitem wojen (obie strony) i nie zajmuje miejsca w limicie wojen z własnej inicjatywy; zwykłe deklaracje pod limitem bez zmian.
ZMIANY/COMMIT: kandydat 2e80dbfac717c83028430491661e741d17c82a3c; 12af28608 jest jego przodkiem (merge-base --is-ancestor OK). Diff: gra/src/game/diplomacy-war-limit.ts (typ 'wspolna', parseTypWojny go zachowuje, warLimitAllows przepuszcza 'wspolna'), gra/src/main.ts (declareSharedWarOnX: bez bramki limitu, tag 'wspolna' na parze i dla wciągniętych sojuszników), gra/tools/diplo-shared-war-limit-exempt-test.cjs (nowy), runs/*/10,30. Wszystko w allowliście; save.ts nie zmieniany (meta pary serializowane jako JSON, tag zachowany - test roundtrip JSON).
TESTY (własne, świeży worktree, npm ci --ignore-scripts dozwolone dispatchem):
- tsc --noEmit: jedyny błąd = znany eventViewport.ts:38.
- Bramki referencyjne: logic 213/213, tech-tree 20/0, research 33/0, unit-replace 21/21, combat 6/6, diplomacy 149/0, ai-test 297/0.
- Testy tematu: diplo-shared-war-limit-exempt 25/0 (na bazie 17/8 = czerwony->zielony, K2 spełnione); war-limit-unit 57/0; truce-count 19/0; analyze 17/0; shared-war engine 36/0, r4 43/0, offer-wiring 10/0, player-channels 106/0, player-request 30/0, request-wiring 23/0, player-wiring-ast 13/0, proposal zielony, ui-live-fixes 25/0; alliance-war-wiring-ast 23/0, join-loop 32/0, obligation 14/0, saveload 7/0; era-war-ally-protects-target 38/0.
- Dwa czerwone PRZEDISTNIEJĄCE, identyczne na bazie i kandydacie (sprawdzone osobno): war-limit-ai-natural-test 14/1 (test szuka literalnej linii bramki sojusznika; baza też FAIL), alliance-war-call-live-reload-test (IndexedDB w środowisku). To nie regresja.
OCENA ZARZUTÓW (bez etykiet ról):
1 (brak testu K2/K4) - OBALONY po obronie: nowy test czerwony na bazie (17/8), zielony na kandydacie.
2 (brak K6) - ZASADNY, ODDAJ (uwaga): K6 NIE ZMIERZONO (brak harnessu live/AUTO). Ryzyko kaskady wojen AI<->AI po zdjęciu limitu dla wojen wspólnych NIE zbadane. Nie blokuje, bo zmiana jest zgodna z decyzją Q120=A, a wspólna wojna nadal wymaga bramek R1/R2/zaufania; pomiar 60/100 tur wymagany przed deployem.
3 (save-roundtrip) - CZĘŚCIOWO: tag przeżywa JSON roundtrip meta (test); pełny zapis/wczytanie w grze NIE ZMIERZONO.
4 (luka sojuszników) - NAPRAWIONE w obronie: applyAllianceObligationsOnWar(b,x,'wspolna'). To rozszerzenie poza dosłowne GOAL, zgodne z jego intencją; do potwierdzenia przez orkiestratora.
5 (BLOCK operatora, brak bramek) - OBALONY: bramki wykonane przez FC, zielone.
BLOKADY: brak blokujących. Otwarte: K6 NIE ZMIERZONO; pełny save/load w grze NIE ZMIERZONO.
RUNDY: FC 1/5 (po r3 obrony)
NASTĘPNY KROK: integracja kandydata przez orkiestratora (uwaga na konflikt main.ts z innym tematem), potem osobny pomiar K6 na maksimum (6 partii AUTO jak ALLYDIAG, baza vs kandydat: wspólne wojny, sojusze AI<->AI, wojny AI<->AI naraz, tempo tury) PRZED deployem.
UWAGI-DLA-ORKIESTRATORA: war-limit-ai-natural-test czerwony na bazie (przedistniejący, wzorzec literalnej linii) - dług testowy.
DEPLOY/PUSH: NIE WYKONANO
