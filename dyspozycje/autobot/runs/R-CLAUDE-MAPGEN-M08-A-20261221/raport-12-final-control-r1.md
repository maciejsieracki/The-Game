STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-MAPGEN-M08-A-20261221
GOAL: port 1:1 bloku zlozy M08 (pin 07d2fbd72, gen-helpers.ts:12080-12474) do mapgen/deposits.rs
ZMIANY/COMMIT: 5c4ab25ee; baza 4d8a4a68e jest przodkiem; 4 pliki, wszystkie w allowliscie; brak gra/, rivers_e1*, playable, ai_*, bridge; diff --check czysto.
TESTY (swiezy worktree FC): p6_m08* 3/3 ok, skeleton 5/5; fmt czysto; clippy -D warnings czysto. Niezalezna regeneracja wektorow generatorem na pinie: 25 map/4774 przypadki, MD5 76e79e47cb86... identyczny z commitowanym.
BLOKADY: brak
UWAGI: (1) granica A/B inna niz "pierwsza polowa" (topUpRiverGridCoverage zalezy od M07E2) - zasadne; B po M07E2. (2) nazwa zloza/minEra w DepositMeta poza TerrainHex - M18 musi przekazywac pare; wpis do rejestru. (3) place_deposits_counted - API testowe. (4) deposit_grid_coverage_ratio wymaga jawnego required. (5) 3 mutacje rownowazne z konstrukcji.
RUNDY: 1/5
NASTEPNY KROK: integracja orkiestratora; M08-B po M07E2.
DEPLOY/PUSH: NIE WYKONANO
