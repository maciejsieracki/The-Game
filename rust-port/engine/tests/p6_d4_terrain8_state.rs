//! R-CLAUDE-D4-TERENY-8-20261223: the session state keeps the eight web terrains and the forest overlay.
//!
//! Vectors: `p6_d4_terrain8_vectors/web-terrain8.json` = output of the running web code (pin `07d2fbd72`),
//! written by `gen_terrain8_vectors.mjs`. `old-save-4-terrains.json` = a save written by the engine at the
//! base commit of this topic (`5395904`), when the state had four terrains with the forest as one of them.

use std::collections::BTreeMap;

use civ_engine::data::units_combat::parse_terrain_combat;
use civ_engine::domain::ai_siege::terrain_defence_multiplier;
use civ_engine::domain::ai_turn::AiCommand;
use civ_engine::domain::ai_turn_core::decide_ai_turn_session_with;
use civ_engine::domain::ai_turn_profile::AiTurnOpts;
use civ_engine::domain::map_generator::GeneratedMap;
use civ_engine::domain::pathfinding::ruch_jednostek::terrain_move_cost;
use civ_engine::domain::playable::{
    MovementPoints, PlayableCity, PlayableError, PlayableGame, PlayablePlayer, PlayableState,
    PlayableTerrain, PlayableTile, PlayableUnit, PlayableUnitKind, StartGameParams,
};
use civ_engine::domain::playable_map_gen::{
    playable_terrain_of, session_generated_map, SESSION_MAP_GENERATOR_CURRENT,
};
use civ_engine::domain::playable_movement::{ruch_mapa_from_state, teren_of};
use civ_engine::domain::render_frame::snapshot_map_of;
use civ_engine::domain::siege_tactics_inputs_terrain::{terrain_defense_multiplier, TerrainEntry};
use civ_engine::domain::{CityId, PlayerId, PositionDto, UnitId};
use serde_json::Value;

const WORLD_TYPES: [&str; 4] = ["kontynenty", "pangea", "wyspy", "ziemia"];

fn vectors() -> Value {
    serde_json::from_str(include_str!("p6_d4_terrain8_vectors/web-terrain8.json")).expect("vectors")
}

fn params(world_type: &str, seed: u32) -> StartGameParams {
    StartGameParams {
        map_size: "Malenki".to_owned(),
        world_type_id: world_type.to_owned(),
        seed,
        ..StartGameParams::default()
    }
}

fn terrain_of_web(web: &str) -> PlayableTerrain {
    PlayableTerrain::ALL
        .into_iter()
        .find(|t| teren_of(*t).web_value() == web)
        .unwrap_or_else(|| panic!("no session terrain for {web}"))
}

fn tile(x: usize, y: usize, terrain: PlayableTerrain, forest: bool) -> PlayableTile {
    PlayableTile {
        position: PositionDto::new(x as u16, y as u16),
        terrain,
        forest,
        passable: terrain.is_passable(),
    }
}

fn warrior(id: u64, owner: u64, x: u16, y: u16) -> PlayableUnit {
    PlayableUnit {
        id: UnitId::new(id),
        owner_id: PlayerId::new(owner),
        kind: PlayableUnitKind::Warrior,
        position: PositionDto::new(x, y),
        movement: MovementPoints::new(9.0),
        movement_max: MovementPoints::new(9.0),
        selected: false,
    }
}

/// Independent comparison through the web names, so an error in `playable_terrain_of` cannot hide.
fn assert_same_map(state: &PlayableState, generated: &GeneratedMap, label: &str) {
    use civ_engine::domain::map_generator::Terrain;
    assert_eq!(state.map.tiles.len(), generated.tiles.len(), "{label}");
    for (tile, source) in state.map.tiles.iter().zip(&generated.tiles) {
        let web = match source.terrain {
            Terrain::Sea => "morze",
            Terrain::ShallowSea => "plytkie_morze",
            Terrain::Grassland => "laka",
            Terrain::Plains => "rownina",
            Terrain::Desert => "pustynia",
            Terrain::Hills => "wzgorza",
            Terrain::Mountains => "gory",
            Terrain::Polar => "polarny",
        };
        let at = (i32::from(tile.position.x()), i32::from(tile.position.y()));
        assert_eq!(at, (source.coord.q, source.coord.r), "{label}");
        assert_eq!(teren_of(tile.terrain).web_value(), web, "{label} {at:?}");
        assert_eq!(tile.terrain, playable_terrain_of(source.terrain));
        assert_eq!(tile.forest, source.forest, "{label} {at:?}");
    }
}

