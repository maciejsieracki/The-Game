
## F. Dopisek R2 — korekta pkt D i uzupełnienie stałych (odpowiedź na zarzut 3)

**Korekta:** zdanie z pkt D „ma macierz albo jawne uzasadnienie” w wersji r1 było nieprawdziwe dla stałych limitów prób i rund oraz dla kilku funkcji (listy w zarzucie Evaluatora). Po R2 pozycje te są w `PARAMETRY-MACIERZE-R2-RECZNE.md`, sekcja R2-S, z wartością, linią i statusem: `RIVER_TREE_TRIALS` (12), `RIVER_TREE_BUILD_ATTEMPTS` (6), `RIVER_INTERIOR_COVER_ROUNDS` (240), `RIVER_INTERIOR_COVER_REACH_SLACK` (2), `RIVER_INTERIOR_COVER_STALL_WINDOW` (10), `RIVER_INTERIOR_COVER_STALL_GAIN` (0,02), MAX_LEN (8), `riverProximityEnforceTarget` (10 dla mainCell 5 i 10), `riverProximityMaxRounds` (wzór, macierz P-MASS-PROFILE), `riverInteriorGoalSlack` (wzór), `RIVER_SPATIAL_CELL` (6), `RIVER_SCALE_BY_SIZE` (tylko deprecated `maxRiversForMapAndDensity`), `PANGEA_LAND_FILL_MIN_SCORE` (0,11), `PANGEA_TOPUP_MARGIN_MIN_D` (4), `PANGEA_TOPUP_MARGIN_RING_CEIL` (0,6), `PANGEA_TOPUP_DEFICIT_PHASE2_FRACTION` (0,015), `PANGEA_TOPUP_PHASE2_MAX_ROUNDS` (200).

**Pozycje nadal NIE_ZMIERZONO w R2:** liczba realnych rund w każdej mapie (wymaga instrumentacji gra/), superogromny (czas, patrz R2-T), `maxRivers` z `maxRiversForMapAndDensity` (czy konsument czyta pole, pkt 5 r1).

**Status kompletności po R2:** każda pozycja z listy zadania ma macierz, wartość z kodu z numerem linii albo jawne NIE_ZMIERZONO z powodem.
