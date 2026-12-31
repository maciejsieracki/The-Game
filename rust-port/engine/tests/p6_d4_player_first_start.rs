//! R-CLAUDE-D4-START-GRACZ-PIERWSZY-20261230 (approved deviation from the web, owner decision
//! 2026-12-23): the player takes a start place first, the other civilisations are placed after, and
//! the session reports how many of them did not fit when the first city is founded.
//!
//! The web (pin `07d2fbd72`) leaves the player cluster empty when no hex passes the player gates and
//! there are no city states (`clusters.ts:3788`, `cluster-spawn.ts:229`): start (0,0) and no rival.
//!
//! The vectors of `p6_d4_player_cluster_vectors` (written by the running web) are reused: the start the
//! web gives the same map with city states on is the start the player must get without them.

use civ_engine::data::civilizations::{parse_city_names_pools, parse_civs};
use civ_engine::domain::hex::HexCoord;
use civ_engine::domain::map_generator::GeneratedMap;
use civ_engine::domain::mapgen::cluster_compute::{
    build_cluster_spawn_plan, build_cluster_spawn_plan_player_first, BuildClusterSpawnInput,
};
use civ_engine::domain::playable::{PlayableGame, PlayableStartPlan, StartGameParams};
use civ_engine::domain::playable_map_gen::{
    session_generated_map, OWNER_ID_SHIFT, SESSION_MAP_GENERATOR_CURRENT,
};
use civ_engine::domain::{PlayerId, PositionDto};
use serde_json::{json, Value};

const VECTORS: &str = include_str!("p6_d4_player_cluster_vectors/web-player-cluster.json");
const HUMAN: PlayerId = PlayerId::new(1);
const UNPLACED_KEY: &str = "unplacedCivilizations";

fn case(name: &str) -> Value {
    let vectors: Value = serde_json::from_str(VECTORS).expect("vectors parse");
    vectors["cases"]
        .as_array()
        .expect("cases")
        .iter()
        .find(|c| c["name"] == name)
        .unwrap_or_else(|| panic!("no case {name}"))
        .clone()
}

fn params_of(case: &Value) -> StartGameParams {
    serde_json::from_value(case["params"].clone()).expect("wizard DTO")
}

/// A wizard game on a tiny or small island map with 20 % of land (measurement of item 26).
fn island_params(map_size: &str, seed: u32, civ_types: u16, city_states: u16) -> StartGameParams {
    let mut params = StartGameParams {
        map_size: map_size.to_owned(),
        world_type_id: "wyspy".to_owned(), // i18n-allow: world type key of the wizard
        seed,
        civ_types_count: civ_types,
        city_states_count: city_states,
        land_fraction_percent: 20,
        ..StartGameParams::default()
    };
    params.advanced.land_fraction_custom = true;
    params
}

fn start_plan(game: &PlayableGame) -> &PlayableStartPlan {
    game.state().start_plan.as_ref().expect("start plan")
}

/// The unplaced count as the client sees it (`state.startPlan`); `None` when the field is absent.
fn unplaced_in_contract(game: &PlayableGame) -> Option<u64> {
    let state = serde_json::to_value(game.state()).expect("state JSON");
    state["startPlan"].get(UNPLACED_KEY).map(|v| {
        v.as_u64()
            .unwrap_or_else(|| panic!("{UNPLACED_KEY} is not a number: {v}"))
    })
}

fn hex_of(position: PositionDto) -> HexCoord {
    HexCoord::new(i32::from(position.x()), i32::from(position.y()))
}

/// A valid start: a passable hex of the session map with at least one passable neighbor.
fn assert_valid_start(game: &PlayableGame, at: PositionDto) {
    let map = &game.state().map;
    let passable = |hex: HexCoord| {
        map.tiles
            .iter()
            .any(|t| hex_of(t.position) == hex && t.passable)
    };
    let start = hex_of(at);
    assert!(passable(start), "start {start:?} is not passable");
    assert!(
        start.neighbors().into_iter().any(passable),
        "start {start:?} has no passable neighbor"
    );
}

/// Foreign civilisations whose capital stands on the map.
fn founded_foreign_capitals(game: &PlayableGame) -> usize {
    start_plan(game)
        .cluster_capital_owner_ids
        .iter()
        .filter(|id| game.state().cities.iter().any(|c| c.owner_id == **id))
        .count()
}

#[test]
fn player_without_a_web_cluster_takes_the_start_first_and_the_others_follow() {
    let off = case("Standardowy-wyspy-20-1-off");
    let with_city_states = case("Standardowy-wyspy-20-1-default");
    // The web itself has no start and no rival on this map.
    assert_eq!(off["start"], json!([0, 0]));
    assert_eq!(off["slots"], json!([]));

    let mut game = PlayableGame::new(params_of(&off)).expect("new game");
    let plan = start_plan(&game).clone();
    let at = plan.player_start_hex;
    assert_eq!(json!([at.x(), at.y()]), with_city_states["start"]);
    assert_valid_start(&game, at);
    assert!(!plan.player_start_city_name.is_empty());

    // Every requested foreign civilisation is placed after the player, away from the player.
    let foreign = usize::from(game.state().params.civ_types_count) - 1;
    assert_eq!(plan.cluster_capital_owner_ids.len(), foreign);
    let separation = plan
        .spawn_cities
        .iter()
        .filter(|c| plan.cluster_capital_owner_ids.contains(&c.owner_id))
        .map(|c| hex_of(c.position).distance(hex_of(at)))
        .min()
        .expect("foreign capitals");
    assert!(separation >= 12, "foreign capital {separation} hexes away");
    assert_eq!(
        unplaced_in_contract(&game),
        None,
        "no count before the city"
    );

    game.found_first_city(None)
        .expect("first city on the start");
    assert!(game
        .state()
        .cities
        .iter()
        .any(|c| c.owner_id == HUMAN && c.position == at));
    assert_eq!(founded_foreign_capitals(&game), foreign);
    assert_eq!(
        unplaced_in_contract(&game),
        None,
        "everybody fits: no field"
    );
}

