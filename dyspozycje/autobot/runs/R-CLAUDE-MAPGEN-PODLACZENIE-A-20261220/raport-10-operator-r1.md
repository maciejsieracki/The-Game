STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-MAPGEN-PODLACZENIE-A-20261220
GOAL: sesja z CreateSession ma mapę z przeniesionego `generate_map` (wymiary i typ świata jak web, ten sam seed = ta sama mapa), zamiast placeholdera LCG.
ZMIANY/COMMIT: 6af38593c4394c82f3e3e08f68aa58fba823e147 (worktree /tmp/claude-0/s/652261097068/op-g-wt, gałąź claude-wip/mapgen-a, baza c1038bf29). Bez push/merge/PR. Pliki:
- NOWY rust-port/engine/src/domain/playable_map_gen.rs (+1 linia w domain/mod.rs)
- rust-port/engine/src/domain/playable.rs: `PlayableGame::new` woła `generate_session_map`; usunięte `build_map`, `map_dimensions`, `next_seed`, stałe START_X/START_Y/MOVE_TARGET_X; dodane `new_with_session_map`, `new_with_fixture_map`
- rust-port/engine/src/bridge.rs: `CivEngineAdapter::with_fixture_map()` + flaga `fixture_map` (domyślnie false = ścieżka produkcyjna bez zmian)
- NOWY rust-port/engine/tests/playable_map_generation.rs (8 testów + 1 ignorowany pomiar)
- przepięte na fixture testy: engine/tests/{p4_1h_move_model, p4_364_bridge_layers, p4_364_fog_save, p4_364_render_frame, p4_371_reselect, p4_save_load_bridge, p6_unit_replace_l3_state, playable_slice, bridge_contract}.rs; client/tests/{advance_turn_cpu_snapshot, engine_bridge_renderer, save_load_client, siege_battle_client}.rs
Nie ruszone: gra/, src-tauri/, renderer/, Cargo.toml/Cargo.lock (niezatwierdzony engine/Cargo.lock wygenerował cargo — NIE w commicie), DTO/BridgeResponse (bez zmian pól).

## 1. Odczyt web (pin 07d2fbd72)
- Start nowej gry z kreatora: `gra/src/main.ts:44941-44965` (`doStartGame`): `rozmiar = rozmiarFromMenuLabel(_menuMapSize)`; `newSeed = params.seed > 0 ? params.seed : Math.floor(Math.random()*1e9)` (:44942); `generujSwiatAsync(newSeed, rozmiar, _menuTypSwiata, genOpts, progress)` (:44956).
- `generujSwiatAsync` -> worker `genWorker.ts:34` -> `generujSwiat` (`gra/src/map/generator.ts:837-851`): `[w,h] = ROZMIAR_DIMS[rozmiar]` (:846), `generateMap(w,h,effectiveSeed,typ,genOpts,...)` (:848); seed 0/undefined = losowy z Date.now (:844).
- `ROZMIAR_DIMS = mapGenRozmiarDims()` (`generator.ts:786`, `data/map-gen-params-loader.ts:211`, dane `map-gen-params.json generator.rozmiar_dims`): malenki 76x52, maly 108x74, standardowy 168x120, duzy 240x168, ogromny 336x238, superogromny 672x476. Etykiety menu: `generator.ts:789-796`; `rozmiarFromMenuLabel` `:806-815` (brak dopasowania = standardowy).
- Domyślny typ świata: `generujSwiat(..., typ = 'kontynenty')` (:839). genOpts istotne dla mapy w webie: worldDensity, mapSizeMenuLabel, landFraction (landFractionPercent/100), difficulty, civTypesCount, cityStatesCount, villageRewardsEnabled (main.ts:44956-44963). Port Rust: `generate_map(width,height,seed,world_type)` nie przyjmuje genOpts -> luka (patrz BLOKADY/NOTATKI).
- Rust: wymiary z istniejącego portu `mapgen::params::menu_label_to_dims` (ten sam JSON). Seed 0 -> 42 (`StartGameParams::normalized` i `generate_map`); web przy seed 0 losuje (Date.now) — świadoma różnica deterministyczności po stronie Rust (istniejąca normalizacja, nie zmieniona).

