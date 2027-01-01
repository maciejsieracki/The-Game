//! R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223: komendy kolejki budowy gracza przez silnik i most.
//! K2 (komendy mostu, kształt JSON), K4 (odmowy bez zmiany stanu), K5 (zwykla nowa gra, zapis i odczyt,
//! `advance_turn` nie zmienia kolejki gracza). Wektory zgodnosci z webem: `p6_produkcja_kolejka_vectors.rs`.

#[path = "../src/bridge.rs"]
#[allow(dead_code)]
mod bridge;

use std::collections::BTreeMap;

use bridge::{CivEngineAdapter, EngineCommand, EnginePort, MockEngineAdapter};
use civ_engine::domain::city_capture_apply::PlayableProductionKind;
use civ_engine::{PlayableError, PlayableGame, PlayableState, StartGameParams};

fn human_city(state: &PlayableState) -> u64 {
    state
        .cities
        .iter()
        .find(|city| city.owner_id.get() == 1)
        .expect("human city")
        .id
        .get()
}

/// Nowa gra, pierwsze miasto gracza, technologie i zapas, ktore dopuszczaja budynki epoki 1 (stolarnia, targowisko,
/// palisada, studnia, stela, mury_kamienne, kamienne_kregi).
fn game_with_city() -> (PlayableGame, u64) {
    let mut game = PlayableGame::new(StartGameParams::default()).expect("new game");
    game.found_first_city(None).expect("first city");
    let city = human_city(game.state());
    game.set_human_researched_techs_for_scenario(&[
        "Obróbka drewna",
        "Wymiana",
        "Murarstwo",
        "Gospodarka wodna",
        "Mistycyzm",
    ]);
    game.set_city_stock_for_scenario(
        city,
        &[("drewno", 1000.0), ("kamien", 1000.0), ("cegla", 1000.0)],
    )
    .expect("stock");
    (game, city)
}

fn queue_ids(state: &PlayableState, city: u64) -> Vec<String> {
    state
        .city_prod_by_city
        .get(&civ_engine::CityId::new(city))
        .map(|prod| prod.kolejka.iter().map(|item| item.id.clone()).collect())
        .unwrap_or_default()
}

fn building(game: &mut PlayableGame, city: u64, id: &str) -> Result<(), PlayableError> {
    game.enqueue_city_production(city, PlayableProductionKind::Budynek, id)
}

/// Zapas surowcow miasta (`economy.city_stock`), tak jak stoi w stanie.
fn stock_of(game: &PlayableGame, city: u64) -> Option<BTreeMap<String, f64>> {
    game.state().economy.city_stock.get(&city).cloned()
}

fn drewno_of(game: &PlayableGame, city: u64) -> Option<f64> {
    stock_of(game, city).and_then(|stock| stock.get("drewno").copied())
}

/// Koszt pobrany z zapasu przez jedna komende: `before - after` po surowcach.
fn stock_drop(
    before: &BTreeMap<String, f64>,
    after: &BTreeMap<String, f64>,
) -> BTreeMap<String, f64> {
    before
        .iter()
        .map(|(k, v)| (k.clone(), v - after.get(k).copied().unwrap_or(0.0)))
        .collect()
}

/// Zapas `base` po zwrocie `refund` (dodanie kosztu po surowcach).
fn stock_refunded(
    base: &BTreeMap<String, f64>,
    refund: &BTreeMap<String, f64>,
) -> BTreeMap<String, f64> {
    let mut out = base.clone();
    for (k, v) in refund {
        *out.entry(k.clone()).or_insert(0.0) += v;
    }
    out
}

