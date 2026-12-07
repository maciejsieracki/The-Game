# R-WEB-MAP-INLAND-LAKES-KEEP-ON-HIGH-WORLD-DETAIL-DESIGN-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (projekt + pomiar; bez zmian kodu gry)
TEMAT: R-WEB-MAP-INLAND-LAKES-KEEP-ON-HIGH-WORLD-DETAIL-DESIGN-Q1
GOAL: raport projektowy dla właściciela: co zmieni zostawienie małych jezior w głębi lądu na wysokiej szczegółowości świata (Q102=B). Bez implementacji.
BAZA: origin/main 032cc1cc5084c91d902ad5e943fb74f57e6dbb18; kandydat 45c93ac4a (raport rundy 1, zarzuty Evaluatora 1ffd7ab41).

## 0. Skutek dla gry (język gracza, wersja poprawiona)

- Dziś na wysokiej szczegółowości świata woda zamknięta w głębi lądu jest zawsze zamieniana w łąkę. Gracz nie widzi tam jezior.
- Wodne „kałuże” w głębi lądu powstają w trakcie kształtowania lądu, nie tylko w jednym miejscu. Na zmierzonej mapie (ziarno 1, kontynenty, ustawienia maksymalne) kałuża 14 pól pojawiła się na etapie zmiany kształtu brzegu i w kolejnych etapach zmalała do zera.
- Gdy wyłączy się samo usuwanie wody w głębi lądu, na wszystkich 7 zmierzonych mapach (6 ziaren kontynentów + 1 Pangea) w gotowej mapie nie zostaje ani jedno jezioro (`lakeCount=0`, 7 z 7 wierszy wariantu `nodel`). Oznacza to, że „zostawić jeziora” wymaga zmiany kilku etapów kształtowania lądu, a nie jednej reguły.
- Każda zmiana tych etapów zmienia resztę mapy (inny układ lądu i rzek). Na ziarnach, gdzie zmiana wykryła kałuże, mapa różni się od dzisiejszej w 2 989–5 779 polach (z ok. 14 112 wodnych); na ziarnie bez kałuży (ziarno 2) mapa jest identyczna.
- Wpływu na dostęp do wody, ujścia rzek i czas generowania nie udało się zmierzyć rzetelnie (szczegóły w §5). Rekomendacja progu z rundy 1 (R2, „≥ 6 pól”) jest WYCOFANA jako rekomendacja: nie ma jeszcze jeziora w gotowej mapie, na którym reguła mogłaby zadziałać.

## 1. Odpowiedzi na zarzuty Evaluatora (1–11)

Legenda: PRZYJĘTE = poprawione w tym raporcie i/lub w pomiarze; ODRZUCONE = brak, bo zarzut nie zgadza się z danymi (nie wystąpiło w tej rundzie).

