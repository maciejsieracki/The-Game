//! R-CLAUDE-D4-START-WARIANTY-20261230: the start of a new game across the wizard axes, port vs the
//! RUNNING web (pin `07d2fbd72`): start epoch, player civilization, difficulty and hand-picked
//! opponents.
//!
//! Coverage. The matrix (`m-*`, 444 cases, one Malenki continents map, seed 1234) is the full
//! product of epoch (3) x player civilization available in that epoch (8 + 14 + 15) x difficulty (3)
//! x opponent set (4: none, picked up to the limit, one pick, a raw list with the player civ, a civ
//! outside the epoch pool (stone and bronze only: the iron pool is the whole roster), an unknown id,
//! duplicates and too many entries). Every value of every axis occurs with every value of every other
//! axis, so the branches that join two axes are all entered: the epoch pool filter against the player
//! and against the picks, the player civ against the picks, and the difficulty against the map. Of
//! the results compared here, the map depends on the difficulty (village count of the generator,
//! `generator.ts:678`); the spawn plan and the session start plan do not. The start reveal radius
//! also depends on it (`main.ts:44381`, used before the first city at `:12886-12895`) and is outside
//! this test. The extra cases add other geographies (`x-*`: islands, pangea, earth) and crowded maps
//! (`c-*`: the type count at the epoch maximum and above the pool, where `computeClusters` takes
//! `min(requested, pool)`).
//!
//! Every case is checked in this order: `genOpts` built by the session from the wizard DTO, the
//! session map, the clusters and slots of the spawn plan, the start plan kept by the session. A
//! different map stops the case. Bigger map sizes are in `p6_d4_start_hex.rs`.
//!
//! Vectors: `p6_d4_start_variants_vectors/web-start-variants.json`, written by
//! `gen_start_variants.mjs` (usage in its header).

use std::collections::{BTreeMap, HashMap};
use std::fmt::Write as _;

use civ_engine::data::civilizations::{
    parse_city_names_pools, parse_civs, CityNamesPoolsFile, CivsFile,
};
use civ_engine::domain::hex::HexCoord;
use civ_engine::domain::map_generator::{GeneratedMap, Terrain};
use civ_engine::domain::mapgen::cluster_compute::{
    build_cluster_spawn_plan, BuildClusterSpawnInput,
};
use civ_engine::domain::mapgen::params::Difficulty;
use civ_engine::domain::playable::{PlayableGame, PlayableMap, PlayableState, StartGameParams};
use civ_engine::domain::playable_map_gen::{
    session_generated_map, session_web_gen_options, OWNER_ID_SHIFT, SESSION_MAP_GENERATOR_CURRENT,
};
use civ_engine::domain::{PlayerId, PositionDto};
use serde_json::{json, Value};

const PIN: &str = "07d2fbd72f758705f8e1d59cc4968027ffbafe75";
const VECTORS: &str = include_str!("p6_d4_start_variants_vectors/web-start-variants.json");

/// FNV-1a 64 of the lines `<q,r>=<value>\n`, as `hash` in the vector generator.
fn part_hash(lines: impl Iterator<Item = ((i32, i32), String)>) -> Value {
    let mut hash = 0xcbf2_9ce4_8422_2325_u64;
    let mut line = String::new();
    for ((q, r), value) in lines {
        line.clear();
        writeln!(line, "{q},{r}={value}").expect("write");
        for byte in line.bytes() {
            hash = (hash ^ u64::from(byte)).wrapping_mul(0x0100_0000_01b3);
        }
    }
    json!(format!("{hash:016x}"))
}

/// Web enum `TerenBazowy`.
fn terrain_key(t: Terrain) -> &'static str {
    match t {
        Terrain::Sea => "morze",
        Terrain::ShallowSea => "plytkie_morze",
        Terrain::Grassland => "laka",
        Terrain::Plains => "rownina",
        Terrain::Desert => "pustynia",
        Terrain::Hills => "wzgorza",
        Terrain::Mountains => "gory",
        Terrain::Polar => "polarny",
    }
}

