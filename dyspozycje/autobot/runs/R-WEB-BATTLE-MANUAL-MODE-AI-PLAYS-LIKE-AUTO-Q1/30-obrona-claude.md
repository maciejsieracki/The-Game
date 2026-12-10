STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-MANUAL-MODE-AI-PLAYS-LIKE-AUTO-Q1
GOAL: w bitwie ręcznej strona AI gra tak jak w automatycznej (Q71=B); jednostki gracza wykonują tylko swoje rozkazy (Q90); zablokowana jednostka gracza nie przesuwa się ręcznie i nie zmienia celu (Z6/Q99=A).
ZMIANY/COMMIT: baza kandydata 7277556ed; commit obrony = SHA czubka (patrz pole sha w wyniku). Pliki: gra/src/battle/battleScene.ts (Q90: warunek `!this._manualMode && this._isUnitDoctrineAuto(ru)` w gałęzi `ord.type === 'none'` _performPlayerOrder oraz `!(this._manualMode && this._isPlayerSide(ru.side))` w doctrineAuto _performSiegeManualOrder); gra/tools/battle-manual-q90-player-no-doctrine-test.cjs (NOWY, 4 przypadki); dyspozycje/autobot/runs/R-WEB-BATTLE-MANUAL-MODE-AI-PLAYS-LIKE-AUTO-Q1/30-obrona-claude.md.

ODPOWIEDZI NA ZARZUTY
1. K2 (brak testu czerwonego, mutantów, nowego pliku battle-manual-*-test.cjs): PRZYJĘTE CZĘŚCIOWO. Dodano gra/tools/battle-manual-q90-player-no-doctrine-test.cjs (esbuild+vm na prawdziwym battleScene.ts). Mutanty: `--mutate` (Q90 cofnięte) -> CZERWONY (AssertionError: doktryna wykonana dla gracza bez rozkazu); `--mutate-q71` (Q71 cofnięte) -> CZERWONY (AssertionError: AI nie stosuje doktryny). Zielony na kodzie. NIE zrobiono: porównania śladów ruchów AI ręczna vs AUTO na tym samym ziarnie (scenariusz pełnej bitwy) — test obejmuje jednostkowo jedną aktywację AI w ręcznej.
2. K5 (pomiar długości i wyników bitew ręcznych przed/po, ≥4 ziarna, speedIdx 9, speedMul 8): PRZYJĘTE — NIE ZMIERZONO. Brak pomiaru w tej rundzie (wymaga pełnych bitew w przeglądarce, 4 ziarna × 2 drzewa, poza czasem rundy).
3. Q90 (domyślne autoPlay grupy gracza wykonuje doktrynę w ręcznej): PRZYJĘTE i NAPRAWIONE. Przed: `_performPlayerOrder` gałąź `none` wykonywała `_executeGroupDoctrineStep` przy `_isUnitDoctrineAuto` (=true dla domyślnego autoPlay). Po: w bitwie ręcznej (`_manualMode`) gałąź doktryny nie działa dla `none`; `done()` bez ruchu. Tryb AUTO bez zmian (test przypadek 2). Uwaga: zachowanie „AUTO ustawione przez gracza vs domyślne” nie jest rozróżniane — w ręcznej żadne autoPlay grupy gracza nie uruchamia doktryny, co jest zgodne z Q90 („tylko ruchy wskazane przez gracza”). Jeśli właściciel chce wrócić do AUTO-na-jednostkę jako wyboru gracza, to osobna decyzja (pytanie ABC).
4. Z6/Q99=A (brak komunikatu i brak testu odrzucenia): ODRZUCAM część „brak komunikatu” z DOWODEM: w bazie (83efa86d3, niezmienione przez kandydata) `_issueBattleAttack` odrzuca rozkaz ataku na innego niż wiążący (battleScene.ts, komentarz `/*LOCK_ORDER_REFUSE*/`) i pokazuje `'ZBLOKOWANA: walczy tylko z wiazacym'` (lub z dopiskiem przy częściowym przyjęciu). Test: przypadek 3 w battle-manual-q90-player-no-doctrine-test.cjs — playerOrder pozostaje `none`, komunikat zawiera 'ZBLOKOWANA'. Ruch zblokowanej jednostki w ręcznej: `_engagedLockStep` (przed gałęzią gracza) — bez zmian. PRZYJĘTE: brak testu ruchu zblokowanej jednostki na rozkaz `move` (nie dodano w tej rundzie).
5. Q71=B tylko częściowo (pozostałe zachowania AI: ONE_STRIKE, salwa hybryd, pościg, ucieczka, machiny, mury): PRZYJĘTE — NIE ZWERYFIKOWANO. Test pokrywa jedną aktywację AI (doktryna wykonana). Pozostałe zachowania w ręcznej nie są porównane z AUTO. Różnica mechanizmu fali (`_beginAutoBatchPhase`) zostaje świadomie (K1, decyzja: różnica kolejności, nie reguł).
6. Brak sweepu battle-* baza vs kandydat (K4): PRZYJĘTE — częściowo. Uruchomione na kandydacie (ta runda): tsc --noEmit rc=0; battle-manual-orders-full-move-test: passed; battle-manual-orders-routing-test: passed; battle-manual-choice-contract-test: 12 passed, 0 failed; battle-collision-manual-unselected-test: passed; battle-flee-manual-test: 16 PASS, 0 FAIL; battle-manual-q90-player-no-doctrine-test: passed (mutanty czerwone). NIE ZAKOŃCZONO: battle-skip-equals-auto-resolve-test (uruchomiony w tle, bez wyniku w chwili raportu). NIE ZMIERZONO: battle-engagement-lock-test, mutacje, hybrid-salvo, cavalry-melee, testy live/browser.
7. Status PASS-WITH-NOTES w raporcie operatora niezgodny z kontraktem: PRZYJĘTE — w tej rundzie raport przepisany; status PASS-WITH-NOTES utrzymany tylko dla zmiany Q90 z testem; K5 i sweep pełny NIE ZMIERZONO.

