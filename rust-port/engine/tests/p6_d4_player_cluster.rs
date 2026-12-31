//! R-CLAUDE-D4-GRACZ-BEZ-KLASTRA-20261224: the player's cluster of a new game on island maps with
//! little land, with city states switched off (0) and with their default count: port vs the RUNNING
//! web (pin `07d2fbd72`).
//!
//! When no hex passes the player gates (`pickPlayerClusterCenter`, `clusters.ts:752`) and there are no
//! city states, the web leaves the player cluster empty (`clusters.ts:3788`) and `buildClusterSpawnPlan`
//! returns the start (0,0) without any AI slot (`cluster-spawn.ts:229-243`). The port's web-faithful
//! `build_cluster_spawn_plan` must give the same.
//!
//! Vectors: `p6_d4_player_cluster_vectors/web-player-cluster.json`, written by
//! `gen_player_cluster.mjs` (usage in its header). Every case is checked in this order: `genOpts`
//! built by the session from the wizard DTO, the session map, the clusters, the spawn plan, the start
//! plan. The first difference names the phase; a different map stops the case.
//!
//! Approved deviation (R-CLAUDE-D4-START-GRACZ-PIERWSZY-20261230): for a case without a player cluster
//! the session gives the player a start and then places the rivals; the web has start (0,0) and no rival.

use std::collections::HashMap;
use std::fmt::Write as _;
use std::time::Instant;

use civ_engine::data::civilizations::{parse_city_names_pools, parse_civs};
use civ_engine::domain::hex::HexCoord;
use civ_engine::domain::map_generator::{GeneratedMap, Terrain};
use civ_engine::domain::mapgen::cluster_compute::{
    build_cluster_spawn_plan, BuildClusterSpawnInput,
};
use civ_engine::domain::mapgen::cluster_mass::{
    start_reveal_radius_for_difficulty, StartDifficulty,
};
use civ_engine::domain::mapgen::params::Difficulty;
use civ_engine::domain::playable::{PlayableGame, PlayableMap, PlayableState, StartGameParams};
use civ_engine::domain::playable_map_gen::{
    session_generated_map, session_web_gen_options, OWNER_ID_SHIFT, SESSION_MAP_GENERATOR_CURRENT,
};
use civ_engine::domain::player::is_hex_in_start_reveal;
use civ_engine::domain::PositionDto;
use serde_json::{json, Value};

const PIN: &str = "07d2fbd72f758705f8e1d59cc4968027ffbafe75";
const VECTORS: &str = include_str!("p6_d4_player_cluster_vectors/web-player-cluster.json");

