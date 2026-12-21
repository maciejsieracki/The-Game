# Rozpoznanie USTAW-ADV: ustawienia nowej gry nadal NOT_IMPLEMENTED lub ignorowane w porcie (R-CLAUDE-USTAW-ADV-ROZPOZNANIE-20261221, runda 1/5)

Tryb: TYLKO ODCZYT (zero zmian kodu, `gra/` nietknięte). Baza: `b3009a8bd` (gałąź wip civ3-claude-20261220, po SESJA-AI-B, USTAW-SZYBKOSC-A, USTAW-TRUDNOSC-A, USTAW-JAKOSC-A, MAPGEN-D1-A). Web = pin `07d2fbd72`, `gra/src/...` (`git show`). Rust = `rust-port/engine/src/domain/...` @b3009a8bd. Uzupełnia i nadpisuje tabelę z `R-CLAUDE-NEWGAME-USTAWIENIA-ROZPOZNANIE-20261220/10-rozpoznanie.md` (która była na c1038bf29).

## 1. Stan listy NOT_IMPLEMENTED (pomiar PRZED = PO)

`StartGameParams::default()` (`playable.rs:212-221`) wpisuje 8 statycznych wpisów: `rivals, speed, worldType, typSwiata, worldDensity, landFractionPercent, advanced, villageRewardsEnabled` (`:213-220`). Lista jest statyczna (nie zależy od wartości; doc `playable.rs:144-150`). Asercje na nią: `tests/bridge_contract.rs:1228`, `tests/playable_slice.rs:121,153,204`, `tests/ustaw_jakosc_a_save.rs:45` (wymaga `advanced:NOT_IMPLEMENTED`); fixtury JSON `tests/p6_unit_replace_l3_state_vectors/pre-etap2-state.json:55-62`, `tests/p6_wire_war_stores_vectors/save_pre_stores.json:390-404`, `tests/p6_wire_war_pop_vectors/old_state_pre_pop.json`.

Wpisy NIEAKTUALNE (ustawienie jest już realnie wpięte, wpis wprowadza w błąd):
- `speed`: `PlayableGame::human_player_state` mapuje `params.speed` -> `tempo_gry` (`playable.rs:1632-1639`, `player.rs:400-404`, `tempo_gry_from_speed`), test `tests/playable_speed_tempo.rs`. Zakres A (tylko tempo badań); pace B poniżej. Wpis do zdjęcia z adnotacją.
- `worldType` i `typSwiata`: `world_type_of(world_type_id)` (`playable_map_gen.rs:205-206`, użyte `:103,:296`; `playable.rs:1408`) steruje generatorem. Wpisy do zdjęcia (MAPGEN-A już dostarczone).
- `worldDensity`, `landFractionPercent`: logika w generatorze jest (`map_generator.rs:343-346` `GenOpts`, `:411-421` użycie; MAPGEN-D1-A), ale `PlayableGame::new` NIE przekazuje ich: `generate_session_map_with_clusters` (`playable.rs:1403-1417`) i `regenerate_session_generated_map` (`playable_map_gen.rs:267-282`, wywoływane w `first_city.rs:111`) wołają `generate_map(w,h,seed,typ)` bez `GenOpts`. To jest MAPGEN-D1-B "w toku" (dispatch `runs/R-CLAUDE-MAPGEN-D1-B-20261220/00-dispatch.md`: allowlista `playable_map_gen.rs`, `playable.rs` lista unsupported + mapowanie params). NIE ruszamy w ADV; NIE_ZMIERZONO wynik D1-B (brak commitów kodu w bazie).
- `rivals`: nie czytane nigdzie poza walidacją `<= 32` (`playable.rs:259`); patrz 2.1.
- `advanced`: jedno wspólne "NOT_IMPLEMENTED" dla ~11 podpól, z których 4 są realnie czytane (2.x).

## 2. Tabela per ustawienie (web -> port -> luka -> wpięcie -> ryzyko -> rozmiar)

Kolumna "Status port": WPIĘTE / CZĘŚĆ / BRAK.

