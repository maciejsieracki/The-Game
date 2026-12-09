# R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1 — Operator, OBRONA r4/5 (Haiku)

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1
GOAL: odpowiedzieć na 3 zarzuty FC r4 (raport Evaluatora 1814a49a2): (1) T5 wastedInf == 0, (2) battle-collision-arbitration ziarno 1, (3) pełny zestaw battle-* baza vs kandydat.
ZMIANY/COMMIT: ZERO zmian w gra/src i gra/data i gra/tools. Ten raport jest jedynym commitowanym plikiem. Kandydat 314766aa6 bez zmian kodu.
TESTY: patrz sekcja 2 (pomiar powtórzony na kandydacie, surowe wyniki).
BLOKADY: zarzut 2 jest potwierdzony i NIE naprawiony w tej rundzie (przyczyna niezdiagnozowana). Zarzut 3 NIE domknięty (brak czasu i miejsca na dysku). Zarzut 1 — patrz sekcja 1.
RUNDY: 4/5 (obrona); ostatni werdykt FC: FAIL (zarzuty 1-3 z 1814a49a2).
NASTĘPNY KROK: decyzja orkiestratora: (a) kolejna runda Operatora na zarzut 2 (ping-pong jednostek ustępujących) i na zarzut 3 pełny przebieg bazy, albo (b) zamknięcie tematu z wynikiem BLOCK i przekazaniem zarzutów 2-3 jako osobnego tematu.
DEPLOY/PUSH: NIE WYKONANO

## 1. Odpowiedź na zarzuty

### Zarzut 1 — T5 wastedInf (battle-pursuit-move-behavior-test)
Odpowiedź: PRZYJMUJĘ, że asercja `== 0` NIE została przywrócona i kod NIE został zmieniony. Limit 3% zostaje (dispatch r4 pkt 2 dopuszcza limit TYLKO przy legalnej, opisanej przyczynie).
- Przyczyna (a), seed 1 r12: Łucznik bez pocisków (regułą 1A cofa się i trzyma) — legalne; ta sama klasa występuje na bazie (ziarno 4, komentarz testu).
- Przyczyna (b), seed 3 r15: Hastati, plan 4 kroki, po arbitrażu 1 krok (kolizja z zaakceptowanym planem sojusznika tej samej fali). Ta przyczyna jest NOWYM zachowaniem wynikającym z arbitrażu piechoty (Hastati). Na bazie 17743c20e ten przypadek na tych ziarnach NIE występował (baza: wastedInf == 0). Uznanie jej za legalną jest oceną Operatora, NIE dowodem — orkiestrator decyduje.
- Komentarz z przyczynami jest w `gra/tools/battle-pursuit-move-behavior-test.cjs` ok. l. 188-197 (potwierdzone odczytem pliku).
- Nie uruchamiałem ponownie T5 w tej rundzie (brak czasu/dysku); wyniki z r4 (2/100 = 2%, limit 3) są cytowane z raportu r4, nie zweryfikowane tu.

### Zarzut 2 — battle-collision-arbitration-test, ziarno 1 — POTWIERDZONE
Odpowiedź: PRZYJMUJĘ, że zarzut jest prawdziwy. Powtórzenie na kandydacie 314766aa6 (świeży node_modules: `npm ci --ignore-scripts`):

Komenda: `cd gra && BCA_PART=live BCA_SEEDS=1 node tools/battle-collision-arbitration-test.cjs` (log: /tmp/wf_r4/coll-cand-s1.log)

Surowy wynik seed 1:
- `seed 1 {"path":7,"infVsRng":0,"rngVsInf":0,"same":7,"sameBad":0,"swaps":0,"pingpong":2,"pingpongAll":4,"yielders":5,"digest":"a2e7b15dc521bc0ec1d4dbe55f661568","rounds":29,"winner":"atakujacy"}`
- `BASE (bez arbitrazu) pingpong jednostek ustepujacych 1, wszystkich 4; z arbitrazem 2/4`
- `FAIL seed 1: arbitraz nie zwieksza ping-ponga A->B->A w 30 rundach (z arbitrazem 2/4 <= baza 1/4)`
- `WYNIK: 3 ok, 2 FAIL`

