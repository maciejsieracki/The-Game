//! R-CLAUDE-D4-ZLOZA-NAKLADKA-STAN-20261231: deposits that the web keeps in the hex overlay
//! (`hex.nakladka` = clay / horses, `applyDepositToHex`, `gen-helpers.ts:12329-12346`, pin `07d2fbd72`) are in
//! the session state, the save and the render frame.
//!
//! Vectors: `p6_d4_overlay_deposits_vectors/web-overlay-deposits.json`, output of the RUNNING web code for the
//! 15 golden maps (generator next to it). Never paste values printed by this test there.

use std::collections::BTreeSet;

use civ_engine::domain::improvement_build::get_improvement_meta;
use civ_engine::domain::mapgen::params::DensityTier;
use civ_engine::domain::playable::{PlayableFogSession, PlayableState};
use civ_engine::domain::playable_map_gen::session_web_gen_options;
use civ_engine::domain::render_frame::{build_render_frame, render_map, RenderUiParams};
use civ_engine::{CityId, PlayableCity, PlayableGame, PlayerId, PositionDto, StartGameParams};
use civ_view_model::Nakladka;
use serde_json::Value;

const VECTORS: &str = include_str!("p6_d4_overlay_deposits_vectors/web-overlay-deposits.json");
const PIN: &str = "07d2fbd72f758705f8e1d59cc4968027ffbafe75";
const HUMAN: u64 = 1;

/// `"q,r:nakladka"` entries, the form of the vectors.
type Overlays = BTreeSet<String>;

fn cases() -> Vec<Value> {
    let file: Value = serde_json::from_str(VECTORS).expect("vectors json");
    assert_eq!(file["pin"], PIN);
    file["cases"].as_array().expect("cases").clone()
}

fn text<'a>(v: &'a Value, key: &str) -> &'a str {
    v[key]
        .as_str()
        .unwrap_or_else(|| panic!("{key}: string expected"))
}

fn number(v: &Value, key: &str) -> u64 {
    v[key]
        .as_u64()
        .unwrap_or_else(|| panic!("{key}: number expected"))
}

fn web_overlays(case: &Value) -> Overlays {
    text(case, "overlays")
        .split(';')
        .map(str::to_owned)
        .collect()
}

/// Session parameters whose `genOpts` are the recorded web wizard options of the case.
fn params(case: &Value) -> StartGameParams {
    let gen = &case["genOpts"];
    let params = StartGameParams {
        map_size: text(gen, "mapSizeMenuLabel").to_owned(),
        seed: u32::try_from(number(case, "seed")).expect("seed"),
        world_type_id: text(case, "typ").to_owned(),
        civ_types_count: u16::try_from(number(gen, "civTypesCount")).expect("civTypesCount"),
        city_states_count: u16::try_from(number(gen, "cityStatesCount")).expect("cityStatesCount"),
        ..StartGameParams::default()
    };
    let session = session_web_gen_options(&params);
    let density = session.world_density.expect("worldDensity");
    for (tier, key) in [
        (density.resources, "resources"),
        (density.rivers, "rivers"),
        (density.desert, "desert"),
        (density.forest, "forest"),
        (density.relief, "relief"),
    ] {
        let web = DensityTier::from_key(text(&gen["worldDensity"], key));
        assert_eq!(Some(tier), web, "genOpts {key}");
    }
    assert_eq!(
        session.land_fraction,
        gen["landFraction"].as_f64(),
        "genOpts landFraction"
    );
    assert_eq!(session.civ_types_count, gen["civTypesCount"].as_i64());
    assert_eq!(session.city_states_count, gen["cityStatesCount"].as_i64());
    assert_eq!(
        session.village_rewards_enabled,
        gen["villageRewardsEnabled"].as_bool()
    );
    assert_eq!(text(gen, "difficulty"), "normal");
    params
}

fn state_overlays(state: &PlayableState) -> Overlays {
    state
        .map
        .features
        .hexes
        .iter()
        .filter_map(|h| {
            let overlay = h.overlay_deposit.as_deref()?;
            Some(format!("{},{}:{overlay}", h.position.x(), h.position.y()))
        })
        .collect()
}

fn overlay_name(overlay: Nakladka) -> Option<&'static str> {
    match overlay {
        Nakladka::Brak | Nakladka::Las => None,
        Nakladka::ZlozeGliny => Some("zloze_gliny"),
        Nakladka::ZlozeKonia => Some("zloze_konia"),
        other => panic!("overlay the generator does not place: {other:?}"),
    }
}