## 2. Co zrobiono
- `generate_session_map(map_size, world_type_id, seed)`: wymiary jak web, `world_type_of` (kontynenty/pangea/wyspy/ziemia; nieznany = kontynenty jak domyślny web), `generate_map`, rzutowanie na `PlayableMap`.
- Rzutowanie terenu (STRATNE, kontrakt DTO bez zmian; `PlayableTerrain` ma 4 warianty): Sea/ShallowSea->Water; ląd z flagą lasu->Forest; Hills->Hills; Mountains->Hills (LUKA); Grassland/Plains/Desert/Polar->Plains (LUKA).
- Pozycja startowa: PLACEHOLDER (web `findBestPlayerStartHex`/`startPositions` nieprzeniesione: `mapgen/starts.rs` to pusty szkielet): stolica = przejezdny heks najbliższy środka mapy mający przejezdnego sąsiada; jednostka = pierwszy taki sąsiad wg HEX_DIRECTIONS. Deterministyczne.
- `build_map`/`map_dimensions` USUNIĘTE z produkcji; ich dokładna logika (LCG, dolina równin y==1, woda (0,0),(0,1), wymiary 8x5/6x4/10x6...) żyje wyłącznie jako jawny fixture testowy `fixture_session_map` (uzasadnienie: dziesiątki testów ruchu/mgły/zapisu/barbarzyńców sprawdzają logikę na małej, znanej siatce; fixture zachowuje ich pierwotny sens bez zmiany asercji).

