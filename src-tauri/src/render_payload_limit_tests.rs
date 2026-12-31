//! Size limit and losslessness of the WHOLE compact `render_session` response at 168x120, for every world
//! type, at the start and in a late game (R-CLAUDE-R3D-D3-RENDER-PAYLOAD-WYSPY-20261223).
//!
//! Measured states of one game:
//! * `start`: right after `create_session`;
//! * `late`: `found_first_city` + [`LATE_TURNS`] x `advance_turn`, fog off, so all cities (49 with the
//!   default settings, 64 with [`dense_wizard`], 62 with [`dense_wizard_earth`]), all units and the territory
//!   are sent. The session state stops growing long before that: 600 turns gave the same size to a few bytes
//!   (report of the topic);
//! * `late SYNTHETIC`: the `late` state + an improvement on every land hex, roads on three hexes in four,
//!   some fishing boats, cities of population [`SYNTHETIC_POPULATION`] (the largest territory radius). The
//!   engine has no command that builds improvements or grows cities yet, so no game produces this state.
//!
//! Run the seeds and worlds that are too slow for the gate with
//! `cargo test --lib payload_limit -- --ignored --nocapture`.

use super::render_payload_fog_tests::{bridge_with_game, compose, new_session_with, run, Engine};
use super::*;
use civ_engine::domain::playable::{
    PlayableGame, PlayableHexImprovement, PlayableState, PlayableTerrain,
};
use civ_view_model::{MapViewDto, RenderLayersDto};
use std::time::Instant;

/// Limit of the whole response for every world type (orchestrator decision 2026-12-23).
const TOTAL_LIMIT: usize = 500_000;
/// Limits of single parts. The total has room for the loss of one encoding (rivers as `{q, r}` cost about
/// 104 kB more on the islands), so the total alone would not notice it. The comments give the largest value
/// measured in the topic, including the sweep of wizard settings in its report `12-obrona-r1.md`.
const HEX_STATE_LIMIT: usize = 230_000; // 181 248, continents 7, dense wizard with relief high, synthetic
const RIVERS_LIMIT: usize = 90_000; // `rivers` + `riverRenderPaths`: 68 127, islands 13732, 50 % land, 64 cities
const RIVER_EDGES_LIMIT: usize = 60_000; // 46 004, the same islands
const TERRITORY_LIMIT: usize = 70_000; // 63 704, continents 13732, forest medium, relief low, synthetic
const LATE_TURNS: u32 = 60;
const SYNTHETIC_POPULATION: u32 = 30;

type World = (&'static str, &'static str);
const CONTINENTS: World = ("Kontynenty", "kontynenty");
const ISLANDS: World = ("Wyspy", "wyspy");
const PANGEA: World = ("Pangea", "pangea");
const EARTH: World = ("Ziemia", "ziemia");

/// Prints the table row of one state, checks the round trip through JSON text and returns
/// `(part, size, limit)` for the total and the limited parts.
fn measure(
    label: &str,
    map: &MapViewDto,
    frame: &RenderLayersDto,
) -> Vec<(&'static str, usize, usize)> {
    let bytes = |value: serde_json::Result<String>| value.expect("json").len();
    let started = Instant::now();
    let packed = render_payload::encode_session(1, map, frame);
    let json = serde_json::to_string(&packed).expect("json");
    let encoded = started.elapsed();

    let hex_state = bytes(serde_json::to_string(&packed.frame.hex_state));
    let rivers = bytes(serde_json::to_string(&packed.map.rivers));
    let edges = bytes(serde_json::to_string(&packed.map.river_edges));
    let paths = bytes(serde_json::to_string(&packed.map.river_render_paths));
    let territory = bytes(serde_json::to_string(&packed.frame.territory));
    let rest = json.len() - hex_state - rivers - edges - paths - territory;

    let started = Instant::now();
    let wire: render_payload::CompactRenderSession =
        serde_json::from_str(&json).expect("wire parses");
    let (map_back, frame_back) = render_payload::decode_session(&wire).expect("decode");
    let decoded = started.elapsed();
    eprintln!(
        "payload | {label} | total={} | hexState={hex_state} | rivers={rivers} | riverEdges={edges} | \
         riverRenderPaths={paths} | territory={territory} | rest={rest} | cities={} | \
         encode={encoded:.1?} | decode={decoded:.1?}",
        json.len(),
        frame.cities.len(),
    );
    assert!(map_back == *map, "{label}: map changed by encode/decode");
    assert!(
        frame_back == *frame,
        "{label}: frame changed by encode/decode"
    );
    vec![
        ("total", json.len(), TOTAL_LIMIT),
        ("hexState", hex_state, HEX_STATE_LIMIT),
        ("rivers + riverRenderPaths", rivers + paths, RIVERS_LIMIT),
        ("riverEdges", edges, RIVER_EDGES_LIMIT),
        ("territory", territory, TERRITORY_LIMIT),
    ]
}

