STATUS: FAIL
DOMAIN: GAME (pomiar; zero zmian w gra/)
TEMAT: R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1
GOAL: niezalezna ocena kandydata 10961f7fe (baza ed46bfefe) — pomiar bitwy recznej B5 przed/po.
ZMIANY-COMMIT: allowlista OK (git diff --name-only ed46bfefe 10961f7fe: wylacznie pliki w runs/<ID>/: 10-operator, K1-harness, dowody/*, pomiary/*). Zero zmian w gra/ i testach. Ten raport: jedyny plik tej rundy Evaluatora.
TESTY:
- tsc i 5 bramek referencyjnych NIE URUCHAMIANE: kandydat nie zmienia kodu gry (diff tylko w katalogu runu).
- Odtworzenie pomiaru: kopia gra z 10961f7fe poza repo, harness Operatora, cand shim=0, lustro, ziarno 1, move: wynik IDENTYCZNY z JSON Operatora (28 rund, winner=obronca, strikesAtk 43, strikesDef 136, atkAliveEnd 1, defAliveEnd 6, atkMoves 105, defMoves 198). Determinizm potwierdzony. Kopia usunieta.
- Wlasna sonda (kopia entry z licznikiem hp przed/po synchronicznie): hp nie zmienia sie synchronicznie nawet dla ciosow komputera (124 wywolania def, 0 spadkow) — obrazenia sa asynchroniczne, sonda nie rozstrzyga; potwierdza tylko, ze "cios" w harnessie = WYWOLANIE _doAttack, nie trafienie.
- Analiza surowych JSON (cand): w 24/24 przebiegach liczba zywych jednostek obrony NIGDY nie spada (rows per round 6/6 lub 10/10 do konca), mimo 36-78 "ciosow" gracza na przebieg.

ZARZUTY:
1. dowody/k4-tabela.md (z pomiary/bm-analyze.cjs): naglowek "wygrana obrony / ataku / limit" jest ODWROCONY wzgledem kodu (skrypt drukuje atakujacy / obronca / limit). Wiersze cand pokazuja "0 / 5 / 1" przy 5 wygranych OBRONY; baza "3 / 0 / 3" to 3 wygrane ATAKU. Raport 10-operator przepisuje to poprawnie, ale artefakt dowodowy ma bledny naglowek.
2. Metryka "ciosy" (strikesAtk/Def, rows.attacks) liczy wywolania _doAttack/_doMeleeAttack/_doRangedAttack (takze te konczace sie bez ciosu: ONE_STRIKE, mur, machiny), nie trafienia ani obrazenia. Raport uzywa jej jako "komputer zadaje 100-206 ciosow", "gra ostrzej" — niewykazane. Brak jakichkolwiek danych o HP/obrazeniach/zabitych.
3. Anomalia pominieta w interpretacji: na kandydacie obrona nie traci ANI JEDNEJ jednostki w 24/24 przebiegach, a gracz traci 5 z 6 (9 z 10). 36-78 wywolan ataku gracza bez jednego zabicia to albo realny skutek fali (gracz nie moze zabijac) albo artefakt harnessu; operator nie rozroznia i wnioskuje "komputer ostrzejszy / obrona wygrywa jak w DEFADV". Na bazie obrona traci jednostki (zywi def 5-9). Kluczowy wynik wymaga wyjasnienia przed wnioskiem w jezyku gry.
4. move == attack na kandydacie (lustro: identyczne strikes/rundy/ruchy dla 6/6 ziaren) — a w trybie "move" gracz wydal tylko 6 rozkazow marszu, mimo to atk wywoluje _doAttack od rundy 2 (atk0>def0). Albo jednostki gracza dzialaja same (sprzeczne z B5/Q90), albo to reakcje/kontrataki wliczone jako "ciosy gracza". Zrodlo wywolania niesprawdzone. Cel dispatchu "komputer nie wykonuje ruchow za gracza i nie dubluje" NIE spelniony (brak dowodu w zadna strone).
5. Stan koncowy (atkAliveEnd/defAliveEnd) pochodzi ze snapshotu NA POCZATKU ostatniej rundy (rounds.at(-1) w bm-measure.cjs), nie z konca bitwy: przy wygranej obrony atk=1 zamiast 0; "straty" zanizone o ostatnia runde. Brak strat w HP.
6. Wniosek 1 raportu "16-27 tur (srednio 22-27)": surowe dane cand to 16-31 (ziarno 2 lustro capped=31; rundy 28, 29). "Bitwa krotsza" wynika z tego, ze gracz jest wybijany bez zabicia nikogo, nie z lepszego przebiegu — sformulowanie w jezyku gry wprowadza w blad.
7. Brak kontroli AUTO i kopii "baza + tylko B5" (przyznane przez operatora): roznica baza/kandydat = cala fala B2-B6, a shim=1 na bazie zmienia strone def — wniosek o efekcie B5 niewykonalny; GOAL ("jak B5 zmienia") nieosiagniety.
8. Poziom maksymalny (ZASADA TESTOWANIA): zegar = mnoznik 8 harnessu (nie suwak indeks 9), trudnosc AI nieustawiona — NIE ZMIERZONO; nie uzasadniono, ze 8 == maksimum.

BLOKADY: brak (odtworzenie przebiegu OK).
RUNDY: ocena Evaluatora do rundy 1/5.
NASTEPNY KROK: Operator r2 — poprawic naglowek K4 (1), dodac metryke HP/obrazen/zabitych (2,3,5), ustalic zrodlo ciosow atk w trybie move (4), dodac przebieg AUTO i/lub wariant "baza+B5" (7), skorygowac wniosek (6, 8).
DEPLOY-PUSH: NIE WYKONANO