### 2.1 `rivals` (+ `cityStatesCount` łańcuch) i `advanced.cityStateDifficultyOverride`
- Web: `main.ts:44436-44443`: `_menuCityStates = csOverrideRaw==='off' ? clampMiastaPanstwaCount(0,true) : clampMiastaPanstwaCount(params.cityStatesCount || parseInt(params.rivals) || defaultMiastaPanstwaFromMapLabel(mapSize))`; `_menuRivals = _menuCityStates`. Override `easy|normal|hard` -> trudność PM (`:44386-44411`), `_menuCitySupport` (`:44412-44417`).
- Port: `PlayableGame::new_with_entropy` podaje `params.city_states_count` wprost do planu (`playable.rs:1413-1414`); `rivals` pominięte. `difficulty_of_override` zna tylko `easy|normal|hard` (`start_found.rs:62-69`; użycie `first_city.rs:107-109`), czyli wartość `"off"` jest ignorowana (zero PM nie zachodzi). `default_city_states_count` jedno źródło defaultu (`playable.rs:154-159`, Q27).
- Status: CZĘŚĆ (override trudności wpięty; `off` i alias `rivals` BRAK).
- Wpięcie: `playable.rs` `new_with_entropy` przed budową `SessionClusterSpec` (`:1405-1416`): efektywne `city_states_count = if override=="off" {clamp(0,true)} else {clamp(csCount || rivals || default)}` (port `clamp_miasta_panstwa_count` `mapgen/params.rs:1065`).
- Ryzyko: niskie (golden dla domyślnych params bez zmian; zmiana tylko gdy `off` lub `city_states_count==0`). Uwaga: efektywny licznik powinien trafić do `params` zapisanych w sejwie albo być liczony deterministycznie przy każdym odczycie (decyzja techniczna: liczyć w `new`, zapisać w `params.city_states_count`; NIE_ZMIERZONO wpływ na kompatybilność starych sejwów). Rozmiar: S.

### 2.2 `advanced.victoryMode`
- Web: `main.ts:43479` `victoryMode: _menuAdvanced?.victoryMode ?? 'moc_i_dominacja'` -> `checkVictory` (`:43455-43488`).
- Port: `victory_turn_decision` twardo `Some(VictoryMode::MocIDominacja)` (`playable.rs:2515`), komentarz `:2502-2505` "Brak menu w Rust... zawsze domyślny". `victory.rs:48-65` zna tryby i `victory_mode_allows_dominacja/moc` (`:55,:63`), użycie `:278-307`. `PlayableAdvancedParams.victory_mode: String` (`playable.rs:83`) nie czytane.
- Status: BRAK (parametr zapisany, ignorowany).
- Wpięcie: `evaluate_victory` (`playable.rs:2215-2239`) dodaje `victory_mode` do `VictoryTurnInput` (`:2495-2500`) z `state.params.advanced.victory_mode` (parse stringa -> `VictoryMode`; nieznany = domyślny jak web `??`). Parser: sprawdzić czy w `victory.rs` jest `from_web` (NIE_ZMIERZONO; jeśli brak, dodać mały).
- Gameplay: zmienia warunki zakończenia gry (tylko moc / tylko dominacja / oba). Ryzyko: niskie (jedna ścieżka, testy `victory` istnieją, domyślny tryb bit-w-bit). Rozmiar: S.

### 2.3 `advanced.battleAlwaysManual`
- Web: `main.ts:33384-33392` `playerBattleAutomaticOnly(ownerId)` = `isAutomaticOnlyBattleMode(_battleModeSettingVersion, _lastNewGameParams?.advanced?.battleAlwaysManual)`; inicjalizacja `main.ts:29274,30279` (`false`).
- Port: `battle_mode.rs:26-65` (`is_automatic_only_battle_mode`, helpery) istnieje; `save_load.rs:487-495` wystawia `battle_always_manual()` z sejwu; w SESJI nikt tego nie woła (grep poza `battle_mode.rs`/`save_load.rs`: tylko `playable.rs:82,101` definicja pola i default). Port sesji nie ma jeszcze wyboru "bitwa ręczna/auto" dla gracza po stronie silnika (NIE_ZMIERZONO: gdzie `siege_battle_apply`/`PlayerOrderAttack` decyduje o trybie; wymaga rozpoznania w ADV-A).
- Status: BRAK.
- Wpięcie: miejsce otwarcia bitwy gracza (`siege_battle_apply.rs` / `player_order_attack.rs`) + wersja ustawienia (`BATTLE_MODE_SETTING_VERSION`) w stanie sesji; semantyka: stary sejw `false` bez markera != auto-only (`main.ts:33386-33388`).
- Ryzyko: średnie (styk z oblężeniem/bitwą; potrzebny marker wersji w sejwie). Rozmiar: M.