/// FNV-1a 64 of the lines `<q,r>=<value>\n`, as `hash` in the vector generator.
fn part_hash<'a>(lines: impl Iterator<Item = ((i32, i32), String)> + 'a) -> Value {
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

/// The start plan of the session in the web shape (owner ids shifted back, web = port - 1).
fn session_start(state: &PlayableState) -> Value {
    let plan = state.start_plan.as_ref().expect("start plan");
    json!({
        "start": position(plan.player_start_hex),
        "startCityName": plan.player_start_city_name,
        "aiOwners": plan.ai_owners.iter()
            .map(|a| json!([a.owner_id.get() - OWNER_ID_SHIFT, a.civ_id])).collect::<Value>(),
        "spawnCities": plan.spawn_cities.iter()
            .map(|c| json!([c.position.x(), c.position.y(), c.owner_id.get() - OWNER_ID_SHIFT, c.name]))
            .collect::<Value>(),
        "pendingRivals": plan.pending_same_type_rivals,
        "pendingRivalHexes": plan.pending_same_type_rival_hexes.iter()
            .map(|&p| position(p)).collect::<Value>(),
        "pendingRivalOwners": plan.pending_same_type_rival_owner_ids.iter()
            .map(|id| id.get() - OWNER_ID_SHIFT).collect::<Value>(),
    })
}

/// Hexes where `canFoundPlayerCityAt` allows the first city: in the start circle, no water, no mountains.
fn foundable_hexes(map: &GeneratedMap, start: HexCoord, difficulty: &str) -> usize {
    let radius = start_reveal_radius_for_difficulty(match difficulty {
        "Łatwy" => StartDifficulty::Easy, // i18n-allow: difficulty label as sent by the web wizard
        "Trudny" => StartDifficulty::Hard,
        _ => StartDifficulty::Normal,
    });
    let radius = u32::try_from(radius).expect("radius");
    map.tiles
        .iter()
        .filter(|t| !t.terrain.is_water() && t.terrain != Terrain::Mountains)
        .filter(|t| {
            let hex = HexCoord::new(t.coord.q, t.coord.r);
            is_hex_in_start_reveal(hex, true, Some(start), radius)
        })
        .count()
}

/// Checks one vector case; returns `true` when the player has a cluster.
fn check(name: &str) -> bool {
    let vectors: Value = serde_json::from_str(VECTORS).expect("vectors parse");
    assert_eq!(vectors["pin"], PIN);
    let case = vectors["cases"]
        .as_array()
        .expect("cases")
        .iter()
        .find(|c| c["name"] == name)
        .unwrap_or_else(|| panic!("no case {name}"));
    let started = Instant::now();
    let dto: StartGameParams = serde_json::from_value(case["params"].clone()).expect("wizard DTO");
    let game = PlayableGame::new(dto).expect("new game");
    let params = game.state().params.clone();

    // 1. Input of the generator, 2. the map. Other comparisons mean nothing if these differ.
    assert_eq!(gen_options(&params), case["genOpts"], "{name}: genOpts");
    let map = session_generated_map(&params, SESSION_MAP_GENERATOR_CURRENT).expect("map");
    assert_eq!(
        json!([map.width, map.height]),
        json!([case["width"], case["height"]])
    );
    assert_eq!(
        map_hashes(&map, &game.state().map),
        case["map"],
        "{name}: map"
    );

    // 3. Clusters and 4. spawn plan, from the arguments the session passes.
    let plan = build_cluster_spawn_plan(&BuildClusterSpawnInput {
        map: &map,
        civs: &parse_civs().expect("civs"),
        seed: params.seed,
        player_typ: &params.civ_id,
        rywale_na_klaster: i64::from(params.city_states_count),
        aktywne_typy: Some(i64::from(params.civ_types_count)),
        start_epoch_id: Some(&params.epoch_id),
        city_names_pools: Some(&parse_city_names_pools().expect("pools")),
        preferred_civ_ids: None,
    })
    .unwrap_or_else(|e| panic!("{name}: port fails ({e}), web does not"));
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
            let capital = s.is_cluster_capital.unwrap_or(false);
            json!([
                s.owner_id.get(),
                s.hex.q,
                s.hex.r,
                s.typ,
                capital,
                s.city_name
            ])
        })
        .collect();
    let mut errors = Vec::new();
    let mut compare = |phase: &str, port: &Value, web: &Value| {
        if port != web {
            errors.push(format!("{name}: {phase}: port {port} != web {web}"));
        }
    };
    compare("clusters", &clusters, &case["clusters"]);
    compare(
        "player cluster index",
        &json!(plan.placement.player_typ_index),
        &case["playerTypIndex"],
    );
    compare(
        "requested types",
        &json!(plan.placement.requested_typy),
        &case["requestedTypes"],
    );
    compare(
        "plan start",
        &json!([plan.player_start_hex.q, plan.player_start_hex.r]),
        &case["start"],
    );
    compare(
        "plan start city name",
        &json!(plan.player_start_city_name),
        &case["startCityName"],
    );
    compare("slots", &slots, &case["slots"]);
    compare(
        "pending rivals",
        &json!(plan.pending_same_type_rivals),
        &case["pendingRivals"],
    );

    // 5. The session: same start plan, no city and no unit before the first city.
    let has_cluster = plan
        .placement
        .klastry
        .get(plan.placement.player_typ_index)
        .is_some_and(|k| !k.miasta.is_empty());
    let session = session_start(game.state());
    for (key, port) in session.as_object().expect("object") {
        let player_first = matches!(
            key.as_str(),
            "start" | "startCityName" | "aiOwners" | "spawnCities"
        );
        if has_cluster || !player_first {
            compare(&format!("session {key}"), port, &case[key]);
        }
    }
    if !has_cluster {
        // The twin case is the same map with city states on: there the web has a player cluster, so
        // the session must take its start and put every other civilisation on its web capital.
        let twin_name = name.replace("-off", "-default");
        let twin = vectors["cases"]
            .as_array()
            .expect("cases")
            .iter()
            .find(|c| c["name"] == twin_name.as_str())
            .unwrap_or_else(|| panic!("no case {twin_name}"));
        // The goody huts alone depend on the number of city states.
        for part in ["terrain", "forest", "river", "deposit"] {
            assert_eq!(twin["map"][part], case["map"][part], "{name}: {part}");
        }
        compare(
            "session start of the twin",
            &session["start"],
            &twin["start"],
        );
        let rivals: Vec<(&Value, &Value)> = twin["clusters"]
            .as_array()
            .expect("clusters")
            .iter()
            .filter(|c| c[0] != twin["playerTypIndex"])
            .map(|c| {
                let cities = c[3].as_array().expect("cities");
                let capital = cities.iter().find(|m| m[2] == true).expect("capital");
                (&c[1], capital)
            })
            .collect();
        let foreign = usize::from(params.civ_types_count) - 1;
        assert_eq!(rivals.len(), foreign, "{name}: rival clusters of the web");
        let owners: Value = (1..)
            .zip(&rivals)
            .map(|(id, (civ, _))| json!([id, civ]))
            .collect();
        compare("session rival owners", &session["aiOwners"], &owners);
        let capitals: Value = (1..)
            .zip(&rivals)
            .map(|(id, (_, at))| json!([at[0], at[1], id]))
            .collect();
        // One city per rival: these cases have no city states.
        let cities = session["spawnCities"].as_array().expect("spawnCities");
        let port_capitals: Value = cities.iter().map(|c| json!([c[0], c[1], c[2]])).collect();
        compare("session rival capitals", &port_capitals, &capitals);
    }
    assert!(game.state().cities.is_empty() && game.state().units.is_empty());
    // The first city of the web needs a hex inside the start circle that `canFoundCity` accepts.
    // Around the placeholder (0,0) there is none: the web player cannot found a city.
    let foundable = foundable_hexes(&map, plan.player_start_hex, &params.difficulty);
    compare(
        "foundable hexes in the start circle",
        &json!(foundable),
        &case["reveal"]["foundable"],
    );
    eprintln!(
        "{name}: player cluster {has_cluster}, plan start {}, session start {}, {} ms",
        case["start"],
        session["start"],
        started.elapsed().as_millis()
    );
    assert!(errors.is_empty(), "{}", errors.join("\n"));
    has_cluster
}

#[test]
fn islands_20_without_city_states_have_no_player_cluster() {
    assert!(!check("Standardowy-wyspy-20-1-off"));
}

#[test]
fn islands_30_without_city_states_have_no_player_cluster() {
    assert!(!check("Standardowy-wyspy-30-2-off"));
}

#[test]
fn islands_20_with_default_city_states_have_a_player_cluster() {
    assert!(check("Standardowy-wyspy-20-1-default"));
}

#[test]
fn small_islands_without_city_states_have_a_player_cluster() {
    assert!(check("Mały-wyspy-20-1-off")); // i18n-allow: map size label in the web vector key
}

/// The other vector cases, about 30-60 s each, too slow for every run. Checked on request:
/// `P6_D4_PLAYER_CLUSTER=<case name>[,<case name>...]`; without the variable this test checks nothing.
#[test]
fn cases_named_in_the_environment() {
    let names = std::env::var("P6_D4_PLAYER_CLUSTER").unwrap_or_default();
    for name in names.split(',').filter(|n| !n.is_empty()) {
        check(name);
    }
}
