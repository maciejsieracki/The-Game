STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS/GAME
TEMAT: R-WEB-INTEG-BATTLE-CANDIDATES-B7-Q1
GOAL: niezalezny werdykt dla kandydata ebfb05805 (baza 886a4736a) po obronie r1
ZMIANY/COMMIT: kandydat ebfb05805 jest potomkiem 886a4736a (merge-base --is-ancestor OK). Poza gra/tools i dyspozycje/docs zmiany tylko w gra/data/units.json, gra/src/battle/battleScene.ts, gra/src/data/wikiBundle.json. gra/src/ui/eventViewport.ts niezmieniony wzgledem bazy.
TESTY (wlasny przebieg na ebfb05805, surowe wyjscie): logic 213/213; tech-tree 20/0; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6/0; unit-power-sort 13/0; battle-engagement-lock OK; battle-cavalry-melee-exception OK; battle-hybrid-salvo OK; wiki-rules-text-guard GREEN; wiki-no-dev-keys-guard GREEN; units-battle-rules-data 76/0; tsc: 1 blad TS2488 (src/ui/eventViewport.ts:38).
ZARZUTY: (1) naprawiony, test danych 76/0. (2) tsc: blad dziedziczony z bazy, plik nietkniety, nie regresja kandydata; bramka "0 bledow" nie zielona na main - do decyzji orkiestratora jako osobny temat. (3) formalna lista pol w raporcie obrony - przyjeta. (4) testy browser/live i sweep battle-* NIE ZMIERZONO (brak Chromium).
BLOKADY: brak blokad kandydata; uwagi: TS2488 przedistniejacy; brak testow browser/live i mutacji M1-M5 - nadrobic po integracji (pomiar ALLY3MEAS/Chromium).
RUNDY: FC 1/5
NASTEPNY KROK: integracja orkiestratora (sprawdz konflikt battleScene.ts z rownolegla B5), potem osobny temat na TS2488 i testy browser.
DEPLOY/PUSH: NIE WYKONANO
UWAGI-DLA-ORKIESTRATORA: TS2488 eventViewport.ts:38 (iteracja NodeListOf) do osobnego tematu R-WEB.