#[test]
fn queue_commands_change_the_queue_in_web_order() {
    let (mut game, city) = game_with_city();
    assert_eq!(drewno_of(&game, city), Some(1000.0));
    building(&mut game, city, "stolarnia").expect("add stolarnia");
    // Stolarnia kosztuje 50 drewna (25 x FALA2 x2): dodanie pobiera zapas od razu, zapas 1000 -> 950.
    assert_eq!(drewno_of(&game, city), Some(950.0));
    let before_targowisko = stock_of(&game, city).expect("stock");
    building(&mut game, city, "targowisko").expect("add targowisko");
    let with_targowisko = stock_of(&game, city).expect("stock");
    let targowisko_cost = stock_drop(&before_targowisko, &with_targowisko);
    assert!(
        targowisko_cost.values().any(|v| *v > 0.0),
        "dodanie targowiska pobiera zapas"
    );
    // Absolutny koszt liczy silnik wzorem `building_stock_cost` (`building_costs.rs`, modul `p6_7b`): surowe
    // `gra/data/buildings.json` targowisko drewno 30, podwojone przez FALA2 x2 (`building-stock-cost.ts`) = 60.
    // Tabela pochodna `rust-port/engine/data/derived/building-stock-costs.json` jest sprawdzana przeciw wzorowi
    // w `tests/p6_7b_tables.rs`; ta asercja sprawdza wynik silnika, nie wpis tabeli.
    assert_eq!(
        targowisko_cost.get("drewno"),
        Some(&60.0),
        "koszt targowiska"
    );
    let before_palisada = stock_of(&game, city).expect("stock");
    building(&mut game, city, "palisada").expect("add palisada");
    assert_eq!(
        queue_ids(game.state(), city),
        ["stolarnia", "targowisko", "palisada"]
    );
    let with_palisada = stock_of(&game, city).expect("stock");
    // Absolutny koszt liczy silnik wzorem `building_stock_cost` (`building_costs.rs`, modul `p6_7b`): surowe
    // `gra/data/buildings.json` palisada drewno 60, podwojone przez FALA2 x2 (`building-stock-cost.ts`) = 120.
    // Tabela pochodna `rust-port/engine/data/derived/building-stock-costs.json` jest sprawdzana przeciw wzorowi
    // w `tests/p6_7b_tables.rs`; ta asercja sprawdza wynik silnika, nie wpis tabeli.
    assert_eq!(
        stock_drop(&before_palisada, &with_palisada).get("drewno"),
        Some(&120.0),
        "koszt palisady"
    );

    // ⇈ na pozycji 2: palisada wchodzi na front, stolarnia zostaje w kolejce na miejscu 2 (zamiana z frontem).
    game.promote_city_production(city, 2).expect("promote");
    assert_eq!(
        queue_ids(game.state(), city),
        ["palisada", "targowisko", "stolarnia"]
    );
    assert_eq!(
        stock_of(&game, city),
        Some(with_palisada.clone()),
        "przeniesienie nie zmienia zapasu"
    );

    // Usuniecie targowiska (pozycja 1, nie front) zwraca jego koszt do puli: zapas po palisadzie + koszt targowiska.
    game.remove_city_production(city, 1)
        .expect("remove targowisko");
    assert_eq!(queue_ids(game.state(), city), ["palisada", "stolarnia"]);
    let after_remove = stock_of(&game, city);
    assert_eq!(
        after_remove,
        Some(stock_refunded(&with_palisada, &targowisko_cost)),
        "usuniecie zwraca koszt targowiska"
    );

    game.set_city_production_paused(city, true).expect("pause");
    let paused = game.state().city_prod_by_city[&civ_engine::CityId::new(city)].wstrzymana;
    assert_eq!(paused, Some(true));
    game.set_city_production_paused(city, false)
        .expect("resume");
    let resumed = game.state().city_prod_by_city[&civ_engine::CityId::new(city)].wstrzymana;
    assert_eq!(resumed, Some(false));
    assert_eq!(
        queue_ids(game.state(), city),
        ["palisada", "stolarnia"],
        "pause keeps the queue"
    );
    assert_eq!(
        stock_of(&game, city),
        after_remove,
        "wstrzymanie i wznowienie nie zmieniaja zapasu"
    );
}

#[test]
fn removing_a_front_with_progress_banks_it_and_readding_restores_it() {
    let (mut game, city) = game_with_city();
    building(&mut game, city, "stolarnia").expect("add");
    building(&mut game, city, "targowisko").expect("add");
    let before_remove = stock_of(&game, city);
    let drewno_before_remove = drewno_of(&game, city);
    game.set_city_production_front_progress_for_scenario(city, 17.5)
        .expect("progress");

    // Usuniecie frontu: jego 17.5 Pracy zostaje zbankowane pod id budynku, nowy front nie dostaje postepu.
    game.remove_city_production(city, 0).expect("remove front");
    let state = game.state();
    let key = civ_engine::CityId::new(city);
    assert_eq!(queue_ids(state, city), ["targowisko"]);
    assert_eq!(
        state.city_prod_by_city[&key].postep.to_bits(),
        0.0_f64.to_bits()
    );
    let banked = &state.postep_budynkow_usuniete_by_city[&key].0;
    assert_eq!(
        banked.get("stolarnia").map(|v| v.to_bits()),
        Some(17.5_f64.to_bits())
    );
    // Usuniecie frontu zwraca koszt stolarni (50 drewna) do zapasu miasta.
    assert_eq!(
        drewno_of(&game, city),
        drewno_before_remove.map(|v| v + 50.0),
        "usuniecie frontu zwraca koszt stolarni"
    );

    // Ponowne dodanie: stolarnia wraca do kolejki z zachowanym 17.5, a wpis w mapie znika (zuzyty).
    building(&mut game, city, "stolarnia").expect("re-add");
    assert_eq!(
        stock_of(&game, city),
        before_remove,
        "ponowne dodanie pobiera koszt stolarni ponownie, zapas wraca do stanu sprzed usuniecia"
    );
    let state = game.state();
    let prod = &state.city_prod_by_city[&key];
    assert_eq!(prod.kolejka[1].id, "stolarnia");
    assert_eq!(
        prod.kolejka[1].postep.map(f64::to_bits),
        Some(17.5_f64.to_bits())
    );
    assert!(!state.postep_budynkow_usuniete_by_city.contains_key(&key));
}

