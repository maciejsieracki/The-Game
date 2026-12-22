STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-GRANICE-STREF-20261222
GOAL: granice państw na mapie 3D jak web (pin 07d2fbd72), wpięte w listę rysowania świata okna (SessionScene → WorldDrawList).
ZMIANY/COMMIT: 9eb9207dbdfb6b1bc8bceb0ac1b9d0e6f7a152a1 (gałąź claude-wip/r3d-granice, worktree /tmp/claude-0/s/652261097068/op-gr-wt)
- rust-port/renderer/src/gpu/territory.rs (nowy): overlay_group_batches (OverlayGroup → MeshBatch: Mesh/InstancedMesh/LineSegments, materiał przez batch_material), map_scene_territory_batches (OverlayLayers.territory ostatniej ramki MapScene), TERRITORY_LABEL; eksport w gpu.rs.
- src-tauri/src/gpu3d/scene.rs: object_batches dokłada pasy granic po rzekach, przed jednostkami → trafiają do WorldDrawList przy reload / zmianie LOD (runtime.rs bez zmian). Test window_draws_territory_borders_of_the_live_session.
- rust-port/renderer/tests/gpu_web_compare.rs + tools/web_compare/{entry.ts,run.sh}: scena „borders” (2 właścicieli: własny + sąsiad w wojnie; web buildTerritoryBorderGroup, Rust build_territory_border_group → overlay_group_batches).
- dyspozycje/autobot/runs/<ID>/okno/*.png, web_compare-borders/* (zrzuty, metryki).
Rozpoznanie web: granice = render/rangeOverlay.ts:810-857 (pas tożsamości civColor wsunięty 0..0,45 + pas relacji 0,45..0,675, MeshBasic transparent, depthWrite false, renderOrder 6, płaska wysokość Laka+0,05), main.ts:15582-15616 (filtr mgły isMe || !fogOn || vis || explored, domyślnie widoczne). Strefy kulturowe (CULTURE_RANGE_STYLE) w webie są przełącznikiem UI (cultureRangeVisible, domyślnie wyłączony) — poza zakresem. Renderer miał już port (models/misc/range.rs, view/overlays.rs territory_border_group), engine już niesie territory.by_owner z filtrem mgły (render_frame.rs:864) — DTO bez zmian, engine bez zmian. Brakowało wyłącznie ścieżki GPU OverlayGroup → MeshBatch i wpięcia w okno.
TESTY:
- PRZED: object_batches okna nie zawierał żadnej partii granic (brak konwersji OverlayGroup → MeshBatch w gpu/, grep: 0 użyć OverlayGroup w gpu/ i gpu3d/); web_compare 6 scen bez „borders”.
- PO: test sesji 168x120 po FoundFirstCity: 4 właścicieli, 142 krawędzie obwodu; dla każdego właściciela pas tożsamości i relacji mają dokładnie tyle quadów, ile krawędzi policzonych niezależnie (32: 14 heksów/30, 1: 52/56, 30: 11/24, 31: 14/32); wszystkie cudze heksy granic są zbadane (mgła); 31 cudzych miast w mgle — żadne nie ma granicy; render okna z/bez granic: 62 369 px różnicy (GPU dostępne, bez SKIPPED).
- web_compare run.sh 7 scen (terrain rivers fog cities units large borders) rc=0, progi bez zmian; borders FULL MAE 0,47, BAD% 0,83, SSIM 0,9754 → PASS.
- renderer cargo test --features gpu: 901 passed / 0 failed; bez gpu: 799 / 0; clippy --all-targets --features gpu -D warnings rc=0; fmt --check OK.
- src-tauri cargo test --features gpu3d --lib: 78 passed / 0 failed (przed poprawką clippy; po poprawce test granic ponownie ok); clippy --features gpu3d --lib --tests -D warnings -A clippy::incompatible_msrv rc=0; fmt --check scene.rs OK; git diff --check OK.
- engine bridge_contract: nie dotyczy (DTO bez zmian).
BLOKADY: brak.
UWAGI: (1) .github/workflows/rust-renderer.yml (WEB_COMPARE_SCENES) poza allowlistą — scena „borders” nie jest jeszcze w CI; do dopisania przez orkiestratora/osobny temat. (2) Brak cache podpisu territoryBorderSignature (web, optymalizacja) — siatka liczona przy każdej ramce MapScene, jak dotychczasowe overlays. (3) Strefy kulturowe/religijne (przełączniki UI) nie wpięte w okno — web domyślnie wyłączone.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
