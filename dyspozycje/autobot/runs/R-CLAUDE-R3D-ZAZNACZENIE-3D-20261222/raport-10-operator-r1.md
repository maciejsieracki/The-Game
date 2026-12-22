STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-ZAZNACZENIE-3D-20261222
GOAL: podświetlenie heksa (zaznaczenie), zasięg ruchu i ścieżka ruchu jednostki w oknie 3D jak web (pin 07d2fbd72)

ROZPOZNANIE (web najpierw):
- web: units.ts setHighlight :6524-6556 (dyski HIGHLIGHT_COLOR 0x66ccff), setSelectionHex :6571-6591 (pierścień w kolorze właściciela, op. 0.92),
  setPathRoute :6608-6684 (rura CatmullRom 0xffe27a op. 0.9, kropki, torus celu 0xff8c00), kolejność main.ts:7119-7132 (pierścień, highlight, trasa);
  wszystkie MeshBasicMaterial transparent, depthWrite=false.
- renderer MIAŁ już CPU-port (map_units/overlays.rs: HighlightLayer/SelectionMarker/PathRoute) i MapScene stosował overlays.units do MapUnitRenderer.
- silnik MIAŁ reachable/selection/pathRoute w ramce (render_frame.rs, RenderUiParams.selected_unit_id/hover).

POMIAR PRZED (baza 2a9318b7d):
- gpu/objects.rs: brak funkcji batchy dla highlight/selection/route -> nakładki nigdy nie trafiały do GPU.
- gpu3d/scene.rs object_batches: tylko rzeki, jednostki, plakietki, miasta, obrysy (0 batchy nakładek).
- okno nie przekazywało selectedId sesji (SelectUnit z MAPA-KLIK) do RenderUiParams -> ramka okna zawsze bez selection/reachable/pathRoute.

ZMIANY/COMMIT: 8d41c8ffd9d75fce611ca1c720c01a87fd936eb9 (gałąź claude-wip/r3d-zazn), allowlista dotrzymana:
- rust-port/renderer/src/gpu/objects.rs: unit_overlay_batches(units) + etykiety HIGHLIGHT_LABEL/SELECTION_LABEL/ROUTE_LABEL; eksport w gpu.rs.
- rust-port/renderer/tests/gpu_unit_overlays.rs (nowy): 1 dysk na unikalny heks, pierścień, rura+kropki+torus, Unlit/transparent/!depth_write, opacity jak web, kolejność, czyszczenie.
- src-tauri/src/gpu3d/scene.rs: object_batches dodaje nakładki po tokenach; SessionScene::select_unit, set_hover_hex (podgląd trasy), sync_selection
  (load/refresh czytają state.selected_unit_id sesji i wołają RenderClient::select_unit); test okna na sesji 168x120.
- dyspozycje/autobot/runs/R-CLAUDE-R3D-ZAZNACZENIE-3D-20261222/selection-before.png, selection-after.png (zrzuty offscreen 1280x800).

POMIAR PO:
- sesja 168x120 po FoundFirstCity, SelectUnit(1) na (126,63): reachable silnika = 9 heksów, dysków w batchach = 9 (zbiory równe), pierścień 1,
  trasa do najdalszego heksa zasięgu = rura + kropki + torus (liczba = len-2+2), 52 870 pikseli zmienionych przed/po; select_unit(None) -> 0 batchy nakładek.

TESTY:
- renderer cargo test --lib: 114 passed; --features gpu: gpu_unit_overlays 2/2, gpu_units 2/2, gpu_session_objects 6/6.
- renderer clippy --all-targets -D warnings: OK bez gpu i z gpu.
- src-tauri clippy --features gpu3d --lib --tests -D warnings -A clippy::incompatible_msrv: OK; cargo test --features gpu3d --lib: 74 passed.
- cargo fmt --check (renderer, src-tauri): OK po cargo fmt; git diff --check: OK. CARGO_TARGET_DIR prywatny (.target) usunięty.

BLOKADY / UWAGI:
- etykiety numerów tur trasy (RouteLabel, sprite'y canvas) nie są rysowane w tym przebiegu — dług do osobnego tematu (sprite'y tekstu).
- hover z okna: brak wejścia kursora -> heks w pętli okna (runtime.rs); API set_hover_hex gotowe, wpięcie zdarzenia myszy okna = osobny krok.
- silnik bez komendy odznaczenia (ClearSelection); deselect w oknie tylko przez SessionScene::select_unit(None) — silnik tylko do odczytu, nie ruszany.
- natywnej aplikacji nie uruchamiano.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
