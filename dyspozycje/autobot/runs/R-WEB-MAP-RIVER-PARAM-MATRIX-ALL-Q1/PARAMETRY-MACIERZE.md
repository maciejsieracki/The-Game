# Macierze parametrów rzek — wartości efektywne (R-WEB-MAP-RIVER-PARAM-MATRIX-ALL-Q1)

> **AKTUALIZACJA R2 (obrona Operatora, 2026-12-09):** sekcje **G-TYP-*** w tym pliku (wiersze „pangea/kontynenty/wyspy/ziemia” z arytmetycznym lądem = udział × powierzchnia) są **NIEAKTUALNE** dla Wysp i Kontynentów, bo cały ląd to wiele mas. Zastępują je macierze z realnych map: **M-MASS-COUNT / M-MASS-MAX / M-MASS-MED / M-MASS-TIME** (rozkład mas, zmierzony) oraz **G-MEAS-QUOTA / G-MEAS-MOUTH / G-MEAS-COVERAVG / G-MEAS-OVER5** (realne funkcje dla największej zmierzonej masy). Profil rzek: **P-MASS-PROFILE, P-MAP-PROFILE**. Klasy rzek: sekcja R2-K. Stałe brakujące w KOMPLETNOSC: sekcja R2-S. Pełne dane: `PARAMETRY-MACIERZE-R2.md` i `parametry-macierze-r2.json`. Pozostałe sekcje (B-, F-, C-, D-, E-, R-) bez zmian.

Narzędzie: `pomiary/params-dump-v3.cjs` (wywołuje realne funkcje gra/src przez bundle esbuild, baza 19084dc2b). Gra nie jest zmieniana. Wartości NIE są celem zmiany — to inwentarz stanu aktualnego.

Legenda: **stała** = funkcja nie zależy od wymiaru; **zależna od: …** = wymiar wpływający na wartość. Typ lądu: funkcje rzek nie przyjmują typu; typ działa przez masę lądu (sekcja G — przybliżenie, NIE_ZMIERZONO).

## Spis treści

- [A-AREA] riverMapAreaScale (skala wzgledem 168×120) — zależy od wiersza i kolumny
- [B01-minLen] resolveRiverMapParams.minLen — zależy od wiersza i kolumny
- [B02-maxLen] resolveRiverMapParams.maxLen — zależy od wiersza i kolumny
- [B03-mainCell] resolveRiverMapParams.mainCell — kolumny stałe (zależność od kolumny)
- [B04-tributaryCell] resolveRiverMapParams.tributaryCell — kolumny stałe (zależność od kolumny)
- [B05-mainGridStride] resolveRiverMapParams.mainGridStride — stała we wszystkich komórkach
- [B06-gridTraceMinLen] resolveRiverMapParams.gridTraceMinLen — kolumny stałe (zależność od kolumny)
- [B07-feederMinLen] resolveRiverMapParams.feederMinLen — zależy od wiersza i kolumny
- [B08-hardMeanderLen] resolveRiverMapParams.hardMeanderLen — wiersze stałe (zależność od wiersza)
- [B09-mouthTailLen] resolveRiverMapParams.mouthTailLen — wiersze stałe (zależność od wiersza)
- [B10-minInlandFromSea] resolveRiverMapParams.minInlandFromSea — stała we wszystkich komórkach
- [B11-minInlandCell] resolveRiverMapParams.minInlandCell — zależy od wiersza i kolumny
- [B12-reliefSearchMin] resolveRiverMapParams.reliefSearchMin — stała we wszystkich komórkach
- [B13-reliefSearchMax] resolveRiverMapParams.reliefSearchMax — wiersze stałe (zależność od wiersza)
- [B14-expandSourceRadius] resolveRiverMapParams.expandSourceRadius — wiersze stałe (zależność od wiersza)
- [B15-feederSourceSepMult] resolveRiverMapParams.feederSourceSepMult — stała we wszystkich komórkach
- [B16-feederPasses] resolveRiverMapParams.feederPasses — wiersze stałe (zależność od wiersza)
- [B17-topUpPasses] resolveRiverMapParams.topUpPasses — wiersze stałe (zależność od wiersza)
- [C-TIER] riverMinPathLengthForTier / riverGridCellSizeForTier / maxRiversFromDensity (bazowe) — zależy od wiersza i kolumny
- [D-TRACE] riverTraceLimitsForMap (minLen, maxLen, margin) — zależy od wiersza i kolumny
- [D-MEDNET] mediumTributaryMinNetLen (w,h) i mainRiverCoastMouthMaxGapForDims (w,h) — zależy od wiersza i kolumny
- [E-PROX] riverProximityMaxDist(cellSize) — cellSize = mainCell z resolveRiverMapParams — stała we wszystkich komórkach
- [E-MINLAND] minLandHexesForRiverCell(cellSize) — cellSize = mainCell — stała we wszystkich komórkach
- [F-QUOTA] riversQuotaForLandMass(masa, tier) — limit rzek na masę — zależy od wiersza i kolumny
- [F-TREEWANT] budżet głównych gałęzi drzewa want = max(1, round(masa/140 × treeTierFactor)) — zależy od wiersza i kolumny
- [F-MOUTHGAP] maxMouthGapForLandSize(masa, w, h) — dozwolony odstęp ujść wzdłuż wybrzeża — zależy od wiersza i kolumny
- [F-COVERAVG] riverInteriorCoverGoal(masa, pole mapy, poziom).avg — średnia odległość lądu od rzeki — zależy od wiersza i kolumny
- [F-COVEROVER5] riverInteriorCoverGoal(...).over5Share — dopuszczalny odsetek pól > 5 od rzeki — zależy od wiersza i kolumny
- [G-TYP-LAND] Typ lądu × wielkość: ARYTMETYCZNY LĄD (udział × powierzchnia) — NIE zmierzona masa — zależy od wiersza i kolumny
- [G-TYP-QUOTA] Typ × wielkość × poziom: riversQuotaForLandMass(lad arytmetyczny, poziom) — zależy od wiersza i kolumny
- [G-TYP-MOUTH] Typ × wielkość: maxMouthGapForLandSize(lad arytmetyczny, w, h) — kolumny stałe (zależność od kolumny)
- [G-TYP-WANT] Typ × wielkość × poziom: budżet głównych gałęzi (want) — zależy od wiersza i kolumny
- [G-TYP-COVERAVG] Typ × wielkość × poziom: cel pokrycia wnętrza (avg) dla masy = lad arytmetyczny — zależy od wiersza i kolumny
- [R-TREECAPS] limity gałęzi na rodzica: maxMediums / maxSmalls (generateRiverTree) — zależy od wiersza i kolumny
- [R-PANGEA-BOOT] pangeaBootstrapRiverTarget(areaScale, landHexCount) i pangeaBootstrapMouthMinSep / pangeaBootstrapMaxConsecutiveFails (skala rozmiaru) — zależy od wiersza i kolumny
- [R-PANGEA-GROWTHCAP] pangeaCoastRiverGrowthCap(maxLen, minDim) — limit wzrostu rzek od brzegu na Pangea — zależy od wiersza i kolumny

