STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-TEREN-NATYWNY-20261222
GOAL: ląd w oknie 3D zamiast koloru morza; przyczyna różnicy ścieżki okna vs offscreen, naprawa, dowód offscreen ścieżką okna (przed/po PNG)
ZMIANY/COMMIT: 51f437acb51e74ac8fac51f2af4e23ff367a91eb (gałąź claude-wip/r3d-teren-nat, baza 9f104f2a7)
- PRZYCZYNA: okno (SessionScene::render/render_texture -> render_world/terrain_batches) brało surowe terrain_batches z MapScene. Pryzmaty miały już setFog (nieznane heksy = ZERO_MATRIX), ale bez applyTerrainFog: bryły wzgórz nieznanych heksów i płaszczyzna oceanu (backdrop) zostawały, a tło nie przechodziło na FOG_HIDDEN_COLOR. Efekt: na „morzu" (backdrop) stały wzgórza („drzewa"), lądu brak. gpu_web_compare rysuje mapę bez mgły (wszystko widoczne), dlatego tam ląd był. To nie mapowanie terenów ani sRGB/głębia: lista batchy okna = backdrop + prism:Rownina(6044)/Wzgorza(1736)/Morze(12380) + solid:wzgorze0..4.
- rust-port/renderer/src/view/frame.rs: MapScene zapamiętuje mgłę ostatniej klatki (last_fog: FogSets + landReveal) + accessor last_fog().
- rust-port/renderer/src/gpu/fog_of_war.rs (+ eksport w gpu.rs): map_scene_terrain_batches (fog_of_war_batches: applyTerrainFog brył/wybrzeża, backdrop tylko przy showOceanBackdrop) i map_scene_clear_color (FOG_HIDDEN_COLOR gdy backdrop ukryty), scene.ts:3283-3305, 3373-3386, 3642-3650.
- src-tauri/src/gpu3d/scene.rs: SessionScene::world_batches używane przez render i render_texture; nowy test window_frame_hides_unknown_relief_and_shows_known_land (prawdziwa sesja 168x120 z CreateSession, ten sam kod budowania sceny co okno; PNG przez CIV_GPU3D_FRAME_PNG).
- runs/R-CLAUDE-R3D-TEREN-NATYWNY-20261222/01-przed-okno.png (md5 93019dd01803b8dc363f5c3781a996ab), 02-po-okno.png (md5 f3030385a79bc4916e45affd37663d09).
TESTY:
- PRZED (ścieżka okna offscreen, 1280x800, llvmpipe): 995553/1024000 px (97%) w kolorze backdropu morza (kubełek 0x4_,0x6_,0x8_); wzgórza nieznanych wysp widoczne - odtwarza 04-map3d.png próby #3.
- PO: px w kolorze morza = 0, zielony ląd = 4544 px (znany obszar startowy), tło FOG_HIDDEN, brak batchy backdrop, każda bryła wzgórza nieznanego heksu = ZERO_MATRIX (asercje testu).
- src-tauri cargo test --features gpu3d --lib: 66 passed, 0 failed.
- renderer cargo test --features gpu: 868 passed, 0 failed; bez gpu: 787 passed, 0 failed.
- renderer cargo clippy --features gpu --all-targets -D warnings: OK.
- src-tauri cargo clippy --features gpu3d --lib --tests -D warnings: FAIL na ISTNIEJĄCYM rust-port/engine/src/bridge.rs:34 (clippy::incompatible_msrv, try_update stabilne od 1.95, MSRV 1.77.2; plik niezmieniany, ostatni commit bad446095). Z -A clippy::incompatible_msrv: OK (brak ostrzeżeń w zmienionym kodzie).
- cargo fmt (renderer, src-tauri): bez zmian poza moimi; git diff --check: OK.
- CARGO_TARGET_DIR (<wt>/.target) usunięty po bramkach.
UWAGI:
- Zgodnie z webem świeża sesja pokazuje tylko obszar startowy; reszta mapy to FOG_HIDDEN (ciemne), nie morze. Ląd innych wysp pojawi się po odkryciu (explored = przyciemniony kolor bazowy). „Piksele lądu ≠ morze" spełnione dla znanego lądu; nieznany ląd jest ukryty jak w webie.
- Kolor tła przy widocznym backdropie pozostał CLEAR_COLOR okna (nie palette.deepOcean) - poza zakresem.
- Natywnie NIE_ZMIERZONO (zakaz uruchamiania).
BLOKADY: brak (clippy src-tauri czerwony przez istniejący engine/bridge.rs:34 - osobny temat).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator; ewentualnie osobny temat na incompatible_msrv w engine/src/bridge.rs:34.
DEPLOY/PUSH: NIE WYKONANO
