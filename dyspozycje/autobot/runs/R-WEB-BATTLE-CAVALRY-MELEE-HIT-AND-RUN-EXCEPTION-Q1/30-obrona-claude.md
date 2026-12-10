STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-CAVALRY-MELEE-HIT-AND-RUN-EXCEPTION-Q1 (B2b, Q108=B)
GOAL: konnica zwarciowa (Konnica, Jeździec chiński, Konnica lancowa asyryjska) nie jest wiązana w zwarciu i po ciosie wręcz może odskoczyć; reszta bez zmian.
ZMIANY/COMMIT: obrona r1 (Haiku). Kod gry battleScene.ts NIE zmieniany w tej rundzie (kandydat 7855b19b8). Zmiana testu: gra/tools/battle-cavalry-melee-exception-test.cjs (dodany warunek pokrycia: odskoki konnicy zwarciowej w >= 2 z 3 bitew z konnicą). Commit: SHA w polu sha odpowiedzi.

ODPOWIEDZI NA ZARZUTY
1. battle-engagement-lock-entry.ts poza literalną allowlistą: PRZYJMUJĘ. Plik jest potrzebny: runProbes (battle-engagement-lock-run.cjs) i testy bitewne czytają statystyki z tego harnessu; bez zmiany nie da się mierzyć niezmienników konnicy. Zmiana ogranicza się do listy konnicy, liczników i predykatu isExempt. WYMAGA WYRAŹNEJ AKCEPTACJI ORKIESTRATORA (poza literalną allowlistą dispatchu).
2. Słabe pokrycie rozkładu odskoków: PRZYJMUJĘ i POPRAWIAM w tej rundzie. Dodany warunek cavHopBattles >= 2 (bitwy z konnicą z co najmniej jednym odskokiem). Wynik po zmianie: seed 11 cavHops=0, seed 12 cavHops=6, seed 14 cavHops=2; cavHopBattles=2, warunek spełniony; test OK.
3. Pomiar AUTO nieodtworzony: PRZYJMUJĘ jako lukę. W tej rundzie NIE ZMIERZONO ponownie tabeli AUTO; wyniki K7 z raportu Operatora (ziarna 21-26, scenariusze A/B) pozostają niepotwierdzone. Dodatkowo NIE ZMIERZONO: poziom maksymalny (zasada testowania 2026-11-26). Użyto trudności 1,05 i prędkości idx 9 z dispatchu; nie zweryfikowano, czy to maksimum. Orkiestrator powinien rozstrzygnąć, czy pomiar powtórzyć na maksimum.
4. Mutacja HYB (attackRange <= 1) niewykryta: ODRZUCAM z dowodem, mutant jest równoważny w danych. Z units.json (Typ "Mount"): Konnica, Jeździec chiński, Konnica lancowa asyryjska mają Atak dystansowy 0; Konnica łucznicza asyryjska 12; Jeździec z oszczepami 14; rydwany (w tym Rydwan egipski 10) wykluczone po nazwie. Żadna jednostka konna poza rydwanami nie ma zasięgu 1, więc predykaty <= 1 i === 0 wybierają ten sam zbiór. Nie jest to osłabienie testu.

TESTY (ta runda, worktree gra/, npm ci --ignore-scripts):
- battle-cavalry-melee-exception-test: OK (6 bitew AUTO; cavStrikes=42 cavHops=8; cavBound=0 we wszystkich; cavHopBattles=2 >= 2).
- battle-cavalry-melee-exception-mutation-test: 5/5 wykrytych (CAV_EXEMPT_LINK, CAV_STAND_AFTER_MELEE, CAV_PREDICATE_ALL_MOUNTED_RANGED, CAV_PREDICATE_INFANTRY, CAV_PREDICATE_CHARIOT).
- Nie uruchamiano ponownie pozostałych bramek (tsc, logic, battle-engagement-lock, hybrid-salvo, skip-equals-auto): kod gry bez zmian w tej rundzie, zmiana tylko testu; wyniki Operatora r1 dla nich nie są podważone.

BLOKADY: brak techniczny. Otwarte do decyzji orkiestratora: (a) akceptacja pliku battle-engagement-lock-entry.ts poza allowlistą; (b) poziom maksymalny i ewentualna powtórka pomiaru AUTO.
RUNDY: obrona r1 (Operator HAIKU 5.5); łącznie 1/5 rund Operatora.
NASTĘPNY KROK: Final Control (SONNET) dla czubka tej gałęzi; po FC integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
