STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-AI-SHARED-WAR-BYPASS-WAR-LIMIT-Q1
GOAL: Przyłączenie się komputera do wspólnej wojny (Q120=A) nie podlega limitowi wojen (przyłączający się i atakowany) i nie zajmuje miejsca w limicie późniejszych wojen z własnej inicjatywy. Zwykłe deklaracje wojen pod limitem bez zmian.
ZMIANY/COMMIT: baza 12af28608 (origin/main, przodek kandydata); kandydat wejściowy 2e80dbfac (obrona r1 Operatora). Commit obrony r2: patrz pole sha w StructuredOutput.
  - gra/src/main.ts (declareSharedWarOnX): usunięta bramka warLimitAllowsDeclaration; applyAllianceObligationsOnWar(b, x) wraca do domyślnego typu 'naturalna' (jak w bazie). Para B-X tagowana 'wspolna'. ZMIANA r2: cofnięte rozszerzenie na sojuszników (zarzut 2).
  - gra/src/game/diplomacy-war-limit.ts: TypWojny + 'wspolna'; parseTypWojny zachowuje 'wspolna'; warLimitAllows zwraca true dla 'wspolna' (po obu stronach); komentarz doprecyzowany do przyłączającego się (ZMIANA r2).
  - gra/tools/diplo-shared-war-limit-exempt-test.cjs: test 26 sprawdzeń (+1 w r2: sojusznicy bez typu 'wspolna').
  - dyspozycje/autobot/runs/R-WEB-DIPLO-AI-SHARED-WAR-BYPASS-WAR-LIMIT-Q1/30-obrona-claude.md (ten plik).

ODPOWIEDZI NA ZARZUTY:
1. Brak pomiaru K6 (6 partii AUTO, baza vs kandydat; sojusze AI-AI, wspólne wojny, kaskada, tempo tury): PRZYJMUJĘ. NIE ZMIERZONO w tej rundzie. Harness (ai-ai-alliance-measure-run.cjs + analyze) istnieje i wymaga bundla budowanego poza repo oraz live Playwright (kilkadziesiąt minut na partię). Nie uruchomiłem go w tej rundzie, więc kryterium K6 pozostaje otwarte. Wynik tego tematu nie jest dowodem braku kaskady. Orkiestrator musi zaplanować pomiar (maksimum: Trudny, 8 cywilizacji, 60 tur ziarna 4242/7/1337/123; 100 tur 4242/7) i uruchomić go przed READY_FOR_DEPLOY.
2. Rozszerzenie zakresu (sojusznicy wciągnięci wspólną wojną dostają typ 'wspolna'): PRZYJMUJĘ i COFAM. Sojusznicy wracają do typu 'naturalna' (stan bazy). Teraz zakres jest zgodny z GOAL: wolne od limitu są tylko przyłączający się i atakowany. Czy sojusznicy mają być wolni od limitu, to decyzja gry dla właściciela (pytanie ABC), a nie Operatora. Dowód: gra/src/main.ts, declareSharedWarOnX, wywołanie applyAllianceObligationsOnWar(b, x) bez trzeciego argumentu; test sekcja 7 sprawdza brak 'wspolna' dla sojuszników (wynik 26/0).
3. Test pkt 7 sprawdza tylko tekst źródła (includes): PRZYJMUJĘ. Test wykonawczy declareSharedWarOnX wymagałby bootu main.ts (cała gra), NIE ZMIERZONO. Test sprawdza teraz dokładną sygnaturę wywołań (z bramką / bez bramki, typ sojuszników, tag pary). Pozostałe sekcje 1-6 wykonują prawdziwy kod modułu diplomacy-war-limit.ts (transpilacja TS, bez mocków).
4. war-limit-ai-natural-test czerwony 14/1 ('bramka sojusznika dostaje pendingPrincipal'): PRZYJMUJĘ jako fakt, ODRZUCAM jako regresję tej zmiany. Dowód: ten sam wynik 14/1 na bazie 12af28608 (wg Evaluatora, ten sam test); po cofnięciu zmiany dla sojuszników test nadal daje 14/1 (uruchomione w tej rundzie, gra/tools/war-limit-ai-natural-test.cjs). Fail przedistniejący, nie naprawiany w tym temacie (poza zakresem). Opisany w BLOKADACH jako dług do osobnego tematu.
5. Rozbieżność BAZA = KANDYDAT = 2e80dbfac (pusty diff): PRZYJMUJĘ wyjaśnienie. Pole BAZA w dispatchu było błędne (wskazywało kandydat, nie bazę). Prawdziwa baza to 12af28608 (przodek origin/main, sprawdzone git merge-base). Diff względem 12af28608 obejmuje 5 plików, wszystkie w allowliście, zgodnie z oceną Evaluatora. Diff obrony r2 pokazuje się przez git diff 2e80dbfac..<sha obrony>.

TESTY (uruchomione w tej rundzie, worktree na commicie 2e80dbfac + zmiany r2):
- node tools/diplo-shared-war-limit-exempt-test.cjs (NODE_PATH=/opt/node22/lib/node_modules): 26 pass / 0 fail.
- node tools/war-limit-unit-test.cjs: limit suite OK; mutants detected 4/4 + wiring 4/4.
- node tools/war-limit-truce-count-test.cjs: 19 pass / 0 fail.
- node tools/ai-ai-alliance-limit-audit.cjs: M5 WYKRYTY.
- node tools/ai-ai-alliance-proposal-exec-test.cjs: WSZYSTKO ZIELONE.
- node tools/war-limit-ai-natural-test.cjs: PASS 14 / FAIL 1 (przedistniejący, zob. pkt 4).
- git diff --check: rc=0.
- K6 pomiar 6+2 partii AUTO: NIE ZMIERZONO.
- Pełny roundtrip zapisu w grze: NIE ZMIERZONO.
- Test wykonawczy declareSharedWarOnX: NIE ZMIERZONO (wymaga bootu gry).

BLOKADY:
(1) K6 (pomiar w grze) NIE ZMIERZONO: otwarte ryzyko kaskady wojen AI-AI. Kryterium K6 nie spełnione.
(2) Decyzja gry: czy sojusznicy wciągnięci wspólną wojną mają być wolni od limitu (obecnie NIE, zgodnie z GOAL). Pytanie ABC do właściciela.
(3) Dług przedistniejący: war-limit-ai-natural-test 14/1 (bramka sojusznika, pendingPrincipal) — poza tym tematem.
(4) Test wiringu main.ts jest tekstowy (pkt 3).

RUNDY: 4/5 (r1 Operator BLOCK bez kodu; r2 Operator BLOCK z K1-K3; obrona r1 = zarzuty 1-5 z poprzedniej rundy; obrona r2 = ta runda, wprowadzona zmiana pkt 2).

NASTĘPNY KROK: (a) orkiestrator: pomiar K6 (harness ai-ai-alliance-measure-run.cjs, baza 12af28608 vs kandydat, maksimum) z liczbami z surowego wyjścia analizatora; (b) pytanie ABC o sojuszników wspólnej wojny (wolni od limitu czy nie) — zgodnie z obecnym kodem: nie; (c) Evaluator na commicie obrony r2.

DEPLOY/PUSH: NIE WYKONANO