### 2.4 `advanced.cityLimitBase`
- Web: `main.ts:44445` `_menuCityLimitBase = params.advanced?.cityLimitBase ?? 10`; użycia: `canFoundCity(gameConfig:{cityLimitBase})` `main.ts:12932,42569`, `isCityLimitExhausted` `:40125`, auto-fort `:41088`.
- Port: `render_frame.rs:1247-1317` dostaje `city_limit_base` ze stanu (`:1282`) i przekazuje do `auto_improvements.rs:300-303`. `state.rs:3031-3034,3112` ma `GameConfig{city_limit_base}` dla portu `canFoundCity`. ALE `check_can_found` sesji (`first_city.rs:176-210`) jest własną implementacją bez `GameConfig`/limitu; limit nie liczy się przy zakładaniu miast (jedyne zakładanie w sesji to pierwsze miasto, gdzie limit i tak nie blokuje).
- Status: CZĘŚĆ (render/auto-improvements WPIĘTE; zakładanie miast NIE_ZMIERZONO/ BRAK bo nie ma komendy zakładania kolejnych miast w sesji).
- Wpięcie: gdy powstanie komenda "załóż miasto" (SESJA-AI-C / TURA-AI-A) wołać `canFoundCity` z `GameConfig` z `params.advanced.city_limit_base`. Poza ADV (zależność). Rozmiar teraz: 0; test regresyjny odczytu: S.

### 2.5 `advanced.buildingCostPace`, `kosztJednostekPace`
- Web: `main.ts:44499-44500` `player.buildingCostPace/kosztJednostekPace` (domyślne `niski`); użycia `:4700,7450,7598,7915,8120,9391-9392,18221,18459-18460,18496,18574,42742-42785`.
- Port: `kosztJednostekPace`: czytane TYLKO w zastępowaniu jednostki (`replace_defs`, `playable.rs:1976-1986`, `unit_replace_defs.rs:229` `UnitCostPace::Key`). Tabela kosztów produkcji ma wejście `building_cost_pace: Option<PaceInput>` i `unit_cost_pace: Option<UnitCostPace>` (`production_units.rs:425-426,444-458,2634,2995`), `PaceInput`/`apply_building_cost_pace` `building_costs.rs:426-447`, ale ŻADEN kod sesji (`playable.rs`) nie buduje tego kontekstu z `params.advanced` (grep `building_cost_pace` w `playable*.rs`: tylko pole `playable.rs:84,101`). `PlayerState.building_cost_pace` (`player.rs:301,387`) zawsze z tabeli startowej, nie z params (`human_player_state` zmienia tylko `tempo_gry`, `player.rs:400-404`).
- Status: CZĘŚĆ (`unit_cost_pace` w replace WPIĘTE; `building_cost_pace` BRAK; produkcja jednostek/budynków w sesji: NIE_ZMIERZONO czy istnieje komenda kolejki produkcji w `advance_turn` poza replace).
- Wpięcie: `human_player_state` (`playable.rs:1636-1639`) dodać `building_cost_pace`, `koszt_jednostek_pace` z `params.advanced` (analogicznie do tempa, bez zmiany formatu zapisu) + ctx kosztów produkcji.
- Ryzyko: średnie (wiele ctx kosztu; golden bez zmian dla domyślnego `niski`). Rozmiar: M.

### 2.6 `advanced.ruchSwiataPace` (`worldMovementPace`)
- Web: `main.ts:44502`; `applyRuchSwiataPace(normFieldVal(def['Ruch']), player.ruchSwiataPace)` przy tworzeniu jednostek i wznowieniu ruchu (`:4488,7735,11203,18250,31923,39824,43153,43228`).
- Port: `apply_ruch_swiata_pace` (`start_found.rs:114`, test `:187-190`: krotki 2->2, normalny 2->6, dlugi 2->12) użyte WYŁĄCZNIE przy spawnie jednostek po założeniu pierwszego miasta (`first_city.rs:117,250`). Odnowienie punktów ruchu na początku tury i jednostki produkowane/zastępowane później: NIE_ZMIERZONO czy czytają pace (`playable_movement.rs` nie zawiera `ruch_swiata`; `PlayerState.ruch_swiata_pace` `player.rs:307` tylko z tabeli).
- Status: CZĘŚĆ (spawn startowy WPIĘTE).
- Wpięcie: tabela `base_ruch`+pace w odnowieniu ruchu fazy tury i w `replace_unit` / produkcji (`playable_movement.rs`, `playable.rs` advance).
- Ryzyko: średnie–wysokie (zmienia budżet ruchu = pathfinding/AI; testy `p4_1h_move_*`). Rozmiar: M.

