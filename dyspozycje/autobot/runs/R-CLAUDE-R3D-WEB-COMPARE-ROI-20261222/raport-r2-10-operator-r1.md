STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-WEB-COMPARE-ROI-20261222
GOAL: bramka ROI w web_compare (r2: kod ROI z r1 + kamera WebInitialCamera/OBJECT_ZOOM z TABLICZKI-JEDNOSTEK)
ZMIANY/COMMIT: worktree /tmp/claude-0/s/652261097068/op-roi-wt, gałąź claude-wip/r3d-roi; baza 35411fd5e + merge --no-ff 856dc27e9 -> 590d78dd0673b438b7da4a28612a1744ac28fd6e. Konflikt tylko w rust-port/renderer/tests/gpu_web_compare.rs (importy, sygnatura object_scene, blok obiektów); object_rois/instance_boxes przyjmują &WebInitialCamera (project_to_pixel jest generyczny po DrawCamera). run.sh/compare.mjs/YAML bez zmian w r2 (r1: SKIP = jawny błąd, brak kopiowania starego rust.png).
TESTY:
 PRZED (baza r1 35411fd5e wg decyzji orkiestratora): units ROI FAIL (paski tabliczek) -> DECISION_REQUIRED.
 PO: run.sh 6 scen (terrain rivers fog cities units large) RC=0; wszystkie frame=PASS roi=PASS; cities ROI 3/3 PASS (MAE 0.88/0.95/1.43, SSIM 0.988/0.985/0.985), units ROI 4/4 PASS (MAE 0.30/0.19/0.81/0.78, SSIM 0.987/0.995/0.971/0.967).
 Negatyw WEB_COMPARE_DROP_OBJECT=1 cities+units: RC=1; cities frame=PASS roi=FAIL (city@10,8 MAE 21.03 SSIM 0.522), units frame=PASS roi=FAIL (unit@10,8 MAE 4.91 SSIM 0.679).
 rustfmt --check testu OK; cargo clippy --features gpu --test gpu_web_compare -D warnings OK; git diff --check OK; YAML rust-renderer.yml OK. Progi bez zmian. Logi: scratchpad/roi-po.log, roi-neg.log, wyniki scratchpad/roi-work/res/. CARGO_TARGET_DIR (.target) usunięty.
BLOKADY: brak. Uwaga: ANTYALIASING r2 równolegle zmienia te same pliki — możliwy konflikt przy integracji.
RUNDY: 2/5 (wywołanie oznaczone jako runda 1 harnessu; dispatch: RUNDA 2)
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
