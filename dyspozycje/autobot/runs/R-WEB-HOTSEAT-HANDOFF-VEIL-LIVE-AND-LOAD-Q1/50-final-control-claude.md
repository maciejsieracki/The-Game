STATUS: FAIL
DOMAIN: GAME (hot-seat)
TEMAT: R-WEB-HOTSEAT-HANDOFF-VEIL-LIVE-AND-LOAD-Q1
GOAL: (1) zasłona przekazania fotela w całym cyklu hot-seat na żywo (12 przejść), (2) zasłona po wczytaniu zapisu, (3) wyjaśniona przyczyna canEnd=false w T4.2.
ZMIANY/COMMIT: kandydat e8be3d585 (baza 4044c6fc9; `git merge-base --is-ancestor 4044c6fc9 e8be3d585` = TAK). Diff 4044c6fc9..e8be3d585: 4 pliki, +170/-78: 10-operator-claude.md, 30-obrona-claude.md, gra/tools/hotseat-handoff-veil-production-test.cjs (liczba wywołań 3->4), gra/tools/hotseat-veil-load-test.cjs (regex -> AST + samotest). Kod gry: wyłącznie K3 z 4044c6fc9 (main.ts +9 linii w loadGameFromSlot, zgodne z allowlistą). Allowlista zachowana.
TESTY (własne, gra/ po `npm ci --ignore-scripts`, 4 s, 137 MB):
- tsc --noEmit: 1 błąd = znany eventViewport.ts(38,24) TS2488.
- logic-test 213/213 rc0; tech-tree-test 20/0 rc0; research-test rc0; unit-replace-test 21/21 rc0; combat-test rc0.
- hotseat-veil-load-test 9 PASS/0 FAIL; hotseat-handoff-veil-production-test 16/0.
- Własne mutanty main.ts (wywołanie opakowane w niewywoływaną lambdę; wywołanie pod warunkiem martwym): oba wykryte (6 PASS/3 FAIL). Test AST jest dla K3 wystarczający jako kontrakt strukturalny (zarzut 3 obalony przez obronę).
- Tabela hotseat-*-test.cjs (35 plików, limit 120 s, równolegle x4, chrome=/usr/bin/google-chrome): rc0: etap1-ownerid, etap3-akcesory, etap6c-economy-noop, etap6d-diplomacy-engine, etap6d-podetap-a, b-exec, c-migracja, e-source, etap6f-start-migracja, etap7-saveload, handoff-veil-production, human-owners, peace-counter-ui, peace-protection, save-midround-seats, veil-load. rc1: etap6d-podetap-d-exec (45 PASS/1 FAIL), etap6d-podetap-e-exec (ReferenceError nnsEndTurnTreasuryWarningEvent). rc124 (przekroczenie 120 s przy 4 równoległych buildach/Chromium; NIE rozstrzygnięte: 15 plików live/noop, w tym drugi-fotel-tura) -- ta część tabeli nie jest rozstrzygająca.
- Zarzut 6: e-exec NIE jest flaky; jest czerwony stale (ReferenceError w wycinku testu), a diff gra/src względem 4fc11d24f to wyłącznie +9 linii K3 w loadGameFromSlot, więc K3 go nie powoduje (przedistniejący). Raport operatora (flaky) był błędny i nie został skorygowany.
OCENA ZARZUTÓW:
1 (12 przejść live + zrzuty): ZASADNY, NIE NAPRAWIONY. Obrona podała jako przyczynę brak node_modules i 1,5 GB wolnego; w tym środowisku `npm ci --ignore-scripts` w gra/ trwa 4 s i zajmuje 137 MB, wolne było ok. 3,8 GB, a harness live działa z HOTSEAT_CHROME_PATH=/usr/bin/google-chrome (potwierdza operator). Pomiar był wykonalny; brak pomiaru nie jest uzasadniony diagnozą.
2 (przyczyna T4.2, endTurnBlockers): ZASADNY, NIE NAPRAWIONY (bez instrumentacji, bez tabeli).
3 (test K3 tylko regex): NAPRAWIONY przez obronę (AST + 8 mutantów, moje 2 dodatkowe wykryte). Ograniczenie: kontrakt strukturalny, nie wykonanie.
4 (zasłona po wczytaniu live): ZASADNY, NIE NAPRAWIONY (NIE ZMIERZONO).
5 (luka: wczytanie z menu głównego/ten sam fotel bez zasłony): ZASADNY jako luka semantyczna GOAL (2). Obrona słusznie nie zmienia kodu bez decyzji. Pytanie do właściciela (po turnieju C-018, redaguje orkiestrator): czy po wczytaniu zapisu w hot-seat plansza ma być zawsze zasłonięta (także z menu głównego i gdy aktywny fotel ten sam), czy tylko przy zmianie fotela. Założenie obrony (brak zasłony przy tym samym fotelu = zamierzone) NIE jest potwierdzone.
6: ZASADNY, częściowo wyjaśniony przeze mnie (ReferenceError przedistniejący, tabela wyżej).
UZASADNIENIE WERDYKTU: poprawka kodu K3 jest mała, poprawna na lekturze i strzeżona testem strukturalnym, ale GOAL 1 i 3 (pomiar na żywo, przyczyna blokady) oraz potwierdzenie GOAL 2 w runtime pozostały NIE ZMIERZONO z diagnozą środowiskową, którą obaliłem. Dispatch r2 dopuszczał NIE ZMIERZONO tylko gdy live naprawdę niewykonalne.
BLOKADY:
1. Brak pomiaru live 12 przejść + zrzutu zasłony (pomiary/, <= 3 PNG).
2. Brak przyczyny canEnd=false w T4.2 (endTurnBlockers, tabela).
3. Brak testu/pomiaru live zasłony po wczytaniu zapisu w połowie rundy.
4. DECYZJA WŁAŚCICIELA (ABC, po turnieju): zasłona przy wczytaniu z menu głównego / tym samym fotelu.
RUNDY: 2/5 zużyte (r1 FC FAIL, r2 FC FAIL); zostają 3.
NASTĘPNY KROK: r3 Operator (ten sam ID, baza e8be3d585): (a) `cd gra && npm ci --ignore-scripts`; (b) harness live pojedynczo (bez równoległości), HOTSEAT_CHROME_PATH=/usr/bin/google-chrome, przez nohup + odpytywanie, zmierzyć 12 przejść (6 rund x 2 fotele) przy maks. ustawieniach, zrzut zasłony do runs/<ID>/pomiary/; (c) instrumentacja endTurnBlockers w T4.2 + tabela; (d) live: zapis w połowie rundy -> wczytanie -> zasłona widoczna zanim plansza poprzednika; (e) tabela plik|rc z limitem 300 s dla plików live, sekwencyjnie; skorygować diagnozę e-exec (przedistniejący, nie flaky). Równolegle orkiestrator: turniej + pytanie ABC o zarzut 5.
UWAGI-DLA-ORKIESTRATORA: wolne ok. 3,8 GB na / (poniżej progu 4 GB, ale npm ci się mieści). Harness live zapisuje bundle w os.tmpdir() (/tmp/civ-hotseat-drugi-fotel-tura-*); po przerwaniu timeoutem mogły zostać katalogi (część usunęłem własne). Exec-testy chwilowo mutują main.ts i go przywracają; nie uruchamiać równolegle z testem AST na tym samym worktree.
DEPLOY/PUSH: NIE WYKONANO
