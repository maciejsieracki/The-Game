STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-PICK-TEREN-20261222
GOAL: pick heksa w oknie 3D przez przecięcie promienia z geometrią terenu (siatki jak render, struktura przyspieszająca 168x120) jak web terrainPickMeshes; cache markerów oblężenia.

## Web (pin 07d2fbd72, git show/grep)
- `gra/src/input/picker.ts:175-250 pixelToHex`: raycaster.intersectObjects(terrainPickMeshes) → trafienie w instancję z normalną y>0.5 = jej heks; bok: heks z punktu == heks instancji, inaczej pierwszy taki jako fallback; potem pierwszy widoczny hit; bez trafień płaszczyzna y=0 → topYAt → płaszczyzna y=top.
- `gra/src/render/scene.ts:3682-3695`: terrainPickMeshes = pryzmy bazowe + bryły gór/wzgórz (goraInst, wzgorzeInst); `resolveTerrainPick` (:3092) instancja → heks.
- Priorytet jednostka→teren (`main.ts pickMapTarget`, `units.ts pickUnitIdAt`) już jest w `pick::ray_to_unit`; tu tylko teren.

## PRZED
- Okno (gałąź tematu, baza 5291b9c5e) nie ma picka kursora; ZAZNACZENIE-B (664e9e08e, poza bazą) robi `hex_at` = `ray_to_hex(&ray, &[], topYAt)` — płaszczyzna + topYAt bez siatek.
- Pomiar tej metody na zboczach (tabela w pick-zbocza-i-czas.md): 10/120 promieni na zbocza wzgórz/gór daje inny heks niż geometria webu (najczęściej heks ZA wzgórzem, np. (2,4)→(2,3), (87,15)→(88,14)).
- Pick siatkowy brute-force (dotychczasowy `ray_to_hex` z meshami): 0,78 ms/promień release na 168x120 (25565 instancji) — na granicy 1 ms, w debug kilkadziesiąt ms.
- Markery oblężenia: `city_alert_batches` co klatkę wykonywał `scene_batches` + `export_gpu` każdego markera.

## ZMIANY
- `rust-port/renderer/src/pick/accel.rs` (nowy): `TerrainPickIndex` — siatka x/z (komórka 2·HEX_R) po sferach otaczających instancji liczonych jak `Mesh.raycast`; DDA 2D po odcinku promienia w pasie y; kandydaci sortowani do kolejności (mesh, instancja) i raycastowani tym samym `raycast_mesh`; `ray_to_hex_indexed` = te same reguły `pixelToHex`. Wynik identyczny z brute-force (dowód poniżej), instancje z ZERO_MATRIX pominięte (zdegenerowane).
- `pick/mod.rs`: reguły trafień i fallback płaszczyzny wydzielone (`pick_from_terrain_hits`, `plane_fallback`) — wspólne dla obu ścieżek, `ray_to_hex` bez zmian zachowania (pick_golden zielone).
- `pick/raycast.rs`: `raycast_mesh` pub(crate). `pick/terrain.rs`: `TerrainPickScene::from_parts`.
- `view/frame.rs`: `MapScene::terrain_pick_scene(solids_visible)` — lista picka z WARSTW RENDERU (pryzmy z macierzami setFog, bryły gora/wzgorze z geometrii reliefu, ukryte mgłą → ZERO_MATRIX jak applyTerrainFog), topYAt z MapUnitRenderer; `applied_frames()` (licznik apply) jako klucz cache.
- `gpu/siege_cache.rs` (nowy): `SiegeBatchCache` — batche statyczne + export markerów przebudowywane tylko przy zmianie `SiegeMarkerRenderer` (PartialEq); per klatka tylko billboardy sprite'ów (zależą od kamery).
- `src-tauri/src/gpu3d/scene.rs` (minimalnie, bez runtime.rs): `SessionScene::pick_hex(camera, rect, x, y)` z cache (scena picka + indeks, klucz applied_frames); `city_alert_batches` używa `SiegeBatchCache`; `siege_rebuilds()`; 1 nowy test + rozszerzenie testu oblężenia. Wpięcie do pętli okna: po integracji ZAZNACZENIE-B zamienić w runtime.rs wywołanie `hex_at(...)` na `pick_hex(...)` (ta sama sygnatura) — nie ruszałem runtime.rs, bo ZAZNACZENIE-B r2 zmienia go równolegle.
- `rust-port/renderer/tests/pick_terrain_accel.rs` (nowy), `runs/<ID>/pick-zbocza-i-czas.md`.

## PO (DOWÓD)
- Równoważność grid == web brute-force: 2×3780 promieni na mapie 168x120 (bez mgły 28343 instancji, z mgłą 25565), 0 różnic; śr. kandydatów 13,8 / 12,5 (zamiast ~25–28 tys.).
- Zbocza: 120 promieni (24 heksy wzgórz/gór × 5 celów) — pick siatkowy == web 120/120, trafia celowany heks 120/120; płaszczyzna+topYAt myli się w 10/120. Tabela: `pick-zbocza-i-czas.md`.
- Czas (release, 5040 promieni, 168x120 z mgłą): budowa indeksu 2,9 ms (raz na klatkę stanu), pick śr. 0,0022 ms, p99 0,0059 ms, max 0,026 ms; brute-force 0,78 ms. Test `pick_timing_168x120` (#[ignore], asercja śr. i p99 < 1 ms).
- Okno: `window_pick_hex_uses_terrain_meshes` (sesja 168x120 po FoundFirstCity): kursor w środku ekranu na widocznym wzgórzu/górze → ten heks; siatka 32x20 punktów okna `pick_hex` == web pick po tej samej scenie.
- Cache oblężenia: w `window_draws_revolt_and_siege_icons_over_the_city` po wstrzyknięciu oblężenia 3 kolejne klatki (2 kamery) → `siege_rebuilds()` bez zmian (0 przebudów bez zmiany stanu).

ZMIANY/COMMIT: 7cffc08bc3956d8b3d5f49a878b644378b2a33e5 na claude-wip/r3d-pick (11 plików: renderer/src pick/accel.rs, pick/mod.rs, pick/raycast.rs, pick/terrain.rs, view/frame.rs, gpu.rs, gpu/siege_cache.rs; renderer/tests/pick_terrain_accel.rs; src-tauri/src/gpu3d/scene.rs; runs/<ID>/10-operator-r1.md, pick-zbocza-i-czas.md)
TESTY:
- renderer `cargo test` (bez gpu) + `cargo test --features gpu`: 230 binarek wyników, 1698 passed, 0 failed.
- renderer `cargo clippy --all-targets -- -D warnings` z/bez `--features gpu`: czysto. `cargo fmt --check`: OK.
- src-tauri `cargo test --features gpu3d --lib`: 78 passed, 0 failed, 1 ignored. `cargo clippy --features gpu3d --lib --tests -- -D warnings -A clippy::incompatible_msrv`: czysto. fmt OK.
- `git diff --check`: OK. CARGO_TARGET_DIR prywatny (worktree/.target), usunięty.
BLOKADY: brak. Uwaga: hideDecorAtHex (bryły na heksach miast/cudów) nie jest odzwierciedlone — okno ich też nie ukrywa w rysowaniu (spójne z renderem, różnica vs web pozostaje poza zakresem).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator; po integracji ZAZNACZENIE-B — jednolinijkowa zamiana hex_at → pick_hex w runtime.rs (orkiestrator/kolejna runda).
DEPLOY/PUSH: NIE WYKONANO
