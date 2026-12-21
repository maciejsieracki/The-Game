# R-CLAUDE-SESJA-AI-C-ROZPOZNANIE-20261221 — rozpoznanie (tylko odczyt) · runda 1/5

Pin weba: `07d2fbd72` (`git show`). Port: worktree na `a5c606524` (`rust-port/engine`). Kod testowy nie został zacommitowany (usunięty z worktree).

## 0. Wnioski w pigułce

1. **Web nie ma rekordów graczy AI/PM.** `GameState.players: Player[]` (`gra/src/types/game-state.ts:80`, `types/player.ts:75-100`: id, typCywilizacji, skarbiec, nauka, kultura, isAI, isAlive) to typ silnika; w `main.ts` używany tylko przez atrapy `{ownerId, typCywilizacji} as unknown as Player` (main.ts:22998-22999, 24437-24438, 41322-41323). W żywej grze AI i miasta-państwa to **niejawny rejestr map per ownerId**: `aiOwnerCivMap` (main.ts:9429), `ownerDisplayName` (:9431), `simplifiedDiplomacyOwners`/`typCityCopyOwners`/`foreignTypeOwners`/`clusterCapitalOwnerIds`, epoki (`ownerEraByOwner`, `ownerStartEraByOwner`), `aiResearchDone`, `aiSkarbiecByOwner` (:10260, odczyt `?? 0` :10238), a „czy to AI" = `isAiOwner(seats, id)` = nie człowiek, nie barbarzyńca, nie rebeliant (`game/human-owners.ts:47-52`). Zatem „AI jako pełni gracze w `state.players`" **nie jest parytetem 1:1, tylko decyzją techniczną portu** (zasada 9: decyzja orkiestratora, wpis do `REJESTR-RUST.md`; pytanie ABC niepotrzebne).
2. **`UnknownOwner` w `advance_turn` występuje naprawdę — ZMIERZONE** (sekcja 3): po `found_first_city` każda próba `advance_turn` zwraca `WarTurn("war inputs: wlasciciel 2 bez wpisu w players")`, tura zostaje 1, dla 3/3 przebadanych ziaren.
3. **Wystarczy dopisać AI do `state.players`**: po dopisaniu wszystkich wpisów `start_plan.ai_owners` (35 graczy, realne `civ_id`) `advance_turn` przechodzi 5 tur z rzędu, ~15-21 ms/turę (debug), dla ziaren 11 i 42 (sekcja 3).
4. `canFoundCity` **z limitami już istnieje w porcie** (`domain/state.rs:3066`, używany przez `render_frame.rs:1242-1320`); `first_city.rs::check_can_found` (:~157) jest jego okrojoną kopią (bez limitu miast i terytorium) — do sprowadzenia do jednego źródła.

## 1. Web (pin) — struktura AI/PM i założenie pierwszego miasta

