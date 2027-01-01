//! R-CLAUDE-D4-MIASTA-PANSTWA-ROZMIESZCZENIE-20261231: the city states of a new session (positions,
//! owners, count) after the player founds the first city, port vs the RUNNING web (pin `07d2fbd72`).
//! The matrix is 4 world types x 3 game difficulties x 5 values of the wizard's "city-state difficulty"
//! (not set, easy, normal, hard, off), each with a civilisation whose AI profile makes its own city
//! states defensive type copies and one whose profile does not (`civ-matrix.json`, `ai_profil_obronna`).
//!
//! Every case goes through the bridge: the wizard JSON of a `create_session` command, then
//! `found_first_city` on the start hex of the plan. The map hash and the counts are compared first, so a
//! difference of the input can not pass for a difference of the placement.
//!
//! Vectors: `p6_d4_city_states_vectors/web-city-states.json`, written by `gen_d4_city_states.mjs` (usage
//! in its header). `D4_CITY_STATE_VECTORS=<file>` runs the same comparison on other vectors.

#[path = "../src/bridge.rs"]
#[allow(dead_code)]
mod bridge;

use std::collections::{BTreeMap, BTreeSet};

use bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand};
use civ_engine::domain::map_generator::{GeneratedMap, Terrain};
use civ_engine::domain::playable::{PlayableGame, PlayableState, StartGameParams};
use civ_engine::domain::playable_map_gen::{
    session_generated_map, session_web_gen_options, OWNER_ID_SHIFT,
};
use civ_engine::domain::PlayerId;
use serde_json::{json, Value};

const PIN: &str = "07d2fbd72f758705f8e1d59cc4968027ffbafe75";
const VECTORS: &str = include_str!("p6_d4_city_states_vectors/web-city-states.json");
const WORLD_TYPES: [&str; 4] = ["kontynenty", "pangea", "wyspy", "ziemia"];

fn vectors() -> Value {
    let raw = match std::env::var("D4_CITY_STATE_VECTORS") {
        Ok(path) => std::fs::read_to_string(path).expect("vectors file"),
        Err(_) => VECTORS.to_owned(),
    };
    let file: Value = serde_json::from_str(&raw).expect("vectors json");
    assert_eq!(file["pin"], PIN);
    file
}

fn list<'a>(v: &'a Value, key: &str) -> &'a Vec<Value> {
    v[key]
        .as_array()
        .unwrap_or_else(|| panic!("{key}: list expected"))
}

/// FNV-1a over terrain, forest and river of all hexes (row-major), as `mapHash` in the generator.
fn map_hash(map: &GeneratedMap) -> u32 {
    let mut hash = 0x811c_9dc5_u32;
    for tile in &map.tiles {
        let terrain = match tile.terrain {
            Terrain::Sea => b'S',
            Terrain::ShallowSea => b's',
            Terrain::Grassland => b'L',
            Terrain::Plains => b'R',
            Terrain::Desert => b'P',
            Terrain::Hills => b'W',
            Terrain::Mountains => b'G',
            Terrain::Polar => b'X',
        };
        let forest = if tile.forest { b'F' } else { b'.' };
        let river = if tile.river { b'1' } else { b'0' };
        for byte in [terrain, forest, river] {
            hash = (hash ^ u32::from(byte)).wrapping_mul(0x0100_0193);
        }
    }
    hash
}

fn web_owner(owner: PlayerId) -> u64 {
    owner.get() - OWNER_ID_SHIFT
}

fn web_owners<'a>(owners: impl IntoIterator<Item = &'a PlayerId>) -> Vec<u64> {
    let mut ids: Vec<u64> = owners.into_iter().map(|id| web_owner(*id)).collect();
    ids.sort_unstable();
    ids
}

/// The session after `create_session` with the wizard JSON and the founding of the first city.
fn session(bridge: &mut EngineBridge<CivEngineAdapter>, params: &Value) -> PlayableState {
    for command in [
        json!({ "kind": "create_session", "params": params }),
        json!({ "kind": "found_first_city" }),
    ] {
        let command: EngineCommand = serde_json::from_value(command).expect("command");
        bridge
            .handle(BridgeRequest::new("d4-city-states", command))
            .unwrap_or_else(|error| panic!("{params}: {error:?}"));
    }
    bridge.adapter().state().clone()
}

