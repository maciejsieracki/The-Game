//! Pomiar odswiezenia (R-CLAUDE-R3D-D3-ODSWIEZANIE-SUPER-HUGE-20261224). Reczny, `--ignored`, w release:
//!
//! * `ODSW_DIR=<katalog> cargo test --release --lib odswiezanie_stany -- --ignored` zapisuje stany gry,
//! * `ODSW_DIR=<katalog> ODSW_OUT=<katalog> cargo test --release --lib odswiezanie_pomiar -- --ignored --nocapture`
//!   mierzy kroki i zapisuje odpowiedzi, ktore mozna porownac bajt po bajcie miedzy wersjami.
//!
//! `ODSW_FILTR` ogranicza stany do nazw z tym tekstem, `ODSW_N` to liczba powtorzen.

use super::render_payload_fog_tests::{bridge_with_game, new_session_with, run, Engine};
use super::*;
use civ_engine::domain::playable::{
    PlayableGame, PlayableHexImprovement, PlayableState, PlayableTerrain,
};
use std::path::PathBuf;
use std::time::Instant;

fn dir(name: &str) -> PathBuf {
    PathBuf::from(std::env::var(name).unwrap_or_else(|_| panic!("{name} is required")))
}

fn wanted(name: &str) -> bool {
    std::env::var("ODSW_FILTR").map_or(true, |filter| name.contains(&filter))
}

/// Improvements and roads on the land and larger cities: no command of the engine builds them yet.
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

fn save(engine: &Engine, name: &str) {
    let text = run(engine, serde_json::json!({"kind": "save_game"}))
        .expect("save_game")
        .save_game
        .expect("save text");
    std::fs::write(dir("ODSW_DIR").join(format!("{name}.json")), text).expect("write save");
}

#[test]
#[ignore = "reczny pomiar: ODSW_DIR"]
fn odswiezanie_stany() {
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
        save(&engine, &format!("{label}-gra"));
        develop(&mut state);
        save(
            &bridge_with_game(PlayableGame::from_state(state)).0,
            &format!("{label}-pozna"),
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
            "POMIAR|{label}|{step}|{:.3}|{:.3}",
            values[values.len() / 2],
            values[0]
        );
    }
}

#[test]
#[ignore = "reczny pomiar: ODSW_DIR, ODSW_OUT"]
fn odswiezanie_pomiar() {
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
            // Fog off only for the late states (the whole map and every city in the frame).
            if !fog_on && !name.ends_with("pozna") {
                continue;
            }
            let (mut game, _) = PlayableGame::load_json(&text).expect("load");
            game.fog_session_parts().1.fog_on = fog_on;
            let (engine, generation) = bridge_with_game(game);
            let label = format!("{name}{}", if fog_on { "" } else { "-bez-mgly" });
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
                step("get_state: silnik", t);
                let t = Instant::now();
                let json = serde_json::to_string(&answer).expect("json");
                step("get_state: JSON", t);
                step("GET_STATE razem", all);
                std::hint::black_box(json);
                drop(answer);
                let all = Instant::now();
                let answer = session(Some(2));
                step("render_session: odpowiedz", all);
                let t = Instant::now();
                let json = serde_json::to_string(&answer).expect("json");
                step("render_session: JSON", t);
                step("RENDER_SESSION razem", all);
                std::hint::black_box(json);
            });
            // The first answer of a session: the map is composed as well.
            medians(&label, n, |step| {
                let all = Instant::now();
                let answer = render_session_response(engine.clone(), generation, Some(2))
                    .expect("render_session");
                let json = serde_json::to_string(&answer).expect("json");
                step("RENDER_SESSION pierwsze w sesji", all);
                std::hint::black_box(json);
            });
            // The parts of the answer, called on their own.
            medians(&label, n, |step| {
                let t = Instant::now();
                let map = render(EngineCommand::GetRenderMap);
                step("- mapa (GetRenderMap)", t);
                let t = Instant::now();
                let frame = render(EngineCommand::GetRenderFrame {
                    seat: None,
                    ui: Some(civ_client::ClientUiState::web_initial().frame_ui),
                });
                step("- ramka (GetRenderFrame)", t);
                let BridgeResult::RenderMap { map } = map.response.result else {
                    panic!("map")
                };
                let BridgeResult::RenderFrame { frame } = frame.response.result else {
                    panic!("frame")
                };
                let t = Instant::now();
                let copy = map.clone();
                step("- klon mapy", t);
                let t = Instant::now();
                drop(copy);
                step("- zwolnienie mapy", t);
                let t = Instant::now();
                let copy = frame.clone();
                step("- klon ramki", t);
                let t = Instant::now();
                drop(copy);
                step("- zwolnienie ramki", t);
                let t = Instant::now();
                let packed = render_payload::encode_session(generation, &map.0, &frame.0);
                step("- koder", t);
                std::hint::black_box(packed);
            });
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
