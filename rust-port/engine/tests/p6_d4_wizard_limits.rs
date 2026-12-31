//! D4 LIMITY-KREATORA: the new-game wizard limits over the bridge (`GetNewGameCatalog` with `new_game_limits`).
//! The rule itself is tested in `p6_d4_new_game_limits.rs`; here only the request and the answer.

#![allow(dead_code)]

#[path = "../src/bridge.rs"]
mod bridge;

use bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand, NewGameLimitsInput};
use serde_json::json;

#[test]
fn new_game_limits_request_is_additive_and_lowers_measured_menus() {
    let query = |map: &str, limits: Option<NewGameLimitsInput>| {
        let mut bridge = EngineBridge::new(CivEngineAdapter::default());
        let dispatch = bridge
            .handle(BridgeRequest::new(
                "limits-catalog",
                EngineCommand::GetNewGameCatalog {
                    map_size_menu_label: Some(map.to_owned()),
                    start_epoch_id: Some("kamien".to_owned()),
                    world_type_menu_label: None,
                    world_density_labels: None,
                    city_states_count_raw: None,
                    civ_matrix_civ_key: None,
                    civ_start_epochs: None,
                    civ_selected_epoch_id: None,
                    civ_availability_batch: None,
                    new_game_limits: limits,
                },
            ))
            .expect("read-only catalog query succeeds");
        serde_json::to_value(&dispatch.response).expect("response serializes")
    };

    // Without the new field: no `limits`, Malenki menu as in web (2, 3, 5).
    let plain = query("Malenki", None);
    let plain_queries = &plain["newGameCatalog"]["newGameQueries"];
    assert!(plain_queries.get("limits").is_none());
    assert_eq!(
        plain_queries["civTypes"]["civTypesMenuForMapLabel"]["opts"],
        json!(["2", "3", "5"])
    );

    // With the field: Kontynenty, land share 20%, 5 civilizations and 5 city-states chosen.
    let limited = query(
        "Malenki",
        Some(NewGameLimitsInput {
            world_type_menu_label: "Kontynenty".to_owned(),
            land_fraction_percent: 20,
            civ_types_count: Some(5),
            city_states_count: Some(5),
        }),
    );
    let queries = &limited["newGameCatalog"]["newGameQueries"];
    assert_eq!(queries["limits"]["measured"], json!(true));
    assert_eq!(queries["limits"]["civTypesMax"], json!(3));
    // City-states computed for the civ count AFTER lowering (3), not for the chosen 5.
    assert_eq!(queries["limits"]["cityStatesMax"], json!(3));
    assert_eq!(queries["limits"]["civTypesEffective"], json!(3));
    assert_eq!(queries["limits"]["cityStatesEffective"], json!(3));
    assert_eq!(
        queries["civTypes"]["civTypesMenuForMapLabel"]["opts"],
        json!(["2", "3"])
    );
    assert_eq!(queries["civTypes"]["defaultCivTypesFromMapLabel"], json!(3));
    assert_eq!(
        queries["miastaPanstwaMenuForMapLabel"]["opts"],
        json!(["3"])
    );
    assert_eq!(queries["defaultMiastaPanstwaFromMapLabel"], json!(3));

    // Standardowy: outside the measurement, no limit, menu as today.
    let standard = query(
        "Standardowy",
        Some(NewGameLimitsInput {
            world_type_menu_label: "Kontynenty".to_owned(),
            land_fraction_percent: 20,
            civ_types_count: Some(7),
            city_states_count: Some(7),
        }),
    );
    let standard_queries = &standard["newGameCatalog"]["newGameQueries"];
    assert_eq!(standard_queries["limits"]["measured"], json!(false));
    assert!(standard_queries["limits"].get("civTypesMax").is_none());
    assert_eq!(
        standard_queries["civTypes"]["civTypesMenuForMapLabel"]["opts"],
        json!(["4", "5", "7"])
    );
}

const LATER_EPOCHS: [&str; 2] = ["braz", "zelazo"]; // i18n-allow: game data epoch ids

/// Bronze and iron menus offer civ counts the stone menu does not (4 on Malenki, 7 on Maly): the same limit table
/// must cover them over the bridge too (Kontynenty, land share 20%).
#[test]
fn new_game_limits_cover_the_bronze_and_iron_menus() {
    let query = |map: &str, epoch: &str, civ: i64, city_states: i64| {
        let mut bridge = EngineBridge::new(CivEngineAdapter::default());
        let dispatch = bridge
            .handle(BridgeRequest::new(
                "limits-catalog",
                EngineCommand::GetNewGameCatalog {
                    map_size_menu_label: Some(map.to_owned()),
                    start_epoch_id: Some(epoch.to_owned()),
                    world_type_menu_label: None,
                    world_density_labels: None,
                    city_states_count_raw: None,
                    civ_matrix_civ_key: None,
                    civ_start_epochs: None,
                    civ_selected_epoch_id: None,
                    civ_availability_batch: None,
                    new_game_limits: Some(NewGameLimitsInput {
                        world_type_menu_label: "Kontynenty".to_owned(),
                        land_fraction_percent: 20,
                        civ_types_count: Some(civ),
                        city_states_count: Some(city_states),
                    }),
                },
            ))
            .expect("read-only catalog query succeeds");
        serde_json::to_value(&dispatch.response).expect("response serializes")["newGameCatalog"]
            ["newGameQueries"]
            .clone()
    };

    for epoch in LATER_EPOCHS {
        let small = query("Malenki", epoch, 4, 4);
        assert_eq!(small["limits"]["civTypesMax"], json!(3), "{epoch}");
        assert_eq!(small["limits"]["civTypesEffective"], json!(3), "{epoch}");
        assert_eq!(
            small["civTypes"]["civTypesMenuForMapLabel"]["opts"],
            json!(["3"]),
            "{epoch}"
        );
        assert_eq!(
            small["civTypes"]["defaultCivTypesFromMapLabel"],
            json!(3),
            "{epoch}"
        );

        let medium = query("Mały", epoch, 7, 4); // i18n-allow: game data label of the map-size menu
        assert_eq!(medium["limits"]["civTypesMax"], json!(6), "{epoch}");
        assert_eq!(medium["limits"]["civTypesEffective"], json!(5), "{epoch}");
        assert_eq!(
            medium["civTypes"]["civTypesMenuForMapLabel"]["opts"],
            json!(["4", "5"]),
            "{epoch}"
        );
    }
}