## Macierze

### A-AREA — riverMapAreaScale (skala wzgledem 168×120)

Źródło: `newGameMapDefaults.ts:294` · **zależy od wiersza i kolumny**

Uwaga: Typ lądu: brak zależności. Poziom Rzeki: brak zależności.

| rozmiar \ wynik | wartość |
|---|---|
| malenki 76×52 | 0.4428 |
| maly 108×74 | 0.6296 |
| standardowy 168×120 | 1 |
| duzy 240×168 | 1.4142 |
| ogromny 336×238 | 1.9916 |
| superogromny 672×476 | 3.9833 |

### B01-minLen — resolveRiverMapParams.minLen

Źródło: `newGameMapDefaults.ts:326 (resolveRiverMapParams)` · **zależy od wiersza i kolumny**

Uwaga: Typ lądu: brak zależności (funkcja nie przyjmuje typu; profil „pangea” działa dopiero w generatorze po liczbie mas, patrz sekcja G).

| rozmiar \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| malenki 76×52 | 10 | 16 | 18 |
| maly 108×74 | 10 | 16 | 23 |
| standardowy 168×120 | 15 | 25 | 35 |
| duzy 240×168 | 15 | 25 | 35 |
| ogromny 336×238 | 15 | 25 | 35 |
| superogromny 672×476 | 15 | 25 | 35 |

### B02-maxLen — resolveRiverMapParams.maxLen

Źródło: `newGameMapDefaults.ts:326 (resolveRiverMapParams)` · **zależy od wiersza i kolumny**

Uwaga: Typ lądu: brak zależności (funkcja nie przyjmuje typu; profil „pangea” działa dopiero w generatorze po liczbie mas, patrz sekcja G).

| rozmiar \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| malenki 76×52 | 30 | 39 | 39 |
| maly 108×74 | 30 | 48 | 55 |
| standardowy 168×120 | 45 | 75 | 90 |
| duzy 240×168 | 45 | 75 | 105 |
| ogromny 336×238 | 52 | 75 | 105 |
| superogromny 672×476 | 104 | 104 | 105 |

### B03-mainCell — resolveRiverMapParams.mainCell

Źródło: `newGameMapDefaults.ts:326 (resolveRiverMapParams)` · **kolumny stałe (zależność od kolumny)**

Uwaga: Typ lądu: brak zależności (funkcja nie przyjmuje typu; profil „pangea” działa dopiero w generatorze po liczbie mas, patrz sekcja G).

| rozmiar \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| malenki 76×52 | 10 | 5 | 5 |
| maly 108×74 | 10 | 5 | 5 |
| standardowy 168×120 | 10 | 5 | 5 |
| duzy 240×168 | 10 | 5 | 5 |
| ogromny 336×238 | 10 | 5 | 5 |
| superogromny 672×476 | 10 | 5 | 5 |

### B04-tributaryCell — resolveRiverMapParams.tributaryCell

Źródło: `newGameMapDefaults.ts:326 (resolveRiverMapParams)` · **kolumny stałe (zależność od kolumny)**

Uwaga: Typ lądu: brak zależności (funkcja nie przyjmuje typu; profil „pangea” działa dopiero w generatorze po liczbie mas, patrz sekcja G).

| rozmiar \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| malenki 76×52 | 5 | 3 | 3 |
| maly 108×74 | 5 | 3 | 3 |
| standardowy 168×120 | 5 | 3 | 3 |
| duzy 240×168 | 5 | 3 | 3 |
| ogromny 336×238 | 5 | 3 | 3 |
| superogromny 672×476 | 5 | 3 | 3 |

### B05-mainGridStride — resolveRiverMapParams.mainGridStride

Źródło: `newGameMapDefaults.ts:326 (resolveRiverMapParams)` · **stała we wszystkich komórkach**

Uwaga: Typ lądu: brak zależności (funkcja nie przyjmuje typu; profil „pangea” działa dopiero w generatorze po liczbie mas, patrz sekcja G).

| rozmiar \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| malenki 76×52 | 1 | 1 | 1 |
| maly 108×74 | 1 | 1 | 1 |
| standardowy 168×120 | 1 | 1 | 1 |
| duzy 240×168 | 1 | 1 | 1 |
| ogromny 336×238 | 1 | 1 | 1 |
| superogromny 672×476 | 1 | 1 | 1 |

### B06-gridTraceMinLen — resolveRiverMapParams.gridTraceMinLen

Źródło: `newGameMapDefaults.ts:326 (resolveRiverMapParams)` · **kolumny stałe (zależność od kolumny)**

Uwaga: Typ lądu: brak zależności (funkcja nie przyjmuje typu; profil „pangea” działa dopiero w generatorze po liczbie mas, patrz sekcja G).

