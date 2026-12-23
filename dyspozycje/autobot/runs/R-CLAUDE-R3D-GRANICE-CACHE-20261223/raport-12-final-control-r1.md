STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-GRANICE-CACHE-20261223
GOAL: siatka granic liczona tylko przy zmianie podpisu (territoryBorderSignature, web main.ts:15517-15536), nie co klatkę.
ZMIANY/COMMIT: 9be465c4c; merge-base z bazą 8feebfe6f = 8feebfe6f (OK). 6 plików (+322/-14): renderer view/overlays.rs, view/frame.rs, view.rs, tests/view_frame.rs, client/src/lib.rs, src-tauri/src/gpu3d/scene.rs.
 - Uwaga allowlisty: client/lib.rs, view/frame.rs, view.rs poza literalnym territory.rs; zweryfikowane w diffie — wyłącznie wpięcie cache granic (siatka powstaje w FrameInputs/overlays, nie w gpu/territory.rs). Bez tools/web_compare, .github, draw.rs. Akceptowalne.
 - Logika: podpis = (owner, posortowane heksy, civ, relation); clear() przy granicach off / pustym byOwner; cache zerowany w reset_session_state. Zgodne z webem.
TESTY (FC, świeży worktree, samodzielnie):
 - renderer --features gpu: 918/0; bez gpu: 808/0
 - src-tauri --features gpu3d --lib: 90 passed/0 failed/1 ignored
 - clippy renderer gpu --all-targets -D warnings rc=0; src-tauri gpu3d --lib -D warnings -A clippy::incompatible_msrv rc=0
 - fmt --check renderer rc=0, src-tauri rc=0; git diff --check OK
 - web_compare borders: nie powtórzony przez FC; logi operatora wc-rc.txt medium/high rc=0, MAE identyczne przed/po.
 - Czas klatki: NIE_ZMIERZONO.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