| Fakt | Źródło (pin) |
|---|---|
| Rejestr AI z planu klastra: `aiOwnerCivMap.set`, `setupAiOwnerEpoch(oid, epoka)`, `ownerDisplayName.set`, `simplifiedDiplomacyOwners/foreignTypeOwners/typCityCopyOwners.add` | `main.ts:10932-10943` (`applyClusterStartPlan`) |
| Epoka AI: `initOwnerEra` + badania wcześniejszych epok → `aiResearchDone` + `syncOwnerEraFromResearch` | `main.ts:2582-2588` (`setupAiOwnerEpoch`), `:2590-2594` (`initAllAiOwnersForNewGame`), wołane `:45185` |
| Lista AI na mapie = miasta ∪ jednostki ∪ klucze `aiOwnerCivMap` (filtr `isAiOwner`) | `main.ts:2541-2548` (`allAiOwnerIdsOnMap`) |
| Naprawa rejestru legacy (brak wpisu w `aiOwnerCivMap`) | `main.ts:2597-2621` (`repairAiRosterFromMap`) |
| Rywale tego samego typu (PM gracza): `aiOwnerCivMap.set`, `setupAiOwnerEpoch`, `ownerDisplayName.set(ownerId, nazwa)`, `simplifiedDiplomacyOwners.add`, profil `kopia_typu_obronna` → `typCityCopyOwners` | `main.ts:11128-11140` |
| PM obcych klastrów: `ownerDisplayName.set(sc.ownerId, c.name)` | `main.ts:11342` |
| Etykieta właściciela: `ownerDiploLabel` (cache → nazwa miasta z mapy → nazwa cywilizacji → pula nazw PM) | `main.ts:10504-10535`, `:2560-2577` |
| Jednostka startowa: `grantStartingScout` — tylko człowiek lub major AI ze `clusterCapitalOwnerIds`; PM/kopie nie dostają; idempotentny po `typeId === 'Zwiadowca'` | `main.ts:11241-11251`, stała `:9610` |
| `grantPlayerStartUnits` = Zwiadowca + `playerStartUnitCount(trudnosc)` Wojowników; tylko przy pierwszym mieście fotela | `main.ts:11227-11233`, `:16499` |
| Bonusy trudności stolicy major AI: jednostki + miasta (`planMajorAiDifficultyStartBonuses`), guard `difficultyBonusGrantedOwners` | `main.ts:11253-11300` |
| `spawnDifficultyBonusUnit`: ruch = `Ruch` z definicji × tempo świata gracza, limit stosu | `main.ts:11195-11217` |
| `tryFoundPlayerCityAt`: `canFoundPlayerCityAt` → koszt Pracy/ludności → `foundCityAt` → `seedCityOwnerDefaults` → `grantPlayerStartUnits` (tylko 1. miasto) → `spawnPendingSameTypeRivals` → `spawnPendingForeignClusters` | `main.ts:16451-16530` |
| `canFoundPlayerCityAt`: `canFoundCity` z `ownerId: ME()`, `ownerEra: player.era ?? 1`, `gameConfig.cityLimitBase = _menuCityLimitBase`, potem `validateFirstPlayerCityPlacement` | `main.ts:12923-12943`; `_menuCityLimitBase` z `params.advanced.cityLimitBase ?? 10` `:44445` |
| `canFoundCity`: poza mapą / morze / góry / `minDist` (3 dla PM lub zakładającego PM, inaczej `MIN_CITY_DISTANCE`) / `withinTerritory` / limit `base + (era-1)*5` (liczą się tylko miasta z `countsTowardCityFoundingLimit`) | `game/cities.ts:1262-1332`, `:1122-1124` |
| Dane domyślne właściciela (polityka ulepszeń, fokus, profil budowy) tworzone przy pierwszym mieście właściciela | `main.ts:6318-6348` (`seedCityOwnerDefaults`) |

Czego web **nie ma**: skarbiec AI nie jest inicjalizowany przy starcie (`aiSkarbiecByOwner.get(id) ?? 0`, main.ts:10238, 20047, 22642) — w porcie brak wpisu = „producent nieobecny", nie zero (`playable.rs:560-566`); zob. ryzyko R3.

## 2. Port — stan obecny (po SESJA-AI-B)

