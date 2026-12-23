STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-RESIZE-OKNA-20261223
GOAL: resize/DPI okna map3d jak web (onResize + setPixelRatio(min(dpr, limit presetu))), reconfigure surface, depth/MSAA, aspekt, 0x0 bez paniki, bez wycieku GPU.
ZMIANY/COMMIT: oceniany 06f0badc9 (baza 4e20b6fc2). Diff: runtime.rs, camera.rs, renderer/src/gpu/draw.rs (helper pass_target_key) — w allowliście; scene.rs nietknięty. Diff przeczytany w całości.
TESTY (własny świeży worktree, usunięty):
- src-tauri cargo test --features gpu3d --lib: 88 passed, 0 failed, 1 ignored (>=85).
- targets_follow_resizes_without_accumulating z --nocapture: wykonany na GPU headless (bez SKIPPED).
- renderer cargo test --features gpu --lib: 137 passed.
- clippy -D warnings -A clippy::incompatible_msrv: src-tauri (gpu3d, all-targets) i renderer (gpu, lib) czyste; fmt --check oba OK; git diff --check OK.
Kryteria: sekwencja 1280x720->1920x1080->0x0->800x600 (+DPI2) bez błędu — OK; rozmiar bufora = CSS x min(dpr, limit), floor jak three.js — OK (test jednostkowy); aspekt w CSS poprawny, 0x0 zachowuje ostatni rect jak web scene.ts:3108 — OK; pick po resize ten sam heks dla 3 punktów względnych i HiDPI — OK; minimalizacja = FramePlan::Idle, brak renderu.
UWAGI (niezgodne z literą, akceptowalne): licznik tekstur hal = 0 bez featury wgpu `counters` (Cargo.toml poza allowlistą), więc "liczba tekstur stała po 20 zmianach" dowiedziona pośrednio (jeden zestaw targetów w cache, klucz = bieżący rozmiar/samples). Ścieżka pixel ratio < DPI idzie przez readback CPU (wolniej, poprawnie) — kandydat na osobny temat.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
