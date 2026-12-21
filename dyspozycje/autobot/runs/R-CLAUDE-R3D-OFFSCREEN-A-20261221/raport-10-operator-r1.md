STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-OFFSCREEN-A-20261221
GOAL: moduł GPU offscreen w rust-port/renderer (wgpu headless, także software), render-to-texture, odczyt RGBA, PNG, minimalny potok WGSL z kamerą; test pikseli.
ZMIANY/COMMIT: f366e928bd38ebf3b1dbeacb3cd922fcaee0699f (baza d1347b048, gałąź claude-wip/r3d-off-a, worktree /tmp/claude-0/s/652261097068/op-r3doff-wt)
  - renderer/src/gpu.rs (podmoduły + reeksporty, nadal `pub use wgpu`)
  - renderer/src/gpu/context.rs — GpuContext::new_headless() (WGPU_* z env, Limits::downlevel_defaults, pollster)
  - renderer/src/gpu/error.rs — GpuError (NoAdapter = pomiń, pozostałe = błąd)
  - renderer/src/gpu/image.rs — RgbaImage::pixel / save_png (crate png)
  - renderer/src/gpu/offscreen.rs — render_ground_quad, read_texture_rgba8 (wyrównanie wierszy 256 B), camera_view_proj_wgpu (PickCamera::matrices + korekta clip GL z∈[-1,1] → wgpu z∈[0,1])
  - renderer/src/gpu/ground_quad.wgsl — kwad na płaszczyźnie y=0, uniform view_proj/quad/color
  - renderer/tests/gpu_offscreen.rs — 3 testy (środek=kolor kwadu, rogi=tło, liczba pikseli kwadu, PNG z sygnaturą; kwad poza kadrem = samo tło; przesunięcie +x → prawa połowa; rozmiar 0 → InvalidSize); brak adaptera = „SKIPPED: no GPU adapter” w runtime, bez #[ignore]
  - renderer/Cargo.toml: feature gpu = wgpu + pollster(0.4, opcjonalny) + png(=0.18.1, opcjonalny; ta sama wersja już w locku przez tiny-skia); Cargo.lock: +1 linia (krawędź "png")
  - lib.rs bez zmian (mod gpu już był pod cfg(feature="gpu")).
ŚRODOWISKO (SPRAWDŹ NAJPIERW): przed: brak /dev/dri, brak vulkaninfo/ICD (jest libvulkan1, mesa GL/EGL). Zainstalowano: `apt-get install -y mesa-vulkan-drivers vulkan-tools` → mesa-vulkan-drivers 25.2.8-0ubuntu0.24.04.5, vulkan-tools 1.3.275; vulkaninfo: llvmpipe (LLVM 20.1.2, 256 bits), apiVersion 1.4.318. Uwaga: instalacja tylko w tym kontenerze (nie w skrypcie środowiska).
TESTY:
  PRZED (d1347b048, cargo test --locked --features gpu): 761 passed / 0 failed / 1 ignored; gpu_probe: adapter llvmpipe backend=Vulkan (po instalacji lavapipe).
  PO (f366e928b): cargo test --locked --features gpu: 764 passed / 0 failed / 1 ignored (+3 gpu_offscreen); cargo test --locked (bez gpu): 758 passed / 0 failed / 0 ignored.
  gpu_offscreen: Vulkan/llvmpipe 3/3 ok; WGPU_BACKEND=gl (llvmpipe GL 4.5) 3/3 ok; VK_ICD_FILENAMES=/nonexistent WGPU_BACKEND=vulkan → 3× „SKIPPED [..]: no GPU adapter (...)”, testy ok.
  PNG: <CARGO_TARGET_DIR>/gpu_offscreen/ground_quad_center.png (455 B, 2142 px kwadu z 19200) i ground_quad_shift_x.png.
  clippy --locked --all-targets -D warnings: z gpu 0, bez gpu 0. cargo fmt --check: 0. git diff --check: 0. cargo doc --features gpu: 7 ostrzeżeń, wszystkie w istniejących plikach (view/convert.rs, raster/image/*, models/unit_core/category.rs), 0 w gpu/.
  CARGO_TARGET_DIR /tmp/claude-0/s/652261097068/r3d-target usunięty po bramce.
BLOKADY: brak. Uwagi: (1) lavapipe zainstalowany ręcznie — do skryptu środowiska/CI decyzja orkiestratora; (2) kolor porównywany z tolerancją ±1 (Rgba8Unorm, bez sRGB); (3) parytet z web Chromium = część B.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (SONNET).
DEPLOY/PUSH: NIE WYKONANO
