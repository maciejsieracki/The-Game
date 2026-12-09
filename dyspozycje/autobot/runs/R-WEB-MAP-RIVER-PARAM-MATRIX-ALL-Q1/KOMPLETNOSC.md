# Tabela kompletności — stałe i funkcje rzek w gra/src (baza 19084dc2b, 2026-12-09)

Każda pozycja ma macierz w `PARAMETRY-MACIERZE.md` (kolumna „Macierz”) albo jawne uzasadnienie pominięcia.
Kolumna „Wartość” mówi, skąd wzięto liczbę: **WYWOŁANIE** = realna funkcja przez bundle (`params-dump-v3.cjs`);
**RĘCZNIE** = wzór/literał odtworzony z kodu (funkcja nieeksportowana, nie wywołana); **BRAK** = nie da się wyznaczyć bez zmiany gry (zakaz tej rundy).

## A. Funkcje i stałe eksportowane (wywołane lub odczytane)

| Nazwa | Plik:linia | Typ | Wartość | Macierz | Uzasadnienie / uwagi |
|---|---|---|---|---|---|
| resolveRiverMapParams | newGameMapDefaults.ts:326 | funkcja | WYWOŁANIE | B01–B17 | wszystkie pola (minLen…topUpPasses) |
| riverMapAreaScale | newGameMapDefaults.ts:294 | funkcja | WYWOŁANIE | A-AREA | |
| RIVER_REF_AREA | newGameMapDefaults.ts:292 | stała | 20160 (168×120) | H | |
| riverMinPathLengthForTier | newGameMapDefaults.ts:278 | funkcja | WYWOŁANIE | C-TIER | zależy od poziomu |
| riverGridCellSizeForTier | newGameMapDefaults.ts:285 | funkcja | WYWOŁANIE | C-TIER | zależy od poziomu; w resolve mainCell |
| maxRiversFromDensity | newGameMapDefaults.ts:254 | funkcja | WYWOŁANIE | C-TIER | bazowy maxRivers; @deprecated |
| maxRiversForMapAndDensity | newGameMapDefaults.ts:268 | funkcja | — | brak | @deprecated („Nieużywane przez generator”). Przypisane do pola `maxRivers` (newGameMapDefaults.ts:539), a czy ta wartość jest odczytywana — NIE_ZMIERZONO (wymaga śledzenia konsumenta). |
| scaleMaxRiversForLand | newGameMapDefaults.ts:490 | funkcja | — | brak | @deprecated; zwraca `configuredMax` bez zmian — brak wartości do macierzy |
| riverTraceLimitsForMap | newGameMapDefaults.ts:395 | funkcja | WYWOŁANIE | D-TRACE | używana przez resolveRiverTraceForMap (newGameMapDefaults.ts:380) |
| riverTreeMinMass | riverGenSwitch.ts:129 | funkcja | WYWOŁANIE (57) | H | nadpisywana przez setRiverTreeMinMassOverride (riverGenSwitch.ts:125) — tylko do testów |
| RIVER_TREE_FULL_MIN_MASS_DEFAULT | riverGenSwitch.ts:122 | stała | 57 | H | |
| maxMouthGapForLandSize | gen-helpers.ts:5860 | funkcja | WYWOŁANIE | F-MOUTHGAP, G-TYP-MOUTH | zależy od masy i rozmiaru (brak poziomu) |
| mainRiverCoastMouthMaxGapForDims | gen-helpers.ts:5845 | funkcja | WYWOŁANIE | D-MEDNET | zależy od rozmiaru |
| MAIN_RIVER_COAST_MOUTH_MAX_GAP | gen-helpers.ts:5842 | stała | 7 | H | |
| MOUTH_GAP_REF_LAND_SIZE | gen-helpers.ts:5852 | stała | 57 | H | |
| RIVER_MIN_INLAND_FROM_SEA | gen-helpers.ts:5803 | stała | 2 | H | nadpisywana przez resolve (minInlandFromSea) |
| RIVER_MIN_MAIN_LEN | gen-helpers.ts:5809 | stała | 3 | H | próg degeneracji |
| RIVER_HARD_MEANDER_LEN | gen-helpers.ts:5814 | stała | 8 | H | domyślna; resolve nadpisuje (hardMeanderLen) |
| RIVER_MOUTH_TAIL_LEN | gen-helpers.ts:5817 | stała | 5 | H | domyślna; resolve nadpisuje (mouthTailLen) |
| MAIN_RIVER_MIN_PATH_SEP | gen-helpers.ts:5820 | stała | 3 | H | |
| MEDIUM_TRIBUTARY_SPACING_HEX | gen-helpers.ts:5823 | stała | 4 | H | |
| mediumTributarySpacingHex | gen-helpers.ts:5826 | funkcja | WYWOŁANIE (4) | H | stała dla każdego rozmiaru i trybu |
| MEDIUM_TRIBUTARY_MIN_NET_LEN | gen-helpers.ts:5831 | stała | 7 | H | |
| mediumTributaryMinNetLen | gen-helpers.ts:5834 | funkcja | WYWOŁANIE | D-MEDNET | 4/5/7 wg min(w,h) |
| RIVER_PROXIMITY_MAX_DIST | gen-helpers.ts:10373 | stała | 5 | H | |
| riverProximityMaxDist | gen-helpers.ts:10375 | funkcja | WYWOŁANIE | E-PROX | |
| minLandHexesForRiverCell | gen-helpers.ts:10368 | funkcja | WYWOŁANIE | E-MINLAND | |
| SHORT_RIVER_MAX_DIST_FROM_MEDIUM | gen-helpers.ts:8797 | stała | 5 | H | |
| MAIN_RIVER_GRID_STRIDE | gen-helpers.ts:8805 | stała | 1 | H | |
| riverCoverageCellSize | gen-helpers.ts:8760 | funkcja | — | brak | **MARTWA** (brak wywołań w gra/src); domyślne wartości bez w,h (15/10/10) rozjeżdżają się z resolve — nie używane |
| riverTributaryCellSize | gen-helpers.ts:8771 | funkcja | — | brak | **MARTWA** (brak wywołań w gra/src) |
| riversQuotaForLandMass | gen-helpers.ts:5478 | funkcja | WYWOŁANIE | F-QUOTA, G-TYP-QUOTA | **MARTWA** (brak wywołań w gra/src); macierz pokazuje wartość funkcji, nie wartość gry |
| riverInteriorCoverGoal | gen-helpers.ts:12179 | funkcja | WYWOŁANIE | F-COVERAVG, F-COVEROVER5, G-TYP-COVERAVG | zależy od masy, pola mapy i poziomu (avg); over5 bez poziomu |
| RIVER_INTERIOR_COVER_MIN_MASS | gen-helpers.ts:12195 | stała | 57 | H | |
| RIVER_INTERIOR_GOAL_REF_MAP_AREA | gen-helpers.ts:12154 | stała | 5040 (84×60) | H | |
| RIVER_INTERIOR_GOAL_KNOT_LO_MASS / _HI_MASS | gen-helpers.ts:12151–12152 | stałe | 930 / 1100 | H | węzły interpolacji |
| RIVER_INTERIOR_GOAL_AVG_LO / _HI | gen-helpers.ts:12155–12156 | stałe | 0,5 / 1,35 | H | |
| RIVER_INTERIOR_GOAL_TIER_SCALE | gen-helpers.ts:12157 | stała | 1,35 / 1,1 / 1 | H | Mało / Normalnie / Dużo |
| RIVER_INTERIOR_GOAL_OVER5_LO / _HI | gen-helpers.ts:12159–12160 | stałe | 0 / 0,02 | H | |
| RIVER_INTERIOR_GOAL_MAX_FAR_DIST | gen-helpers.ts:12161 | stała | 99 | H | „wyłączone” |
| setRiverInteriorCoverTuning | gen-helpers.ts:12218 | funkcja | — | brak | nadpisuje cel tylko w testach (tuning), nie wartość domyślną |
| RIVER_TREE_LAND_PER_MAIN | gen-helpers.ts:12123 | stała | 140 | F-TREEWANT, G-TYP-WANT | |
| RIVER_TREE_MEDIUMS_PER_MAIN / SMALLS_PER_MEDIUM | gen-helpers.ts:12125–12126 | stałe | 4 / 4 | H | reguła 1:4:16 |
| RIVER_TREE_SHORT_STREAM_MAX_MASS / _MAX_LEN | gen-helpers.ts:12137, 12139 | stałe | 56 / 8 | H | |
| RIVER_TURN_WINDOW_HEX / _MAX_SUM | gen-helpers.ts:7398–7399 | stałe | 6 / 1 | H | zakręty |
| MIN_RIVER_SOURCES_PER_WATER_CELL | gen-helpers.ts:1795 | stała | 1 | H | |
| defaultLandFractionForTyp | gen-helpers.ts:3279 | funkcja | WYWOŁANIE | G-TYP-LAND | Pangea 60%, Kontynenty 30%, Wyspy 50%, Ziemia 21% |
| ROZMIAR_DIMS / ROZMIAR_MENU_LABELS / menuLabelToDims | generator.ts:822, 824, — | dane | WYWOŁANIE | A, B, D | wymiary mapy z pliku danych |
| mapSizeLabelFromDims | newGameMapDefaults.ts (eksport) | funkcja | WYWOŁANIE | A | etykieta wielkości |

