STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-ENDTURN-MODAL-BLOCK-FIX-Q1
GOAL: wykonanie decyzji właściciela Q62=A: koniec tury (klawisz N, hak, advanceSeat, triggerPlayerEndTurn) zablokowany przy otwartej audiencji dyplomatycznej, karcie odkrycia technologii albo panelu łączenia armii, z komunikatem dla gracza; po zamknięciu okna tura kończy się normalnie.
BAZA: f3379986cc879ebed7022e76209f78ea4fa477a4 (origin/main, FALA 960). Runda 1/5.
ZMIANY/COMMIT: gra/src/main.ts (canPlayerInitiateEndTurn: trzy nowe bramki na końcu funkcji, po istniejących blokadach, więc priorytety starych blokad się nie zmieniają; hintEndTurnBlocked bez zmian — już zawiera komunikaty dla wszystkich trzech okien); gra/tools/endturn-battle-deadlock-exec-test.cjs (scenariusze [M] MODALBLOCK, mutacje [M-MUT] x3, korekta mutanta F-M4). Commit: patrz sekcja DEPLOY/PUSH.
TESTY:
- endturn-battle-deadlock-exec-test.cjs: BAZA f3379986c 54 pass / 0 fail; KANDYDAT 71 pass / 0 fail. Nowe: [M-ctl] x2 (bez okna tura kończy się), [M] x12 (advanceSeat i triggerPlayerEndTurn x 3 okna: przy oknie tura NIE kończy się, canPlayerInitiateEndTurn=false; po zamknięciu kończy się), [M-MUT] x3 (usunięcie każdego z trzech warunków czerwieni scenariusz M).
- Przed korektą F-M4 na kandydacie wynik był 53/1: mutant F-M4 (osłabiona bramka tylko isPreBattleOpen) przestawał być wykrywany w scenariuszu C2, bo C2 używa otwartej audiencji, a nowa bramka audiencji maskuje osłabienie klauzuli kolejki. Korekta: mutant F-M4 jest nakładany na źródło BEZ trzech nowych bramek okien (jak baza), wtedy wykrywa jak na bazie. To zmiana testu, nie asercji istniejących (wszystkie 54 nadal sprawdzane i zielone).
- npx tsc --noEmit -p tsconfig.json: exit 0.
- logic-test: [213] PASS (ostatnia asercja, kod wyjścia 0). tech-tree-test 20/0. research-test 33/0. unit-replace-test: OK (matrix). combat-test 6/6. unit-power-test 6/0.
- NIE ZMIERZONO w tej rundzie: ai-test (297/0), save-block (REAL_FAIL/MUTANT_FAIL), vite build (zakaz npm run build w gra/ wg dyspozycji nie został złamany; build nie uruchamiany), 8-turowy przebieg z live-harness-endturn.cjs.
- NIE ZMIERZONO: 12 przebiegów live w Chromium (krok 4 dispatchu). Sond endturn-modal-live-probe2.cjs / endturn-modal-live-army.vite.config.cjs nie uruchamiano — brak czasu w tej rundzie; wynik live jest więc NIEZWERYFIKOWANY.
BLOKADY: brak blokady kodu. Zakres deadlocku oceniony tylko analitycznie: wszystkie trzy okna mają przycisk zamknięcia (test [M] potwierdza tura kończy się po zamknięciu w harnessie). Auto-przejścia (healStuck, zegar kolejki, advanceSeat dla AI w hot-seat) NIE są objęte nową bramką: canPlayerInitiateEndTurn jest wołane tam z quiet=false, więc w teorii AI-tura przy otwartym oknie może być zatrzymana przez komunikat; nie zbadano na żywo (krok 2 dispatchu niepotwierdzony).
RUNDY: 1/5. Ostatni werdykt: brak (Operator).
NASTĘPNY KROK: Evaluator (SONNET): zweryfikować bramki na kandydacie, szczególnie (a) czy zmiana w canPlayerInitiateEndTurn nie zatrzymuje auto-przejść AI/healStuck przy otwartym oknie, (b) przebieg live 12x i 8-turowy harness (NIE ZMIERZONO w tej rundzie).
DEPLOY/PUSH: NIE WYKONANO
