STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-GRANICE-CACHE-20261223
GOAL: siatka granic liczona tylko przy zmianie podpisu jak web (territoryBorderSignature), nie co klatkę.
ZMIANY/COMMIT: oceniony 9be465c4c (baza 8feebfe6f), 6 plików: renderer view/overlays.rs, view/frame.rs, view.rs, tests/view_frame.rs, client/src/lib.rs, src-tauri/src/gpu3d/scene.rs. Cały diff przeczytany.
 - Logika zgodna z web main.ts:15517-15536 (pin 07d2fbd72): podpis = owner, zbiór heksów (posortowany = dokładna postać sumy/xor FNV), civColor, relationColor; clear() przy wyłączonych granicach / pustym byOwner = clearTerritoryBorderOverlay. Mapa (OverlayMap z okolica_map) jest statyczna w sesji; cache zerowany w reset_session_state.
 - Uwaga allowlisty (nie wada): frame.rs/view.rs/client lib.rs poza literalnym territory.rs, ale wyłącznie wpięcie cache granic; siatka powstaje w FrameInputs, nie w gpu/territory.rs. Uzasadnienie operatora sprawdzone. Nie dotknięto tools/web_compare, .github, sortowania draw.rs.
TESTY (własny worktree, samodzielnie):
 - renderer cargo test --features gpu: 918/0; bez gpu: 808/0 (zgodne z raportem)
 - src-tauri cargo test --features gpu3d --lib: 90 passed / 0 failed / 1 ignored
 - clippy renderer --features gpu --all-targets -D warnings rc=0; src-tauri gpu3d --lib -D warnings -A clippy::incompatible_msrv rc=0; client --lib rc=0
 - fmt --check renderer rc=0, src-tauri rc=0; git diff --check rc=0
 - web_compare borders: NIE uruchomiony ponownie przez Evaluatora; logi operatora (wc-*-medium/high.log, wc-rc.txt) pokazują rc=0 i identyczne MAE przed/po (medium 0.47, FRAME PASS, ROI PASS).
 - Czas klatki: NIE_ZMIERZONO (jak u operatora).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
