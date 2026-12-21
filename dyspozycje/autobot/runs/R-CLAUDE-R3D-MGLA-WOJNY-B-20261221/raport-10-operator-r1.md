STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-MGLA-WOJNY-B-20261221
GOAL: obiekty (jednostki, miasta z obrysami, dekor, cuda) na mapie sesji 3D, mgła wojny ukrywa/przyciemnia je jak web (pin 07d2fbd72), LOD styledDecor jak web.
ZMIANY/COMMIT: 295528de973194e605c8477fd12ff33f3415a5bc (worktree op-mglab-wt, gałąź claude-wip/r3d-mgla-b, baza 7e09b8e32)
- rust-port/renderer/src/session_map/objects.rs (nowy): SessionObjects (MapUnitRenderer, CityRenderer, WonderRenderer, ForestPlacement, MapObjectsLayer) + SessionObjectsFrame; sync w kolejności pinu: wonder sync + reapplyWonderHexDecorHides (main.ts:4311-4318), cityRenderer.sync z getMapOutlineKind (ME()=player, reszta z frame.outline_kinds), MapObjectsLayer::sync_snapshot (wioski + mgła złóż/ulepszeń), syncUnitsRender(visibleUnitsList) = units_visible_on_map (visibility.ts:327-336), applyFogVisibility miast (cities.ts:740-763) i cudów (wonderRenderer.ts:114-123).
- src/session_map/mod.rs: `pub mod objects;`.
- src/gpu/session_map.rs: session_object_batches, fog_of_war_from_sets, render_session_world_fogged (styled_decor=false usuwa solid:/coast:/las/djungla jak zoomLod.ts:50-110, scene.ts:3373-3392); src/gpu.rs: reeksport.
- tests/fixtures/session_map/objects.rs (nowy), fixtures/session_map/mod.rs (+mod objects), tests/gpu_session_objects.rs, tests/gpu_session_objects_cpu.rs.
- runs/<ID>/: session_terrain_fog.png (PRZED), session_objects_fog.png (PO), session_objects_fog_lod2.png (LOD 2).
Ustalenia pinu: miasta, jednostki i cuda wroga w explored są UKRYTE (nie przyciemnione) — przyciemniane są tylko ulepszenia/złoża/wioski/las (fogDim.ts). Garnizon obcy nigdy, własne jednostki/miasta zawsze. Woda: bez animacji w pinie (udokumentowane w gpu/fog_of_war.rs przez MGLA-WOJNY-A; brak uniformu czasu w render/). LOD styledDecor w pinie aktywny (poziomy 2+), odwzorowany flagą.
TESTY:
- PRZED (teren+mgła, MGLA-WOJNY-A): batches=21 instances=27910 klatka 419,1 ms (llvmpipe).
- PO (teren+mgła+obiekty): batches=570 instances=28460 sync 111,3 ms klatka 444,3 ms; LOD styledDecor=false: batches=555. Realne GPU: NIE_ZMIERZONO.
- gpu_session_objects (2 testy) ok: lista rysowania wg mgły (wrogie jednostki/miasta/cuda tylko w visible, obrys idzie za miastem, wioska/złoże/farma explored = kolor×0,175, las unexplored ZERO_MATRIX, explored ×0,175), piksele: obiekty ukryte = 0 zmienionych px, ≥5 obiektów visible zmienia obraz; determinizm (bajt w bajt); LOD zmniejsza liczbę batchy.
- gpu_session_objects_cpu 5/5 ok (mgła on/off, filtr jednostek, idempotencja, zła długość hexState).
- cargo test --features gpu --no-fail-fast: 839 passed, 0 failed, 1 ignored (EXIT 0).
- cargo test (bez gpu) --no-fail-fast: 777 passed, 0 failed (EXIT 0; pierwsze uruchomienie padło na brak dysku — linker Bus error, po wyczyszczeniu binarek testowych w prywatnym target powtórzone na zielono).
- cargo clippy --features gpu --all-targets -D warnings: 0; cargo fmt --check: OK; git diff --cached --check: OK.
BLOKADY: brak. Uwagi: (1) obiekty rysowane jako zwykłe batche per mesh jak web (grupy THREE bez instancingu) — 549 batchy obiektów na fiksturze; (2) syncForestForUnits (main.ts:14554-14562) i nakładki zaznaczenia jednostek poza zakresem — brak wejścia w payloadzie sesji, dług dla tematu okna; (3) cityMapOutlineKindForOwner dla obcych właścicieli wymaga dyplomacji — przekazywane w frame.outline_kinds przez wywołującego; (4) dysk: prywatny CARGO_TARGET_DIR 43 GB zapełnił / (85 MB wolne) — usunięto binarki testowe i incremental.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (Opus/Sonnet wg dispatchu), potem FC.
DEPLOY/PUSH: NIE WYKONANO
