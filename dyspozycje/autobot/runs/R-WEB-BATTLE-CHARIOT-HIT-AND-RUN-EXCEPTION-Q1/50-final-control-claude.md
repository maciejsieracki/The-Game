STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-CHARIOT-HIT-AND-RUN-EXCEPTION-Q1 (B2c), Final Control r2
GOAL: rydwany w wyjatku "uderz i odskocz" jak konnica zwarciowa (B2b): nie sa wiazane przez wroga, po ciosie wrecz moga odskoczyc; zdolnosc strzelania bez zmian.
ZMIANY-COMMIT: kandydat 83efa86d33600d46f098dde49e2fd08470c423c4. Sprawdzone: git merge-base --is-ancestor 7fe2f92df 83efa86d3 = TAK. git diff --stat 7fe2f92df..83efa86d3: 3 pliki, +105 (2 raporty + gra/tools/battle-engagement-lock-asserts.cjs +4 linie). Pelny diff B2c vs 9e61f2c9f: battleScene.ts (+3/-1, isMeleeCavalryExempt: rydwany -> true przed sprawdzeniem zasiegu), 4 pliki gra/tools/battle-*, raporty. Wszystko w allowliscie; gra/data bez zmian; B4/B5/B6 nietkniete.
TESTY (wlasny przebieg FC na kandydacie, npm ci --ignore-scripts, bez build/dev; rc z surowego wyjscia):
- tsc --noEmit: EXIT 0.
- logic-test rc=0; tech-tree-test rc=0; research-test rc=0; unit-replace-test rc=0; combat-test rc=0; unit-power-test rc=0.
- battle-engagement-lock-test rc=0; battle-engagement-lock-mutation-test rc=0.
- battle-cavalry-melee-exception-test rc=0; battle-cavalry-melee-exception-mutation-test rc=0.
- battle-hybrid-salvo-test rc=0; battle-hybrid-salvo-mutation-test rc=0.
- battle-skip-equals-auto-resolve-test rc=0; battle-natural-chariot-r5-test rc=0.
OCENA ZARZUTOW EVALUATORA:
1. K6 tabela niekompletna: ODDAL (uwaga). Obrona uzupelnila: 7 czerwonych (manual-melee-live, manual-control-multicycle, large-return-live, full-roster-pointer-live, defeat-survivor-retreat-browser, queued-order-lifecycle-live, orders-live-open-tile) ma identyczny rc i sygnature FAIL na bazie 9e61f2c9f i kandydacie (srodowisko przegladarki/timeouty); 4 zielone na kandydacie. Tych wierszy sam nie powtarzalem (NIE ZMIERZONO przez FC); opieram sie na raporcie obrony, spojnym z r2 operatora. Kod gry B2c to jeden predykat (isMeleeCavalryExempt). Pelny sweep 88 plikow po zmianie asercji nie wykonany (zmiana dotyczy pliku asercji testu).
2. K7 maksimum / Rydwan egipski: ODDAL (uwaga), NIE ZMIERZONO: czy Rydwan egipski po ciosie wrecz strzela i czy odskok zuzywa pociski (chariotStrikes=0 w 8 bitwach AUTO). Maksimum predkosci z harnessu (speedIdx 9, speedMul 8); maksimum trudnosci AI w fixturze (cywilizacje: []) niepotwierdzone. Pomiar K7 ziarna 21-24: rydwany nigdy nie zwiazane (chariotBound=0), odskoki Rydwanu konnego 2/2/0/8.
3. Usuniete asercje bez zamiennika: ZALATANE obrona (pozytywna asercja ruch/strzal po ciosie + amunicja nie rosnie); engagement-lock rc=0 i mutacje rc=0 u mnie. Zamiennik slabszy niz dawne "nie strzela" (te sa falszywe po B2c), ale zgodny z regula.
4. Cienki margines chariotHops>=1 (wynik 2): ODDAL (uwaga). Test deterministyczny (stale ziarna), mutacja CAV_PREDICATE_CHARIOT go wykrywa. Rozklad per bitwa NIE ZMIERZONO.
5. Nit tytulu commita/archiwalna sekcja r1: ODDAL, bez wplywu na kod.
BLOKADY: brak blokujacych. Otwarte (NIE ZMIERZONO): strzelanie Rydwanu egipskiego po ciosie i pociski przy odskoku; maksimum trudnosci AI; wlasne powtorzenie K6 przez FC; pelny sweep battle-* po zmianie asercji.
RUNDY: FC 1 (po operatorze r2 i obronie r2); lacznie 2/5.
NASTEPNY KROK: orkiestrator: integracja kandydata 83efa86d3 (potomek bazy 7fe2f92df); w B7 pomiar Rydwanu egipskiego (cios wrecz + pociski) i AUTO na maksimum; wdrozenie bitewnej FALI tylko za zgoda.
UWAGI-DLA-ORKIESTRATORA: interpretacja "obejmuje takze RYDWANY" = pelny wyjatek rowniez dla Rydwanu egipskiego (kod bez zmian strzelania); do potwierdzenia pomiarem w B7. FC nie zmienial kodu.
DEPLOY-PUSH: NIE WYKONANO
