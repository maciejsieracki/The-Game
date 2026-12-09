# Addendum R2 — rozkład mas lądu i macierze z realnych map (R-WEB-MAP-RIVER-PARAM-MATRIX-ALL-Q1, obrona r2)

Wszystkie wartości z tego pliku są liczone skryptem `pomiary/params-r2-v1.cjs` z danych `pomiary/masy-*.json` (surowe wyjście `pomiary/params-mass-v1.cjs`, realny `generateMap` + `groupLandMassKeys` z gra/src). Gra nie jest zmieniana.

Typ lądu: masa referencyjna to największa spójna masa lądu z ziarna 42 (realny pomiar). Macierze G-MEAS-* zastępują przybliżenie „cały ląd = jedna masa” (G-TYP-* w PARAMETRY-MACIERZE.md, które należy traktować jako NIEAKTUALNE dla Wysp i Kontynentów).

### M-MASS-COUNT — liczba mas lądu (spójne składowe) po generacji — ZMIERZONE

Źródło: `pomiar`

Uwaga: Wartość: ziarna 42 / 7 / 123 (dla Ogromny i Super Huge tylko 42 — czas, patrz M-MASS-TIME).

| typ lądu \ rozmiar | malenki 76×52 | maly 108×74 | standardowy 168×120 | duzy 240×168 | ogromny 336×238 | superogromny 672×476 |
|---|---|---|---|---|---|---|
| pangea | 1 / 1 / 1 | 1 / 1 / 1 | 1 / 1 / 1 | 1 / 1 / 1 | 1 | NIE_ZMIERZONO |
| kontynenty | 7 / 8 / 10 | 20 / 11 / 15 | 29 / 22 / 32 | 44 / 37 / 48 | 33 | NIE_ZMIERZONO |
| wyspy | 33 / 30 / 31 | 63 / 57 / 67 | 71 / 43 / 77 | 72 / 54 / 63 | 75 | NIE_ZMIERZONO |
| ziemia | 7 / 7 / 7 | 10 / 10 / 10 | 17 / 17 / 17 | 26 / 26 / 26 | 30 | NIE_ZMIERZONO |

### M-MASS-MAX — największa masa lądu (hexy) — ZMIERZONE

Źródło: `pomiar`

Uwaga: Porównaj z arytmetycznym lądem w G-TYP-LAND: największa masa jest wyraźnie mniejsza niż cały ląd dla Wysp i Kontynentów.

| typ lądu \ rozmiar | malenki 76×52 | maly 108×74 | standardowy 168×120 | duzy 240×168 | ogromny 336×238 | superogromny 672×476 |
|---|---|---|---|---|---|---|
| pangea | 2391 / 2384 / 2391 | 4795 / 4795 / 4795 | 11968 / 11925 / 11994 | 24333 / 24436 / 24449 | 48683 | NIE_ZMIERZONO |
| kontynenty | 792 / 639 / 672 | 647 / 789 / 1314 | 1543 / 2005 / 3163 | 3151 / 4008 / 4591 | 7990 | NIE_ZMIERZONO |
| wyspy | 1168 / 1160 / 656 | 888 / 1705 / 425 | 1669 / 1301 / 1444 | 2770 / 3070 / 2518 | 4833 | NIE_ZMIERZONO |
| ziemia | 360 / 360 / 360 | 745 / 745 / 745 | 1864 / 1864 / 1864 | 4934 / 4934 / 4934 | 11677 | NIE_ZMIERZONO |

### M-MASS-MED — mediana masy lądu (hexy) — ZMIERZONE

Źródło: `pomiar`

Uwaga: Wartość: ziarna 42 / 7 / 123.

| typ lądu \ rozmiar | malenki 76×52 | maly 108×74 | standardowy 168×120 | duzy 240×168 | ogromny 336×238 | superogromny 672×476 |
|---|---|---|---|---|---|---|
| pangea | 2391 / 2384 / 2391 | 4795 / 4795 / 4795 | 11968 / 11925 / 11994 | 24333 / 24436 / 24449 | 48683 | NIE_ZMIERZONO |
| kontynenty | 17 / 79 / 15.5 | 18.5 / 107 / 18 | 44 / 64.5 / 18.5 | 26 / 19 / 24.5 | 30 | NIE_ZMIERZONO |
| wyspy | 14 / 16 / 37 | 10 / 14 / 23 | 23 / 242 / 34 | 63 / 119 / 65 | 115 | NIE_ZMIERZONO |
| ziemia | 36 / 36 / 36 | 13.5 / 13.5 / 13.5 | 11 / 11 / 11 | 6.5 / 6.5 / 6.5 | 13 | NIE_ZMIERZONO |

