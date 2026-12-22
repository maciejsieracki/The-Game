STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-WEB-COMPARE-ROI-20261222
GOAL: bramka ROI w web_compare (ROI z rzutu fikstury, te same progi, CI pada), SKIP = jawny błąd, negatyw ROI FAIL / klatka PASS; r2 z kamerą WebInitialCamera z TABLICZKI.
ZMIANY/COMMIT: zweryfikowany 590d78dd0 (rodzice 35411fd5e [r1] + 856dc27e9 [TABLICZKI]; oba przodkami). Diff vs 856dc27e9: rust-renderer.yml, tests/gpu_web_compare.rs, tools/web_compare/{README.md,compare.mjs,run.sh}, runs/<ID>/web_compare/* — w allowliście. Progi compare.mjs niezmienione {maeMax 8, badPctMax 12, ssimMin 0.9}. object_rois/instance_boxes przyjmują &WebInitialCamera. Brak zmian FC.
TESTY (świeży worktree fc-...-r1, CARGO_TARGET_DIR prywatny, usunięty; worktree usunięty):
 run.sh 6 scen RC=0; cities ROI 3/3 PASS (MAE 0.88/0.95/1.43), units ROI 4/4 PASS (MAE 0.30/0.19/0.81/0.78) — identyczne z raportami.
 Negatyw DROP_OBJECT=1 cities+units RC=1: city@10,8 MAE 21.03 SSIM 0.522 FAIL, unit@10,8 MAE 4.91 SSIM 0.679 FAIL; frame=PASS w obu.
 run.sh czyści rust.png/map.json/scene.json i katalog sceny przed testem (SKIP nie reużywa starej klatki) — potwierdzone w kodzie; test SKIP Evaluatora nie powtarzany.
 rustfmt --check OK; git diff --check OK; YAML OK. Clippy nie powtórzony (PASS u Operatora i Evaluatora).
BLOKADY: brak.
UWAGI: (nieblokujące) jak Evaluator — brak klucza roi traktowany jako 0 prostokątów → PASS; można wymagać ≥1 ROI dla cities/units w przyszłości. Możliwy konflikt z ANTYALIASING r2 przy integracji.
RUNDY: 1/5 harnessu (runda 2 dispatchu)
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