/// Deposit overlays of the render frame (`hexState[i]` belongs to `map.hexes[i]`), the data the 3D map draws.
fn frame_overlays(state: &PlayableState) -> Overlays {
    let map = render_map(state).expect("render map");
    let mut fog = PlayableFogSession::for_new_game(state);
    let frame = build_render_frame(
        state,
        &mut fog,
        PlayerId::new(HUMAN),
        &RenderUiParams::default(),
    )
    .expect("render frame");
    assert_eq!(map.hexes.len(), frame.hex_state.len());
    map.hexes
        .iter()
        .zip(&frame.hex_state)
        .filter_map(|(hex, dynamic)| {
            let overlay = overlay_name(dynamic.nakladka)?;
            Some(format!("{},{}:{overlay}", hex.coord.q, hex.coord.r))
        })
        .collect()
}

fn check_size(map_size: &str) {
    let mut seen = 0;
    for case in cases() {
        if text(&case["genOpts"], "mapSizeMenuLabel") != map_size {
            continue;
        }
        seen += 1;
        let label = format!("{map_size} {} {}", case["typ"], case["seed"]);
        let game = PlayableGame::new(params(&case)).expect("session");
        let web = web_overlays(&case);
        let count = |kind: &str| web.iter().filter(|o| o.ends_with(kind)).count();
        let (clay, horses) = (count(":zloze_gliny"), count(":zloze_konia"));
        assert!(
            clay > 0 && horses > 0 && clay + horses == web.len(),
            "{label}: web vector has clay and horses only"
        );
        let state = state_overlays(game.state());
        println!(
            "MEASURE {label}: web clay={clay} horses={horses}, state={}",
            state.len()
        );
        assert_eq!(state, web, "{label}: state");
        assert_eq!(frame_overlays(game.state()), web, "{label}: render frame");
        // Web: the forest and a deposit overlay share `hex.nakladka`, so no hex carries both.
        assert!(game
            .state()
            .map
            .features
            .hexes
            .iter()
            .filter(|h| h.overlay_deposit.is_some())
            .all(|h| h.deposit.is_none()
                && game
                    .state()
                    .map
                    .tiles
                    .iter()
                    .any(|t| t.position == h.position && !t.forest)));
    }
    assert_eq!(seen, 5, "{map_size}: golden seeds");
}

#[test]
fn overlay_deposits_match_web_on_golden_seeds_76x52() {
    check_size("Malenki");
}

#[test]
fn overlay_deposits_match_web_on_golden_seeds_108x74() {
    check_size("Mały");
}

#[test]
fn overlay_deposits_match_web_on_golden_seeds_168x120() {
    check_size("Standardowy");
}

fn small_case() -> Value {
    cases().swap_remove(0)
}

#[test]
fn save_round_trip_keeps_overlay_deposits() {
    let case = small_case();
    let game = PlayableGame::new(params(&case)).expect("session");
    let save = game.save_json().expect("save");
    assert!(save.contains("\"overlayDeposit\":\"zloze_gliny\""));
    assert!(save.contains("\"overlayDeposit\":\"zloze_konia\""));
    let (loaded, _) = PlayableGame::load_json(&save).expect("load");
    assert_eq!(loaded.state().map.features, game.state().map.features);
    assert_eq!(state_overlays(loaded.state()), web_overlays(&case));
    assert_eq!(frame_overlays(loaded.state()), web_overlays(&case));
}

/// Web `clearHexForCityCenter` (`city-hex-clear.ts:63-77`): founding a city removes the forest, deposit
/// overlays stay (the start city is never on mountains).
#[test]
fn founding_the_start_city_keeps_overlay_deposits() {
    let case = small_case();
    let game = PlayableGame::new_with_founded_start_city(params(&case)).expect("session");
    assert!(!game.state().cities.is_empty());
    assert_eq!(state_overlays(game.state()), web_overlays(&case));
}

#[test]
fn old_save_without_overlay_deposits_loads() {
    let case = small_case();
    let game = PlayableGame::new(params(&case)).expect("session");
    let mut value: Value = serde_json::from_str(&game.save_json().expect("save")).expect("json");
    let removed = remove_overlay_deposits(&mut value);
    assert_eq!(removed, web_overlays(&case).len());
    let (loaded, _) = PlayableGame::load_json(&value.to_string()).expect("load old save");
    assert!(state_overlays(loaded.state()).is_empty());
    assert!(frame_overlays(loaded.state()).is_empty());
    assert_eq!(loaded.state().map.tiles, game.state().map.tiles);
    assert_eq!(
        loaded.state().map.features.river_paths,
        game.state().map.features.river_paths
    );
    let named = |state: &PlayableState| -> Vec<(PositionDto, String)> {
        state
            .map
            .features
            .hexes
            .iter()
            .filter_map(|h| Some((h.position, h.deposit.clone()?)))
            .collect()
    };
    assert_eq!(named(loaded.state()), named(game.state()));
    assert!(!loaded
        .save_json()
        .expect("save again")
        .contains("overlayDeposit"));
}

