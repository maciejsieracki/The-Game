//! R-CLAUDE-D4-CIV-PM-COUNT-20261230: the number of civilization types and of city states that the
//! wizard DTO gives to the map generator and to the start of the game, port vs the RUNNING web
//! (pin `07d2fbd72`, `applyMenuParams`, `main.ts:44429-44443`).
//!
//! Every case goes through the bridge: the JSON of a `create_session` command, as the Tauri shell
//! receives it. `counts` cases use the small fixture map (the counts are resolved before the map);
//! `games` cases generate the real map and compare its villages and the start plan.
//!
//! Vectors: `p6_d4_civ_pm_count_vectors/web-civ-pm-count.json`, written by `gen_civ_pm_count.mjs`
//! (usage in its header).

#[path = "../src/bridge.rs"]
#[allow(dead_code)]
mod bridge;

use bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand};
use civ_engine::domain::playable::{PlayableGame, PlayableState, StartGameParams};
use civ_engine::domain::playable_map_gen::{session_web_gen_options, OWNER_ID_SHIFT};
use serde_json::{json, Value};

const PIN: &str = "07d2fbd72f758705f8e1d59cc4968027ffbafe75";
const VECTORS: &str = include_str!("p6_d4_civ_pm_count_vectors/web-civ-pm-count.json");

fn vectors(section: &str) -> Vec<Value> {
    let file: Value = serde_json::from_str(VECTORS).expect("vectors json");
    assert_eq!(file["pin"], PIN);
    file[section].as_array().expect(section).clone()
}

/// Sends `create_session` with the wizard JSON; `Err` = the game does not start.
fn create_session(
    bridge: &mut EngineBridge<CivEngineAdapter>,
    params: &Value,
) -> Result<PlayableState, String> {
    let command: EngineCommand =
        serde_json::from_value(json!({ "kind": "create_session", "params": params }))
            .map_err(|error| error.to_string())?;
    bridge
        .handle(BridgeRequest::new("d4-civ-pm", command))
        .map_err(|error| format!("{error:?}"))?;
    Ok(bridge.adapter().state().clone())
}

/// The counts of the session and the counts it gives to the map generator.
fn counts(state: &PlayableState) -> Value {
    let generator = session_web_gen_options(&state.params);
    json!({
        "civTypesCount": state.params.civ_types_count,
        "cityStatesCount": state.params.city_states_count,
        "rivals": state.params.rivals,
        "generatorCivTypesCount": generator.civ_types_count,
        "generatorCityStatesCount": generator.city_states_count,
    })
}

#[test]
fn wizard_counts_reach_the_generator_input_as_in_web() {
    let cases = vectors("counts");
    assert_eq!(cases.len(), 103);
    let mut bridge = EngineBridge::new(CivEngineAdapter::with_fixture_map());
    let mut differences = Vec::new();
    for case in &cases {
        let name = case["name"].as_str().expect("name");
        let session = create_session(&mut bridge, &case["params"]);
        let web_starts = case["starts"].as_bool().expect("starts");
        match (session, web_starts) {
            (Ok(state), true) => {
                let ours = counts(&state);
                let web = json!({
                    "civTypesCount": case["civTypesCount"],
                    "cityStatesCount": case["cityStatesCount"],
                    "rivals": case["rivals"],
                    "generatorCivTypesCount": case["civTypesCount"],
                    "generatorCityStatesCount": case["cityStatesCount"],
                });
                if ours != web {
                    differences.push(format!("{name}: port {ours}, web {web}"));
                }
            }
            (Err(_), false) => {}
            (Ok(state), false) => differences.push(format!(
                "{name}: port starts with {}, web does not start",
                counts(&state)
            )),
            (Err(error), true) => differences.push(format!("{name}: port rejects: {error}")),
        }
    }
    assert!(
        differences.is_empty(),
        "{} of {} cases differ from web:\n{}",
        differences.len(),
        cases.len(),
        differences.join("\n")
    );
}

/// The generated villages and the start plan of the session, in the web shape (owner id = port - 1).
fn start_of(state: &PlayableState) -> Value {
    let mut villages: Vec<(u16, u16)> = state
        .map
        .features
        .hexes
        .iter()
        .filter(|hex| hex.village)
        .map(|hex| (hex.position.y(), hex.position.x()))
        .collect();
    villages.sort_unstable();
    let plan = state.start_plan.as_ref().expect("start plan");
    json!({
        "villages": villages.iter().map(|&(r, q)| json!([q, r])).collect::<Value>(),
        "start": [plan.player_start_hex.x(), plan.player_start_hex.y()],
        "aiOwners": plan.ai_owners.iter()
            .map(|a| json!([a.owner_id.get() - OWNER_ID_SHIFT, a.civ_id])).collect::<Value>(),
        "spawnCities": plan.spawn_cities.iter()
            .map(|c| json!([c.position.x(), c.position.y(), c.owner_id.get() - OWNER_ID_SHIFT, c.name]))
            .collect::<Value>(),
        "pendingRivals": plan.pending_same_type_rivals,
        "pendingRivalOwners": plan.pending_same_type_rival_owner_ids.iter()
            .map(|id| id.get() - OWNER_ID_SHIFT).collect::<Value>(),
    })
}

fn check_games(names: &[&str]) {
    let cases = vectors("games");
    assert_eq!(cases.len(), 9);
    // A bridge over a fixture game: its `create_session` takes the production path (map generator).
    let initial = PlayableGame::new_with_fixture_map(StartGameParams::default()).expect("fixture");
    let mut bridge = EngineBridge::new(CivEngineAdapter::from_game(initial));
    for name in names {
        let case = cases
            .iter()
            .find(|c| c["name"] == *name)
            .unwrap_or_else(|| panic!("no case {name}"));
        let state = create_session(&mut bridge, &case["params"])
            .unwrap_or_else(|error| panic!("{name}: {error}"));
        for field in ["civTypesCount", "cityStatesCount"] {
            assert_eq!(counts(&state)[field], case[field], "{name}: {field}");
        }
        let ours = start_of(&state);
        for (field, value) in ours.as_object().expect("object") {
            assert_eq!(value, &case[field], "{name}: {field}");
        }
    }
}

#[test]
fn switched_off_city_states_give_no_city_state_in_map_and_start() {
    check_games(&["game-off-slider", "game-off-no-counts"]);
}

#[test]
fn missing_or_zero_civ_types_start_with_the_map_size_default() {
    check_games(&["game-civ-missing", "game-civ-zero"]);
}

#[test]
fn text_or_oversized_civ_types_start_as_in_web() {
    check_games(&["game-civ-text", "game-civ-over-roster"]);
}

#[test]
fn city_state_fallbacks_and_maximum_start_as_in_web() {
    check_games(&[
        "game-states-default",
        "game-states-from-rivals",
        "game-states-over-max",
    ]);
}
