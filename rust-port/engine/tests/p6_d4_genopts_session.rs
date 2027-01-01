//! R-CLAUDE-D4-GENOPTS-GENERATE-20261223: the session passes to the map generator the same `genOpts` as
//! the web `doStartGame` (pin `07d2fbd72`, `main.ts:44956-44964`), so equal wizard settings and seed give
//! the web map.
//!
//! Vectors: `p6_d4_genopts_vectors/web-genopts.json`, produced by the RUNNING web
//! (`gen_genopts_vectors.mjs`). Every case carries the wizard DTO (`params`, deserialised here straight
//! into `StartGameParams`), the `genOpts` the web built from it, and the full map.

use std::collections::HashSet;

use civ_engine::domain::map_generator::{GeneratedMap, Terrain, WorldType};
use civ_engine::domain::mapgen::generate::{generate, hex_record_to_generated_map, GeneratedWorld};
use civ_engine::domain::mapgen::params::{Difficulty, WorldGenOptions};
use civ_engine::domain::mapgen::rivers_d::RiverPathKind;
use civ_engine::domain::mapgen::terrain_class::Nakladka;
use civ_engine::domain::playable::{PlayableGame, StartGameParams};
use civ_engine::domain::playable_map_gen::{
    map_features_of_world, playable_map_from_generated, playable_terrain_of, session_gen_opts,
    session_generated_map, session_generated_world, session_web_gen_options,
    SESSION_MAP_GENERATOR_CURRENT, SESSION_MAP_GENERATOR_FAITHFUL, SESSION_MAP_GENERATOR_LEGACY,
};
use serde_json::{json, Value};

const PIN: &str = "07d2fbd72f758705f8e1d59cc4968027ffbafe75";
const VECTORS: &str = include_str!("p6_d4_genopts_vectors/web-genopts.json");

fn cases() -> Vec<Value> {
    let file: Value = serde_json::from_str(VECTORS).expect("vectors json");
    assert_eq!(file["pin"], PIN);
    file["cases"].as_array().expect("cases").clone()
}

fn params_of(case: &Value) -> StartGameParams {
    serde_json::from_value(case["params"].clone()).expect("wizard DTO")
}

/// `WorldGenOptions` in the web JSON shape; an absent field stays absent (`None`).
fn options_json(params: &StartGameParams) -> Value {
    let o = session_web_gen_options(params);
    let mut out = serde_json::Map::new();
    let mut put = |key: &str, value: Option<Value>| {
        if let Some(value) = value {
            out.insert(key.to_owned(), value);
        }
    };
    put(
        "worldDensity",
        o.world_density.map(|d| {
            json!({
                "resources": d.resources.key(), "rivers": d.rivers.key(), "desert": d.desert.key(),
                "forest": d.forest.key(), "relief": d.relief.key(),
            })
        }),
    );
    put("mapSizeMenuLabel", o.map_size_menu_label.map(Value::from));
    put("landFraction", o.land_fraction.map(Value::from));
    put(
        "difficulty",
        o.difficulty.map(|d| {
            Value::from(match d {
                Difficulty::Easy => "easy",
                Difficulty::Normal => "normal",
                Difficulty::Hard => "hard",
            })
        }),
    );
    put("civTypesCount", o.civ_types_count.map(Value::from));
    put("cityStatesCount", o.city_states_count.map(Value::from));
    put(
        "villageRewardsEnabled",
        o.village_rewards_enabled.map(Value::from),
    );
    Value::Object(out)
}

fn terrain_code(t: Terrain) -> char {
    match t {
        Terrain::Sea => 'S',
        Terrain::ShallowSea => 's',
        Terrain::Grassland => 'L',
        Terrain::Plains => 'R',
        Terrain::Desert => 'P',
        Terrain::Hills => 'W',
        Terrain::Mountains => 'G',
        Terrain::Polar => 'X',
    }
}