### M-MASS-TIME — czas generacji mapy (ms, pojedynczy proces, 4 procesy równolegle na 4 rdzeniach) — ZMIERZONE

Źródło: `pomiar`

Uwaga: Czas informacyjny: rzeki liczone w tej samej generacji (riversMain/riversFill). Nie jest parametrem gry.

| typ lądu \ rozmiar | malenki 76×52 | maly 108×74 | standardowy 168×120 | duzy 240×168 | ogromny 336×238 | superogromny 672×476 |
|---|---|---|---|---|---|---|
| pangea | 7110 / 8755 / 7072 | 25247 / 17000 / 9374 | 40061 / 53411 / 63385 | 216653 / 250276 / 271060 | 1141790 | NIE_ZMIERZONO |
| kontynenty | 3465 / 4938 / 5338 | 9979 / 10921 / 9761 | 37468 / 39580 / 104210 | 173955 / 127980 / 208412 | 1209686 | NIE_ZMIERZONO |
| wyspy | 4565 / 5390 / 3910 | 24977 / 23439 / 26565 | 100427 / 97858 / 96708 | 258465 / 283366 / 280223 | 1127165 | NIE_ZMIERZONO |
| ziemia | 1887 / 2875 / 1841 | 3256 / 4180 / 3315 | 24585 / 27578 / 37873 | 103191 / 221816 / 137303 | 969897 | NIE_ZMIERZONO |

### G-MEAS-QUOTA — riversQuotaForLandMass(największa masa zmierzona, poziom) — realna funkcja

Źródło: `gen-helpers.ts:5418`

Uwaga: Wejście: największa masa lądu z ziarna 42 (M-MASS-MAX). Zamiast arytmetycznego lądu z G-TYP-QUOTA.

| typ · rozmiar \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| pangea · malenki 76×52 | 477 | 1192 | 2384 |
| pangea · maly 108×74 | 959 | 2398 | 4795 |
| pangea · standardowy 168×120 | 2385 | 5963 | 11925 |
| pangea · duzy 240×168 | 4887 | 12218 | 24436 |
| pangea · ogromny 336×238 | 9737 | 24342 | 48683 |
| pangea · superogromny 672×476 | NIE_ZMIERZONO | NIE_ZMIERZONO | NIE_ZMIERZONO |
| kontynenty · malenki 76×52 | 128 | 320 | 639 |
| kontynenty · maly 108×74 | 158 | 395 | 789 |
| kontynenty · standardowy 168×120 | 401 | 1003 | 2005 |
| kontynenty · duzy 240×168 | 802 | 2004 | 4008 |
| kontynenty · ogromny 336×238 | 1598 | 3995 | 7990 |
| kontynenty · superogromny 672×476 | NIE_ZMIERZONO | NIE_ZMIERZONO | NIE_ZMIERZONO |
| wyspy · malenki 76×52 | 232 | 580 | 1160 |
| wyspy · maly 108×74 | 341 | 853 | 1705 |
| wyspy · standardowy 168×120 | 260 | 651 | 1301 |
| wyspy · duzy 240×168 | 614 | 1535 | 3070 |
| wyspy · ogromny 336×238 | 967 | 2417 | 4833 |
| wyspy · superogromny 672×476 | NIE_ZMIERZONO | NIE_ZMIERZONO | NIE_ZMIERZONO |
| ziemia · malenki 76×52 | 72 | 180 | 360 |
| ziemia · maly 108×74 | 149 | 373 | 745 |
| ziemia · standardowy 168×120 | 373 | 932 | 1864 |
| ziemia · duzy 240×168 | 987 | 2467 | 4934 |
| ziemia · ogromny 336×238 | 2335 | 5839 | 11677 |
| ziemia · superogromny 672×476 | NIE_ZMIERZONO | NIE_ZMIERZONO | NIE_ZMIERZONO |

