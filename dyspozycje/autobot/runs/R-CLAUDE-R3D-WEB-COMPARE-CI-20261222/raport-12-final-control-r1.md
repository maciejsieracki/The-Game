STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-R3D-WEB-COMPARE-CI-20261222
GOAL: web_compare jako krok CI renderera (lavapipe + Chromium, próg bez luzowania, artefakty); naprawa czerwonego scaffoldu w allowliście.
ZMIANY/COMMIT: 2c84eb604; merge-base z origin/rust-port-wip/civ3-claude-20261220 = 8f1a09fcf (baza dispatchu). Zakres: .github/workflows/rust-renderer.yml, rust-port/renderer/tools/web_compare/README.md, runs/<ID>/ — w allowliście. compare.mjs bez zmian (THRESHOLDS maeMax 8, badPctMax 12, ssimMin 0.9).
TESTY (FC, ponownie): git diff --check OK; YAML safe_load OK, jobs [linux, msrv, web-compare]; przegląd kroku: pipefail + tee + FAIL na "SKIPPED [web_compare]" (napis istnieje w tests/gpu_web_compare.rs:140, pisany przez io::stderr() — omija przechwytywanie libtest, więc trafi do logu); upload-artifact if: always(); CHROMIUM_PATH konsumowany przez run.sh. Pełny przebieg run.sh nie powtarzany przez FC — opieram się na zgodnych pomiarach Operatora i Evaluatora (MASKED MAE 0.85 / BAD% 0.72 / SSIM 0.9573, rc=0).
UWAGI: (1) instalacja Chromium przez playwright-core i wynik w CI = NIE_ZMIERZONO, odczyt po integracji; (2) pin linux @1.97.0 to obejście dryfu Unicode w text_upper.rs — właściwa naprawa testu osobnym tematem; (3) build-web.sh wołany 2x (koszt czasu).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora, potem odczyt CI (linux, web-compare).
DEPLOY/PUSH: NIE WYKONANO
