STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-OFFSCREEN-B-20261222
GOAL: porównanie zrzutu offscreen renderera Rust (llvmpipe) z zrzutem webu (pin 07d2fbd72, buildScene w Chromium headless) dla tej samej sceny; narzędzie, metryka, próg z pomiaru, lista przyczyn różnic.
ZMIANY/COMMIT: 318eaaeeeac24bc84f65ffeb57b71234f1465192 (gałąź claude-wip/r3d-offb, baza 7e707207d)
  - rust-port/renderer/tests/gpu_web_compare.rs (nowy): mapa 24x16 z generatora fixture session_map (seed 20261221), klatka 640x400, domyślna kamera mapy świata → rust.png + map.json (GameMap webu)
  - rust-port/renderer/tools/web_compare/ (nowe): build-web.sh (git archive pinu do katalogu POZA repo, npm install, esbuild entry.ts), entry.ts (buildScene + 1 render), render-web.mjs (playwright-core + Chromium SwiftShader → web.png), compare.mjs (MAE/RMSE/BAD%>48/SSIM 8x8, maska chmur, diff.png, metrics.json, exit 1 przy przekroczeniu progu), run.sh, README.md (pomiar, progi, przyczyny)
  - dyspozycje/autobot/runs/<ID>/: web.png, rust.png, diff.png, metrics.json
  - src/** bez zmian; gra/ bez zmian (web tylko przez git archive do /tmp)
TESTY:
  PRZED: brak narzędzia porównania w repo (pomiar różnic niemożliwy). Bramki bazowe: zob. PO (nowy test jest jedynym dodanym).
  PO:
  - porównanie (run.sh): FULL MAE 32.32 RMSE 60.08 BAD% 33.38 SSIM 0.7153; MASKED (maska chmur 26.70%) MAE 5.71 RMSE 20.03 BAD% 9.16 SSIM 0.9243 → PASS wobec progów
  - web→web (dwa przebiegi): bajtowo identyczne (MAE 0, SSIM 1.0) — deterministyczne
  - PRÓG (z pomiaru z marginesem, maskowane): MAE ≤ 8, BAD% ≤ 12, SSIM ≥ 0.90
  - kamera webu: pos (26.41, 35.64, 38.97), fov 50, near 0.5, far 1600, tło #d4e0e8
  - cargo test (bez gpu): 787 passed, 0 failed; cargo test --features gpu (llvmpipe): 866 passed, 0 failed
  - cargo clippy --all-targets -D warnings: OK (z gpu i bez); cargo fmt --check OK; git diff --check OK
PRZYCZYNY RÓŻNIC (nie naprawiane w temacie):
  1. chmury nieba (addRobloxSkyDecor, render/robloxCity.ts) w webie, brak w Rust — cała różnica FULL; ciemne boki chmur poza maską
  2. cienie chmur na mapie (web)
  3. AA/rasteryzacja krawędzi heksów (SwiftShader vs llvmpipe) — piksele wzdłuż krawędzi
  4. drobne przesunięcie belki ramki przy dolnej krawędzi (kilka wierszy)
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