## B. Wartości nieeksportowane (odczyt z kodu — RĘCZNIE, bez wywołania)

| Nazwa | Plik:linia | Wartość | Macierz | Uwagi |
|---|---|---|---|---|
| treeTierFactor (lokalna w generateRiverTree) | gen-helpers.ts:13101 | Mało 0,6 / Normalnie 1 / Dużo 3 | F-TREEWANT, G-TYP-WANT | v2 podawało linię 13013 — nieaktualne |
| maxMediums / maxSmalls (per poziom) | gen-helpers.ts:13099–13100 | Mało 5/6 · Normalnie 6/8 · Dużo 10/12 | R-TREECAPS | |
| RIVER_TREE_MAX_MEDIUMS / RIVER_TREE_MAX_SMALLS | gen-helpers.ts:12128–12129 | 6 / 8 | R-TREECAPS (Normalnie) | nieeksportowane |
| RIVER_TREE_MAIN_SEP | gen-helpers.ts:12131 | 1 | brak macierzy | nieeksportowane; min. odległość nowej głównej od istniejącej rzeki (hex) — stała, wobec typu/rozmiaru/poziomu bez zmian |
| RIVER_TREE_MEDIUM_NET / RIVER_TREE_SMALL_NET | gen-helpers.ts:12133–12134 | [12, 6] / [3, 2] | brak macierzy | nieeksportowane; nadpisywane setRiverTreeSearchTuningOverride (12356) tylko w testach |
| HUGE_LAND_MASS_HEXES | gen-helpers.ts:10430 | 4800 | brak macierzy | próg profilu huge-mass |
| LARGE_MAP_TOTAL_LAND_HEXES / LARGE_MAP_MASS_HEXES | gen-helpers.ts:10432, 10434 | 5000 / 800 | brak macierzy | progi profilu large-map |
| riverRoundProfile | gen-helpers.ts:10436 | pangea / huge-mass / large-map / normal | brak macierzy | zależy od pangeaSingleMass (liczba mas), masy i largeMapPerf (areaScale ≥ 1,35); **wymaga pomiaru map** (liczba mas) — NIE_ZMIERZONO |
| idleBreakLimit | gen-helpers.ts:10447 | pangea 1 · huge 2 · large 2 · normal 999 (3 dla masy ≥4800) | brak macierzy | zależy od profilu (patrz riverRoundProfile), nie bezpośrednio od wymiaru |
| massRiverCoveragePasses | gen-helpers.ts:10455 | wzory: normal `max(6,min(24,6+floor(√(m/300))))`; large-map `max(3,min(8,3+floor(√(m/700))))`; huge `max(2,min(5,2+floor(√(m/1200))))`; pangea `max(3,min(8,3+floor(√(m/6000))))` | brak macierzy | wzór, wymaga profilu z pomiaru mas; NIE_ZMIERZONO liczby rund |
| pangeaBootstrapRiverTarget | gen-helpers.ts:10507 | `max(22, max(round(18+a·18), round(land/divisor)))` | R-PANGEA-BOOT | ręcznie; land = Pangea arytm. |
| pangeaBootstrapMaxConsecutiveFails | gen-helpers.ts:10526 | `max(10,min(40,round(10+a·6)))` | R-PANGEA-BOOT | ręcznie |
| pangeaBootstrapMouthMinSep | gen-helpers.ts:10531 | a≥3,5 → 5; a≥2 → 6; inaczej 8 | R-PANGEA-BOOT | ręcznie |
| pangeaCoastRiverGrowthCap | gen-helpers.ts:10539 | `min(floor(minDim·0,62), max(maxLen, round(maxLen·1,85)))` | R-PANGEA-GROWTHCAP | ręcznie, argumenty z resolve |
| pangeaMaxGridCellsToProcess | gen-helpers.ts:10516 | +∞ (bez limitu) | brak macierzy | stała: „siej aż się da” |
| riverTraceBudgetForSeaDist | gen-helpers.ts:10386 | funkcja budżetu A* (zależy od odległości od morza) | brak macierzy | zależy od odległości źródła od morza — **nie da się stałą macierzą** bez pomiaru; NIE_ZMIERZONO |

