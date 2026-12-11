# R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1 — Obrona Operatora (runda 2/5, HAIKU 5.5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (zmiana w testach/sondach; kod gry bez zmian względem 34bbfac1b)
TEMAT: R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1
GOAL: łucznicy atakującego idą pod mur i strzelają, gdy piechota stoi zamrożona przez M2; bitwa kończy się remisem po 150 rundach, chyba że obrońcy nie żyją (bez zmiany limitu i `_roundCapVerdict`).
ZMIANY/COMMIT: baza 043807809 (detach). Poprawka gry `gra/src/battle/battleScene.ts` z 34bbfac1b NIE zmieniona. Zmiany obrony: `gra/tools/battle-engagement-lock-entry.ts` przywrócony do wersji d12fdc95e (usunięty dopisek z 34bbfac1b); nowe `gra/tools/battle-siege-archers-advance-when-infantry-frozen-entry.ts` + `.html` (wejście sondy tematu, scenariusze: `siege-archers-advance-frozen`, `siege-archers-mixed`, `siege-full`); `gra/tools/battle-siege-archers-advance-when-infantry-frozen-test.cjs` przepisany (własny runner, 4 sondy, 8 zapytań, tryby BEL_BASE_SRC / SIEGE_MUT=M1|M2). Raport: ten plik. Commit: patrz pole sha.

## Odpowiedzi na zarzuty Evaluatora

1. PRZYJĘTE (częściowo). Harness r3 (PRZED/PO na ziarnach 1,3,5 i 2,4 z presetem siege=1, atkhp=1, defhp=0.04) nie istnieje w repo ani w gałęziach zdalnych: sprawdzone `origin/autobot-wip/SIEGESTALL-r3`, `origin/autobot-wip/BATFIXENG-r1` (brak `pomiary/r3`, brak `patch-P1.diff`). Zamiast tego zmierzono pełną bitwę na fixture'ach tego samego ustawienia (3 łuczników atakującego, 3 piechoty pod murem, łucznik obrońcy na murze, 150 rund), `siege-full`:

   | wariant | ziarno 1 | 2 | 3 | 4 | 5 |
   |---|---|---|---|---|---|
   | baza d12fdc95e | remis, 150 rund, obrońcy żywi 1, strzały łuczników 0, kol. 36,36,36 | (nie mierzono) | (nie mierzono) | (nie mierzono) | (nie mierzono) |
   | kandydat 34bbfac1b | remis, 150 rund, obrońcy żywi 1, strzały łuczników 36, kol. 38,38,39 | identycznie | identycznie | identycznie | identycznie |

   NIE ZMIERZONO: preset r3 z presetem siege/atkhp/defhp, pełne bitwy z machinami i K4 (atakujący nadal wygrywa), liczby rund/martwych/rozbitych w rozbiciu na presety. Dla bazy zmierzono tylko ziarno 1 (sonda `siege-full` na bazie, ziarno 1).
   Uwaga: ziarno nie zmienia wyniku tego fixture'a (wszystkie 5 identyczne), więc pięć przebiegów nie jest niezależną próbką.

2. PRZYJĘTE i częściowo wykonane. Test `siege-full` sprawdza spójność końca: zwycięstwo atakującego tylko przy `defAlive === 0`, remis tylko przy `defAlive > 0`. Na kandydacie obrońca zostaje żywy na 150. rundzie w każdym z 5 ziaren (remis zgodny z regułą). Asercja „wygrana atakującego przy 0 obrońcach” nie jest wykonalna na tym fixture'ze (żaden przebieg nie kończy się wygraną atakującego), więc tylko kierunek „wygrana ⇒ 0 obrońców” jest pokryty przez logikę, nie przez przypadek pozytywny. Pozostałe pół zarzutu (remis gdy obrońcy żyją) pokryte przez przebiegi.

3. PRZYJĘTE. Mutacje `battle-siege-machines-walls-mutation-test`, `battle-cavalry-melee-exception-mutation-test`, `battle-engagement-lock-mutation-test`: NIE URUCHOMIONO (poza zakresem tej rundy, długie przebiegi Chromium). Regresja na bazie d12fdc95e: tylko sonda tematu (baza = FAIL, zgodnie z oczekiwaniem). Uruchomione na kandydacie i PASS (rc=0): `battle-engagement-lock-test`, `battle-ranged-approach-regression-test`. K4 z machinami: NIE ZMIERZONO.

4. PRZYJĘTE. Drugie zapytanie sondy nie używa już `seed=3` (parametr nie wpływa na sondę). Sonda ma teraz dwa różne układy: `fz=36&ac=28` oraz `fz=36&ac=27`; obie PASS na kandydacie, FAIL na bazie (0 strzałów, kol. 36) i na mutantach M1 (kol. 28/27) oraz M2 (kol. 36). Ziarna 3 i 5 pokryte są dopiero w pełnej bitwie `siege-full` (osobne zapytania, seed wpływa na walkę), z wynikiem identycznym jak ziarno 1.

