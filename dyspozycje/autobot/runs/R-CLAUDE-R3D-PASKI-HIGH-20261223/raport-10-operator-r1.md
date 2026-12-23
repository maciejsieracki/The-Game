STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-PASKI-HIGH-20261223
GOAL: przyczyna słabszych pasków tabliczek jednostek vs web (medium/high), naprawa przyczyny bez zmiany progów
ZMIANY/COMMIT: 1b07872a8 (claude-wip/r3d-paski): sekcja w rust-port/renderer/tools/web_compare/README.md + runs/<ID>/paski-{medium,high}-web-rust-diff.png. Kod renderera bez zmian.
DIAGNOZA:
- Web (07d2fbd72, unitStatPlate.ts) i Rust mają tę samą geometrię: sonda projekcji (three project() w Chromium kontra project_to_pixel w Rust) daje środki wszystkich węzłów tabliczki zgodne do 0,001 px. Zgodne są też stałe, kolory, renderOrder 11/12/13, depthTest false oraz tło (canvas 512x168, mipmapy, sRGB).
- Główna różnica w ROI to złota kreska między paskami (PLATE_DIVIDER_H ≈ 0,66 px). Na unit@13,10 i unit@15,7 jej dolna krawędź wypada na 290,499 i 153,472, czyli tuż nad środkiem piksela. llvmpipe (subPixelPrecisionBits=8) pomija ten wiersz, a SwiftShader/ANGLE w Chromium go pokrywa. Dlatego web pokazuje złoty wiersz, a Rust ciemne koryto; w high ten sam wiersz różni się częściowym pokryciem MSAA. To cecha rasteryzera referencyjnego, nie portu.
- Odrzucona próba: emulacja SwiftShadera (przyciąganie wierzchołków do 1/16 px plus odwrócona reguła remisu). Wynik był mieszany: medium unit@12,5 MAE 0,19 → 0,82, high unit@10,8 1,18 → 1,29. Taka zmiana wprowadziłaby też do gry cechę jednego rasteryzera. Wycofana.
TESTY (ROI units, MAE/SSIM, przed = po, bo kod się nie zmienił):
  medium: 10,8 0,297/0,9872 | 12,5 0,189/0,9951 | 13,10 0,806/0,9713 | 15,7 0,776/0,9673
  high:   10,8 1,178/0,9693 | 12,5 1,713/0,9613 | 13,10 1,142/0,9791 | 15,7 1,366/0,9737
  run.sh all (medium) rc=0; run.sh all high rc=0; cargo fmt --check rc=0; clippy --all-targets --features gpu -D warnings rc=0; cargo test rc=0; cargo test --features gpu rc=0 (łącznie 1707 passed, 0 failed); git diff --check czysto. CARGO_TARGET_DIR usunięty.
BLOKADY: brak. Uwaga: przyczyny nie da się usunąć po stronie Rust bez emulowania rasteryzera referencji. Do decyzji orkiestratora: czy przyjąć tę różnicę jako artefakt referencji.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
