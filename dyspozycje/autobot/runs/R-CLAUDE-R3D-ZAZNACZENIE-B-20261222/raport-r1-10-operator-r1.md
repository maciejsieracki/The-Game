STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-ZAZNACZENIE-B-20261222
GOAL: (1) numery tur nad trasą jak web, (2) ruch kursora w oknie -> set_hover_hex -> podgląd trasy, (3) odznaczenie w silniku (ClearSelection) trwałe po refresh.
ZMIANY/COMMIT: 664e9e08eba0d863d1e28b7b37049f9fefd08977 (gałąź claude-wip/r3d-zaznb, baza a3e77d6ee)
  - rust-port/renderer/src/gpu/sprites.rs: `path_turn_label_texture` (płótno 128x48 z `_makePathTurnLabelSprite`, units.ts:6686-6711 @07d2fbd72), `route_label_sprites` (jeden sprite na przystanek tury, depthTest=false, renderOrder 12, skala 0.55x0.22), `ROUTE_TURN_LABEL`.
  - src-tauri/src/gpu3d/scene.rs: `route_label_batches`, `hex_at` (pick kursora), `hover_hex`, `selected_unit`; 2 nowe testy.
  - src-tauri/src/gpu3d/runtime.rs: etykiety tur w każdej klatce; `map_input`: MouseMove -> hover (strażnik hoverKey, bez zaznaczenia hover=None), KeyDown Escape -> EngineCommand::ClearSelection + refresh; nic przy otwartej bitwie.
  - src-tauri/src/gpu3d/camera.rs: `client_rect()`, `css_point()`.
  - rust-port/engine: `EngineCommand::ClearSelection` (oba adaptery), `PlayableGame::clear_selection` (clearPlayerUnitSelection force=false: clearPlannedMarch(sel,false) + selectedId=null); bridge_contract: 24 komendy + test.
  - runs/<ID>/selection-turns.png, selection-cleared.png.
TESTY:
  PRZED (baza a3e77d6ee, odczyt kodu): brak rysowania RouteLabel w GPU (grep: `labels` trasy nieużywane w gpu/), runtime bez obsługi MouseMove->hover i Escape, brak komendy odznaczenia (select_unit(None) nadpisywane przez sync_selection przy refresh). bridge_contract `tauri_shell_wires_...` FAIL pre-istniejący (6 vs 2 `#[tauri::command]` w lib.rs, plik niezmieniony; potwierdzone też w raporcie mapgen-a).
  PO:
  - src-tauri `cargo test --features gpu3d --lib`: 76 passed / 0 failed (w tym `window_route_turn_labels_hover_pick_and_clear_selection`: sesja 168x120, trasa 5 heksów, etykiety ["1","2"] == turn_stops, pick środka ekranu == heks, poza mapą None, po ClearSelection + 2x refresh 0 nakładek i 0 etykiet; GPU realny: 54 839 px różnicy; `window_escape_clears_the_engine_selection`: Escape w pętli okna czyści selectedId silnika, plan=Redraw).
  - renderer `--features gpu --test gpu_sprites --test gpu_unit_overlays`: 8+2 passed (nowy `route_turn_label_canvas_and_sprites`).
  - renderer clippy --all-targets -D warnings: z gpu OK, bez gpu OK.
  - engine: bridge_contract 33/34 (jedyny FAIL = pre-istniejący tauri_shell; nowy test clear_selection OK), p4_364_render_frame 48/48, p4_save_load_bridge 36/36, `--lib playable` 22/22, clippy --all-targets -D warnings OK.
  - src-tauri clippy --features gpu3d --lib --tests -D warnings -A clippy::incompatible_msrv OK.
  - cargo fmt --check (renderer, engine, src-tauri) OK; git diff --check OK. CARGO_TARGET_DIR usunięty.
BLOKADY / UWAGI:
  - Pick kursora = płaszczyzna y=0 + topYAt (gałąź PlaneRefined `pixelToHex`, picker.ts:240-249) bez terrainPickMeshes: kursor na zboczu wzgórza może trafić heks za nim. NIE_ZMIERZONO względem web.
  - Etykieta: font „Segoe UI” rasteryzowany przez fallback renderera (brak fontu w środowisku).
  - Escape/ClearSelection z okna 3D nie emituje zdarzenia State do webview (HUD frontu dowie się przy następnym odczycie); kliknięcie poza mapą (main.ts:32392) nie jest wpięte w oknie — kliknięcia mapy obsługuje front (MAPA-KLIK, poza allowlistą); front może wysłać `clear_selection` w osobnym temacie (bridgeTypes.ts poza allowlistą).
  - Natywnej aplikacji nie uruchamiano (zgodnie z dispatchem).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