/// Odmowa komendy: zwrocony blad jest oczekiwany, a caly `PlayableState` (kolejka, zapasy, zbankowany postep,
/// zbudowane budynki) jest taki sam jak przed komenda.
fn assert_refused(
    game: &mut PlayableGame,
    attempt: impl FnOnce(&mut PlayableGame) -> Result<(), PlayableError>,
    expected: PlayableError,
) {
    let before = game.state().clone();
    assert_eq!(attempt(&mut *game), Err(expected));
    assert_eq!(game.state(), &before, "refusal changes nothing");
}

#[test]
fn refused_commands_leave_the_state_unchanged() {
    let (mut game, city) = game_with_city();
    building(&mut game, city, "stolarnia").expect("add");

    // Obce miasto (AI) i nieistniejace miasto.
    let foreign = game
        .state()
        .cities
        .iter()
        .find(|c| c.owner_id.get() != 1)
        .expect("ai city")
        .id
        .get();
    assert_refused(
        &mut game,
        |g| building(g, foreign, "targowisko"),
        PlayableError::ProductionCityNotOwned(foreign),
    );
    assert_refused(
        &mut game,
        |g| building(g, 999_999, "targowisko"),
        PlayableError::ProductionCityNotFound(999_999),
    );
    // Jednostka w kolejce budowy.
    assert_refused(
        &mut game,
        |g| g.enqueue_city_production(city, PlayableProductionKind::Jednostka, "Wojownik"),
        PlayableError::ProductionUnitNotBuildable {
            city_id: city,
            id: "Wojownik".to_owned(),
        },
    );
    // Indeks poza kolejka: usuniecie i przeniesienie na poczatek.
    assert_refused(
        &mut game,
        |g| g.remove_city_production(city, 1),
        PlayableError::ProductionQueueIndexOutOfRange {
            city_id: city,
            index: 1,
        },
    );
    assert_refused(
        &mut game,
        |g| g.promote_city_production(city, 5),
        PlayableError::ProductionQueueIndexOutOfRange {
            city_id: city,
            index: 5,
        },
    );
    // Pozycja niedozwolona: duplikat w kolejce, technologia nieznana, juz zbudowana.
    assert_refused(
        &mut game,
        |g| building(g, city, "stolarnia"),
        PlayableError::ProductionItemNotAllowed {
            city_id: city,
            id: "stolarnia".to_owned(),
        },
    );
    assert_refused(
        &mut game,
        |g| building(g, city, "garncarnia"),
        PlayableError::ProductionItemNotAllowed {
            city_id: city,
            id: "garncarnia".to_owned(),
        },
    );
    game.set_city_built_buildings_for_scenario(city, &["targowisko"])
        .expect("built");
    assert_refused(
        &mut game,
        |g| building(g, city, "targowisko"),
        PlayableError::ProductionItemNotAllowed {
            city_id: city,
            id: "targowisko".to_owned(),
        },
    );
    // Brak surowcow w puli panstwa.
    game.set_city_stock_for_scenario(city, &[("drewno", 0.0)])
        .expect("stock");
    assert_refused(
        &mut game,
        |g| building(g, city, "palisada"),
        PlayableError::ProductionInsufficientStock {
            city_id: city,
            id: "palisada".to_owned(),
        },
    );
}

