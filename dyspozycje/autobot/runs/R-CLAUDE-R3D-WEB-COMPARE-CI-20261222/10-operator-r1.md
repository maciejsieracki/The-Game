STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-R3D-WEB-COMPARE-CI-20261222
GOAL: web_compare (rust-port/renderer/tools/web_compare) jako krok CI renderera; naprawa czerwonego „Rust renderer (scaffold)” jeśli przyczyna w allowliście.
ZMIANY/COMMIT: .github/workflows/rust-renderer.yml (job linux: toolchain @stable -> @1.97.0 z komentarzem przyczyny; nowy job web-compare: checkout fetch-depth 0, Rust 1.97.0, Node 22, apt mesa-vulkan-drivers+libvulkan1 (lavapipe), build-web.sh, Chromium przez playwright-core pinu (cli.js install --with-deps chromium, CHROMIUM_PATH=executablePath, test -x), run.sh z tee + FAIL przy „SKIPPED [web_compare]”, upload-artifact if: always() png+metrics+log); tools/web_compare/README.md (sekcja CI); runs/<ID>/web_compare/ (zrzuty i metrics z lokalnego przebiegu PO). Próg bez zmian (MAE<=8, BAD%<=12, SSIM>=0.90). SHA: patrz commit.
PRZYCZYNA CZERWONEGO SCAFFOLDU: run 51124271187 (0b59cb748), job „Format, clippy and tests (no GPU)”, krok „Tests (CPU only)”: tests/text_upper.rs:96 whole_unicode_table_agrees_on_european_scripts → differences ["U+0277","U+027C"]; runner miał stable rustc 1.100.1 (nowsze tablice Unicode). Lokalnie rustc 1.97.0: cargo test --locked --test text_upper → 3 passed. Naprawa w allowliście: przypięcie toolchainu job linux do 1.97.0 (test nie należy do allowlisty; dryf Unicode w nowych toolchainach zostaje do osobnego tematu).
TESTY:
- PRZED: run.sh lokalnie (llvmpipe Mesa 25.2.8 Vulkan, /usr/bin/google-chrome): MASKED MAE 0.85, BAD% 0.72, SSIM 0.9573 → PASS (FULL 0.96/0.81/0.9518). CI: brak kroku web_compare; scaffold czerwony (jw.).
- PO: dokładne komendy kroków CI odtworzone lokalnie (CARGO_TARGET_DIR=rust-port/renderer/target, świeży WEB_COMPARE_WORK, build-web.sh, ustalenie CHROMIUM_PATH, set -o pipefail; run.sh | tee; grep SKIPPED): adapter llvmpipe Vulkan, MASKED MAE 0.85 BAD% 0.72 SSIM 0.9573 → PASS, rc=0, brak SKIPPED, 5 plików w target/web_compare.
- Negatyw: compare.mjs web.png vs rust.png z odwróconym kanałem R → „FAIL”, exit 1.
- YAML: python yaml.safe_load OK (jobs linux, msrv, web-compare); actionlint niedostępny. git diff --check OK.
BLOKADY / UWAGI:
- Lokalnie brak przeglądarki playwright 1.61 (/opt/pw-browsers/chromium-1228 nie istnieje) → użyto /usr/bin/google-chrome; w CI Chromium playwright-core 1.61 (inna wersja SwiftShader) — NIE_ZMIERZONO w CI, do odczytu po integracji. Margines do progu duży (MAE 0.85 vs 8).
- Clippy/fmt na 1.97.0 nie uruchamiane w tej rundzie (lokalny toolchain = 1.97.0, wcześniejsze tematy przechodziły na nim).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator; po integracji odczyt CI (jobs linux i web-compare).
DEPLOY/PUSH: NIE WYKONANO
