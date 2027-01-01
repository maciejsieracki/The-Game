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
use civ_engine::domain::ai_turn_exec::execute_ai_commands;
use civ_engine::domain::ai_turn_profile::AiTurnOpts;
use civ_engine::domain::map_generator::GeneratedMap;
use civ_engine::domain::pathfinding::ruch_jednostek::terrain_move_cost;
use civ_engine::domain::playable::{
    playable_state_projection, MovementPoints, PlayableCity, PlayableError, PlayableGame,
    PlayableHexImprovement, PlayableMap, PlayablePlayer, PlayableState, PlayableTerrain,
    PlayableTile, PlayableUnit, PlayableUnitKind, StartGameParams,
};
use civ_engine::domain::playable_map_gen::{
    playable_terrain_of, session_generated_map, session_generated_world, session_web_gen_options,
    SESSION_MAP_GENERATOR_CURRENT,
};
use civ_engine::domain::playable_movement::{ruch_mapa_from_state, teren_of};
use civ_engine::domain::render_frame::{session_render_frame, snapshot_map_of, RenderUiParams};
use civ_engine::domain::save_migrations::enforce_army_stack_limit;
use civ_engine::domain::siege_battle_adapter::{MilitiaKind, RosterUnit};
use civ_engine::domain::siege_battle_adapter_playable::siege_inputs_from_playable;
use civ_engine::domain::siege_battle_apply::{apply_outcome, ApplyRosters};
use civ_engine::domain::siege_battle_session::{OutcomeUnit, SessionOutcome};
use civ_engine::domain::siege_tactics_inputs_terrain::{terrain_defense_multiplier, TerrainEntry};
use civ_engine::domain::siege_tactics_loop::LoopWinner;
use civ_engine::domain::turn_war_inputs::shared_border_pairs;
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
            // The render snapshot (map view, frame) shows the same terrain and the overlay of the
            // generator hex (forest or a deposit).
            let p = &game.state().params;
            let generator = session_generated_world(
                &p.map_size,
                &p.world_type_id,
                p.seed,
                &session_web_gen_options(p),
            )
            .expect("generator world");
            let snapshot = snapshot_map_of(game.state());
            for (tile, (key, hex)) in game.state().map.tiles.iter().zip(&snapshot.hexes) {
                let web = teren_of(tile.terrain).web_value();
                *seen.entry((web, tile.forest)).or_default() += 1;
                assert_eq!(*key, format!("{},{}", tile.position.x(), tile.position.y()));
                assert_eq!(hex.teren_bazowy, web);
                let source = generator.hexes.get(key).expect("generator hex");
                assert_eq!(hex.nakladka, source.overlay.key(), "{key}");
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

fn city(id: u64, owner: u64, x: u16, y: u16) -> PlayableCity {
    PlayableCity {
        id: CityId::new(id),
        owner_id: PlayerId::new(owner),
        name: format!("C{id}"),
        position: PositionDto::new(x, y),
        is_capital: false,
        population: 1,
        culture: 0,
    }
}

/// Plains board with two players and no cities or units.
fn plains_state(width: u16, height: u16) -> PlayableState {
    let mut state = PlayableGame::new_with_fixture_map(StartGameParams::default())
        .expect("fixture")
        .state()
        .clone();
    state.cities.clear();
    state.units.clear();
    state.players = [1, 2]
        .map(|id| PlayablePlayer {
            id: PlayerId::new(id),
            name: format!("P{id}"),
            civilization: "Rzymianie".to_owned(),
            is_human: id == 1,
        })
        .to_vec();
    (state.map.width, state.map.height) = (width, height);
    state.map.tiles = (0..usize::from(height))
        .flat_map(|y| (0..usize::from(width)).map(move |x| (x, y)))
        .map(|(x, y)| tile(x, y, PlayableTerrain::Plains, false))
        .collect();
    state
}

fn set_tile(state: &mut PlayableState, x: u16, y: u16, terrain: PlayableTerrain, forest: bool) {
    let index = usize::from(y) * usize::from(state.map.width) + usize::from(x);
    state.map.tiles[index] = tile(usize::from(x), usize::from(y), terrain, forest);
}

fn forested_cities(state: &PlayableState) -> usize {
    let forest = |c: &&PlayableCity| state.map.tile(c.position).expect("tile").forest;
    state.cities.iter().filter(forest).count()
}

// Web `clearHexForCityCenter` (`city-hex-clear.ts:64`): founding a city removes the forest of its hex only.
#[test]
fn founding_a_city_clears_its_forest() {
    let mut on_forest = 0;
    for world_type in WORLD_TYPES {
        for seed in [1, 77] {
            let mut game = PlayableGame::new(params(world_type, seed)).expect("session");
            let before = game.state().map.clone();
            game.found_first_city(None).expect("first city");
            let state = game.state();
            assert!(state.cities.len() > 1, "rivals and city-states founded too");
            assert_eq!(forested_cities(state), 0, "{world_type} {seed}");
            for (old, new) in before.tiles.iter().zip(&state.map.tiles) {
                let is_city = state.cities.iter().any(|c| c.position == old.position);
                on_forest += usize::from(is_city && old.forest);
                assert_eq!(new.terrain, old.terrain);
                assert_eq!(new.forest, old.forest && !is_city, "{:?}", old.position);
            }
        }
    }
    assert!(on_forest > 0, "no city was founded on a forest");

    // The scenario start city; seed 1 starts on a forest.
    let start = PlayableGame::new(params("kontynenty", 1)).expect("session");
    let at = start.state().start_plan.as_ref().expect("plan");
    let at = at.player_start_hex;
    assert!(start.state().map.tile(at).expect("tile").forest);
    let game = PlayableGame::new_with_founded_start_city(params("kontynenty", 1)).expect("session");
    assert_eq!(game.state().cities[0].position, at);
    assert_eq!(forested_cities(game.state()), 0);

    // A city founded by the AI during its turn.
    let mut state = plains_state(3, 1);
    set_tile(&mut state, 1, 0, PlayableTerrain::Hills, true);
    set_tile(&mut state, 2, 0, PlayableTerrain::Hills, true);
    let found = [AiCommand::FoundCityAt { q: 1, r: 0 }];
    execute_ai_commands(&mut state, PlayerId::new(2), &found);
    assert_eq!(state.cities.len(), 1);
    let forests: Vec<bool> = state.map.tiles.iter().map(|t| t.forest).collect();
    assert_eq!(forests, [false, false, true]);
    assert_eq!(state.map.tiles[1].terrain, PlayableTerrain::Hills);
}

// Web `enforceNoForestUnderCities` (`main.ts:16193`): after a load and at the turn boundary.
#[test]
fn forest_under_an_existing_city_goes_on_load_and_at_the_turn_boundary() {
    let mut state = plains_state(9, 1);
    state.cities = vec![city(1, 1, 0, 0), city(2, 2, 8, 0)];
    for x in [0, 4, 8] {
        set_tile(&mut state, x, 0, PlayableTerrain::Grassland, true);
    }
    let layers = |x, layers: &[&str]| PlayableHexImprovement {
        position: PositionDto::new(x, 0),
        ulepszenie: Some("tartak".to_owned()),
        ulepszenia: Some(layers.iter().map(|l| (*l).to_owned()).collect()),
    };
    state.map.improvements = vec![
        layers(0, &["droga", "tartak"]),
        layers(4, &["tartak"]),
        layers(8, &["oboz_lowiecki"]),
    ];
    let check = |state: &PlayableState, label: &str| {
        let forests: Vec<u16> = state
            .map
            .tiles
            .iter()
            .filter(|t| t.forest)
            .map(|t| t.position.x())
            .collect();
        assert_eq!(forests, [4], "{label}");
        let mut road = layers(0, &["droga"]);
        road.ulepszenie = Some("droga".to_owned());
        assert_eq!(
            state.map.improvements,
            [road, layers(4, &["tartak"])],
            "{label}"
        );
    };

    let mut game = PlayableGame::from_state(state);
    assert_eq!(forested_cities(game.state()), 2);
    let text = game.save_json().expect("save");
    let (loaded, _) = PlayableGame::load_json(&text).expect("load");
    check(loaded.state(), "load");
    game.advance_turn().expect("turn");
    check(game.state(), "turn");
}

// Web `finalizeHexClearing` (`main.ts:17008`): the end of a clearing sets `hex.nakladka = Nakladka.Brak` and
// leaves `hex.terenBazowy`. `wyrab` accepts a forest on any terrain (`improvement-build.ts:1203-1208`).
#[test]
fn clearing_a_forest_keeps_the_terrain_also_across_a_save() {
    for terrain in [
        PlayableTerrain::Grassland,
        PlayableTerrain::Plains,
        PlayableTerrain::Hills,
    ] {
        let mut state = PlayableGame::new_with_founded_start_city(params("kontynenty", 1))
            .expect("session")
            .state()
            .clone();
        let start = state.cities[0].position;
        let at = PositionDto::new(start.x() + 1, start.y());
        set_tile(&mut state, at.x(), at.y(), terrain, true);
        let mut expected = state.map.clone();
        let mut game = PlayableGame::from_state(state);
        game.set_owner_praca_pool(1, 1_000.0).expect("work pool");
        game.build_improvement("wyrab", i32::from(at.x()), i32::from(at.y()))
            .expect("clearing starts");
        assert_eq!(game.state().map, expected, "{terrain:?} while clearing");

        let text = game.save_json().expect("save");
        assert!(text.contains("\"turnsLeft\":1"), "clearing in the save");
        let (mut loaded, _) = PlayableGame::load_json(&text).expect("load");
        assert_eq!(loaded.state().map, expected, "{terrain:?} loaded");

        set_tile_forest(&mut expected, at, false);
        for (game, label) in [(&mut game, "played on"), (&mut loaded, "loaded")] {
            game.advance_turn().expect("turn");
            let tile = game.state().map.tile(at).expect("tile");
            assert_eq!((tile.terrain, tile.forest), (terrain, false), "{label}");
            assert_eq!(
                game.state().map.tiles,
                expected.tiles,
                "{terrain:?} {label}"
            );
            let text = game.save_json().expect("save");
            let (again, _) = PlayableGame::load_json(&text).expect("load");
            assert_eq!(again.state().map, game.state().map, "{terrain:?} {label}");
        }
    }
}

fn set_tile_forest(map: &mut PlayableMap, at: PositionDto, forest: bool) {
    let tile = map.tiles.iter_mut().find(|t| t.position == at);
    tile.expect("tile").forest = forest;
}

// The four checks below read the terrain through consumers that treat mountains unlike hills.

#[test]
fn mountains_close_a_shared_land_border() {
    let border = |terrain| {
        let mut state = plains_state(9, 1);
        state.cities = [(1, 0), (1, 1), (1, 2), (2, 6), (2, 7), (2, 8)]
            .into_iter()
            .enumerate()
            .map(|(i, (owner, x))| city(i as u64 + 1, owner, x, 0))
            .collect();
        for x in 3..6 {
            set_tile(&mut state, x, 0, terrain, false);
        }
        shared_border_pairs(&state).expect("pairs").len()
    };
    assert_eq!(border(PlayableTerrain::Hills), 1);
    assert_eq!(border(PlayableTerrain::Mountains), 0);
}

#[test]
fn a_wonder_cannot_stand_on_mountains() {
    let offered = |terrain| {
        let mut state = plains_state(3, 1);
        state.cities = vec![city(1, 1, 0, 0)];
        set_tile(&mut state, 1, 0, terrain, false);
        let mut game = PlayableGame::from_state(state);
        let ui = RenderUiParams {
            wonder_active: true,
            ..RenderUiParams::default()
        };
        let frame = session_render_frame(&mut game, Some(1), &ui).expect("frame");
        let highlight = serde_json::to_value(frame.overlays.build_highlight).expect("json");
        assert_eq!(highlight["kind"], "wonder");
        let hexes = highlight["hexes"].as_array().expect("hexes");
        hexes.iter().any(|h| h["q"] == 1 && h["r"] == 0)
    };
    assert!(offered(PlayableTerrain::Hills));
    assert!(!offered(PlayableTerrain::Mountains));
}

#[test]
fn a_retreat_does_not_enter_mountains() {
    let retreat = |terrain| {
        let mut state = plains_state(5, 1);
        state.cities = vec![city(1, 2, 1, 0)];
        state.units = vec![warrior(10, 1, 2, 0)];
        set_tile(&mut state, 3, 0, terrain, false);
        let atk = [RosterUnit::new("10", 1, "Wojownik", "piechota", 2, 0)];
        let rosters = ApplyRosters {
            city_id: 1,
            anchor_unit_id: 10,
            atk_roster: &atk,
            def_roster: &[],
        };
        let outcome = SessionOutcome {
            winner: LoopWinner::Draw,
            round_no: 1,
            units: vec![OutcomeUnit {
                roster_id: "10".to_owned(),
                side: civ_engine::domain::battle_setup_units::Side::Atk,
                hp: 5.0,
                max_hp: 10.0,
                dead: false,
                routed: false,
                removed: false,
            }],
            consumed_machines: Vec::new(),
            wall_ever_breached: false,
            unported: Vec::new(),
            rolls_drawn: 0,
        };
        let scene = [vec!["10".to_owned()], Vec::new()];
        apply_outcome(&mut state, &rosters, &outcome, &scene).expect("apply");
        state.units[0].position.x()
    };
    assert_eq!(retreat(PlayableTerrain::Hills), 3);
    // Web `mapHexPassableForUnit` closes water and mountains only, so polar stays open here.
    assert_eq!(retreat(PlayableTerrain::Polar), 3);
    assert_eq!(retreat(PlayableTerrain::Mountains), 2);
}

#[test]
fn an_oversized_stack_is_not_split_onto_mountains() {
    let split = |terrain| {
        let mut state = plains_state(2, 1);
        state.units = vec![warrior(10, 1, 0, 0), warrior(11, 1, 0, 0)];
        set_tile(&mut state, 1, 0, terrain, false);
        let mut dto = playable_state_projection(&state).expect("projection");
        let (moved, unplaced) = enforce_army_stack_limit(&mut dto, 1, 6);
        (moved.len(), unplaced.len())
    };
    assert_eq!(split(PlayableTerrain::Hills), (1, 0));
    assert_eq!(split(PlayableTerrain::Polar), (1, 0));
    assert_eq!(split(PlayableTerrain::Mountains), (0, 1));
}

// R-CLAUDE-P3-DANE-PIN: odnowa Milicji po calkowitym zniszczeniu (web `applyMilitiaDestroyedCooldown`,
// `siegeDefenders.ts:74-85`, pin 07d2fbd72; `militia_regen_turns` z `combat-params.json`).
#[test]
fn wiped_militia_starts_the_regen_cooldown_and_partial_loss_does_not() {
    let regen = |militia_survives: bool| {
        let mut state = plains_state(5, 1);
        state.cities = vec![city(1, 2, 1, 0)];
        state.units = vec![warrior(10, 1, 2, 0)];
        let atk = [RosterUnit::new("10", 1, "Wojownik", "piechota", 2, 0)];
        let def = ["militia-1-0", "militia-1-1"].map(|id| {
            let mut u = RosterUnit::new(id, 2, "Wojownik", "piechota", 1, 0);
            u.militia = Some(MilitiaKind::Wrecz);
            u
        });
        let rosters = ApplyRosters {
            city_id: 1,
            anchor_unit_id: 10,
            atk_roster: &atk,
            def_roster: &def,
        };
        let unit = |id: &str, side, hp: f64| OutcomeUnit {
            roster_id: id.to_owned(),
            side,
            hp,
            max_hp: 10.0,
            dead: hp <= 0.0,
            routed: false,
            removed: false,
        };
        use civ_engine::domain::battle_setup_units::Side;
        let outcome = SessionOutcome {
            winner: LoopWinner::Defender,
            round_no: 1,
            units: vec![
                unit("10", Side::Atk, 0.0),
                unit("militia-1-0", Side::Def, 0.0),
                unit(
                    "militia-1-1",
                    Side::Def,
                    if militia_survives { 4.0 } else { 0.0 },
                ),
            ],
            consumed_machines: Vec::new(),
            wall_ever_breached: false,
            unported: Vec::new(),
            rolls_drawn: 0,
        };
        let scene = [
            vec!["10".to_owned()],
            vec!["militia-1-0".to_owned(), "militia-1-1".to_owned()],
        ];
        let turn = state.turn;
        apply_outcome(&mut state, &rosters, &outcome, &scene).expect("apply");
        let at = state.militia_regen_at_turn.values().next().copied();
        let inputs = siege_inputs_from_playable(&state, 1, None).expect("inputs");
        assert_eq!(inputs.city.militia_regen_at_turn, at.map(f64::from));
        at.map(|a| a - turn)
    };
    assert_eq!(regen(false), Some(5));
    assert_eq!(regen(true), None);
}
