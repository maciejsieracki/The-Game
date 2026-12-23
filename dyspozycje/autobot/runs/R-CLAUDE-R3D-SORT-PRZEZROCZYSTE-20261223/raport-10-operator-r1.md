STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-SORT-PRZEZROCZYSTE-20261223
GOAL: punkt sortowania przezroczystych (sort_center) dla rzek, tabliczek, sprite'ów i instancji zgodny z three r169; renderOrder zachowany.
ZMIANY/COMMIT: claude-wip/r3d-sort (SHA w strukturze zwrotnej). Pliki: rust-port/renderer/src/gpu/{draw,plates,rivers,terrain,territory}.rs, src/gpu.rs (re-eksport geometry_bounds_center), tests/gpu_rivers.rs, tests/gpu_sprites.rs, runs/<ID>/pomiar-przed-po-r1.md + ten raport. SCENES, src-tauri, .github, run.sh, entry.ts nietknięte.
  Rozpoznanie three r169 (node_modules/three z pinu 07d2fbd72, REVISION '169'):
  - WebGLRenderer.js:1345-1352 Sprite: z = setFromMatrixPosition(matrixWorld) → port już zgodny (sort_center None + translacja początku) — BEZ ZMIAN.
  - :1374-1390 Mesh/Line: object.boundingSphere (InstancedMesh) albo geometry.boundingSphere.center, potem matrixWorld i _projScreenMatrix.
  - InstancedMesh.js:75-104 computeBoundingSphere: unia (Sphere.union) sfery geometrii po applyMatrix4 każdej instancji (środek przekształcony, promień × getMaxScaleOnAxis); liczona raz (gdy null).
  - renderOrder/groupOrder: sort przezroczystych groupOrder → renderOrder → z malejąco → id; port: renderOrder → głębia malejąco (groupOrder w portowanych drzewach = 0) — bez zmian.
  Zmiany:
  - plates (overlay_batches), rivers (river_batches), territory (overlay_group batches), terrain_batch: sort_center = geometry_bounds_center (był None = początek obiektu/pierwszej instancji).
  - draw.rs view_depth: dla partii z >1 macierzą i sort_center = Some — środek unii sfer instancji jak InstancedMesh.computeBoundingSphere (geometry_sphere = środek AABB + maks. odległość; sphere_expand/sphere_union 1:1 z Sphere.expandByPoint/union). Dla 1 macierzy zachowanie jak dotąd.
  - territory.rs: brakujące pole sort_center (baza nie kompilowała się — E0063 po integracji GRANICE-STREF obok TRASA-MAE); dodane najpierw jako None do pomiaru PRZED, potem geometria.
TESTY:
  - Nowe jednostkowe (draw.rs): sphere_union_matches_three, geometry_sphere_is_box_centre_and_max_distance, instanced_transparent_sorts_by_instance_bounding_sphere (unia, skala, renderOrder wygrywa, stary fallback), sprite_sorts_by_origin_world_geometry_by_bounds_centre; asercje sort_center w gpu_rivers::river_batches_carry_the_web_materials i gpu_sprites::plates (render deterministyczny).
  - cargo test --features gpu: 912 passed, 0 failed, 2 ignored; cargo test (bez gpu): 802 passed, 0 failed, 1 ignored.
  - clippy --all-targets -D warnings (z gpu i bez): rc=0; cargo fmt --check rc=0; git diff --check rc=0.
  - run.sh all (WEB_COMPARE_SCENES=all, 13 scen): PRZED rc=0, PO rc=0. Wszystkie metryki frame i ROI identyczne (0 pogorszeń, 0 popraw) — tabela runs/<ID>/pomiar-przed-po-r1.md. Progi bez zmian.
  - Po drodze: test jsmath_wiring wykrył .powi( w nowym kodzie → zastąpione x*x; po tej zmianie pełny run.sh all powtórzony (wynik identyczny).
BLOKADY: brak.
UWAGI:
  - Zmiana nie zmienia żadnego piksela w 13 scenach (kolejność przezroczystych w nich nie zależała od punktu sortowania); korzyść = zgodność z three w przypadkach granicznych, potwierdzona testami jednostkowymi.
  - Unia sfer liczona na macierzach świata instancji (port nie trzyma osobno matrixWorld rodzica) — równa three dla rodzica translacja/obrót/skala jednorodna (wszystkie portowane drzewa); three liczy sferę instancji raz i jej nie odświeża — port liczy co klatkę (różnica tylko gdy web zmienia instancje bez resetu boundingSphere).
  - Baza nie kompilowała się (territory.rs bez sort_center) — orkiestrator: sprawdzić integrację GRANICE-STREF × TRASA-MAE na gałęzi wip.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
