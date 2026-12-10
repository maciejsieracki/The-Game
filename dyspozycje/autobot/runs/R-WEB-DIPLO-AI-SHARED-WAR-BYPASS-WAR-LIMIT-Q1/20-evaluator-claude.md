STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-SHARED-WAR-BYPASS-WAR-LIMIT-Q1
GOAL: wspolna wojna AI (Q120=A) poza limitem wojen; zwykle deklaracje pod limitem bez zmian.
ZMIANY-COMMIT: kandydat 7efaa5373 vs baza 12af28608: 3 pliki (10-operator-claude.md, gra/src/game/diplomacy-war-limit.ts, gra/src/main.ts). Allowlista OK. Logika: nowy TypWojny 'wspolna' (parseTypWojny zachowuje, countWarsOfType liczy tylko dokladny typ), declareSharedWarOnX bez warLimitAllowsDeclaration i z tagiem 'wspolna'.
TESTY (odtworzone przez Evaluatora; npm ci --ignore-scripts w worktree; kandydat 7efaa5373):
- tsc --noEmit: tylko znany blad eventViewport.ts(38,24).
- logic 213/213, tech-tree 20/0, research 33/33, unit-replace 21/21, combat 6/6, diplomacy 149/0, ai-test 297/0.
- diplomacy-war-limit-unit 57/0, -analyze 17/0, war-limit-truce-count 19/0, diplo-shared-war-* (engine, r4, offer-wiring, channels, request, request-wiring, wiring-ast, proposal) zielone, era-war-ally-protects-target 38/0.
- war-limit-ai-natural-test 14/1 ("bramka sojusznika dostaje pendingPrincipal") — PRZEDISTNIEJACY, identyczny wynik na bazie 12af28608.
MUTACJA WLASNA: przywrocenie bazowych main.ts + diplomacy-war-limit.ts (cofniecie calej poprawki) nie czerwieni ZADNEGO testu: war-limit-unit 57/0, truce-count 19/0, shared-war engine 36/0, r4 43/0, offer-wiring 10/0, proposal zielony, player-wiring-ast 13/0, alliance-war-wiring-ast 23/0. Dowod: poprawka nie jest pokryta zadnym testem.
BLOKADY/NIE ZMIERZONO: K1 (pomiar strony limitu), K2 (test czerwony), K4 (mutacje, save-roundtrip), K6 (pomiar 6 partii AUTO baza vs kandydat) — nie wykonane przez Operatora; K6 NIE ZMIERZONO tez przez Evaluatora (poza zakresem oceny).
ZARZUTY:
1. Brak testu czerwony->zielony (K2) i testow mutacyjnych (K4): zmiana w main.ts:14636-14642 i diplomacy-war-limit.ts:16-33 bez zadnego testu; cofniecie calej poprawki zostawia wszystkie testy zielone.
2. Brak K6: zero pomiaru wspolnych wojen / sojuszy AI<->AI / kaskady wojen AI<->AI (baza vs kandydat). Brak dowodu osiagniecia GOAL; usuniecie bramki dla obu stron bez zadnego limitu moze dac kaskade (NIE ZMIERZONO).
3. Brak testu save-roundtrip tagu 'wspolna' (K4); parseTypWojny zachowuje 'wspolna' wg czytania kodu, niezmierzone.
4. Luka GOAL: applyAllianceObligationsOnWar(b, x) w declareSharedWarOnX (main.ts ok. 14638) wola z domyslnym typem 'naturalna' (main.ts:27078, bramka l.27094) — sojusznicy wciagnieci wspolna wojna dostaja wojny 'naturalna', licza sie do limitu i sa nim blokowani; wojna wspolna wciaz zajmuje miejsce w limicie sojusznikow wbrew GOAL. Operator odnotowal, nie rozstrzygnal.
5. Raport operatora STATUS BLOCK: brak wykonanych bramek (Operator uznal npm ci --ignore-scripts za zakazane, a dispatch go dopuszcza). Kandydat nie spelnia kryteriow konca (K1, K2, K4, K5, K6).
UWAGI-DLA-ORKIESTRATORA: kod kandydata jest minimalny i bramki referencyjne przechodza — nadaje sie jako baza r3; wymaga testow (red->green, mutacje obu kierunkow, save-roundtrip), rozstrzygniecia zarzutu 4 oraz pomiaru K6 na maksimum (Trudny, 8 cywilizacji, 60 tur x 4242/7/1337/123, 100 tur x 4242/7). Wpisac jawnie w dodatku, ze npm ci --ignore-scripts jest dozwolone.
RUNDY: ocena rundy 2/5.
NASTEPNY KROK: Obrona/FC; zarzuty 1-5.
DEPLOY-PUSH: NIE WYKONANO