Dwa FAIL-e: pierwszy = ten zarzut (ping-pong jednostek ustępujących 2 > 1; łączny ping-pong 4 = 4). Drugi FAIL ("ZMIERZONO lacznie 0 > 0 na ziarnach 1") wynika z tego, że uruchomiłem tylko ziarno 1: na ziarnie 1 nie ma ani jednej kolizji łucznik->piechota (ZMIERZONO 0), więc asercja realności scenariusza jest liczona po wszystkich ziarnach (1,2,3) i tylko ziarno 1 nie wystarcza. To nie jest nowy błąd, ale oznacza, że test w pełnym przebiegu zależy od ziaren 2-3.

Przyczyna: NIEZDIAGNOZOWANA. Ping-pong na ziarnie 1 (`ppDetail`): `atk10@r6def 34,76->35,77->34,76`, `def1@r11atk 33,73->32,73->33,73`, `def3@r7atk 35,77->34,78->35,77`, `def6@r11atk 37,74->36,74->37,74`. Nie ustaliłem, czy któryś z tych ruchów wynika z arbitrażu (ARB_ENABLED), czy z jostle na styku linii — to wymaga trace per aktywacja, którego nie zrobiłem w tej rundzie. Nie naprawiono kodu.

### Zarzut 3 — pełny zestaw battle-* (84 pliki) baza vs kandydat — NIE DOMKNIĘTE
Odpowiedź: PRZYJMUJĘ. Nie uruchomiłem pełnego zestawu bazy w tej rundzie: po `npm ci` wolne miejsce na dysku spadło do 3,7 GB (limit procesu: sprzątanie wymagane), a pełny przebieg w partiach zajmuje wielokrotność czasu limitu 590 s. Tabela z r4 pozostaje niezweryfikowana dla bazy w zakresie 84 plików (r4 przyznaje: baza tylko dla 16 testów).

## 2. Pomiar wykonany w tej rundzie
- Kandydat 314766aa6, `checkout --detach`, `npm ci --ignore-scripts` w worktree gra/ (node_modules tylko w worktree, nie commitowane).
- Jedyny uruchomiony test: battle-collision-arbitration-test, część live, seed 1 (wynik powyżej).
- Nie uruchomiono: tsc, bramki logic/tech-tree/itp., T5, skip-equals-auto, pomiar AUTO. Te wyniki pochodzą z raportu r4 i NIE zostały tu powtórzone.

## 3. Sugestia dla orkiestratora (poza zakresem, decyzja orkiestratora)
- Zarzut 2 wymaga trace'u per aktywacja na ziarnie 1 (które ruchy ping-pong pochodzą z arbitrażu). Kolejna runda Operatora powinna zacząć od tego, a nie od nowej hipotezy.
- Zmiana zasady szyku dla zwykłej piechoty (PATH_RESERVE, przyczyna (b) T5) to decyzja zasad, nie kodu — nie ruszana.
- Test `battle-collision-arbitration-test` w pełnym przebiegu (seed 1,2,3): asercja realności scenariusza wymaga kolizji łucznik->piechota na co najmniej jednym ziarnie; zweryfikować, że seed 2 lub 3 je daje (nie zmierzone tutaj).

## UWAGI-DLA-ORKIESTRATORA
1. Obrona NIE zmieniła kodu gry ani testów. Brak poprawki zarzutu 2 = ten temat nie jest gotowy do Evaluatora.
2. Operator obrony (ja) nie ma kompletnego dowodu, że przyczyna (b) w T5 jest legalna; oceniam ją jako konsekwencję arbitrażu, nie zweryfikowany wniosek.
3. Dysk: po `npm ci` w worktree wolne 3,7 GB. node_modules w `gra/` tego worktree można usunąć po zakończeniu tematu.
