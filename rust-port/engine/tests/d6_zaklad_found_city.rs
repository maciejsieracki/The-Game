//! R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231 (D6-115, K2-K4): command `found_city { position }`, founding a later city
//! of the human player (web `tryFoundPlayerCityAt`, pin `07d2fbd72`, `gra/src/main.ts:16451-16530`).
//! Tests: Work and population cost of the source city, refusal codes (state unchanged), bridge wire JSON, save/load.

#[path = "../src/bridge.rs"]
#[allow(dead_code)]
mod bridge;

use bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand, StartGameParams};
use civ_engine::domain::terrain::city_founding::found_city_work_cost;
use civ_engine::domain::{PlayerId, PositionDto};
use civ_engine::{PlayableError, PlayableGame, PlayableState, PlayableTerrain};

const HUMAN_OWNER: u64 = 1;

fn human_cities(state: &PlayableState) -> Vec<(u64, PositionDto, u32, bool)> {
    state
        .cities
        .iter()
        .filter(|city| city.owner_id.get() == HUMAN_OWNER)
        .map(|city| {
            (
                city.id.get(),
                city.position,
                city.population,
                city.is_capital,
            )
        })
        .collect()
}

/// A new game with the capital founded, a Work pool of 100 and capital population `capital_pop`.
fn game_with_capital(capital_pop: u32) -> (PlayableGame, u64) {
    let mut game = PlayableGame::new(StartGameParams::default()).expect("new game");
    game.found_first_city(None).expect("first city");
    let capital = human_cities(game.state())[0].0;
    game.set_owner_praca_pool(HUMAN_OWNER, 100.0)
        .expect("praca pool");
    game.set_city_population_for_scenario(capital, capital_pop)
        .expect("capital population");
    (game, capital)
}

/// The first hex where the command founds a city (this session state changes too).
fn founded_site(game: &mut PlayableGame) -> PositionDto {
    let tiles: Vec<PositionDto> = game
        .state()
        .map
        .tiles
        .iter()
        .map(|tile| tile.position)
        .collect();
    for position in tiles {
        if game.found_city(position).is_ok() {
            return position;
        }
    }
    panic!("no valid site on the default map");
}

fn refusal(result: Result<(), PlayableError>) -> (&'static str, String) {
    match result {
        Err(PlayableError::FoundCityRejected { code, reason }) => (code, reason),
        other => panic!("expected FoundCityRejected, got {other:?}"),
    }
}

/// K2: a second city costs Work (`foundCityWorkCost`) and 1 population of the source city; the new city is not a
/// capital, starts with population 1 and gets no army (only the first city gets start units).
#[test]
fn found_city_charges_work_and_source_population_and_adds_non_capital() {
    let (mut game, capital) = game_with_capital(3);
    let units_before = game.state().units.len();
    let site = founded_site(&mut game);

    let cities = human_cities(game.state());
    assert_eq!(cities.len(), 2, "capital plus the new city");
    let (_, pos, pop, is_capital) = cities
        .iter()
        .copied()
        .find(|(id, _, _, _)| *id != capital)
        .expect("new city");
    assert_eq!(pos, site);
    assert_eq!(pop, 1, "new city starts with population 1");
    assert!(!is_capital, "a later city is not a capital");

    let capital_pop = cities.iter().find(|c| c.0 == capital).expect("capital").2;
    assert_eq!(capital_pop, 2, "source city pays population cost 1");
    let praca = game
        .state()
        .economy
        .praca_pool_by_owner
        .get(&HUMAN_OWNER)
        .copied()
        .expect("praca pool");
    assert_eq!(
        praca,
        100.0 - found_city_work_cost(),
        "work cost deducted once"
    );
    assert_eq!(
        game.state().units.len(),
        units_before,
        "no start units for a later city"
    );
    let source_name = game
        .state()
        .cities
        .iter()
        .find(|city| city.id.get() == capital)
        .expect("capital")
        .name
        .clone();
    let city_name = &game
        .state()
        .cities
        .iter()
        .find(|city| city.position == site)
        .expect("new city")
        .name;
    // Web message with the source city (`main.ts:16517-16522`).
    assert_eq!(
        game.state().status,
        format!("Miasto {city_name} założone! (−1 👤 z {source_name})") // i18n-allow: web text, 1:1
    );
}