### G-MEAS-MOUTH — maxMouthGapForLandSize(największa masa zmierzona, w, h) — realna funkcja

Źródło: `gen-helpers.ts:5860`


| typ · rozmiar \ wynik | odstęp ujść |
|---|---|
| pangea · malenki 76×52 | 5 |
| pangea · maly 108×74 | 7 |
| pangea · standardowy 168×120 | 7 |
| pangea · duzy 240×168 | 7 |
| pangea · ogromny 336×238 | 7 |
| pangea · superogromny 672×476 | NIE_ZMIERZONO |
| kontynenty · malenki 76×52 | 5 |
| kontynenty · maly 108×74 | 7 |
| kontynenty · standardowy 168×120 | 7 |
| kontynenty · duzy 240×168 | 7 |
| kontynenty · ogromny 336×238 | 7 |
| kontynenty · superogromny 672×476 | NIE_ZMIERZONO |
| wyspy · malenki 76×52 | 5 |
| wyspy · maly 108×74 | 7 |
| wyspy · standardowy 168×120 | 7 |
| wyspy · duzy 240×168 | 7 |
| wyspy · ogromny 336×238 | 7 |
| wyspy · superogromny 672×476 | NIE_ZMIERZONO |
| ziemia · malenki 76×52 | 5 |
| ziemia · maly 108×74 | 7 |
| ziemia · standardowy 168×120 | 7 |
| ziemia · duzy 240×168 | 7 |
| ziemia · ogromny 336×238 | 7 |
| ziemia · superogromny 672×476 | NIE_ZMIERZONO |

### G-MEAS-COVERAVG — riverInteriorCoverGoal(największa masa, pole mapy, poziom).avg — realna funkcja

Źródło: `gen-helpers.ts:12179`


| typ · rozmiar \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| pangea · malenki 76×52 | 1.8225 | 1.485 | 1.35 |
| pangea · maly 108×74 | 1.8225 | 1.485 | 1.35 |
| pangea · standardowy 168×120 | 1.8225 | 1.485 | 1.35 |
| pangea · duzy 240×168 | 1.8225 | 1.485 | 1.35 |
| pangea · ogromny 336×238 | 1.8225 | 1.485 | 1.35 |
| pangea · superogromny 672×476 | NIE_ZMIERZONO | NIE_ZMIERZONO | NIE_ZMIERZONO |
| kontynenty · malenki 76×52 | 0.675 | 0.55 | 0.5 |
| kontynenty · maly 108×74 | 0.9725 | 0.7924 | 0.7204 |
| kontynenty · standardowy 168×120 | 1.8225 | 1.485 | 1.35 |
| kontynenty · duzy 240×168 | 1.8225 | 1.485 | 1.35 |
| kontynenty · ogromny 336×238 | 1.8225 | 1.485 | 1.35 |
| kontynenty · superogromny 672×476 | NIE_ZMIERZONO | NIE_ZMIERZONO | NIE_ZMIERZONO |
| wyspy · malenki 76×52 | 1.8225 | 1.485 | 1.35 |
| wyspy · maly 108×74 | 1.8225 | 1.485 | 1.35 |
| wyspy · standardowy 168×120 | 1.8225 | 1.485 | 1.35 |
| wyspy · duzy 240×168 | 1.8225 | 1.485 | 1.35 |
| wyspy · ogromny 336×238 | 1.8225 | 1.485 | 1.35 |
| wyspy · superogromny 672×476 | NIE_ZMIERZONO | NIE_ZMIERZONO | NIE_ZMIERZONO |
| ziemia · malenki 76×52 | 0.675 | 0.55 | 0.5 |
| ziemia · maly 108×74 | 0.9725 | 0.7924 | 0.7204 |
| ziemia · standardowy 168×120 | 1.8225 | 1.485 | 1.35 |
| ziemia · duzy 240×168 | 1.8225 | 1.485 | 1.35 |
| ziemia · ogromny 336×238 | 1.8225 | 1.485 | 1.35 |
| ziemia · superogromny 672×476 | NIE_ZMIERZONO | NIE_ZMIERZONO | NIE_ZMIERZONO |