#[test]
fn session_map_keeps_every_generator_terrain_and_forest() {
    let mut seen: BTreeMap<(&str, bool), usize> = BTreeMap::new();
    for world_type in WORLD_TYPES {
        for seed in [1234, 77] {
            let params = params(world_type, seed);
            let generated =
                session_generated_map(&params, SESSION_MAP_GENERATOR_CURRENT).expect("generator");
            let game = PlayableGame::new(params).expect("session");
            assert_same_map(game.state(), &generated, &format!("{world_type} {seed}"));
            // The render snapshot (map view, frame) shows the same terrain and overlay.
            let snapshot = snapshot_map_of(game.state());
            for (tile, (key, hex)) in game.state().map.tiles.iter().zip(&snapshot.hexes) {
                let web = teren_of(tile.terrain).web_value();
                *seen.entry((web, tile.forest)).or_default() += 1;
                assert_eq!(*key, format!("{},{}", tile.position.x(), tile.position.y()));
                assert_eq!(hex.teren_bazowy, web);
                assert_eq!(hex.nakladka, if tile.forest { "las" } else { "brak" });
            }
        }
    }
    eprintln!("terrain counts: {seen:?}");
    for terrain in PlayableTerrain::ALL {
        let web = teren_of(terrain).web_value();
        assert!(seen.contains_key(&(web, false)), "{web} not covered");
    }
    assert!(seen.contains_key(&("wzgorza", true)), "forest on hills");
    assert!(seen.contains_key(&("laka", true)), "forest on grassland");
}

#[test]
fn move_cost_and_terrain_rules_match_the_web() {
    let combat = parse_terrain_combat().expect("terrain-combat.json");
    let entries: Vec<TerrainEntry<'_>> = combat
        .iter()
        .map(|t| TerrainEntry {
            teren: &t.teren,
            bonus_obrona: Some(t.bonus_obrona.as_str()),
        })
        .collect();
    let root = vectors();
    let rows = root["terrains"].as_array().expect("terrains");
    assert_eq!(rows.len(), 16);
    for row in rows {
        let web = row["teren"].as_str().expect("teren");
        let las = row["las"].as_bool().expect("las");
        let terrain = terrain_of_web(web);
        let mut state = PlayableState::empty();
        (state.map.width, state.map.height) = (1, 1);
        state.map.tiles = vec![tile(0, 0, terrain, las)];
        let cost = terrain_move_cost(ruch_mapa_from_state(&state).get((0, 0)).expect("hex"));
        assert_eq!(
            cost,
            row["moveCost"].as_f64().unwrap_or(f64::INFINITY),
            "{web} las={las}"
        );
        assert_eq!(terrain.is_passable(), cost.is_finite(), "{web} passable");
        assert_eq!(Some(terrain.is_open_land()), row["canFoundCity"].as_bool());
        assert_eq!(
            Some(terrain_defence_multiplier(web)),
            row["siegeDefence"].as_f64(),
            "{web} siege"
        );
        for (role, key) in [
            ("Linia", "battleDefenceInfantry"),
            ("Dystans", "battleDefenceRanged"),
        ] {
            assert_eq!(
                Some(terrain_defense_multiplier(web, role, &entries)),
                row[key].as_f64(),
                "{web} {role}"
            );
        }
    }
    assert!(!PlayableTerrain::Mountains.is_passable() && !PlayableTerrain::Polar.is_passable());
}