| rozmiar \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| malenki 76×52 | 5 | 6 | 6 |
| maly 108×74 | 5 | 6 | 6 |
| standardowy 168×120 | 5 | 6 | 6 |
| duzy 240×168 | 5 | 6 | 6 |
| ogromny 336×238 | 5 | 6 | 6 |
| superogromny 672×476 | 5 | 6 | 6 |

### B07-feederMinLen — resolveRiverMapParams.feederMinLen

Źródło: `newGameMapDefaults.ts:326 (resolveRiverMapParams)` · **zależy od wiersza i kolumny**

Uwaga: Typ lądu: brak zależności (funkcja nie przyjmuje typu; profil „pangea” działa dopiero w generatorze po liczbie mas, patrz sekcja G).

| rozmiar \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| malenki 76×52 | 4 | 4 | 4 |
| maly 108×74 | 4 | 5 | 5 |
| standardowy 168×120 | 4 | 5 | 5 |
| duzy 240×168 | 4 | 5 | 5 |
| ogromny 336×238 | 4 | 5 | 5 |
| superogromny 672×476 | 4 | 5 | 5 |

### B08-hardMeanderLen — resolveRiverMapParams.hardMeanderLen

Źródło: `newGameMapDefaults.ts:326 (resolveRiverMapParams)` · **wiersze stałe (zależność od wiersza)**

Uwaga: Typ lądu: brak zależności (funkcja nie przyjmuje typu; profil „pangea” działa dopiero w generatorze po liczbie mas, patrz sekcja G).

| rozmiar \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| malenki 76×52 | 4 | 4 | 4 |
| maly 108×74 | 5 | 5 | 5 |
| standardowy 168×120 | 8 | 8 | 8 |
| duzy 240×168 | 8 | 8 | 8 |
| ogromny 336×238 | 8 | 8 | 8 |
| superogromny 672×476 | 8 | 8 | 8 |

### B09-mouthTailLen — resolveRiverMapParams.mouthTailLen

Źródło: `newGameMapDefaults.ts:326 (resolveRiverMapParams)` · **wiersze stałe (zależność od wiersza)**

Uwaga: Typ lądu: brak zależności (funkcja nie przyjmuje typu; profil „pangea” działa dopiero w generatorze po liczbie mas, patrz sekcja G).

| rozmiar \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| malenki 76×52 | 3 | 3 | 3 |
| maly 108×74 | 3 | 3 | 3 |
| standardowy 168×120 | 5 | 5 | 5 |
| duzy 240×168 | 5 | 5 | 5 |
| ogromny 336×238 | 5 | 5 | 5 |
| superogromny 672×476 | 5 | 5 | 5 |

### B10-minInlandFromSea — resolveRiverMapParams.minInlandFromSea

Źródło: `newGameMapDefaults.ts:326 (resolveRiverMapParams)` · **stała we wszystkich komórkach**

Uwaga: Typ lądu: brak zależności (funkcja nie przyjmuje typu; profil „pangea” działa dopiero w generatorze po liczbie mas, patrz sekcja G).

| rozmiar \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| malenki 76×52 | 2 | 2 | 2 |
| maly 108×74 | 2 | 2 | 2 |
| standardowy 168×120 | 2 | 2 | 2 |
| duzy 240×168 | 2 | 2 | 2 |
| ogromny 336×238 | 2 | 2 | 2 |
| superogromny 672×476 | 2 | 2 | 2 |

### B11-minInlandCell — resolveRiverMapParams.minInlandCell

Źródło: `newGameMapDefaults.ts:326 (resolveRiverMapParams)` · **zależy od wiersza i kolumny**

Uwaga: Typ lądu: brak zależności (funkcja nie przyjmuje typu; profil „pangea” działa dopiero w generatorze po liczbie mas, patrz sekcja G).

| rozmiar \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| malenki 76×52 | 4 | 5 | 6 |
| maly 108×74 | 4 | 5 | 8 |
| standardowy 168×120 | 5 | 8 | 12 |
| duzy 240×168 | 5 | 8 | 12 |
| ogromny 336×238 | 5 | 8 | 12 |
| superogromny 672×476 | 5 | 8 | 12 |

### B12-reliefSearchMin — resolveRiverMapParams.reliefSearchMin

Źródło: `newGameMapDefaults.ts:326 (resolveRiverMapParams)` · **stała we wszystkich komórkach**

Uwaga: Typ lądu: brak zależności (funkcja nie przyjmuje typu; profil „pangea” działa dopiero w generatorze po liczbie mas, patrz sekcja G).

| rozmiar \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| malenki 76×52 | 2 | 2 | 2 |
| maly 108×74 | 2 | 2 | 2 |
| standardowy 168×120 | 2 | 2 | 2 |
| duzy 240×168 | 2 | 2 | 2 |
| ogromny 336×238 | 2 | 2 | 2 |
| superogromny 672×476 | 2 | 2 | 2 |

### B13-reliefSearchMax — resolveRiverMapParams.reliefSearchMax

Źródło: `newGameMapDefaults.ts:326 (resolveRiverMapParams)` · **wiersze stałe (zależność od wiersza)**

Uwaga: Typ lądu: brak zależności (funkcja nie przyjmuje typu; profil „pangea” działa dopiero w generatorze po liczbie mas, patrz sekcja G).

| rozmiar \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| malenki 76×52 | 6 | 6 | 6 |
| maly 108×74 | 9 | 9 | 9 |
| standardowy 168×120 | 14 | 14 | 14 |
| duzy 240×168 | 20 | 20 | 20 |
| ogromny 336×238 | 28 | 28 | 28 |
| superogromny 672×476 | 28 | 28 | 28 |

### B14-expandSourceRadius — resolveRiverMapParams.expandSourceRadius

Źródło: `newGameMapDefaults.ts:326 (resolveRiverMapParams)` · **wiersze stałe (zależność od wiersza)**

Uwaga: Typ lądu: brak zależności (funkcja nie przyjmuje typu; profil „pangea” działa dopiero w generatorze po liczbie mas, patrz sekcja G).

