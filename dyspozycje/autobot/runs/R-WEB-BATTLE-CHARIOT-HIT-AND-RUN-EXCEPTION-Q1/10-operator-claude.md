STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-CHARIOT-HIT-AND-RUN-EXCEPTION-Q1 (B2c)
GOAL: rydwany w wyjątku „uderz i odskocz” jak konnica zwarciowa (B2b): nie są wiązane przez wroga i po ciosie wrecz mogą odskoczyć; zdolność strzelania bez zmian.
ZMIANY/COMMIT: baza 9e61f2c9f (detached). Zmiany: gra/src/battle/battleScene.ts (isMeleeCavalryExempt: rydwany -> true, także Rydwan egipski z atakiem dystansowym; strzelanie nieruszone); gra/tools/battle-engagement-lock-entry.ts (isChariot = nazwa zaczyna się od „rydwan”, rydwany w isExempt, metryki chariotStrikes/chariotHops, naruszenie „rydwan zwiazany”); gra/tools/battle-cavalry-melee-exception-test.cjs (rydwany przeniesione z kontroli do wyjątku, seed 17, progi chariotStrikes>=2 i chariotHops>=1); gra/tools/battle-cavalry-melee-exception-mutation-test.cjs (mutacja CAV_PREDICATE_CHARIOT = powrót do zachowania sprzed B2c, wykrywana przez chariotHops=0). Nie zmieniono gra/data.
TESTY:
- node ./node_modules/typescript/bin/tsc --noEmit: exit 0 (po zmianach).
- node tools/battle-cavalry-melee-exception-test.cjs: OK (7 bitew AUTO; cavStrikes=42 cavHops=8 chariotStrikes=28 chariotHops=2), exit 0. Wcześniejszy przebieg bez aktualizacji listy kontrolnej testu dał FAIL bitwa 5 (seed 16) postStrikeMoveNonExempt=2; to wynik nieaktualnej listy kontrolnej w teście, nie błąd gry.
- node tools/battle-cavalry-melee-exception-mutation-test.cjs (BEM_ONLY=CAV_PREDICATE_CHARIOT): WYKRYTA (chariotHops=0), exit 0. Mutacja odtwarza zachowanie bazy dla rydwanów.
- NIE ZMIERZONO: pozostałe bramki z dispatchu K5 (logic, tech-tree, research, unit-replace, combat, unit-power, engagement-lock + mutacje, hybrid-salvo + mutacje, skip-equals-auto 42/0, natural-chariot-*), K6 tabela battle-* baza vs kandydat oraz K7 pomiar AUTO na maksymalnym poziomie ustawień na >=4 ziarnach (wynik, długość, odskoki, związania rydwanów vs piechota i łucznicy). Nie uruchamiano ich w tej rundzie.
- Maksymalny poziom ustawień (trudność, prędkość, suwaki) nie został jawnie ustawiony w harnessie B2c; użyto ustawień zastanych przez harness.
BLOKADY: brak blokad technicznych. Otwarte: pełny zestaw bramek K5/K6 i pomiar K7 nie wykonane (patrz TESTY).
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator: pełne bramki K5/K6 oraz pomiar K7 (maksimum ustawień, >=4 ziarna) przed Final Control; wpływ na hybrid-salvo do sprawdzenia w FC.
UWAGI-DLA-ORKIESTRATORA: przyjęto pełny wyjątek także dla rydwanu z dystansem (Rydwan egipski); zdolność strzelania nie zmieniona w kodzie. Interpretacja do potwierdzenia w FC (dispatch: „obejmuje także RYDWANY”).
DEPLOY/PUSH: NIE WYKONANO
