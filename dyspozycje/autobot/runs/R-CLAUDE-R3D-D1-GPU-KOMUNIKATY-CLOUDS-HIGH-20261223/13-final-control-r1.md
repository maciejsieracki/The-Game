STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D1-GPU-KOMUNIKATY-CLOUDS-HIGH-20261223
GOAL: Każde pominięcie testu GPU jest widoczne w zwykłym logu cargo test, komunikaty o adapterze są prawdziwe, a run.sh all w high kończy się rc=0 bez ukrywania żadnej różnicy.

ZMIANY/COMMIT: 13a48f7a7abbc70c76a260d9369844b01a933078. Merge-base z bazą: 951233394128298aef2a0a622975a74f616b10f2 (zgodny z dispatchem), rodzic 0dff5ac6 = dispatch. 11 plików, wszystkie w allowliście; w src/raster/atlas/gpu.rs tylko komentarz; gra/, src-tauri i engine bez zmian. Final Control nie zmieniał kodu i nie commitował.

## Zarzuty
Brak zarzutów, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: 0).

## Kryteria końca (pomiar własny, świeży worktree na 13a48f7a)
„Bez sterownika" = VK_DRIVER_FILES, VK_ICD_FILENAMES i __EGL_VENDOR_LIBRARY_FILENAMES wskazują nieistniejący plik, tylko w procesie testu.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1a. SKIPPED z nazwą każdego pominiętego testu z gpu_battle_lights.rs, log PRZED i PO | PRZED: plik testu z 0dff5ac6, bez sterownika, `cargo test --features gpu --test gpu_battle_lights`: 4 passed, 0 linii SKIPPED. PO: bez sterownika, bez --nocapture: `SKIPPED [battle_frame_uses_battle_lights_and_aces]: no GPU adapter` i `SKIPPED [lambert_ground_under_battle_lights_matches_cpu_aces]: no GPU adapter`, czyli oba testy pikselowe | spełnione |
| 1b. Inne testy GPU bez tej samej wady | `cargo test --tests --features gpu` bez sterownika: rc=0, 950 passed, 58 linii SKIPPED. Grep tests/: 25 plików tworzy kontekst lub adapter GPU, każdy pisze SKIPPED na prawdziwy stderr; żadne SKIPPED nie idzie już przez eprintln! | spełnione |
| 2. atlas_gpu.rs | Na llvmpipe (cargo test --features gpu): `upload_and_read_back_every_level ... ok`, bez #[ignore]. Bez sterownika: `SKIPPED [upload_and_read_back_every_level]`. Inny błąd adaptera niż NotFound = panic. Nagłówki atlas_gpu.rs i atlas/gpu.rs zgodne ze stanem | spełnione |
| 3. run.sh all high rc=0, jedna jawna reguła | PRZED (0dff5ac6): rc=1, padają clouds_low i clouds_medium, przyczyna: `WebGL samples = 0, expected 4` (referencja, nie progi). PO: rc=0, 35 z 35 scen porównanych, 0 SKIPPED; 33 sceny llvmpipe samples=4, 2 sceny llvmpipe samples=0. Reguła: SCENE_QUALITY w reference.mjs. clouds_low: MAE 0.12, BAD 0.13%, SSIM 0.9978, najgorsze ROI 0.9963. clouds_medium: 0.14, 0.11%, 0.9980, najgorsze ROI 0.9975. Liczby zgodne z README | spełnione |
| 4a. Zły rasteryzator i brak sterownika | clouds_low i clouds_medium z WEB_COMPARE_ANGLE=swiftshader: rc=1, reference=FAIL. Bez sterownika EGL: rc=1 (`Error creating WebGL context`). check-reference.sh: rc=0, test node 6 pass / 0 fail | spełnione |
| 4b. Zła liczba próbek w obu kierunkach | Podmieniony renderQuality w scene.json, render-web.mjs i compare.mjs na prawdziwym Chromium: clouds_low i clouds_medium narysowane w high (samples=4) oraz clouds w medium i terrain w low (samples=0): wszystkie cztery render rc=3 i compare rc=1, choć frame i roi miały PASS. Test node obejmuje oba kierunki | spełnione |
| 5a. Progi, lista scen, klatki bez zmian | Diff nie dotyka progów ani SCENES. Pełne run.sh all na 0dff5ac6 i 13a48f7a, `cmp` plików web.png, rust.png i scene.json 35 scen: medium 105/105 i high 105/105 identyczne bajtowo | spełnione |
| 5b. run.sh all medium bez regresji | rc=0, 35 scen, SwiftShader samples=0 | spełnione |
| 5c. Lista high w yml, README | clouds_low i clouds_medium dopisane na końcu, wcześniejszy porządek bez zmian; 33 z 35 scen (poza listą fog_edge i shore) zgadza się z --list-scenes; README zgodne | spełnione |
| Reguła przeciw samooszukiwaniu: negatywy w high | WEB_COMPARE_DROP_OBJECT=1: rc=1, obie sceny FAIL w ROI (cloud@0#0 SSIM 0.754 w obu). WEB_COMPARE_WRONG_CLOUDS=1: rc=1, clouds_low FAIL całej klatki i wielu ROI; clouds_medium (osobny przebieg, rc=1) FAIL w 59 z 87 ROI, cała klatka w progach | spełnione |

Kryteria niemierzalne: brak.

TESTY: fmt --check rc=0; clippy -D warnings rc=0 bez cech i z gpu; cargo test --all-targets rc=0 (829 passed, 2 ignored); z --features gpu, --test-threads=1 rc=0 (950 passed, 3 ignored, 0 SKIPPED); run.sh all medium rc=0; run.sh all high rc=0; check-reference.sh rc=0; actionlint 1.7.7 rc=0; git diff --check rc=0. Bramki CI na GitHub nie były uruchamiane (brak push).

## Uwaga (nie wymaga poprawki przed integracją)
1. .github/workflows/rust-renderer.yml:30-31 nadal opisuje jako „Known gap" pominięcie przez eprintln! w tests/gpu_battle_lights.rs. Po tej zmianie to nieprawda. Komentarz dotyczy testów GPU, a allowlista dopuszcza w yml tylko listę high, liczby i komentarze web_compare, więc Operator nie mógł go zmienić bez wyjścia poza zakres. Do usunięcia przez orkiestratora albo w następnym temacie z tym plikiem.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja przez orkiestratora; uwaga 1 jako drobna poprawka komentarza.
DEPLOY/PUSH: NIE WYKONANO
