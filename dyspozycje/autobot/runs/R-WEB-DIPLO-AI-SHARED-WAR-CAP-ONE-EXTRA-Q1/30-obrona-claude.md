STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-SHARED-WAR-CAP-ONE-EXTRA-Q1
GOAL: sufit jednej wspolnej wojny ('wspolna') na komputer AI (Q124=C); obrona po zarzutach FC r1 (kandydat 28693bbda, raport Evaluatora b62845b83).
ZMIANY-COMMIT: baza kodu 62bbb66d1; obrona na 28693bbda. Commit 5f9002955 (gra/src/main.ts, gra/tools/diplo-shared-war-cap-test.cjs) + ten raport. Brak zmian poza allowlista. Stała sufitu i sharedWarCapAllows bez zmian (z kandydata).

ODPOWIEDZI NA ZARZUTY
Z1 (test tylko funkcji pomocniczej; M1/M2 przechodziły): PRZYJMUJĘ. Dodano warstwę B (dopasowanie tekstowe main.ts, 5 asercji): liczenie wojen komputera B typu 'wspolna' ze statusem 'wojna'; sufit (sharedWarCapAllows) PRZED breakTreatiesOnWar; odmowa zwraca false; licznik odmowy; runAiAiSharedWarProposals pomija parę przy false; zawarta wojna zapisuje typ 'wspolna'. Mutacje na kopii main.ts (każda daje 1 FAIL): M1 usunięcie sufitu (if (false)), M2 liczenie 'naturalna' zamiast 'wspolna', M3 usunięcie warunku status==='wojna', M4 usunięcie inkrementacji licznika. OGRANICZENIE: warstwa B to dopasowanie tekstu, nie wykonanie silnika; main.ts nie da się załadować headless.
Z2 (brak red-przed-zielonym; brak scenariusza silnikowego; brak zwolnienia sufitu): PRZYJMUJĘ, CZĘŚCIOWO. Red na bazie 62bbb66d1: test uruchomiony z plikami bazowymi (main.ts i diplomacy-war-limit.ts z 62bbb66d1, podmienione przez CAP_MAIN_TS/CAP_LIMIT_TS): 7 pass / 4 fail (brak sharedWarCapAllows i okablowania). Scenariusz silnikowy (B z jedną wspólną wojną nie dołącza do drugiej; z zerową dołącza) NIE WYKONANO: wymaga uruchomienia declareSharedWarOnX w środowisku silnika (main.ts, DOM/Pixi) — brak takiej ścieżki headless. Zwolnienie sufitu po zakończeniu wojny: pokryte tylko warunkiem status==='wojna' (B1 + M3), bez testu silnikowego.
Z3 (brak osobnego licznika sw_* ): PRZYJMUJĘ, ZROBIONE. Licznik sharedWarCapRefusalsLacznie (let, w zakresie declareSharedWarOnX) inkrementowany przy odmowie sufitu; wystawiony w aiAiAllianceMeasureState jako pole odmowySufituWspolnej (klucz pomiaru sw_declare=sufit_wspolnej). Typ sprawdzony tsc --noEmit --ignoreDeprecations 6.0: brak błędów w liniach 14630–14660 i 26850–26860 (łącznie 187 błędów środowiskowych w całym projekcie, nie od tej zmiany; m.in. brak modułu 'three' i eventViewport.ts). Licznik jest skumulowany w pamięci jak pozostałe liczniki toru sojuszy (nie zapisywany w zapisie gry). Licznik liczy próby odmowy, nie unikalne pary.
Z4 (brak testu zapisu typu 'wspolna'): PRZYJMUJĘ, ZROBIONE. Test C1 (serializer rzeczywisty save.ts, esbuild): wpis diplomacyPairMeta z typWojny 'wspolna' przeżywa serializeGame/deserializeGame. C2: 'naturalna' i 'epoki' nie zmieniają typu przy wczytaniu. Obie PASS na kandydacie.
Z5 (pomiar K4 niewykonany, maksimum niezidentyfikowane): PRZYJMUJĘ. MAKSIMUM ZIDENTYFIKOWANE: poziom 'dyplomacja wojen' = 'trudna' (gra/src/ui/newGameFlow.ts ~2130: indeks 2 = 'trudna', opis „kary ×3, bonusy ÷3”); domyślny i używany w poprzedniej serii = 'latwa' (newGameFlow.ts:311) — poprzednia seria NIE była na maksimum. POMIAR 12 partii (ziarna 4242, 7 × 100 tur; 4242, 7, 1337, 123 × 60 tur; baza 12af28608 vs kandydat; ALLYDIAG; max 2 kanały Chromium) NIE ZMIERZONO w tej rundzie: wymaga wielu długich przebiegów przeglądarkowych (nohup, kolejne odpytania logu), których nie uruchomiono w tej obronie. Brak dowodu liczbowego celu Q124=C (do ok. 6 par AI↔AI naraz z 28).
Z6 (założenie o stronie atakowanej X i symetrii meta pary): PRZYJMUJĘ JAKO ZAŁOŻENIE (zapisane). (a) Meta pary 'wspolna' jest symetryczna (getDiploPairMeta(b,o) = getDiploPairMeta(o,b)); licznik komputera B liczy wojny 'wspolna' niezależnie od tego, czy B był atakującym, czy atakowanym w tej wojnie. (b) Strona atakowana X NIE ma dodatkowej bramki w tej rundzie: warLimitAllows dla 'wspolna' zwraca true; X może być atakowany przez kolejnego komputera, nawet gdy już ma wspólną wojnę. (c) Gdy X sam przyłącza się do innej wspólnej wojny, jego wcześniejsza wspólna wojna wlicza się do sufitu (zgodnie z GOAL (1)). Założenie (b) to świadome nie-zaostrzenie ponad cel (GOAL (2)).