/// K2/K4: `canFoundCity` refusal on the capital hex (distance 0) -> `too_close`; cities, Work and population unchanged.
#[test]
fn found_city_refuses_too_close_and_keeps_state() {
    let (mut game, capital) = game_with_capital(3);
    let before = human_cities(game.state());
    let capital_pos = before.iter().find(|c| c.0 == capital).expect("capital").1;

    let (code, reason) = refusal(game.found_city(capital_pos));
    assert_eq!(code, "too_close");
    assert!(!reason.is_empty());
    assert_eq!(
        human_cities(game.state()),
        before,
        "refusal leaves cities unchanged"
    );
    assert_eq!(
        game.state()
            .economy
            .praca_pool_by_owner
            .get(&HUMAN_OWNER)
            .copied(),
        Some(100.0),
        "refusal leaves the work pool unchanged"
    );
}

/// K2: not enough Work -> `no_work`, no state change.
#[test]
fn found_city_refuses_without_work_and_keeps_state() {
    let (mut donor, _) = game_with_capital(3);
    let site = founded_site(&mut donor);

    let (mut game, capital) = game_with_capital(3);
    game.set_owner_praca_pool(HUMAN_OWNER, 0.0)
        .expect("praca pool");
    let before = human_cities(game.state());
    let (code, _) = refusal(game.found_city(site));
    assert_eq!(code, "no_work");
    assert_eq!(human_cities(game.state()), before);
    assert!(
        before.iter().any(|c| c.0 == capital && c.2 == 3),
        "source population untouched"
    );
}

/// K2: a source city below cost + 1 (capital = 1) -> `no_source_city`, no state change.
#[test]
fn found_city_refuses_without_source_city_and_keeps_state() {
    let (mut donor, _) = game_with_capital(3);
    let site = founded_site(&mut donor);

    let (mut game, _) = game_with_capital(1);
    let before = human_cities(game.state());
    let (code, reason) = refusal(game.found_city(site));
    assert_eq!(code, "no_source_city");
    assert!(!reason.is_empty());
    assert_eq!(human_cities(game.state()), before);
    assert_eq!(
        game.state()
            .economy
            .praca_pool_by_owner
            .get(&HUMAN_OWNER)
            .copied(),
        Some(100.0)
    );
}

/// K2: before the first city the command refuses with `first_city_missing` on the start hex (inside the circle,
/// land). Order as the web: the `canFoundCity` reason (e.g. sea at (5,5)) wins over the start circle.
#[test]
fn found_city_refuses_before_first_city() {
    let mut game = PlayableGame::new(StartGameParams::default()).expect("new game");
    let before = human_cities(game.state());
    let start = game
        .state()
        .start_plan
        .as_ref()
        .expect("start plan")
        .player_start_hex;
    let (code, _) = refusal(game.found_city(start));
    assert_eq!(code, "first_city_missing");
    assert_eq!(human_cities(game.state()), before);
    let (sea_code, _) = refusal(game.found_city(PositionDto::new(5, 5)));
    assert_eq!(
        sea_code, "sea",
        "canFoundCity wins over the start circle (web main.ts:12928-12940)"
    );
}

/// Before the first city `found_city` applies the start circle as web `validateFirstPlayerCityPlacement`
/// (`first-player-city.ts:36-48`). A hex outside the circle -> `first_city_start_reveal_denied` (web text), the start
/// hex -> `first_city_missing`. No state change on any refusal.
#[test]
fn found_city_before_first_city_checks_start_reveal() {
    let mut game = PlayableGame::new(StartGameParams::default()).expect("new game");
    let before = human_cities(game.state());
    let plan_start = game
        .state()
        .start_plan
        .as_ref()
        .expect("start plan")
        .player_start_hex;
    let radius = game.fog_session().start_reveal_radius;
    let start_q = f64::from(i32::from(plan_start.x()));
    let start_r = f64::from(i32::from(plan_start.y()));
    // A few land hexes outside the circle (distance > radius).
    let outside: Vec<PositionDto> = game
        .state()
        .map
        .tiles
        .iter()
        .filter(|t| {
            !matches!(
                t.terrain,
                PlayableTerrain::Water | PlayableTerrain::ShallowWater | PlayableTerrain::Mountains
            )
        })
        .map(|t| t.position)
        .filter(|p| {
            civ_engine::domain::start_reveal::hex_distance(
                f64::from(i32::from(p.x())),
                f64::from(i32::from(p.y())),
                start_q,
                start_r,
            ) > radius
        })
        .take(6)
        .collect();
    let mut codes = std::collections::BTreeSet::new();
    for position in outside {
        if let Err(PlayableError::FoundCityRejected { code, reason }) = game.found_city(position) {
            if code == "first_city_start_reveal_denied" {
                assert_eq!(
                    reason,
                    "Nie można założyć: poza oświetlonym obszarem startu" // i18n-allow: web player-facing text
                );
            }
            codes.insert(code);
        }
        assert_eq!(
            human_cities(game.state()),
            before,
            "no state change on a refusal"
        );
    }
    assert!(
        codes.contains("first_city_start_reveal_denied"),
        "a hex outside the start circle is refused with the web text; codes: {codes:?}"
    );
    let (start_code, _) = refusal(game.found_city(plan_start));
    assert_eq!(
        start_code, "first_city_missing",
        "heks w kregu startu -> first_city_missing"
    );
    assert_eq!(
        human_cities(game.state()),
        before,
        "no state change on a refusal"
    );
}