fn overlay_code(o: Nakladka) -> char {
    match o {
        Nakladka::Brak => '.',
        Nakladka::Las => 'F',
        Nakladka::ZlozeGliny => 'c',
        Nakladka::ZlozeRudy => 'o',
        Nakladka::ZlozeKonia => 'h',
        Nakladka::ZlozeOwiec => 'w',
        Nakladka::ZlozeBydla => 'b',
        Nakladka::ZlozeLamy => 'l',
    }
}

fn kind_key(k: RiverPathKind) -> &'static str {
    match k {
        RiverPathKind::Main => "main",
        RiverPathKind::Medium => "medium",
        RiverPathKind::Short => "short",
        RiverPathKind::Tributary => "tributary",
    }
}

/// The generated world in the shape of a vector case.
fn world_json(world: &GeneratedWorld) -> Value {
    let hexes: Vec<_> = world.hexes.iter().collect();
    let villages: HashSet<String> = world
        .villages
        .iter()
        .map(|v| format!("{},{}", v.q, v.r))
        .collect();
    json!({
        "seed": world.seed,
        "count": hexes.len(),
        "keysFirst": hexes[0].0,
        "keysLast": hexes[hexes.len() - 1].0,
        "terrain": hexes.iter().map(|(_, h)| terrain_code(h.terrain)).collect::<String>(),
        "overlay": hexes.iter().map(|(_, h)| overlay_code(h.overlay)).collect::<String>(),
        "river": hexes.iter().map(|(_, h)| if h.river_present { '1' } else { '0' }).collect::<String>(),
        "edges": hexes.iter().enumerate()
            .filter(|(_, (_, h))| h.river_present && !h.river_edges.is_empty())
            .map(|(i, (_, h))| {
                let edges: Vec<String> = h.river_edges.iter().map(ToString::to_string).collect();
                format!("{i}:{}", edges.join(","))
            })
            .collect::<Vec<_>>(),
        "deposits": hexes.iter().enumerate()
            .filter_map(|(i, (key, _))| {
                let d = world.deposits.get(key)?;
                if d.zloze.is_none() && d.zloze_min_era.is_none() {
                    return None;
                }
                let era = d.zloze_min_era.map(|e| e.to_string()).unwrap_or_default();
                Some(format!("{i}:{}:{era}", d.zloze.as_deref().unwrap_or("")))
            })
            .collect::<Vec<_>>(),
        "villages": hexes.iter().map(|(key, _)| (*key).clone())
            .filter(|key| villages.contains(key)).collect::<Vec<_>>(),
        "paths": world.river_paths.iter()
            .map(|p| p.iter().map(|c| format!("{},{}", c.q, c.r)).collect::<Vec<_>>().join(";"))
            .collect::<Vec<_>>(),
        "kinds": world.river_path_kinds.iter().map(|&k| kind_key(k)).collect::<Vec<_>>(),
        "starts": world.start_positions.iter()
            .map(|p| format!("{},{}", p.q, p.r)).collect::<Vec<_>>(),
        "randCalls": world.rand_calls,
    })
}

fn first_difference(ours: &Value, web: &Value) -> String {
    let items = |v: &Value| -> Vec<String> {
        match v {
            Value::String(s) => s.chars().map(String::from).collect(),
            Value::Array(a) => a.iter().map(ToString::to_string).collect(),
            other => vec![other.to_string()],
        }
    };
    let (ours, web) = (items(ours), items(web));
    let at = (0..ours.len().max(web.len())).find(|&i| ours.get(i) != web.get(i));
    at.map_or_else(String::new, |i| {
        format!("item {i}: port {:?}, web {:?}", ours.get(i), web.get(i))
    })
}