| nr | werdykt | co zmieniono / dowód |
|---|---|---|
| 1 | PRZYJĘTE | Potwierdzone: `wyniki-kontynenty-pangea.jsonl` ma `lakeCount=0` we wszystkich 14 wierszach `nodel`. Tabela reguł §3 w rundzie 1 liczyła składowe wody w chwili wywołania usuwania (wariant `rec`), nie stan końcowy. Zdanie „0,9 jeziora na mapę” w wyniku końcowym usunięte. R2 wycofane jako rekomendacja (§0). |
| 2 | PRZYJĘTE + ZMIERZONE | Dodany pomiar śledzący (§2, plik `pomiary/trace-s1-kontynenty-nodel.json`). Kałuża 14 pól powstaje w PIERWSZYM wywołaniu `purgeInlandWaterForMultiLandTyp` przez `fillEnclosedWaterByLandNeighbors(hexes, 4)` (`gen-helpers.ts` ok. l. 4426–4430, wywołane z `generator.ts:373`), czyli zamianą wody sąsiadującej z ≥4 polami lądu w łąkę, co odcina pulę od oceanu. Zanika w `rebalanceLandFractionWithMargins` (`generator.ts:390`, 14 → 2) i `applyJaggedCoastNoise` (`generator.ts:393`, 2 → 0); ostatnie 2 pola (po drugim przejściu) usuwa `fillEnclosedWaterByLandNeighbors(hexes, 4)` w drugim `purgeInlandWaterForMultiLandTyp` (`generator.ts:396`). Inwentarz z rundy 1 pomijał `fillEnclosedWaterByLandNeighbors` jako źródło kałuż. |
| 3 | PRZYJĘTE | `generator.ts:299` jest w gałęzi `else if (typ !== 'pangea')` wewnątrz łańcucha `if (typ === 'kontynenty') … else if (typ !== 'pangea') … else …`. Dla kontynentów wykonuje się `removeSmallInlandWaterPools(…, 8)` (l. 296) i `trimEnclosedOceanOnly` — NIE `removeInlandWaterPools`. Dla pangei wykonuje się `removeInlandSeaPools` (l. 301, alias na `removeInlandWaterPools`). Sekwencja z rundy 1 była błędna: to są alternatywy. Tabela §1 poniżej poprawiona. |
| 4 | PRZYJĘTE | Pangea: w pomiarze rundy 1 `rec` ma `comps=[]` (brak składowych przy usuwaniu), a `nodel` ma `lakeCount=0`. Pomiar pangei nie mówi nic o jeziorach w sensie projektu. Dodatkowo `nodel` wyłącza przez alias również `removeInlandSeaPools` (`gen-helpers.ts:4526–4531`), co raport rundy 1 pominął. |
| 5 | PRZYJĘTE | Hak rundy 1 odczytywał `rzeka.obecna` w chwili wywołania, a rzeki są rysowane później (`clearRiverMarks` ok. `generator.ts:505`). Metryka „dotyka rzeki” jest pusta z konstrukcji. Wpływu na ujścia NIE ZMIERZONO. Reguły „nie przy rzece” (R3, R4, R6) nie mają wartości w danych. |
| 6 | PRZYJĘTE | „Kilkanaście do 30 heksów dostępu do wody na jezioro” to szacunek bez pomiaru — usuwam jako wynik. Różnice dostępu (+189, −141) nie są przypisane do szumu z dowodem: NIE ZMIERZONO (w wariancie bez usuwania nie ma jezior, więc nie ma czego porównać). Testy `freshwater-*`, `river-*` nie były uruchamiane — NIE ZMIERZONO. |
| 7 | PRZYJĘTE | Teza „przesunięcie RNG zmienia całą mapę na każdym ziarnie” jest zbyt mocna. Dane: ziarno 2 (0 składowych) — różnica 0 pól (`diff.md`). Dla pozostałych pięciu ziaren kontynentów różnice 2 989–5 779 pól (z analiza.md, kolumna `rec` vs `nodel`; to różnice całych map, nie tylko jezior). Mechanizmu (liczba wywołań losowania przed/po) NIE ZMIERZONO. Ten sam skutek wynika z pętli `rebalanceLandFractionWithMargins` i `applyJaggedCoastNoise`, których zmiana dotyka mapy niezależnie od RNG — też NIE ZMIERZONO rozdzielnie. |
| 8 | PRZYJĘTE | Konflikt progów: istniejące `removeSmallInlandWaterPools(…, 14)` (`generator.ts:395`) usuwa składowe ≤14 pól, jeśli przeżyją do tego miejsca. W śledzeniu kałuża 14-polowa znika przed l. 395 (etapy 390–393), więc obecny próg nie jest tu decydujący — ale każda reguła „zostaw ≥N” musi uwzględnić, że próg 14 działa w tym samym miejscu pipeline'u. Przeliczenie „co by było, gdyby próg zastosować wcześniej” NIE ZMIERZONO. |
| 9 | PRZYJĘTE | Czas: jeden przebieg na wariant. Wniosek „czas bez zmian” nie jest potwierdzony. Podawane wartości są ORIENTACYJNE (load 7,9–11,9 na 4 rdzeniach). Ponowne pomiary (≥6 powtórek przy czystym obciążeniu) NIE ZMIERZONO w tej rundzie. |
| 10 | PRZYJĘTE | Odtwarzanie: skrypty `pomiary/run.sh`, `patch.cjs`, `patch2.cjs`, `build.cjs` używają ścieżek scratchpadu (`/tmp/claude-0/…/q-inland`), które nie są w repo. Dodano do repo: `pomiary/trace-entry.ts` (hak śledzący jezioro/wodę na każdym etapie), `pomiary/trace-s1-kontynenty-nodel.json` i `pomiary/trace-s1-kontynenty-rec-zgrubny.json` (surowe wyniki). Kroki odtworzenia opisane w §6. Pliku `przebieg.log` nie ma w repo — nie jest potrzebny do odtworzenia wyników. |
| 11 | PRZYJĘTE | Dodano język skutku dla gry (§0), bez nazw funkcji w zdaniach o grze. Szczegóły mechanizmu zostają w §2–§4 jako osobna część „Szczegóły”. |

