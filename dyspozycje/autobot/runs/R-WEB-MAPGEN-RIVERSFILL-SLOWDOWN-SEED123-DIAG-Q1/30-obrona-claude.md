# R-WEB-MAPGEN-RIVERSFILL-SLOWDOWN-SEED123-DIAG-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAPGEN-RIVERSFILL-SLOWDOWN-SEED123-DIAG-Q1
GOAL: odpowiedzieć na zarzuty Evaluatora do raportu 10 (kandydat c25753f19, raport Evaluatora 13849046409372c8d03f9da51b31655dc375f9bb); bez zmiany kodu gry.
ZMIANY/COMMIT: brak zmian w gra/src i gra/data. Zmiany tylko w katalogu runs tego tematu: nowy plik 30-obrona-claude.md, nowy evidence/tabela-ziarna-baza-kandydat.txt. Czubek pracy: SHA w polu sha wyniku.
DEPLOY/PUSH: NIE WYKONANO

## 0. Zastrzeżenie korygujące raport 10

- Mediany riversFill z §5 raportu 10 (ziemia: baza 13 590, kandydat 17 451) NIE są medianami 20 ziaren z plików jsonl. Odtworzone z jsonl: ziemia baza **13 117**, kandydat **17 185,5** (stosunek 1,31; wcześniej podane 1,28). Wartość 13 590 to wynik ziarna 2026, nie mediana. Kontynenty: baza 29 346, kandydat 29 288 (stosunek 1,00), bez zmian względem raportu.
- Progi „>5× mediany bazy” liczone od poprawnej mediany 13 117: ziemia@9 baza = 13,55×, kontynenty@123 kandydat = 17,9×, ziemia@123 kandydat = 20,7×. Wniosek z §5 pozostaje bez zmian.

## 1. Odpowiedzi na zarzuty

### Zarzut 1 (tabela ziarno × baza × kandydat) — PRZYJMUJĘ
Tabela dla 20 ziaren i obu typów (riversFill, total, hash, stosunek do mediany bazy) jest w `evidence/tabela-ziarna-baza-kandydat.txt`, wygenerowana skryptem z surowych jsonl. Skrócona część ziemia (riversFill ms; baza / kandydat; stosunek kandydata do mediany bazy 13 117):

| ziarno | baza | kandydat | kand./med. bazy |
|---|---|---|---|
| 42 | 10 622 | 14 123 | 1,08 |
| 123 | 15 133 | 271 228 | 20,68 |
| 777 | 14 886 | 10 206 | 0,78 |
| 7 | 8 493 | 7 182 | 0,55 |
| 2026 | 13 590 | 16 920 | 1,29 |
| 1 | 10 588 | 11 513 | 0,88 |
| 2 | 12 634 | 19 057 | 1,45 |
| 3 | 9 968 | 22 238 | 1,70 |
| 4 | 6 650 | 14 084 | 1,07 |
| 5 | 11 749 | 19 422 | 1,48 |
| 6 | 17 398 | 50 819 | 3,87 |
| 8 | 31 446 | 30 547 | 2,33 |
| 9 | 177 754 | 44 188 | 3,37 |
| 10 | 30 095 | 16 041 | 1,22 |
| 11 | 15 256 | 7 449 | 0,57 |
| 12 | 12 644 | 17 451 | 1,33 |
| 13 | 7 252 | 21 844 | 1,67 |
| 14 | 10 094 | 14 231 | 1,08 |
| 15 | 15 537 | 51 741 | 3,94 |
| 16 | 23 258 | 10 468 | 0,80 |

Hash mapy (md5 12 znaków) dla każdego ziarna jest w pliku z tabelą; baza i kandydat różnią się na wszystkich 40 parach (zgodnie z oczekiwaniem: poprawka determinizmu zmienia świat każdego ziarna).

### Zarzut 2 (minimalna poprawka nie wdrożona; teza o strumieniu rand bez dowodu) — PRZYJMUJĘ część dotyczącą tezy, ODRZUCAM wdrożenie w tej rundzie
- PRZYJMUJĘ: zdanie „każda wersja zmienia strumień rand” jest hipotezą, nie zmierzonym faktem. Nie prototypowano ani nie mierzono żadnej łaty. Wykreślam je jako uzasadnienie. Kryteria (≤3× mediany, A=B, kształt lądu i rzeki ±10%) pozostają NIE ZMIERZONE.
- ODRZUCAM wdrożenie w tej rundzie, z powodem: propozycje z §7 raportu 10 (pominięcie ponowienia po niezmienionej sygnaturze albo twardy limit prób na łatę) zmieniają wyjście generatora dla każdego ziarna, nie tylko dla 123. Według CLAUDE.md wybór, jak zmieni się kształt map na wszystkich ziarnach, jest decyzją wpływającą na grę. Dispatch (DODATEK) wiąże wdrożenie poprawki determinizmu z pytaniem Q59 (`blokada wdrożenia`). Operator nie może tego rozstrzygnąć sam. Wdrożenie wymagałoby najpierw decyzji właściciela, a potem pełnego skanu (≥20 ziaren) po poprawce. Ten skan nie jest wykonany.
- Dispatch pkt 4 wymaga minimalnej poprawki, gdy przyczyna jest jednoznaczna i lokalna. Mechanizm jest jednoznaczny i lokalny w `enforceMaxDryLowlandPatches`. Skutek poprawki nie jest lokalny (zmienia wszystkie mapy), więc warunek „poprawka lokalna” nie jest spełniony.