| rozmiar \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| malenki 76×52 | 1 | 1 | 1 |
| maly 108×74 | 1 | 1 | 1 |
| standardowy 168×120 | 2 | 2 | 2 |
| duzy 240×168 | 3 | 3 | 3 |
| ogromny 336×238 | 4 | 4 | 4 |
| superogromny 672×476 | 5 | 5 | 5 |

### B15-feederSourceSepMult — resolveRiverMapParams.feederSourceSepMult

Źródło: `newGameMapDefaults.ts:326 (resolveRiverMapParams)` · **stała we wszystkich komórkach**

Uwaga: Typ lądu: brak zależności (funkcja nie przyjmuje typu; profil „pangea” działa dopiero w generatorze po liczbie mas, patrz sekcja G).

| rozmiar \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| malenki 76×52 | 0.35 | 0.35 | 0.35 |
| maly 108×74 | 0.35 | 0.35 | 0.35 |
| standardowy 168×120 | 0.35 | 0.35 | 0.35 |
| duzy 240×168 | 0.35 | 0.35 | 0.35 |
| ogromny 336×238 | 0.35 | 0.35 | 0.35 |
| superogromny 672×476 | 0.35 | 0.35 | 0.35 |

### B16-feederPasses — resolveRiverMapParams.feederPasses

Źródło: `newGameMapDefaults.ts:326 (resolveRiverMapParams)` · **wiersze stałe (zależność od wiersza)**

Uwaga: Typ lądu: brak zależności (funkcja nie przyjmuje typu; profil „pangea” działa dopiero w generatorze po liczbie mas, patrz sekcja G).

| rozmiar \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| malenki 76×52 | 4 | 4 | 4 |
| maly 108×74 | 4 | 4 | 4 |
| standardowy 168×120 | 5 | 5 | 5 |
| duzy 240×168 | 2 | 2 | 2 |
| ogromny 336×238 | 2 | 2 | 2 |
| superogromny 672×476 | 3 | 3 | 3 |

### B17-topUpPasses — resolveRiverMapParams.topUpPasses

Źródło: `newGameMapDefaults.ts:326 (resolveRiverMapParams)` · **wiersze stałe (zależność od wiersza)**

Uwaga: Typ lądu: brak zależności (funkcja nie przyjmuje typu; profil „pangea” działa dopiero w generatorze po liczbie mas, patrz sekcja G).

| rozmiar \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| malenki 76×52 | 6 | 6 | 6 |
| maly 108×74 | 7 | 7 | 7 |
| standardowy 168×120 | 8 | 8 | 8 |
| duzy 240×168 | 2 | 2 | 2 |
| ogromny 336×238 | 2 | 2 | 2 |
| superogromny 672×476 | 3 | 3 | 3 |

### C-TIER — riverMinPathLengthForTier / riverGridCellSizeForTier / maxRiversFromDensity (bazowe)

Źródło: `newGameMapDefaults.ts:278, 285, 254` · **zależy od wiersza i kolumny**

Uwaga: Stałe wobec wielkości mapy i typu lądu. Parametr maxRivers jest @deprecated (nieużywany przez generator).

| poziom \ parametr | min. długość (tier) | siatka N×N (tier) | maxRivers (bazowe, deprecated) |
|---|---|---|---|
| Mało | 15 | 10 | 20 |
| Normalnie | 25 | 5 | 50 |
| Dużo | 35 | 5 | 120 |

### D-TRACE — riverTraceLimitsForMap (minLen, maxLen, margin)

Źródło: `newGameMapDefaults.ts:395` · **zależy od wiersza i kolumny**

Uwaga: Typ lądu: brak zależności. Poziom: brak zależności (funkcja nie przyjmuje poziomu).

| rozmiar \ pole | minLen | maxLen | margin |
|---|---|---|---|
| malenki 76×52 (etykieta menu: Malenki) | 4 | 40 | 2 |
| maly 108×74 (etykieta menu: Mały) | 4 | 40 | 2 |
| standardowy 168×120 (etykieta menu: Standardowy) | 5 | 40 | 3 |
| duzy 240×168 (etykieta menu: Duży) | 5 | 40 | 4 |
| ogromny 336×238 (etykieta menu: Ogromny) | 5 | 52 | 5 |
| superogromny 672×476 (etykieta menu: Super Huge) | 5 | 104 | 11 |

### D-MEDNET — mediumTributaryMinNetLen (w,h) i mainRiverCoastMouthMaxGapForDims (w,h)

Źródło: `gen-helpers.ts:5834, 5845` · **zależy od wiersza i kolumny**

Uwaga: Stałe wobec typu i poziomu (funkcje nie przyjmują tych argumentów).

| rozmiar \ parametr | mediumTributaryMinNetLen | mainRiverCoastMouthMaxGapForDims |
|---|---|---|
| malenki 76×52 | 4 | 5 |
| maly 108×74 | 4 | 7 |
| standardowy 168×120 | 7 | 7 |
| duzy 240×168 | 7 | 7 |
| ogromny 336×238 | 7 | 7 |
| superogromny 672×476 | 7 | 7 |

### E-PROX — riverProximityMaxDist(cellSize) — cellSize = mainCell z resolveRiverMapParams

Źródło: `gen-helpers.ts:10375` · **stała we wszystkich komórkach**

Uwaga: Typ lądu: brak zależności (zależy tylko od siatki, a ta od poziomu i wielkości).

| rozmiar \ poziom | Mało | Normalnie | Dużo |
|---|---|---|---|
| malenki 76×52 | 5 | 5 | 5 |
| maly 108×74 | 5 | 5 | 5 |
| standardowy 168×120 | 5 | 5 | 5 |
| duzy 240×168 | 5 | 5 | 5 |
| ogromny 336×238 | 5 | 5 | 5 |
| superogromny 672×476 | 5 | 5 | 5 |

### E-MINLAND — minLandHexesForRiverCell(cellSize) — cellSize = mainCell

Źródło: `gen-helpers.ts:10368` · **stała we wszystkich komórkach**

Uwaga: Typ lądu: brak zależności.

