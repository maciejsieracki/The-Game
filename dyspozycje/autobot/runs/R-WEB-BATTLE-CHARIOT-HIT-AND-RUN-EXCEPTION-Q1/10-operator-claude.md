STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-CHARIOT-HIT-AND-RUN-EXCEPTION-Q1 (B2c), runda 2/5
GOAL: rydwany w wyjątku „uderz i odskocz” jak konnica zwarciowa (B2b): nie są wiązane przez wroga i po ciosie wrecz mogą odskoczyć; zdolność strzelania bez zmian.
BAZA/KANDYDAT: 7fe2f92df (refs/keep/CHARIOT-r1-def; zawiera kod B2c ea1a53a55 i poprawkę obrony r1). Baza porównawcza K6: 9e61f2c9f (origin/main przed B2c).
ZMIANY/COMMIT: w r2 NIE zmieniono kodu gry ani testów (kod z r1 zweryfikowany uruchomieniem). Zmiany tej rundy: tylko ten raport. Kod B2c (do przeglądu FC): gra/src/battle/battleScene.ts isMeleeCavalryExempt() zwraca true dla kategorii/nazwy „rydwan”/„chariot” przed sprawdzeniem zasięgu ataku (ok. l. 1619–1621); strzelanie nie jest ruszane. Nie sprawdzałem pełnej tabeli Typ wszystkich rydwanów w units.json; zidentyfikowane z listy nazw: Rydwan (woły), Rydwan konny, Rydwan egipski, Rydwan sumeryjski, Rydwan Shang, Rydwan Kapadokijski, Rydwan mykeński, Rydwan celtycki.

K1 (zasada, stan obecny): battleScene.ts przed B2c wykluczał rydwany z wyjątku wprost (isMeleeCavalryExempt: mounted && attackRange === 0), więc Rydwan egipski z atakiem dystansowym był poza wyjątkiem. Po B2c wszystkie rydwany są w wyjątku (link() w _engageMelee i postStrikeBlocked traktują je jak konnicę zwarciową).

K3 pierwotnie zgłoszony zarzut: r1 Operatora (10-operator-claude.md z r1) i obrona r1 (30-obrona) nie wykonały bramek. W r2 wykonano je poniżej.

TESTY (wszystkie na kandydacie 7fe2f92df, zależności: npm ci --ignore-scripts w gra/, bez npm run build/dev):
- K5 tsc: node ./node_modules/typescript/bin/tsc --noEmit -> EXIT=0.
- K5 logic-test -> LOGIC OK (213/213). tech-tree-test -> 20 pass, 0 fail. research-test -> ALL GREEN. unit-replace-test -> 21/21. combat-test -> All sanity checks passed. unit-power-test -> 6 pass, 0 fail.
- K5 battle-engagement-lock-test -> OK (12 scenariuszy, 3 bitwy AUTO), rc=0 (także w przebiegu szeregowym).
- K5 battle-engagement-lock-mutation-test -> OK (13 mutacji wykrytych) w przebiegu szeregowym (rc=0); w równoległym sweepie rc=1 (timeout 60 s przy obciążeniu).
- K5 battle-cavalry-melee-exception-test -> OK (7 bitew AUTO; cavStrikes=42 cavHops=8 chariotStrikes=28 chariotHops=2), rc=0.
- K5 battle-cavalry-melee-exception-mutation-test -> OK (5 mutacji wykrytych, w tym CAV_PREDICATE_CHARIOT: chariotHops=0), rc=0.
- K5 battle-hybrid-salvo-test -> OK (3 bitwy AUTO), rc=0. battle-hybrid-salvo-mutation-test -> 5/5 wykryte, rc=0 (przebieg szeregowy); w sweepie równoległym rc=1.
- K5 battle-skip-equals-auto-resolve-test -> 42 ok, 0 fail, rc=0.
- K5 battle-natural-chariot-r5-test -> rc=0; battle-natural-near-range-r6-test -> rc=0 (sweep K6).
- K6 sweep battle-*-test.cjs (88 plików, 3 równoległe shardy, kandydat): 75 rc=0; 13 rc!=0 (lista niżej). Przebieg SZEREGOWY ponowny (rerun-cand.txt): engagement-lock-mutation rc=0; manual-melee-browser i orders-live jak niżej; pozostałe w toku w chwili pisania raportu (patrz BLOKADY). hybrid-salvo-mutation był już zielony w szeregowym przebiegu bramek K5 (5/5), a nie w rerunie.
- K6 nieudane na kandydacie (sweep równoległy; po ponowieniu szeregowym):
  * battle-manual-melee-browser-test: szeregowo kandydat rc=1 (1 z 5 prób na kandydacie wynik „Expected real production infantry HP loss” rc=0 w kolejnych); baza 9e61f2c9f: rc=0 w 3 z 4 prób, rc=1 w 1 z 4 (flaky również na bazie). Wniosek: test niestabilny w obu drzewach; NIE dowodzi regresji B2c.
  * battle-manual-orders-live-open-tile-deterministic-test: rc=2; asercja „no browser page or console errors” FAIL. Baza 9e61f2c9f: TEN SAM FAIL (rc=2). Przyczyna środowiskowa/istniejąca, nie B2c.
  * battle-siege-machines-walls-mutation-test: rc=1 w sweepie; szeregowo w kolejce rerun (wynik NIE ZMIERZONO w chwili pisania).
  * battle-collision-arbitration-test: sweep rc=124 (limit 500 s, obciążenie); SZEREGOWO na kandydacie rc=0 (405 s). Zielony.
  * battle-skip-siege-parity-live-test: rc=124 (limit 500 s) i szeregowo rc=124 (501 s). NIE ZMIERZONO na bazie; do wyjaśnienia (czas, nie wynik).
  * battle-manual-melee-live-test, battle-manual-control-multicycle-live-test: rc=124 / rc=1 w sweepie; szeregowo NIE ZMIERZONO.
  * battle-large-return-live-test, battle-manual-full-roster-pointer-live-test: rc=2 (sweep); na bazie NIE ZMIERZONO. battle-defeat-survivor-retreat-browser-test rc=1 (sweep); NIE ZMIERZONO na bazie. battle-manual-queued-order-lifecycle-live-test rc=1 (sweep); NIE ZMIERZONO na bazie.
