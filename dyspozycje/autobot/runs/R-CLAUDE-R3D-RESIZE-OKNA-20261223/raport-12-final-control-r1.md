STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-RESIZE-OKNA-20261223
GOAL: resize/DPI okna map3d jak web (onResize + setPixelRatio(min(dpr, pixelRatioMax))): reconfigure surface, depth/MSAA, aspekt, 0x0 bez paniki, bez wycieku GPU.
ZMIANY/COMMIT: weryfikowany 06f0badc95f3cf8f9d4fd8bcd234ed676ff0949d; merge-base: baza 4e20b6fc2 jest przodkiem (OK). Diff: runtime.rs (+270/-5), camera.rs (+9), rust-port/renderer/src/gpu/draw.rs (+11, helper pass_target_key) — w allowliście, scene.rs/gra/ nietknięte. FC nie commitował.
TESTY (świeży worktree detach, usunięty; CARGO_TARGET_DIR prywatny, usunięty):
- src-tauri cargo test --features gpu3d --lib: 88 passed, 0 failed, 1 ignored (>=85).
- targets_follow_resizes_without_accumulating --nocapture: 1 passed, bez SKIPPED (GPU headless).
- renderer cargo test --features gpu --lib: 137 passed.
- clippy -D warnings -A clippy::incompatible_msrv: src-tauri (gpu3d, all-targets) exit 0; renderer (gpu, lib) exit 0. fmt --check oba OK. git diff --check OK.
- Kod: Resize 0x0 ignorowany w CameraRig zgodnie z web onResize (return przy w/h<=0); render_target_size = floor(css*ratio) jak three.js setSize; frame_pixel_ratio z QualityEffects::pixel_ratio (limit presetu). Tezy Operatora i Evaluatora potwierdzone.
BLOKADY: brak. Uwagi (nie blokujące, zgodne z raportami): (1) „stała liczba tekstur po 20 zmianach” dowiedziona pośrednio (jeden zestaw targetów w cache, klucz = bieżący rozmiar/samples) — licznik hal wymaga featury wgpu `counters` (Cargo.toml poza allowlistą). (2) ratio < DPI idzie przez readback CPU + blit (poprawne, wolniejsze) — kandydat na osobny temat GPU-resample. (3) Natywnie nie uruchamiano (zakaz).
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