#[test]
fn client_cost_field_is_ignored_and_refused_items_stay_refused() {
    // Klient przysyla `koszt` w JSON: pole spoza kontraktu komendy jest pomijane (koszt liczy silnik).
    // Fresh city bez technologii: `stolarnia` nie jest dozwolona, wiec nawet z podanym kosztem 0 odmowa i brak zmian.
    let mut adapter = CivEngineAdapter::default();
    adapter
        .execute(EngineCommand::CreateSession {
            params: StartGameParams::default(),
        })
        .expect("create");
    adapter
        .execute(EngineCommand::FoundFirstCity { position: None })
        .expect("found");
    let adapter_city = human_city(adapter.state());
    let before = adapter.state().clone();
    let wire = serde_json::json!({
        "kind": "enqueue_city_production",
        "city_id": adapter_city,
        "item_kind": "budynek",
        "id": "stolarnia",
        "koszt": 0.0
    });
    let command: EngineCommand = serde_json::from_value(wire).expect("wire command");
    assert_eq!(
        command,
        EngineCommand::EnqueueCityProduction {
            city_id: adapter_city,
            item_kind: PlayableProductionKind::Budynek,
            id: "stolarnia".to_owned(),
        }
    );
    let error = adapter.execute(command).expect_err("no tech, no build");
    assert!(
        error
            .message
            .starts_with("building stolarnia is not allowed"),
        "{}",
        error.message
    );
    assert_eq!(adapter.state(), &before);
}

#[test]
fn bridge_adapters_share_the_queue_contract() {
    let create = EngineCommand::CreateSession {
        params: StartGameParams::default(),
    };
    let mut civ = CivEngineAdapter::default();
    let mut mock = MockEngineAdapter::default();
    civ.execute(create.clone()).expect("civ create");
    mock.execute(create).expect("mock create");
    civ.execute(EngineCommand::FoundFirstCity { position: None })
        .expect("civ found");
    mock.execute(EngineCommand::FoundFirstCity { position: None })
        .expect("mock found");
    let city = human_city(civ.state());
    assert_eq!(city, human_city(mock.state()));

    // Bez sesji mock odrzuca komende kolejki (kontrakt mostu: jak anulowanie marszu).
    let mut empty_mock = MockEngineAdapter::default();
    let error = empty_mock
        .execute(EngineCommand::EnqueueCityProduction {
            city_id: city,
            item_kind: PlayableProductionKind::Budynek,
            id: "stolarnia".to_owned(),
        })
        .expect_err("no session");
    assert_eq!(error.message, "create session before queueing production");

    // Ta sama sekwencja odmow w obu adapterach daje ten sam komunikat i ten sam stan.
    let sequence = [
        EngineCommand::EnqueueCityProduction {
            city_id: city,
            item_kind: PlayableProductionKind::Budynek,
            id: "stolarnia".to_owned(),
        },
        EngineCommand::PromoteCityProduction {
            city_id: city,
            index: 0,
        },
        EngineCommand::RemoveCityProduction {
            city_id: city,
            index: 7,
        },
        EngineCommand::SetCityProductionPaused {
            city_id: city,
            paused: true,
        },
    ];
    for command in sequence {
        let civ_result = civ.execute(command.clone()).map_err(|e| e.message);
        let mock_result = mock.execute(command).map_err(|e| e.message);
        assert_eq!(civ_result, mock_result);
    }
    assert_eq!(civ.state(), mock.state());
}

/// Scenariusz testowy (technologie, zapas i postep frontu przez settery): zbankowany postep przetrwa zapis
/// i odczyt, a `advance_turn` nie zmienia kolejki gracza.
#[test]
fn scenario_banked_progress_survives_save_load_and_advance_turn() {
    let (mut game, city) = game_with_city();
    building(&mut game, city, "stolarnia").expect("add");
    building(&mut game, city, "palisada").expect("add");
    game.set_city_production_front_progress_for_scenario(city, 3.0)
        .expect("progress");
    game.remove_city_production(city, 1).expect("remove");
    building(&mut game, city, "palisada").expect("re-add");
    let before = game.state().clone();
    let human_before = (
        queue_ids(game.state(), city),
        game.state().city_prod_by_city.clone(),
    );

    let save = game.save_json().expect("save");
    let (loaded, _report) = PlayableGame::load_json(&save).expect("load");
    assert_eq!(
        loaded.state().city_prod_by_city,
        before.city_prod_by_city,
        "queue after load"
    );
    assert_eq!(
        loaded.state().postep_budynkow_usuniete_by_city,
        before.postep_budynkow_usuniete_by_city,
        "banked progress after load"
    );

    game.advance_turn().expect("advance turn");
    assert_eq!(
        queue_ids(game.state(), city),
        human_before.0,
        "advance_turn keeps the human queue ids"
    );
    assert_eq!(
        game.state().city_prod_by_city[&civ_engine::CityId::new(city)].kolejka,
        human_before.1[&civ_engine::CityId::new(city)].kolejka,
        "advance_turn keeps the human queue items"
    );
}

