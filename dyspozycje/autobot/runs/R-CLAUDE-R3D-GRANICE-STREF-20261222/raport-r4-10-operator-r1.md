STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-GRANICE-STREF-20261222
GOAL: (dopisek RUNDA 4 dispatchu) merge --no-ff 7f49d28bc do claude-wip/r3d-granice z zachowaniem sceny borders obok 6 scen SCENY-2.
ZMIANY/COMMIT: 91456a5188b5013d31c77faadd52d673eecd1cad (merge; rodzice 95388d11a + 7f49d28bc). Rozwiązane konflikty:
 - rust-port/renderer/tests/gpu_web_compare.rs: oba importy; border_rois zachowane; "borders" dopisane do jednolinijkowej const SCENES (13 scen); asercja sceny = SCENES.contains; kamera borders jako gałąź `focus` (flat_hexes(&full,2)); blok borders zachowany (cam_json.clone()).
 - tools/web_compare/run.sh: ROI_SCENES = 8 scen SCENY-2 + borders.
 - tools/web_compare/entry.ts: blok sc.territory + sc.mapObjects + sc.selection.
 Uwaga: licznik workflow mówi „runda 1/5”, merytorycznie to dopisek RUNDA 4 dispatchu (HEAD worktree = 95388d11a, FC PASS r3).
PRZED: merge = 3 konflikty (gpu_web_compare.rs, entry.ts, run.sh).
TESTY (PO):
 - run.sh --list-scenes = 13 scen
 - WEB_COMPARE_SCENES=all run.sh: rc=0, 13/13 RESULT frame=PASS roi=PASS (borders: 36 ROI PASS)
 - negatyw WEB_COMPARE_DROP_OBJECT=1 borders: rc=1 (frame=PASS roi=FAIL)
 - renderer cargo test --features gpu: 905 pass / 0 fail; bez gpu: 802 / 0
 - renderer clippy --features gpu --all-targets -D warnings: czysto; fmt --check OK
 - src-tauri cargo test --features gpu3d --lib: 81 passed, 0 failed, 1 ignored; clippy -D warnings -A clippy::incompatible_msrv czysto; fmt OK
 - git diff --check: czysto
 CARGO_TARGET_DIR (.target w worktree) usunięty; katalogi robocze web_compare usunięte. Logi: scratchpad/gr/wc4/{all,neg}.log, wyniki scen scratchpad/gr/wc4/out/.
BLOKADY: brak
RUNDY: 1/5 (workflow) = dopisek RUNDA 4 dispatchu
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
