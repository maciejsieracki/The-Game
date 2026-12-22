STATUS: DECISION_REQUIRED
DOMAIN: GAME (narzędzia porównania renderera 3D)
TEMAT: R-CLAUDE-R3D-WEB-COMPARE-ROI-20261222
GOAL: bramka ROI w web_compare (prostokąty z rzutu fikstury, te same progi, CI pada), run.sh bez kopiowania starego rust.png przy SKIP, test negatywny (ROI FAIL przy PASS całej klatki).
ZMIANY/COMMIT: 35411fd5ec69b6847321b75082e84e9b492a150b (worktree op-roi-wt, gałąź claude-wip/r3d-roi, baza fb47ff5e1)
- tests/gpu_web_compare.rs: `roi` w scene.json dla cities/units — bbox rzutu (project_to_pixel) wszystkich wierzchołków każdej instancji batchy obiektu, przypisanie do najbliższego rzutowanego heksa, margines 6 px, min. 16 px, przycięcie do klatki; WEB_COMPARE_DROP_OBJECT=1 usuwa pierwszy obiekt tylko z klatki Rust (web i ROI go zachowują).
- compare.mjs `--roi scene.json`: MAE/BAD%/SSIM (maskowane) dla każdej ROI, te same progi (MAE≤8, BAD%≤12, SSIM≥0.90), walidacja prostokąta (exit 2), metrics.json: framePass/roi[]/roiPass/pass.
- run.sh: przed sceną usuwa rust.png/map.json/scene.json i katalog sceny; brak pliku po teście → „not written (GPU test skipped?)”, exit 1; przekazuje --roi.
- README (sekcja ROI), komentarz w .github/workflows/rust-renderer.yml, logi w runs/<ID>/web_compare/*.txt.
TESTY:
- PRZED (cities, units, kod bazowy): rc=0; cities MASKED MAE 0.87 SSIM 0.9571, units MAE 0.86 SSIM 0.9563; brak metryk ROI.
- PO (wszystkie 6 scen): terrain/rivers/fog/cities/large PASS; cities ROI 3/3 PASS (SSIM 0.9759/0.9819/0.9236); units ROI: unit@10,8 SSIM 0.8588 FAIL, unit@15,7 SSIM 0.7280 FAIL (ramka PASS SSIM 0.9563) → run.sh rc=1.
- NEGATYW (DROP_OBJECT=1): cities ramka PASS (MAE 0.92, SSIM 0.9554), ROI city@10,8 FAIL (MAE 13.41, BAD% 17.96, SSIM 0.5839); units ROI unit@10,8 SSIM 0.7160 FAIL; rc=1.
- SKIP (VK_ICD_FILENAMES=/nonexistent): „SKIPPED [web_compare]”, potem „rust.png not written”, rc=1 (brak kopiowania starej klatki).
- cargo fmt --check OK, clippy --features gpu --test gpu_web_compare -D warnings OK, bash -n / node --check OK, git diff --check OK, YAML OK. CARGO_TARGET_DIR usunięty.
BLOKADY: bramka „run.sh wszystkich scen rc=0” NIESPEŁNIONA — ROI wykryła realną różnicę tabliczek jednostek (web: niebieski/żółty pasek ruchu, Rust: ciemna tabliczka; zrzuty obejrzane). Naprawa w src/gpu/plates.rs poza allowlistą; progów nie luzowano. Po integracji krok CI „Web compare” będzie czerwony na scenie units. Decyzja orkiestratora: (A) osobny temat naprawy tabliczek przed integracją ROI (rekomendowane), (B) integracja z czerwonym CI, (C) tymczasowo units poza WEB_COMPARE_SCENES w CI (osłabia bramkę).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator; decyzja orkiestratora co do tabliczek jednostek.
DEPLOY/PUSH: NIE WYKONANO
