# 30-obrona-claude — R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1 (obrona, runda 4/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1
GOAL: Usunięcie regresji „0 sierot w sieci” przy Q47=B i odpowiedź na zarzuty Evaluatora r4 (kandydat 9f76d15e9, baza 1f45ba729).
ZMIANY/COMMIT: `5ca830bf3` — `gra/src/map/gen-helpers.ts` (jedna zmiana: `buildOceanReachableRiverHexKeys`, asercja `eligibleShort`, ok. l. 8773). Nic poza tym ścieżkowym plikiem. Generator, hierarchia 1:4:16, limit 7 i testy nie zmienione.

## Odpowiedzi na zarzuty

1. **BLOKUJĄCY — weryfikator sieci: PRZYJMUJĘ, naprawione.** Potwierdzam diagnozę Evaluatora: `buildOceanReachableRiverHexKeys` (l. 8773) uznawała cieki `short` za podłączone tylko na masach 8..56 pól, bez `isRiverCoastStreamsLarge()`. Analogiczny warunek w `coveredCoastalKeysFromMainRivers` (l. ~9719) to robi, więc weryfikator był niespójny z generatorem. Poprawka: `size >= 8 && (isRiverCoastStreamsLarge() || size <= RIVER_TREE_SHORT_STREAM_MAX_MASS)`.
   Dowód (budowa z dwóch kopii `src/`, ten sam seed, `generujSwiat` jak w `map-gen-regression-test.cjs`, DENSITY medium, 168×120, kontynenty):
   - seed 42, przed poprawką (9f76d15e9): rivers 371, short 87, riverHexes 2259, **orphans 395**, tribViolations 0
   - seed 42, po poprawce (5ca830bf3): rivers 371, short 87, riverHexes 2259, **orphans 0**, tribViolations 0
   - seed 7, przed: rivers 360, short 106, riverHexes 2313, **orphans 531** (zgodne z evidence r4 `q47b-r4-siec-r3-1f45ba729.jsonl`)
   - seed 7, po: rivers 360, short 106, riverHexes 2313, **orphans 0**
   Liczba rzek i heksów przed i po jest identyczna, więc poprawka dotyka wyłącznie liczenia sierot, nie wyniku generatora (dla seedów 42 i 7). Dla pozostałych seedów parzystość generacji NIE_ZMIERZONO.
   Uwaga: w pierwszej próbie pomiaru wynik „0 przed poprawką” był błędem mojej kopii buildu (źle wskazany plik `gen-helpers`), nie realnym wynikiem; poprawny pomiar powtórzony po przebudowie, jak wyżej.
   Test mutacyjny weryfikatora (dodatkowa asercja w teście) NIE dodany w tej rundzie. Dowód to powtórzony pomiar przed i po.

2. **Zrzuty z Chromium NIE wykonane: PRZYJMUJĘ.** W tej rundzie NIE_ZMIERZONO. Nie zbudowałem bundla do `/tmp` ani nie uruchomiłem gry w przeglądarce. Zrzuty schematyczne z r4 nie spełniają kryterium dispatchu i nie są dowodem czytelności rzek. Ocena czytelności pozostaje otwarta.

3. **Sprzeczność w raporcie operatora r4: PRZYJMUJĘ.** Poprzednie „pełny przebieg zakończony” w §5 było błędne; przebieg nie został zakończony. Nie powtarzam go jako wyniku. Bramki wymienione w r4 jako NIE_ZMIERZONO (logic 213, tech-tree 20, research 33, unit-replace, combat, unit-power) nadal NIE_ZMIERZONO w tej rundzie.

4. **Pangea nieregularna FAIL 4/5 bez porównania z bazą: PRZYJMUJĘ.** NIE_ZMIERZONO. Brak uruchomienia sekcji pangei na bazie i na kandydacie. Jeśli ma to być bramka wdrożenia, FC musi wymagać tego pomiaru.

5. **Brak metryki „najdalszy ląd od rzeki”: PRZYJMUJĘ jako notę.** NIE_ZMIERZONO. Mechanizm spadku pokrycia (identyczne drzewa główne, mniej krótkich rzek) jest zgodny z liczbami rzek i sierot. Nie rozstrzygam tu wpływu na gracza.

6. **Higiena evidence: PRZYJMUJĘ.** W tej rundzie nic nie dodałem do `evidence/` ani do `gra/tools/`. Commit `5ca830bf3` zawiera wyłącznie `gra/src/map/gen-helpers.ts`. Pliki pomocnicze są poza repo w `scratchpad`.

## Bramki w tej rundzie (liczby z surowego wyjścia)
- `river-coast-streams-q47b-test.cjs`: **10 pass, 0 fail** (w tym B2, C, C2, D, E determinizm, F mutacja wyłączonego wariantu B).
- `river-tree-proportion-test.cjs --quick`: **68 pass / 0 fail**.
- `tsc --noEmit -p gra`: brak wyjścia (brak błędów). Kodu wyjścia nie przechwyciłem poprawnie, więc to ustalenie oparte na pustym wyjściu.
- NIE_ZMIERZONO w tej rundzie: pozostałe 5 bramek referencyjnych, logic 213, tech-tree 20, research 33, unit-replace, combat, unit-power, `river-mouth-gap-enforce-test`, `map-gen-regression-test` (pełny i sekcja „Sieć rzek + dopływy” baza vs kandydat), czas generowania, zgodność zapisów, zrzuty Chromium.

## Ograniczenia i uczciwość
- Poprawka weryfikatora ma pokrycie w dwóch seedach (42, 7) na jednej wielkości mapy. Dla reszty NIE_ZMIERZONO.
- Brak testu regresji weryfikatora w `river-coast-streams-q47b-test.cjs`. Dodanie go wymaga osobnej rundy.
- Npm install w worktree wykonany wyłącznie w `gra/node_modules` (`npm ci --ignore-scripts`). Brak `npm run build`/`dev`.

## Przykładowe pliki do audytu
- `gra/src/map/gen-helpers.ts` (diff: `git show 5ca830bf3`)
- `dyspozycje/autobot/runs/R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1/30-obrona-claude.md` (ten raport)

RUNDY: 4/5 (ta runda), ostatni werdykt Evaluatora: BLOCK/FAIL zarzuty 1–6 wyżej.
NASTĘPNY KROK: Evaluator uruchamia `river-coast-streams-q47b-test.cjs` i porównanie orphans na seedach 42 i 7 oraz wykonuje bramki z listy NIE_ZMIERZONO; Final Control ocenia pozostałe luki (zrzuty, pangea, pomiar czasu).
DEPLOY/PUSH: NIE WYKONANO