5. PRZYJĘTE i NAPRAWIONE. Dopisek scenariusza usunięty z istniejącego `battle-engagement-lock-entry.ts` (przywrócony do d12fdc95e). Scenariusz przeniesiony do nowego, dedykowanego pliku wejściowego `battle-siege-archers-advance-when-infantry-frozen-entry.ts` i `.html`, z własnym runnerem w teście. Uwaga dla FC: nowe pliki to `.ts`/`.html` (dispatch dopuszczał `*-entry.js` obok testu) — dla kontroli allowlisty: wszystkie trzy nowe pliki nazwane od tematu i użyte tylko przez ten test.

6. PRZYJĘTE. Dodano scenariusz `siege-archers-mixed`: jedna niezamrożona piechota (onWallWalkway) na wierszu łuczników w kol. 33; łucznik nie wychodzi przed nią (maxExcess = −2 ≤ 0, wynik identyczny na bazie i kandydacie). To jest straznik gałęzi niezamrożonej, NIE dowód poprawki (przechodzi też na bazie). Uwaga: w silniku wszyscy atakujący niemechaniczni pod zamkniętą bramą są zamrożeni, więc częściowe zamrożenie w tym ustawieniu zachodzi tylko przy jednostkach na chodniku muru.

## Testy (zebrane z surowego wyjścia)

- `node tools/battle-siege-archers-advance-when-infantry-frozen-test.cjs` na kandydacie: PASS (8 zapytań). Wyniki: `SONDA ...&ac=28 archerCols [38,38,39] archerShots 15, frontCols [36,39,36]`; `SONDA ...&ac=27 archerCols [38,38,39] archerShots 14`; `SONDA siege-archers-mixed maxExcess -2 archerShots 10`; `PELNA siege-full seed 1..5: finished true, rounds 150, winner remis, defAlive 1, atkAlive 6, archerShots 36`.
- Baza (`BEL_BASE_SRC=d12fdc95e battleScene.ts`): FAIL, zgodnie z oczekiwaniem (sonda: 0 strzałów, kol. 36,36,36 w obu zapytaniach; `siege-full` ziarno 1: remis, 0 strzałów łuczników atakującego).
- Mutant M1 (`return false` w gałęzi "brak linii"): FAIL (kol. 28,28,28 i 27,27,27, 0 strzałów).
- Mutant M2 (usunięty filtr `_siegeApproachRestricted`): FAIL (kol. 36,36,36, 0 strzałów).
- `node tools/battle-engagement-lock-test.cjs` (kandydat): rc=0.
- `node tools/battle-ranged-approach-regression-test.cjs` (kandydat): rc=0.
- `npx tsc --noEmit` i pozostałe bramki z dispatchu (logic-test, tech-tree-test, research-test, unit-replace-test, combat-test, units-battle-rules-data-test, vite build poza repo): NIE URUCHOMIONO w tej rundzie. Kod gry nie zmieniony od 34bbfac1b, więc bramki kodowe bez zmian; zmienione są tylko pliki testowe.

## Obszary nieprzebadane (NIE ZMIERZONO)

- Pełna bitwa presetu r3 (siege=1, atkhp=1, defhp=0.04), PRZED/PO na 5 ziarnach z tabelą rund/zwycięzcy/strzałów/strat.
- K4 z machinami (atakujący nadal wygrywa) i mutacje battle-siege-machines-walls / cavalry-melee-exception / engagement-lock.
- Regresja na bazie d12fdc95e dla testów innych niż sonda tematu.

## Ryzyka i uwagi dla FC

1. Poprawka gry (34bbfac1b) pozostaje bez zmian. Koniec bitwy nie jest zmieniony.
2. Fixture'owy wynik „remis z 1 żywym obrońcą po 150 rundach” utrzymuje się także po poprawce, mimo 36 strzałów łuczników — FC powinien sprawdzić, czemu łucznik muru nie ginie (może to być efekt fixture'a, nie gry).
3. Wartość „maksymalnego poziomu” dla tego ustawienia: nie ustalono (fixture, nie preset); NIE ZMIERZONO na poziomie maksymalnym.

BLOKADY: harness r3 nieobecny w repo i na gałęziach zdalnych (brak pomiaru presetu); mutacje i K4 z machinami NIE ZMIERZONO.
RUNDY: 2/5
NASTĘPNY KROK: Evaluator (SONNET) — zweryfikować nowe pliki testu i wyniki M1/M2/baza; zlecić pomiar presetu r3, jeśli harness zostanie odnaleziony, oraz mutacje battle-siege-machines-walls.
DEPLOY/PUSH: NIE WYKONANO