| rozmiar \ poziom | Mało | Normalnie | Dużo |
|---|---|---|---|
| malenki 76×52 | 3 | 3 | 3 |
| maly 108×74 | 3 | 3 | 3 |
| standardowy 168×120 | 3 | 3 | 3 |
| duzy 240×168 | 3 | 3 | 3 |
| ogromny 336×238 | 3 | 3 | 3 |
| superogromny 672×476 | 3 | 3 | 3 |

### F-QUOTA — riversQuotaForLandMass(masa, tier) — limit rzek na masę

Źródło: `gen-helpers.ts:5478` · **zależy od wiersza i kolumny**

Uwaga: MARTWY KOD: riversQuotaForLandMass nie ma wywołań w gra/src (grep 2026-12-09). Macierz pokazuje wartość funkcji, nie wartość używaną w grze. Typ lądu: przez masę. Wielkość mapy: brak zależności.

| masa lądu (hexy) \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| 2 pól | 0 | 0 | 0 |
| 5 pól | 0 | 0 | 0 |
| 8 pól | 3 | 3 | 3 |
| 14 pól | 3 | 7 | 14 |
| 20 pól | 4 | 10 | 20 |
| 28 pól | 6 | 14 | 28 |
| 40 pól | 8 | 20 | 40 |
| 56 pól | 11 | 28 | 56 |
| 57 pól | 11 | 29 | 57 |
| 100 pól | 20 | 50 | 100 |
| 400 pól | 80 | 200 | 400 |
| 930 pól | 186 | 465 | 930 |
| 1100 pól | 220 | 550 | 1100 |
| 1512 pól | 302 | 756 | 1512 |
| 2000 pól | 400 | 1000 | 2000 |
| 4800 pól | 960 | 2400 | 4800 |
| 5000 pól | 1000 | 2500 | 5000 |

### F-TREEWANT — budżet głównych gałęzi drzewa want = max(1, round(masa/140 × treeTierFactor))

Źródło: `gen-helpers.ts:13101 (treeTierFactor), 13121 (want)` · **zależy od wiersza i kolumny**

Uwaga: WZÓR ODTWORZONY RĘCZNIE z kodu (funkcja lokalna, nieeksportowana). Brak wywołania realnej funkcji; sprawdzane w teście zgodności (sekcja weryfikacji).

| masa lądu (hexy) \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| 2 pól | 1 | 1 | 1 |
| 5 pól | 1 | 1 | 1 |
| 8 pól | 1 | 1 | 1 |
| 14 pól | 1 | 1 | 1 |
| 20 pól | 1 | 1 | 1 |
| 28 pól | 1 | 1 | 1 |
| 40 pól | 1 | 1 | 1 |
| 56 pól | 1 | 1 | 1 |
| 57 pól | 1 | 1 | 1 |
| 100 pól | 1 | 1 | 2 |
| 400 pól | 2 | 3 | 9 |
| 930 pól | 4 | 7 | 20 |
| 1100 pól | 5 | 8 | 24 |
| 1512 pól | 6 | 11 | 32 |
| 2000 pól | 9 | 14 | 43 |
| 4800 pól | 21 | 34 | 103 |
| 5000 pól | 21 | 36 | 107 |

### F-MOUTHGAP — maxMouthGapForLandSize(masa, w, h) — dozwolony odstęp ujść wzdłuż wybrzeża

Źródło: `gen-helpers.ts:5860` · **zależy od wiersza i kolumny**

Uwaga: Poziom „Rzeki”: brak zależności (brak argumentu). Typ lądu: przez masę.

| masa lądu (hexy) \ rozmiar | malenki | maly | standardowy | duzy | ogromny | superogromny |
|---|---|---|---|---|---|---|
| 2 pól | 2 | 2 | 2 | 2 | 2 | 2 |
| 5 pól | 2 | 2 | 2 | 2 | 2 | 2 |
| 8 pól | 2 | 2 | 2 | 2 | 2 | 2 |
| 14 pól | 2 | 2 | 2 | 2 | 2 | 2 |
| 20 pól | 2 | 2 | 2 | 2 | 2 | 2 |
| 28 pól | 3 | 3 | 3 | 3 | 3 | 3 |
| 40 pól | 5 | 5 | 5 | 5 | 5 | 5 |
| 56 pól | 5 | 7 | 7 | 7 | 7 | 7 |
| 57 pól | 5 | 7 | 7 | 7 | 7 | 7 |
| 100 pól | 5 | 7 | 7 | 7 | 7 | 7 |
| 400 pól | 5 | 7 | 7 | 7 | 7 | 7 |
| 930 pól | 5 | 7 | 7 | 7 | 7 | 7 |
| 1100 pól | 5 | 7 | 7 | 7 | 7 | 7 |
| 1512 pól | 5 | 7 | 7 | 7 | 7 | 7 |
| 2000 pól | 5 | 7 | 7 | 7 | 7 | 7 |
| 4800 pól | 5 | 7 | 7 | 7 | 7 | 7 |
| 5000 pól | 5 | 7 | 7 | 7 | 7 | 7 |

### F-COVERAVG — riverInteriorCoverGoal(masa, pole mapy, poziom).avg — średnia odległość lądu od rzeki

Źródło: `gen-helpers.ts:12179` · **zależy od wiersza i kolumny**

Uwaga: Poniżej RIVER_INTERIOR_COVER_MIN_MASS (57) pokrycie wnętrza nie działa (brak wiersza). Typ lądu: przez masę.

