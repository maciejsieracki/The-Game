STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-OKNO-B-20261221
GOAL: okno map3d prezentuje klatkę bez ścieżki CPU (GPU -> tekstura powierzchni), odczyt zostaje jako fallback.
ZMIANY/COMMIT: 9ed354370dbc635d23f2c06f48911b1646b34d34 (gałąź claude-wip/r3d-okno-b, baza 24d1ee8a0, wykonano zakres „Runda 2” z dispatchu)
- rust-port/renderer/src/gpu/draw.rs: nowe pub fn render_batches_with_target(...) -> Result<wgpu::Texture, GpuError> (Rgba8Unorm, RENDER_ATTACHMENT|COPY_SRC|TEXTURE_BINDING); render_batches_with = nakładka (target + read_texture_rgba8), zachowanie bez zmian. lib.rs/gpu.rs bez zmian (dostęp przez civ_renderer::gpu::draw::).
- rust-port/renderer/tests/gpu_render_target.rs (nowy): tekstura odczytana == render_batches_with bajt-w-bajt, format/usage, InvalidSize.
- src-tauri/src/gpu3d/present.rs: PresentPath {GpuCopy, Readback}, choose_path(format, usages), encode_copy (copy_texture_to_texture). Presenter: GpuCopy domyślnie dla powierzchni Rgba8Unorm/Rgba8UnormSrgb z COPY_DST (config.usage |= COPY_DST), fallback Readback (odczyt+upload+blit) dla Bgra8*/innych. Kopia nie konwertuje bajtów — offscreen trzyma bajty sRGB-zakodowane, więc na obu wariantach RGBA8 ekran dostaje te same bajty (udokumentowane w nagłówku modułu). Testy: wybór ścieżki, kopia bajt-w-bajt do Rgba8Unorm i Rgba8UnormSrgb.
- scene.rs: SessionScene::render_texture (te same batche/światła/clear co render_world, bez odczytu) + test: odczyt tekstury == render_world.
- runtime.rs: World::render wybiera ścieżkę wg presenter.path(); autopilot czyta teksturę dopiero przy zapisie PNG (last_image).
TESTY:
PRZED (24d1ee8a0): src-tauri bez cechy 18 passed/0 failed; --features gpu3d 35 passed/0 failed.
PO: src-tauri bez cechy 18 passed/0 failed; --features gpu3d 37 passed/0 failed (adapter dostępny, brak SKIPPED).
renderer --features gpu --no-fail-fast: 96 zestawów, 814 passed, 11 failed — wszystkie 11 w tests/cities_sync_stat_chips.rs (panic w fixture :34), failują identycznie na bazie bez moich zmian (sprawdzone stash: 0/11) — znane, temat R3D-TEST-STATCHIPS; pliku nie dotykałem. gpu_render_target 2/2, gpu_shadows 4/4, gpu_offscreen 3/3.
clippy --all-targets -D warnings -A clippy::incompatible_msrv: src-tauri bez cechy OK, z gpu3d OK, renderer --features gpu OK. cargo fmt OK. git diff --check OK.
BLOKADY: brak. Uwagi: (1) natywne okno nie uruchamiane (brak zgody) — rzeczywisty format powierzchni (np. Bgra8 na Windows/Vulkan często) zdecyduje, czy działa GpuCopy czy fallback; ścieżka wypisuje się w describe() ("path=..."). (2) Dla Bgra8 możliwy kolejny krok: blit z tekstury offscreen na GPU (bez odczytu) — poza zakresem. (3) symlink node_modules frontendu nie był potrzebny (nie utworzono).
RUNDY: 1/5 (tego przebiegu Workflow; zakres = dopisek Runda 2 dispatchu)
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
