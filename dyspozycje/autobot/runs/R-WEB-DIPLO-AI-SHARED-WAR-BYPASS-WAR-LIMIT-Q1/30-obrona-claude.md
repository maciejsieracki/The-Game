STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-SHARED-WAR-BYPASS-WAR-LIMIT-Q1
GOAL: Przyłączenie się komputera do wspólnej wojny (Q120=A) nie podlega limitowi wojen (przyłączający się i atakowany) i nie zajmuje miejsca w limicie późniejszych wojen z własnej inicjatywy. Zwykłe deklaracje wojen pod limitem bez zmian.
ZMIANY/COMMIT: baza origin/main 12af286086543d03a22202a9352ae11223c0d8c1; kandydat wejściowy 7efaa5373417bd8002f709cf768a47a3db825620 (Operator r1); commit obrony: patrz pole sha w StructuredOutput (ścieżki: gra/src/game/diplomacy-war-limit.ts, gra/src/main.ts, gra/tools/diplo-shared-war-limit-exempt-test.cjs, runs/.../30-obrona-claude.md).
  - gra/src/game/diplomacy-war-limit.ts: warLimitAllows zwraca true dla typu 'wspolna' (wcześniej typ 'wspolna' był liczony jak 'naturalna' przy bramce).
  - gra/src/main.ts: declareSharedWarOnX wywołuje applyAllianceObligationsOnWar(b, x, 'wspolna') (sojusznicy wciągnięci wspólną wojną dostają typ 'wspolna', nie 'naturalna').
  - gra/tools/diplo-shared-war-limit-exempt-test.cjs: nowy test (25 sprawdzeń).

ODPOWIEDZI NA ZARZUTY:
1. Brak testu czerwony->zielony (K2) i mutacji (K4): PRZYJMUJĘ. Dodano gra/tools/diplo-shared-war-limit-exempt-test.cjs.
   - Baza 12af28608 (kopia źródeł w katalogu scratch): 17 pass / 8 fail (czerwony). Fail: parse 'wspolna', 'wspolna' po stronie atakującego, roundtrip meta, collectWarTypes, liczenie naturalnych, brak bramki w declareSharedWarOnX, sojusznicy typu 'wspolna', tag pary 'wspolna'.
   - Kandydat (ta poprawka): 25 pass / 0 fail.
   - Mutacje na kopii kandydata (każda wykryta):
     M1 przywrócona bramka warLimitAllowsDeclaration w declareSharedWarOnX -> 24/1 FAIL.
     M2 usunięty wyjątek 'wspolna' w warLimitAllows -> 24/1 FAIL.
     M3 'wspolna' liczona jako 'naturalna' w countWarsOfType -> 20/5 FAIL.
     M4 'naturalna' zawsze dozwolona -> 22/3 FAIL (zwykłe deklaracje pod limitem zablokowane w testach).
