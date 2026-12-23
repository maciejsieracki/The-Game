STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-RESIZE-OKNA-20261223
GOAL: resize okna map3d i zmiana DPI jak web (onResize + setPixelRatio(min(dpr, pixelRatioMax))): reconfigure surface, depth/MSAA, aspekt, rozmiar 0 bez paniki, bez wycieku GPU.
ZMIANY/COMMIT: 06f0badc95f3cf8f9d4fd8bcd234ed676ff0949d (gałąź claude-wip/r3d-resize, baza 4e20b6fc2)
- src-tauri/src/gpu3d/runtime.rs: render_target_size (CSS x pixel ratio, floor jak three.js, 0x0 przy minimalizacji), frame_pixel_ratio (QualityEffects::pixel_ratio sceny; bez sceny = dpr), surface konfigurowany na rozmiar fizyczny, scena renderowana w buforze rysowania; zmiana DPI -> Redraw (route_cmd); bufor mniejszy od surface -> readback + rozciągający blit zamiast kopii 1:1 (kopia zostawiała nieprzypisany obszar); LoopStats.render_size; 4 testy.
- src-tauri/src/gpu3d/camera.rs: Resize 0x0 ignorowany jak web (`if (w <= 0 || h <= 0) return;`, scene.ts:3108) — aspekt/rect zostają; CameraRig::scale().
- rust-port/renderer/src/gpu/draw.rs: helper GpuFrameCache::pass_target_key().
Web (pin 07d2fbd72, git show): scene.ts:1630 setPixelRatio(min(devicePixelRatio, preset.pixelRatioMax)), :3105-3114 onResize (aspect, updateProjectionMatrix, setSize; return przy 0).
Stan PRZED (odczyt kodu): Presenter.resize ignorował 0 i rekonfigurował surface; depth/MSAA odtwarzane per klucz (w,h,samples) w GpuFrameCache (stary zestaw zwalniany); aspekt/kursor w CSS już przeliczane; BRAK: pixel ratio (render zawsze w pełnym rozmiarze fizycznym), brak redraw po samej zmianie DPI, Resize 0x0 dawał rect 0x0 w kontrolerze kamery.
TESTY:
- PRZED: src-tauri --features gpu3d --lib: 84 testy (wyprowadzone: 88 po − 4 nowe; osobnego biegu przed nie wykonano — NIE_ZMIERZONO bezpośrednio).
- PO: src-tauri `cargo test --features gpu3d --lib`: 88 passed, 0 failed, 1 ignored (≥ 85 OK). Nowe: render_target_is_css_size_times_limited_pixel_ratio, resize_sequence_keeps_aspect_and_survives_minimise (1280x720→1920x1080→0x0→800x600→DPI2), pick_after_resize_hits_the_same_hex (3 punkty względne, 1920x1080, 0x0, 2560x1440@2; środek przy 800x600), targets_follow_resizes_without_accumulating (GPU headless, nie SKIPPED: 20 zmian rozmiaru/DPI/limitu/MSAA, pass_target_key == bieżący rozmiar i samples).
- renderer `cargo test --features gpu --lib`: 137 passed.
- clippy -D warnings -A clippy::incompatible_msrv: src-tauri (--features gpu3d --all-targets) OK, renderer (--features gpu --lib) OK. cargo fmt --check OK (oba). git diff --check OK.
BLOKADY: brak. Uwagi: (1) licznik tekstur hal w teście ma sens tylko z featurem wgpu `counters` (bez niego 0) — dowodem braku narastania jest pojedynczy zestaw targetów w cache (klucz = ostatni rozmiar); feature wymagałby zmiany Cargo.toml spoza allowlisty. (2) Ścieżka pixel ratio < DPI (np. preset low na HiDPI) używa readbacku CPU zamiast kopii GPU (present.rs poza allowlistą); GPU-owy resampling można dodać osobnym tematem. (3) Natywnie nie uruchamiano (zakaz).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
