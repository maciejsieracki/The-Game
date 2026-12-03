STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-WINDOW-COVERS-SAVE-MENU-Q1
GOAL: potwierdzić na żywo, czy okno bitwy zasłania Menu/Zapisz, i naprawić w UI.
ZMIANY/COMMIT: kandydat c49607810313cfd92566c0d9507264b08917dfb4; merge-base --is-ancestor 554a62e45 -> c49607810 = TAK. Zmiany kodu: gra/src/ui/gamePauseMenu.ts (+4 linie: reguła CSS `body:has(.pb-overlay) .civ-pause{z-index:9950;}`) i nowy gra/tools/battle-window-save-menu-measure.cjs; reszta to raporty/dowody w runs/. Allowlista zachowana (brak zmian w logice bitwy, zapisu, AI, gra/data, WERSJE.md).
TESTY (własne, na c49607810, poziom maksymalny jak w #241, seed 4242):
- tsc --noEmit: 0 błędów.
- logic-test 213/213; tech-tree-test 20/0; research-test 33/33; unit-replace-test 21/21; combat-test 6/6; unit-power-test 6/0; load-fail-toast-zindex-test 15/0.
- Test tematu na buildzie z poprawką (BWM_ASSERT=1): GREEN_SAVE_REACHABLE_ALL_SIZES, pageErrors [], 404 [], 3 rozmiary (1280x720, 1366x768, 1920x1080) + kontrola po bitwie.
- Test tematu na buildzie z samą bazą (gamePauseMenu.ts z 554a62e45): RED_SAVE_NOT_REACHABLE (czerwony na bazie = dowód mutacyjny; cofnięcie poprawki czerwieni test).
- Zrzut FIX 1280x720 z otwartym oknem przedbitewnym obejrzany (Read): Menu gry z "Zapisz grę" nad oknem bitwy, w pełni widoczne.
Ocena zarzutów: 1 (brak poprawki/testu) i 2 (brak pomiaru) rozwiązane przez rundę obrony; 3 (zarzut formalny o ABC) bez znaczenia po rozwiązaniu 1-2. Brak otwartych zarzutów.
BLOKADY: brak merytorycznych. NIE_ZMIERZONO: stan okna bitwy w trakcie sceny (z-index 9999, sceneOpen), bo przedbitwa rozstrzygana AUTO; wczytanie gry w oknie przedbitewnym.
RUNDY: FC 1/1 (temat: obrona runda 2/5)
NASTĘPNY KROK: integracja orkiestratora (FF/merge c49607810 na main, build poza repo, FALA na ROBOCZĄ), potem READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
1. Poprawka dotyczy okna przedbitewnego (.pb-overlay); okno sceny bitwy (z-index 9999) nadal jest nad menu i nie było mierzone w trakcie.
2. Reguła używa :has() (nowe przeglądarki; w starych bez :has efekt = jak przed poprawką, bez regresji).
3. Zapis z okna przedbitewnego w turze AI nadal możliwy; czy snapshot niesie aiCmdResume - nie sprawdzano (zgodnie z dodatkiem, temat #247).
4. Środowisko: w tym worktree wykonano npm ci (gra/node_modules, ignorowane przez git); buildy tymczasowe w scratchpadzie.
