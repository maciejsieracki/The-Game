STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-ETYKIETY-A-20261221
GOAL: sprite'y i etykiety obiektów na mapie jak w webie (pin 07d2fbd72): Sprite/SpriteMaterial z teksturą canvas, billboard do kamery, sizeAttenuation, depthTest/renderOrder
ZMIANY/COMMIT: 9ee244ab3150cf7a3a6ef9750cc1db25d598378b (gałąź claude-wip/r3d-labels-a, worktree /tmp/claude-0/s/652261097068/op-labels-wt)
- rust-port/renderer/src/gpu/sprites.rs (NOWY): SpriteDraw (center, rotation, sizeAttenuation, color, opacity, transparent, depthTest, depthWrite, renderOrder, map); billboard = sprite.glsl.js z three r169 liczony na CPU (mvPosition, skala z kolumn matrixWorld, `scale *= -mvPosition.z` bez sizeAttenuation, center, rotacja); quad jako MeshBatch z przesunięciami w świecie (right/up kamery) i macierzą instancji = translacja do początku sprite'a (sortowanie przezroczystych po początku obiektu, tak jak w three); konstruktory from_overlay (SpriteNode + CanvasTexture: plakietka miasta, etykiety plonów, ikony robotników), from_export (GpuSprite z Scene::export_gpu: glif rewolty/oblężenia); glyph_texture (Canvas2dLite fillText, center/middle, NoColorSpace, flipY, mipmapy); canvas_texture; export_sprite_batches; projected_height_px.
- src/gpu/draw.rs: BatchTexture.mipmaps (minFilter LinearFilter → wgrywany i próbkowany jest tylko poziom 0).
- src/gpu.rs: moduł + re-eksporty; src/gpu/objects.rs: komentarz dokumentacji (sprite'y rysuje teraz sprites.rs).
- tests/gpu_sprites.rs (NOWY, 4 testy); tests/gpu_materials.rs: pole `mipmaps: true` w konstruktorze.
- dyspozycje/autobot/runs/R-CLAUDE-R3D-ETYKIETY-A-20261221/badge_label.png (fixture, MD5 2eb7b35066c6c1ef4ac435d04d32a2ac): plakietka „KRAKÓW 5” narysowana przez GPU.
Odniesienia do webu (pin 07d2fbd72, git show): cities.ts:791-831 (tekstura rewolty 64×64 '48px serif', SpriteMaterial transparent/depthTest:false, skala 0.9, pozycja y 1.35); cityMapStatChip.ts:1111-1124 (depthTest:false, toneMapped:false, worldH 0.52, y 0.92, renderOrder 12); cityOkolicaOverlay.ts:214-231 (sRGB, LinearFilter, depthTest:false, depthWrite:false, renderOrder 20, center 0.5/0.5).
Font/crate: brak nowego crate'a. Port ma już rasteryzację tekstu na CPU (ab_glyph =0.2.32 + rustybuzz =0.20.1, fonty DejaVu/Liberation w assets/fonts z licencjami LICENSE-DejaVu.txt / LICENSE-Liberation.txt oraz emoji). Cargo.toml i Cargo.lock bez zmian.
Eksport z modułów CPU: niepotrzebny. GpuExport::sprites oraz SpriteNode/CanvasTexture już istnieją; modułów CPU nie zmieniałem.
TESTY:
- PRZED (baza 6b3e68e8a, adapter llvmpipe Vulkan): gpu_materials 5/5, gpu_offscreen 3/3, gpu_terrain 7/7, gpu_units 5/5; gpu_sprites nie istniał.
- PO: cargo test --no-fail-fast --features gpu: 90 zestawów, 788 passed, 0 failed, 1 ignored (istniejący), brak SKIPPED. cargo test --no-fail-fast (bez gpu): 90 zestawów, 758 passed, 0 failed.
- gpu_sprites: billboard: wszystkie narożniki w płaszczyźnie widoku, przesunięcia ⟂ do osi kamery; proporcje na ekranie 80×54 i 78×53 px (3:2) dla dist 20 i 45. Rozmiar: z sizeAttenuation 26 px przy wzorze three 26,25 px oraz 12 px przy 11,54 px; bez sizeAttenuation 12 i 13 px przy 12,87 px (stały). Etykieta: 2672 zmienionych px na 2815 px² prostokąta, 554 kolory, 0 px poza prostokątem; glif rewolty ma 1594 zamalowane teksele. Determinizm: dwa rendery identyczne bajt w bajt (fnv f661c286da8557c8).
- cargo fmt --check OK; clippy --all-targets -D warnings z gpu i bez gpu OK; git diff --cached --check OK.
- W trakcie rundy test jsmath_wiring wykrył f64::sin_cos w sprites.rs. Zastąpiłem je przez js_sin/js_cos; po poprawce test przechodzi.
- Prywatny CARGO_TARGET_DIR /tmp/claude-0/s/652261097068/r3d-sprites-target usunięty po bramce.
BLOKADY: brak
UWAGI:
1. Billboard liczę na CPU dla każdej klatki i kamery (MeshBatch::batch(camera)), a nie w shaderze. Wynik jest matematycznie równoważny sprite.glsl, z dokładnością zaokrągleń f32. Przy zmianie kamery trzeba przebudować batch.
2. GpuSprite (eksport sceny) nie niesie center ani sizeAttenuation, więc from_export przyjmuje domyślne wartości three. Żadne wywołanie w webie dla tych sprite'ów ich nie zmienia.
3. Mgła dla etykiet (fogBaseOpacity ikon robotników), paski HP i pick są poza zakresem (część B lub kolejny temat).
4. Brak porównania z zrzutem Chromium (to temat R3D-OFFSCREEN-B).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (SONNET)
DEPLOY/PUSH: NIE WYKONANO