### G-MEAS-OVER5 — riverInteriorCoverGoal(największa masa, pole mapy, poziom).over5Share — realna funkcja

Źródło: `gen-helpers.ts:12179`


| typ · rozmiar \ poziom „Rzeki” | Mało | Normalnie | Dużo |
|---|---|---|---|
| pangea · malenki 76×52 | 2% | 2% | 2% |
| pangea · maly 108×74 | 2% | 2% | 2% |
| pangea · standardowy 168×120 | 2% | 2% | 2% |
| pangea · duzy 240×168 | 2% | 2% | 2% |
| pangea · ogromny 336×238 | 2% | 2% | 2% |
| pangea · superogromny 672×476 | NIE_ZMIERZONO | NIE_ZMIERZONO | NIE_ZMIERZONO |
| kontynenty · malenki 76×52 | 0% | 0% | 0% |
| kontynenty · maly 108×74 | 0.5185% | 0.5185% | 0.5185% |
| kontynenty · standardowy 168×120 | 2% | 2% | 2% |
| kontynenty · duzy 240×168 | 2% | 2% | 2% |
| kontynenty · ogromny 336×238 | 2% | 2% | 2% |
| kontynenty · superogromny 672×476 | NIE_ZMIERZONO | NIE_ZMIERZONO | NIE_ZMIERZONO |
| wyspy · malenki 76×52 | 2% | 2% | 2% |
| wyspy · maly 108×74 | 2% | 2% | 2% |
| wyspy · standardowy 168×120 | 2% | 2% | 2% |
| wyspy · duzy 240×168 | 2% | 2% | 2% |
| wyspy · ogromny 336×238 | 2% | 2% | 2% |
| wyspy · superogromny 672×476 | NIE_ZMIERZONO | NIE_ZMIERZONO | NIE_ZMIERZONO |
| ziemia · malenki 76×52 | 0% | 0% | 0% |
| ziemia · maly 108×74 | 0.5185% | 0.5185% | 0.5185% |
| ziemia · standardowy 168×120 | 2% | 2% | 2% |
| ziemia · duzy 240×168 | 2% | 2% | 2% |
| ziemia · ogromny 336×238 | 2% | 2% | 2% |
| ziemia · superogromny 672×476 | NIE_ZMIERZONO | NIE_ZMIERZONO | NIE_ZMIERZONO |

### P-MASS-PROFILE — masa × profil: idleBreakLimit / massRiverCoveragePasses / riverProximityMaxRounds (KOPIA funkcji nieeksportowanych)

Źródło: `gen-helpers.ts:10436-10481`

Uwaga: Wzory ręcznie skopiowane 1:1 z gen-helpers.ts (nie wywołanie gry). Wartości dla ustalonych mas — zgodnie z pkt B dispatchu.

| masa lądu (hexy) \ profil | normal | large-map | huge-mass | pangea |
|---|---|---|---|---|
| 57 pól | idle 999 / passes 6 / rundy 22 | idle 2 / passes 3 / rundy 6 | idle 2 / passes 2 / rundy 6 | idle 1 / passes 3 / rundy 3 |
| 100 pól | idle 999 / passes 6 / rundy 22 | idle 2 / passes 3 / rundy 6 | idle 2 / passes 2 / rundy 6 | idle 1 / passes 3 / rundy 3 |
| 400 pól | idle 999 / passes 7 / rundy 22 | idle 2 / passes 3 / rundy 6 | idle 2 / passes 2 / rundy 6 | idle 1 / passes 3 / rundy 3 |
| 930 pól | idle 999 / passes 7 / rundy 22 | idle 2 / passes 4 / rundy 6 | idle 2 / passes 2 / rundy 6 | idle 1 / passes 3 / rundy 3 |
| 1100 pól | idle 999 / passes 7 / rundy 22 | idle 2 / passes 4 / rundy 6 | idle 2 / passes 2 / rundy 6 | idle 1 / passes 3 / rundy 3 |
| 2000 pól | idle 999 / passes 8 / rundy 23 | idle 2 / passes 4 / rundy 7 | idle 2 / passes 3 / rundy 7 | idle 1 / passes 3 / rundy 3 |
| 4800 pól | idle 3 / passes 10 / rundy 31 | idle 2 / passes 5 / rundy 10 | idle 2 / passes 4 / rundy 8 | idle 1 / passes 3 / rundy 4 |
| 5000 pól | idle 3 / passes 10 / rundy 32 | idle 2 / passes 5 / rundy 10 | idle 2 / passes 4 / rundy 8 | idle 1 / passes 3 / rundy 4 |

