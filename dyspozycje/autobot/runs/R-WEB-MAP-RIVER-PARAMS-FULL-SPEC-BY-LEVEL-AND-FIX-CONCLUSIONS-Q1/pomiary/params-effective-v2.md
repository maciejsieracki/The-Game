# Wartości efektywne parametrów rzek (params-dump-v2.cjs, realne funkcje gra/src, baza dbf0f9f8e)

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

| rozmiar | Poziom | minLen | maxLen | mainCell | tributaryCell | gridTraceMinLen | feederMinLen | hardMeanderLen | mouthTailLen | minInlandFromSea | reliefSearchMax | expandSourceRadius | feederSourceSepMult |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| malenki | Mało | 10 | 30 | 10 | 5 | 5 | 4 | 4 | 3 | 2 | 6 | 1 | 0.35 |
| malenki | Normalnie | 16 | 39 | 5 | 3 | 6 | 4 | 4 | 3 | 2 | 6 | 1 | 0.35 |
| malenki | Dużo | 18 | 39 | 5 | 3 | 6 | 4 | 4 | 3 | 2 | 6 | 1 | 0.35 |
| maly | Mało | 10 | 30 | 10 | 5 | 5 | 4 | 5 | 3 | 2 | 9 | 1 | 0.35 |
| maly | Normalnie | 16 | 48 | 5 | 3 | 6 | 5 | 5 | 3 | 2 | 9 | 1 | 0.35 |
| maly | Dużo | 23 | 55 | 5 | 3 | 6 | 5 | 5 | 3 | 2 | 9 | 1 | 0.35 |
| standardowy | Mało | 15 | 45 | 10 | 5 | 5 | 4 | 8 | 5 | 2 | 14 | 2 | 0.35 |
| standardowy | Normalnie | 25 | 75 | 5 | 3 | 6 | 5 | 8 | 5 | 2 | 14 | 2 | 0.35 |
| standardowy | Dużo | 35 | 90 | 5 | 3 | 6 | 5 | 8 | 5 | 2 | 14 | 2 | 0.35 |
| duzy | Mało | 15 | 45 | 10 | 5 | 5 | 4 | 8 | 5 | 2 | 20 | 3 | 0.35 |
| duzy | Normalnie | 25 | 75 | 5 | 3 | 6 | 5 | 8 | 5 | 2 | 20 | 3 | 0.35 |
| duzy | Dużo | 35 | 105 | 5 | 3 | 6 | 5 | 8 | 5 | 2 | 20 | 3 | 0.35 |
| ogromny | Mało | 15 | 52 | 10 | 5 | 5 | 4 | 8 | 5 | 2 | 28 | 4 | 0.35 |
| ogromny | Normalnie | 25 | 75 | 5 | 3 | 6 | 5 | 8 | 5 | 2 | 28 | 4 | 0.35 |
| ogromny | Dużo | 35 | 105 | 5 | 3 | 6 | 5 | 8 | 5 | 2 | 28 | 4 | 0.35 |
| superogromny | Mało | 15 | 104 | 10 | 5 | 5 | 4 | 8 | 5 | 2 | 28 | 5 | 0.35 |
| superogromny | Normalnie | 25 | 104 | 5 | 3 | 6 | 5 | 8 | 5 | 2 | 28 | 5 | 0.35 |
| superogromny | Dużo | 35 | 105 | 5 | 3 | 6 | 5 | 8 | 5 | 2 | 28 | 5 | 0.35 |

## C. Stałe drzewa rzek i progi wielkości lądu

- riverTreeMinMass() = 57
- RIVER_TREE_LAND_PER_MAIN = 140; MEDIUMS_PER_MAIN = 4; SMALLS_PER_MEDIUM = 4
- RIVER_TREE_SHORT_STREAM_MAX_MASS = 56; SHORT_STREAM_MAX_LEN = 8; MOUTH_GAP_REF_LAND_SIZE = 57; MAIN_RIVER_COAST_MOUTH_MAX_GAP = 7
- MAIN_RIVER_MIN_PATH_SEP = 3; RIVER_PROXIMITY_MAX_DIST = 5; SHORT_RIVER_MAX_DIST_FROM_MEDIUM = 5
- RIVER_INTERIOR_COVER_MIN_MASS (Q56: pokrycie wnętrza tylko dla mas od tej wielkości) = 57

### C1. Limit odstępu ujść wzdłuż wybrzeża (maxMouthGapForLandSize) per masa i rozmiar mapy

| masa (pola) | maxMouthGap Malenki | maxMouthGap Mały | maxMouthGap Standardowy | maxMouthGap Duży |
|---|---|---|---|---|
| 5 | 2 | 2 | 2 | 2 |
| 8 | 2 | 2 | 2 | 2 |
| 20 | 2 | 2 | 2 | 2 |
| 56 | 5 | 7 | 7 | 7 |
| 57 | 5 | 7 | 7 | 7 |
| 100 | 5 | 7 | 7 | 7 |
| 400 | 5 | 7 | 7 | 7 |
| 2000 | 5 | 7 | 7 | 7 |

