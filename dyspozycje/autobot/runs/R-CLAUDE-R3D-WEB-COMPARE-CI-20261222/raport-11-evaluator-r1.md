STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-R3D-WEB-COMPARE-CI-20261222
GOAL: web_compare jako krok CI renderera; naprawa czerwonego scaffoldu jeśli przyczyna w allowliście.
ZMIANY/COMMIT: oceniany 2c84eb604 vs baza 8f1a09fcf: .github/workflows/rust-renderer.yml, tools/web_compare/README.md, runs/<ID>/ — w allowliście. compare.mjs (progi) bez zmian.
TESTY (własny świeży worktree, te same komendy co krok CI, CHROMIUM_PATH=/usr/bin/google-chrome): build-web.sh rc=0; run.sh | tee z pipefail rc=0; adapter llvmpipe Vulkan; MASKED MAE 0.85 BAD% 0.72 SSIM 0.9573 → PASS (zgodne z raportem Operatora); 0 linii SKIPPED [web_compare]; git diff --check OK; YAML parsuje (jobs linux, msrv, web-compare).
UWAGI (nieblokujące): (1) krok instalacji Chromium przez playwright-core cli.js i wynik w CI = NIE_ZMIERZONO lokalnie, do odczytu CI po integracji; (2) przypięcie linux do 1.97.0 to obejście dryfu Unicode (U+0277/U+027C) w stable — właściwa naprawa testu poza allowlistą, osobny temat; (3) build-web.sh wołany dwa razy (krok + run.sh) — koszt czasu, nie błąd.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
