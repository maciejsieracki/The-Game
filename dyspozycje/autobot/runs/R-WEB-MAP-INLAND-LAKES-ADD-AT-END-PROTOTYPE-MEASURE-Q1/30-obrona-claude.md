# R-WEB-MAP-INLAND-LAKES-ADD-AT-END-PROTOTYPE-MEASURE-Q1 — raport obrony (runda 2)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar prototypu na kopii generatora; zero zmian w gra/ w repo)
TEMAT: R-WEB-MAP-INLAND-LAKES-ADD-AT-END-PROTOTYPE-MEASURE-Q1
GOAL: czy i jakim kosztem da się dodać małe jeziora w głębi lądu jako OSTATNI krok generowania (prototyp na kopii), tak by mapa i rzeki pozostały spójne. Odpowiedź liczbami na 6 ziaren Kontynenty + 1 Pangea, ustawienia maksymalne.
ZMIANY/COMMIT: allowlista runs/…/** (bez gra/). Pliki: `pomiary/prototyp-lakes-end.patch` (v1), `pomiary/prototyp-lakes-end-v2.patch` (v2, REKOMENDOWANY), `pomiary/build-kopie.sh`, `pomiary/build-bundle.cjs`, `pomiary/entry*.ts`, `pomiary/run-*.sh`, `pomiary/analiza.cjs`, surowe wyniki w `pomiary/surowe/`, `pomiary/surowe-jezioro/`, `pomiary/v2-surowe/`, `pomiary/testy-surowe/`. Commit: patrz `git log -1` na gałęzi (sha w polu sha orkiestratora).
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedź na zarzuty Evaluatora

1. **K2 — brak patcha i skryptu budującego w kandydacie — PRZYJĘTE, naprawione.** Dodano `pomiary/prototyp-lakes-end.patch` (v1). Dowód: `patch -p1` nałożony na czystą kopię `git archive 1a571aee1 gra` daje `src/` bajt-identyczne z prototypem `/home/user/vb-lakes-end/src` (diff -r bez różnic). Skrypt `pomiary/build-kopie.sh <KAT> [PATCH]` odtwarza kopię z commita bazy (bez zakodowanych ścieżek usuniętych; jedynie domyślny ESB_NM wskazuje na node_modules z esbuild). Dodatkowo v2 (patrz pkt 3) z tym samym skryptem: po zbudowaniu z patcha `src/` identyczny z ręcznie edytowaną kopią.

2. **K3 — brak pomiarów — PRZYJĘTE, wykonane.** Surowe wyniki: `pomiary/surowe/*.json` (v1: baza ×3, prototyp A ×3, prototyp B ×1, kontrola OFF ×1), `pomiary/surowe-jezioro/` (dostęp do wody), `pomiary/v2-surowe/` oraz `pomiary/out3` (v2). Zestawienie: `pomiary/surowe/ANALIZA.txt`. Wszystkie liczby z surowego wyjścia `node` (bundle harnessu `entry.ts`/`entry-jezioro.ts`), nie z pamięci.

3. **K4 — brak testów generatora — PRZYJĘTE, wykonane dla bazy, v1 i v2.** Test v1 ujawnił **regresję**: `river-sea-buffer-test` (prototyp v1) FAIL 2 asercje („główne nurty respektują bufor 2 hex”: kontynenty 42 — 1 zły; ziemia 99 — 1 zły). Przyczyna (zmierzona, `entry-buforrzek.ts`): jezioro mogło powstać w odległości ≤2 od heksu rzeki głównej. **Poprawka v2**: kandydat jeziora nie może leżeć w odległości ≤2 od heksu rzeki (w tym `rzeka.obecna`). Po v2 `river-sea-buffer-test` 9/9 PASS (jak baza). Wszystkie pozostałe testy v2: bez nowych czerwonych.

4. **K5 — brak rekomendacji — PRZYJĘTE.** Patrz sekcja REKOMENDACJA.

5. **Brak raportu 10-operator-claude.md — PRZYJĘTE.** Ten plik (nazwa `30-obrona-claude.md`, zgodnie z poleceniem obrony).

6. **K1 — patch cytowany jako istniejący, teza „rzeki nie są przeliczane” niezweryfikowana — PRZYJĘTE.** Patch istnieje (pkt 1). Teza sprawdzona danymi: liczba ścieżek rzek (`riverPaths`) i heksów rzek (`riverHexes`) jest **identyczna** z bazą na 7/7 mapach (v1 i v2; np. kontynenty 42: 704 ścieżek / 2844 heksów; pangea 42: 369 / 2474). Ta sama liczba heksów lądu przy rzece w v2 na 7/7 mapach (np. kontynenty 42: 4138 = 4138). **NIE ZMIERZONO**: identyczności pozycyjnej (ta sama lista heksów) — sprawdzono tylko liczności. K1 o miejscu wstawienia (po l. 781, po rzekach) — bez zmian; w v2 dodano tylko warunek sąsiedztwa.

## Wynik główny (K3, v2 = rekomendowany wariant A: 3–5 pól)

Ustawienia maksymalne we wszystkich pomiarach: worldDensity = high (zasoby, rzeki, pustynia, las, rzeźba), worldDetail = high, rozmiar Standardowy. Typy: kontynenty ziarna 42, 1, 7, 123, 777, 2024; pangea 42. Maksimum „gęstości” rozumiane jako `high` (najwyższy poziom w harnessie); nie zmierzono innych poziomów (zgodnie z zasadą).

| mapa | lądy baza → v2 | jeziora (szt.) | heksy wody śródlądowej | lądy przy jeziorze (przybliżenie dostępu do wody) | rzeki (ścieżki / heksy) baza=v2 | czas r1 baza / v2 [ms] |
|---|---|---|---|---|---|---|
| kont 42 | 6047 → 6021 | 6 | 26 | 73 | 704 / 2844 | 31256 / 30359 |
| kont 1 | 6048 → 6024 | 6 | 24 | 64 | 747 / 2621 | 29374 / 26679 |
| kont 7 | 6048 → 6026 | 6 | 22 | 63 | 738 / 2927 | 31939 / 25770 |
| kont 123 | 6047 → 6026 | 6 | 21 | 63 | 631 / 2630 | 35635 / 37764 |
| kont 777 | 6048 → 6024 | 6 | 24 | 68 | 706 / 3130 | 37794 / 36781 |
| kont 2024 | 6045 → 6025 | 6 | 20 | 58 | 730 / 2885 | 30900 / 33145 |
| pangea 42 | 11927 → 11906 | 6 | 21 | 63 | 369 / 2474 | 49863 / 49685 |

(Uwaga: wartości v2 dla „lądy” z `out3` i `surowe-jezioro`; dla v2 pangea 11906 z `surowe-jezioro`. Wiersze „czas” v2 = pierwszy przebieg r1; przebiegi r2/r3 pangea 47449/48153 ms.)

- **Determinizm (v2):** hash mapy identyczny w 3 przebiegach dla 7/7 map (`out3/`). W v1: 7/7 (base) i 7/7 (A) identyczne ×3.
- **Kontrola wyłączenia (v1, LAKE_ON=0):** hash, lądy i wody identyczne z bazą (kontynenty 42, pangea 42) — hook nie zmienia nic poza sobą.
- **Rzeki:** liczba ścieżek i heksów rzek bez zmian (7/7). Lądy przy rzece: v2 = baza na 7/7 (np. kont 2024: 4324 = 4324).
- **Jeziora:** zawsze dokładnie 6 na mapę (limit `maxLakes` wiąże w każdym przypadku: `landBefore/400 ≈ 15 > 6`). Reguła „1 na ~400 heksów lądu” NIE wiąże na tej wielkości mapy; NIE ZMIERZONO na mniejszych mapach/mniejszym lądzie.
- **Wielkość jezior (wariant A, 3–5):** 3–5 heksów każde, 20–26 heksów wody śródlądowej na mapę; sprawdzono rozkład (`inlandSizes`): np. kont 42 `3,4,4,5,5,5`.
- **Wariant B (4–8, 1 przebieg):** 29–41 heksów wody na mapę (większe jeziora), lądy −0,5…−0,7% (v1: kont 42 −32, kont 1 −40, kont 777 −41). Czas pojedynczego przebiegu w szumie.
- **Czas generowania:** różnica prototypu A względem bazy w szumie: średnio 32,5 s (baza, 18 przebiegów) vs 33,8 s (A v1, 18 przebiegów); load average 2–7 w trakcie. NIE ISTOTNE statystycznie przy tym rozrzucie (baza 27–38 s).
- **Dostęp lądu do wody (proxy):** lądy sąsiadujące z wodą śródlądową (jeziora) = 58–73 heksy na mapę (baza: 0). Jest to przybliżenie „ile lądu przy wodzie”, **NIE** pełna wartość `freshwater.ts` (`hasFreshwaterAccess`) — **NIE ZMIERZONO** w pełnej definicji gry (nie uruchomiono logiki zdrowia/miast).

### Testy generatora (K4) — baza / v1 / v2

| test | baza | v1 (prototyp) | v2 (rekomendowany) |
|---|---|---|---|
| map-gen-regression-test | exit 0 (12 PASS, 0 FAIL, 2970 s) | exit 0 (12 PASS, 3009 s) | exit 0 (12 PASS, 2701 s) |
| freshwater-access-test | 37/0 | 37/0 | 37/0 |
| world-density-test | 30 pass / 1 fail („rzeki sum”) | 30/1 (ta sama) | 30/1 (ta sama) |
| map-gen-dry-patch-perf-test | OK | OK | OK |
| river-sea-buffer-test | 9/0 | **7/2 (REGRESJA)** | 9/0 |
| river-mouth-gap-enforce-test | 4/0 | 4/0 | 4/0 |
| river-coast-streams-q47b-test | 12/0 | 12/0 | 12/0 |
| river-density-test | 2/0 | 2/0 | 2/0 |
| river-interior-coverage-test | 98/0 | 98/0 | 98/0 |
| river-grid-coverage-test | 11 pass / 6 fail | 12 / 5 | 12 / 5 (fail: hierarchia 307/93/411, siatka ≥75% 6/7, płat nizin 229) |
| map-continents-rivers-test | 7/1 („wyspy 4x4”) | 7/1 | 7/1 (ta sama) |

Czerwone testy występujące w bazie (world-density „rzeki sum”, river-grid, map-continents „wyspy 4x4”) są **przedistniejące** i w v2 nie zmieniły treści asercji poza wymienionymi niżej. Różnica river-grid (base 6 fail → v2 5 fail): asercja „siatka hex ≥50% Ogromny” przechodzi w v2 (3/4 → pass), a „siatka ≥75% Standard” 5/7 → 6/7. To skutek zmiany liczby lądu w mianowniku metryki, **nie** zamierzona poprawka; NIE WYJAŚNIONE, nie traktować jako poprawę.

## REKOMENDACJA (K5, w języku skutku dla gracza)

1. **Wariant A — małe jeziora 3–5 pól (v2) — rekomendowany do dalszej pracy.** Efekt: na każdej mapie pojawia się ok. 6 małych jezior w głębi lądu (20–26 pól wody), ok. 60–70 pól lądu leży przy wodzie zamiast suchej ziemi; ok. 0,4% powierzchni lądu mniej. Rzeki, ich ujścia i liczba rzek bez zmian. Koszt: nie wykryto wyraźnego wzrostu czasu generowania (w szumie). Przed wdrożeniem: pełny pomiar dostępu do wody w grze (freshwater.ts) i zgoda na zmianę kształtu mapy.
2. **Wariant B — jeziora 4–8 pól.** Efekt: większe, mniej liczne w praktyce te same 6 sztuk; więcej utraconego lądu (≈0,5–0,7%); jeden przebieg na ziarno (brak determinizmu ×3 dla B). Nie rekomendowany bez powtórnych pomiarów.
3. **Brak wariantu „więcej jezior”.** Limit 6 jest zawsze wiążący przy tej wielkości mapy; zwiększenie limitu lub zmiana reguły „na 400 heksów lądu” wymaga osobnego pomiaru (także mapy mniejsze — NIE ZMIERZONO).

Ograniczenia (NIE ZMIERZONO): pełny zysk wody słodkiej w grze; zachowanie na mapach mniejszych niż Standardowy i na innych poziomach gęstości; pozycyjna identyczność rzek; całość gry/UI (brak uruchomienia przeglądarki); skutki dla AI i rozgrywki po zmianie mapy.

## Pomiar czasu — zastrzeżenie
Wszystkie przebiegi pod obciążeniem (load 2–7 na 4 rdzeniach, równolegle inne sesje). Różnice czasu traktować jako szum; porównanie „w jednym oknie” przez naprzemienne przebiegi nie wykonano.

## BLOKADY
Brak blokad technicznych. Zrealizowano wszystkie elementy zlecenia K2–K5 w zakresie możliwym do zmierzenia; NIE ZMIERZONO wymienione powyżej.

## RUNDY
2/5 (obrona). Runda 1: wykonano K1 (commit afd5ba2ce). Runda 2: K2–K5 + poprawka v2.

## NASTĘPNY KROK
Orkiestrator: decyzja, czy wariant A (v2) przechodzi do Final Control; ewentualnie osobny temat pomiaru freshwater.ts na kopii v2 (oraz mapy mniejsze) przed jakąkolwiek integracją. Deploy/push: NIE WYKONANO.

## DEPLOY/PUSH
NIE WYKONANO