fn check_map(case: &Value) {
    let name = case["name"].as_str().expect("name");
    let params = params_of(case);
    let world = session_generated_world(
        &params.map_size,
        &params.world_type_id,
        params.seed,
        &session_web_gen_options(&params),
    )
    .expect("world");
    let ours = world_json(&world);
    for (field, value) in ours.as_object().expect("object") {
        // Report the first differing item, not two 4k-character dumps.
        assert!(
            value == &case[field],
            "{name}: `{field}` differs from web, first difference: {}",
            first_difference(value, &case[field])
        );
    }

    // The real session is that very world, projected.
    let game = PlayableGame::new(params.clone()).expect("session");
    let map = &game.state().map;
    assert!(
        map.features == map_features_of_world(&world),
        "{name}: session rivers/villages/deposits"
    );
    assert_eq!(map.tiles.len(), world.hexes.len(), "{name}");
    for tile in &map.tiles {
        let key = format!("{},{}", tile.position.x(), tile.position.y());
        let hex = world.hexes.get(&key).expect("hex");
        assert_eq!(
            (tile.terrain, tile.forest),
            (
                playable_terrain_of(hex.terrain),
                hex.overlay == Nakladka::Las
            ),
            "{name}: session tile {key}"
        );
    }
}

fn check_maps(names: &[&str]) {
    let all = cases();
    for name in names {
        check_map(
            all.iter()
                .find(|c| c["name"] == *name)
                .unwrap_or_else(|| panic!("no case {name}")),
        );
    }
}

#[test]
fn session_gen_options_equal_web_do_start_game() {
    let all = cases();
    assert_eq!(all.len(), 14);
    for case in &all {
        assert_eq!(
            options_json(&params_of(case)),
            case["genOpts"],
            "{}",
            case["name"]
        );
    }
}

#[test]
fn untouched_dto_land_percent_follows_world_type() {
    // The session DTO defaults to 30 for every world type; without the custom flag it is the untouched
    // slider, for which the web wizard sends the default of the world type.
    for (typ, percent) in [
        ("kontynenty", 0.3),
        ("pangea", 0.6),
        ("wyspy", 0.5),
        ("ziemia", 0.2),
    ] {
        let mut p = StartGameParams {
            world_type_id: typ.to_owned(),
            ..StartGameParams::default()
        };
        assert_eq!(
            session_web_gen_options(&p).land_fraction,
            Some(percent),
            "{typ}"
        );
        p.advanced.land_fraction_custom = true;
        assert_eq!(
            session_web_gen_options(&p).land_fraction,
            Some(0.3),
            "{typ}"
        );
    }
}

#[test]
fn default_settings_map_matches_web_continents_pangea() {
    check_maps(&["default-kontynenty", "default-pangea"]);
}

#[test]
fn default_settings_map_matches_web_islands_earth() {
    check_maps(&["default-wyspy", "default-ziemia"]);
}

#[test]
fn world_density_map_matches_web() {
    check_maps(&["density-low", "density-high", "density-mixed"]);
}

#[test]
fn land_fraction_map_matches_web() {
    check_maps(&["land-50", "land-30-pangea"]);
}

#[test]
fn difficulty_and_village_switch_map_matches_web() {
    check_maps(&["difficulty-easy", "difficulty-hard", "villages-off"]);
}

#[test]
fn civ_and_city_state_counts_map_matches_web() {
    check_maps(&["civ-types-6", "city-states-1"]);
}

// ---- saves ------------------------------------------------------------------------------------------

fn fnv(map: &GeneratedMap) -> u64 {
    let mut h = 0xcbf2_9ce4_8422_2325_u64;
    for t in &map.tiles {
        for b in format!("{:?}{}{}", t.terrain, t.forest, t.river).bytes() {
            h ^= u64::from(b);
            h = h.wrapping_mul(0x0100_0000_01b3);
        }
    }
    h
}