/// Measurement for the comment in `found_city.rs`: after `found_first_city` the rival queues are empty
/// (`spawnPendingSameTypeRivals`/`ForeignClusters`, web `main.ts:16501-16502`); `found_city` adds exactly one city.
#[test]
fn found_first_city_drains_rival_queues() {
    // Before found_first_city the rival queues must be non-empty, otherwise the measurement proves nothing.
    let mut game = PlayableGame::new(StartGameParams::default()).expect("new game");
    let before = game.state().start_plan.clone().expect("start plan");
    let queued_before = !before.spawn_cities.is_empty()
        || before.pending_same_type_rivals > 0
        || !before.pending_same_type_rival_owner_ids.is_empty();
    assert!(
        queued_before,
        "rival queues are non-empty before found_first_city"
    );

    // Found the capital with `found_first_city(None)` and set the Work pool.
    game.found_first_city(None).expect("first city");
    let capital = human_cities(game.state())[0].0;
    game.set_owner_praca_pool(HUMAN_OWNER, 100.0)
        .expect("praca pool");
    game.set_city_population_for_scenario(capital, 3)
        .expect("capital population");

    let plan = game.state().start_plan.clone().expect("start plan");
    assert!(
        plan.spawn_cities.is_empty(),
        "the foreign cluster queue is empty after found_first_city"
    );
    assert_eq!(
        plan.pending_same_type_rivals, 0,
        "the same-type rival queue is empty"
    );
    assert!(plan.pending_same_type_rival_owner_ids.is_empty());

    let cities_before = game.state().cities.len();
    founded_site(&mut game);
    assert_eq!(
        game.state().cities.len(),
        cities_before + 1,
        "found_city adds exactly one city"
    );
    let plan_after = game.state().start_plan.clone().expect("start plan");
    assert!(plan_after.spawn_cities.is_empty());
    assert_eq!(plan_after.pending_same_type_rivals, 0);
}

/// K2: a sea hex -> `sea`, a mountain hex -> `mountains` (codes from `canFoundCity`), no state change.
#[test]
fn found_city_refuses_sea_and_mountains() {
    let (mut game, _) = game_with_capital(3);
    let tiles: Vec<(PositionDto, PlayableTerrain)> = game
        .state()
        .map
        .tiles
        .iter()
        .map(|tile| (tile.position, tile.terrain))
        .collect();
    let sea = tiles
        .iter()
        .find(|(_, t)| matches!(t, PlayableTerrain::Water | PlayableTerrain::ShallowWater))
        .map(|(p, _)| *p)
        .expect("default map has water");
    let mountain = tiles
        .iter()
        .find(|(_, t)| *t == PlayableTerrain::Mountains)
        .map(|(p, _)| *p)
        .expect("default map has mountains");
    let before = human_cities(game.state());

    assert_eq!(
        refusal(game.found_city(sea)),
        ("sea", "Nie można założyć: morze".to_owned()) // i18n-allow: web player-facing text
    );
    assert_eq!(
        refusal(game.found_city(mountain)),
        ("mountains", "Nie można założyć: gory".to_owned()) // i18n-allow: web player-facing text
    );
    assert_eq!(human_cities(game.state()), before);
}

