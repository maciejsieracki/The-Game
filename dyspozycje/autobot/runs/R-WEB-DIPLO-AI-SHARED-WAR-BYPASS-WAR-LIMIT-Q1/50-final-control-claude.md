STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-SHARED-WAR-BYPASS-WAR-LIMIT-Q1
GOAL: przyłączenie się komputera do wspólnej wojny (Q120=A) nie podlega limitowi wojen i nie zajmuje miejsca w limicie późniejszych wojen naturalnych; zwykłe deklaracje bez zmian.
ZMIANY/COMMIT: kandydat 62bbb66d1aeb369ffad6f65af6d7da601bd59da3. Zadanie podało BAZA=2e80dbfac; rzeczywista baza pracy = 12af28608 (origin/main przy dispatchu). Łańcuch commitów (git log): 62bbb66d1 -> 2e80dbfac -> 7efaa5373 -> 12af28608; 2e80dbfac jest więc w historii kandydata (polecenie merge-base --is-ancestor zablokował strażnik worktree, sprawdzono listą commitów). git diff --stat 12af28608..62bbb66d1: 5 plików (main.ts, diplomacy-war-limit.ts, nowy diplo-shared-war-limit-exempt-test.cjs, 2 raporty runs/) - wszystko w allowliście; brak zmian w data/ i save.ts.
 Zmiana: TypWojny += 'wspolna'; parseTypWojny zachowuje 'wspolna'; warLimitAllows zwraca true dla 'wspolna'; declareSharedWarOnX nie woła warLimitAllowsDeclaration i taguje parę 'wspolna'; applyAllianceObligationsOnWar zostaje na domyślnym 'naturalna' (zakres zgodny z GOAL, zarzut 2 naprawiony w obronie r4). Pozostałe wywołania warLimitAllowsDeclaration/warLimitPermits (main.ts 12806, 14857, 47123, 48272, 48326) nadal 'naturalna' - zwykłe deklaracje bez zmian.
TESTY (własne, na 62bbb66d1, z surowego wyjścia):
 - tsc --noEmit: jedyny błąd = znany eventViewport.ts(38,24) TS2488.
 - logic-test 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; diplomacy-test 149/0; ai-test 297/0.
 - diplo-shared-war-limit-exempt-test 26/0; diplomacy-war-limit-unit-test 57/0; war-limit-truce-count 19/0; ai-ai-alliance-proposal-exec-test zielony (mutanty M3-M5 wykryte).
 - war-limit-ai-natural-test: PASS 14 / FAIL 1 ("bramka sojusznika dostaje pendingPrincipal"); IDENTYCZNY wynik na bazie 12af28608 (uruchomione osobno) = przedistniejący, nie regresja.
 - git diff --check: NIE POWTÓRZONO przez FC (polecenie zablokowane przez strażnik worktree); obrona podaje rc=0.
 NIE ZMIERZONO: K6 (6 partii AUTO baza vs kandydat: wspólne wojny, sojusze AI-AI, wojny naraz/kaskada, tempo tury); test wykonawczy declareSharedWarOnX (sekcja 7 testu sprawdza tekst źródła); pełny roundtrip zapisu.
OCENA ZARZUTÓW (bez etykiet ról):
 1 K6 brak pomiaru: ZASADNY, nie błąd kodu; kryterium dispatchu otwarte, nie zmienia oceny kodu, ale BLOKUJE READY_FOR_DEPLOY. Ryzyko kaskady realne (wspólna wojna omija limit po obu stronach), ograniczone bramkami R1/R2/zaufanie.
 2 rozszerzenie zakresu o sojuszników: ZASADNY, naprawiony (cofnięte do 'naturalna'); potwierdzone w kodzie. Czy sojusznicy mają być zwolnieni = decyzja właściciela (ABC), poza tematem.
 3 test tylko tekstowy: ZASADNY jako luka pokrycia; logika limitu (warLimitAllows/parseTypWojny) pokryta wykonawczo testem jednostkowym i mutantami, wiring tylko tekstowo. Uwaga, nie FAIL.
 4 war-limit-ai-natural 14/1: potwierdzone jako przedistniejące (ten sam wynik na bazie); dług poza tematem.
 5 BAZA=KANDYDAT w dispatchu: wyjaśnione, baza 12af28608.
BLOKADY: (1) K6 otwarte - wymagany przed READY_FOR_DEPLOY, na maksimum ustawień (Trudny, dyplomacja trudna, 8 cywilizacji; 60 tur x ziarna 4242/7/1337/123, 100 tur x 4242/7); (2) przedistniejący czerwony war-limit-ai-natural-test (dług); (3) brak testu wykonawczego declareSharedWarOnX.
RUNDY: FC r1 (obrona r4 zużyta wcześniej; limit 5).
NASTĘPNY KROK: orkiestrator planuje pomiar K6 (baza 12af28608 vs 62bbb66d1) i dopiero po nim integruje; opcjonalnie temat długu: test wykonawczy declareSharedWarOnX i war-limit-ai-natural.
UWAGI-DLA-ORKIESTRATORA: node_modules w worktree FC zainstalowano npm ci --ignore-scripts (bez zmian repo). Strażnik worktree odrzuca złożone polecenia git (is-ancestor, diff --check w łańcuchach) - używać prostych.
DEPLOY/PUSH: NIE WYKONANO