/// Hashes measured on the base commit `20d43dc10` (before this change) with `session_gen_opts`:
/// (world type, seed, land %, custom slider, density tier, marker 0, marker 1).
type OldMap = (&'static str, u32, u8, bool, &'static str, u64, u64);
const OLD_MAPS: [OldMap; 6] = [
    (
        "kontynenty",
        12345,
        30,
        false,
        "medium",
        0xbb9c_c407_1198_099e,
        0x2a39_0df2_f583_a3a8,
    ),
    (
        "ziemia",
        777,
        20,
        false,
        "medium",
        0x1eb7_ea66_160d_0d7b,
        0x1140_5cb0_c2b6_25f2,
    ),
    (
        "pangea",
        777,
        60,
        false,
        "medium",
        0x0f2f_db9d_4e78_6323,
        0xa7a3_8f55_45dc_75fc,
    ),
    (
        "pangea",
        12345,
        30,
        false,
        "medium",
        0x437b_bd96_0b7b_0bb3,
        0x9abd_895a_68f2_c499,
    ),
    (
        "kontynenty",
        12345,
        45,
        true,
        "high",
        0x335d_72f8_5158_5931,
        0x9479_02ff_5212_0ac7,
    ),
    (
        "wyspy",
        777,
        40,
        true,
        "low",
        0xebf0_7506_7bad_3dfb,
        0x1a4f_07f2_0b62_56dd,
    ),
];

fn old_params(&(world, seed, land, custom, tier, ..): &OldMap) -> StartGameParams {
    let mut p = StartGameParams {
        map_size: "Malenki".to_owned(),
        world_type_id: world.to_owned(),
        seed,
        land_fraction_percent: land,
        // Fields the old markers ignored: they must stay ignored.
        difficulty: "Trudny".to_owned(),
        village_rewards_enabled: false,
        ..StartGameParams::default()
    };
    p.advanced.land_fraction_custom = custom;
    let d = &mut p.world_density;
    for field in [
        &mut d.resources,
        &mut d.rivers,
        &mut d.desert,
        &mut d.forest,
        &mut d.relief,
    ] {
        *field = tier.to_owned();
    }
    p
}

#[test]
fn old_markers_regenerate_the_maps_from_before_the_change() {
    for old in &OLD_MAPS {
        let p = old_params(old);
        for (marker, expected) in [
            (SESSION_MAP_GENERATOR_LEGACY, old.5),
            (SESSION_MAP_GENERATOR_FAITHFUL, old.6),
        ] {
            let map = session_generated_map(&p, marker).expect("map");
            assert_eq!(fnv(&map), expected, "{} {} marker {marker}", old.0, old.1);
        }
    }
}

/// Save -> load -> found the first city, for a session started with every known marker. The stored map
/// is the one of that marker, as in a real save of that time.
#[test]
fn save_round_trip_keeps_marker_and_map() {
    assert_eq!(
        [
            SESSION_MAP_GENERATOR_LEGACY,
            SESSION_MAP_GENERATOR_FAITHFUL,
            SESSION_MAP_GENERATOR_CURRENT
        ],
        [0, 1, 2]
    );
    check_round_trip(&OLD_MAPS[1]);
}

/// A marker 1 save whose map the web deletion of deposit names would change: it must still load, keep its
/// map and found a city. Goes red when marker 1 sessions run the current `generate`.
#[test]
fn marker_1_save_affected_by_deposit_deletion_keeps_its_map() {
    let old = &OLD_MAPS[4];
    let params = old_params(old);
    let opts = session_gen_opts(&params);
    let marker_1_options = WorldGenOptions {
        world_density: opts.world_density,
        map_size_menu_label: Some(params.map_size.clone()),
        land_fraction: opts.land_fraction_percent.map(|p| f64::from(p) / 100.0),
        ..WorldGenOptions::default()
    };
    // The same options without the switch: another map, so this save does depend on the switch.
    let w = generate(
        76,
        52,
        params.seed,
        WorldType::Continents,
        Some(&marker_1_options),
    );
    let unswitched = hex_record_to_generated_map(&w.hexes, w.width, w.height, w.seed, w.typ);
    assert_ne!(fnv(&unswitched), old.6);

    check_round_trip(old);
}

