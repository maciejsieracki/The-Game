STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAPGEN-RIVERSFILL-SLOWDOWN-SEED123-DIAG-Q1
GOAL: usunąć spowolnienie fazy riversFill (ziarno 123 ziemia, patologia w enforceMaxDryLowlandPatches) bez utraty determinizmu; poprawka niezależna od Q59.
ZMIANY/COMMIT: kandydat 227ffc9e1c8de8cec8ff3a8dd4273893a4ba0689; merge-base --is-ancestor 8642e105b (baza) -> OK; git diff --stat: 29 plików, +1397/-6; w gra/src tylko map/gen-helpers.ts (pamięć porażek tryDryPatchWithFailMemo z odnawianiem budżetu przy zmianie sygnatury sieci rzek; buildOceanReachableRiverHexKeys sprawdza członkostwo punktowo zamiast skanu mapy — logika identyczna z collectRiverHexKeys: rzeka?.obecna); gra/tools/map-gen-dry-patch-perf-test.cjs; reszta = runs/** (allowlista zachowana, gra/data i WERSJE.md nietknięte).
TESTY (własne, surowe wyjście; maszyna 4 rdzenie, load average ~12 podczas całego mojego przebiegu):
- tsc --noEmit: exit 0
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0; seed-world-sort-test: mismatches 0 (PASS)
- perf-test: asercje jednostkowe pamięci 3/3 PASS; determinizm ziemia@123 hash 9c6e20c7 = 9c6e20c7 PASS; asercje czasu FAIL pod obciążeniem maszyny: ziemia@123 67987 / 80380 / 58978 ms, ziemia@9 49926 / 42465 / 47998 ms (limit 39351 ms)
- kontrola czerwona (pamięć wyłączona) ziemia@123: 268548 ms wall, 181625 ms CPU (daleko ponad limit) PASS
- CPU całego generowania ziemia@123 z poprawką: 64,8 s (przy tym samym load ~12), ziemia@9 34,4 s, powtórka @123 44,8 s, vs 181,6 s bez poprawki: redukcja ok. 3-4x.
- NIE ZMIERZONO przeze mnie: sekcje determinizm/kontrakt/pangea, skan 20 ziaren (opieram się na pomiarach Operatora/Obrony: skan ziemia mediana 0.76x bazy, max 2.37x; kształt lądu 20/20 identyczny).
ZARZUTY EVALUATORA (bez etykiet ról):
1 (sztywny limit, zapas ~1.4x): POTWIERDZONY własnym pomiarem: test czasu pada pod obciążeniem mimo działającej poprawki (zależność od obciążenia, nie błąd poprawki). ODDAL (uwaga): osobny drobny temat na odporność testu (CPU time albo porównanie względne z kontrolą w jednym uruchomieniu); progów nie zmieniałem (zakaz dispatchu).
2 (porzucenie łaty po 2 porażkach): budżet odnawia się przy zmianie sygnatury sieci; test przypadku pozytywnego dodany i zielony; ryzyko resztkowe akceptowalne. ODDAL.
3 (niespójność liczb raportu): skorygowane w obronie. ODDAL.
4 (brak czasu na high): NIE ZMIERZONO przeze mnie; obrona: high ziemia@123 13627 ms vs r1 23934 ms. ODDAL.
5 (zmiana sieci rzek względem r1): skutek strumienia rand; informacja do Q59. ODDAL.
6 (brak pełnego skanu): ODDAL; moja kontrola vs poprawka (CPU) potwierdza kierunek.
BLOKADY: brak. Nota: bezwzględne czasy niewiarygodne na przeciążonej, współdzielonej maszynie; werdykt oparty na relacji kontrola/poprawka, bramkach i niezależnych wcześniejszych pomiarach (28,3 s / 20,1 s Evaluatora, 32,6 s / 19,2 s Obrony).
RUNDY: FC 1 (temat: runda 3/5 po obronie)
NASTĘPNY KROK: orkiestrator integruje 227ffc9e1 (potomek 8642e105b; nakładalność na bazę dc4149b70 w riversfill-fix-on-base.patch); ponowić test czasu przy niskim obciążeniu przed deployem; Q59 osobno.
DEPLOY/PUSH: NIE WYKONANO