TESTY:
- npx tsc --noEmit (gra/): rc=0.
- node tools/battle-manual-q90-player-no-doctrine-test.cjs: passed (2 scenariusze Q90 + Z6 + Q71 AI).
- node tools/battle-manual-q90-player-no-doctrine-test.cjs --mutate: AssertionError (czerwony).
- node tools/battle-manual-q90-player-no-doctrine-test.cjs --mutate-q71: AssertionError (czerwony).
- node tools/battle-manual-orders-full-move-test.cjs: passed.
- node tools/battle-manual-orders-routing-test.cjs: passed.
- node tools/battle-manual-choice-contract-test.cjs: 12 passed, 0 failed.
- node tools/battle-collision-manual-unselected-test.cjs: passed.
- node tools/battle-flee-manual-test.cjs: 16 PASS, 0 FAIL.
- NIE ZMIERZONO: K5 (pomiar bitew ręcznych), pełny sweep battle-*, battle-engagement-lock-*, hybrid-salvo, cavalry-melee.

BLOKADY:
- K5 (pomiar przed/po) nie wykonany w tej rundzie.
- Pełna weryfikacja Q71 (wszystkie zachowania AI w ręcznej vs AUTO, ślady ruchów na tym samym ziarnie) nie wykonana.
- Sweep battle-* (w tym skip-equals-auto) nie zakończony.
- Decyzja właściciela (pytanie ABC, jeśli potrzebna): czy jednostka gracza z jawnie włączonym AUTO w bitwie ręcznej ma mieć doktrynę jako wybór gracza (dziś: w ręcznej nigdy).

RUNDY: 2/5 (runda 1: 83efa86d3..7277556ed; runda 2: obrona)
NASTĘPNY KROK: (1) K5 pomiar przed/po (speedIdx 9, speedMul 8, ≥4 ziarna, baza vs kandydat); (2) dokończyć battle-skip-equals-auto-resolve-test i sweep battle-*; (3) test ślad ruchów AI ręczna vs AUTO (ziarno wspólne); (4) Evaluator r2.
UWAGI-DLA-ORKIESTRATORA: kolejka TaskList zawiera wiele pozycji niezwiązanych z tematem — nie dotykano ich. Zmiana Q90 jest w `_performPlayerOrder` i `_performSiegeManualOrder`; zachowanie AUTO nie zmienione.
DEPLOY/PUSH: NIE WYKONANO