/// The session in the shape of a web result (owner id = port id minus [`OWNER_ID_SHIFT`]).
fn session_result(state: &PlayableState, map_hash: u32) -> Value {
    let plan = state.start_plan.as_ref().expect("start plan");
    let city_states: BTreeSet<PlayerId> = plan
        .simplified_diplomacy_owners
        .iter()
        .chain(plan.typ_city_copy_owners.iter())
        .copied()
        .collect();
    let mut owners: Vec<(u64, &str, &str)> = plan
        .ai_owners
        .iter()
        .map(|a| {
            (
                web_owner(a.owner_id),
                a.civ_id.as_str(),
                a.display_name.as_str(),
            )
        })
        .collect();
    owners.sort_unstable();
    let cities: Vec<Value> = state
        .cities
        .iter()
        .map(|c| {
            json!([
                web_owner(c.owner_id),
                c.position.x(),
                c.position.y(),
                c.name,
                city_states.contains(&c.owner_id)
            ])
        })
        .collect();
    let units: Vec<Value> = state
        .units
        .iter()
        .filter(|u| city_states.contains(&u.owner_id))
        .map(|u| json!([web_owner(u.owner_id), u.position.x(), u.position.y()]))
        .collect();
    json!({
        "civTypesCount": state.params.civ_types_count,
        "cityStatesCount": state.params.city_states_count,
        "mapHash": map_hash,
        "start": [plan.player_start_hex.x(), plan.player_start_hex.y()],
        "cities": cities,
        "owners": owners,
        "simplifiedDiplomacyOwners": web_owners(&plan.simplified_diplomacy_owners),
        "typCityCopyOwners": web_owners(&plan.typ_city_copy_owners),
        "clusterCapitalOwnerIds": web_owners(&plan.cluster_capital_owner_ids),
        "cityStateUnits": units,
    })
}

/// Compares every case of one world type; returns the number of compared cases.
fn check_world_type(world_type: &str) -> usize {
    let file = vectors();
    let results = list(&file, "results");
    let initial = PlayableGame::new_with_fixture_map(StartGameParams::default()).expect("fixture");
    // A bridge over a fixture game: its `create_session` takes the production path (map generator).
    let mut bridge = EngineBridge::new(CivEngineAdapter::from_game(initial));
    let mut map_hashes: BTreeMap<String, u32> = BTreeMap::new();
    let mut compared = 0;
    let mut differences = Vec::new();
    for case in list(&file, "cases") {
        if case["params"]["typSwiata"] != world_type {
            continue;
        }
        let name = case["name"].as_str().expect("name");
        let state = session(&mut bridge, &case["params"]);
        let plan = state.start_plan.as_ref().expect("start plan");
        let key = format!(
            "{}/{:?}",
            state.params.seed,
            session_web_gen_options(&state.params)
        );
        let hash = *map_hashes.entry(key).or_insert_with(|| {
            map_hash(&session_generated_map(&state.params, plan.map_generator).expect("map"))
        });
        let port = session_result(&state, hash);
        let index = usize::try_from(case["result"].as_u64().expect("result")).expect("index");
        let web = &results[index];
        // Input first: a different map or count makes the placement comparison meaningless.
        let input: Vec<&str> = ["mapHash", "civTypesCount", "cityStatesCount", "start"]
            .into_iter()
            .filter(|key| port[*key] != web[*key])
            .collect();
        if !input.is_empty() {
            differences.push(format!("{name}: input differs in {input:?}"));
        }
        for (key, value) in port.as_object().expect("object") {
            if value != &web[key.as_str()] {
                differences.push(format!("{name}: {key}: port {value}, web {}", web[key]));
            }
        }
        compared += 1;
    }
    assert!(compared > 0, "{world_type}: no cases");
    println!(
        "{world_type}: {compared} cases, {} differences",
        differences.len()
    );
    assert!(
        differences.is_empty(),
        "{world_type}: {} differences in {compared} cases:\n{}",
        differences.len(),
        differences.join("\n")
    );
    compared
}

#[test]
fn city_states_of_continents_match_web() {
    check_world_type("kontynenty");
}

#[test]
fn city_states_of_pangea_match_web() {
    check_world_type("pangea");
}

#[test]
fn city_states_of_islands_match_web() {
    check_world_type("wyspy");
}

#[test]
fn city_states_of_earth_match_web() {
    check_world_type("ziemia");
}

/// Guards the matrix of the committed vectors: every world type with every difficulty pair, no city state
/// when switched off, and city-state start units that really follow the difficulty.
#[test]
fn city_state_vectors_cover_all_world_types_and_difficulties() {
    let file: Value = serde_json::from_str(VECTORS).expect("vectors json");
    let results = list(&file, "results");
    let mut pairs = BTreeSet::new();
    let mut units_per_city_state: BTreeMap<(String, String), BTreeSet<usize>> = BTreeMap::new();
    for case in list(&file, "cases") {
        let params = &case["params"];
        let web = &results[usize::try_from(case["result"].as_u64().expect("result")).unwrap()];
        let world_type = params["typSwiata"].as_str().expect("type").to_owned();
        let difficulty = params["difficulty"]
            .as_str()
            .expect("difficulty")
            .to_owned();
        let override_level = params["advanced"]["cityStateDifficultyOverride"]
            .as_str()
            .unwrap_or("auto")
            .to_owned();
        let city_states = list(web, "cities").iter().filter(|c| c[4] == true).count();
        if override_level == "off" {
            assert_eq!(city_states, 0, "{}", case["name"]);
        } else {
            assert!(city_states >= 8, "{}: {city_states}", case["name"]);
            units_per_city_state
                .entry((override_level.clone(), difficulty.clone()))
                .or_default()
                .insert(list(web, "cityStateUnits").len());
        }
        pairs.insert((world_type, difficulty, override_level));
    }
    assert_eq!(pairs.len(), WORLD_TYPES.len() * 3 * 5);
    let distinct: BTreeSet<&BTreeSet<usize>> = units_per_city_state.values().collect();
    assert!(distinct.len() >= 3, "{units_per_city_state:?}");
}