| masa lądu (hexy) \ rozmiar · poziom | malenki · Mało | malenki · Normalnie | malenki · Dużo | maly · Mało | maly · Normalnie | maly · Dużo | standardowy · Mało | standardowy · Normalnie | standardowy · Dużo | duzy · Mało | duzy · Normalnie | duzy · Dużo | ogromny · Mało | ogromny · Normalnie | ogromny · Dużo | superogromny · Mało | superogromny · Normalnie | superogromny · Dużo |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 57 pól | 0.675 | 0.55 | 0.5 | 0.675 | 0.55 | 0.5 | 0.675 | 0.55 | 0.5 | 0.675 | 0.55 | 0.5 | 0.675 | 0.55 | 0.5 | 0.675 | 0.55 | 0.5 |
| 100 pól | 0.675 | 0.55 | 0.5 | 0.675 | 0.55 | 0.5 | 0.675 | 0.55 | 0.5 | 0.675 | 0.55 | 0.5 | 0.675 | 0.55 | 0.5 | 0.675 | 0.55 | 0.5 |
| 400 pól | 0.675 | 0.55 | 0.5 | 0.898 | 0.732 | 0.665 | 1.536 | 1.251 | 1.138 | 1.536 | 1.251 | 1.138 | 1.536 | 1.251 | 1.138 | 1.536 | 1.251 | 1.138 |
| 930 pól | 0.675 | 0.55 | 0.5 | 0.972 | 0.792 | 0.72 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 |
| 1100 pól | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 |
| 1512 pól | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 |
| 2000 pól | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 |
| 4800 pól | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 |
| 5000 pól | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 |

### F-COVEROVER5 — riverInteriorCoverGoal(...).over5Share — dopuszczalny odsetek pól > 5 od rzeki

Źródło: `gen-helpers.ts:12179` · **zależy od wiersza i kolumny**

Uwaga: Wartość podana dla poziomu „Dużo”. Niezależność od poziomu sprawdzona w sekcji Weryfikacja (check overLevelInvariant).

| masa lądu (hexy) \ rozmiar | malenki | maly | standardowy | duzy | ogromny | superogromny |
|---|---|---|---|---|---|---|
| 57 pól | 0% | 0% | 0% | 0% | 0% | 0% |
| 100 pól | 0% | 0% | 0% | 0% | 0% | 0% |
| 400 pól | 0% | 0.389% | 1.5% | 1.5% | 1.5% | 1.5% |
| 930 pól | 0% | 0.519% | 2% | 2% | 2% | 2% |
| 1100 pól | 2% | 2% | 2% | 2% | 2% | 2% |
| 1512 pól | 2% | 2% | 2% | 2% | 2% | 2% |
| 2000 pól | 2% | 2% | 2% | 2% | 2% | 2% |
| 4800 pól | 2% | 2% | 2% | 2% | 2% | 2% |
| 5000 pól | 2% | 2% | 2% | 2% | 2% | 2% |

### G-TYP-LAND — Typ lądu × wielkość: ARYTMETYCZNY LĄD (udział × powierzchnia) — NIE zmierzona masa

Źródło: `gen-helpers.ts:3279 (udział), ROZMIAR_DIMS` · **zależy od wiersza i kolumny**

Uwaga: NIE_ZMIERZONO: rzeczywiste masy po generacji (liczba i największa masa) nie zostały zmierzone w tej rundzie; wartość to udział × powierzchnia. Obrona/Evaluator: decyzja o pomiarze w rundzie 2.

| typ lądu \ rozmiar | malenki | maly | standardowy | duzy | ogromny | superogromny |
|---|---|---|---|---|---|---|
| pangea (udział 60%) | 2371 | 4795 | 12096 | 24192 | 47981 | 191923 |
| kontynenty (udział 30%) | 1186 | 2398 | 6048 | 12096 | 23990 | 95962 |
| wyspy (udział 50%) | 1976 | 3996 | 10080 | 20160 | 39984 | 159936 |
| ziemia (udział 21%) | 830 | 1678 | 4234 | 8467 | 16793 | 67173 |

### G-TYP-QUOTA — Typ × wielkość × poziom: riversQuotaForLandMass(lad arytmetyczny, poziom)

Źródło: `gen-helpers.ts:5478` · **zależy od wiersza i kolumny**

Uwaga: Przybliżenie (patrz G-TYP-LAND).

| typ lądu \ rozmiar · poziom | malenki · Mało | malenki · Normalnie | malenki · Dużo | maly · Mało | maly · Normalnie | maly · Dużo | standardowy · Mało | standardowy · Normalnie | standardowy · Dużo | duzy · Mało | duzy · Normalnie | duzy · Dużo | ogromny · Mało | ogromny · Normalnie | ogromny · Dużo | superogromny · Mało | superogromny · Normalnie | superogromny · Dużo |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| pangea | 474 | 1186 | 2371 | 959 | 2398 | 4795 | 2419 | 6048 | 12096 | 4838 | 12096 | 24192 | 9596 | 23991 | 47981 | 38385 | 95962 | 191923 |
| kontynenty | 237 | 593 | 1186 | 480 | 1199 | 2398 | 1210 | 3024 | 6048 | 2419 | 6048 | 12096 | 4798 | 11995 | 23990 | 19192 | 47981 | 95962 |
| wyspy | 395 | 988 | 1976 | 799 | 1998 | 3996 | 2016 | 5040 | 10080 | 4032 | 10080 | 20160 | 7997 | 19992 | 39984 | 31987 | 79968 | 159936 |
| ziemia | 166 | 415 | 830 | 336 | 839 | 1678 | 847 | 2117 | 4234 | 1693 | 4234 | 8467 | 3359 | 8397 | 16793 | 13435 | 33587 | 67173 |

### G-TYP-MOUTH — Typ × wielkość: maxMouthGapForLandSize(lad arytmetyczny, w, h)

Źródło: `gen-helpers.ts:5860` · **kolumny stałe (zależność od kolumny)**

Uwaga: Przybliżenie (patrz G-TYP-LAND).

| typ lądu \ rozmiar | malenki | maly | standardowy | duzy | ogromny | superogromny |
|---|---|---|---|---|---|---|
| pangea | 5 | 7 | 7 | 7 | 7 | 7 |
| kontynenty | 5 | 7 | 7 | 7 | 7 | 7 |
| wyspy | 5 | 7 | 7 | 7 | 7 | 7 |
| ziemia | 5 | 7 | 7 | 7 | 7 | 7 |

### G-TYP-WANT — Typ × wielkość × poziom: budżet głównych gałęzi (want)