### P-MAP-PROFILE — profil rzek per mapa (riverRoundProfile) dla największej masy zmierzonej

Źródło: `gen-helpers.ts:10404-10452 (kopia), newGameMapDefaults.ts:294 (realne areaScale)`

Uwaga: pangeaSingleMass = masa jedna (ziarno 42); largeMapPerf = areaScale ≥ 1,35 (realne riverMapAreaScale).

| typ · rozmiar \ wynik | profil · idle · passes · rundy |
|---|---|
| pangea · malenki 76×52 | pangea · idle 1 · passes 3 · rundy 3 |
| pangea · maly 108×74 | pangea · idle 1 · passes 3 · rundy 4 |
| pangea · standardowy 168×120 | pangea · idle 1 · passes 4 · rundy 5 |
| pangea · duzy 240×168 | pangea · idle 1 · passes 5 · rundy 6 |
| pangea · ogromny 336×238 | pangea · idle 1 · passes 5 · rundy 6 |
| pangea · superogromny 672×476 | NIE_ZMIERZONO |
| kontynenty · malenki 76×52 | normal · idle 999 · passes 7 · rundy 22 |
| kontynenty · maly 108×74 | normal · idle 999 · passes 7 · rundy 22 |
| kontynenty · standardowy 168×120 | normal · idle 999 · passes 8 · rundy 23 |
| kontynenty · duzy 240×168 | huge-mass · idle 2 · passes 3 · rundy 8 |
| kontynenty · ogromny 336×238 | huge-mass · idle 2 · passes 4 · rundy 9 |
| kontynenty · superogromny 672×476 | NIE_ZMIERZONO |
| wyspy · malenki 76×52 | normal · idle 999 · passes 7 · rundy 22 |
| wyspy · maly 108×74 | normal · idle 999 · passes 8 · rundy 22 |
| wyspy · standardowy 168×120 | normal · idle 999 · passes 8 · rundy 22 |
| wyspy · duzy 240×168 | huge-mass · idle 2 · passes 3 · rundy 7 |
| wyspy · ogromny 336×238 | huge-mass · idle 2 · passes 4 · rundy 8 |
| wyspy · superogromny 672×476 | NIE_ZMIERZONO |
| ziemia · malenki 76×52 | normal · idle 999 · passes 7 · rundy 22 |
| ziemia · maly 108×74 | normal · idle 999 · passes 7 · rundy 22 |
| ziemia · standardowy 168×120 | normal · idle 999 · passes 8 · rundy 23 |
| ziemia · duzy 240×168 | huge-mass · idle 2 · passes 4 · rundy 8 |
| ziemia · ogromny 336×238 | huge-mass · idle 2 · passes 5 · rundy 11 |
| ziemia · superogromny 672×476 | NIE_ZMIERZONO |

### D-SEATRACE — riverTraceBudgetForSeaDist(odległość od morza, minLen, maxLen, largeMapPerf) — KOPIA funkcji (Normalnie)

Źródło: `gen-helpers.ts:10386-10397; minLen/maxLen realne (resolveRiverMapParams)`

Uwaga: Budżet śladu rzeki w krokach. Poziom Normalnie; minLen/maxLen z realnego resolveRiverMapParams.

| rozmiar \ odległość od morza (hexy) | 5 | 10 | 20 | 40 |
|---|---|---|---|---|
| malenki 76×52 | 41 | 49 | 82 | 149 |
| maly 108×74 | 49 | 51 | 82 | 149 |
| standardowy 168×120 | 76 | 78 | 91 | 158 |
| duzy 240×168 | 76 | 78 | 91 | 158 |
| ogromny 336×238 | 76 | 78 | 91 | 158 |
| superogromny 672×476 | 105 | 107 | 110 | 158 |

## Kontrola niezależna (15 komórek, losowanie LCG seed 2026)