## 2. Pomiar śledzący (nowy w tej rundzie)

Ustawienia: Standardowy, typ „kontynenty”, ziarno 1, `worldDensity: {relief: high, rivers: high, forest: high, desert: high}` (maksimum wg zasady testowania). Wariant `nodel` (`removeInlandWaterPools` zwraca 0; reszta kodu bez zmian, kopia poza repo). Hak `__TR` po każdym przejściu generatora (`generator.ts` ok. l. 300–400, wstawiony przez skrypt; wartości liczone niezależnie od `getLakeHexSet`, żeby nie zanieczyścić cache'u tej funkcji). Jezioro = woda (Morze/PlytkieMorze) nieosiągalna od krawędzi mapy — ta sama definicja co `getLakeHexSet`.

Czas całej generacji: 50 703 ms (pojedynczy przebieg, load NIE ZMIERZONO w tym przebiegu).

Stan wodny przed i po każdym kroku (krok = wywołanie opisane w kolumnie „kto”):

| etap (gen. linia) | kto | woda (pola) | jeziora (pola) |
|---|---|---|---|
| l. 373 przed | start purge #1 | 12 619 | 0 |
| l. 373 krok P1 | fillEnclosedWaterByLandNeighbors(5) | 12 589 | 0 |
| l. 373 krok P3 | trimEnclosedOceanOnly | 12 497 | 0 |
| l. 373 krok P4 | fillEnclosedWaterByLandNeighbors(4) | 12 269 | **14** |
| l. 378 przed | enforceMapBorderOcean | 12 239 | 14 |
| l. 390 przed | rebalanceLandFractionWithMargins | 12 239 | 14 |
| l. 393 przed | applyJaggedCoastNoise | 13 605 | **2** |
| l. 395 przed | removeSmallInlandWaterPools(14) | 14 552 | **0** |
| l. 396 krok P3 (purge #2) | trimEnclosedOceanOnly | 11 395 | 2 |
| l. 396 krok P4 (purge #2) | fillEnclosedWaterByLandNeighbors(4) | 11 345 | **0** |
| l. 424–447 (klimat, brzegi) | — | 11 942 → 11 942 | 0 |
| l. 568 / 727 (końcowe) | — | 14 113 | 0 |

Wynik końcowy wariantu `nodel`: 14 113 pól wody, 0 jezior.

Wariant `rec` (dziś, zgrubny hak): jezioro 2 pola w l. 337 i 2 pola w l. 370 — usuwane przez `removeInlandWaterPools` w purgeInland (l. 340 i 373). Pełne dane zgrubne: `pomiary/trace-s1-kontynenty-rec-zgrubny.json`.

Interpretacja (dla 1 mapy, nie uogólniać bez powtórek): jezioro nie jest „usuwane” przez jeden krok; powstaje z zamknięcia zatoki przez `fillEnclosedWaterByLandNeighbors(4)`, a potem jest zjadane przez zmianę udziału lądu i wygładzanie brzegu. Druga, drobna pozostałość (2 pola) znika w ostatnim wypełnieniu.

## 3. Poprawiony inwentarz (zastępuje §1 rundy 1)

Kontynenty (`typ === 'kontynenty'`), ścieżka z `generator.ts`:
- l. 296 `removeSmallInlandWaterPools(…, 8)` + `trimEnclosedOceanOnly` (przebieg 1a). NIE `removeInlandWaterPools`.
- l. 373 `purgeInlandWaterForMultiLandTyp` — 2 × `removeInlandWaterPools` + `fillEnclosedWaterByLandNeighbors(5)` i `(4)` + `trimEnclosedOceanOnly`. Tu powstaje pula 14 pól (krok P4).
- l. 390 `rebalanceLandFractionWithMargins` — zmiana udziału lądu, zjada pulę (14 → 2).
- l. 393 `applyJaggedCoastNoise` — zjada resztę (2 → 0).
- l. 395 `removeSmallInlandWaterPools(…, 14)`.
- l. 396 i 426 `purgeInlandWaterForMultiLandTyp` (kolejne wypełnienia + usunięcia).
- l. 432 `thickenCoastAndSmoothInlets` — wewnątrz wywołuje `removeSmallInlandWaterPools(…, 8)` (kontynenty) / `(…, 24)` (pangea) i `removeInlandWaterPools` (`gen-helpers.ts:5007–5016`, 5073). W pomiarze wariantu `nodel` te wywołania też są wyłączone.

Pangea (`typ === 'pangea'`): l. 301 `removeInlandSeaPools` → `removeInlandWaterPools` (alias, `gen-helpers.ts:4526–4531`) + `maxInlandPoolSize: 24` w `finalizeCoastAndInlandWater`. W pomiarze pangei nie było składowych do usunięcia (`rec` comps=[]).

Pozostałe typy (`ziemia`, `wyspy` itp.): l. 299 `removeInlandWaterPools` — nie były mierzone.

## 4. Projekt progu — status

- Rekomendacja R2 (≥6 pól) z rundy 1 WYCOFANA: zarzut 1 i 8 pokazały, że na mapie nie ma jeziora, które reguła mogłaby zostawić. Składowe 13 i 14 pól z danych rundy 1 są produktem pośredniego stanu, nie gotowym jeziorem.
- Warunek przed jakąkolwiek regułą: zdecydować, czy jezioro ma przetrwać etapy 390–396 (zmiana udziału lądu i wygładzanie). To zmienia logikę udziału lądu, nie tylko jednego usuwania. NIE ZMIERZONO, jak to wpływa na udział lądu 30% (pilnowany przez `enforceTargetDryLandFraction`/`rebalance…`).
- Reguła „nie przy rzece” nie jest oceniona (zarzut 5).

## 5. Czego nie zmierzono (NIE ZMIERZONO)

- Wpływ na dostęp do wody (`hasFreshwaterAccess`) w wariancie z jeziorami — brak jezior w wariancie bez usuwania, więc brak danych.
- Wpływ na ujścia i zakończenia rzek — rzeki powstają później niż usuwanie, a w śledzeniu nie mierzono rzek.
- Czas generowania przy czystym obciążeniu, ≥6 powtórkach.
- Ziarna 2–6 i Pangea w śledzeniu (tylko ziarno 1 kontynenty).
- Liczba wywołań losowania przed i po zmianie (teza RNG z rundy 1 — usunięta jako nieudowodniona).
- Poziomy „niska” i „średnia” (nie wymagane).
- Testy `freshwater-*`, `river-*`, `map-coast-buffer-test` — nie uruchamiane (brak zmian w `gra/`).

## 6. Odtworzenie pomiaru śledzącego

Kopia `gra/src` i `gra/data` z kandydata do katalogu roboczego poza repo; w `src/map/generator.ts` wstawić przed każdą linią 370–400 zaczynającą się od wywołania funkcji (`(globalThis as any).__TR?.("L<nr>", hexes, width, height);`) i przed/po krokach `purgeInlandWaterForMultiLandTyp` w `gen-helpers.ts` hak `__TR` (P1–P4). W `removeInlandWaterPools` dodać `return 0;` (wariant `nodel`). Plik wejściowy: `pomiary/trace-entry.ts` (skopiować jako `tools/entry.ts`), esbuild 0,24, bundle `--platform=node --format=cjs`, uruchomienie `Q_SEED=1 Q_TYP=kontynenty node bundle.cjs`. Wyniki porównywać z `pomiary/trace-s1-kontynenty-nodel.json`.

## 7. Konsekwencje implementacyjne i testowe (tylko do decyzji, bez implementacji)

- Zostawienie jezior wymaga zmiany co najmniej: (a) kroku `fillEnclosedWaterByLandNeighbors(…, 4)` w purgeInland, (b) zmiany udziału lądu (`rebalanceLandFractionWithMargins`) lub ochrony jezior przed nim, (c) `applyJaggedCoastNoise`, (d) progu 14 w l. 395. Każda zmiana przesuwa mapę dla każdego ziarna z kałużą.
- Testy zmieniłyby się: mapy regresyjne (kontynenty i pangea), `freshwater-*`, `river-*`, `map-coast-buffer-test`, `pangea-river-interior-test`; potrzebny nowy test: „jezioro ≥ N pól przetrwa generowanie i nie dotyka krawędzi mapy”.
- Poziomy „niska”/„średnia” (Q101=B) nie powinny zmieniać tej ścieżki — do potwierdzenia testem przy implementacji.

## 8. Pliki

- Raport: `dyspozycje/autobot/runs/R-WEB-MAP-INLAND-LAKES-KEEP-ON-HIGH-WORLD-DETAIL-DESIGN-Q1/30-obrona-claude.md`
- Raport rundy 1 (historyczny, poprawiony tutaj): `dyspozycje/autobot/runs/R-WEB-MAP-INLAND-LAKES-KEEP-ON-HIGH-WORLD-DETAIL-DESIGN-Q1/10-operator-claude.md`
- Pomiar śledzący: `dyspozycje/autobot/runs/R-WEB-MAP-INLAND-LAKES-KEEP-ON-HIGH-WORLD-DETAIL-DESIGN-Q1/pomiary/trace-entry.ts`, `…/pomiary/trace-s1-kontynenty-nodel.json`, `…/pomiary/trace-s1-kontynenty-rec-zgrubny.json`
- Dane rundy 1: `…/pomiary/wyniki-kontynenty-pangea.jsonl`, `…/pomiary/analiza.md`, `…/pomiary/diff.md`

TESTY: bez testów gry (brak zmian w `gra/`). Dodatkowo: 1 generacja trace (kontynenty, ziarno 1, wariant nodel, maksimum), 1 generacja zgrubna (rec). Wyniki z surowego wyjścia `trace-s1-kontynenty-nodel.json`.
BLOKADY: brak pomiaru dla ziaren 2–6 w śledzeniu; brak pomiaru czasu z powtórkami; brak pomiaru rzek i dostępu do wody (§5).
RUNDY: 2/5 — wynik: PASS-WITH-NOTES (zarzuty 1–11 przyjęte; 2 wsparte nowym pomiarem; zmian w kodzie gry brak).
NASTĘPNY KROK: orkiestrator decyduje, czy ten temat zamknąć jako raport projektowy z zaleceniem „najpierw zmiana udziału lądu / ochrony jezior” przed pytaniem do właściciela; pytanie ABC o sam wybór progu dopiero po pomiarze dostępu do wody i rzek (osobny temat).
DEPLOY/PUSH: NIE WYKONANO
