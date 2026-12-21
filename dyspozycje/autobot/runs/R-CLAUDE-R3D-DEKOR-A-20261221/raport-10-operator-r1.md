STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-DEKOR-A-20261221
GOAL: dekoracje mapy jak web (pin 07d2fbd72): las/dżungla (InstancedMesh), ulepszenia (farma, kopalnia, droga), złoża, wioski — rysowane przez wspólny potok gpu/draw.rs.
ZMIANY/COMMIT: 630567a1179eb3c914c13d9b81922792b7238d5b (gałąź claude-wip/r3d-decor-a, baza d808ed182)
  - rust-port/renderer/src/gpu/decor.rs (nowy): forest_batches (1 instancjonowana partia na niepustą warstwę lasInst/djunglaInst, scene.ts:1877-1899; macierze i jasność z ForestPlacement::apply_las_fog, scene.ts:3307-3328; ukryte kępy zostają w slocie z ZERO_MATRIX jak w webie), map_object_batches (improvementMeshes/resourceOverlays/villageMeshes z MapObjectsLayer, main.ts:17043-17102, :3233-3264, :3360-3399 — web dodaje je jako zwykłe Group, bez instancingu), decor_batches, forest_layer_label.
  - rust-port/renderer/src/gpu.rs: mod decor + reeksport + opis.
  - rust-port/renderer/tests/gpu_decor.rs (nowy, 6 testów).
  - dyspozycje/autobot/runs/R-CLAUDE-R3D-DEKOR-A-20261221/decor_fixture.png (MD5 56b9344da6c9cc7f17279577c1af063e), decor_terrain_only.png (MD5 f639f7ac6f2c250efa21b0d332d02ad4).
  - Moduły CPU renderera: BEZ ZMIAN (wystarczyły istniejące publiczne API: place_forests, apply_las_fog, MapObjectsLayer, scene_batches).
TESTY:
  PRZED (wyprowadzone z PO minus nowy plik, bez osobnego biegu na bazie): cargo test --features gpu 793 passed; bez gpu 758 passed; gpu_decor nie istniał.
  PO (llvmpipe, Vulkan, Mesa 25.2.8):
  - cargo test --features gpu: EXIT 0, 799 passed, 0 failed, 0 SKIPPED (92 binarki).
  - cargo test (bez gpu): EXIT 0, 758 passed, 0 failed.
  - gpu_decor: 6/6 ok: instancing (3 niepuste warstwy: Las+Djungla, 4 instancje = instance_count CPU = 4, macierze = oryginalne; hide_decor_at_hex → ta sama liczba slotów, 1 ZERO_MATRIX); mgła (visible 1.0, explored = FOG_EXPLORED_BRIGHTNESS, nieodkryte ukryte); widoczność 9 obiektów (4 kępy, farma 34/34 px śladu zmienione, kopalnia 24/24, droga 246/246, złoże 41/41, wioska 242/242, kępy 317–409 px, ≥99,7%); kolory: 8 nieprzezroczystych partii, 1978 px zgodnych z gpu_reference.rs (Lambert po normalnych) ±3; determinizm bajt w bajt.
  - cargo clippy --all-targets --features gpu -D warnings: czysto; bez gpu: czysto.
  - cargo fmt --check: OK; git diff --check: OK.
  - Prywatny CARGO_TARGET_DIR /tmp/claude-0/s/652261097068/r3d-decor-target usunięty po bramce.
BLOKADY: brak.
UWAGI:
  1. Skały/krzaki: mikrodekor łąk/równin (dekor-laki-rowniny.ts) jest w pinie wyłączony (scene.ts:1903-1909, DEKOR_ENABLED = false) — web go nie rysuje, więc port też nie (parytet). Góry/wzgórza są bryłami terenu (terrain_batches), nie zmieniane.
  2. Fixture 10×24 (nie 10×8 jak gpu_units): przy wysokości 8 nie ma wierszy tropikalnych (climateZoneAt), więc dżungla byłaby nieosiągalna; 24 to najmniejsza wysokość z wierszami 7–8 tropikalnymi. Rozdzielczość 1280×960, by małe znaczniki (złoże) miały kilkadziesiąt pikseli.
  3. Widoczność liczona na „śladzie” obiektu (render samego obiektu tą samą kamerą) — ≥50% śladu musi się zmienić w klatce; plus raport zmian przy środku.
  4. Kolory sprawdzane dla wszystkich partii nieprzezroczystych; w fixture brak partii przezroczystych/linii (0 pominiętych).
  5. Obóz barbarzyńców, wycinka lasu, cuda, rzeki/mgła-nakładki, bitwa — poza zakresem (osobne tematy).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (SONNET) R-CLAUDE-R3D-DEKOR-A-20261221 na 630567a11.
DEPLOY/PUSH: NIE WYKONANO
