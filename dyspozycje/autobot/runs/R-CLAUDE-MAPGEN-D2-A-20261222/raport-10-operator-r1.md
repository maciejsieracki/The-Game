STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-MAPGEN-D2-A-20261222
GOAL: rzeki, wioski i złoża z wiernego generatora w stanie sesji, sejw z serde default, MapViewDto.rivers/riverRenderPaths z sesji (okno 3D rysuje rzeki w żywej sesji).
ZMIANY/COMMIT: 43ca2f1218a9fc0e8b7eea36abcf5172e8ece8a4 (gałąź claude-wip/mapgen-d2a, baza 28597dcc0). Wszystko w allowliście (engine/src/**, engine/tests/**).
- playable.rs: PlayableMap.features: PlayableMapFeatures {riverPaths, riverPathKinds, hexes: [PlayableHexFeatures {position, river, riverEdges, village, villagePopulation, deposit, depositMinEra}]} - 1:1 z web GameMap.riverPaths/riverPathKinds + hex.rzeka/wioska/zloze/zlozeMinEra (types/map.ts, pin 07d2fbd72); serde default + skip gdy puste (stare sejwy ładują się bez rzek, nowy zapis bez features gdy puste).
- playable_map_gen.rs: cache wiernego generatora trzyma (GeneratedMap, features); nowe session_generated_map_with_features, map_features_of_world (GeneratedWorld -> features, heksy r-major); generate_session_map_inner wpisuje features do mapy sesji; legacy generator = puste features.
- render_frame.rs snapshot_map_of: rzeka/wioska/zloze per heks i river_paths/kinds z map.features -> build_map_view daje rivers + riverRenderPaths.
- bridge.rs serialize_state_wire: map.features usuwane z drutu State jak tiles (K4); sejw je zachowuje.
- lib.rs/mod.rs eksport typów; 18 plików testów: literały PlayableMap uzupełnione o `features: Default::default()` (mechanicznie); nowy test tests/session_map_features.rs (4 testy własne).
TESTY:
- PRZED (baza, stash zmian src): nowa sesja Standardowy 168x120 seed 42: generator river_paths=215, DTO rivers=0 -> FAIL (left 0, right 215).
- PO: session_map_features 4/4 ok: DTO rivers=215, riverRenderPaths=215, rzeki/kinds/heksy = generator (assert_eq features == map_features_of_world), wioski 70 = world.villages, złoża (pole zloze) 1257, heksy z rzeką 4799; riverRenderPaths z sesji (teren stratny 4-wariantowy) == liczone na pełnym terenie generatora 215/215; save/load zachowuje features i identyczny MapViewDto; stary sejw bez features ładuje się (puste); stan na drucie bez features/tiles.
- cargo test (engine, --no-fail-fast, pełny): 4791 passed / 1 failed / 2 ignored; jedyna porażka bridge_contract::tauri_shell_wires_the_same_command_and_event_contract = stan zastany (dispatch). Powtórka po zmianie bridge.rs: --lib + 25 testów bridge/save/load: 594 passed / 1 failed (ta sama zastana).
- renderer: gpu_session_map_cpu 4, gpu_session_objects_cpu 5, session_rivers_cpu 4 ok (gpu_* bez GPU: 0 testów).
- clippy --all-targets -D warnings (engine): czysto; cargo fmt --check: OK; git diff --check: OK.
- Logi: /tmp/claude-0/s/652261097068/scratchpad/d2a/op-r1-engine-test.log, op-r1-rerun.log. CARGO_TARGET_DIR usunięty.
BLOKADY: brak.
UWAGI / część B:
- Skutek uboczny zgodny z webem: freshwater.rs / turn_economy_* czytają rzeki z SnapshotMap (river_path_hex_set) - teraz w żywej sesji rzeki istnieją, więc dostęp do wody słodkiej przy rzekach zaczyna działać; pełna weryfikacja wpływu rzek/złóż na plony (terrain-yields, RIVER bonus), ruch (przekraczanie rzek) i zasoby miast = część B (nie mierzono w A).
- Złoża-nakładki (deposit z nakladka != null) żyją w terenie/overlay generatora, PlayableTerrain ich nie niesie (luka E1); A zapisuje tylko pole zloze/zlozeMinEra.
- session_world_gen_options nie przekazuje civTypesCount/cityStatesCount/villageRewardsEnabled -> rozmieszczenie wiosek dla domyślnych liczników (luka sprzed tematu, do B).
- depositMinEra zapisany jako i32 (web number, generator daje całkowite indeksy er).
- src-tauri render_payload nie wymagał zmian (koduje MapViewDto.rivers/riverRenderPaths); bez natywnej próby.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (runda 1).
DEPLOY/PUSH: NIE WYKONANO
