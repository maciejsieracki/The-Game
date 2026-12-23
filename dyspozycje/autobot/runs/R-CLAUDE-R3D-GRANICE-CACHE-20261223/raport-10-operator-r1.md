STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-GRANICE-CACHE-20261223
GOAL: siatka granic liczona tylko przy zmianie podpisu jak web (territoryBorderSignature), nie przy każdej ramce.
ZMIANY/COMMIT: 9be465c4cf0cba3491bcccb04edeb1ce7fee2961 (gałąź claude-wip/r3d-granicecache, baza 8feebfe6f)
 - rust-port/renderer/src/view/overlays.rs: TerritoryBorderSignature (owner, posortowane heksy, civ, relation; dokładna, bezkolizyjna postać sumy/xor FNV z main.ts:15518-15531), TerritoryBorderCache (sig, group, builds, clear = clearTerritoryBorderOverlay), territory_border_group_cached, overlay_layers_cached; territory_border_group i overlay_layers bez zmian zachowania (świeży cache).
 - rust-port/renderer/src/view/frame.rs: FrameInputs::from_dto_cached (from_dto_with_priority deleguje ze świeżym cache).
 - rust-port/renderer/src/view.rs: re-eksporty.
 - rust-port/client/src/lib.rs: pole territory_cache w RenderClient (reset w reset_session_state), present_ref używa from_dto_cached, akcesor territory_border_builds().
 - src-tauri/src/gpu3d/scene.rs: SessionScene::territory_border_builds() + test okna.
 - rust-port/renderer/tests/view_frame.rs: 2 testy.
 UWAGA allowlisty: dotknięte frame.rs, view.rs i client/src/lib.rs (poza literalnym territory.rs) — konieczne, bo siatka granic powstaje w FrameInputs (bezstanowym) wywoływanym przez klienta; renderer/src/gpu/territory.rs tylko kopiuje gotową grupę do batchy (to nie był koszt). Zmiany ograniczone do cache granic.
TESTY (PRZED na 8feebfe6f / PO na 9be465c4c):
 - renderer cargo test --features gpu: 916/0 -> 918/0
 - renderer cargo test (bez gpu): 806/0 -> 808/0
 - src-tauri cargo test --features gpu3d --lib: 89/0/1 ign -> 90/0/1 ign
 - nowe: territory_border_mesh_is_built_once_for_unchanged_frames (11 klatek = 1 budowa; wynik == bez cache; odwrócona kolejność heksów = brak przebudowy), territory_border_mesh_is_rebuilt_on_owner_or_colour_change (zmiana właściciela heksa -> 2, ta sama -> 2, kolor -> 3, granice off -> None i czyszczą podpis -> 4), window_territory_border_mesh_is_cached_across_frames (sesja 168x120 po FoundFirstCity: 5x refresh + set_hover_hex = 1 budowa, batche territory:* identyczne).
 - web_compare borders (run.sh): medium rc=0, high rc=0 PRZED i PO; MAE/SSIM identyczne: medium 0.470546875 / 0.97544285, high 1.1560390625 / 0.96409528; framePass i ROI PASS.
 - clippy: renderer --features gpu --all-targets -D warnings rc=0; client --lib -D warnings rc=0; src-tauri --features gpu3d --lib -D warnings -A clippy::incompatible_msrv rc=0 (forma "-A incompatible_msrv" z poprzednich raportów pada na renamed-lints).
 - fmt: renderer rc=0, src-tauri rc=0, client/src/lib.rs OK; client cargo fmt --check rc=1 i clippy --all-targets rc=101 to błędy PRE-EXISTING w nietkniętych testach (advance_turn_cpu_snapshot.rs, empty_map_frame_rejection.rs, save_load_client.rs, engine_bridge_renderer.rs, MSRV bridge.rs:34) — na bazie fmt-c też rc=1.
 - git diff --check: OK.
 - Czas klatki przed/po: NIE_ZMIERZONO (brak natywnego okna; zysk = pominięcie buildTerritoryBorderGroup przy każdej nowej ramce z silnika bez zmiany terytorium).
INWENTARZ przełączników (web pin 07d2fbd72): main.ts:15335-15338 cultureRangeVisible=false, religionRangeVisible=false, territoryBorderVisible=true; strefy kultury/religii to osobne nakładki (refreshRangeOverlays, :15630-15659), bez cache podpisu w webie — już w porcie jako culture_range_group/religion_range_group (OverlayLayers); nic nie dodano (nie wymyślam).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