fn remove_overlay_deposits(value: &mut Value) -> usize {
    match value {
        Value::Object(map) => {
            let own = usize::from(map.remove("overlayDeposit").is_some());
            own + map
                .values_mut()
                .map(remove_overlay_deposits)
                .sum::<usize>()
        }
        Value::Array(items) => items.iter_mut().map(remove_overlay_deposits).sum(),
        _ => 0,
    }
}

/// A saved value that is not a deposit cannot put a forest on the tile.
#[test]
fn saved_forest_value_is_not_an_overlay_deposit() {
    let game = PlayableGame::new(params(&small_case())).expect("session");
    let mut state = game.state().clone();
    for hex in &mut state.map.features.hexes {
        if hex.overlay_deposit.is_some() {
            hex.overlay_deposit = Some("las".to_owned());
        }
    }
    let mut fog = PlayableFogSession::for_new_game(&state);
    let forests = |state: &PlayableState, fog: &mut PlayableFogSession| {
        build_render_frame(state, fog, PlayerId::new(HUMAN), &RenderUiParams::default())
            .expect("render frame")
            .hex_state
            .iter()
            .filter(|h| h.nakladka == Nakladka::Las)
            .count()
    };
    let tiles = state.map.tiles.iter().filter(|t| t.forest).count();
    assert_eq!(forests(&state, &mut fog), tiles);
}

fn hex_distance(a: PositionDto, b: PositionDto) -> i32 {
    let dq = i32::from(a.x()) - i32::from(b.x());
    let dr = i32::from(a.y()) - i32::from(b.y());
    (dq.abs() + dr.abs() + (dq + dr).abs()) / 2
}

/// Session with one own city next to a clay overlay hex, all technologies of the clay pit and plenty of Work.
fn session_next_to_clay(case: &Value) -> (PlayableState, PositionDto) {
    let game = PlayableGame::new(params(case)).expect("session");
    let mut state = game.state().clone();
    state.units.clear();
    let clay: Vec<PositionDto> = state
        .map
        .features
        .hexes
        .iter()
        .filter(|h| h.overlay_deposit.as_deref() == Some("zloze_gliny"))
        .map(|h| h.position)
        .collect();
    let (hex, site) = clay
        .iter()
        .find_map(|&hex| {
            let site = state.map.tiles.iter().find(|t| {
                hex_distance(t.position, hex) == 1 && t.passable && !clay.contains(&t.position)
            })?;
            Some((hex, site.position))
        })
        .expect("clay hex with a free land neighbour");
    state.cities = vec![PlayableCity {
        id: CityId::new(1000),
        owner_id: PlayerId::new(HUMAN),
        name: "city".to_owned(),
        position: site,
        is_capital: true,
        population: 1,
        culture: 0,
    }];
    let tech = get_improvement_meta("glinianka").and_then(|m| m.tech_id);
    state
        .stores
        .researched_techs_by_owner
        .insert(HUMAN, tech.into_iter().collect());
    state.economy.praca_pool_by_owner.insert(HUMAN, 1e6);
    (state, hex)
}

/// Web `commitBuildRequest` reads `hex.nakladka`: the clay pit can be built on an overlay clay hex.
#[test]
fn clay_pit_builds_on_an_overlay_clay_hex() {
    let (state, hex) = session_next_to_clay(&small_case());
    let (q, r) = (i32::from(hex.x()), i32::from(hex.y()));
    let mut without = state.clone();
    for f in &mut without.map.features.hexes {
        f.overlay_deposit = None;
    }
    let refused = PlayableGame::from_state(without).build_improvement("glinianka", q, r);
    assert!(refused.is_err(), "no clay, no clay pit");
    let mut game = PlayableGame::from_state(state);
    game.build_improvement("glinianka", q, r)
        .expect("clay pit on overlay clay");
    let layers = game
        .state()
        .map
        .improvements
        .iter()
        .find(|e| e.position == hex)
        .and_then(|e| e.ulepszenia.clone());
    assert_eq!(layers, Some(vec!["glinianka".to_owned()]));
}