## C. Przełączniki (nie są wartościami parametrów; poza macierzami)

| Nazwa | Plik:linia | Rola |
|---|---|---|
| RIVER_GEN_STORAGE_KEY / RIVER_GEN_PHASE_STORAGE_KEY | riverGenSwitch.ts:9–10 | klucze localStorage |
| getRiverGenEnabled / getRiverGenPhase / isRiverGenMainOnly / isRiverGenFull / isRiverTreeMode / isRiverCoastStreamsLarge | riverGenSwitch.ts:38–112 | przełączniki fazy (URL/localStorage) — zmieniają zestaw faz, nie wartości |
| setRiverGenEnabledOverride / setRiverGenPhaseOverride / setRiverTreeModeOverride / setRiverCoastStreamsLargeOverride / setRiverTreeMinMassOverride | riverGenSwitch.ts:18–125 | nadpisania do testów |

## D. Pokrycie wymogu „wszystkie stałe i funkcje wpływające na rzeki”

- Wszystkie pozycje z listy zadania (minLen, maxLen, mainCell, tributaryCell, gridTraceMinLen, feederMinLen, hardMeanderLen, mouthTailLen, minInlandFromSea, reliefSearchMax, expandSourceRadius, feederSourceSepMult, riverMapAreaScale, RIVER_TREE_*, MEDIUM_TRIBUTARY_*, MAIN_RIVER_MIN_PATH_SEP, RIVER_PROXIMITY_MAX_DIST, SHORT_RIVER_MAX_DIST_FROM_MEDIUM, RIVER_TREE_SHORT_STREAM_*, maxMouthGapForLandSize / mainRiverCoastMouthMaxGapForDims / MOUTH_GAP_REF_LAND_SIZE, RIVER_MIN_MAIN_LEN, RIVER_MOUTH_TAIL_LEN, RIVER_INTERIOR_* i riverInteriorCoverGoal, riverRoundProfile, HUGE_LAND_MASS_HEXES, LARGE_MAP_*, idleBreakLimit, massRiverCoveragePasses, pangeaSingleMass, pangeaCoastRiverGrowthCap, pangeaBootstrapRiverTarget) ma macierz albo jawne uzasadnienie wyżej.
- **Dwie pozycje z zadania nie są w tej rundzie w pełni zmierzone:** riverRoundProfile/massRiverCoveragePasses/riverTraceBudgetForSeaDist (zależą od realnego rozkładu mas — NIE_ZMIERZONO) oraz pangeaSingleMass (zależy od liczby mas na mapie — NIE_ZMIERZONO).
- Jedna pozycja z zadania — `treeTierFactor`/`want` — jest w macierzach jako wzór ręczny (F-TREEWANT).
- Limit „Mało/Normalnie/Dużo” w `riverMinPathLengthForTier` i `riverGridCellSizeForTier` potwierdzony przez WYWOŁANIE.