### 2.7 `advanced.wzrostLudnosciPace`
- Web: `main.ts:44501`; `advanceCityEconomy(..., player.wzrostLudnosciPace ?? 'wysoki', ...)` (`main.ts:38360`; `turn-economy.ts:2367`), `getWzrostLudnosciPace` (`:9393`) dla panelu miasta.
- Port: logika gotowa: `city_growth.rs:606-668` (`WzrostLudnosciPace`, `apply_growth_threshold_pace`) i `wzrost_ludnosci_params().tempo_wzrostu`. Nikt w `playable.rs` nie czyta `params.advanced.population_growth_pace` (`playable.rs:88` tylko pole). Co ważniejsze: faza Economy w `advance_turn` sesji obsługuje dziś tylko tick oblężenia (`playable.rs:2094-2164`), brak ticku ekonomii miast ze wzrostem populacji w sesji (grep `growth`/`turn_economy` w `playable.rs`: 0 trafień wywołań).
- Status: BRAK i BEZ konsumenta po stronie sesji.
- Wpięcie: dopiero razem z tickiem ekonomii miast w sesji (temat EKON/TURA, nie ADV). Ustawienie przechowywać; test sprawdzający że `params` -> `PlayerState.wzrost_ludnosci_pace` (jeśli ADV-B rozszerza `human_player_state`).
- Ryzyko: wysokie jako wpięcie pełne; niskie jako samo przekazanie do `PlayerState`. Rozmiar: przekazanie S; pełne efekty XL (zależność).

### 2.8 `advanced.barbariansLevel`
- Web: `main.ts:43079-43080` `migrateBarbariansLevel` + `scaleBarbParamsForLevel(barbParams, level, difficulty)`; `barbariansActive(turn, params, era, level)`, `spawnCamps` w ticku barbarzyńców (`:43068-43110`); poziomy `latwy|normalny|trudny|brak` (`newGameFlow.ts:357-376`).
- Port: `barbarians.rs:386` `migrate_barbarians_level`, `barbarians_active` (`:361`, bez parametru poziomu, w odróżnieniu od webu) i `spawn_camps` (`:413`, `spawn_camps_with_cleared` `:424`) istnieją jako moduł; odpowiednika `scaleBarbParamsForLevel` w porcie NIE_ZMIERZONO (nie znaleziono grepem), a funkcje nie są wołane z sesji (grep `barbarians::`/`spawn_camps` poza `barbarians.rs`: brak trafień w `playable*`/`turn_*`). Brak ticku barbarzyńców w `advance_turn`.
- Status: BRAK i BEZ konsumenta po stronie sesji.
- Wpięcie: dopiero po dodaniu ticku barbarzyńców do fazy tury (nowy temat, zależność od mapy `GeneratedMap` w sesji i obozów w stanie).
- Ryzyko: wysokie (nowa pętla, RNG, obozy w `PlayableState` + sejw + DTO). Rozmiar: L. Poza ADV-A/B; zaproponować `USTAW-BARB-A/B` po rozpoznaniu tury.

### 2.9 `advanced.landFractionPercent` / `landFractionCustom`
- Web: `landFractionCustom` tylko w DTO i UI (`newGameFlow`, `main.ts:29281,30286`); realny efekt generatora to TOP-LEVEL `params.landFractionPercent` (`main.ts:44959`), nie `advanced.*`. Brak konsumenta `advanced.landFractionPercent` w `main.ts` poza domyślną (NIE_ZMIERZONO w `newGameFlow.ts` poza UI).
- Port: `PlayableAdvancedParams.land_fraction_percent/custom` (`playable.rs:91-92`) tylko pola. Efekt = MAPGEN-D1-B (top-level pole).
- Status: BRAK konsumenta (parytet z webem: także prezentacyjne). Nic do wpinania w ADV; zdjąć z "advanced" opis.
- Ryzyko/rozmiar: 0.