2. Brak pomiaru K6 (liczba wojen wspólnych, sojuszy AI<->AI, kaskada, tempo tury): PRZYJMUJĘ, NIE ZMIERZONO. Pomiar 6 partii AUTO (Trudny, 8 cywilizacji, 60 tur, ziarna 4242/7/1337/123; 100 tur 4242/7) wymaga zbudowanej gry i live harnessu; w tej rundzie nie uruchomiono (brak gra/node_modules, patrz pkt 5). Kaskada wojen AI<->AI po zmianie NIE ZBADANA. To jest główne otwarte ryzyko tej poprawki.
3. Brak testu save-roundtrip dla tagu 'wspolna': PRZYJMUJĘ CZĘŚCIOWO. Test 'meta roundtrip' przechodzi JSON.parse(JSON.stringify(...)) na obiekcie z withWarTyp(...,'wspolna') i getWarTypFromMeta zwraca 'wspolna'. Serializacja pary w main.ts (ok. l. 33245, pairMeta: JSON.parse(JSON.stringify(m))) kopiuje cały obiekt, więc pole przeżywa zapis. Nie testowano pełnego zapisu i wczytania gry (NIE ZMIERZONO w przeglądarce).
4. Sojusznicy wciągnięci wspólną wojną dostają 'naturalna' i blokują się limitem: PRZYJMUJĘ i NAPRAWIONO. declareSharedWarOnX przekazuje teraz 'wspolna' do applyAllianceObligationsOnWar, a warLimitAllows przepuszcza 'wspolna'. Konsekwencja GRY (do decyzji orkiestratora): sojusznicy wciągnięci wspólną wojną też nie są blokowani limitem i ich wojna nie zajmuje miejsca w limicie naturalnych. Uznałem to za wynik Q120=A (przyłączenie do wspólnej wojny), ale to rozszerzenie zakresu względem literalnego GOAL (który mówi o przyłączającym się B i atakowanym X). Jeśli właściciel chce, by sojusznicy byli limitowani, trzeba wrócić do 'naturalna' dla applyAllianceObligationsOnWar i usunąć tę zmianę. Wtedy test pkt 7 (sojusznicy z typem 'wspolna') trzeba zmienić.
5. STATUS BLOCK (npm ci zakazane): ODRZUCAM. Dispatch (00-dispatch.md, sekcja ZAKAZY) wprost zabrania "npm ci --ignore-scripts". Operator poprawnie nie uruchomił npm ci. Evaluator uruchomił je wbrew dispatchowi. Nie wprowadzam tego wyjątku bez decyzji orkiestratora. Skutek: w worktree nie ma gra/node_modules ani esbuild, więc istniejące testy war-limit-* (esbuild) i logic-test/tsc z dispatchu NIE WYKONANE. Zamiast tego nowy test korzysta z kompilatora TypeScript (transpileModule) i działa bez node_modules: NODE_PATH=/opt/node22/lib/node_modules node tools/diplo-shared-war-limit-exempt-test.cjs.
   Dodatkowo: global tsc (--ignoreConfig, bundler, skipLibCheck, strict) dla src/game/diplomacy-war-limit.ts: brak błędów w tym module. Błędy są tylko w src/render/* (brak modułu 'three', brak node_modules) i nie dotyczą zmienionych plików. main.ts NIE przeszedł osobnego tsc (zależności całej gry nieobecne); zmiana w main.ts to jedna linia wywołania z literałem 'wspolna' zgodnym z typem TypWojny.

TESTY:
- Nowy test, kandydat: 25 pass / 0 fail (node tools/diplo-shared-war-limit-exempt-test.cjs, z NODE_PATH=/opt/node22/lib/node_modules).
- Nowy test, baza 12af28608: 17 pass / 8 fail (czerwony, K2).
- Mutacje M1–M4: wszystkie wykryte (patrz pkt 1).
- Global tsc na diplomacy-war-limit.ts: 0 błędów w zmienionym module.
- git diff --check: wykonane przed commitem (patrz sekcja DEPLOY/PUSH).
- Logic-test, tech-tree, research, unit-replace, combat, diplomacy 149/0, ai-test 297/0, war-limit-unit/truce-count/ai-natural, ALLY1A/1B/1D/EPOCH: NIE WYKONANO (brak gra/node_modules i esbuild; npm ci zakazane w dispatchu).
- K6 pomiar 6+2 partii AUTO: NIE ZMIERZONO.
- save.ts pełny roundtrip w grze: NIE ZMIERZONO.

BLOKADY:
(1) Brak gra/node_modules w worktree (npm ci --ignore-scripts zakazane w dispatchu). Orkiestrator musi zdecydować, czy dostarczyć środowisko, a wtedy uruchomić istniejące testy war-limit-* i bramki z dispatchu.
(2) K6 (pomiar w grze): NIE ZMIERZONO. Nie wiadomo, czy usunięcie bramki po obu stronach dla wspólnej wojny nie wywoła kaskady wojen AI<->AI. Bez pomiaru wynik nie spełnia kryteriów końca ALLYLIMIT.
(3) Decyzja gry (pkt 4): czy sojusznicy wciągnięci wspólną wojną mają być wolni od limitu. Zmiana wpływa na mechanikę, więc to pytanie do orkiestratora/właściciela, a nie decyzja Operatora.
(4) Konflikt z tematem na main.ts (ok. l. 14634, declareSharedWarOnX) — uwaga z dispatchu, bez zmian w tej rundzie.

RUNDY: 3/5 (r1 Operator BLOCK bez kodu; r2 Operator BLOCK z K1-K3 w worktree; obrona r1 = ta runda, zarzuty 1-5).

NASTĘPNY KROK: (a) orkiestrator decyduje o środowisku gra/node_modules (npm ci --ignore-scripts w worktree albo dostarczenie) i uruchamia Evaluator na pełnym zestawie bramek; (b) pomiar K6 na maksymalnym poziomie (Trudny, dyplomacja trudna, 8 cywilizacji, 60 tur x 4242/7/1337/123; 100 tur x 4242/7), baza 12af28608 vs kandydat, z liczbami z surowego wyjścia; (c) decyzja gry z pkt 4.

ZAŁOŻENIA:
- Maksymalny poziom dla testu: test działa na logice modułu i na źródle main.ts, bez zależności od poziomu trudności. Dla pomiaru K6 maksimum to Trudny (wg dispatchu).

DEPLOY/PUSH: NIE WYKONANO
