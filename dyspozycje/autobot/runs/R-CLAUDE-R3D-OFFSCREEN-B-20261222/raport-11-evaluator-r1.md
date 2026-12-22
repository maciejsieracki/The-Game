STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-OFFSCREEN-B-20261222
GOAL: porównanie zrzutu offscreen renderera Rust (llvmpipe) z webem (pin 07d2fbd72, Chromium headless) dla tej samej sceny; narzędzie, metryka, próg z pomiaru, lista przyczyn.
ZMIANY/COMMIT: oceniany 318eaaeee (baza 7e707207d, potomek: TAK). Diff 11 plików, +438: tests/gpu_web_compare.rs, tools/web_compare/* (nowe), runs/<ID>/ (png, metrics.json). src/** i gra/ bez zmian — zgodnie z allowlistą. Kod po angielsku.
TESTY (własny worktree, samodzielnie):
  - run.sh: FULL MAE 32.32 RMSE 60.08 BAD% 33.38 SSIM 0.7153; MASKED (maska 26.70%) MAE 5.71 RMSE 20.03 BAD% 9.16 SSIM 0.9243 → PASS, rc=0; kamera webu pos (26.41,35.64,38.97) fov 50 — identycznie z raportem Operatora
  - rust.png i web.png z mojego przebiegu: MD5 identyczne z commitowanymi (4a6ca159…, f1a3e8c1…) — determinizm i odtwarzalność potwierdzone
  - cargo test: 787/0 (bez gpu), 866/0 (gpu, llvmpipe); clippy -D warnings z gpu i bez: OK; fmt --check OK; git diff --check OK
  - oględziny: web.png/rust.png/diff.png — mapa, ramka, kamera zgodne; różnice = chmury (zamaskowane, niebieskie) i ich ciemne boki + plamki AA na krawędziach heksów, jak w liście przyczyn
UWAGI (nieblokujące): maska chmur zakrywa 26.7% klatki, w tym jedną chmurę nad mapą — próg mierzy więc tylko odsłoniętą część; udokumentowane w README. run.sh nie kopiuje wyników do runs/ (kopia ręczna) — dopuszczalne.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