/// K4: a city founded by `found_city` survives save and load: `save_json` -> `load_json` gives the same cities, and
/// the save through the bridge after `LoadGame` is byte for byte the same.
#[test]
fn found_city_survives_save_and_load_through_bridge() {
    let (mut game, capital) = game_with_capital(3);
    let site = founded_site(&mut game);
    let save = game.save_json().expect("save game");

    let (loaded, _) = PlayableGame::load_json(&save).expect("load game");
    let cities = human_cities(loaded.state());
    assert_eq!(cities.len(), 2, "capital and the new city survive the save");
    assert!(cities.iter().any(|c| c.1 == site && c.2 == 1 && !c.3));
    assert!(cities.iter().any(|c| c.0 == capital && c.2 == 2));

    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    bridge
        .handle(BridgeRequest::new(
            "load",
            EngineCommand::LoadGame { save: save.clone() },
        ))
        .expect("load through bridge");
    let resaved = bridge
        .handle(BridgeRequest::new("resave", EngineCommand::SaveGame))
        .expect("save through bridge")
        .response
        .save_game
        .expect("save text");
    assert_eq!(resaved, save, "save -> load -> save is byte for byte");
}

/// K2: wire JSON of `found_city` (position required) and the bridge answer on a refusal.
#[test]
fn found_city_command_wire_shape() {
    let command: EngineCommand =
        serde_json::from_str(r#"{"kind":"found_city","position":{"x":4,"y":2}}"#).expect("command");
    assert_eq!(
        command,
        EngineCommand::FoundCity {
            position: PositionDto::new(4, 2)
        }
    );
    assert_eq!(
        serde_json::to_string(&command).expect("serializes"),
        r#"{"kind":"found_city","position":{"x":4,"y":2}}"#
    );
    assert!(
        serde_json::from_str::<EngineCommand>(r#"{"kind":"found_city"}"#).is_err(),
        "position is required"
    );

    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    bridge
        .handle(BridgeRequest::new(
            "create",
            EngineCommand::CreateSession {
                params: StartGameParams {
                    seed: 11,
                    ..StartGameParams::default()
                },
            },
        ))
        .expect("create_session");
    assert!(
        bridge.handle(BridgeRequest::new("early", command)).is_err(),
        "bridge refuses found_city before the first city"
    );
}

/// Founding a later city does not erase exploration, `fog_on`, `reveal_all_land` or the active seat; the fog start
/// anchor stays on the capital. Web `refreshFog` (`main.ts:13475`) does not reset exploration.
#[test]
fn found_city_keeps_exploration() {
    let (mut game, _capital) = game_with_capital(3);
    let anchor_before = game.fog_session().player_start_hex_by_owner.clone();
    let explored_before = {
        let (_, fog) = game.fog_session_parts();
        let seat = fog.active_seat;
        fog.explored_by_human
            .entry(seat)
            .or_default()
            .extend([(0, 0), (3, 4), (-2, 7)]);
        fog.fog_on = false;
        fog.reveal_all_land = true;
        fog.explored_by_human.clone()
    };
    // The anchor is deliberately broken (shifted by 1000 in q) before founding, so the assertion below shows that
    // `refresh_start_anchor` restored it instead of merely keeping the old value.
    {
        let (_, fog) = game.fog_session_parts();
        for anchor in fog.player_start_hex_by_owner.values_mut() {
            *anchor = (anchor.0 + 1000, anchor.1);
        }
    }
    assert_ne!(
        game.fog_session().player_start_hex_by_owner,
        anchor_before,
        "anchor broken before founding"
    );

    founded_site(&mut game);

    assert_eq!(human_cities(game.state()).len(), 2, "city founded");
    let fog = game.fog_session();
    assert_eq!(fog.explored_by_human, explored_before, "exploration stays");
    assert!(!fog.fog_on, "the fog switch stays");
    assert!(fog.reveal_all_land, "revealAllLand stays");
    assert_eq!(
        fog.active_seat,
        PlayerId::new(HUMAN_OWNER),
        "the active seat stays"
    );
    assert_eq!(
        fog.player_start_hex_by_owner, anchor_before,
        "anchor refreshed to the capital after founding"
    );

    let save = game.save_json().expect("save game");
    let (loaded, _) = PlayableGame::load_json(&save).expect("load game");
    assert_eq!(
        loaded.fog_session().explored_by_human,
        explored_before,
        "exploration survives save and load"
    );
}

/// The first-city variant: `found_first_city` does not erase exploration or the fog switches.
#[test]
fn found_first_city_keeps_exploration() {
    let mut game = PlayableGame::new(StartGameParams::default()).expect("new game");
    let explored_before = {
        let (_, fog) = game.fog_session_parts();
        let seat = fog.active_seat;
        fog.explored_by_human
            .entry(seat)
            .or_default()
            .extend([(1, 1), (2, 5)]);
        fog.fog_on = false;
        fog.reveal_all_land = true;
        fog.explored_by_human.clone()
    };

    game.found_first_city(None).expect("first city");

    let fog = game.fog_session();
    assert_eq!(fog.explored_by_human, explored_before);
    assert!(!fog.fog_on);
    assert!(fog.reveal_all_land);
}

/// Axial hex distance (`hexDistance`, `units/setup.ts:354`): `max(|dq|, |dr|, |ds|)`.
fn hex_dist(a: PositionDto, b: PositionDto) -> i32 {
    let (dq, dr) = (
        i32::from(a.x()) - i32::from(b.x()),
        i32::from(a.y()) - i32::from(b.y()),
    );
    dq.abs().max(dr.abs()).max((dq + dr).abs())
}

/// Map hexes from farthest to nearest to the capital (deterministic order).
fn sites_far_to_near(game: &PlayableGame, capital: PositionDto) -> Vec<PositionDto> {
    let mut sites: Vec<PositionDto> = game.state().map.tiles.iter().map(|t| t.position).collect();
    sites.sort_by_key(|p| std::cmp::Reverse((hex_dist(*p, capital), p.x(), p.y())));
    sites
}

/// Founding at the city limit of the era (web `canFoundCity`, `cities.ts:1316-1327`): `cityLimitBase` = 1, the capital
/// fills it. Refusal `city_limit`, no state change.
#[test]
fn found_city_refuses_at_city_limit_and_keeps_state() {
    let mut params = StartGameParams::default();
    params.advanced.city_limit_base = 1;
    let mut game = PlayableGame::new(params).expect("new game");
    game.found_first_city(None).expect("first city");
    let capital = human_cities(game.state())[0].0;
    game.set_owner_praca_pool(HUMAN_OWNER, 100.0)
        .expect("praca pool");
    // A bigger capital: the territory reaches farther, so hexes in range hit the limit check.
    game.set_city_population_for_scenario(capital, 12)
        .expect("capital population");
    let before = human_cities(game.state());
    let capital_pos = before[0].1;

    let mut limit_hits = 0;
    for site in sites_far_to_near(&game, capital_pos) {
        match game.found_city(site) {
            Err(PlayableError::FoundCityRejected {
                code: "city_limit", ..
            }) => {
                limit_hits += 1;
                break;
            }
            Err(PlayableError::FoundCityRejected { .. }) => {}
            other => panic!("no founding above the city limit: {other:?}"),
        }
    }
    assert!(limit_hits > 0, "no hex in the territory hit the limit");
    assert_eq!(
        human_cities(game.state()),
        before,
        "a refusal does not change cities"
    );
}

/// Founding outside the territory of the human cities (web `withinTerritory`, `cities.ts:1312-1314`): refusal
/// `outside_territory`, no state change. Hexes are tried from the farthest, so the first hit is out of reach.
#[test]
fn found_city_refuses_outside_territory_and_keeps_state() {
    let (mut game, capital) = game_with_capital(1);
    let before = human_cities(game.state());
    let capital_pos = before[0].1;
    let _ = capital;

    let mut refused = false;
    for site in sites_far_to_near(&game, capital_pos) {
        match game.found_city(site) {
            Err(PlayableError::FoundCityRejected {
                code: "outside_territory",
                ..
            }) => {
                refused = true;
                break;
            }
            Err(PlayableError::FoundCityRejected { .. }) => {}
            other => panic!("a hex outside the territory must not be allowed: {other:?}"),
        }
    }
    assert!(refused, "no refusal outside the territory");
    assert_eq!(
        human_cities(game.state()),
        before,
        "a refusal does not change cities"
    );
}

/// Loads a game with a capital of population 3 whose save carries `layers` on the hex `site`, founds a city there
/// and returns the improvement entry of the hex afterwards as `(ulepszenie, layers)`.
fn found_over_layers(site: PositionDto, layers: &[&str]) -> Option<(Option<String>, Vec<String>)> {
    let (game, _) = game_with_capital(3);
    let mut save: serde_json::Value =
        serde_json::from_str(&game.save_json().expect("save game")).expect("save json");
    let map = find_map(&mut save).expect("map in the save");
    map.insert(
        "improvements".to_owned(),
        serde_json::json!([{
            "position": {"x": site.x(), "y": site.y()},
            "ulepszenie": "irygacja",
            "ulepszenia": layers,
        }]),
    );
    let (mut game, _) = PlayableGame::load_json(&save.to_string()).expect("load game");
    assert_eq!(game.state().map.improvements.len(), 1, "layers loaded");
    game.found_city(site).expect("found city");
    game.state()
        .map
        .improvements
        .iter()
        .find(|entry| entry.position == site)
        .map(|entry| {
            (
                entry.ulepszenie.clone(),
                entry.ulepszenia.clone().unwrap_or_default(),
            )
        })
}

/// The saved map object (it has `tiles` and `width`), wherever the save envelope puts it.
fn find_map(
    value: &mut serde_json::Value,
) -> Option<&mut serde_json::Map<String, serde_json::Value>> {
    let object = value.as_object_mut()?;
    if object.contains_key("tiles") && object.contains_key("width") {
        return Some(object);
    }
    object.values_mut().find_map(find_map)
}

/// Matrix B (web `finalizeCityFoundingCore`, `main.ts:16147-16166`): only the `city_keeps_improvement` layers stay
/// under a new city; a hex with none of them loses its entry.
#[test]
fn found_city_keeps_only_matrix_b_layers() {
    let (mut donor, _) = game_with_capital(3);
    let site = founded_site(&mut donor);

    let kept = found_over_layers(site, &["farma", "irygacja", "oboz_lowiecki", "tarasy"]);
    assert_eq!(
        kept,
        Some((Some("farma".to_owned()), vec!["farma".to_owned()]))
    );
    assert_eq!(found_over_layers(site, &["irygacja"]), None);
    assert_eq!(found_over_layers(site, &["tarasy"]), None);
}

/// K2: the bridge returns the refusal as a machine code in `refusal` next to the text.
#[test]
fn found_city_bridge_refusal_has_machine_code() {
    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    bridge
        .handle(BridgeRequest::new(
            "create",
            EngineCommand::CreateSession {
                params: StartGameParams::default(),
            },
        ))
        .expect("create_session");
    let error = bridge
        .handle(BridgeRequest::new(
            "sea",
            EngineCommand::FoundCity {
                position: PositionDto::new(5, 5),
            },
        ))
        .expect_err("sea is refused");
    assert_eq!(error.refusal, Some(bridge::BridgeRefusal::Sea));
    let wire = serde_json::to_value(&error).expect("serializes");
    assert_eq!(wire["refusal"], "sea");
    assert_eq!(wire["code"], "engine_rejected");
}

/// K2: every `found_city` refusal code has a text key in `bridgeTypes.ts`, and the keys listed as pending are
/// exactly those missing from the Polish and English catalogs.
#[test]
fn found_city_refusal_codes_have_text_keys() {
    use bridge::BridgeRefusal as R;
    let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    let read = |path: &str| std::fs::read_to_string(root.join(path)).expect("repo file");
    let types = read("src-tauri/frontend-v2/src/controller/bridgeTypes.ts");
    let table = |name: &str| {
        let start = types.find(&format!("export const {name} = ")).expect(name);
        let end = start + types[start..].find("as const;").expect("as const");
        types[start..end].to_owned()
    };
    let keys = table("FOUND_CITY_REFUSAL_TEXT_KEY");
    let pending = table("FOUND_CITY_TEXT_KEYS_PENDING");
    let catalogs = [
        read("locales/pl/map-hint.ftl"),
        read("locales/en/map-hint.ftl"),
    ];
    let codes = [
        R::OutOfMap,
        R::Sea,
        R::Mountains,
        R::TooClose,
        R::OutsideTerritory,
        R::CityLimit,
        R::FirstCityStartRevealDenied,
        R::FirstCityMissing,
        R::NoStartPlan,
        R::NoWork,
        R::NoSourceCity,
        R::Refused,
    ];
    for refusal in codes {
        let code = serde_json::to_value(refusal).expect("serializes");
        let code = code.as_str().expect("string");
        let line = keys
            .lines()
            .find(|line| line.trim_start().starts_with(&format!("{code}: '")))
            .unwrap_or_else(|| panic!("no text key for {code}"));
        let key = line.split('\'').nth(1).expect("key");
        for catalog in &catalogs {
            let in_catalog = catalog
                .lines()
                .any(|line| line.starts_with(&format!("{key} =")));
            assert_eq!(
                in_catalog,
                !pending.contains(&format!("'{key}'")),
                "{key}: catalog entry and pending list disagree"
            );
        }
    }
}