fn check_round_trip(old: &OldMap) {
    let params = old_params(old);
    let new_game = PlayableGame::new(params.clone()).expect("session");
    let new_plan = new_game.state().start_plan.as_ref().expect("plan");
    assert_eq!(new_plan.map_generator, SESSION_MAP_GENERATOR_CURRENT);

    let mut hashes = Vec::new();
    for marker in [0, 1, SESSION_MAP_GENERATOR_CURRENT] {
        let started_on = session_generated_map(&params, marker).expect("map");
        let mut save: Value =
            serde_json::from_str(&new_game.save_json().expect("save")).expect("json");
        if marker != SESSION_MAP_GENERATOR_CURRENT {
            let map = playable_map_from_generated(&started_on).expect("session map");
            let patched = patch_session(&mut save, marker, &serde_json::to_value(&map).unwrap());
            assert_eq!(patched, 1, "one session body in the save");
        }
        let (mut loaded, _) = PlayableGame::load_json(&save.to_string()).expect("load");
        let again: Value = serde_json::from_str(&loaded.save_json().expect("save")).expect("json");
        let (reloaded, _) = PlayableGame::load_json(&again.to_string()).expect("reload");
        assert_eq!(reloaded.state().map, loaded.state().map);

        let state = loaded.state().clone();
        let plan = state.start_plan.as_ref().expect("plan");
        assert_eq!(plan.map_generator, marker);
        let regenerated = session_generated_map(&state.params, marker).expect("map");
        assert_eq!(regenerated, started_on);
        assert_eq!(
            playable_map_from_generated(&regenerated).unwrap().tiles,
            state.map.tiles,
            "marker {marker}: regenerated map = stored map"
        );
        hashes.push(fnv(&regenerated));

        // The first city is judged on the regenerated map: any grassland hex of that map is accepted.
        let site = regenerated
            .tiles
            .iter()
            .find(|t| t.terrain == Terrain::Grassland)
            .expect("grassland");
        let position = civ_engine::domain::PositionDto::new(
            u16::try_from(site.coord.q).unwrap(),
            u16::try_from(site.coord.r).unwrap(),
        );
        loaded
            .found_first_city(Some(position))
            .unwrap_or_else(|e| panic!("marker {marker}: {e:?}"));
        // ... and a sea hex is refused.
        let (mut other, _) = PlayableGame::load_json(&save.to_string()).expect("load");
        let sea = regenerated
            .tiles
            .iter()
            .find(|t| t.terrain == Terrain::Sea)
            .expect("sea");
        assert!(other
            .found_first_city(Some(civ_engine::domain::PositionDto::new(
                u16::try_from(sea.coord.q).unwrap(),
                u16::try_from(sea.coord.r).unwrap(),
            )))
            .is_err());
    }
    assert_eq!(hashes[..2], [old.5, old.6]);
}

/// Replaces the marker and the map in every `playable` state object of the save; returns their number.
fn patch_session(value: &mut Value, marker: u8, map: &Value) -> usize {
    match value {
        Value::Object(object) => {
            if object.contains_key("map") && object.get("startPlan").is_some_and(Value::is_object) {
                object.insert("map".to_owned(), map.clone());
                let plan = object["startPlan"].as_object_mut().expect("startPlan");
                if marker == SESSION_MAP_GENERATOR_LEGACY {
                    // Saves of that time have no marker field at all.
                    plan.remove("mapGenerator");
                } else {
                    plan.insert("mapGenerator".to_owned(), json!(marker));
                }
                return 1;
            }
            object
                .values_mut()
                .map(|v| patch_session(v, marker, map))
                .sum()
        }
        Value::Array(items) => items
            .iter_mut()
            .map(|v| patch_session(v, marker, map))
            .sum(),
        _ => 0,
    }
}
