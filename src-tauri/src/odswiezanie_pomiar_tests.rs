//! Refresh benchmark (R-CLAUDE-R3D-D3-ODSWIEZANIE-SUPER-HUGE-20261224). Manual, `--ignored`, in release:
//!
//! * `ODSW_DIR=<directory> cargo test --release --lib odswiezanie_saves -- --ignored` writes the game states,
//! * `ODSW_DIR=<directory> ODSW_OUT=<directory> cargo test --release --lib odswiezanie_benchmark -- --ignored
//!   --nocapture` times the steps and writes the answers, to be compared byte by byte between two versions.
//!
//! `ODSW_FILTER` keeps only the states with this text in the name; `ODSW_N` is the number of repetitions
//! (`0` = only write the answers).

use super::render_payload_fog_tests::{bridge_with_game, new_session_with, run, Engine};
use super::*;
use civ_engine::domain::improvement_build::get_improvement_meta;
use civ_engine::domain::playable::{
    PlayableGame, PlayableHexImprovement, PlayableState, PlayableTerrain,
};
use std::path::PathBuf;
use std::time::Instant;

fn dir(name: &str) -> PathBuf {
    PathBuf::from(std::env::var(name).unwrap_or_else(|_| panic!("{name} is required")))
}

fn wanted(name: &str) -> bool {
    std::env::var("ODSW_FILTER").map_or(true, |filter| name.contains(&filter))
}

