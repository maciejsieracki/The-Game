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

---

# Runda 3 — obrona Operatora (odpowiedź na FAIL Evaluatora, kandydat 81a3ce537)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAPGEN-RIVERSFILL-SLOWDOWN-SEED123-DIAG-Q1
GOAL: odpowiedzieć na zarzuty 1–6 Evaluatora; usunąć spowolnienie riversFill przy nierozwiązywalnych łatach bez utraty determinizmu i bez zmiany kształtu lądu.
ZMIANY/COMMIT: commit 59cdb5af9 — `gra/src/map/gen-helpers.ts` (pamięć porażek łat zależna od stanu sieci rzek; eksport narzędzi testowych) i `gra/tools/map-gen-dry-patch-perf-test.cjs` (asercje jednostkowe pamięci, czas ziemia@123 i @9 <= 3× mediany bazy, determinizm, tryb `--control`). Dowody pomiarowe: `evidence/r3/`. Wszystkie pomiary na commicie 59cdb5af9.
TESTY (wyniki z surowych logów):
- `node gra/tools/map-gen-dry-patch-perf-test.cjs` → `evidence/r3/perf1.log`: 3× PASS pamięci; ziemia@123 32 592 ms (ratio 2,48× mediany bazy 13 117; limit 39 351 ms); ziemia@9 19 199 ms (1,46×); determinizm hash 9c6e20c7 === 9c6e20c7; WYNIK: OK.
- Kontrola czerwona `--control` (pamięć wyłączona) → `evidence/r3/control.log`: ziemia@123 145 595 ms i 150 513 ms (dwa przebiegi), oba > 39 351 ms.
- `tsc --noEmit` w gra/: exit 0.
- Skan 20 ziaren × {ziemia, kontynenty}, standardowy, rzeki medium, poprawka → `evidence/r3/scan-ziemia.txt`, `scan-kont.txt`.
- Rzeki high (najwyższy poziom rzek, DENSITY rivers:'high'): ziarno 123 i 9, poprawka → `evidence/r3/fix-high.txt`; kandydat r1 (bez poprawki) → `evidence/r3/r1-high.txt`.
- Bramki logic 213, tech-tree 20, research 33, unit-replace 21, combat 6, unit-power 6/0, seed-world-sort-test, sekcje determinizm/kontrakt/pangea: NIE_ZMIERZONO w tej rundzie (poza tsc).
BLOKADY: brak. Decyzja Q59 (zmiana świata przez SEED1ND) pozostaje osobna i nie jest zależna od tej poprawki.
RUNDY: 3/5 — poprzedni werdykt Evaluatora: FAIL (zarzuty 1–6, raport e0117e53).
NASTĘPNY KROK: Evaluator weryfikuje commit 59cdb5af9 i tabele w evidence/r3. Nota dla orkiestratora: margines czasu testu (zarzut 1) i rozstrzygnięcie Q59 przed wdrożeniem na ROBOCZĄ.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty

### Zarzut 1 (test czasu bez czerwonej kontroli; zapas około 1,4×) — PRZYJMUJĘ (kontrola), ODRZUCAM zmianę progu
- Dodano tryb `--control`: pamięć porażek wyłączona (`setDryPatchFailMemoForTests(false)`), ziemia@123 = 145 595 ms i 150 513 ms, oba powyżej limitu 39 351 ms. Czerwona kontrola jest w teście, nie tylko w raporcie (`evidence/r3/control.log`).
- Margines: ziemia@123 = 32 592 ms w teście (2,48× mediany) i 31 134 ms w skanie (2,37×), czyli zapas ok. 1,2× do limitu 3×. Ziemia@9 = 19 199 ms (1,46×). Dwa przebiegi ziemia@123 różnią się o 4,5%.
- Próg 3× pochodzi z dispatchu, a dispatch zabrania zmiany progów testów, więc nie zmieniam go. Ryzyko przeciążenia maszyny zostaje jako nota dla orkiestratora.

### Zarzut 2 (pamięć porażek porzuca łatę na stałe; brak testu pozytywnego) — PRZYJMUJĘ (kod i test)
- Zmiana w `tryDryPatchWithFailMemo`: budżet MAX_DRY_PATCH_FORCE_FAILS=2 odnawia się, gdy zmienia się sygnatura sieci rzek w masie (`riverStateSignature`: liczba heksów z rzeką + FNV-1a po kluczach w kolejności iteracji zbioru, deterministyczna). W tym samym stanie łata dostaje najwyżej 2 próby (z losowym tie-breakiem), po zmianie stanu dostaje nowy budżet. Łata nie jest porzucana na stałe.
- Test jednostkowy pozytywny (`perf1.log`, 3× PASS): (a) w tym samym stanie najwyżej 2 próby; (b) zmiana sieci ponawia próbę; (c) łata rozwiązywalna — druga próba udana zwraca true, czyli nie jest porzucona.
- Skutek na mapach: patrz zarzut 6 (skan).

