# R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1 — Final Control, runda 3/5

STATUS: FAIL
DOMAIN: GAME (diagnoza)
TEMAT: R-WEB-DIAG-BATTLE-SIEGE-STALL-150-ROUNDS-ON-B7-Q1
GOAL: ustalic przyczyne zastoju oblezenia na B7 i sklasyfikowac (a) zamierzone wg M1/M2 / (b) blad / (c) pulapka.
ZMIANY/COMMIT: kandydat 0324314bb3c27b802f54ca43aabb698e9239097a. `git merge-base --is-ancestor ebfb05805 0324314bb` = TAK. `git diff --name-only ebfb05805 0324314bb`: 0 plikow poza katalogiem runu, 0 plikow w gra/ (allowlista OK, kandydat kodowo tozsamy z baza). Raport FC: ten plik.
TESTY: tsc i 5 bramek referencyjnych NIE URUCHOMIONE: w worktree brak gra/node_modules, a kandydat nie zmienia gra/ (wynik tozsamy z baza ebfb05805 z definicji; brak wlasnego surowego wyjscia). Testow tematu nie powtarzano. Liczby z raportu Operatora (28/27, remis 150 rund, 0 poleglych) nie zweryfikowane wlasnym przebiegiem.

## Ocena zarzutow Evaluatora (bez etykiet rol)
1. K4 (machiny): NAPRAW. Dispatch r2 pkt 3 wymagal scenariusza w kopii; obrona przyznaje NIE ZROBIONO. Bez tego nie wiadomo, czy zastoj = brak machin (zgodne z M2).
2. Izolacja B3 18519ecfa: NAPRAW. Pkt 4 dispatchu; brak pol-cofniec salwa/_doAttack/canShoot/M2; brak pola rounds sprzed B3.
3. Dlaczego lucznicy atakujacego nie robia kroku: NAPRAW. Glowna zagadka (pkt 1) bez odpowiedzi; obrona potwierdza, ze miejsce zatrzymania w _bestForwardStep/routingu aktywacji nie jest zweryfikowane.
4. Zabojca def5 i bierna konnica: NAPRAW (pkt 2 dispatchu: zdarzenie w logu wymagane). Okno rund 40-50 i domysl nie wystarczaja.
5. Brak klasyfikacji (a)/(b)/(c): NAPRAW. Zadanie wprost wymaga klasyfikacji po dowodzie; status obnizony do FAIL przez obrone jest sluszny.
6. Tryb auto vs skip: NAPRAW (czesciowo). Zastoj w realnej grze nieustalony; dispatch dopuszczal nohup.
7. Brak surowego wyjscia bramek: ODDAL (uwaga), bo diff nie dotyka gra/; do uzupelnienia w nastepnej rundzie.

## Ocena
Cel diagnozy (przyczyna + klasyfikacja) nie osiagniety; obowiazkowe punkty 1-4 dispatchu r2 niewykonane. To nie BLOCK (praca wykonalna), tylko FAIL: wraca do Operatora z tym samym ID.

BLOKADY: brak techniczny; brak node_modules w worktree FC (bramki nie uruchomione).
RUNDY: 3/5 (zuzyte 3; zostaja 2).
NASTEPNY KROK: runda 4/5, ten sam ID: (1) instrumentacja _rangedAction/_rangedForwardStep/_bestForwardStep (powod braku kroku dla atk10); (2) K4 z machinami; (3) izolacja B3 pol-cofnieciami (ziarna 1,3,5, pole rounds); (4) zdarzenie smierci def5; (5) auto w tle (nohup); (6) surowe wyjscie tsc i bramek; dopiero potem klasyfikacja i warianty dla wlasciciela. Pytan do wlasciciela nie zadawac.
DEPLOY/PUSH: NIE WYKONANO