- `PlayablePlayer {id, name, civilization, is_human}` — `playable.rs:377-382`; `PlayableState.players` — `:620`; `PlayableGame::new` wstawia tylko człowieka (`:1495-1500`, `from_params_and_plan`).
- AI tylko w `start_plan.ai_owners: Vec<PlayableAiOwner{owner_id, civ_id, display_name}>` — `playable.rs:752-757`, `:789-870` (`from_cluster_plan`). Dopisywanie PM po założeniu: `first_city.rs:306-322` (`register_ai_owner`, wołane z `:373`); obce klastry są w planie od początku.
- `found_first_city` — `first_city.rs:92-148` (stolica, `grant_player_start_units` :289-294, `spawn_pending_same_type_rivals`, `spawn_pending_foreign_clusters` :426, bonusy trudności stolic major AI `:~520-585`, `grant_starting_scout` :273-285).
- Jednostki: `PlayableUnitKind` ma tylko `Warrior` (`playable.rs:410-413`), typ właściwy w `economy.units[id].type_id` (`first_city.rs:262-269`). Zwiadowca działa już tym trybem (test `p6_sesja_ai_b.rs`, 18/18 wg FC) — „wariant Zwiadowcy" nie wymaga zmiany w SESJA-AI-C; osobne `PlayableUnitKind` (Osadnik/Zwiadowca) potrzebne dopiero dla TURA-AI-A (egzekutor założenia miasta).
- Gdzie `state.players` jest czytany (wpływ dopisania AI): `turn_war_inputs.rs:198-205` (`all_owner_ids` = players ∪ właściciele miast), `:321`, `:398`, `:519-545` (`pair_params_for` → `UnknownOwner`), `:736-746`, `:812`; `turn_war_pipeline.rs:188-222` (`from_playable`: `ai_start_owner_ids` = gracze `!is_human`, fakty właścicieli); `turn_war_epoch.rs:118-132` (AI → jawny fallback epoki startowej); `turn_war_dipl_steps.rs:1065-1075`; `war_world_view.rs:93-103`; `city_view.rs:280-289` i `:473-484` (`UnknownOwner` także tu — każdy właściciel miasta musi być w `players`); `overlays_view.rs:396-405` (fotele = `is_human`); `render_frame.rs:925`, `:1424`; `dto_bridge.rs:405`; `siege_battle_adapter_playable.rs:86`, `:148`; `siege_battle_apply.rs:862`, `:1052`; `city_capture_apply.rs:1056`, `:1111`; `playable_movement.rs:535`; `playable.rs:1001`, `:1907`, `:2324-2336` (DTO `civilizations`: nazwa = `player.name`, a bez wpisu `"owner-{id}"` — to źródło „Miasto-państwo <id>"/„gracz o id N" w froncie).
- Most: `bridge.rs:1440-1470` (`add_player` testowy, `civilization = "player-{id}"`), `FoundFirstCity` `bridge.rs:74, 1311, 1496`.
- Front: `src-tauri/frontend-v2/src/ui/rivalsPanel.ts:63-86` czyta `startPlan.aiOwners[].displayName`; fallback „Miasto-państwo N" (:78) dotyczy PM z `simplifiedDiplomacyOwners`/`pendingSameTypeRivalOwnerIds` jeszcze niezarejestrowanych w `aiOwners` (przed założeniem pierwszego miasta). `CityViewDto` (`view-model/src/owners.rs:166-189`) nie ma pola nazwy; `CityDto` (z `playable.rs:2349`) ma.
- Sejw: `PlayableState` serializuje `players` bez `skip`; zapis sprzed zmiany ma 1 gracza → po wczytaniu sesji z założonym miastem AI byłby `UnknownOwner` (migracja potrzebna — pkt 4).

## 3. Pomiary (ZMIERZONE, `cargo test`, tymczasowe testy usunięte)

Env: `CARGO_TARGET_DIR=/tmp/claude-0/s/652261097068/civ3-target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0`, domyślne `StartGameParams` poza ziarnem/trudnością.

**P1 — stan obecny (`PlayableGame::new` → `found_first_city(None)` → `advance_turn`)**

| ziarno / trudność | AI w planie przed / po założeniu | właściciele miast po | `state.players` | `advance_turn` |
|---|---|---|---|---|
| 11 / Normalny | 28 / 34 | {1..35} | [1] | **Err(WarTurn("war inputs: wlasciciel 2 bez wpisu w players"))**, tura = 1 |
| 7 / Łatwy | 28 / 34 | {1..35} | [1] | **identyczny błąd**, tura = 1 |
| 42 / Trudny | 28 / 34 | 31 właścicieli | [1] | **identyczny błąd**, tura = 1 |

Przed założeniem pierwszego miasta (0 miast) `advance_turn` = `Ok(())` dla wszystkich trzech (blokada ujawnia się dopiero po spawnie AI). Plan ziarna 11: majorzy (`cluster_capital_owner_ids`) = {2, 9, 16, 23}; `simplified_diplomacy_owners` = {30..35}; `typ_city_copy_owners` = 30 właścicieli (3..8, 10..15, 17..22, 24..35).

**P2 — po dopisaniu wszystkich `ai_owners` do `state.players`** (wersja z realnym `civ_id`, test wewnątrz crate; `civilization = civ_id`, `name = display_name`, `is_human=false`):

| ziarno / trudność | graczy | 5 kolejnych `advance_turn` | czas/turę (debug) |
|---|---|---|---|
| 11 / Normalny | 35 | Ok ×5 (tury 2→6) | 20,9 / 15,9 / 15,8 / 15,6 / 15,6 ms |
| 42 / Trudny | 35 | Ok ×5 (tury 2→6) | 15,1 / 15,3 / 14,7 / 14,9 / 14,5 ms |

Wariant pośredni (`add_player` z `civilization = "player-N"`): 3 tury Ok, 18-23 ms — czyli przejście tury nie zależy od klucza cywilizacji, ale profil wojny/pokoju (`resolve_war_peace_profile`) dla nieznanego klucza daje domyślny profil „brak danych" (`diplomacy_war_peace_profile.rs:304-315`), więc **docelowo `civilization` MUSI być `civ_id`** (jak `civTypeForOwner` webu, konwencja z `city_view.rs:287`).

