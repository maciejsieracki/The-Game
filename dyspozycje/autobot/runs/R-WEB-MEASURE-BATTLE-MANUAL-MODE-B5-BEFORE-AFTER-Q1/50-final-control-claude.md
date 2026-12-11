STATUS: FAIL
DOMAIN: GAME (pomiar; zero zmian w gra/)
TEMAT: R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1
GOAL: zmierzyc, jak B5 zmienia bitwe reczna wzgledem bazy (tury, rozkazy, wynik, straty, brak dublowania ruchow przez komputer); >=6 ziaren, >=2 sklady.
ZMIANY/COMMIT: kandydat a1fe4356b, baza ed46bfefe. `git merge-base --is-ancestor ed46bfefe a1fe4356b` = OK. `git diff --stat`: 13 plikow, 490 wstawien, wszystkie pod dyspozycje/autobot/runs/R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1/ (allowlista OK, gra/ nietkniete).
TESTY:
- tsc / 5 bramek referencyjnych: NIE URUCHOMIONO, bo gra/ bez zmian (diff nie dotyka kodu gry).
- Przeliczenie tabeli: `node pomiary/bm-analyze.cjs dowody/cand-shim0.json dowody/base-shim1.json dowody/base-shim0.json` dziala i odtwarza k4-tabela.md (cand lustro move 0/5/1, tury 26.83, obronca zywy 6.00).
- Harness zmieniony po rundzie 1 (bm-entry.ts: endAlive; bm-measure.cjs) NIGDY nie uruchomiony; kopie /home/user/vb-bmq1-base i -cand nie istnieja (jest tylko vb-bmq1-out). Zmiana nieprzetestowana, brak nowych danych.

## Ocena zarzutow (obrona przyjela wszystkie)
1 (naglowek K4 odwrocony): ODDAL, zamkniete. Poprawione i sprawdzone przeliczeniem.
2 (ciosy = wywolania, brak HP): wniosek wycofany, ale brak HP/obrazen/zabitych nadal uniemozliwia wnioski o sile komputera. Otwarte jako BLOKADA.
3 (obronca bez strat 24/24 na kandydacie): ODDAL jako uwaga, lecz to najwazniejsze znalezisko: moze byc blad gry. Przyczyna NIEROZSTRZYGNIETA.
4 (move == attack w lustrze, brak atrybucji): uwaga. Cel "komputer nie dubluje ruchow gracza" NIEWYKAZANY.
5 (stan koncowy z poczatku ostatniej rundy): NAPRAW tylko w kodzie, bez przebiegu. Dane w tabeli nadal zanizaja straty o ostatnia runde. Otwarte.
6 (zakres tur): ODDAL, poprawione w tekscie.
7 (brak AUTO i kopii baza+tylko B5): NAPRAW, NIE naprawione. Pomiar mierzy cala fale B2-B6, nie B5; to istota GOAL.
8 (poziom maksymalny): NAPRAW, NIE naprawione. speedMul 8 to mnoznik harnessu, nie suwak gry (indeks 9); trudnosc AI nie ustawiona; zasada testowania na maksimum niespelniona.

## Uzasadnienie werdyktu
GOAL (efekt B5 przed/po) nie osiagniety: B5 nie wyodrebniono (7), brak odniesienia AUTO, nie spelniono zasady testowania na poziomie maksymalnym (8), metryka strat zaniza ostatnia runde (5), brak HP (2). Dispatch zakazywal odkladania zakresu, a obrona zostawia kroki orkiestratorowi. Obserwacja "obronca nie traci jednostek 24/24" jest wartosciowa, ale bez HP nie odroznia bledu gry od artefaktu harnessu. Raport uczciwie oznacza NIE ZMIERZONO, jednak zakres niezrealizowany, wiec FAIL, nie PASS-WITH-NOTES.

## BLOKADY
Zarzuty 5 (przebieg), 7, 8; zarzut 2 (HP) potrzebny do rozstrzygniecia 3.

## RUNDY
Final Control po rundzie 2/5 (obrona). Pozostaje do 3 rund.

## NASTEPNY KROK
Runda Operatora z TYM SAMYM ID: odtworzyc kopie poza repo (base, cand, baza+B5-only, AUTO), dodac HP/zabici do harnessu, uruchomic z endAlive przy maksymalnych ustawieniach (suwak predkosci 9, najwyzsza trudnosc AI), wyjasnic anomalie obroncy (KANDYDAT-BLAD-GRY, bez pytania do wlasciciela).

## UWAGI-DLA-ORKIESTRATORA
Anomalia "obronca bez strat na kandydacie ed46bfefe (24/24)" moze byc bledem gry (ciosy gracza bez skutku); po potwierdzeniu z HP warto zalozyc temat R-WEB-*.

DEPLOY/PUSH: NIE WYKONANO