#[test]
fn civilisations_that_do_not_fit_are_counted_once_the_first_city_is_founded() {
    // Tiny islands, seed 3: 8 civilisations requested with 4 city states, 7 placed (city state spacing of item 30).
    let mut game = PlayableGame::new(island_params("Malenki", 3, 8, 4)).expect("new game"); // i18n-allow: map size label of the wizard
    let at = start_plan(&game).player_start_hex;
    assert_valid_start(&game, at);
    assert_eq!(
        unplaced_in_contract(&game),
        None,
        "no count before the city"
    );
    let before = game.save_json().expect("save before the city");

    game.found_first_city(None)
        .expect("first city on the start");
    let foreign = usize::from(game.state().params.civ_types_count) - 1;
    let unplaced = foreign - founded_foreign_capitals(&game);
    assert_eq!(unplaced, 1);
    assert_eq!(unplaced_in_contract(&game), Some(1));

    // Save and load keep the number, and no second founding can raise the message again.
    let after = game.save_json().expect("save after the city");
    let mut loaded = PlayableGame::load_json(&after).expect("load").0;
    assert_eq!(unplaced_in_contract(&loaded), Some(1));
    assert!(loaded.found_first_city(None).is_err());
    assert!(game.found_first_city(None).is_err());

    // A save from before the city holds no count; founding after the load counts the same.
    let mut resumed = PlayableGame::load_json(&before).expect("load").0;
    assert_eq!(unplaced_in_contract(&resumed), None);
    resumed.found_first_city(None).expect("first city");
    assert_eq!(unplaced_in_contract(&resumed), Some(1));
}

fn same_plan_as_web(map: &GeneratedMap, params: &StartGameParams) {
    let civs = parse_civs().expect("civs");
    let pools = parse_city_names_pools().expect("pools");
    let input = BuildClusterSpawnInput {
        map,
        civs: &civs,
        seed: params.seed,
        player_typ: &params.civ_id,
        rywale_na_klaster: i64::from(params.city_states_count),
        aktywne_typy: Some(i64::from(params.civ_types_count)),
        start_epoch_id: Some(&params.epoch_id),
        city_names_pools: Some(&pools),
        preferred_civ_ids: None,
    };
    let web = build_cluster_spawn_plan(&input).expect("web plan");
    let player_first = build_cluster_spawn_plan_player_first(&input).expect("player first plan");
    let cluster = &web.placement.klastry[web.placement.player_typ_index];
    assert!(
        !cluster.miasta.is_empty(),
        "the case needs a player cluster"
    );
    // Positions, owners, names, clusters and, through them, the random stream.
    assert_eq!(web, player_first, "seed {}", params.seed);
}

#[test]
fn maps_where_the_web_has_a_player_cluster_are_unchanged() {
    for (map_size, seed, civ_types, city_states) in [
        ("Malenki", 1, 4, 3),  // i18n-allow: map size label of the wizard
        ("Malenki", 8, 8, 4),  // i18n-allow: map size label of the wizard
        ("Malenki", 12, 8, 3), // i18n-allow: map size label of the wizard
    ] {
        let params = island_params(map_size, seed, civ_types, city_states);
        let game = PlayableGame::new(params).expect("new game");
        let params = game.state().params.clone();
        let map = session_generated_map(&params, SESSION_MAP_GENERATOR_CURRENT).expect("map");
        same_plan_as_web(&map, &params);
    }

    // The session start plan against the running web, on a map where everybody fits.
    let web = case("Mały-wyspy-20-1-off"); // i18n-allow: map size label in the web vector key
    let mut game = PlayableGame::new(params_of(&web)).expect("new game");
    let plan = start_plan(&game).clone();
    let start = plan.player_start_hex;
    assert_eq!(json!([start.x(), start.y()]), web["start"]);
    assert_eq!(json!(plan.player_start_city_name), web["startCityName"]);
    let owners: Value = plan
        .ai_owners
        .iter()
        .map(|a| json!([a.owner_id.get() - OWNER_ID_SHIFT, a.civ_id]))
        .collect();
    assert_eq!(owners, web["aiOwners"]);
    let cities: Value = plan
        .spawn_cities
        .iter()
        .map(|c| {
            let owner = c.owner_id.get() - OWNER_ID_SHIFT;
            json!([c.position.x(), c.position.y(), owner, c.name])
        })
        .collect();
    assert_eq!(cities, web["spawnCities"]);
    game.found_first_city(None).expect("first city");
    assert_eq!(unplaced_in_contract(&game), None);
}