## 3. Testy
PRZED (HEAD c1038bf29, `cargo test -p civ-engine --no-fail-fast`): przebieg przerwany limitem czasu narzędzia po 143 binariach (p6_8d_gold_deficit i dalej niezmierzone): 1508 passed / 24 failed — te 24 PRE-ISTNIEJĄCE: bridge_contract 1 (`tauri_shell_wires_..`: brak `generate_handler![engine_command]`), p4_364_render_frame 11, p4_371_reselect 1, p4_save_load_bridge 11 (`sessionGeneration is required`) — potwierdzone ponownie na HEAD przez stash. Klient (HEAD): advance_turn_cpu_snapshot 5/1, engine_bridge_renderer 6/26, save_load_client 5/7, siege_battle_client 5/34 (= 68 pre-istniejących porażek, `sessionGeneration is required`), empty_map_frame_rejection 1/0.
PO (commit 6af38593c, pełny `cargo test -p civ-engine --no-fail-fast`): 566 wyników binariów, 4474 passed / 24 failed / 2 ignored — TE SAME 24 co przed (identyczne 4 binaria i nazwy). Dodatkowo `p6_k5loop_wiring_a_pin` (19 passed, ~805 s; test bez PlayableGame/mapy) w ostatnim biegu dostał SIGTERM z zewnątrz (współdzielony CARGO_TARGET_DIR z innymi sesjami), a w wcześniejszym pełnym biegu po zmianie przeszedł 19/19 -> razem 4493 passed / 24 pre-istniejących failed. Klient PO: identycznie jak przed (5/1, 6/26, 5/7, 5/34, 1/0).
Wniosek: ZERO nowych porażek. UWAGA: 24+68 pre-istniejących porażek `sessionGeneration` maskują część asercji o mapie w render_frame/save_load/client (po naprawie tego błędu mogą wyjść dalsze zależności od siatki — przepięłam je na fixture prewencyjnie, ale nie zweryfikowane aż do końca asercji).
cargo fmt: pliki nowe/zmienione przeze mnie czyste (`rustfmt --check`); repo ma szeroki pre-istniejący dryf fmt (barbarians.rs, bridge.rs:550.. itd., nie ruszałem). clippy `--all-targets`: 0 ostrzeżeń w moich liniach; pre-istniejące: barbarians.rs:578 (too_many_arguments, łamie `-D warnings` dla całego crate), bridge_contract.rs:825 (err().expect()).
Nowe testy (`engine/tests/playable_map_generation.rs`): wymiary per rozmiar menu = web ROZMIAR_DIMS (6 etykiet + domyślny); sesja = wymiary i teren z generatora (porównanie heks po heksie); determinizm seed->sesja i inny seed = inna mapa; seed 0 = 42; typ świata trafia do generatora; rzutowanie terenu; start na przejezdnym lądzie i sąsiedztwo; czystość planu.
Zmienione istniejące testy (wszystkie: konstruktor `PlayableGame::new(..)` -> `new_with_fixture_map(..)` lub `CivEngineAdapter::default()` -> `with_fixture_map()`; asercje NIE zmienione, żaden test nie usunięty):
- p4_1h_move_model (ruch do (3,1), MarchNoRoute na mapie generatora), p4_364_bridge_layers, p4_364_fog_save (ruch (3,1)), p4_364_render_frame (mapa scenariusza 8x5, stolica (1,1)), p4_371_reselect, p4_save_load_bridge (ruch/zapis na (3,1), (6,4)), p6_unit_replace_l3_state (fixture JSON zapisu z pozycją jednostki (3,1)), playable_slice (ruch, wymiary „Mały" 6x4): wszystkie zakładają stałą siatkę/pozycje startowe 8x5.
- bridge_contract::real_engine_adapter_maps_domain_state_and_rejections: adapter z fixture (asercja map.width == 8 zachowana).
- playable_slice::create_session_is_deterministic_and_contains_playable_entities: ZMIANA ASERCJI (to test ścieżki produkcyjnej): 8x5 -> 168x120 (web Standardowy), użyty `PlayableGame::new`; reszta jak była.
- client/tests/* (4 pliki): prewencyjne przepięcie na fixture (wyniki identyczne jak przed).

## 4. Pomiar wydajności (dev/test profile, maszyna współdzielona, load avg 7-9; `cargo test --test playable_map_generation -- --ignored --nocapture pomiar`; plik pomiar-dev.txt)
| rozmiar | wymiary | heksów | CreateSession | stan JSON (odp. CreateSession) | render_map JSON | ramka (render_frame) JSON |
|---|---|---|---|---|---|---|
| Malenki | 76x52 | 3952 | 17 ms | 253 535 B | 270 222 B (14 ms) | 698 506 B (44 ms) |
| Mały | 108x74 | 7992 | 25 ms | 511 809 B | 548 151 B (27 ms) | 1 409 313 B (59 ms) |
| Standardowy | 168x120 | 20160 | 79 ms | 1 299 288 B | 1 395 162 B (72 ms) | 3 549 971 B (149 ms) |
| Duży | 240x168 | 40320 | 137 ms | 2 615 316 B | 2 809 470 B (146 ms) | 7 096 911 B (352 ms) |
| Ogromny | 336x238 | 79968 | 303 ms | 5 211 539 B | 5 598 708 B (287 ms) | 14 072 413 B (585 ms) |
| Super Huge | 672x476 | 319872 | 2115 ms | 20 964 206 B | 22 524 244 B (1458 ms) | 56 279 048 B (2586 ms) |
`render_session` = render_map + render_frame w jednej odpowiedzi IPC, więc np. Standardowy ≈ 4,9 MB JSON, Ogromny ≈ 19,7 MB, Super Huge ≈ 78,8 MB. Czasy to serializacja po stronie Rust (bez IPC/parsowania w WebView). Wejście dla części B: render SVG 20160+ heksów (domyślny Standardowy; poprzednio 40) wymaga innej strategii niż rysowanie wszystkich heksów jako SVG; ramka ma ~176 B/heks. NIE_ZMIERZONO: profil release, czas IPC/parse w WebView, pamięć.

BLOKADY: brak blokujących. Luki wzgledem webu (zapisane, nie zgadywane): (a) genOpts (landFraction, worldDensity, difficulty, civTypesCount, cityStatesCount, villageRewardsEnabled) nie wpływają na `generate_map` w porcie — nie przyjmuje ich; (b) rzeki/wioski/złoża nie trafiają do stanu sesji (brak pól w `PlayableMap`; generator zwraca tylko bool `river` bez topologii); (c) góry/pustynia/łąka/polarny rzutowane na 4 tereny; (d) placeholder pozycji startowej zamiast `findBestPlayerStartHex`; (e) seed 0: web losuje, port normalizuje do 42; (f) pre-istniejące porażki `sessionGeneration` (92 testy) i tauri_shell — poza zakresem. Domyślny `PlayableGame::new(default)` generuje teraz 168x120 (używane m.in. przez `CivEngineAdapter::default()`): każdy test/konsument z domyślnym adapterem płaci ~80 ms.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (SONNET); część B (render dużej mapy w froncie) po integracji A — decyzja strategii rysowania 20k+ heksów.
DEPLOY/PUSH: NIE WYKONANO
