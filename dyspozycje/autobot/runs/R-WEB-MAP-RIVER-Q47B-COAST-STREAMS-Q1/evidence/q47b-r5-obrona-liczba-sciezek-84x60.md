# Obrona r5 — liczba ścieżek rzek, 84×60, rivers=high, landFraction 0,3, typy kontynenty i wyspy

Pomiar: Operator obrony, 2026-12-03. Generator wywołany `generateMap(84, 60, seed, typ, {mapSizeMenuLabel:'Standardowy', landFraction:0.3, worldDensity:{rivers:'high', forest:'medium', desert:'medium', relief:'medium'}})`.
Źródła: `git archive` trzech rewizji do katalogu roboczego poza repo (base = 4aadd3f01 = origin/main, q40c = f6befb250 = gałąź Codexa Q40=C, cand = 46aac1e4a = kandydat r4/r5). Dla cand: `setRiverCoastStreamsLargeOverride(false)` = wariant B wyłączony.
Liczba ścieżek = `riverPaths.length`; rodzaje = `riverPathKinds`.

## Ścieżki (liczba)

| typ | seed | baza 4aadd3f01 | Q40=C f6befb250 | kandydat, B wył. | kandydat, B wł. (domyślnie) |
|---|---|---|---|---|---|
| kontynenty | 42 | 73 | 79 | 79 | 100 |
| kontynenty | 7 | 72 | 97 | 97 | 118 |
| kontynenty | 777 | 69 | 37 | 37 | 62 |
| wyspy | 42 | 100 | 29 | 29 | 53 |
| wyspy | 7 | 95 | 36 | 36 | 61 |
| wyspy | 777 | 90 | 38 | 38 | 62 |

Uwaga: kolumny „kandydat, B wył.” i „Q40=C” są identyczne we wszystkich 6 wierszach (ścieżki i rodzaje).

## Rodzaje ścieżek (wyspy, seed 42 i 7)

| wariant | seed | rodzaje | pokryte heksy rzek |
|---|---|---|---|
| baza 4aadd3f01 | 42 | main 58, medium 36, tributary 6 | 924 |
| baza 4aadd3f01 | 7 | main 54, medium 30, tributary 11 | 884 |
| Q40=C f6befb250 | 42 | short 29 | 150 |
| Q40=C f6befb250 | 7 | short 36 | 163 |

Wnioski dla dowodów: (1) wyłączenie B w kandydacie daje dokładnie zachowanie Q40=C na tych mapach, więc różnica baza → B wył. pochodzi od Q40=C, nie od wariantu B. (2) Na mapach wysp z rivers=high Q40=C nie daje żadnej ścieżki main, medium ani tributary; wszystkie ścieżki są krótkie (short). Ta cecha jest dziedziczona przez kandydata. Przyczyna w kodzie Q40=C nie została rozstrzygnięta w tej rundzie.