/// Improvements and roads on all the land and larger cities, far more than a game reaches.
fn develop(state: &mut PlayableState) {
    let mut improvements = Vec::new();
    for tile in &state.map.tiles {
        let (q, r) = (u32::from(tile.position.x()), u32::from(tile.position.y()));
        let hash =
            (q.wrapping_mul(73_856_093) ^ r.wrapping_mul(19_349_663)).wrapping_mul(2_654_435_761);
        let options: &[&[&str]] = match tile.terrain {
            PlayableTerrain::Plains => &[&["farma"], &["farma", "irygacja"], &["glinianka"]],
            PlayableTerrain::Hills => &[&["kopalnia_zelaza"], &["tarasy"], &["owce"]],
            PlayableTerrain::Forest => &[&["tartak"], &["oboz_lowiecki"]],
            PlayableTerrain::Water => continue,
        };
        let mut layers: Vec<String> = options[(hash >> 8) as usize % options.len()]
            .iter()
            .map(|key| (*key).to_owned())
            .collect();
        match hash >> 20 & 7 {
            0..=3 => layers.push("droga".to_owned()),
            4..=5 => layers.push("droga_brukowana".to_owned()),
            _ => {}
        }
        let single = match layers.last().map(String::as_str) {
            Some("farma") => Some("farma"),
            Some("irygacja") => Some("irygacja"),
            Some("kopalnia_zelaza") => Some("kopalnia"),
            Some("droga") => Some("droga"),
            Some("owce") => Some("pastwisko"),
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
        city.population = 30;
    }
}

/// Improvement keys of the measured build modes; `wyrab` is the forest clearing.
const BUILD_KEYS: [&str; 6] = [
    "wyrab",
    "droga",
    "farma",
    "kopalnia_zelaza",
    "tartak",
    "fort",
];

/// Saves the game with orders of this turn: clearings under way, roads and farms (each can be undone), then the
/// same game with the orders committed, so that only the clearings are left.
fn save_with_orders(mut state: PlayableState, name: &str) {
    let techs = BUILD_KEYS
        .iter()
        .filter_map(|key| get_improvement_meta(key))
        .filter_map(|meta| meta.tech_id)
        .collect();
    state.stores.researched_techs_by_owner.insert(1, techs);
    state.economy.praca_pool_by_owner.insert(1, 1_000_000.0);
    let (engine, generation) = bridge_with_game(PlayableGame::from_state(state));
    for key in ["wyrab", "droga", "farma"] {
        let ui = serde_json::from_value(serde_json::json!({
            "buildModeOpen": true, "activeImprovementKey": key,
        }))
        .expect("ui");
        let mut locked = engine.lock().expect("lock");
        let frame = query_frame(&mut locked, generation, 1, None, Some(ui)).expect("frame");
        drop(locked);
        let hexes = frame.0.overlays.build_highlight.hexes;
        let mut built = 0;
        for hex in &hexes {
            let order = serde_json::json!({
                "kind": "build_improvement", "key": key, "q": hex.q, "r": hex.r,
            });
            built += u32::from(run(&engine, order).is_ok());
            if built == 3 {
                break;
            }
        }
        eprintln!("{name}: {key} on {built} of {} hexes", hexes.len());
    }
    save(&engine, name);
    let file = dir("ODSW_DIR").join(format!("{name}.json"));
    let text = std::fs::read_to_string(file).expect("read save");
    let mut value: serde_json::Value = serde_json::from_str(&text).expect("json");
    let pending = value
        .pointer_mut("/playable/pendingImprovementsTurn")
        .expect("orders of the turn");
    *pending = serde_json::json!([]);
    std::fs::write(
        dir("ODSW_DIR").join(format!("{name}-committed.json")),
        value.to_string(),
    )
    .expect("write save");
}

fn save(engine: &Engine, name: &str) {
    let text = run(engine, serde_json::json!({"kind": "save_game"}))
        .expect("save_game")
        .save_game
        .expect("save text");
    std::fs::write(dir("ODSW_DIR").join(format!("{name}.json")), text).expect("write save");
}

#[test]
#[ignore = "manual benchmark: ODSW_DIR"]
fn odswiezanie_saves() {
    for (label, size, world, turns) in [
        (
            "std-kontynenty",
            "Standardowy",
            ("Kontynenty", "kontynenty"),
            60,
        ),
        ("std-wyspy", "Standardowy", ("Wyspy", "wyspy"), 60),
        ("std-pangea", "Standardowy", ("Pangea", "pangea"), 60),
        ("std-ziemia", "Standardowy", ("Ziemia", "ziemia"), 60),
        (
            "huge-kontynenty",
            "Super Huge",
            ("Kontynenty", "kontynenty"),
            20,
        ),
    ] {
        if !wanted(label) {
            continue;
        }
        let started = Instant::now();
        let (engine, _) = new_session_with(
            world,
            "Normalny",
            13_732,
            serde_json::json!({"mapSize": size}),
        );
        eprintln!("{label}: create {:.1?}", started.elapsed());
        save(&engine, &format!("{label}-start"));
        run(&engine, serde_json::json!({"kind": "found_first_city"})).expect("found_first_city");
        for _ in 0..turns {
            run(&engine, serde_json::json!({"kind": "advance_turn"})).expect("advance_turn");
        }
        eprintln!("{label}: turns {:.1?}", started.elapsed());
        let mut state = engine
            .lock()
            .expect("engine lock")
            .adapter_mut()
            .state()
            .clone();
        save(&engine, &format!("{label}-game"));
        save_with_orders(state.clone(), &format!("{label}-orders"));
        develop(&mut state);
        save_with_orders(state.clone(), &format!("{label}-late-orders"));
        save(
            &bridge_with_game(PlayableGame::from_state(state)).0,
            &format!("{label}-late"),
        );
    }
}

/// Runs the steps `n` times and prints the median of each.
fn medians(label: &str, n: usize, mut once: impl FnMut(&mut dyn FnMut(&'static str, Instant))) {
    let mut names: Vec<&'static str> = Vec::new();
    let mut times: Vec<Vec<f64>> = Vec::new();
    for _ in 0..n {
        once(&mut |step, since| {
            let ms = since.elapsed().as_secs_f64() * 1000.0;
            let at = names.iter().position(|s| *s == step).unwrap_or_else(|| {
                names.push(step);
                times.push(Vec::new());
                names.len() - 1
            });
            times[at].push(ms);
        });
    }
    for (step, values) in names.iter().zip(&mut times) {
        values.sort_by(f64::total_cmp);
        eprintln!(
            "TIME|{label}|{step}|{:.3}|{:.3}",
            values[values.len() / 2],
            values[0]
        );
    }
}

#[test]
#[ignore = "manual benchmark: ODSW_DIR, ODSW_OUT"]
fn odswiezanie_benchmark() {
    let n = std::env::var("ODSW_N").map_or(5, |n| n.parse().expect("ODSW_N"));
    let mut files: Vec<PathBuf> = std::fs::read_dir(dir("ODSW_DIR"))
        .expect("ODSW_DIR")
        .map(|entry| entry.expect("entry").path())
        .collect();
    files.sort();
    for file in files {
        let name = file
            .file_stem()
            .expect("name")
            .to_string_lossy()
            .into_owned();
        if !wanted(&name) {
            continue;
        }
        let text = std::fs::read_to_string(&file).expect("save");
        for fog_on in [true, false] {
            let (mut game, _) = PlayableGame::load_json(&text).expect("load");
            game.fog_session_parts().1.fog_on = fog_on;
            let (engine, generation) = bridge_with_game(game);
            let label = format!("{name}{}", if fog_on { "" } else { "-nofog" });
            // As `engine_command`: the parts of the state that are not sent are dropped before the JSON.
            let get_state = || {
                let request = BridgeRequest::new("fog-size", EngineCommand::GetState);
                let mut dispatch = handle_request(&engine, request, |_, _| {}).expect("get_state");
                drop_unsent_state(&mut dispatch);
                dispatch.response
            };
            let write = |suffix: &str, json: String| {
                std::fs::write(dir("ODSW_OUT").join(format!("{label}.{suffix}.json")), json)
                    .expect("write answer");
            };
            let cache = MapCache::default();
            let session = |format| {
                cached_session_response(engine.clone(), &cache, generation, format)
                    .expect("render_session")
            };
            let render = |command: EngineCommand| {
                let request =
                    BridgeRequest::new("odsw", command).with_session_generation(generation);
                engine
                    .lock()
                    .expect("lock")
                    .handle(request)
                    .expect("render")
            };
            medians(&label, n, |step| {
                let all = Instant::now();
                let t = Instant::now();
                let answer = get_state();
                step("get_state: engine", t);
                let t = Instant::now();
                let json = serde_json::to_string(&answer).expect("json");
                step("get_state: JSON", t);
                step("GET_STATE total", all);
                std::hint::black_box(json);
                drop(answer);
                let all = Instant::now();
                let answer = session(Some(2));
                step("render_session: answer", all);
                let t = Instant::now();
                let json = serde_json::to_string(&answer).expect("json");
                step("render_session: JSON", t);
                step("RENDER_SESSION total", all);
                std::hint::black_box(json);
            });
            // The first answer of a session: the map is composed as well.
            medians(&label, n, |step| {
                let all = Instant::now();
                let answer = render_session_response(engine.clone(), generation, Some(2))
                    .expect("render_session");
                let json = serde_json::to_string(&answer).expect("json");
                step("RENDER_SESSION first of a session", all);
                std::hint::black_box(json);
            });
            // The parts of the answer, called on their own.
            medians(&label, n, |step| {
                let t = Instant::now();
                let map = render(EngineCommand::GetRenderMap);
                step("- map (GetRenderMap)", t);
                let t = Instant::now();
                let frame = render(EngineCommand::GetRenderFrame {
                    seat: None,
                    ui: Some(civ_client::ClientUiState::web_initial().frame_ui),
                });
                step("- frame (GetRenderFrame)", t);
                let BridgeResult::RenderMap { map } = map.response.result else {
                    panic!("map")
                };
                let BridgeResult::RenderFrame { frame } = frame.response.result else {
                    panic!("frame")
                };
                let t = Instant::now();
                let copy = map.clone();
                step("- clone map", t);
                let t = Instant::now();
                drop(copy);
                step("- drop map", t);
                let t = Instant::now();
                let copy = frame.clone();
                step("- clone frame", t);
                let t = Instant::now();
                drop(copy);
                step("- drop frame", t);
                let t = Instant::now();
                let packed = render_payload::encode_session(generation, &map.0, &frame.0);
                step("- encoder", t);
                std::hint::black_box(packed);
            });
            let unit = {
                let engine = engine.lock().expect("lock");
                let state = engine.adapter().state();
                let unit = state.units.iter().find(|unit| unit.owner_id.get() == 1);
                unit.map(|unit| (unit.id.get(), unit.position))
            };
            let mut modes = vec![
                (
                    "found".to_owned(),
                    serde_json::json!({"foundCityMode": true}),
                ),
                (
                    "wonder".to_owned(),
                    serde_json::json!({"wonderActive": true}),
                ),
                (
                    "panel".to_owned(),
                    serde_json::json!({"buildModeOpen": true}),
                ),
            ];
            for key in BUILD_KEYS {
                let ui = serde_json::json!({"buildModeOpen": true, "activeImprovementKey": key});
                modes.push((format!("key-{key}"), ui));
            }
            // The movement model has its own cost, outside the frame (`playable_movement.rs`): not on the huge
            // built-up map.
            if let Some((id, at)) =
                unit.filter(|_| !name.contains("huge") || !name.contains("late"))
            {
                let hover = serde_json::json!({"x": at.x() + 2, "y": at.y()});
                modes.push((
                    "selected".to_owned(),
                    serde_json::json!({"selectedUnitId": id, "hover": hover}),
                ));
                modes.push((
                    "reselected".to_owned(),
                    serde_json::json!({
                        "selectedUnitId": id, "buildModeOpen": true, "activeImprovementKey": "droga",
                        "unitSelectedAfterBuildOpen": true,
                    }),
                ));
            }
            for (mode, ui) in modes {
                let ui: RenderUiParams = serde_json::from_value(ui).expect("ui");
                let since = Instant::now();
                let answer = render(EngineCommand::GetRenderFrame {
                    seat: None,
                    ui: Some(ui),
                });
                let ms = since.elapsed().as_secs_f64() * 1000.0;
                eprintln!("TIME|{label}|- mode {mode}|{ms:.3}|{ms:.3}");
                write(
                    &format!("mode-{mode}"),
                    serde_json::to_string(&answer.response).expect("json"),
                );
            }
            write(
                "get_state",
                serde_json::to_string(&get_state()).expect("json"),
            );
            write(
                "render2",
                serde_json::to_string(&session(Some(2))).expect("json"),
            );
            write(
                "render1",
                serde_json::to_string(&session(None)).expect("json"),
            );
        }
    }
}
