STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-GRANICE-STREF-20261222
GOAL: (RUNDA 4) merge --no-ff 7f49d28bc z zachowaniem granic obok scen WEB-COMPARE-SCENY-2 i CI-UNPIN.
ZMIANY/COMMIT: 91456a518 (claude-wip/r3d-granice); merge-base z 7f49d28bc = 7f49d28bc (baza zawarta). Diff 7f49d28bc..91456a518: 13 plikow, wszystkie w allowliscie (renderer src/gpu.rs, src/gpu/territory.rs, tests/gpu_web_compare.rs, tools/web_compare/entry.ts, run.sh, src-tauri/src/gpu3d/scene.rs, runs/<ID>/). Brak gra/. git diff --check czysto. (Diff wzgledem commita dispatchu 2b0928c pokazuje usuniecia raportow r3 i dopiskow dispatchu tylko dlatego, ze 2b0928c jest nowszy od bazy - nie jest to zmiana tematu.)
TESTY (swiezy worktree fc-...-r1, usuniety):
 - src-tauri cargo test --features gpu3d --lib: 81 passed/0 failed/1 ignored; clippy -D warnings -A incompatible_msrv czysto; fmt OK
 - renderer cargo test --features gpu: 905/0; clippy --features gpu --all-targets -D warnings czysto; fmt OK
 - run.sh --list-scenes: 13 scen (borders na koncu); ROI_SCENES zawiera borders
 - WEB_COMPARE_SCENES=all: rc=0, borders frame=PASS roi=PASS (36 prostokatow)
 - negatyw WEB_COMPARE_DROP_OBJECT=1 borders: frame PASS, roi FAIL, rc=1
 - renderer bez gpu: NIE_ZMIERZONO (proba laczna przerwana przez restart sesji; wg Operatora 802/0)
 Tezy Evaluatora potwierdzone.
BLOKADY: brak
RUNDY: 1/5 (workflow) = RUNDA 4 dispatchu
NASTEPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