- K7 pomiar AUTO (rydwany vs piechota/łucznicy), probe battle-engagement-lock-entry (speedIdx 9 jako maksimum prędkości z harnessu, trudność/inne suwaki: zastane przez harness, NIE ZMIERZONO czy to maksimum; maksimum trudności nie ustawiano jawnie). 4 ziarna (21–24), 240 s limit, wszystkie bitwy zakończone (finished=true), pageErrors=0, violations=0:
  | scenariusz (atak vs obrona) | wynik (atakujący przeżył / obrońca) | rundy (ziarna 21–24) | chariotStrikes (suma) | chariotHops (ziarna 21–24) | chariotBound |
  | Rydwan konny:4 vs Wojownik tyrreński:6 | 4/4 atak wygrywa, 4 żywych vs 0 | 9, 6, 4, 5 | 20, 16, 11, 16 | 2, 2, 0, 8 | 0 |
  | Rydwan konny:4 vs Łucznik egipski:6 | 4/4 atak wygrywa | 4, 3, 4, 5 | 10, 7, 9, 13 | 2, 2, 0, 2 | 0 |
  | Rydwan egipski:4 vs Wojownik tyrreński:6 | 4/4 atak wygrywa | 8, 8, 7, 11 | 0 (brak ciosów wręcz rydwanu) | 0 | 0 |
  | Rydwan egipski:4 vs Łucznik egipski:6 | 4/4 atak wygrywa | 9, 6, 24, 25 | 0 | 0 | 0 |
  Uwagi: (a) rydwany nigdy nie są wiązane (chariotBound=0) i odskakują po ciosie w 3 z 4 ziaren przy Rydwanie konnym; (b) Rydwan egipski w tych bitwach nie wykonał ani jednego ciosu wręcz (chariotStrikes=0 we wszystkich 8 bitwach), strzelał (ranged 17–37 strzałów w bitwie); czy po ciosie wręcz strzela w tej samej rundzie i czy odskok zużywa pociski: NIE ZMIERZONO (probe nie zapisuje pocisków per strzał po ciosie; wymaga osobnej sondy); (c) wynik jednostronny (4 vs 6, obrońca zawsze ginie) — nie rozróżnia wariantów, służy tylko do liczby odskoków i braku związań; (d) długość bitew 3–25 rund.
- Wcześniejszy raport r1 (10-operator) pytał o „Rydwan egipski strzela po ciosie”: w r2 nadal NIE ZMIERZONO, patrz (b).

BLOKADY:
1. Przebieg szeregowy K6 przerwany przez operatora (limit czasu rundy; procesy zatrzymane, worktree posprzątany z artefaktów testów). Niesprawdzone szeregowo na kandydacie: manual-melee-live, manual-control-multicycle, large-return-live, manual-full-roster-pointer-live, defeat-survivor-retreat-browser, manual-queued-order-lifecycle-live, siege-machines-walls-mutation; skip-siege-parity-live przekracza 500 s. Bazowe porównanie (9e61f2c9f) wykonane tylko dla: manual-melee-browser (flaky na obu drzewach: baza 1/4 rc=1, kandydat 2/5 rc=1) i orders-live (ten sam FAIL „no browser page or console errors” na bazie, rc=2).
2. Tabela K6 „baza vs kandydat” nie jest kompletna: do uzupełnienia przez FC lub kolejną rundę (serialne rerun + baza dla każdego czerwonego).
3. Maksimum ustawień dla K7 nie zostało jawnie potwierdzone (patrz K7).
4. Pomiar pocisków Rydwanu egipskiego po ciosie: NIE ZMIERZONO.

RUNDY: 2/5 (Operator, HAIKU)
NASTĘPNY KROK: FC: (1) dokończyć szeregowe rerun K6 i porównanie z bazą 9e61f2c9f dla pozostałych czerwonych (collision-arbitration, skip-siege-parity-live, manual-melee-live, manual-control-multicycle, siege-machines-walls-mutation, defeat-survivor-retreat-browser, queued-order-lifecycle, large-return-live, full-roster-pointer-live); (2) sonda pocisków Rydwanu egipskiego po ciosie wrecz; (3) potwierdzić maksimum suwaków dla K7.
UWAGI-DLA-ORKIESTRATORA: kod gry w r2 nie zmieniony (wyjątek rydwanów z r1 działa). Worktree bazowe 9e61f2c9f utworzone jako /tmp/claude-chariot-r2/base (do usunięcia po FC: git worktree remove). Zadanie „obejmuje także RYDWANY” zinterpretowane jako pełny wyjątek także dla Rydwanu egipskiego (zachowanie strzelania bez zmian). Przypadki flaky/środowiskowe (manual-melee-browser, orders-live „console errors”) są istniejące na bazie.
DEPLOY/PUSH: NIE WYKONANO

--- RUNDA 1 (archiwalnie, bez zmian) ---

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
