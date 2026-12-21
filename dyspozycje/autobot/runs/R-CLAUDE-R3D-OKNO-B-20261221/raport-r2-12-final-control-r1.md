STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-OKNO-B-20261221
GOAL: okno map3d prezentuje klatke GPU->powierzchnia, odczyt jako fallback
ZMIANY/COMMIT: 9ed354370 (potomek 24d1ee8a0; 5 plikow: renderer draw.rs + tests/gpu_render_target.rs, src-tauri gpu3d present/runtime/scene; allowlista rundy 2 OK; diff --check OK)
TESTY (swiezy worktree, zmierzone): src-tauri bez cechy 18/0; --features gpu3d 37/0; renderer gpu_render_target 2/2; clippy gpu3d -D warnings czyste; fmt OK
BLOKADY: brak
UWAGI: Bgra8 -> fallback z odczytem; natywne okno nie uruchamiane; 11 padow cities_sync_stat_chips to znany temat STATCHIPS
RUNDY: 1/5
NASTEPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
