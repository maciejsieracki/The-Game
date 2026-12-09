
## R2-K — macierz klas rzek (duża / średnia / mała / krótki ciek) — odpowiedź na zarzut 4

Wymiar „klasa rzeki” jest w kodzie zapisany przez strukturę drzewa (`generateRiverTree`, gen-helpers.ts:13099–13266) i stałe poniżej. Każda klasa ma własny budżet, limit na rodzica i odstęp od rodzica. Kolumny „wartość” z kodu są stałe, o ile nie zaznaczono „zależy od …”.

| klasa | wejście (masa lądu) | budżet na masę | limit na rodzica (Mało / Normalnie / Dużo) | odstęp od rodzica wzdłuż nurtu (sameGap / oppGap) | min. odległość od morza (argument) | min. długość netto | źródło |
|---|---|---|---|---|---|---|---|
| **duża** (główna, main) | masa ≥ 57 (`riverTreeMinMass`) | `max(1, round(masa/140 × treeTierFactor))`; treeTierFactor 0,6 / 1 / 3 — patrz F-TREEWANT | — (korzeń drzewa) | — (`MAIN_RIVER_MIN_PATH_SEP` = 3 hexy między nurtami głównymi) | — | minLen / maxLen z B01 / B02 (zależy od rozmiaru i poziomu) | gen-helpers.ts:12123, 5820; newGameMapDefaults.ts:326 |
| **średnia** (medium) | gałąź główna → średnia | ≤ `RIVER_TREE_MEDIUMS_PER_MAIN` = 4 na jedną główną (stała) | `maxMediums`: 5 / 6 / 10 (R-TREECAPS) | 5 / 2 (domyślne `riverTreeSearchTuningOverride`) | 3 (`riverTreeAddBranches(..., 'medium', 3, ...)`) | `mediumTributaryMinNetLen(w,h)` (D-MEDNET) | gen-helpers.ts:12125, 13099, 13248, 12565 |
| **mała** (tributary, dopływ) | średnia → mała | ≤ `RIVER_TREE_SMALLS_PER_MEDIUM` = 4 na jedną średnią (stała) | `maxSmalls`: 6 / 8 / 12 (R-TREECAPS) | 1 / 1 | 2 (`riverTreeAddBranches(..., 'tributary', 2, ...)`) | brak osobnej reguły min. długości (zależy od drzewa) | gen-helpers.ts:12126, 13100, 13258, 12565 |
| **krótki ciek** (samodzielny, bez drzewa) | masa ≤ 56 (`RIVER_TREE_SHORT_STREAM_MAX_MASS`) i długość ≤ 8 (`RIVER_TREE_SHORT_STREAM_MAX_LEN`) | nie dotyczy (pojedynczy ciek) | nie dotyczy | odległość od najbliższej średniej ≤ `SHORT_RIVER_MAX_DIST_FROM_MEDIUM` = 5 | — | 2–8 hexów (ścieżka) | gen-helpers.ts:12137, 12139, 8797, 9245, 10273 |

**Reguła sadzenia małych rzek (punkt M dispatchu) — opis z kodu:** małe dopływy NIE mają osobnego odstępu siatkowego (siatka `MEDIUM_TRIBUTARY_SPACING_HEX` = 4 dotyczy wyłącznie średnich). Mała rzeka powstaje jako gałąź średniej: `riverTreeAddBranches(st, mi, maxSmalls, 'tributary', 2, centroid)` (gen-helpers.ts:13258). Odstęp wzdłuż rodzica to 1 hex po tej samej i przeciwnej stronie (gen-helpers.ts:12576–12580). Piąty argument wywołania (`minSeaDist` = 2 dla małych, 3 dla średnich) jest przekazywany do `riverTreeAddBranches` jako próg odległości od morza dla przyjęcia gałęzi (sens dokładnie wg gen-helpers.ts:12565–12600; nie odtwarzano wszystkich warunków przyjęcia). Liczba przyjętych gałęzi jest ograniczona limitem `maxSmalls` z tabeli wyżej. Zatem liczba małych na mapie jest ograniczona przez 4 × liczbę średnich, a nie przez masę bezpośrednio.

Typ lądu nie wchodzi do tej tabeli (funkcje rzek nie przyjmują typu — działa przez masę, patrz R2-M).

## R2-S — stałe z zarzutu 3 (brakujące w KOMPLETNOSC.md) — wartość, linia, zależność

Każda pozycja ma wartość z kodu i jawny status. Pozycje „stała” mają jedną komórkę (wszystkie komórki równe tej wartości). Pozycje „zależne” mają wzór.