/// Hashes of the session map: terrain and forest of the full generator map, the rest from the state.
fn map_hashes(full: &GeneratedMap, session: &PlayableMap) -> Value {
    let features: HashMap<(i32, i32), _> = session
        .features
        .hexes
        .iter()
        .map(|h| {
            let at = (i32::from(h.position.x()), i32::from(h.position.y()));
            (at, h)
        })
        .collect();
    let tiles = || full.tiles.iter().map(|t| ((t.coord.q, t.coord.r), t));
    let bit = |b: bool| u8::from(b).to_string();
    json!({
        "terrain": part_hash(tiles().map(|(at, t)| (at, terrain_key(t.terrain).to_owned()))),
        "forest": part_hash(tiles().map(|(at, t)| (at, bit(t.forest)))),
        "river": part_hash(tiles().map(|(at, _)| (at, features.get(&at).map_or_else(
            || "0:".to_owned(),
            |h| {
                let edges: Vec<String> = h.river_edges.iter().map(u8::to_string).collect();
                format!("{}:{}", bit(h.river), edges.join(","))
            },
        )))),
        "deposit": part_hash(tiles().map(|(at, _)| (at, features.get(&at).map_or_else(
            || ":".to_owned(),
            |h| {
                let era = h.deposit_min_era.map(|e| e.to_string()).unwrap_or_default();
                format!("{}:{era}", h.deposit.as_deref().unwrap_or(""))
            },
        )))),
        "village": part_hash(tiles().map(|(at, _)| (at, bit(features.get(&at).is_some_and(|h| h.village))))),
    })
}

/// The web `genOpts` object built by the session.
fn gen_options(params: &StartGameParams) -> Value {
    let o = session_web_gen_options(params);
    let density = o.world_density.expect("worldDensity");
    json!({
        "worldDensity": {
            "resources": density.resources.key(), "rivers": density.rivers.key(),
            "desert": density.desert.key(), "forest": density.forest.key(),
            "relief": density.relief.key(),
        },
        "mapSizeMenuLabel": o.map_size_menu_label,
        "landFraction": o.land_fraction,
        "difficulty": match o.difficulty.expect("difficulty") {
            Difficulty::Easy => "easy",
            Difficulty::Normal => "normal",
            Difficulty::Hard => "hard",
        },
        "civTypesCount": o.civ_types_count,
        "cityStatesCount": o.city_states_count,
        "villageRewardsEnabled": o.village_rewards_enabled,
    })
}

fn hexes(items: &[HexCoord]) -> Value {
    items.iter().map(|h| json!([h.q, h.r])).collect()
}

fn position(p: PositionDto) -> Value {
    json!([p.x(), p.y()])
}

/// Owner id in the web id space (the port shifts AI ids by one).
fn web_id(id: PlayerId) -> u64 {
    id.get() - OWNER_ID_SHIFT
}

fn web_ids(ids: &[PlayerId]) -> Value {
    ids.iter().map(|&id| web_id(id)).collect()
}

/// The start plan of the session in the web shape.
fn session_start(state: &PlayableState) -> Value {
    let plan = state.start_plan.as_ref().expect("start plan");
    json!({
        "start": position(plan.player_start_hex),
        "startCityName": plan.player_start_city_name,
        "aiOwners": plan.ai_owners.iter()
            .map(|a| json!([web_id(a.owner_id), a.civ_id, a.display_name])).collect::<Value>(),
        "spawnCities": plan.spawn_cities.iter()
            .map(|c| json!([c.position.x(), c.position.y(), web_id(c.owner_id), c.name]))
            .collect::<Value>(),
        "foreignTypeClusters": plan.foreign_type_clusters.iter()
            .map(|g| json!([
                g.typ,
                web_ids(&g.owner_ids),
                g.positions.iter().map(|&p| position(p)).collect::<Value>(),
            ]))
            .collect::<Value>(),
        "simplifiedDiplomacyOwners": web_ids(&plan.simplified_diplomacy_owners),
        "foreignTypeOwners": web_ids(&plan.foreign_type_owners),
        "typCityCopyOwners": web_ids(&plan.typ_city_copy_owners),
        "clusterCapitalOwnerIds": web_ids(&plan.cluster_capital_owner_ids),
        "pendingRivals": plan.pending_same_type_rivals,
        "pendingRivalHexes": plan.pending_same_type_rival_hexes.iter()
            .map(|&p| position(p)).collect::<Value>(),
        "pendingRivalOwners": web_ids(&plan.pending_same_type_rival_owner_ids),
    })
}