Wywołania realnych funkcji z etykiet wiersza/kolumny (osobny kod, nie ta sama ścieżka co generator macierzy). Próbka losowana z puli komórek macierzy: A-AREA, B01, B02, B03, B10, B14, F-QUOTA, F-MOUTHGAP, F-COVERAVG, F-COVEROVER5, D-MEDNET.

| macierz | wiersz | kolumna | wartość w macierzy | wywołanie bezpośrednie | zgodność |
|---|---|---|---|---|---|
| B03-mainCell | malenki 76×52 | Mało | 10 | 10 | TAK |
| F-MOUTHGAP | 20 pól | duzy | 2 | 2 | TAK |
| B14-expandSourceRadius | ogromny 336×238 | Mało | 4 | 4 | TAK |
| B01-minLen | superogromny 672×476 | Mało | 15 | 15 | TAK |
| F-COVERAVG | 930 pól | maly · Mało | 0.972 | 0.9725 | TAK |
| F-COVERAVG | 2000 pól | duzy · Dużo | 1.35 | 1.35 | TAK |
| F-QUOTA | 100 pól | Mało | 20 | 20 | TAK |
| B10-minInlandFromSea | maly 108×74 | Normalnie | 2 | 2 | TAK |
| F-MOUTHGAP | 5 pól | ogromny | 2 | 2 | TAK |
| D-MEDNET | duzy 240×168 | mediumTributaryMinNetLen | 7 | 7 | TAK |
| B03-mainCell | malenki 76×52 | Normalnie | 5 | 5 | TAK |
| F-COVERAVG | 2000 pól | ogromny · Normalnie | 1.485 | 1.485 | TAK |
| F-MOUTHGAP | 100 pól | duzy | 7 | 7 | TAK |
| F-COVERAVG | 2000 pól | malenki · Mało | 1.823 | 1.8225 | TAK |
| F-COVERAVG | 4800 pól | superogromny · Mało | 1.823 | 1.8225 | TAK |

WYNIK KONTROLI: 15/15 zgodnych.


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

## R2-T — zakres pomiaru i NIE_ZMIERZONO (odpowiedź na zarzut 1 i 2)

- Pomiar wykonano realnym `generateMap` z gra/src (narzędzie `pomiary/params-mass-v1.cjs`, surowe dane `pomiary/masy-surowe/*.json` i logi `*.log`).
- Zakres: 4 typy × 4 rozmiary (Malenki, Mały, Standardowy, Duży) × ziarna 42 / 7 / 123 (12 map na typ, 48 map łącznie).
- Ogromny: 4 typy × ziarno 42. Czas pojedynczej mapy 970–1210 s (4 procesy równolegle na 4 rdzeniach, 15 GB RAM).
- **Superogromny (672×476): NIE_ZMIERZONO.** Powód: jedna mapa Ogromny trwała 16–20 min przy równoległych procesach, a Super Huge ma ok. 4× większą powierzchnię (319 872 vs 79 968 pól). Szacowany czas jednej mapy to ponad godzinę na proces, co nie mieści się w tej rundzie. Wartości superogromny w macierzach są oznaczone NIE_ZMIERZONO, a nie wyliczone.
- Typ Pangea ma w tym zestawie jedną masę na wszystkich rozmiarach do Duży i na Ogromny (ziarno 42).
- Mapy są generowane z rzekami (domyślny tryb `main+medium`), tak jak w grze. Czas generacji to wynik informacyjny, nie parametr gry.

## R2-P — zakres punktu (b) i kontrola niezależna (odpowiedź na zarzut 5)

- Kontrola 15 komórek w `PARAMETRY-MACIERZE-R2.md` (sekcja „Kontrola niezależna”) losuje komórki z puli 11 macierzy generatorem LCG (seed 2026) i wylicza każdą wartość osobnym kodem, wywołując realne funkcje z etykiet wiersza i kolumny (bez wartości wejściowych, które wypisał generator macierzy). Wynik: 15/15.
- Ograniczenie uczciwe: obie ścieżki wywołują te same funkcje gra/src, więc kontrola sprawdza spójność pipeline'u z etykietami, nie poprawność samych funkcji. Poprawność kodu nie była przedmiotem tej rundy.