Źródło: `gen-helpers.ts:13101, 13121 (wzór odtworzony ręcznie)` · **zależy od wiersza i kolumny**

Uwaga: Przybliżenie (patrz G-TYP-LAND). Wzór ręczny, bez wywołania realnej funkcji.

| typ lądu \ rozmiar · poziom | malenki · Mało | malenki · Normalnie | malenki · Dużo | maly · Mało | maly · Normalnie | maly · Dużo | standardowy · Mało | standardowy · Normalnie | standardowy · Dużo | duzy · Mało | duzy · Normalnie | duzy · Dużo | ogromny · Mało | ogromny · Normalnie | ogromny · Dużo | superogromny · Mało | superogromny · Normalnie | superogromny · Dużo |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| pangea | 10 | 17 | 51 | 21 | 34 | 103 | 52 | 86 | 259 | 104 | 173 | 518 | 206 | 343 | 1028 | 823 | 1371 | 4113 |
| kontynenty | 5 | 8 | 25 | 10 | 17 | 51 | 26 | 43 | 130 | 52 | 86 | 259 | 103 | 171 | 514 | 411 | 685 | 2056 |
| wyspy | 8 | 14 | 42 | 17 | 29 | 86 | 43 | 72 | 216 | 86 | 144 | 432 | 171 | 286 | 857 | 685 | 1142 | 3427 |
| ziemia | 4 | 6 | 18 | 7 | 12 | 36 | 18 | 30 | 91 | 36 | 60 | 181 | 72 | 120 | 360 | 288 | 480 | 1439 |

### G-TYP-COVERAVG — Typ × wielkość × poziom: cel pokrycia wnętrza (avg) dla masy = lad arytmetyczny

Źródło: `gen-helpers.ts:12179` · **zależy od wiersza i kolumny**

Uwaga: Przybliżenie (patrz G-TYP-LAND).

| typ lądu \ rozmiar · poziom | malenki · Mało | malenki · Normalnie | malenki · Dużo | maly · Mało | maly · Normalnie | maly · Dużo | standardowy · Mało | standardowy · Normalnie | standardowy · Dużo | duzy · Mało | duzy · Normalnie | duzy · Dużo | ogromny · Mało | ogromny · Normalnie | ogromny · Dużo | superogromny · Mało | superogromny · Normalnie | superogromny · Dużo |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| pangea | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 |
| kontynenty | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 |
| wyspy | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 |
| ziemia | 0.675 | 0.55 | 0.5 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 | 1.823 | 1.485 | 1.35 |

### R-TREECAPS — limity gałęzi na rodzica: maxMediums / maxSmalls (generateRiverTree)

Źródło: `gen-helpers.ts:13099-13100` · **zależy od wiersza i kolumny**

Uwaga: WARTOŚCI Z KODU (literały w generateRiverTree, funkcja nieeksportowana) — nie wywołane. Wobec wielkości i typu: stałe.

| poziom \ limit | maxMediums | maxSmalls |
|---|---|---|
| Mało | 5 | 6 |
| Normalnie | 6 | 8 |
| Dużo | 10 | 12 |

### R-PANGEA-BOOT — pangeaBootstrapRiverTarget(areaScale, landHexCount) i pangeaBootstrapMouthMinSep / pangeaBootstrapMaxConsecutiveFails (skala rozmiaru)

Źródło: `gen-helpers.ts:10507, 10526, 10531 (odtworzone ręcznie)` · **zależy od wiersza i kolumny**

Uwaga: WZORY ODTWORZONE RĘCZNIE z kodu (funkcje nieeksportowane). Cel bootstrap liczony dla lądu Pangea jako udział 60% × powierzchnia (przybliżenie, NIE_ZMIERZONO).

| rozmiar \ parametr | cel bootstrap (ląd Pangea arytm.) | ujścia min. odstęp | max kolejnych porażek |
|---|---|---|---|
| malenki 76×52 | 26 | 8 | 13 |
| maly 108×74 | 29 | 8 | 14 |
| standardowy 168×120 | 36 | 8 | 16 |
| duzy 240×168 | 43 | 8 | 18 |
| ogromny 336×238 | 84 | 8 | 22 |
| superogromny 672×476 | 391 | 5 | 34 |

### R-PANGEA-GROWTHCAP — pangeaCoastRiverGrowthCap(maxLen, minDim) — limit wzrostu rzek od brzegu na Pangea

Źródło: `gen-helpers.ts:10539 (odtworzone ręcznie)` · **zależy od wiersza i kolumny**

Uwaga: WZÓR RĘCZNY (funkcja nieeksportowana), argumenty z resolveRiverMapParams. Typ: stały; działa tylko przy profilu pangea.

| rozmiar \ poziom | Mało | Normalnie | Dużo |
|---|---|---|---|
| malenki 76×52 | 32 | 32 | 32 |
| maly 108×74 | 45 | 45 | 45 |
| standardowy 168×120 | 74 | 74 | 74 |
| duzy 240×168 | 83 | 104 | 104 |
| ogromny 336×238 | 96 | 139 | 147 |
| superogromny 672×476 | 192 | 192 | 194 |

## Stałe (wartości jednowymiarowe)

