STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-ANTYALIASING-20261222
GOAL: wygładzanie krawędzi (MSAA 4x jak WebGL antialias) w renderze offscreen i w oknie, sterowane parametrem, z fallbackiem.
ZMIANY/COMMIT: 5150e8b3ff0eb592e047fd6ec045d853f594243b (gałąź claude-wip/r3d-aa)
- rust-port/renderer/src/gpu/context.rs: GpuContext.msaa_max / msaa_samples, msaa_support(adapter) (Rgba8Unorm 4x + MULTISAMPLE_RESOLVE, Depth32Float 4x), set_antialias(on) -> liczba próbek; brak wsparcia -> 1x i jawny log na stderr.
- rust-port/renderer/src/gpu/draw.rs: PipelineKey.samples, MultisampleState.count, wielopróbkowy kolor+głębia, resolve_target = cel koloru (offscreen i ścieżka okna render_batches_with_target). Mapa cieni bez zmian (1x).
- rust-port/renderer/src/gpu.rs: eksport msaa_support, MSAA_SAMPLES.
- src-tauri/src/gpu3d/runtime.rs: init_gpu ustawia msaa_max; domyślnie AA wyłączone (web domyślnie medium, antialias false, mapRenderStyle.ts:150), CIV_GPU3D_MSAA=1 włącza; log "msaa samples=...". scene.rs nietknięty.
- testy: rust-port/renderer/tests/gpu_antialias.rs (off: 2 kolory; on: krawędzie mieszane 204/19200 px, wnętrze identyczne, przełączenie z powrotem bajt w bajt; fallback msaa_max=1 -> 1x i obraz = AA off).
- web_compare: WEB_COMPARE_QUALITY=high (web renderQuality:'high' ↔ QualityTier::High + MSAA), WEB_COMPARE_MSAA=0; README z tabelą.
- dowody: dyspozycje/autobot/runs/R-CLAUDE-R3D-ANTYALIASING-20261222/web_compare/{przed,po-medium,po-high0,po-high4}.
TESTY:
- Web pin 07d2fbd72: scene.ts:1625 antialias: preset.antialias; :1630 setPixelRatio(min(DPR, pixelRatioMax)); mapRenderStyle.ts:133/142/151 antialias false/true/false (low/high/medium).
- PRZED (baza, medium): FULL MAE 0.96 RMSE 7.10 BAD 0.81 SSIM 0.9518; MASKED 0.85/6.53/0.72/0.9573.
- PO medium: identycznie (web medium nie ma AA — parytet zachowany).
- high bez MSAA: FULL MAE 1.84 RMSE 7.31 BAD 0.91 SSIM 0.9477; MASKED 1.78/7.16/0.89/0.9507.
- high z MSAA 4x: FULL MAE 1.31 RMSE 5.33 BAD 0.38 SSIM 0.9709; MASKED 1.27/5.23/0.37/0.9722 -> poprawa MAE i SSIM.
- llvmpipe (Mesa 25.2.8, Vulkan): msaa_max=4, MSAA działa.
- renderer: cargo test --features gpu i bez gpu: wszystkie ok, 0 FAILED; clippy -D warnings (gpu i bez, --all-targets) czyste; fmt ok.
- src-tauri: cargo test --features gpu3d --lib 70 passed; clippy --features gpu3d --lib -D warnings -A clippy::incompatible_msrv czyste; cargo fmt --check 0 różnic.
- git diff --check czyste. CARGO_TARGET_DIR usunięty.
BLOKADY: brak
UWAGI:
- Wpięcie do presetów jakości (High -> set_antialias(true), pixelRatioMax) zostawione jako osobny krok (QualityEffects/JAKOSC-PRESETY nie w bazie); okno ma na razie przełącznik env.
- pixelRatio: bez zmian w tym temacie (zależy od presetów i rozmiaru powierzchni).
- Pomiar "high bez MSAA" wykonany na nowym kodzie z WEB_COMPARE_MSAA=0 (ścieżka 1x identyczna z bazą, co potwierdza medium bajt w bajt).
- Natywnej aplikacji nie uruchamiano.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