### Zarzut 3 (raport R2.3 niespójny z tabelą) — PRZYJMUJĘ
- Liczby z tabeli `evidence/r2/tabela-ziemia.txt` (kandydat r1 vs baza, N=21): riverHexes mediana −2,0%, max |Δ| 16,5%; paths mediana −2,9%, max |Δ| 16,9%. Zdanie w raporcie 10 („mediana −0,1…−0,2%, maksimum 10,9%/10,4%”) jest błędne; tym raportem je zastępuję.
- Dla poprawki (fix vs r1, ten sam zestaw 20 ziaren ziemia, `evidence/r3/stats-ziemia.txt`): riverHexes mediana 0,0%, max |Δ| 0,9%; paths mediana 0,0%, max |Δ| 1,6%. Poprawka nie zmienia sieci rzek ponad szum; różnica względem bazy pochodzi z kandydata r1 (SEED1ND), nie z tej poprawki.
- Dla kontynentów porównanie rzek fix vs r1 NIE_ZMIERZONO w tej rundzie (patrz zarzut 6).

### Zarzut 4 (zasada maksimum: rzeki high nie zmierzone) — PRZYJMUJĘ (pomiar wykonany, baza high NIE_ZMIERZONO)
- Przyjmuję rzeki `high` jako poziom maksymalny (najwyższy tier w DENSITY; inne tiery nie są maksimum).
- Poprawka, high: ziemia@123 = 13 627 ms (riverHexes 1310, paths 77), ziemia@9 = 9 298 ms (1007/53). Dane: `evidence/r3/fix-high.txt`.
- Kandydat r1 bez poprawki, high: ziemia@123 = 23 934 ms, ziemia@9 = 19 106 ms (`evidence/r3/r1-high.txt`). Patologia w high jest wyraźnie mniejsza niż w medium (medium r1: ziemia@123 = 291 455 ms; ziemia@9 = 50 750 ms).
- Czas bazy dc4149b70 na high NIE_ZMIERZONO (nie wykonano). Wniosek o skali spowolnienia w high opiera się tylko na porównaniu r1 vs poprawka.

### Zarzut 5 (zmiana terrHash względem r1 w 17 z 21 ziaren) — PRZYJMUJĘ jako notę, ODRZUCAM jako naruszenie
- Kształt lądu jest stały dla typu `ziemia` (maska lądu to stała mapa typu). Dla wszystkich 20 ziaren landShare = 0,1527, masses = 17, dominant = 0,6056, bboxFill = 0,3924, coastRatio = 15,375. Wartości są identyczne dla fix i r1 (20/20 ziaren, kolumna „land-shape same as r1” w `stats-ziemia.txt`).
- terrHash (typy terenu i nakładki) fix vs r1 jest identyczny w 19 z 20 ziaren. Różni się tylko ziarno 123, gdzie poprawka zmienia przebieg strumienia rand po dotkniętej łacie. Wcześniejsze rozbieżności 17/21 dotyczyły bazy vs r1, czyli wpływu poprawki SEED1ND (86932f8fd), a nie tej poprawki.
- Uwaga do decyzji Q59: zmiana map wynika z SEED1ND, nie z tej poprawki.

### Zarzut 6 (nie odtworzono pełnego skanu 20 ziaren × 2 typy) — PRZYJMUJĘ (skan wykonany)
- Skan 20 ziaren (1–16, 42, 123, 777, 2026) × {ziemia, kontynenty}, standardowy, rzeki medium, poprawka 59cdb5af9: `evidence/r3/scan-ziemia.txt` i `scan-kont.txt` (surowe linie RES).
- Ziemia: mediana riversFill 9 968,5 ms = 0,76× mediany bazy (13 117 ms); max 31 134 ms (ziarno 123) = 2,37× mediany bazy; min 4 641 ms (ziarno 11). Żadne ziarno nie przekracza 5× mediany bazy. Ziemia@9 = 19 094 ms (1,46×); baza ziemia@9 = 177 754 ms (13,55×).
- Kontynenty: mediana 23 251 ms = 0,79× mediany bazy (29 346 ms); max 74 448 ms = 2,54× mediany bazy; min 8 711 ms. Żadne ziarno nie przekracza 5× mediany bazy.
- Dwa kryteria z dispatchu spełnione: nie ma ziarna > 5× mediany bazy, a mediana nie jest gorsza o więcej niż 15%.
- NIE_ZMIERZONO w tej rundzie: riverHexes/paths kontynentów vs r1 i vs baza; terrHash kontynentów vs r1 (przebieg r1 kontynentów przerwany limitem czasu rundy).

## Zmiany względem poprzedniej rundy
- Patche `riversfill-fix-on-base.patch` i `riversfill-fix-on-cand.patch` z rundy 2 są nieaktualne (dotyczą poprzedniej wersji pamięci). NIE_ZMIERZONO: nakładka na bazę dc4149b70 nie została ponownie zrobiona w tej rundzie.
- Driver pomiarowy: metryki kształtu lądu dodano do kopii drivera r2 (`evidence/r3/drv-r3.cjs`). Zbiór wód: `morze`, `plytkie_morze` (wcześniejszy przebieg liczył też `laka` jako wodę; ten błąd naprawiono przed skanem).

## Pliki (ta runda)
- `gra/src/map/gen-helpers.ts`, `gra/tools/map-gen-dry-patch-perf-test.cjs` (commit 59cdb5af9)
- `dyspozycje/autobot/runs/R-WEB-MAPGEN-RIVERSFILL-SLOWDOWN-SEED123-DIAG-Q1/30-obrona-claude.md` (ten raport)
- `evidence/r3/`: perf1.log, control.log, scan-ziemia.txt, scan-kont.txt, r1-ziemia.txt, r1-high.txt, fix-high.txt, stats-ziemia.txt, stats-kont.txt, drv-r3.cjs

DEPLOY/PUSH: NIE WYKONANO
