//! R-CLAUDE-MAPGEN-D2-A-20261222: rivers, villages and deposits of the faithful generator
//! (`mapgen::generate`, web `generateMap`, pin `07d2fbd72` `generator.ts:142-742`) live in the session
//! state (web `GameMap.riverPaths` / `riverPathKinds`, `hex.rzeka`, `hex.wioska`, `hex.zloze`) and
//! reach the render DTO (`MapViewDto.rivers` / `riverRenderPaths`).

#[allow(dead_code)]
#[path = "../src/bridge.rs"]
mod bridge;

use civ_engine::domain::map_snapshot::RiverPoint;
use civ_engine::domain::map_view::river_render_paths;
use civ_engine::domain::mapgen::generate::{generate, GeneratedWorld};
use civ_engine::domain::mapgen::prims::hex_key;
use civ_engine::domain::playable_map_gen::map_features_of_world;
use civ_engine::domain::playable_map_gen::{
    session_gen_opts, session_map_dimensions, session_world_gen_options, world_type_of,
};
use civ_engine::domain::render_frame::render_map;
use civ_engine::{PlayableGame, StartGameParams};

fn params() -> StartGameParams {
    StartGameParams {
        map_size: "Standardowy".to_owned(),
        seed: 42,
        ..StartGameParams::default()
    }
}

fn expected_world(p: &StartGameParams) -> GeneratedWorld {
    let (w, h) = session_map_dimensions(&p.map_size);
    let opts = session_world_gen_options(&p.map_size, &session_gen_opts(p));
    generate(
        u32::from(w),
        u32::from(h),
        p.seed,
        world_type_of(&p.world_type_id),
        Some(&opts),
    )
}

#[test]
fn new_session_168x120_has_generator_rivers_in_render_dto() {
    let game = PlayableGame::new(params()).expect("session");
    let p = game.state().params.clone();
    assert_eq!(
        (game.state().map.width, game.state().map.height),
        (168, 120)
    );
    let world = expected_world(&p);
    let dto = render_map(game.state()).expect("render_map");
    println!(
        "MEASURE generator river_paths={} dto rivers={} dto riverRenderPaths={} villages={}",
        world.river_paths.len(),
        dto.rivers.len(),
        dto.river_render_paths.len(),
        world.villages.len()
    );
    assert!(
        !world.river_paths.is_empty(),
        "generator produced no rivers"
    );
    assert_eq!(dto.rivers.len(), world.river_paths.len());
    assert_eq!(dto.river_render_paths.len(), dto.rivers.len());
}

#[test]
fn session_features_match_generator_and_render_paths_match_full_terrain() {
    let game = PlayableGame::new(params()).expect("session");
    let p = game.state().params.clone();
    let world = expected_world(&p);
    let features = &game.state().map.features;
    assert_eq!(features, &map_features_of_world(&world));
    let paths: Vec<Vec<RiverPoint>> = world
        .river_paths
        .iter()
        .map(|path| {
            path.iter()
                .map(|c| RiverPoint {
                    q: c.q as i32,
                    r: c.r as i32,
                })
                .collect()
        })
        .collect();
    assert_eq!(features.river_paths, paths);
    let villages = features.hexes.iter().filter(|h| h.village).count();
    assert_eq!(villages, world.villages.len());
    let deposits = features
        .hexes
        .iter()
        .filter(|h| h.deposit.is_some())
        .count();
    let expected_deposits = (0..i64::from(world.height))
        .flat_map(|r| (0..i64::from(world.width)).map(move |q| (q, r)))
        .filter(|&(q, r)| {
            world
                .deposits
                .get(&hex_key(q, r))
                .is_some_and(|d| d.zloze.is_some())
        })
        .count();
    assert_eq!(deposits, expected_deposits);
    let river_hexes = features.hexes.iter().filter(|h| h.river).count();
    let expected_river_hexes = world.hexes.iter().filter(|(_, h)| h.river_present).count();
    assert_eq!(river_hexes, expected_river_hexes);

    // The session keeps a lossy terrain (4 kinds); the render paths it yields must equal the ones
    // computed on the generator's full terrain.
    let dto = render_map(game.state()).expect("render_map");
    let kinds: Vec<_> = dto.rivers.iter().map(|r| r.kind).collect();
    assert!(kinds.iter().all(Option::is_some));
    let full = river_render_paths(&world.hexes, &paths, &kinds).expect("full terrain paths");
    let equal = full
        .iter()
        .zip(&dto.river_render_paths)
        .filter(|(a, b)| a == b)
        .count();
    println!(
        "MEASURE river hexes={river_hexes} villages={villages} deposits={deposits} render paths equal to full terrain: {equal}/{}",
        full.len()
    );
    assert_eq!(dto.river_render_paths, full);
    for (river, dto_river) in paths.iter().zip(&dto.rivers) {
        let hexes: Vec<(i32, i32)> = river.iter().map(|c| (c.q, c.r)).collect();
        let dto_hexes: Vec<(i32, i32)> = dto_river.hexes.iter().map(|c| (c.q, c.r)).collect();
        assert_eq!(hexes, dto_hexes);
    }
}

#[test]
fn save_and_load_keep_map_features() {
    let game = PlayableGame::new(params()).expect("session");
    let text = game.save_json().expect("save");
    let (loaded, _) = PlayableGame::load_json(&text).expect("load");
    assert!(!loaded.state().map.features.river_paths.is_empty());
    assert_eq!(loaded.state().map.features, game.state().map.features);
    assert_eq!(
        render_map(loaded.state()).expect("render loaded"),
        render_map(game.state()).expect("render")
    );
}

#[test]
fn old_save_without_features_loads_with_empty_features() {
    let game = PlayableGame::new(StartGameParams {
        map_size: "Malenki".to_owned(),
        seed: 7,
        ..StartGameParams::default()
    })
    .expect("session");
    let mut value: serde_json::Value =
        serde_json::from_str(&game.save_json().expect("save")).expect("json");
    let removed = remove_key(&mut value, "features");
    assert!(removed, "save carries map.features");
    let (loaded, _) = PlayableGame::load_json(&value.to_string()).expect("load old save");
    assert!(loaded.state().map.features.is_empty());
    assert!(render_map(loaded.state())
        .expect("render")
        .rivers
        .is_empty());
}

fn remove_key(value: &mut serde_json::Value, key: &str) -> bool {
    match value {
        serde_json::Value::Object(map) => {
            if map.contains_key("tiles") && map.remove(key).is_some() {
                return true;
            }
            map.values_mut().any(|v| remove_key(v, key))
        }
        serde_json::Value::Array(items) => items.iter_mut().any(|v| remove_key(v, key)),
        _ => false,
    }
}

#[test]
fn wire_state_omits_map_features_like_tiles() {
    let game = PlayableGame::new(params()).expect("session");
    assert!(!game.state().map.features.is_empty());
    let wire = serde_json::to_value(bridge::BridgeResult::State {
        state: game.state().clone(),
    })
    .expect("wire");
    let map = wire["state"]["map"].as_object().expect("map");
    assert!(!map.contains_key("features"));
    assert!(!map.contains_key("tiles"));
}