/// A bridge with this state and the fog off (the web dev toggle F; the bridge has no command for it).
fn fog_off(state: PlayableState) -> (Engine, u64) {
    let mut game = PlayableGame::from_state(state);
    game.fog_session_parts().1.fog_on = false;
    bridge_with_game(game)
}

/// SYNTHETIC: see the module docs. Layers follow the web pairing of terrain and improvement
/// (`terrain-improvements.json`); the pattern is a fixed hash of the coordinates.
fn improve_everything(state: &mut PlayableState) {
    let mut improvements = Vec::new();
    for tile in &state.map.tiles {
        let (q, r) = (u32::from(tile.position.x()), u32::from(tile.position.y()));
        let hash =
            (q.wrapping_mul(73_856_093) ^ r.wrapping_mul(19_349_663)).wrapping_mul(2_654_435_761);
        let pick = |options: &[&[&str]]| -> Vec<String> {
            let chosen = options[(hash >> 8) as usize % options.len()];
            chosen.iter().map(|key| (*key).to_owned()).collect()
        };
        let mut layers = match tile.terrain {
            PlayableTerrain::Plains => pick(&[
                &["farma"],
                &["farma", "irygacja"],
                &["farma", "bydlo"],
                &["farma", "irygacja", "bydlo"],
                &["glinianka"],
                &["stadnina"],
                &["warzelnia_soli"],
                &["posterunek"],
            ]),
            PlayableTerrain::Hills => pick(&[
                &["kopalnia_miedzi"],
                &["kopalnia_zelaza"],
                &["kopalnia_cyny"],
                &["kopalnia_zlota"],
                &["kamieniolom"],
                &["owce"],
                &["tarasy"],
                &["fort"],
            ]),
            PlayableTerrain::Forest => pick(&[&["tartak"], &["oboz_lowiecki"]]),
            PlayableTerrain::Water if hash >> 8 & 31 == 0 => pick(&[&["lodzie_rybackie"]]),
            PlayableTerrain::Water => continue,
        };
        if tile.terrain != PlayableTerrain::Water {
            match hash >> 20 & 7 {
                0..=3 => layers.push("droga".to_owned()),
                4..=5 => layers.push("droga_brukowana".to_owned()),
                _ => {}
            }
        }
        // Web `improvementKeyToUlepszenie` of the last layer (`main.ts`, `syncHexUlepszenieFields`).
        let single = match layers.last().map(String::as_str) {
            Some("farma") => Some("farma"),
            Some("irygacja") => Some("irygacja"),
            Some("kopalnia_zelaza") => Some("kopalnia"),
            Some("droga") => Some("droga"),
            Some("bydlo" | "owce") => Some("pastwisko"),
            _ => None,
        };
        improvements.push(PlayableHexImprovement {
            position: tile.position,
            ulepszenie: single.map(str::to_owned),
            ulepszenia: Some(layers),
        });
    }
    state.map.improvements = improvements;
    for city in &mut state.cities {
        city.population = SYNTHETIC_POPULATION;
    }
}

/// Measures all states of one game and only then checks the limits, so the table is complete on failure.
fn check_world(world: World, seed: u32, wizard: &str, extra: serde_json::Value) {
    let name = format!("{} {seed}{wizard}", world.0);
    let mut exceeded = Vec::new();
    let mut check = |state: &str, map: &MapViewDto, frame: &RenderLayersDto| {
        let label = format!("{name} {state}");
        for (part, size, limit) in measure(&label, map, frame) {
            if size > limit {
                exceeded.push(format!("{label}: {part} {size} B > {limit} B"));
            }
        }
    };

    let count = |key: &str, default: u64| extra[key].as_u64().unwrap_or(default);
    let wanted_cities = count("civTypesCount", 7) * (1 + count("cityStatesCount", 6));
    let (engine, generation) = new_session_with(world, "Normalny", seed, extra);
    let (map, frame) = compose(&engine, generation);
    check("start", &map, &frame);

    run(&engine, serde_json::json!({"kind": "found_first_city"})).expect("found_first_city");
    for _ in 0..LATE_TURNS {
        run(&engine, serde_json::json!({"kind": "advance_turn"})).expect("advance_turn");
    }
    let mut state = engine
        .lock()
        .expect("engine lock")
        .adapter_mut()
        .state()
        .clone();
    assert!(state.turn > LATE_TURNS);
    let (late, late_generation) = fog_off(state.clone());
    let (map, frame) = compose(&late, late_generation);
    // The generator may find no place for a city or two (Earth).
    assert!(
        frame.cities.len() as u64 + 2 >= wanted_cities,
        "{name}: a world full of cities, got {} of {wanted_cities}",
        frame.cities.len()
    );
    check("late", &map, &frame);

    improve_everything(&mut state);
    let (synthetic, synthetic_generation) = fog_off(state);
    let (map, mut frame) = compose(&synthetic, synthetic_generation);
    // The web also stores the last layer as `improvementKey`; the engine state has no such field yet.
    for hex in &mut frame.hex_state {
        hex.improvement_key = hex.ulepszenia.as_ref().and_then(|l| l.last().cloned());
    }
    let distinct: std::collections::BTreeSet<String> = frame
        .hex_state
        .iter()
        .map(|hex| serde_json::to_string(hex).expect("json"))
        .collect();
    assert!(
        distinct.len() > 1_000,
        "{name}: the synthetic state grows the dictionary, got {}",
        distinct.len()
    );
    eprintln!(
        "payload | {name} late SYNTHETIC | distinct hexes={}",
        distinct.len()
    );
    check("late SYNTHETIC", &map, &frame);

    assert!(exceeded.is_empty(), "{exceeded:#?}");
}