### 2.10 `selectedAiCivIds`, `civTypesCount`, `cityStatesCount`
- WPIĘTE (SESJA-AI-A/B): `SessionClusterSpec` (`playable_map_gen.rs:60-72`, `playable.rs:1409-1416`, preferowane `playable_map_gen.rs:145`). Brak luki do ADV. Wpisu `selectedAiCivIds` nie ma już w liście.

### 2.11 `villageRewardsEnabled`
- Web: `main.ts:44963` `villageRewardsEnabled: params.villageRewardsEnabled ?? true` -> generator (`generator.ts:661-682`, `targetHuts = enabled ? targetVillageHutCount(...) : 0`).
- Port: pole zapisane (`playable.rs:145,211`); `WorldGenOptions.village_rewards_enabled` (`mapgen/params.rs:958`) bez konsumenta; `mapgen/villages.rs` = 3 linie (szkielet); wioski w stanie sesji nie istnieją (`playable_map_gen.rs:15` komentarz).
- Status: BRAK. Wpięcie: po MAPGEN-D2 (stan sesji) i porcie `villages.ts` + `villageRewards.ts` (USTAW-WIOSKI). Ryzyko wysokie, rozmiar L. Poza ADV.

## 3. Co robi MAPGEN-D1-B (w toku) a ADV
D1-B przejmuje: `worldDensity` -> `GenOpts.world_density`, `landFractionPercent` -> `GenOpts.land_fraction_percent`, zdjęcie 2 wpisów NOT_IMPLEMENTED w `playable.rs` (lista). KOLIZJA PLIKÓW z ADV: `playable.rs` (lista `:212-221`). ADV nie rusza listy generatora; ADV-A dotyka listy tylko wpisu `advanced`/`rivals`/`speed`/`worldType`/`typSwiata` (konflikt merge: kolejność D1-B -> ADV-A, albo ADV-A bez dotykania listy i osobny drobny temat porządku listy).

## 4. Zasady rozstrzygnięcia (zakres jednego podziału)
- Wpisów w liście nie zdejmuje się, dopóki ustawienie realnie nie steruje stanem (reguła z poprzedniego rozpoznania). Dla `advanced` proponuję rozbić jeden wpis na podpola (`advanced.victoryMode:NOT_IMPLEMENTED` itd.) i zdejmować po jednym, aby `unsupportedFeatures` mówiło prawdę per podpole. UWAGA: test `ustaw_jakosc_a_save.rs:45` wymaga dokładnie klucza `advanced:NOT_IMPLEMENTED` (zmiana testu wymagana).
- Parytet 1:1 z webem; brak decyzji produktowych (zasady 9 i 11): zero pytań ABC. Techniczne: efektywny `city_states_count` (2.1).

## 5. Proponowany podział

### USTAW-ADV-A (parametry bez nowej pętli: zwycięstwo, miasta-państwa, pace -> stan gracza)
GOAL: `victoryMode`, `rivals` + `cityStateDifficultyOverride=off`, `buildingCostPace`/`kosztJednostekPace`/`ruchSwiataPace`/`wzrostLudnosciPace` przekazane do `PlayerState` sesji (`human_player_state`) i do ctx zastępowania/odnowienia ruchu tam, gdzie konsument już istnieje; rozbicie wpisu `advanced` na podpola z zachowaniem prawdy.
Allowlista (rozłączna z B): `rust-port/engine/src/domain/playable.rs` (tylko: `new_with_entropy` łańcuch city_states, `human_player_state`, `victory_turn_decision`/`VictoryTurnInput`/`evaluate_victory`, lista unsupported dla `advanced`/`rivals`), `rust-port/engine/src/domain/player.rs` (tylko `create_player_state_for_*`), `rust-port/engine/src/domain/victory.rs` (parser trybu, jeśli brak), nowe testy `tests/ustaw_adv_a.rs`, aktualizacja asercji `tests/ustaw_jakosc_a_save.rs:45`, `tests/playable_slice.rs`, `tests/bridge_contract.rs`. Zakaz: `playable_map_gen.rs`, `map_generator.rs` (D1-B), `bridge.rs`, `first_city.rs`, `production_units.rs`, `battle_mode.rs`, frontend, gra/.
Kryteria testów parytetu: (1) `victoryMode` = `moc` / `dominacja` / `moc_i_dominacja`: te same wyniki `check_victory` co wektory webu (`checkVictory`, `main.ts:43455-43488`), domyślny tryb = dzisiejszy wynik bit-w-bit; (2) `cityStateDifficultyOverride="off"` => 0 PM w `start_plan` (zgodnie z `main.ts:44436`), `rivals` jako alias gdy `cityStatesCount==0`; domyślne params = ta sama sesja (hash planu) co baza; (3) `human_player_state` z `buildingCostPace="wysoki"` itp. daje `PlayerState` zgodny z `main.ts:44499-44502`; (4) round-trip sejwu; (5) `cargo test --no-fail-fast` engine 0 FAILED, fmt, clippy `-D warnings`, `git diff --check`. Ryzyko: niskie-średnie. Rozmiar: M. Model: SONNET (silnik, nie renderer).
Zależność: po MAPGEN-D1-B (kolizja listy w `playable.rs`).