/// Clusters and slots of the spawn plan, called with the arguments the session passes.
fn spawn_plan(
    params: &StartGameParams,
    map: &GeneratedMap,
    civs: &CivsFile,
    pools: &CityNamesPoolsFile,
) -> Value {
    let preferred = (!params.selected_ai_civ_ids.is_empty()).then_some(&params.selected_ai_civ_ids);
    let plan = build_cluster_spawn_plan(&BuildClusterSpawnInput {
        map,
        civs,
        seed: params.seed,
        player_typ: &params.civ_id,
        rywale_na_klaster: i64::from(params.city_states_count),
        aktywne_typy: Some(i64::from(params.civ_types_count)),
        start_epoch_id: Some(&params.epoch_id),
        city_names_pools: Some(pools),
        preferred_civ_ids: preferred.map(Vec::as_slice),
    })
    .unwrap_or_else(|e| panic!("port fails ({e}), web does not"));
    let clusters: Value = plan
        .placement
        .klastry
        .iter()
        .map(|k| {
            let cities: Value = k
                .miasta
                .iter()
                .map(|m| json!([m.q, m.r, m.is_capital]))
                .collect();
            let pending = hexes(k.pending_state_slots.as_deref().unwrap_or_default());
            json!([
                k.typ_index,
                k.typ,
                [k.centrum.q, k.centrum.r],
                cities,
                pending
            ])
        })
        .collect();
    let slots: Value = plan
        .slots
        .iter()
        .map(|s| {
            json!([
                s.owner_id.get(),
                s.hex.q,
                s.hex.r,
                s.typ,
                s.is_cluster_capital.unwrap_or(false),
                s.city_name
            ])
        })
        .collect();
    json!({
        "requestedTypes": plan.placement.requested_typy,
        "playerTypIndex": plan.placement.player_typ_index,
        "clusters": clusters,
        "slots": slots,
    })
}

/// Checks every case whose name starts with `prefix`; returns the number of checked cases.
fn check(prefix: &str) -> usize {
    let vectors: Value = serde_json::from_str(VECTORS).expect("vectors parse");
    assert_eq!(vectors["pin"], PIN);
    let civs = parse_civs().expect("civs");
    let pools = parse_city_names_pools().expect("pools");
    // Cases grouped by map, so that the session map memo generates every map once.
    let mut by_map: BTreeMap<&str, Vec<&Value>> = BTreeMap::new();
    for case in vectors["cases"].as_array().expect("cases") {
        if case["name"].as_str().expect("name").starts_with(prefix) {
            by_map
                .entry(case["map"].as_str().expect("map id"))
                .or_default()
                .push(case);
        }
    }
    let mut errors = Vec::new();
    let mut checked = 0;
    for (map_id, cases) in by_map {
        let web_map = &vectors["maps"][map_id];
        for case in cases {
            let name = case["name"].as_str().expect("name");
            let dto: StartGameParams =
                serde_json::from_value(case["params"].clone()).expect("wizard DTO");
            let game = PlayableGame::new(dto).unwrap_or_else(|e| panic!("{name}: {e}"));
            let params = game.state().params.clone();

            // 1. Input of the generator, 2. the map. Other comparisons mean nothing if these differ.
            assert_eq!(gen_options(&params), web_map["genOpts"], "{name}: genOpts");
            let map = session_generated_map(&params, SESSION_MAP_GENERATOR_CURRENT).expect("map");
            assert_eq!(
                json!([map.width, map.height]),
                json!([web_map["width"], web_map["height"]]),
                "{name}: map size"
            );
            assert_eq!(
                map_hashes(&map, &game.state().map),
                web_map["hashes"],
                "{name}: map"
            );
            assert!(game.state().cities.is_empty() && game.state().units.is_empty());

            // 3. Spawn plan and 4. the start plan of the session.
            let result = usize::try_from(case["result"].as_u64().expect("result")).expect("usize");
            let web = &vectors["results"][result];
            for port in [
                spawn_plan(&params, &map, &civs, &pools),
                session_start(game.state()),
            ] {
                for (key, value) in port.as_object().expect("object") {
                    if *value != web[key] {
                        errors.push(format!("{name}: {key}: port {value} != web {}", web[key]));
                    }
                }
            }
            checked += 1;
        }
    }
    let shown = errors.len().min(20);
    assert!(
        errors.is_empty(),
        "{} differences, first {shown}:\n{}",
        errors.len(),
        errors[..shown].join("\n")
    );
    checked
}

#[test]
fn stone_age_matrix_matches_web() {
    assert_eq!(check("m-kamien-"), 8 * 3 * 4);
}

#[test]
fn bronze_age_matrix_matches_web() {
    assert_eq!(check("m-braz-"), 14 * 3 * 4);
}

#[test]
fn iron_age_matrix_matches_web() {
    assert_eq!(check("m-zelazo-"), 15 * 3 * 4);
}

#[test]
fn other_geographies_match_web() {
    assert_eq!(check("x-"), 3 * 3 * 2);
}

#[test]
fn crowded_maps_match_web() {
    assert_eq!(check("c-"), 4 * 2);
}