| stała | wartość | źródło | opis |
|---|---|---|---|
| riverTreeMinMass() | 57 | riverGenSwitch.ts:129 | próg masy pełnego drzewa rzek (domyślnie 57) |
| RIVER_TREE_FULL_MIN_MASS_DEFAULT | 57 | riverGenSwitch.ts:122 | domyślny próg (57) |
| RIVER_TREE_LAND_PER_MAIN | 140 | gen-helpers.ts:12123 | pól lądu na jedną główną |
| RIVER_TREE_MEDIUMS_PER_MAIN | 4 | gen-helpers.ts:12125 | średnich na główną |
| RIVER_TREE_SMALLS_PER_MEDIUM | 4 | gen-helpers.ts:12126 | małych na średnią |
| RIVER_TREE_SHORT_STREAM_MAX_MASS | 56 | gen-helpers.ts:12137 | górna masa samodzielnego cieku |
| RIVER_TREE_SHORT_STREAM_MAX_LEN | 8 | gen-helpers.ts:12139 | długość samodzielnego cieku |
| MOUTH_GAP_REF_LAND_SIZE | 57 | gen-helpers.ts:5852 | masa referencyjna odstępu ujść |
| MAIN_RIVER_COAST_MOUTH_MAX_GAP | 7 | gen-helpers.ts:5842 | maks. odstęp ujść (7) |
| MAIN_RIVER_MIN_PATH_SEP | 3 | gen-helpers.ts:5820 | min. odległość między głównymi nurtami |
| RIVER_PROXIMITY_MAX_DIST | 5 | gen-helpers.ts:10373 | maks. odległość lądu od rzeki (bazowa) |
| SHORT_RIVER_MAX_DIST_FROM_MEDIUM | 5 | gen-helpers.ts:8797 | źródło cieku od średniej |
| RIVER_INTERIOR_COVER_MIN_MASS | 57 | gen-helpers.ts:12195 | min. masa dla pokrycia wnętrza |
| RIVER_INTERIOR_GOAL_REF_MAP_AREA | 5040 | gen-helpers.ts:12154 | referencyjna powierzchnia (84×60) |
| RIVER_INTERIOR_GOAL_KNOT_LO_MASS | 930 | gen-helpers.ts:12151 | węzeł dolny masy (930) |
| RIVER_INTERIOR_GOAL_KNOT_HI_MASS | 1100 | gen-helpers.ts:12152 | węzeł górny masy (1100) |
| RIVER_INTERIOR_GOAL_AVG_LO | 0.5 | gen-helpers.ts:12155 | avg dla małego lądu |
| RIVER_INTERIOR_GOAL_AVG_HI | 1.35 | gen-helpers.ts:12156 | avg dla dużego lądu |
| RIVER_INTERIOR_GOAL_TIER_SCALE | {"low":1.35,"medium":1.1,"high":1} | gen-helpers.ts:12157 | mnożnik per poziom (Mało 1,35 / Normalnie 1,1 / Dużo 1) |
| RIVER_INTERIOR_GOAL_OVER5_LO | 0 | gen-helpers.ts:12159 | over5 dla małego lądu |
| RIVER_INTERIOR_GOAL_OVER5_HI | 0.02 | gen-helpers.ts:12160 | over5 dla dużego lądu |
| RIVER_INTERIOR_GOAL_MAX_FAR_DIST | 99 | gen-helpers.ts:12161 | maxDist (99 = wyłączone) |
| RIVER_MIN_INLAND_FROM_SEA | 2 | gen-helpers.ts:5803 | min. odsunięcie od morza (stała) |
| RIVER_MIN_MAIN_LEN | 3 | gen-helpers.ts:5809 | próg degeneracji głównej |
| RIVER_HARD_MEANDER_LEN | 8 | gen-helpers.ts:5814 | twardy meander (domyślny, nadpisywany przez resolve) |
| RIVER_MOUTH_TAIL_LEN | 5 | gen-helpers.ts:5817 | domyślny ogon ujścia (nadpisywany przez resolve) |
| MEDIUM_TRIBUTARY_SPACING_HEX | 4 | gen-helpers.ts:5823 | odstęp spawnów średnich dopływów (stały 4) |
| mediumTributarySpacingHex(w,h,perf) | 4 | gen-helpers.ts:5826 | wynik funkcji: stały dla każdego rozmiaru i trybu perf |
| MEDIUM_TRIBUTARY_MIN_NET_LEN | 7 | gen-helpers.ts:5831 | domyślna min. długość dopływu netto |
| MIN_RIVER_SOURCES_PER_WATER_CELL | 1 | gen-helpers.ts:1795 | źródła na komórkę wody |
| RIVER_TURN_WINDOW_HEX | 6 | gen-helpers.ts:7398 | okno zakrętu (hex) |
| RIVER_TURN_WINDOW_MAX_SUM | 1 | gen-helpers.ts:7399 | maks. suma zakrętów w oknie |
| MAIN_RIVER_GRID_STRIDE | 1 | gen-helpers.ts:8805 | krok siatki głównych (1) |
| RIVER_REF_AREA | 20160 | newGameMapDefaults.ts:292 | referencyjna powierzchnia 168×120 |

## Próbka weryfikacyjna (ziarno 42, 15 komórek)

| macierz | wiersz | kolumna | wartość |
|---|---|---|---|
| F-COVERAVG | 930 pól | maly · Mało | 0.972 |
| F-MOUTHGAP | 2000 pól | superogromny | 7 |
| G-TYP-COVERAVG | kontynenty | malenki · Normalnie | 1.485 |
| F-COVEROVER5 | 1100 pól | malenki | 2% |
| G-TYP-QUOTA | pangea | standardowy · Normalnie | 6048 |
| F-COVEROVER5 | 400 pól | standardowy | 1.5% |
| F-MOUTHGAP | 4800 pól | maly | 7 |
| B10-minInlandFromSea | malenki 76×52 | Mało | 2 |
| B03-mainCell | ogromny 336×238 | Mało | 10 |
| B14-expandSourceRadius | duzy 240×168 | Dużo | 3 |
| C-TIER | Dużo | siatka N×N (tier) | 5 |
| R-PANGEA-GROWTHCAP | ogromny 336×238 | Dużo | 147 |
| F-COVEROVER5 | 2000 pól | maly | 2% |
| F-COVERAVG | 5000 pól | ogromny · Mało | 1.823 |
| F-QUOTA | 28 pól | Mało | 6 |

## Kontrole własne narzędzia

| kontrola | wynik |
|---|---|
| over5 niezależny od poziomu (wszystkie masy ≥57, wszystkie rozmiary) | TAK |
| avg zależy od poziomu (masy 930–2000) | TAK |
| wartości stałe z riverTreeMinMass = 57 | TAK |
| Super Huge mapa 672×476 ma etykietę menu „Super Huge” | TAK |
