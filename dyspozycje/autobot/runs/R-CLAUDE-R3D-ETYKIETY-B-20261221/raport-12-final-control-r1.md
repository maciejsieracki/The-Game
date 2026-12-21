STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-ETYKIETY-B-20261221
GOAL: paski HP/ruchu, pick GPU spojny z CPU, center sprite'ow
ZMIANY/COMMIT: 5af29d56c; baza bd45a6b24 = merge-base; diff 6 plikow, wszystkie w allowliscie (gpu.rs, gpu/pick.rs, gpu/plates.rs, gpu/sprites.rs [dok], tests/gpu_pick.rs, tests/gpu_sprites.rs)
TESTY (fresh worktree, zmierzone): gpu_sprites 7 ok, gpu_pick 2 ok; pelne --features gpu 793/0; bez gpu 758/0; clippy -D warnings gpu i bez czysto; fmt, diff --check OK. Progi webu 0.30/0.60 i kolory potwierdzone w unitVitalsPalette.ts.
UWAGI: Background przez top_y<=0 (praktycznie bez skutku); medalion wlasciciela pominiety; City/Background to rozszerzenie portu; pick = raycast CPU mapowany na piksele.
BLOKADY: brak
RUNDY: 1/5
NASTEPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
