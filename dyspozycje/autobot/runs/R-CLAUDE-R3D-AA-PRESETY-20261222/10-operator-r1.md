STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-AA-PRESETY-20261222
GOAL: pomiar PRZED po integracji (ANTYALIASING/TABLICZKI/ROI); antialias z QualityEffects wpięty do okna (set_antialias przy load/set_quality bez restartu, CIV_GPU3D_MSAA = nadpisanie diagnostyczne); scena obiektowa bez `roi` = jawny FAIL.
ZMIANY/COMMIT: (SHA w strukturze wyniku) gałąź claude-wip/r3d-aap
- rust-port/renderer/src/gpu/quality.rs: QualityEffects::antialias() (= preset.antialias, tylko render high), pixel_ratio(dpr) = min(dpr, pixelRatioMax) jak scene.ts:1625-1630; testy antialias_only_on_high_render_quality (3x3 tiery x 3 rozmiary map), pixel_ratio_is_min_of_device_and_preset.
- src-tauri/src/gpu3d/runtime.rs: sync_antialias po każdym FramePlan::Reload (load i refresh->set_quality) — ctx.set_antialias(preset albo nadpisanie), bez restartu okna (draw czyta ctx.msaa_samples przy każdym rysowaniu); CIV_GPU3D_MSAA: 1/true/on wymusza ON, 0/false/off wymusza OFF, inne = preset; test msaa_follows_preset_unless_overridden.
- tools/web_compare/compare.mjs: flaga --require-roi (brak/pusta lista roi → roiMissing, FAIL, exit 1); run.sh dodaje ją dla cities/units; README opisuje.
- runs/<ID>/: przed/ i po/ (6 scen web/rust/diff/metrics/scene), logi przed-run, po-run, negatyw-brak-roi, negatyw-drop-object, aap-gates*.
TESTY:
- PRZED (baza 30b5c4022, run.sh 6 scen medium): terrain/rivers/fog/cities(3 ROI)/units(4 ROI)/large wszystkie frame=PASS roi=PASS. Uwaga: run.sh edytowałem w trakcie biegu PRZED, bash doczytał zmieniony plik i padł składniowo na końcowej pętli PO wypisaniu wyników 6 scen (komunikat "line 68 syntax error"); wyniki scen i kopie w przed/ są kompletne. Moja zmiana quality.rs (tylko nowe metody) nie wpływa na piksele. Regresji integracji: brak — nic nie naprawiano.
- PO: run.sh 6 scen rc=0, "all scenes within the thresholds", cities 3 ROI PASS, units 4 ROI PASS.
- Negatyw brak roi (scene.json bez `roi`, --require-roi): cities rc=1, units rc=1; ta sama scena z roi rc=0.
- Negatyw WEB_COMPARE_DROP_OBJECT=1 cities: rc=1 (ROI FAIL).
- renderer: cargo test i cargo test --features gpu: 1689 passed, 0 failed (suma); clippy --all-targets -D warnings z gpu i bez: czysto; fmt OK.
- src-tauri: cargo test --features gpu3d --lib 74 passed 0 failed; clippy --features gpu3d --lib -D warnings -A clippy::incompatible_msrv: czysto; fmt OK. git diff --check czysto.
BLOKADY: brak. Uwagi: (1) pixel_ratio jest policzone, ale okno nadal renderuje w natywnej rozdzielczości powierzchni (różnica tylko dla low na ekranach DPR>1; skalowanie offscreen wymagałoby zmian w prezenterze poza allowlistą) — kandydat na osobny temat. (2) Natywnie nie uruchamiano (zakaz) — przełączenie MSAA w oknie potwierdzone testem jednostkowym logiki, nie na żywym oknie: NIE_ZMIERZONO. (3) Adapter bez MSAA 4x: set_antialias loguje ostrzeżenie przy każdym przeładowaniu z presetem high.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