| stała / funkcja | wartość | źródło | status macierzy |
|---|---|---|---|
| `RIVER_TREE_TRIALS` | 12 (liczba prób gałęzi drzewa) | gen-helpers.ts:12329 | stała — 1 komórka = 12 |
| `RIVER_TREE_BUILD_ATTEMPTS` | 6 (prób budowy drzewa) | gen-helpers.ts:12331 | stała — 1 komórka = 6 |
| `RIVER_INTERIOR_COVER_ROUNDS` | 240 (rund pokrycia wnętrza) | gen-helpers.ts:12223 | stała — 1 komórka = 240 |
| `RIVER_INTERIOR_COVER_REACH_SLACK` | 2 (luz zasięgu ścieżki pokrycia) | gen-helpers.ts:12225 | stała — 1 komórka = 2 |
| `RIVER_INTERIOR_COVER_STALL_WINDOW` | 10 (okno zastoju) | gen-helpers.ts:12227 | stała — 1 komórka = 10 |
| `RIVER_INTERIOR_COVER_STALL_GAIN` | 0,02 (minimalny przyrost w oknie) | gen-helpers.ts:12228 | stała — 1 komórka = 0,02 |
| `RIVER_INTERIOR_COVER_MAX_LEN` (MAX_LEN) | 8 (= `RIVER_TREE_SHORT_STREAM_MAX_LEN`) | gen-helpers.ts:12222 | stała — 1 komórka = 8 |
| `riverProximityEnforceTarget(cellSize)` | `min(prox+5, max(prox, ceil(cell×2)))`, prox = `max(5, ceil(cell/2))` | gen-helpers.ts:10380 | dla mainCell 5 i 10 wynik = 10 (stała w zakresie używanym przez grę) |
| `riverProximityMaxRounds(masa, profil)` | wzór, patrz P-MASS-PROFILE (macierz R2) | gen-helpers.ts:10471 | zależna od masy × profilu |
| `riverInteriorGoalSlack(masa, pole)` | wzór: max(bySize, byMap) z węzłów 930/1100 i 100–500 | gen-helpers.ts:12170 | zależna od masy i pola; wynik widoczny w G-MEAS-COVERAVG przez `riverInteriorCoverGoal` |
| `RIVER_SPATIAL_CELL` | 6 (komórka siatki przestrzennej przy szukaniu najbliższej rzeki) | gen-helpers.ts:9461 | stała — 1 komórka = 6 |
| `RIVER_SCALE_BY_SIZE` | tabela z `mapGenRiverScale` (wartości z loadera, fallback) | newGameMapDefaults.ts:259 | używana tylko przez `maxRiversForMapAndDensity` (@deprecated 2026-07-04, nie przez generator) — status: MARTWA dla gry, patrz KOMPLETNOSC pkt 5 |
| `PANGEA_LAND_FILL_MIN_SCORE` | 0,11 | gen-helpers.ts:3471 | stała — 1 komórka = 0,11 |
| `PANGEA_TOPUP_MARGIN_MIN_D` | 4 | gen-helpers.ts:3875 | stała — 1 komórka = 4 |
| `PANGEA_TOPUP_MARGIN_RING_CEIL` | 0,6 | gen-helpers.ts:3876 | stała — 1 komórka = 0,6 |
| `PANGEA_TOPUP_DEFICIT_PHASE2_FRACTION` | 0,015 (udział niedoboru fazy 2) | gen-helpers.ts:3879 | stała — 1 komórka = 0,015 |
| `PANGEA_TOPUP_PHASE2_MAX_ROUNDS` | 200 | gen-helpers.ts:3880 | stała — 1 komórka = 200 |

Stałe z zarzutu 3 nie są eksportowane. Wartości pochodzą z odczytu kodu z numerem linii, nie z wywołania. Nie zmieniano gra/.

## R2-M — masa × profil, profil per mapa i czas — odpowiedź na zarzut 6

Patrz macierze P-MASS-PROFILE, P-MAP-PROFILE i D-SEATRACE w sekcji z danymi generowanymi (PARAMETRY-MACIERZE-R2.md, wyżej). Funkcje `riverRoundProfile`, `idleBreakLimit`, `massRiverCoveragePasses`, `riverProximityMaxRounds`, `riverTraceBudgetForSeaDist` są nieeksportowane. Ich wartości są liczone kopią 1:1 kodu z gen-helpers.ts (linie w komentarzach) i są oznaczone jako „kopia”, nie jako wywołanie gry. Liczby rund w prawdziwej grze zależą od przebiegu generacji i nie zostały zmierzone w tej rundzie (NIE_ZMIERZONO: liczba faktycznych rund per mapa; pomiar wymagałby instrumentacji gra/).
