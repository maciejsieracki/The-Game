//! R-CLAUDE-D4-NAZWY-MIAST-KLASTER: names of the start cities, port vs the RUNNING web
//! (pin 07d2fbd72), slot by slot. Two layers are compared on the same maps and options:
//! (a) names of the cluster spawn plan (`buildClusterSpawnPlan`, `map/cluster-spawn.ts:408-430`),
//! (b) cities of the session after the player founds the first city on the plan hex
//!     (`tryFoundPlayerCityAt` with the city-state and foreign cluster spawns, `main.ts:16445`).
//! Vectors: `p6_d4_start_city_names_vectors/web-start-city-names.json` from
//! `gen_d4_start_city_names_vectors.mjs`. Map and slot positions are asserted before the names, so a
//! map difference can not pass for a name difference.

use std::collections::{BTreeSet, HashSet};

use civ_engine::data::civilizations::{parse_city_names_pools, parse_civs};
use civ_engine::domain::map_generator::{GeneratedMap, Terrain, WorldType};
use civ_engine::domain::mapgen::cluster_compute::{
    build_cluster_spawn_plan, BuildClusterSpawnInput, ClusterSpawnPlan,
};
use civ_engine::domain::mapgen::generate::{generate, hex_record_to_generated_map};
use civ_engine::domain::mapgen::params::{
    menu_label_to_dims, DensityTier, Difficulty, WorldGenOptions, WorldGenerationPreset,
};
use civ_engine::domain::playable::{
    PlayableAdvancedParams, PlayableGame, PlayableStartPlan, PlayableWorldDensity, StartGameParams,
};
use civ_engine::domain::playable_map_gen::{playable_map_from_generated, OWNER_ID_SHIFT};
use civ_engine::PlayerId;
use serde_json::{json, Value};

const VECTORS: &str = include_str!("p6_d4_start_city_names_vectors/web-start-city-names.json");

fn text<'a>(v: &'a Value, key: &str) -> &'a str {
    v[key]
        .as_str()
        .unwrap_or_else(|| panic!("{key}: string expected"))
}

fn int(v: &Value, key: &str) -> i64 {
    v[key]
        .as_i64()
        .unwrap_or_else(|| panic!("{key}: integer expected"))
}

fn world_type(typ: &str) -> WorldType {
    match typ {
        "kontynenty" => WorldType::Continents,
        "pangea" => WorldType::Pangea,
        "wyspy" => WorldType::Islands,
        "ziemia" => WorldType::Earth,
        other => panic!("unknown world type {other}"),
    }
}

