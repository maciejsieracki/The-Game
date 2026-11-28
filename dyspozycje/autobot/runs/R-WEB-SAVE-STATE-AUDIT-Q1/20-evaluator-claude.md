STATUS: PASS-WITH-NOTES
DOMAIN: GAME (audyt; zero zmian gra/src)
TEMAT: R-WEB-SAVE-STATE-AUDIT-Q1 (SAVEAUDIT)
GOAL: niezależna ocena kandydata 618fc67e332428686bde08c014b7181d064763c4 (baza 1dbd21efcd829d34433f7f72c0b9ea81d3e79697).
ZMIANY-COMMIT: kandydat = 4 pliki, wszystkie w allowliście (ZAPIS-STAN-AUDYT-2026-11-28.md, 10-operator-claude.md, scan-output.txt, gra/tools/save-state-audit-scan.cjs); git diff gra/src gra/data = pusty; merge-base --is-ancestor OK. Ten raport = jedyna zmiana Evaluatora.
TESTY (własne, surowe wyjście, node_modules z npm ci w worktree):
- tsc --noEmit: exit 0 (Operator: NIE ZMIERZONO — brak node_modules; Evaluator zmierzył)
- logic-test: LOGIC OK (213/213)
- ai-test: 297 passed, 0 failed
- scan: node tools/save-state-audit-scan.cjs -> 330 deklaracji / 201 niezapisywanych / D? 46 / S? 34 / ? 121 — zgodne z dokumentem.
- Mutacja skanu (kopia main.ts w /tmp, dopisany komentarz z nazwą aiGoldIncomeByOwner w ciele buildSaveGameSnapshot): wiersz znika z listy niezapisywanych (1 -> 0) = fałszywe "zapisywane".
- Weryfikacja kodu 11 kandydatów (grep deklaracji/zapisów/odczytów): numery linii zgodne; klasy S/D/R uzasadnione (zapis przed odczytem w runWorldEndTurn dla R; #10 zerowany w restore 53108, brak w meta = D).
BLOKADY: brak.

ZARZUTY:
1. [Kryterium 3 dispatchu, brak ablacji] Dla jedynego potwierdzonego D (aiWonderStuckTurnsByOwner) nie wykonano pomiaru B≠A (ablacja: zapis w meta w kopii kodu); werdykt D tylko z kodu. Dispatch dopuszcza kod tylko jako wyjaśnienie, DLACZEGO brak zapisu jest nieszkodliwy; dla szkodliwego D wynik "czy B≠A wynika z tej zmiennej" jest NIE ZMIERZONO. Dokument to jawnie opisuje, więc nie FAIL.
2. [Kryterium 3: 3 najbardziej prawdopodobne D] Zbadane dogłębnie: #10 (D), #1 (S), #8 (R) — dwa z trzech to nie-D. Prawdopodobne D ze skanu (wiarygodnoscCyclicDeliveryOkThisTurn 10830, lastCityKulturaTick 6019, objectivePowerByOwner 2477, aiGarrisonUnitIdByOwner 40103, playerStartHexByOwner, aiTurnAwaitingBattle) tylko wymienione w follow-upach, bez werdyktu. Kryterium ">=3 D zbadane" spełnione luźno (3 zbadane, 1 D).
3. [gra/tools/save-state-audit-scan.cjs, declRe/typeOf] Skan pomija deklaracje inicjowane null/undefined/niepustym literałem (regex wiersza: 70 takich `let` na wcięciu 4 w main.ts, m.in. aiCmdResume 14947, który dokument sam analizuje). Dokument opisuje tylko "typ Map/Set/Array/Obiekt/Licznik/Flaga" i nie podaje, że inne inicjalizatory wypadają; liczba 330 nie jest "wszystkie zmienne modułowe" jak głosi dispatch pkt 2.
4. [save-state-audit-scan.cjs inRange] "w zapisie: tak" = samo wystąpienie nazwy w ciele funkcji, także w komentarzu (dowód mutacją wyżej). Możliwe fałszywe "zapisywane" (niedomiar tam, gdzie audyt ma nie gubić). Dokument §2 ogranicza to tylko dla kolumny restore, nie dla save.
5. [scan-output.txt vs dokument/raport] Dokument i raport podają uruchomienie z --md, a plik scan-output.txt jest w formacie TSV (nagłówek `gra/src/main.ts`, a --md z gra/ daje `src/main.ts`, tabela markdown). Wynik niereprodukowalny 1:1 z podanej komendy (zawartość wierszy zgodna, format różny).
6. [ZAPIS-STAN-AUDYT §1 #10, §3.1] Cytat "ai.ts:2744–2756" bez ścieżki; plik to gra/src/game/ai.ts (funkcja relaxedWonderCostThreshold ok. 2743–2757). Drobna nieścisłość cytatu.
7. [Operator 10-operator: bramki] Raport operatora deklaruje bramki jako NIE ZMIERZONO (brak node_modules, choć tsc/node tools/*-test.cjs są dozwolone przez R-PROC-AUTOBOT §9 pkt 1; wystarczył npm ci). Zmierzone przez Evaluatora: zielone. Uchybienie procesowe, bez skutku na kod.
UWAGA: zarzuty 3-6 nie zmieniają wniosków dla 11 kandydatów; nie wykryto osłabionych testów ani zmian logiki gry.

UWAGI-DLA-ORKIESTRATORA: fix #10 (<=10 linii) wart osobnego tematu z ablacją B≠A; kolejka pendingForeignSpawnCities i playerStartHexByOwner — do sprawdzenia osiągalności zapisu przed założeniem stolicy.
RUNDY: 1/5 (Evaluator)
NASTĘPNY KROK: Obrona -> Final Control (bez werdyktu Evaluatora końcowego)
DEPLOY-PUSH: NIE WYKONANO
