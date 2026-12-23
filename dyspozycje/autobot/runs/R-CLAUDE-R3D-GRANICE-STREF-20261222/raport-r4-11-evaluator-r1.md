STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-GRANICE-STREF-20261222
GOAL: (dopisek RUNDA 4) merge --no-ff 7f49d28bc z zachowaniem sceny borders obok scen SCENY-2.
ZMIANY/COMMIT: oceniany 91456a518 (rodzice 95388d11a + 7f49d28bc). Diff vs 7f49d28bc: 13 plików, wszystkie w allowliscie (renderer src/gpu.rs, src/gpu/territory.rs, tests/gpu_web_compare.rs, tools/web_compare/entry.ts, run.sh, src-tauri/src/gpu3d/scene.rs, runs/<ID>/ zrzuty). Brak zmian w gra/. Merge zachowuje: SCENES (13, borders na końcu), ROI_SCENES (8 SCENY-2 + borders), entry.ts territory + mapObjects + selection, scene.rs pick/PickCache/Siege + granice.
TESTY (własny świeży worktree eval-...-r1):
 - run.sh --list-scenes = 13 scen
 - WEB_COMPARE_SCENES=all: rc=0, 13/13 frame=PASS roi=PASS
 - negatyw WEB_COMPARE_DROP_OBJECT=1 borders: rc=1 (frame PASS, roi FAIL)
 - renderer cargo test --features gpu: 905/0; clippy --features gpu --all-targets -D warnings czysto; fmt OK
 - src-tauri cargo test --features gpu3d --lib: 81 passed/0 failed/1 ignored (w tym window_draws_territory_borders_of_the_live_session); clippy -D warnings -A incompatible_msrv czysto; fmt OK
 - git diff --check 7f49d28bc..HEAD czysto
 Zgodne z raportem Operatora. (Renderer bez gpu nie mierzony ponownie — 802/0 wg Operatora; NIE_ZMIERZONO przez Evaluatora.)
BLOKADY: brak
RUNDY: 1/5 (workflow) = dopisek RUNDA 4 dispatchu
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