fn defaults() -> serde_json::Value {
    serde_json::json!({})
}

/// Dense wizard settings with the largest response measured in the topic: 446 226 B, continents, seed 99,
/// synthetic state, so 53 774 B below [`TOTAL_LIMIT`]. Cities: the wizard allows at most 8 civilizations on
/// this map (Bronze and Iron, `e-start-params.json`) x (1 capital + 7 city-states) = 64. `relief: low` is not
/// the largest everywhere. Synthetic state, `low` / `high`: continents 99 446 226 / 436 729, islands 13732
/// 411 615 / 387 813, continents 13732 417 577 / 421 745, pangea 13732 360 347 / 381 263. Not every
/// combination of settings and seed was measured.
fn dense_wizard() -> serde_json::Value {
    serde_json::json!({
        "epoch": "Epoka Brązu", "epochId": "braz", "civTypesCount": 8, "cityStatesCount": 7,
        "landFractionPercent": 80,
        "advanced": {"landFractionPercent": 80, "landFractionCustom": true},
        "worldDensity": {
            "resources": "high", "rivers": "high", "desert": "medium", "forest": "low", "relief": "low"
        }
    })
}

/// [`dense_wizard`] with `relief: high`: with `low` the generator places only 61 of the 64 cities on Earth
/// (seed 13732), below what [`check_world`] requires; with `high` it places 62.
fn dense_wizard_earth() -> serde_json::Value {
    let mut settings = dense_wizard();
    settings["worldDensity"]["relief"] = "high".into();
    settings
}

#[test]
fn payload_limit_islands() {
    check_world(ISLANDS, 13_732, "", defaults());
}

#[test]
fn payload_limit_continents() {
    check_world(CONTINENTS, 13_732, "", defaults());
}

// Slow: `cargo test --lib payload_limit -- --ignored --nocapture`. Explicit functions (no macro), so the
// `tools/ignorowane-testy.mjs` guard sees every name.
#[test]
#[ignore = "slow map generation"]
fn payload_limit_islands_seed_99() {
    check_world(ISLANDS, 99, "", defaults());
}

#[test]
#[ignore = "slow map generation"]
fn payload_limit_islands_seed_7() {
    check_world(ISLANDS, 7, "", defaults());
}

#[test]
#[ignore = "slow map generation"]
fn payload_limit_islands_seed_2026() {
    check_world(ISLANDS, 2026, "", defaults());
}

#[test]
#[ignore = "slow map generation"]
fn payload_limit_continents_seed_99() {
    check_world(CONTINENTS, 99, "", defaults());
}

#[test]
#[ignore = "slow map generation"]
fn payload_limit_continents_seed_7() {
    check_world(CONTINENTS, 7, "", defaults());
}

#[test]
#[ignore = "slow map generation"]
fn payload_limit_continents_seed_2026() {
    check_world(CONTINENTS, 2026, "", defaults());
}

#[test]
#[ignore = "slow map generation"]
fn payload_limit_pangea() {
    check_world(PANGEA, 13_732, "", defaults());
}

#[test]
#[ignore = "slow map generation"]
fn payload_limit_earth() {
    check_world(EARTH, 13_732, "", defaults());
}

#[test]
#[ignore = "slow map generation"]
fn payload_limit_islands_dense_wizard() {
    check_world(ISLANDS, 13_732, " dense wizard", dense_wizard());
}

#[test]
#[ignore = "slow map generation"]
fn payload_limit_continents_dense_wizard() {
    check_world(CONTINENTS, 13_732, " dense wizard", dense_wizard());
}

#[test]
#[ignore = "slow map generation"]
fn payload_limit_continents_dense_wizard_seed_99() {
    check_world(CONTINENTS, 99, " dense wizard", dense_wizard());
}

#[test]
#[ignore = "slow map generation"]
fn payload_limit_pangea_dense_wizard() {
    check_world(PANGEA, 13_732, " dense wizard", dense_wizard());
}

#[test]
#[ignore = "slow map generation"]
fn payload_limit_earth_dense_wizard() {
    check_world(EARTH, 13_732, " dense wizard", dense_wizard_earth());
}
