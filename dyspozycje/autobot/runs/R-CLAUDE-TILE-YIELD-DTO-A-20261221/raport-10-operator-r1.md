STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-TILE-YIELD-DTO-A-20261221
GOAL: DTO plonów kafla (jedna funkcja ekonomii, bez duplikacji wzorów), Moc pola jak web, CityViewDto.name, kontrakt camelCase; bez frontu (B).
ZMIANY/COMMIT: patrz commit na gałęzi claude-wip/tile-yield-a (SHA w odpowiedzi zwrotnej). Pliki:
- view-model/src/tile_yield.rs (NOWY): HexYieldDto, HexYieldValuesDto (food/labor/tax/wood/stone/clay/ore/ironOre), HexYieldPartDto (+Kind), HexYieldDeltaDto, HexResourceProductionDto; lib.rs eksport; validate.rs validate_hex_yield.
- view-model/src/owners.rs: CityViewDto.name (String, klucz wymagany jak reszta, test json_strict).
- engine/src/domain/tile_yield_view.rs (NOWY): tile_yield_view(state, hex, viewer) -> HexYieldDto. Sumy z hex_tile_yield -> tile_yield_full (ta sama funkcja co ekonomia miast, turn_economy_loop.rs:405), bonusy ulepszeń z improvement_bonus_for_key_era, produkcja surowców z territory_resource_yield_for_improvement, era = era widza (web currentEra: player.era, main.ts:6816).
- engine/src/domain/city_view.rs: name: city.name.clone(). mod.rs (moduł), render_frame.rs build_terrain -> pub(crate), turn_economy_territory.rs terrain_web_key -> pub(crate) (tylko widoczność).
- engine/tests/tile_yield_view.rs (NOWY, 7 testów), view-model/tests/hex_yield_dto.rs (NOWY, 4 testy), view_city_pin_vectors.rs (name = nazwa miasta z wejścia wektora; klucz name wyłączony z porównania kluczy pinu), json_keys.rs, tests/common/mod.rs.
- renderer/tests/* (6 plików): wyłącznie dopisane `name: String::new()` w literałach CityViewDto (wymuszone kompilacją; brak zmian w kodzie renderera).
MOC POLA: nie wymaga nowego kodu. W webie to wartość PER JEDNOSTKA (fieldPower, hexContextTooltip.ts:827-857), a most już ją serwuje: EngineCommand::GetFieldPower -> BridgeResponse.fieldPower (R-CLAUDE-FIELD-POWER-DTO-A1, bridge.rs field_power_for_units). Panel kafla ma ją brać stamtąd po id jednostek na heksie. Znana luka z A1 (bonusy budynków w *Effective) pozostaje.
TESTY:
- PRZED (stan bazowy 4e1f2487f): NIE_ZMIERZONO osobno (zmiany dopiero po lekturze; baza = znany błąd bridge_contract.rs:1520 wg dispatchu).
- PO: nowe tile_yield_view 7/7 OK; view-model 127 passed, 0 failed (w tym json_strict/json_keys z nowym kluczem name); view_city_pin_vectors 12/12 OK; engine cargo test --no-fail-fast (CARGO_TARGET_DIR=/tmp/claude-0/s/652261097068/tileyield-target): 276 binariów przebiegu, 2570 passed, 1 failed = tauri_shell_wires_the_same_command_and_event_contract (bridge_contract.rs:1520, ZNANY, naprawiany równolegle); przebieg przerwany limitem czasu w p6_m05a_masses (NIE_ZMIERZONO dla ~312 binariów alfabetycznie po nim, głównie mapgen/wojna/oblężenie, bez styku ze zmianą); dodatkowo celowany przebieg 40 binariów po nim (pm_displayname, sesja_ai, tura_ai, stan_ulepszenia, playable_*, save_load, state_dto, view_overlays_*, zapis, ekonomia, itd.): 332 passed, 0 failed.
- cargo fmt --check (engine, view-model) OK; clippy --all-targets -D warnings: engine OK, view-model OK (toolchain lokalny 1.97.0, NIE 1.100.1); renderer cargo check --tests OK; git diff --check OK.
- Wektory plonów (ręcznie z terrain-yields.json/terrain-improvements.json = pin, era Kamień): Równina 2/2/1 drewno5 kamień2; Wzgórza 1/3/0 5/5/5; Las (Równina+las) 1/5/3 drewno20; Morze 2/0/2; Równina+farma 5/5/4; Wzgórza+kamieniolom 1/4/2 kamień10; Równina+tartak 2/5/4; era Brąz: farma 6/6/5; produkcja kamieniolomu 50 kamień/t. Dodatkowo test równości z hex_tile_yield dla 3 epok.
BLOKADY / UWAGI:
1. BRAK komendy mostu GetTileYield: dodanie wariantu EngineCommand wymusza zmianę tests/bridge_contract.rs (wyczerpujący match command_index, COMMAND_KINDS, every_command), który dispatch zabrania ruszać (równoległy CI-BRIDGE-CONTRACT-A). Dostarczono DTO + funkcję silnika; podpięcie do mostu = ~25 linii w bridge.rs (zapytanie GetTileYield{q,r} -> BridgeResponse.tileYield, wzorzec 1:1 jak GetFieldPower z 9c285acbe) + 3 wpisy w bridge_contract.rs. Proponuję krok A2 PO integracji CI-BRIDGE-CONTRACT-A (decyzja orkiestratora). Bez tego front (B) nie ma kanału do HexYieldDto; nazwa miasta (CityViewDto.name) jest już dostępna przez render frame.
2. Stan sesji nie ma rzek ani złóż (MAPGEN-D2) ani 8 terenów (MAPGEN-E1): river/zloze zawsze puste, część "rzeka" w rozbiciu wchodzi dopiero po D2; Woda mapowana na Ocean jak build_terrain w render_frame.
3. Web ma w hexContextTooltip.ts:110-111 stałe RIVER_BONUS/FOREST_BONUS niezgodne z danymi (las: handel -1, drewno 3; dane: handel +2, drewno 15). Port bierze wiersze modyfikatorów z terrain-yields.json (jak suma plonów); rozbicie sumuje się do sumy. Ewentualna rozbieżność w wyświetlaniu weba (rozbicie nie sumuje się tam) to błąd weba, osobny temat R-WEB.
4. Web yieldParts oznacza ulepszenia zawsze jako "postawione" (builtSet = to samo co keys) - nie przenoszono rozróżnienia. hexWorkedForMagazyn (adnotacja "przy 👤") wymaga mapy obrabianych heksów - poza zakresem A.
5. Do sparse-checkout worktree dodano src-tauri/src (bridge_contract.rs include_str! lib.rs); brak wpływu na commit.
6. Poza allowlistą (wymuszone kompilacją, mechaniczne): 6 plików renderer/tests, view-model/src+tests (DTO żyją w view-model).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator; potem decyzja o TILE-YIELD-DTO-A2 (komenda GetTileYield po CI-BRIDGE-CONTRACT-A) i B (front: panel kafla bierze plony/Moc pola/nazwę).
DEPLOY/PUSH: NIE WYKONANO
