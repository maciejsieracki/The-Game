# R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1 — raport Evaluatora (runda 3/5)

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1
GOAL: rzeki powstają zawsze w najlepszym osiągalnym wyniku; hierarchia ujść; <=3 próby; odstępy ziaren N/M z tabeli.
ZMIANY-COMMIT: oceniany 917dbc4e2 (baza 7b314562a). Pliki: gen-helpers.ts, NOWY gra/src/map/riverSeedSpacing.ts (POZA allowlistą dispatchu), test tematu, raport operatora. Nie ruszono newGameMapDefaults/data/WERSJE.

## TESTY (własne, surowe wyjście)
- tsc --noEmit: 0 błędów. logic 213/213, tech-tree 20/0, research 33/33, unit-replace 21/21, combat 6/6, unit-power 6/0.
- river-best-effort-no-all-or-nothing-test: kandydat 17 pass / 0 fail; baza z tym samym plikiem testu 13 pass / 4 fail (16 rzek z obydwoma końcami na pustyni, brak RIVER_MAX_ATTEMPTS, 614 cieków/małych bez ujścia w średniej) = czerwony→zielony OK.
- REGRESJE względem bazy 7b314562a (baza → kandydat):
  - river-sea-buffer-test: 9/0 → 7/2 (ziemia seed 99 ujścia main co <=42: worst 68; kontynenty s42 co <=7: 17 złych mas)
  - river-mouth-gap-enforce-test: 4/0 → 3/1 (kontynenty s42 co <=7: 17 złych mas, worst 18)
  - river-tree-proportion-test --quick: 56/0 → 50/6 (4x ujścia small-mass co <=7 na 84x60 kontynenty s7/42/99/2026; 2x „granica short 8–56 / pełne drzewo od 57”: zachowany=false dla masy 8 i 56)
  Raport Operatora twierdzi 9/0, 4/0, 56/0 po zmianie — NIEZGODNE z moim przebiegiem.

## ZARZUTY
1. Regresja river-sea-buffer-test 9/0 → 7/2 (gen-helpers.ts: riverHierarchyPrune + pętla prób głównej). Dowód: ziemia s99 worst 68 > 42; kontynenty s42 17 złych mas. Raport Operatora błędnie podaje 9/0.
2. Regresja river-mouth-gap-enforce-test 4/0 → 3/1 (kontynenty s42, 17 złych mas, worst 18 > 7). Raport podaje 4/0.
3. Regresja river-tree-proportion-test 56/0 → 50/6, w tym „granica short 8–56” (masa 8 i 56 zachowany=false): riverHierarchyPrune dla 'short' wymaga styku ze średnią (touchesMedium), co usuwa krótkie cieki mas 8–56 (nie mają średniej) — łamie „krótkie cieki bez zmian” i pkt 5 dispatchu. W realnym generatorze krótkie 727 → 77 (-89%).
4. Maskowanie regresji: w r1 zmieniono river-tree-proportion-test (2 asercje >=4 medium/tributary → informacyjne), ale asercje granicy short i ujść, które teraz padają, nie zostały opisane ani rozwiązane.
5. Spadek liczby rzek: realny generator (9 map Standardowy/DUŻO) małe 3790 → 2575 (-32%), krótkie 727 → 77; przy celu „rzeka powstaje zawsze” to kierunek odwrotny; raport nie podaje pomiaru po r3 (NIE_ZMIERZONO) ani porównania do 032cc1cc5.
6. Plik gra/src/map/riverSeedSpacing.ts nie jest na allowliście dispatchu (gen-helpers, generator, riverGenSwitch, testy, runs); brak uzasadnienia/rozszerzenia allowlisty.
7. Niezrealizowane (Operator sam przyznaje w BLOKADACH): skracanie krótkich cieków od źródła (pkt 4 R2); w ogóle brak skracania od źródła (pętla prób wybiera najdłuższą z <=3 tras, nie przycina); dopływy poniżej celu niezweryfikowane; ECHO R3e (dystans 2 od cudzej rzeki) niewdrożone/niezweryfikowane; bramki referencyjne i rv-measure2 przed/po (czas, lądy bez rzeki per klasa, kompletne vs częściowe drzewa, RIVFAIL) niewykonane.
8. Test hierarchii (sekcja 10) dla medium/tributary jest tautologiczny względem riverHierarchyPrune (ten sam warunek p[0] na komórkach rodzica); dla 'short' warunek testu słabszy (dowolny hex/sąsiad średniej, nie koniec dolny). Nie wykrywa regresji z zarzutu 3.
9. Czas generowania: Standardowy/DUŻO ~66–70 s na mapę (mapGen total); brak sekwencyjnego pomiaru przed/po z zapisem load, wymaganego w dispatchu.
10. Odstępy ziaren: medium sameGap/oppGap oba = N (wcześniej 5/2), small oba = M (wcześniej 1/1) — zmiana rozmieszczenia niezwiązana wprost z „zachowaj dotychczasowe zachowanie poza N i M” (oppGap 2→N); wpływ na liczbę rzek i czas nieopisany (wymóg R3f).

## NIE_ZMIERZONO
river-grid-coverage-test, map-gen-regression-test (bramka referencyjna 5), harness rv-measure2/summ.

BLOKADY: brak INFRA.
RUNDY: 3/5. NASTĘPNY KROK: runda korekty (Operator): naprawić regresje 1–3, nie usuwać krótkich cieków 8–56, wykonać pomiary.
DEPLOY/PUSH: NIE WYKONANO