Nie zmierzono (NIE_ZMIERZONO): wpływu 35 graczy na `build_render_frame`/`city_view` (pętla `owner_facts` po każdym graczu, `city_view.rs:477`), na `siege_battle_*` (pary relacji O(n²), `siege_battle_adapter_playable.rs:86-92`), zgodności wartości `advance_turn` z webem dla par AI–AI (tu tylko brak błędu), zachowania handlu/daniny AI bez wpisu `ai_treasury_by_owner` (web: `?? 0`; port: błąd przy użyciu — `playable.rs:560-566`), wersji release (czasy tylko debug).

## 4. Plan implementacji SESJA-AI-C

Decyzje techniczne (do `REJESTR-RUST.md`, zasada 9 — bez ABC):
- D1. Do `state.players` trafiają **wszyscy** właściciele z `start_plan.ai_owners` (majorzy i PM/kopie), `is_human=false`, `civilization = civ_id`, `name = display_name` (rozwiązuje też `name` w DTO `civilizations`, playable.rs:2324-2336, czyli „owner-N" / PM-DISPLAYNAME w warstwie stanu). Odpowiednik webu: `allAiOwnerIdsOnMap` + `aiOwnerCivMap` + `ownerDisplayName`.
- D2. `start_plan.ai_owners` zostaje jako rejestr planu (kolejność wstawiania, dla frontu); `players` jest źródłem prawdy dla silnika. Jedna funkcja `sync_ai_players_from_plan()` (idempotentna: dopisuje brakujących, aktualizuje nazwę/civ, nie rusza człowieka) wołana: koniec `from_params_and_plan` (playable.rs ~:1595), koniec `found_first_city` (first_city.rs:~143) oraz po wczytaniu sejwu.
- D3. Skarbiec/Praca AI: bez zmian w SESJA-AI-C (web też startuje od 0 przez `?? 0`); jeśli TURA-AI wykaże błąd przy braku wpisu — osobny temat (zrobić `unwrap_or(0)` jak web zamiast błędu tylko za zgodą na zmianę kontraktu producenta).
- D4. Zwiadowca: bez zmian typu jednostki w tej paczce (Warrior + `economy.units.type_id`, first_city.rs:262-285 zgodne z `main.ts:11241-11251`).
- D5. `canFoundCity` z limitami: `first_city.rs::check_can_found` zastąpić wywołaniem `state.rs:3066 can_found_city` z `owner_id/owner_era/game_config{city_limit_base}` (tak jak `render_frame.rs:1293-1320`) — NIE kopiować logiki trzeci raz. Uwaga: `check_can_found` używa `GeneratedMap` (mapa sesji gubi góry/polar — `first_city.rs:11-12`); `ruch_mapa_from_state` ma ten sam brak do czasu MAPGEN-E1, więc przy podmianie zachować teren z `GeneratedMap` albo odłożyć podmianę do E1 (do rozstrzygnięcia przez Operatora B; test parytetu: góry odrzucone).

**Migracja sejwu:** nowy sejw ma 35 graczy (rozmiar +~35 wpisów, marginalny). Zapis sprzed zmiany: `players=[człowiek]` + `start_plan.ai_owners` + miasta AI → po wczytaniu uruchomić `sync_ai_players_from_plan()` (wpiąć w ścieżkę restore/`LoadGame` — `save_load.rs` ~:930-943 obok `migrate_loaded_state`, oraz bridge `load_game`, `bridge.rs:870`). Brak potrzeby zmiany `PLAYABLE_STATE_VERSION` (=1, `playable.rs:44`), bo pole `players` istnieje; golden JSON sesji ze `start_plan` zmieni się (testy golden: do przeliczenia przez Operatora A, `cargo test` pokaże).

**Wpływ na `advance_turn`:** UnknownOwner znika (P2). Nowe pary AI–AI w `pair_params_for` (35·34/2 = 595 par) — czas ok (P2). `epochs_from_state` dla AI = jawny fallback epoki startowej (`turn_war_epoch.rs:118-132`), zgodne z webem `setupAiOwnerEpoch` dopiero po symulacji badań (poza zakresem; TURA-AI-B).

### Podział A/B (zależność: ruszyć PO MAPGEN-D1-B [playable.rs, first_city.rs, playable_map_gen.rs] i KATALOG-PAYLOAD-A [bridge.rs, bridge_contract.rs])

**SESJA-AI-C-A (silnik: gracze AI + migracja)** — model SONNET (programowanie wokół 3D).
- Allowlista: `rust-port/engine/src/domain/playable.rs`, `rust-port/engine/src/domain/playable/first_city.rs`, `rust-port/engine/src/domain/save_load.rs`, nowy `rust-port/engine/tests/p6_sesja_ai_c_players.rs`, ewentualnie `rust-port/engine/tests/fixtures/*` (przeliczone golden), `dyspozycje/rust-port/REJESTR-RUST.md`, raporty runu. Zakaz: `bridge.rs`, `bridge_contract.rs`, `gra/`, front, renderer.
- Kryteria parytetu/testy: (1) po `found_first_city` `players.len() == 1 + start_plan.ai_owners.len()`, id = owner_id, `civilization == civ_id`, `name == display_name`, `is_human=false` (ziarna 11/7/42, 3 trudności); (2) `advance_turn` ×5 Ok po założeniu miasta, `turn` rośnie (to jest test P1→P2 jako regresja); (3) idempotencja: drugie `sync_ai_players_from_plan` nic nie zmienia; człowiek nietknięty; (4) wczytanie sejwu starego formatu (1 gracz + AI w planie + miasta AI) + `advance_turn` Ok; round-trip save→load→save bajt w bajt; (5) brak AI przed założeniem miasta: `players` = AI z planu (stan startowy) — Operator rozstrzyga i zapisuje w rejestrze; (6) `cargo test -p civ-engine` bez nowych FAILED vs pomiar PRZED (liczby w raporcie), `cargo fmt --check`, `cargo clippy -D warnings`.

**SESJA-AI-C-B (DTO + canFoundCity z limitami)** — model SONNET, po A.
- Allowlista: `rust-port/engine/src/domain/playable/first_city.rs` (podmiana `check_can_found` wg D5), `rust-port/view-model/src/owners.rs` + `rust-port/engine/src/domain/city_view.rs` (pole `name` w `CityViewDto`), `rust-port/engine/src/domain/playable.rs` (tylko DTO nazwy jeśli trzeba), nowe testy, front `src-tauri/frontend-v2/src/ui/rivalsPanel.ts` + testy `.mjs` (usunięcie fallbacku „Miasto-państwo N" dla zarejestrowanych), raporty. Zakaz: `bridge.rs` bez zgody (KATALOG-PAYLOAD), `gra/`.
- Kryteria: (1) limit miast: `base + (era-1)*5` odrzuca N+1 miasto (test na `can_found_city` przez nowy wspólny punkt wejścia), foundedByOwner=false nie liczy się do limitu; (2) PM: `CityViewDto.name` = nazwa miasta, `civilizations[].name` = `display_name` (nie „owner-N"); (3) góry/morze/za blisko nadal odrzucane (testy z p6_sesja_ai_b przechodzą); (4) front: wiersz PM zawiera nazwę zamiast „Miasto-państwo N" po założeniu miasta; (5) `cargo test`, fmt, clippy, testy frontu `.mjs`.
- Odłożone poza C (osobne tematy): plony kafla i Moc pola (Q64 TILE-YIELD-DTO), `PlayableUnitKind` Osadnik/Zwiadowca (TURA-AI-A), zaznaczenie koloru PM.

## 5. Ryzyka i NIE_ZMIERZONO

- R1. Golden/fixtures zawierające `players` po `found_first_city` zmienią się (liczba graczy) — NIE_ZMIERZONO ile testów; Operator A mierzy PRZED/PO.
- R2. Koszt `city_view`/`render_frame` przy 35 graczach — NIE_ZMIERZONO.
- R3. `ai_treasury_by_owner` brak wpisu = błąd przy handlu/danine (playable.rs:560-566) vs web `?? 0` — NIE_ZMIERZONO, czy faza Diplomacy go kiedykolwiek wymaga bez AI-akcji.
- R4. Kolizja plików z MAPGEN-D1-B (`playable.rs`, `first_city.rs`) i KATALOG-PAYLOAD-A (`bridge.rs`) — A/B startują po ich integracji; `bridge.rs` poza allowlistą A/B.
- R5. Teren: `check_can_found` opiera się na `GeneratedMap`; po MAPGEN-E1 (pełne 8 terenów) logikę można zunifikować.
- R6. Wszystkie czasy tylko w profilu debug; brak wersji release.

DEPLOY/PUSH: NIE WYKONANO