### Zarzut 3 (ziarna 6, 9, 15 w pasie 3–4× mediany nie przeanalizowane) — PRZYJMUJĘ
- Z poprawnej mediany 13 117 kandydat ma: ziemia@6 = 3,87×, ziemia@9 = 3,37×, ziemia@15 = 3,94×. Wszystkie trzy są poniżej progu 5× i nie są „patologią” w sensie kryterium. Jednak wyższy średni poziom kandydata na ziemi (mediana +31%) jest realny i nie został rozłożony na przyczyny.
- NIE ZMIERZONE: liczba rund i prób `enforceMaxDryLowlandPatches` dla ziaren 6 i 15 (kandydat i baza). Nie instrumentowano tych ziaren, bo liczniki z raportu 10 były tylko dla 123 i baza@9. Wniosek „może to być łagodniejsza wersja tej samej patologii” pozostaje hipotezą.
- Proponowany krok (nie wykonany): ślad rund (`mktrace`) dla kandydata ziemia@6 i @15 oraz bazy ziemia@6 i @15.

### Zarzut 4 (jeden przebieg na parę; rozrzut ±10%) — PRZYJMUJĘ
- Jedyne powtórzenie z tej rundy, mierzone poprawnie, to baza ziemia@6: przebieg 1 = 16 320 ms, przebieg 2 = 17 422 ms (różnica 6,8%); skan = 17 398 ms. Hash bazy 8bdb2862a004 zgodny we wszystkich trzech przebiegach. Rozrzut ±7% na jednym ziarnie nie zmienia kategorii 3–4× (kandydat 3,87× przy +7% to 4,1×; progu 5× nie przekracza).
- NIE ZMIERZONE: powtórzenie przebiegów kandydata dla ziaren 6, 9, 15 oraz pełny drugi przebieg skanu 20 ziaren.

### Zarzut 5 (poziom high i inne typy map NIE ZMIERZONE) — PRZYJMUJĘ
- NIE ZMIERZONE w tej rundzie: rzeki `high` (najwyższy poziom rzek, tier `high` w `gen-helpers.ts`) dla ziarna 123 i 9 na bazie i kandydacie; pangea i małe mapy. Reguła właściciela z 2026-11-26 (poziom maksymalny) jest więc spełniona tylko częściowo: pomiary wykonano na rzekach `medium`.
- Próba pomiaru `high` została uruchomiona w tle, ale nie zakończyła się przed zamknięciem rundy. Wyniku nie podaję. Jej wynik nie wchodzi do tego raportu.

### Zarzut 6 (brak narzędzia `map-gen-regression-sections.cjs` w worktree; użyto własnego drivera) — PRZYJMUJĘ
- Stwierdzam: `gra/tools/map-gen-regression-sections.cjs` nie istnieje w tym worktree. Istnieje w commicie 5692ef970 (sprawdzone `git cat-file`). Nie użyto go, bo wymaga wersji gałęzi REGRESSION-SPLIT.
- Użyto własnego drivera `evidence/drv-timing.cjs`. Mierzy to samo (riversFill, hash mapy). Zgodność: hash bazy ziemia@6 z własnego drivera (8bdb2862a004) równa się hashowi z jsonl skanu. To potwierdza, że driver generuje tę samą mapę.

### Zarzut 7 (sformułowanie „ponawia tę samą nieudaną próbę”) — PRZYJMUJĘ
- Poprawiona formuła: enforce ponawia nieudane próby na tej samej łacie (50 heksów, over:1 w trace kandydata). Każda próba jest inna, bo `ctx.rand` i losowe tie-breaki dają inny stan. Wynik jest nieudany, łata się nie zmienia. Sygnatura próby (§7 raportu 10) opisuje ten stan precyzyjniej.

## 2. Incydent w tej rundzie (przyznaję, nie wpływa na wnioski)

- Pierwszy start pomiarów (`drv-timing.cjs` z katalogiem bazy i kandydata) zapisuje bundle jako `bundle-gra.cjs` w jednym katalogu skryptu, więc kandydat użył bundla bazy. Dowód: hash kandydata ziemia@6 = 8bdb2862a004 (hash bazy), a w skanie kandydata 8c2349310c8c. Te liczby odrzucam, nie wchodzą do tabeli ani do wniosków.
- Naprawa: `REBUILD=1` przy każdym uruchomieniu. Pomiary zakończone przed zamknięciem rundy: tylko baza ziemia@6 (dwa przebiegi, wyniki w pkt 1 zarzut 4).
- Background run został zatrzymany, żeby nie zostawić procesu po rundzie.

## 3. Bramki

Nie uruchamiano bramek (tsc, logic, tech-tree, research, unit-replace, combat, unit-power, seed-world-sort-test, sekcje determinizm/kontrakt/pangea): brak zmian w kodzie gry. NIE_ZMIERZONO.

## 4. Pliki

- `30-obrona-claude.md` (ten raport)
- `evidence/tabela-ziarna-baza-kandydat.txt` (wynik skryptu z jsonl: 20 ziaren × ziemia i kontynenty, baza i kandydat, riversFill, total, hash, stosunek do mediany bazy)

BLOKADY: decyzja właściciela Q59 przed każdą poprawką kodu (zarzut 2). Pomiary ziaren 6/9/15 (liczniki), powtórzenia kandydata, rzeki `high` i inne typy map: NIE ZMIERZONE w tej rundzie.
RUNDY: 2/5 — poprzedni werdykt: Evaluator FAIL z zarzutami 1–7 (raport 10); ta runda odpowiada na wszystkie 7.
NASTĘPNY KROK: Evaluator weryfikuje odpowiedzi i tabelę. Jeśli zamknięcie ma być bez zmian kodu, wymagane jest jedno z: (a) decyzja Q59 i osobny temat naprawczy z pełnym skanem po poprawce; (b) pomiary z pkt 3 zarzut 3, 4, 5 w osobnej rundzie.
DEPLOY/PUSH: NIE WYKONANO
