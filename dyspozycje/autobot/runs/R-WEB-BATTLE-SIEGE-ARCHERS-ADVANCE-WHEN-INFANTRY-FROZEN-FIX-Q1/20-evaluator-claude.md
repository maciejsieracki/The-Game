# 20-evaluator-claude — R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1
GOAL: lucznicy atakujacego ida pod mur i strzelaja, gdy piechota zamrozona (M2); wygrana tylko gdy padna wszyscy obroncy, inaczej remis po 150 rundach.
ZMIANY-COMMIT: oceniono kandydata 043807809 (kod 34bbfac1b) vs baza d12fdc95e. Pliki: battleScene.ts (+bramka), battle-engagement-lock-entry.ts (+scenariusz sondy), nowy test .cjs, raport operatora.

## TESTY (odtworzone samodzielnie, plik gra/, HOTSEAT_CHROME_PATH=/usr/bin/google-chrome)
- tsc --noEmit: 1 blad, tylko znany eventViewport.ts:38 TS2488 (0 nowych).
- logic 213/213, tech-tree 20/0, research ALL GREEN, unit-replace 21/21, combat OK, units-battle-rules-data 76/0.
- Test tematu: baza (BEL_BASE_SRC=battleScene.ts z d12fdc95e) FAIL (kolumny 36,36,36; 0 strzalow); kandydat PASS (kolumny 38,38,39; 15 strzalow).
- Moje mutacje (kopie poza repo, usuniete): M1 `allies.length===0 -> return false` => FAIL (28,28,28; 0 strzalow); M2 usuniecie filtra `_siegeApproachRestricted` => FAIL (36,36,36; 0). Test wykrywa obie.
- Regresja na kandydacie: battle-engagement-lock rc=0, siege-machines-walls rc=0, cavalry-melee-exception rc=0, autobatch-engaged-target-priority rc=0 (wrongTarget 0), siege-nearby-units-join 14/0, hybrid-salvo rc=0.
- Analiza kodu: jedyny dodatkowy skutek `allies.length===0 -> true` osiaga sie tylko gdy meleeLine (niefiltrowana, caller l. ~7202) jest niepusta, a po filtrze pusta; filtr dziala tylko dla side=atk i siegeWallCol>=0 => poza oblezeniem brak zmiany zachowania. Zakres zmiany logiki gry OK (tylko bramka lucznikow).

## ZARZUTY
1. Brak pomiaru krok 1 dispatchu: tabela PRZED/PO harnessu r3 (ziarna 1,3,5, +2,4: rundy, zwyciezca, strzaly lucznikow, martwi/rozbici) NIE ZMIERZONO (operator: brak harnessu/P1 w repo). Cel (nie zastyga w pelnej bitwie siege=1/atkhp=1/defhp=0.04) niepotwierdzony; test dowodzi tylko jednostkowej sondy 3 lucznikow, nie bitwy.
2. Brak testu reguly koncowej wymaganej w kroku 2: asercja wygranej atakujacego TYLKO gdy 0 zywych obroncow oraz test, ze remis po 150 rundach dziala, gdy obroncy zyja. Test sprawdza wylacznie archerShots>0 i kolumny>=37.
3. Brak K4 z machinami (atakujacy nadal wygrywa) i wynikow regresji na bazie d12fdc95e (krok 5 wymagal "na d12fdc95e i po"); mutation-testy battle-* (siege-machines-walls, cavalry, engagement-lock) nie uruchomione.
4. Sonda: drugie zapytanie `seed=3` daje identyczny wynik jak pierwsze (parametr seed bez wplywu) — pozorna druga niezalezna probka; test nie spelnia "ziarna 3 i 5".
5. Allowlista: zmieniony gra/tools/battle-engagement-lock-entry.ts (istniejacy plik .ts, dispatch dopuszczal tylko nowy "*-entry.js" przy tescie tematu). Zmiana jest addytywna, ale poza allowlista.
6. Test ma zahardkodowany uklad (jedna piechota na linii; pozostale 2 zamrozone daleko) i dziala tylko dzieki galezi `allies===0`; filtr bez tej galezi nie jest samodzielnie testowany (scenariusz czesciowego zamrozenia, gdzie lucznicy maja isc za niezamrozona piechota, nie pokryty).

Zarzuty 1-3 sa istotne (niespelnione kroki 1, 2, 5 dispatchu); sama poprawka kodu wyglada poprawnie i zgodnie z intencja.

BLOKADY: brak harnessu r3 (patrz zarzut 1).
RUNDY: 1/5 (ocena Evaluatora)
NASTEPNY KROK: Obrona / Operator r2: dopisac pomiar pelnej bitwy (bez harnessu r3 — wlasny harness wg presetu), testy wygrana-tylko-przy-0-obroncow i remis, K4, regresje na bazie.
DEPLOY-PUSH: NIE WYKONANO