### USTAW-ADV-B (konsumenci kosztów i ruchu oraz bitwa ręczna)
GOAL: `buildingCostPace`/`kosztJednostekPace` w kontekście kosztów produkcji (`production_units.rs`), `ruchSwiataPace` w odnowieniu ruchu / produkcji / replace, `battleAlwaysManual` (z markerem wersji ustawienia) w otwarciu bitwy gracza.
Allowlista (rozłączna z A): `rust-port/engine/src/domain/production_units.rs`, `unit_replace_defs.rs`, `unit_replace_wiring.rs`, `playable_movement.rs`, `battle_mode.rs`, `siege_battle_apply.rs` (tylko wybór trybu), `playable/first_city.rs` (tylko wejście pace, jeśli potrzebne), testy `tests/ustaw_adv_b.rs`, `tests/p4_1h_move_*` bez regresji. Zakaz: `playable.rs` poza jednym punktem wejścia ustawionym w A, `player.rs`, `victory.rs`, `map*`, bridge, frontend, gra/.
Kryteria testów parytetu: koszt budynku/jednostki dla `niski|normalny|wysoki` = wektory `building-costs`/`unit-cost-tempo.ts` (`applyBuildingCostPace`, `applyUnitCostPace`); ruch jednostki w nowej turze = `applyRuchSwiataPace` (2 -> 2/6/12); `battleAlwaysManual=true` z markerem wersji => tryb auto-only wg `isAutomaticOnlyBattleMode`, stary sejw bez markera = bez zmian; domyślne bit-w-bit; pełny test silnika.
Ryzyko: średnie-wysokie. Rozmiar: M-L. Model: SONNET. Zależność: po A.

### Poza ADV (osobne tematy, zależności)
- `wzrostLudnosciPace`, pełny efekt: tick ekonomii miast w sesji (EKON-SESJA), potem tylko przekazanie pace. W ADV-A jedynie zapis do `PlayerState`.
- `barbariansLevel`: tick barbarzyńców w sesji (USTAW-BARB-A/B po rozpoznaniu tury), rozmiar L.
- `villageRewardsEnabled`: po MAPGEN-D2 + port `villages.ts`/`villageRewards.ts` (USTAW-WIOSKI).
- `cityLimitBase` przy zakładaniu miast: razem z komendą "załóż miasto" (SESJA-AI-C/TURA-AI-A).
- `advanced.landFractionPercent/Custom`: parytet z webem = brak efektu (nic do roboty; opis w liście).

## 6. Pomiary i NIE_ZMIERZONO
- PRZED: baza `b3009a8bd`; wpisów NOT_IMPLEMENTED w `playable.rs:213-220` = 8; zmienionych plików kodu: 0. PO: 8 (rozpoznanie nic nie zmienia); jedyna zmiana w worktree = ten plik. `cargo` nie uruchamiany (rozpoznanie tylko do odczytu).
- NIE_ZMIERZONO: (a) czy sesja ma komendę kolejki produkcji poza `replace` (wpływ `building_cost_pace`); (b) gdzie dokładnie silnik decyduje o auto/ręcznej bitwie gracza (`battleAlwaysManual`); (c) czy `victory.rs` ma gotowy parser stringa trybu; (d) kompatybilność starych sejwów przy zmianie `city_states_count` (2.1); (e) końcowy kształt D1-B (brak kodu w bazie).