## E. Polecenia kontrolne (reprodukcja)

```bash
# §0c z CLAUDE.md (kontrola zgłoszeń):
grep -nE 'STATUS:[[:space:]]*\*{0,2}OTWARTE' dyspozycje/PYTANIA-OTWARTE.md
# lista stałych/funkcji rzek w kodzie (inwentarz, do porównania z tabelą):
grep -rnE 'RIVER|River|river|MOUTH|MEDIUM_TRIBUTARY|MAIN_RIVER|PANGEA|pangea|HUGE_LAND|LARGE_MAP' gra/src/map/*.ts | grep -E '^[^:]+:[0-9]+:(export )?(const|function) '
# macierze (powtarzalne, deterministyczne):
ESBUILD_PATH=<.../esbuild/lib/main.js> node dyspozycje/autobot/runs/R-WEB-MAP-RIVER-PARAM-MATRIX-ALL-Q1/pomiary/params-dump-v3.cjs <repo>/gra <katalog-bundla-poza-repo> dyspozycje/autobot/runs/R-WEB-MAP-RIVER-PARAM-MATRIX-ALL-Q1
```

## F. Dopisek R2 — korekta pkt D i uzupełnienie stałych (odpowiedź na zarzut 3)

**Korekta:** zdanie z pkt D „ma macierz albo jawne uzasadnienie” w wersji r1 było nieprawdziwe dla stałych limitów prób i rund oraz dla kilku funkcji (listy w zarzucie Evaluatora). Po R2 pozycje te są w `PARAMETRY-MACIERZE-R2-RECZNE.md`, sekcja R2-S, z wartością, linią i statusem: `RIVER_TREE_TRIALS` (12), `RIVER_TREE_BUILD_ATTEMPTS` (6), `RIVER_INTERIOR_COVER_ROUNDS` (240), `RIVER_INTERIOR_COVER_REACH_SLACK` (2), `RIVER_INTERIOR_COVER_STALL_WINDOW` (10), `RIVER_INTERIOR_COVER_STALL_GAIN` (0,02), MAX_LEN (8), `riverProximityEnforceTarget` (10 dla mainCell 5 i 10), `riverProximityMaxRounds` (wzór, macierz P-MASS-PROFILE), `riverInteriorGoalSlack` (wzór), `RIVER_SPATIAL_CELL` (6), `RIVER_SCALE_BY_SIZE` (tylko deprecated `maxRiversForMapAndDensity`), `PANGEA_LAND_FILL_MIN_SCORE` (0,11), `PANGEA_TOPUP_MARGIN_MIN_D` (4), `PANGEA_TOPUP_MARGIN_RING_CEIL` (0,6), `PANGEA_TOPUP_DEFICIT_PHASE2_FRACTION` (0,015), `PANGEA_TOPUP_PHASE2_MAX_ROUNDS` (200).

**Pozycje nadal NIE_ZMIERZONO w R2:** liczba realnych rund w każdej mapie (wymaga instrumentacji gra/), superogromny (czas, patrz R2-T), `maxRivers` z `maxRiversForMapAndDensity` (czy konsument czyta pole, pkt 5 r1).

**Status kompletności po R2:** każda pozycja z listy zadania ma macierz, wartość z kodu z numerem linii albo jawne NIE_ZMIERZONO z powodem.
