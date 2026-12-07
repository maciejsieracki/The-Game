# Wartości efektywne parametrów rzek (params-dump.cjs, realne funkcje gra/src)

## A. Rozmiary map (ROZMIAR_DIMS), etykieta wielkości, areaScale

| rozmiar | w×h | etykieta wielkości | areaScale |
|---|---|---|---|
| malenki | 76×52 | mala | 0.443 |
| maly | 108×74 | srednia | 0.630 |
| standardowy | 168×120 | duza | 1.000 |
| duzy | 240×168 | ogromna | 1.414 |
| ogromny | 336×238 | ogromna | 1.992 |
| superogromny | 672×476 | super | 3.983 |

## B. Parametry rzek per poziom i rozmiar (resolveRiverMapParams)

| rozmiar | Poziom | minLen | maxLen | mainCell | tributaryCell | gridTraceMinLen | feederMinLen | hardMeanderLen | mouthTailLen | minInlandFromSea |
|---|---|---|---|---|---|---|---|---|---|---|
| malenki | Mało | 10 | 30 | 10 | 5 | 5 | 4 | 4 | 3 | 2 |
| malenki | Normalnie | 16 | 39 | 5 | 3 | 6 | 4 | 4 | 3 | 2 |
| malenki | Dużo | 18 | 39 | 5 | 3 | 6 | 4 | 4 | 3 | 2 |
| maly | Mało | 10 | 30 | 10 | 5 | 5 | 4 | 5 | 3 | 2 |
| maly | Normalnie | 16 | 48 | 5 | 3 | 6 | 5 | 5 | 3 | 2 |
| maly | Dużo | 23 | 55 | 5 | 3 | 6 | 5 | 5 | 3 | 2 |
| standardowy | Mało | 15 | 45 | 10 | 5 | 5 | 4 | 8 | 5 | 2 |
| standardowy | Normalnie | 25 | 75 | 5 | 3 | 6 | 5 | 8 | 5 | 2 |
| standardowy | Dużo | 35 | 90 | 5 | 3 | 6 | 5 | 8 | 5 | 2 |
| duzy | Mało | 15 | 45 | 10 | 5 | 5 | 4 | 8 | 5 | 2 |
| duzy | Normalnie | 25 | 75 | 5 | 3 | 6 | 5 | 8 | 5 | 2 |
| duzy | Dużo | 35 | 105 | 5 | 3 | 6 | 5 | 8 | 5 | 2 |
| ogromny | Mało | 15 | 52 | 10 | 5 | 5 | 4 | 8 | 5 | 2 |
| ogromny | Normalnie | 25 | 75 | 5 | 3 | 6 | 5 | 8 | 5 | 2 |
| ogromny | Dużo | 35 | 105 | 5 | 3 | 6 | 5 | 8 | 5 | 2 |
| superogromny | Mało | 15 | 104 | 10 | 5 | 5 | 4 | 8 | 5 | 2 |
| superogromny | Normalnie | 25 | 104 | 5 | 3 | 6 | 5 | 8 | 5 | 2 |
| superogromny | Dużo | 35 | 105 | 5 | 3 | 6 | 5 | 8 | 5 | 2 |

## C. Stałe drzewa rzek i progi wielkości lądu

- riverTreeMinMass() = 57
- RIVER_TREE_LAND_PER_MAIN = 140; MEDIUMS_PER_MAIN = 4; SMALLS_PER_MEDIUM = 4
- RIVER_TREE_SHORT_STREAM_MAX_MASS = 56; SHORT_STREAM_MAX_LEN = 8; MOUTH_GAP_REF_LAND_SIZE = 57; MAIN_RIVER_COAST_MOUTH_MAX_GAP = 7
- MAIN_RIVER_MIN_PATH_SEP = 3; RIVER_PROXIMITY_MAX_DIST = 5; SHORT_RIVER_MAX_DIST_FROM_MEDIUM = 5

### C1. Limit odstępu ujść wzdłuż wybrzeża (maxMouthGapForLandSize) i budżet głównych (want) per masa

want = max(1, round(masa / 140 × treeTierFactor)); treeTierFactor (odczyt z generateRiverTree): Mało 0,6 / Normalnie 1 / Dużo 3. Limit odstępu nie zależy od poziomu.

| masa (hexy) | maxMouthGap Standardowy | maxMouthGap Mały | want Mało | want Normalnie | want Dużo | minLen Mało / Normalnie / Dużo (Standardowy) |
|---|---|---|---|---|---|---|
| 5 | 2 | 2 | 1 | 1 | 1 | 15 / 25 / 35 |
| 8 | 2 | 2 | 1 | 1 | 1 | 15 / 25 / 35 |
| 20 | 2 | 2 | 1 | 1 | 1 | 15 / 25 / 35 |
| 56 | 7 | 7 | 1 | 1 | 1 | 15 / 25 / 35 |
| 57 | 7 | 7 | 1 | 1 | 1 | 15 / 25 / 35 |
| 100 | 7 | 7 | 1 | 1 | 2 | 15 / 25 / 35 |
| 400 | 7 | 7 | 2 | 3 | 9 | 15 / 25 / 35 |
| 2000 | 7 | 7 | 9 | 14 | 43 | 15 / 25 / 35 |
