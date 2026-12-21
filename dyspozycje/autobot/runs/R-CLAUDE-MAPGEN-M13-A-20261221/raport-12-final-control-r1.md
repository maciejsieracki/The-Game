STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-MAPGEN-M13-A-20261221
GOAL: port 1:1 computeStartPositions (pin 07d2fbd72) do mapgen/starts.rs
ZMIANY/COMMIT: d3d1c19bc; potomek a1333badb; 4 pliki, wszystkie w allowliscie; gra/ nietkniete
TESTY (swiezy worktree): p6_m13_a 3/3, p6_m00_skeleton 5/5; fmt OK; clippy -D warnings OK; git diff --check OK. Kod web (gra/src/map/gen-helpers.ts:12705-12771) przeczytany i porownany z Rust: zgodny. Numery tabeli (12479 ensureDepositGridCoverage, 12538 forestGridCoverageRatio) potwierdzone jako nieaktualne.
BLOKADY: brak
UWAGI: luka planu gen-helpers.ts:12479-12680 bez wlasciciela (M08-C) - decyzja orkiestratora; compute_start_positions_counted = API testowe; niekanoniczne klucze -> (0,0).
RUNDY: 1/5
NASTEPNY KROK: integracja orkiestratora, potem M13-B
DEPLOY/PUSH: NIE WYKONANO
