//! R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (K3): wektory `tests/p6_produkcja_kolejka_vectors/vectors.json`
//! wygenerowane przez `gen.mjs` z kodu pinu `07d2fbd72` (`gra/src/game/production.ts`: enqueue, dequeue,
//! promoteToFront, setPaused, bankRemovedBuildingProgress, withdrawBankedBuildingProgress).
//!
//! Test NIE zapisuje kolejki wprost: kazda akcja wykonuje komende silnika (`PlayableGame`), a po kazdej porownujemy
//! stan z wektorem co do bitu (kolejka w kolejnosci, postep frontu, `wstrzymana`, zbankowany postep budynkow).
//! Ustawienia scenariusza (technologie, zapas, zbudowane budynki, postep frontu) sa wpisywane przez jawne settery
//! scenariusza, bo produkcja gracza nie ma jeszcze fazy postepu (D6-17). Lista dozwolonych budynkow pochodzi
//! z silnika; test sprawdza, ze kazdy id z puli wektora jest dozwolony.

use std::collections::BTreeMap;

use civ_engine::domain::city_capture_apply::PlayableProductionKind;
use civ_engine::{PlayableGame, StartGameParams};
use serde_json::Value;

const VECTORS: &str = include_str!("p6_produkcja_kolejka_vectors/vectors.json");

fn city_of_player(game: &PlayableGame) -> u64 {
    game.state()
        .cities
        .iter()
        .find(|city| city.owner_id.get() == 1)
        .expect("human city after found_first_city")
        .id
        .get()
}

/// Stan kolejki miasta w formie porownywalnej z wektorem (kolejnosc id, postep, wstrzymana, zbankowane).
fn observed(
    game: &PlayableGame,
    city: u64,
) -> (Vec<String>, f64, Option<bool>, BTreeMap<String, f64>) {
    let state = game.state();
    let key = civ_engine::CityId::new(city);
    let (ids, postep, paused) = match state.city_prod_by_city.get(&key) {
        Some(prod) => (
            prod.kolejka.iter().map(|item| item.id.clone()).collect(),
            prod.postep,
            prod.wstrzymana,
        ),
        None => (Vec::new(), 0.0, None),
    };
    let banked = state
        .postep_budynkow_usuniete_by_city
        .get(&key)
        .map(|map| map.0.clone())
        .unwrap_or_default();
    (ids, postep, paused, banked)
}

fn expected_ids(expect: &Value) -> Vec<String> {
    expect["kolejka"]
        .as_array()
        .expect("kolejka array")
        .iter()
        .map(|v| v.as_str().expect("id").to_owned())
        .collect()
}

fn expected_banked(expect: &Value) -> BTreeMap<String, f64> {
    expect["banked"]
        .as_object()
        .expect("banked object")
        .iter()
        .map(|(k, v)| (k.clone(), v.as_f64().expect("banked number")))
        .collect()
}

fn expected_paused(expect: &Value) -> Option<bool> {
    match &expect["wstrzymana"] {
        Value::Null => None,
        Value::Bool(b) => Some(*b),
        other => panic!("wstrzymana: {other:?}"),
    }
}

#[test]
fn vectors_from_pinned_web_match_engine_commands_bit_for_bit() {
    let doc: Value = serde_json::from_str(VECTORS).expect("vectors.json parses");
    assert_eq!(
        doc["_pin"].as_str(),
        Some("07d2fbd72f758705f8e1d59cc4968027ffbafe75"),
        "vectors come from the pinned web"
    );
    let scenarios = doc["scenarios"].as_array().expect("scenarios");
    assert_eq!(scenarios.len(), 10);
    let mut steps_total = 0_usize;
    for scenario in scenarios {
        let name = scenario["name"].as_str().expect("name");
        let mut game = PlayableGame::new(StartGameParams::default()).expect("new game");
        game.found_first_city(None).expect("first city");
        let city = city_of_player(&game);
        let techs: Vec<&str> = scenario["setup"]["techs"]
            .as_array()
            .expect("techs")
            .iter()
            .map(|v| v.as_str().expect("tech"))
            .collect();
        game.set_human_researched_techs_for_scenario(&techs);
        let stock: Vec<(String, f64)> = scenario["setup"]["stock"]
            .as_array()
            .expect("stock")
            .iter()
            .map(|pair| {
                (
                    pair[0].as_str().expect("key").to_owned(),
                    pair[1].as_f64().expect("amount"),
                )
            })
            .collect();
        let stock_refs: Vec<(&str, f64)> = stock.iter().map(|(k, v)| (k.as_str(), *v)).collect();
        game.set_city_stock_for_scenario(city, &stock_refs)
            .expect("stock setter");
        let allowed = game.player_buildable_building_ids(city).expect("allowed");
        for id in scenario["setup"]["pool"].as_array().expect("pool") {
            let id = id.as_str().expect("pool id");
            assert!(
                allowed.iter().any(|a| a == id),
                "{name}: pool id {id} must be allowed by the engine, allowed={allowed:?}"
            );
        }
        for (index, step) in scenario["steps"]
            .as_array()
            .expect("steps")
            .iter()
            .enumerate()
        {
            steps_total += 1;
            let accepted = step["accepted"].as_bool().unwrap_or(true);
            let result = match step["op"].as_str().expect("op") {
                "enqueue" => game.enqueue_city_production(
                    city,
                    PlayableProductionKind::Budynek,
                    step["id"].as_str().expect("id"),
                ),
                "remove" => {
                    game.remove_city_production(city, step["index"].as_u64().expect("index"))
                }
                "promote" => {
                    game.promote_city_production(city, step["index"].as_u64().expect("index"))
                }
                "pause" => {
                    game.set_city_production_paused(city, step["paused"].as_bool().expect("paused"))
                }
                "front_progress" => game.set_city_production_front_progress_for_scenario(
                    city,
                    step["value"].as_f64().expect("value"),
                ),
                other => panic!("unknown op {other}"),
            };
            assert_eq!(
                result.is_ok(),
                accepted,
                "{name} step {index} ({} {}): engine acceptance differs from the web: {:?}",
                step["op"],
                step["id"],
                result
            );
            let (ids, postep, paused, banked) = observed(&game, city);
            let expect = &step["expect"];
            assert_eq!(
                ids,
                expected_ids(expect),
                "{name} step {index}: queue order"
            );
            assert_eq!(
                postep.to_bits(),
                expect["postep"].as_f64().expect("postep").to_bits(),
                "{name} step {index}: front postep (bits)"
            );
            assert_eq!(
                paused,
                expected_paused(expect),
                "{name} step {index}: wstrzymana"
            );
            let expected = expected_banked(expect);
            assert_eq!(
                banked.keys().collect::<Vec<_>>(),
                expected.keys().collect::<Vec<_>>(),
                "{name} step {index}: banked keys"
            );
            for (key, value) in &expected {
                assert_eq!(
                    banked[key].to_bits(),
                    value.to_bits(),
                    "{name} step {index}: banked {key} (bits)"
                );
            }
        }
    }
    assert_eq!(steps_total, 383, "vector count is fixed by gen.mjs");
}