Limit odstępu nie zależy od poziomu „Rzeki” (brak argumentu poziomu w maxMouthGapForLandSize).

### C2. Budżet głównych want = max(1, round(masa / 140 × treeTierFactor)) — WZÓR Z KODU, nie wartość z uruchomienia

treeTierFactor jest zmienną lokalną generateRiverTree (gen-helpers.ts:13013: Mało 0,6 / Normalnie 1 / Dużo 3); tu wartości liczone tym samym wzorem.

| masa (pola) | want Mało | want Normalnie | want Dużo | minLen Standardowy Mało / Normalnie / Dużo |
|---|---|---|---|---|
| 5 | 1 | 1 | 1 | 15 / 25 / 35 |
| 8 | 1 | 1 | 1 | 15 / 25 / 35 |
| 20 | 1 | 1 | 1 | 15 / 25 / 35 |
| 56 | 1 | 1 | 1 | 15 / 25 / 35 |
| 57 | 1 | 1 | 1 | 15 / 25 / 35 |
| 100 | 1 | 1 | 2 | 15 / 25 / 35 |
| 400 | 2 | 3 | 9 | 15 / 25 / 35 |
| 2000 | 9 | 14 | 43 | 15 / 25 / 35 |

## D. Cel pokrycia wnętrza masy lądu (Q56) — riverInteriorCoverGoal (realna funkcja)

avg = średnia odległość pola lądu od rzeki (w polach) do osiągnięcia; over5 = odsetek pól > 5 od rzeki dopuszczony; e = luz (0 mały ląd … 1 duży). Mapa: powierzchnia w×h.

### D-malenki (76×52, powierzchnia 3952)

| masa (pola) | avg Mało | avg Normalnie | avg Dużo | over5 (wszystkie poziomy) | maxDist |
|---|---|---|---|---|---|
| 57 | 0.68 | 0.55 | 0.50 | 0.00% | 99 |
| 100 | 0.68 | 0.55 | 0.50 | 0.00% | 99 |
| 400 | 0.68 | 0.55 | 0.50 | 0.00% | 99 |
| 930 | 0.68 | 0.55 | 0.50 | 0.00% | 99 |
| 1100 | 1.82 | 1.49 | 1.35 | 2.00% | 99 |
| 2000 | 1.82 | 1.49 | 1.35 | 2.00% | 99 |

### D-maly (108×74, powierzchnia 7992)

| masa (pola) | avg Mało | avg Normalnie | avg Dużo | over5 (wszystkie poziomy) | maxDist |
|---|---|---|---|---|---|
| 57 | 0.68 | 0.55 | 0.50 | 0.00% | 99 |
| 100 | 0.68 | 0.55 | 0.50 | 0.00% | 99 |
| 400 | 0.90 | 0.73 | 0.67 | 0.39% | 99 |
| 930 | 0.97 | 0.79 | 0.72 | 0.52% | 99 |
| 1100 | 1.82 | 1.49 | 1.35 | 2.00% | 99 |
| 2000 | 1.82 | 1.49 | 1.35 | 2.00% | 99 |

### D-standardowy (168×120, powierzchnia 20160)

| masa (pola) | avg Mało | avg Normalnie | avg Dużo | over5 (wszystkie poziomy) | maxDist |
|---|---|---|---|---|---|
| 57 | 0.68 | 0.55 | 0.50 | 0.00% | 99 |
| 100 | 0.68 | 0.55 | 0.50 | 0.00% | 99 |
| 400 | 1.54 | 1.25 | 1.14 | 1.50% | 99 |
| 930 | 1.82 | 1.49 | 1.35 | 2.00% | 99 |
| 1100 | 1.82 | 1.49 | 1.35 | 2.00% | 99 |
| 2000 | 1.82 | 1.49 | 1.35 | 2.00% | 99 |

### D-duzy (240×168, powierzchnia 40320)

| masa (pola) | avg Mało | avg Normalnie | avg Dużo | over5 (wszystkie poziomy) | maxDist |
|---|---|---|---|---|---|
| 57 | 0.68 | 0.55 | 0.50 | 0.00% | 99 |
| 100 | 0.68 | 0.55 | 0.50 | 0.00% | 99 |
| 400 | 1.54 | 1.25 | 1.14 | 1.50% | 99 |
| 930 | 1.82 | 1.49 | 1.35 | 2.00% | 99 |
| 1100 | 1.82 | 1.49 | 1.35 | 2.00% | 99 |
| 2000 | 1.82 | 1.49 | 1.35 | 2.00% | 99 |