/// The same web `genOpts` object the vector generator passed to `generujSwiat`.
fn gen_options(case: &Value) -> WorldGenOptions {
    let tier = |key: &str| DensityTier::from_key(text(&case["density"], key)).expect("tier");
    WorldGenOptions {
        world_density: Some(WorldGenerationPreset {
            resources: tier("resources"),
            rivers: tier("rivers"),
            desert: tier("desert"),
            forest: tier("forest"),
            relief: tier("relief"),
        }),
        map_size_menu_label: Some(text(case, "size").to_owned()),
        land_fraction: Some(int(case, "landPercent") as f64 / 100.0),
        difficulty: Some(match text(case, "difficulty") {
            "easy" => Difficulty::Easy,
            "normal" => Difficulty::Normal,
            "hard" => Difficulty::Hard,
            other => panic!("unknown difficulty {other}"),
        }),
        civ_types_count: Some(int(case, "civTypes")),
        city_states_count: Some(int(case, "cityStates")),
        village_rewards_enabled: Some(true),
    }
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

fn generated_map(case: &Value) -> GeneratedMap {
    let (width, height) = menu_label_to_dims(text(case, "size"));
    assert_eq!((width, height), (int(case, "width"), int(case, "height")));
    let (width, height) = (width as u32, height as u32);
    let seed = u32::try_from(int(case, "seed")).expect("seed");
    let typ = world_type(text(case, "typ"));
    let world = generate(width, height, seed, typ, Some(&gen_options(case)));
    hex_record_to_generated_map(&world.hexes, width, height, seed, typ)
}

fn cases() -> Vec<Value> {
    let vectors: Value = serde_json::from_str(VECTORS).expect("vectors parse");
    vectors["cases"].as_array().expect("cases").clone()
}

fn tag(case: &Value) -> String {
    format!(
        "{}/{}/{} {}",
        text(case, "size"),
        text(case, "typ"),
        case["seed"],
        text(case, "civ")
    )
}

fn preferred(case: &Value) -> Vec<String> {
    let list = case["preferred"].as_array().expect("preferred");
    list.iter()
        .map(|v| v.as_str().expect("civ id").to_owned())
        .collect()
}

fn assert_same_map(case: &Value, map: &GeneratedMap) {
    assert_eq!(
        i64::from(map_hash(map)),
        int(case, "mapHash"),
        "{}: map differs from web",
        tag(case)
    );
}

fn spawn_plan(case: &Value, map: &GeneratedMap) -> ClusterSpawnPlan {
    let civs = parse_civs().expect("civs parse");
    let pools = parse_city_names_pools().expect("pools parse");
    build_cluster_spawn_plan(&BuildClusterSpawnInput {
        map,
        civs: &civs,
        seed: map.seed,
        player_typ: text(case, "civ"),
        rywale_na_klaster: int(case, "cityStates"),
        aktywne_typy: Some(int(case, "civTypes")),
        start_epoch_id: Some(text(case, "epoch")),
        city_names_pools: Some(&pools),
        preferred_civ_ids: Some(&preferred(case)),
    })
    .unwrap_or_else(|e| panic!("{}: port fails ({e}), web does not", tag(case)))
}

/// Vector rows whose last cell is the name, split into (row without the name, name).
fn split_names(rows: &Value) -> (Vec<Value>, Vec<String>) {
    let rows = rows.as_array().expect("rows");
    rows.iter()
        .map(|row| {
            let mut cells = row.as_array().expect("row").clone();
            let name = cells.pop().expect("name");
            (
                Value::from(cells),
                name.as_str().expect("name text").to_owned(),
            )
        })
        .unzip()
}

fn name_differences(tag: &str, port: &[String], web: &[String]) -> Vec<String> {
    let pairs = port.iter().zip(web).enumerate();
    pairs
        .filter(|(_, (p, w))| p != w)
        .map(|(i, (p, w))| format!("{tag}: slot {i}: port {p:?} != web {w:?}"))
        .collect()
}

#[test]
fn vectors_cover_overlapping_name_pools() {
    let cases = cases();
    let seeds: BTreeSet<i64> = cases.iter().map(|c| int(c, "seed")).collect();
    let types: BTreeSet<&str> = cases.iter().map(|c| text(c, "typ")).collect();
    assert!(seeds.len() >= 6 && types.len() >= 3);
    // `overlap` = names that a per-civilization set hands out twice (player capital + slots).
    let overlapping = cases
        .iter()
        .filter(|c| !c["overlap"].as_array().expect("overlap").is_empty())
        .count();
    assert!(overlapping >= 1, "no case with overlapping pools");
}

#[test]
fn cluster_plan_names_match_web() {
    let mut errors = Vec::new();
    for case in cases() {
        let tag = tag(&case);
        let map = generated_map(&case);
        assert_same_map(&case, &map);
        let plan = spawn_plan(&case, &map);
        let start = plan.player_start_hex;
        assert_eq!(json!([start.q, start.r]), case["planStart"], "{tag}: start");
        let (web_slots, web_names) = split_names(&case["slots"]);
        let slots: Vec<Value> = plan
            .slots
            .iter()
            .map(|s| {
                json!([
                    s.owner_id.get(),
                    s.hex.q,
                    s.hex.r,
                    s.typ,
                    s.is_cluster_capital
                ])
            })
            .collect();
        assert_eq!(slots, web_slots, "{tag}: slots differ from web");

        if plan.player_start_city_name != text(&case, "playerName") {
            errors.push(format!(
                "{tag}: player capital {:?}",
                plan.player_start_city_name
            ));
        }
        let names: Vec<String> = plan.slots.iter().map(|s| s.city_name.clone()).collect();
        errors.extend(name_differences(&tag, &names, &web_names));
    }
    assert!(errors.is_empty(), "{}", errors.join("\n"));
}

fn session_params(case: &Value) -> StartGameParams {
    let count = |key: &str| u16::try_from(int(case, key)).expect("count");
    let tier = |key: &str| text(&case["density"], key).to_owned();
    let land = u8::try_from(int(case, "landPercent")).expect("land");
    StartGameParams {
        civ_id: text(case, "civ").to_owned(),
        epoch_id: text(case, "epoch").to_owned(),
        difficulty: match text(case, "difficulty") {
            "easy" => "Łatwy",
            "normal" => "Normalny",
            _ => "Trudny",
        }
        .to_owned(),
        map_size: text(case, "size").to_owned(),
        world_type_id: text(case, "typ").to_owned(),
        seed: u32::try_from(int(case, "seed")).expect("seed"),
        civ_types_count: count("civTypes"),
        city_states_count: count("cityStates"),
        world_density: PlayableWorldDensity {
            resources: tier("resources"),
            rivers: tier("rivers"),
            desert: tier("desert"),
            forest: tier("forest"),
            relief: tier("relief"),
        },
        land_fraction_percent: land,
        advanced: PlayableAdvancedParams {
            land_fraction_percent: land,
            land_fraction_custom: true,
            ..PlayableAdvancedParams::default()
        },
        selected_ai_civ_ids: preferred(case),
        ..StartGameParams::default()
    }
}

/// A web city row `[owner, q, r]` of a civilisation whose capital does not stand in the session, other than a
/// capital slot of the plan: the port does not found it.
fn is_dropped_city_state(game: &PlayableGame, plan: &PlayableStartPlan, row: &Value) -> bool {
    let owner = PlayerId::new(row[0].as_u64().expect("owner") + OWNER_ID_SHIFT);
    let civ_of = |id: PlayerId| {
        plan.ai_owners
            .iter()
            .find(|entry| entry.owner_id == id)
            .map(|entry| entry.civ_id.clone())
    };
    let Some(civ) = civ_of(owner) else {
        return false;
    };
    civ != game.state().params.civ_id
        && !plan.cluster_capital_owner_ids.contains(&owner)
        && !game
            .state()
            .cities
            .iter()
            .any(|c| c.is_capital && civ_of(c.owner_id) == Some(civ.clone()))
}

#[test]
fn session_start_city_names_match_web() {
    let mut errors = Vec::new();
    // Web rows left out by the approved deviation, as `(case, row)`; the exact list length is asserted below.
    let mut dropped: Vec<String> = Vec::new();
    for case in cases() {
        let tag = tag(&case);
        let params = session_params(&case);
        let map = generated_map(&case);
        assert_same_map(&case, &map);
        let mut game = PlayableGame::new(params).expect("session");
        let web_map = playable_map_from_generated(&map).expect("session map");
        assert!(
            game.state().map.tiles == web_map.tiles,
            "{tag}: session map differs from web"
        );
        game.found_first_city(None).expect("first city");
        // Order of founding; port owner ids = web ids + OWNER_ID_SHIFT.
        let cities = &game.state().cities;
        let founded: Vec<Value> = cities
            .iter()
            .map(|c| {
                let owner = c.owner_id.get() - OWNER_ID_SHIFT;
                json!([owner, c.position.x(), c.position.y()])
            })
            .collect();
        let (web_cities, web_names) = split_names(&case["cities"]);
        // R-CLAUDE-D4-STOLICA-PIERWSZA-20261231 (approved deviation from the web, pin `07d2fbd72`): without its
        // capital a civilisation gets no city states. Only those web rows are left out; order, multiplicity,
        // positions and names of every other city stay compared.
        let plan = game.state().start_plan.clone().expect("start plan");
        let (web_cities, web_names): (Vec<Value>, Vec<String>) = web_cities
            .into_iter()
            .zip(web_names)
            .filter(|(row, _)| {
                let skip = is_dropped_city_state(&game, &plan, row);
                if skip {
                    dropped.push(format!("{tag} {row}"));
                }
                !skip
            })
            .unzip();
        assert_eq!(founded, web_cities, "{tag}: start cities differ from web");

        let names: Vec<String> = cities.iter().map(|c| c.name.clone()).collect();
        errors.extend(name_differences(&tag, &names, &web_names));
        let unique: HashSet<&String> = names.iter().collect();
        if unique.len() != names.len() {
            errors.push(format!("{tag}: duplicated city name"));
        }
    }
    // The only case with a refused foreign capital: its three web city states are the whole deviation.
    assert_eq!(
        dropped,
        [
            "Malenki/ziemia/77 sumer [7,34,17]", // i18n-allow: case tag with the map size label of the wizard
            "Malenki/ziemia/77 sumer [9,31,15]", // i18n-allow: case tag with the map size label of the wizard
            "Malenki/ziemia/77 sumer [10,25,18]", // i18n-allow: case tag with the map size label of the wizard
        ],
        "web rows left out by the capital-first deviation"
    );
    assert!(errors.is_empty(), "{}", errors.join("\n"));
}