#[test]
fn a_march_cannot_cross_mountains_or_polar() {
    for terrain in PlayableTerrain::ALL {
        let mut state = PlayableGame::new_with_fixture_map(StartGameParams::default())
            .expect("fixture")
            .state()
            .clone();
        (state.map.width, state.map.height) = (3, 1);
        state.map.tiles = vec![
            tile(0, 0, PlayableTerrain::Plains, false),
            tile(1, 0, terrain, false),
            tile(2, 0, PlayableTerrain::Plains, false),
        ];
        state.cities.clear();
        state.units = vec![warrior(900, 1, 0, 0)];
        let mut game = PlayableGame::from_state(state);
        game.select_unit(900).expect("select");
        let moved = game.move_unit(900, PositionDto::new(2, 0));
        if terrain.is_passable() {
            moved.unwrap_or_else(|e| panic!("{terrain:?}: {e}"));
            assert_eq!(game.state().units[0].position, PositionDto::new(2, 0));
        } else {
            assert_eq!(moved, Err(PlayableError::MarchNoRoute), "{terrain:?}");
        }
    }
}

#[test]
fn player_start_and_start_units_stand_on_passable_hexes() {
    for world_type in WORLD_TYPES {
        for seed in [1234, 77, 42, 7] {
            let label = format!("{world_type} {seed}");
            let mut game = PlayableGame::new(params(world_type, seed)).expect("session");
            let start = game.state().start_plan.as_ref().expect("plan");
            assert!(
                !start.ai_owners.is_empty(),
                "{label}: the cluster plan was not dropped"
            );
            let at = start.player_start_hex;
            let passable = |state: &PlayableState, p| state.map.tile(p).expect("tile").passable;
            assert!(passable(game.state(), at), "{label}: start hex");
            game.found_first_city(None).expect("first city");
            let state = game.state();
            assert!(state.units.iter().any(|u| u.owner_id == PlayerId::new(1)));
            for unit in &state.units {
                let tile = state.map.tile(unit.position).expect("tile");
                assert!(tile.passable, "{label}: unit {unit:?} on {tile:?}");
            }
            for city in &state.cities {
                let tile = state.map.tile(city.position).expect("tile");
                assert!(tile.terrain.is_open_land(), "{label}: {city:?} on {tile:?}");
            }
        }
    }
}

fn founding_state(case: &Value) -> PlayableState {
    let int = |v: &Value| v.as_u64().expect("number");
    let mut state = PlayableState::empty();
    let grid: Vec<&str> = case["grid"]
        .as_array()
        .expect("grid")
        .iter()
        .map(|row| row.as_str().expect("row"))
        .collect();
    state.map.width = grid[0].len() as u16;
    state.map.height = grid.len() as u16;
    for (y, row) in grid.iter().enumerate() {
        for (x, ch) in row.chars().enumerate() {
            let terrain = match ch.to_ascii_uppercase() {
                'L' => PlayableTerrain::Grassland,
                'R' => PlayableTerrain::Plains,
                'W' => PlayableTerrain::Hills,
                'G' => PlayableTerrain::Mountains,
                'P' => PlayableTerrain::Desert,
                'X' => PlayableTerrain::Polar,
                'C' => PlayableTerrain::ShallowWater,
                'S' => PlayableTerrain::Water,
                other => panic!("letter {other}"),
            };
            state
                .map
                .tiles
                .push(tile(x, y, terrain, ch.is_ascii_lowercase()));
        }
    }
    state.turn = int(&case["turn"]) as u32;
    "kamien".clone_into(&mut state.params.epoch_id);
    state
        .economy
        .praca_pool_by_owner
        .insert(2, case["praca"].as_f64().expect("praca"));
    for c in case["cities"].as_array().expect("cities") {
        state.cities.push(PlayableCity {
            id: CityId::new(int(&c[0])),
            owner_id: PlayerId::new(int(&c[1])),
            name: format!("C{}", c[0]),
            position: PositionDto::new(int(&c[2]) as u16, int(&c[3]) as u16),
            is_capital: true,
            population: int(&c[4]) as u32,
            culture: 0,
        });
    }
    for u in case["units"].as_array().expect("units") {
        let (x, y) = (int(&u[2]) as u16, int(&u[3]) as u16);
        state.units.push(warrior(int(&u[0]), int(&u[1]), x, y));
    }
    for id in [1, 2] {
        state.players.push(PlayablePlayer {
            id: PlayerId::new(id),
            name: format!("P{id}"),
            civilization: "Rzymianie".to_owned(),
            is_human: id == 1,
        });
    }
    state
}

