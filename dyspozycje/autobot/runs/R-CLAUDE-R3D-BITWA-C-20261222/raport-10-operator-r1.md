STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-BITWA-C-20261222
GOAL: B2 — rysowanie BattleScene3 na GPU w oknie map3d + wpięcie OpenBattleScenes w pętlę okna (otwarcie sceny z ramki, bramka camCtrl.update jak web)
ZMIANY/COMMIT: 89bb8909908c8f9d4dc0198dc76496503cdf9ee2 (gałąź claude-wip/r3d-bitwa-c), 7 plików +414/-11, wszystko w allowliście:
  - rust-port/renderer/src/gpu/battle.rs: render_battle_field_texture (ścieżka GPU-copy, te same batche/światła/tło co render_battle_field); eksport w src/gpu.rs
  - rust-port/renderer/tests/gpu_battle.rs: test texture_path_matches_the_readback_frame (bajty tekstury == odczyt)
  - src-tauri/src/gpu3d/battle.rs (nowy): BattleOverlay — sync(RenderLayersDto.battle): nowy setup -> battle_view_inputs + build_battle_scene_with_units_fort, mark_open; None -> mark_closed (dispose); ten sam setup -> bez przebudowy; błędny setup -> mapa świata zostaje. world_input_allowed: przy otwartej bitwie przechodzą tylko Resize/ScaleFactor/MouseUp/KeyUp/Focus/CursorLeft
  - src-tauri/src/gpu3d/scene.rs: SessionScene::battle() (last_frame().battle)
  - src-tauri/src/gpu3d/runtime.rs: World.battle; reload -> sync; render rysuje bitwę zamiast mapy (oba tory present); route_cmd(.., battle_open) (main.ts:6742), tick_camera(.., update_allowed) (main.ts:44285 `if (!isBattleSceneOpen()) camCtrl.update()`)
  - mod.rs: pub mod battle. surface.rs nietknięty.
  Mapa web->Rust: battleSceneOpen.ts markOpen/markClosed -> BattleOverlay.sync; main.ts:44285 -> tick_camera gate; main.ts:6742 -> route_cmd gate; new BattleScene(opts) -> build_battle_scene_with_units_fort z BattleViewDto.setup.
TESTY:
  PRZED: renderer gpu_battle (--features gpu) 2 passed; src-tauri --features gpu3d --lib 63 passed (UWAGA: kompilacja bazowa nakładała się czasowo z edycją — liczba niepewna; testy gpu3d przy HEAD bez zmian = 59 wg liczby nowych testów (+4))
  PO: renderer cargo test --features gpu: 105 binarek, 854 passed, 0 failed; bez gpu: 105 binarek, 785 passed, 0 failed; gpu_battle 3 passed (llvmpipe)
      src-tauri cargo test --features gpu3d --lib: 63 passed, 0 failed (w tym 4 nowe: battle::frame_battle_opens_and_closes_the_overlay, invalid_setup_keeps_the_world_shown, world_input_is_gated_while_a_battle_is_open, runtime::open_battle_freezes_the_world_camera)
      clippy -D warnings renderer (z/bez gpu): czysto; src-tauri --features gpu3d --all-targets: czysto PO -A clippy::incompatible_msrv — bez tego pada na ISTNIEJĄCYM błędzie poza allowlistą (rust-port/engine/src/bridge.rs:32 AtomicU64::try_update, MSRV 1.77.2), również bez gpu3d; nie mój kod
      cargo fmt --check (renderer, src-tauri): OK; git diff --check: OK
  CARGO_TARGET_DIR usunięty.
BLOKADY: brak. Uwagi: (1) kamera bitwy = battle_overview_camera (PickCamera), nie BattleCamera z webu — wymaga wejścia view-proj w draw.rs; (2) animacje walki (BattlePlayback) i cienie/FogExp2 bitwy nie rysowane; (3) silnik nie produkuje jeszcze RenderLayersDto.battle (fixtures ręczne) — „atak na mapie -> scena” działa od chwili, gdy ramka niesie battle; (4) clippy MSRV w engine/bridge.rs — do osobnego tematu; (5) natywne uruchomienie: NIE_ZMIERZONO (zakaz).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
