STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-CHARIOT-HIT-AND-RUN-EXCEPTION-Q1 (B2c), Evaluator, runda 2/5
GOAL: rydwany w wyjatku "uderz i odskocz" jak konnica zwarciowa (B2b); strzelanie bez zmian.
ZMIANY-COMMIT: oceniany kandydat 97ec61e84 (baza dispatchu 7fe2f92df). git diff --name-only 7fe2f92df..97ec61e84 = tylko runs/<ID>/10-operator-claude.md (kod gry NIE zmieniony w r2). Kod B2c siedzi w 7fe2f92df vs 9e61f2c9f: battleScene.ts (1 funkcja isMeleeCavalryExempt: rydwany false->true), 4 pliki gra/tools/battle-* (allowlista OK), 30-obrona w runs/<ID>. Brak zmian gra/data, brak zmian logiki poza zakresem, brak oslabionych testow poza opisanym w zarzucie 3. Ten raport: jedyny commit Evaluatora.
TESTY (odtworzone przeze mnie na 97ec61e84, gra/ npm ci --ignore-scripts):
- tsc --noEmit rc=0; logic 213/213; tech-tree 20/0; research ALL GREEN; unit-replace 21/21; combat OK; unit-power 6/0.
- battle-engagement-lock-test rc=0 (12 scenariuszy, 3 bitwy); -mutation-test rc=0 (13 wykrytych).
- battle-cavalry-melee-exception-test rc=0 (7 bitew; cavStrikes=42 cavHops=8 chariotStrikes=28 chariotHops=2); -mutation-test rc=0 (5 wykrytych, CAV_PREDICATE_CHARIOT: chariotHops=0).
- battle-hybrid-salvo-test rc=0; -mutation-test 5/5 rc=0; battle-skip-equals-auto-resolve 42 ok/0 fail; battle-natural-chariot-r5 rc=0.
- Wlasna mutacja (battleScene.ts: rydwan -> `return attackRange(bu) === 0`, czyli rydwan z dystansem poza wyjatkiem): engagement-lock-test FAIL 2 ("FxChariotArcher: rydwan zwiazany po ataku wrecz", "rydwan zwiazany" w bitwie seed 3), cavalry-melee-exception-test FAIL 10 -> mutacja wykrywana. Zrewertowana (git checkout), drzewo czyste.
- NIE ZMIERZONO przeze mnie: K6 (sweep 88 plikow battle-* baza vs kandydat) i K7 (AUTO, >=4 ziarna) — opieram sie na raporcie operatora tylko jako deklaracji.
BLOKADY: brak (poza zarzutami nizej).
ZARZUTY:
1. [K6] Tabela battle-* baza 9e61f2c9f vs kandydat niekompletna wg wlasnego raportu operatora (10-operator, BLOKADY 1-2): 13 czerwonych w sweepie, baza porownana tylko dla 2 (manual-melee-browser flaky na obu, orders-live czerwony na bazie); dla manual-melee-live, manual-control-multicycle, large-return-live, manual-full-roster-pointer-live, defeat-survivor-retreat-browser, manual-queued-order-lifecycle-live, siege-machines-walls-mutation, skip-siege-parity-live brak wyniku bazy/kandydata szeregowo. Wymog K6 z dispatchu niespelniony; brak dowodu braku regresji w tych testach.
2. [K7] Pomiar AUTO: operator sam pisze, ze maksimum ustawien (trudnosc/suwaki) nie zostalo potwierdzone (zasada testowania 2026-11-26 niespelniona). Ponadto Rydwan egipski (dystansowy) mial chariotStrikes=0 we wszystkich 8 bitwach — w bitwach AUTO nie dowiedziono, ze rydwan dystansowy po ciosie wrecz odskakuje/strzela; wyjatek dla niego jest pokryty tylko fixtura engagement-lock (brak wiazania), nie zachowaniem w bitwie. Pytanie z dispatchu (czy po ciosie strzela, czy odskok zuzywa pociski): NIE ZMIERZONO.
3. [testy] battle-engagement-lock-asserts.cjs checkMounted: dla FxChariotArcher usunieto wszystkie asercje (nie strzela / nie rusza sie po ciosie) i zostawiono tylko engBefore.length===0 + `continue`. Zgodne z nowa regula (nie jest zblokowany), ale brak pozytywnej asercji, ze rydwan dystansowy po ataku wrecz FAKTYCZNIE moze strzelic/odskoczyc; oslabienie pokrycia o 3 sprawdzenia bez zamiennika.
4. [test marginesowy] chariotHops >= 1 przy sumie 2 na 2 bitwach (seed 16, 17) — prog minimalny, test zalezny od ziarna; chariotHops w bitwie z Rydwanem egipskim nie udowodniony (zrodlem sa Rydwany konne/sumeryjskie).
5. [raport] 10-operator-claude.md: tytul commita 97ec61e84 twierdzi "bramki zielone, K6 czerwone wyjasnione lub NIE ZMIERZONO" przy STATUS PASS-WITH-NOTES i otwartych BLOKADACH; plik zawiera dodatkowo archiwalna sekcje r1 z "NIE ZMIERZONO" bramek, ktore r2 juz wykonal (dublowanie, ryzyko mylnego odczytu). Nit.
Nie stwierdzono: naruszenia allowlisty, zmian gra/data, ruszania konnicy lucznicznej/Jezdzca z oszczepami, osłabienia asercji w testach pozostalych niz opisane w zarzucie 3.
RUNDY: Evaluator 1 (runda tematu 2/5)
NASTEPNY KROK: Obrona/FC: uzupelnic K6 (szeregowo + baza dla kazdego czerwonego), sonda Rydwanu egipskiego (strzal po ciosie, pociski przy odskoku) na maksimum ustawien, ewentualnie pozytywna asercja w checkMounted.
UWAGI-DLA-ORKIESTRATORA: kod B2c poprawny i bramki tematu zielone; zarzuty dotycza kompletnosci dowodow (K6/K7), nie bledu w kodzie. Katalog /tmp/claude-0/ev moj (do usuniecia); node_modules w moim worktree.
DEPLOY/PUSH: NIE WYKONANO