#[test]
fn ai_city_site_choice_on_eight_terrains_matches_the_web() {
    let root = vectors();
    let opts = AiTurnOpts {
        power_rank: Some(2),
        ..AiTurnOpts::default()
    };
    let (mut polar, mut expansion) = (0, 0);
    for (i, case) in root["founding"]
        .as_array()
        .expect("founding")
        .iter()
        .enumerate()
    {
        let state = founding_state(case);
        let got: Vec<(i32, i32)> = decide_ai_turn_session_with(&state, PlayerId::new(2), &opts)
            .into_iter()
            .filter_map(|c| match c {
                AiCommand::FoundCityAt { q, r } => Some((q, r)),
                _ => None,
            })
            .collect();
        let want: Vec<(i32, i32)> = case["web"]
            .as_array()
            .expect("web")
            .iter()
            .map(|h| (h[0].as_i64().unwrap() as i32, h[1].as_i64().unwrap() as i32))
            .collect();
        assert_eq!(got, want, "case {i}");
        let has_city = case["cities"].as_array().unwrap().len() > 1;
        for &(q, r) in &want {
            let at = PositionDto::new(q as u16, r as u16);
            let on_polar = state.map.tile(at).unwrap().terrain == PlayableTerrain::Polar;
            assert!(!(on_polar && has_city), "expansion never picks polar");
            polar += usize::from(on_polar);
            expansion += usize::from(has_city);
        }
    }
    assert!(polar > 0 && expansion > 0, "{polar} {expansion}");
}

#[test]
fn new_save_round_trips_terrain_and_forest_in_both_save_parts() {
    let mut game = PlayableGame::new(params("kontynenty", 1234)).expect("session");
    game.found_first_city(None).expect("first city");
    let text = game.save_json().expect("save");
    assert!(!text.contains("\"Forest\""));
    let (loaded, _) = PlayableGame::load_json(&text).expect("load");
    assert_eq!(loaded.state().map, game.state().map);
    let dto: Value = serde_json::from_str(&text).expect("json");
    let dto_tiles = dto["state"]["map"]["tiles"].as_array().expect("dto tiles");
    assert_eq!(dto_tiles.len(), game.state().map.tiles.len());
    for (held, tile) in dto_tiles.iter().zip(&game.state().map.tiles) {
        assert_eq!(held["terrain"], serde_json::to_value(tile.terrain).unwrap());
        assert_eq!(held["forest"].as_bool().unwrap_or(false), tile.forest);
    }
}

#[test]
fn save_from_before_the_change_loads_with_forest_as_overlay_on_plains() {
    let text = include_str!("p6_d4_terrain8_vectors/old-save-4-terrains.json");
    let raw: Value = serde_json::from_str(text).expect("json");
    let old = raw["playable"]["state"]["map"]["tiles"]
        .as_array()
        .expect("tiles");
    let (game, _) = PlayableGame::load_json(text).expect("old save loads");
    let tiles = &game.state().map.tiles;
    assert_eq!((old.len(), tiles.len()), (40, 40));
    let mut forests = 0;
    for (old, tile) in old.iter().zip(tiles) {
        let (terrain, forest) = match old["terrain"].as_str().expect("terrain") {
            "Forest" => (PlayableTerrain::Plains, true),
            "Plains" => (PlayableTerrain::Plains, false),
            "Hills" => (PlayableTerrain::Hills, false),
            "Water" => (PlayableTerrain::Water, false),
            other => panic!("not an old terrain: {other}"),
        };
        assert_eq!((tile.terrain, tile.forest), (terrain, forest));
        assert_eq!(Some(tile.passable), old["passable"].as_bool());
        forests += usize::from(forest);
    }
    assert_eq!(forests, 6);
    // Written again it uses the new form, in both parts, and holds the same map.
    let again = game.save_json().expect("save");
    assert!(!again.contains("\"Forest\""));
    assert_eq!(again.matches("\"forest\":true").count(), 2 * forests);
    let (reloaded, _) = PlayableGame::load_json(&again).expect("reload");
    assert_eq!(reloaded.state().map, game.state().map);
}