#[test]
fn new_game_queue_survives_save_load_and_advance_turn() {
    // Zwykla nowa gra: PlayableGame::new + found_first_city(None), bez scenariuszy (technologie, zapas i postep
    // ustawiane tylko w testach z `game_with_city`). Jedyna dozwolona pozycja w stolicy to `palac`.
    // Ograniczenie na zwyklej grze (zapisane w raporcie R3): ⇈ (promote) wymaga dwoch pozycji, wiec ten test go nie
    // wykonuje; przenoszenie na poczatek jest pokryte przez `queue_commands_change_the_queue_in_web_order`.
    let mut game = PlayableGame::new(StartGameParams::default()).expect("new game");
    game.found_first_city(None).expect("first city");
    let city = human_city(game.state());
    let key = civ_engine::CityId::new(city);
    assert_eq!(
        game.player_buildable_building_ids(city).expect("buildable"),
        ["palac"]
    );

    building(&mut game, city, "palac").expect("enqueue palac");
    assert_eq!(queue_ids(game.state(), city), ["palac"]);
    let prod_before = game.state().city_prod_by_city.clone();
    assert!(game.state().postep_budynkow_usuniete_by_city.is_empty());

    let save = game.save_json().expect("save");
    let (loaded, _report) = PlayableGame::load_json(&save).expect("load");
    assert_eq!(
        loaded.state().city_prod_by_city,
        prod_before,
        "queue after load"
    );
    assert!(loaded.state().postep_budynkow_usuniete_by_city.is_empty());

    game.advance_turn().expect("advance turn");
    // D6-104: web `advanceProduction` (`main.ts:39765-39779`) adds the Work of the city to the queue front; the value
    // is the web vector of this new game (`p6_ekonomia_vectors`, scenario `default-build`).
    let web: serde_json::Value =
        serde_json::from_str(include_str!("p6_ekonomia_vectors/ekonomia-expected.json"))
            .expect("oracle json");
    let web = &web["scenarios"]["default-build"][0];
    assert_eq!(
        game.state().city_prod_by_city[&key].kolejka,
        prod_before[&key].kolejka,
        "advance_turn keeps the human queue (before the pause step below)"
    );
    assert_eq!(
        Some(game.state().city_prod_by_city[&key].postep),
        web["progress"].as_f64(),
        "web queue progress"
    );

    // K5 na tej samej zwyklej grze: wstrzymanie produkcji (flaga `wstrzymana`) przechodzi zapis, odczyt i advance_turn.
    game.set_city_production_paused(city, true).expect("pause");
    assert_eq!(
        game.state().city_prod_by_city[&key].wstrzymana,
        Some(true),
        "pause flag set"
    );
    let save = game.save_json().expect("save paused");
    let (loaded, _report) = PlayableGame::load_json(&save).expect("load paused");
    assert_eq!(
        loaded.state().city_prod_by_city[&key].wstrzymana,
        Some(true),
        "pause flag after load"
    );
    assert_eq!(
        queue_ids(loaded.state(), city),
        ["palac"],
        "queue after load while paused"
    );
    game.advance_turn().expect("advance turn while paused");
    assert_eq!(
        game.state().city_prod_by_city[&key].wstrzymana,
        Some(true),
        "advance_turn keeps the pause flag"
    );

    // Usuniecie pozycji 0 (`palac`, bez kosztu surowcowego): kolejka pusta, po zapisie i odczycie tez pusta.
    game.remove_city_production(city, 0).expect("remove palac");
    assert!(
        queue_ids(game.state(), city).is_empty(),
        "queue empty after remove"
    );
    let save = game.save_json().expect("save removed");
    let (loaded, _report) = PlayableGame::load_json(&save).expect("load removed");
    assert!(
        queue_ids(loaded.state(), city).is_empty(),
        "queue empty after load"
    );
    assert_eq!(
        loaded.state().city_prod_by_city[&key].wstrzymana,
        Some(true),
        "pause flag persists after remove and load"
    );
}
