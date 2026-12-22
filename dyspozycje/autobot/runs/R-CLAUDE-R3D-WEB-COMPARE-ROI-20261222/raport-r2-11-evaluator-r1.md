STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-WEB-COMPARE-ROI-20261222
GOAL: bramka ROI w web_compare (ROI z rzutu fikstury, te same progi, CI pada), SKIP = jawny błąd, negatyw ROI FAIL / klatka PASS; r2 z kamerą TABLICZKI.
ZMIANY/COMMIT: oceniony 590d78dd0 (claude-wip/r3d-roi). Diff vs 856dc27e9 (baza r2 po merge): .github/workflows/rust-renderer.yml (komentarz), tests/gpu_web_compare.rs, tools/web_compare/{README.md,compare.mjs,run.sh}, runs/<ID>/web_compare/* — w allowliście. Diff przeczytany w całości; progi compare.mjs bez zmian. Brak zmian przez Evaluatora.
TESTY (własny worktree eval-...-r1, CARGO_TARGET_DIR prywatny, usunięty):
 run.sh 6 scen RC=0; cities ROI 3/3 PASS (MAE 0.88/0.95/1.43), units ROI 4/4 PASS (MAE 0.30/0.19/0.81/0.78) — zgodne z raportem Operatora co do liczby.
 Negatyw WEB_COMPARE_DROP_OBJECT=1 cities+units RC=1: city@10,8 MAE 21.03 SSIM 0.522 FAIL, unit@10,8 MAE 4.91 SSIM 0.679 FAIL; obie klatki frame=PASS.
 SKIP (symulacja: filtr testu bez dopasowania, nic nie zapisane) RC=1 z komunikatem "rust.png not written".
 cargo fmt --check OK; clippy --features gpu --test gpu_web_compare -D warnings OK; git diff --check OK; YAML OK.
BLOKADY: brak.
UWAGI (nieblokujące): compare.mjs przyjmuje brak `roi` jako 0 prostokątów → PASS; gdyby scena obiektowa zgubiła `roi`, bramka po cichu znika. Można wymagać ≥1 ROI dla cities/units (run.sh) — do rozważenia, nie wymagane przez dispatch.
RUNDY: 1/5 harnessu (runda 2 dispatchu)
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