ZMIANY W PLIKACH
- gra/src/main.ts: let sharedWarCapRefusalsLacznie (przed declareSharedWarOnX); inkrementacja przy odmowie sufitu; pole odmowySufituWspolnej w aiAiAllianceMeasureState. Logika sufitu bez zmian względem kandydata.
- gra/tools/diplo-shared-war-cap-test.cjs: warstwy A/B/C (24 asercje), nadpisanie ścieżek przez CAP_LIMIT_TS / CAP_MAIN_TS do testu czerwony-przed.

TESTY
- node tools/diplo-shared-war-cap-test.cjs (kandydat + obrona): 24 pass / 0 fail.
- Czerwony na bazie 62bbb66d1 (CAP_LIMIT_TS, CAP_MAIN_TS z bazy): 7 pass / 4 fail.
- Mutacje (CAP_MAIN_TS na kopiach main.ts): M1 usun sufit: 1 FAIL; M2 liczenie naturalna: 1 FAIL; M3 bez statusu wojna: 1 FAIL; M4 bez licznika: 1 FAIL.
- diplomacy-war-limit-unit-test 57/0; diplo-shared-war-limit-exempt-test 26/0; diplo-shared-war-engine-test 36/0; alliance-war-call-saveload-test 7/0; diplo-shared-war-proposal-test WSZYSTKO ZIELONE.
- tsc --noEmit --ignoreDeprecations 6.0: bez błędów w zmienionych liniach (patrz Z3).
- NIE ZMIERZONO: scenariusz silnikowy (Z2), pomiar K4 (Z5), testy ALLY1A/ALLY1B/ALLY1D/ALLYEPOCH/war-limit-truce-count/ai-test/diplomacy-test pełne (nie uruchamiane w tej rundzie; przedistniejący czerwony war-limit-ai-natural-test nie ruszany).

BLOKADY
- Scenariusz silnikowy B (Z2) i zwolnienie sufitu po wojnie jako test silnikowy: brak ścieżki headless do main.ts.
- Pomiar K4 na maksimum (trudna) 12 partii: NIE ZMIERZONO; cel Q124=C niedowiedziony liczbowo.
- Tabela pomiaru (wspólne wojny zawarte, sojusze AI↔AI maks., wojny AI↔AI pary naraz) bez danych.

RUNDY: 2/5 (runda 1: 10-operator-claude.md; ta runda: obrona)
NASTĘPNY KROK: Evaluator/FC: ocenić warstwę B (dopasowanie tekstowe) i założenia Z6; pomiar K4 na 'trudna' jako osobny krok przed FC lub jawna decyzja o zakresie.
UWAGI-DLA-ORKIESTRATORA: (1) poprzednia seria pomiarów (ALLYDIAG/K6) była na 'latwa' — nie maksimum; wymaga ponownego pomiaru. (2) npm ci --ignore-scripts wykonane w worktree (gra/node_modules, niesledzone). (3) tsc w tym środowisku zgłasza 187 przedistniejących błędów (m.in. brak modułu three); porównanie tylko na zmienionych liniach. (4) Git guard odrzucał złożone polecenia z przekierowaniem; wykonano je rozbite.
DEPLOY/PUSH: NIE WYKONANO
