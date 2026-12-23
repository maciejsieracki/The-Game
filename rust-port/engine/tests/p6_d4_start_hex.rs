//! R-CLAUDE-D4-START-HEX: the player start hex on FULL generated maps, port vs the RUNNING web
//! (pin 07d2fbd72). For the same seed and genOpts both ways of choosing the start are compared:
//! `findBestPlayerStartHex` (`map/startScoring.ts:102`) and `playerStartHex` of the cluster spawn
//! plan used by a new game (`map/cluster-spawn.ts:216`).
//! Vectors: `p6_d4_start_hex_vectors/web-start-hex.json` from `gen_d4_start_hex_vectors.mjs`.
//! Maps come from the faithful generator with explicit options, not from `session_gen_opts`.

use std::time::Instant;

use civ_engine::data::civilizations::{parse_city_names_pools, parse_civs};
use civ_engine::domain::hex::HexCoord;
use civ_engine::domain::map_generator::{GeneratedMap, Terrain, WorldType};
use civ_engine::domain::mapgen::cluster_compute::{
    build_cluster_spawn_plan, BuildClusterSpawnInput,
};
use civ_engine::domain::mapgen::cluster_mass::{find_best_player_start_hex, score_city_start_hex};
use civ_engine::domain::mapgen::generate::{generate, hex_record_to_generated_map};
use civ_engine::domain::mapgen::params::{
    menu_label_to_dims, DensityTier, Difficulty, WorldGenOptions, WorldGenerationPreset,
};
use serde_json::Value;

const VECTORS: &str = include_str!("p6_d4_start_hex_vectors/web-start-hex.json");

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

fn hex(v: &Value) -> Option<HexCoord> {
    let part = |i: usize| i32::try_from(v[i].as_i64().expect("coordinate")).expect("i32");
    (!v.is_null()).then(|| HexCoord::new(part(0), part(1)))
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
    assert_eq!(text(case, "difficulty"), "normal");
    WorldGenOptions {
        world_density: Some(WorldGenerationPreset {
            resources: tier("resources"),
            rivers: tier("rivers"),
            desert: tier("desert"),
            forest: tier("forest"),
            relief: tier("relief"),
        }),
        map_size_menu_label: Some(text(case, "size").to_owned()),
        land_fraction: Some(case["landFraction"].as_f64().expect("landFraction")),
        difficulty: Some(Difficulty::Normal),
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

/// Compares every case of the given map sizes; returns the number of compared maps.
fn check_sizes(sizes: &[&str]) -> usize {
    let vectors: Value = serde_json::from_str(VECTORS).expect("vectors parse");
    let civs = parse_civs().expect("civs parse");
    let pools = parse_city_names_pools().expect("pools parse");
    let mut errors: Vec<String> = Vec::new();
    let mut checked = 0;
    for case in vectors["cases"].as_array().expect("cases") {
        if !sizes.contains(&text(case, "size")) {
            continue;
        }
        checked += 1;
        let started = Instant::now();
        let tag = format!(
            "{}/{}/{}",
            text(case, "size"),
            text(case, "typ"),
            case["seed"]
        );
        let map = generated_map(case);
        // Input first: a different map would make the start comparison meaningless.
        assert_eq!(
            i64::from(map_hash(&map)),
            int(case, "mapHash"),
            "{tag}: map differs from web"
        );

        let best = find_best_player_start_hex(&map);
        if best != hex(&case["best"]) {
            errors.push(format!("{tag}: best {best:?} != web {}", case["best"]));
        }
        let score = best.map(|h| score_city_start_hex(&map, h.q, h.r));
        if score != case["bestScore"].as_f64() {
            errors.push(format!(
                "{tag}: score {score:?} != web {}",
                case["bestScore"]
            ));
        }

        let preferred: Vec<String> = case["preferred"]
            .as_array()
            .expect("preferred")
            .iter()
            .map(|v| v.as_str().expect("civ id").to_owned())
            .collect();
        let plan = build_cluster_spawn_plan(&BuildClusterSpawnInput {
            map: &map,
            civs: &civs,
            seed: map.seed,
            player_typ: text(case, "civ"),
            rywale_na_klaster: int(case, "cityStates"),
            aktywne_typy: Some(int(case, "civTypes")),
            start_epoch_id: Some(text(case, "epoch")),
            city_names_pools: Some(&pools),
            preferred_civ_ids: Some(&preferred),
        })
        .unwrap_or_else(|e| panic!("{tag}: port fails ({e}), web does not"));
        let cluster = plan.placement.klastry.get(plan.placement.player_typ_index);
        // City states off + small islands: no player cluster, the plan start is the (0,0) placeholder.
        let missing = cluster.is_none_or(|k| k.miasta.is_empty());
        if Some(missing) != case["playerClusterMissing"].as_bool() {
            errors.push(format!(
                "{tag}: player cluster missing = {missing}, web differs"
            ));
        }
        let capital = cluster
            .and_then(|k| {
                k.miasta
                    .iter()
                    .find(|m| m.is_capital)
                    .or_else(|| k.miasta.first())
            })
            .map(|m| HexCoord::new(m.q, m.r));
        if capital != hex(&case["clusterCapital"]) {
            errors.push(format!(
                "{tag}: cluster capital {capital:?} != web {}",
                case["clusterCapital"]
            ));
        }
        if Some(plan.player_start_hex) != hex(&case["planStart"]) {
            errors.push(format!(
                "{tag}: plan start {:?} != web {}",
                plan.player_start_hex, case["planStart"]
            ));
        }
        let slots: Vec<Value> = plan
            .slots
            .iter()
            .map(|s| serde_json::json!([s.owner_id.get(), s.hex.q, s.hex.r, s.typ]))
            .collect();
        if Value::from(slots) != case["slots"] {
            errors.push(format!("{tag}: foreign slots differ from web"));
        }
        eprintln!(
            "{tag}: best {best:?}, plan {:?}, {} ms",
            plan.player_start_hex,
            started.elapsed().as_millis()
        );
    }
    assert!(errors.is_empty(), "{}", errors.join("\n"));
    checked
}

#[test]
fn start_hex_matches_web_on_tiny_maps() {
    assert_eq!(check_sizes(&["Malenki"]), 5);
}

#[test]
fn start_hex_matches_web_on_small_maps() {
    assert_eq!(check_sizes(&["Mały"]), 4);
}

#[test]
fn start_hex_matches_web_on_standard_maps() {
    assert_eq!(check_sizes(&["Standardowy"]), 2);
}
