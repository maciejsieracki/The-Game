STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-TABLICZKI-JEDNOSTEK-20261222
GOAL: paski ruchu/HP tabliczek jednostek widoczne jak w webie (medium, bez AA); web_compare units PASS, ROI jednostek w progu, bez luzowania progów.

## Diagnoza (pomiar, nie przypuszczenie)
1. Geometria tabliczki w Rust = web 1:1. Pozycje świata wszystkich brył tabliczki (tło 11, paski 12, kreska 13) zrzucone z obu stron dla 4 jednostek sceny units — identyczne do 1e-6 (web: dump `o.getWorldPosition` w tymczasowym entry.ts poza repo; Rust: macierze batchy).
   Tekstura, materiał, render order, widoczność pasków też zgodne (unitStatPlate.ts:743-812 vs stat_plate.rs:435-547).
2. Przyczyna różnicy: KAMERA harnessu. Web web_compare renderuje kamerą POCZĄTKOWĄ `buildScene` (scene.ts:3088-3090: pos = (cx, camDist·0.9, cz + camDist·0.7), elewacja atan(0.9/0.7) = 52,125°), bo entry.ts nie synchronizuje CameraController przed render. Test Rust używał kamery gry (CameraController, 52°). Web y/z = 35,64/38,97 vs Rust 35,579/39,048.
   Przy tym zoomie pasek ma ~0,55 px wysokości; rozjazd rzutu 0,01–0,07 px decydował, czy pasek trafi w środek piksela (np. jednostka 101: web pasek ruchu 196,98–197,53 → pokrywa 197,5; Rust 196,95–197,50 → nie).
3. Resztka po wyrównaniu kamery: rasteryzator wzorca. Chromium SwiftShader (4 bity subpiksela, inna reguła remisu krawędzi) vs llvmpipe/wgpu (8 bitów). Krawędzie web na 198,4955 i 186,482 px dają u web piksel (przyciąganie do 1/16 → 198,5 / 186,5), u nas nie.
   Dowód eksperymentem (NIE commitowany, tylko tymczasowy worktree): przyciąganie gl_Position do 1/16 px w terrain.wgsl → ROI unit@12,5 SSIM 0,9505→0,9998, unit@13,10 0,9806→0,9955; pozostałe dwie różnią się już tylko regułą remisu (krawędź dokładnie na środku piksela).

## ZMIANY/COMMIT
- rust-port/renderer/tests/gpu_web_compare.rs: `WebInitialCamera` (DrawCamera) = kamera początkowa web buildScene; używana do renderu, sprite'ów odznak miast (i w ROI po scaleniu z claude-r3d-roi-r1).
- rust-port/renderer/src/gpu/sprites.rs: `GpuSprite::batch_for_camera_world(&Mat4)` (batch() deleguje; zachowanie bez zmian).
- runs/<ID>/przed, runs/<ID>/po: zrzuty web/rust/diff + metrics.json, log ROI, log eksperymentu.
- Kod gry (tabliczki) bez zmian — był zgodny z webem.
- SHA: 243c318d1ec9691ef83b2e2d0e20816da5c0e2c1 (rodzic 76b6a20a7), gałąź claude-wip/r3d-tabl.

## TESTY
- web_compare PRZED (units, baza 76b6a20a7): FULL SSIM 0,9509 MAE 0,97 PASS. ROI (z decyzji r1, 35411fd5e): 0,8588 i 0,7280 FAIL.
- web_compare PO, run.sh 6 scen rc=0 (SSIM pełnej klatki):
  terrain 0,9903 | rivers 0,9813 | fog 0,9930 | cities 0,9901 | units 0,9897 | large 0,9800 — wszystkie PASS (wcześniej ~0,95; poprawa wszędzie, bo cała klatka była przesunięta o 0,125° elewacji).
- ROI lokalnie (kod 35411fd5e + moja łatka, tymczasowy worktree usunięty): cities 3/3 PASS (0,977/0,984/0,960); units: unit@12,5 0,9505 PASS, unit@13,10 0,9806 PASS, unit@10,8 0,8990 FAIL (próg 0,9), unit@15,7 0,7810 FAIL.
  Wizualnie: jednostka 101 ma teraz niebieski pasek ruchu (wcześniej brak), brakuje rzędu HP; jednostka 104 — brak złotej kreski (web ją ma przez przyciąganie 1/16).
- cargo test (bez gpu): 795 passed, 0 failed; cargo test --features gpu: 884 passed, 0 failed.
- cargo clippy --all-targets (z gpu i bez) -D warnings: OK; cargo fmt --check: OK; git diff --check: OK.

## BLOKADY
- ROI 2/4 jednostek poniżej progu wyłącznie przez rasteryzator wzorca (SwiftShader 1/16 px + reguła remisu), udowodnione eksperymentem. Kod gry nie ma czego naprawić bez emulowania SwiftShadera.
- Decyzja dla orkiestratora/właściciela: (A) przyjąć — tabliczki zgodne geometrycznie, ROI jednostek nie jako bramka twarda dla elementów < 1 px; (B) w harnessie (tylko test, flaga) przyciąganie wierzchołków do 1/16 px + odwrócona reguła remisu jako emulacja wzorca; (C) w scenie units przybliżyć kamerę (paski > 1 px), wtedy ROI mierzy treść, a nie rasteryzator — wymaga zmiany tools/ (poza allowlistą) i entry.ts. Rekomendacja operatora: C (mierzy to, co gracz widzi; bez hacków w rendererze).

RUNDY: 1/5
NASTĘPNY KROK: Evaluator; decyzja A/B/C co do ROI jednostek.
DEPLOY/PUSH: NIE WYKONANO
