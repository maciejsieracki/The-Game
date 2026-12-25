//! D4 POSTEP-GENERACJI: progress reports of the map generator against the RUNNING web code @07d2fbd72.
//!
//! Vectors: `p6_d4_gen_progress_vectors/web-d4-gen-progress-76x52.json` and `-108x74.json`, written by
//! `p6_d4_gen_progress_vectors/gen_d4_gen_progress.mjs` from the pinned sources (the same wizard, genOpts and map
//! hashes as the golden set `p6_d4_golden_maps_vectors`; the run records every `onProgress` call of `generujSwiat`).
//! Never write a sequence here by hand or copy it from the port.
//!
//! Checks: the reports are the web sequence (key, pct, phaseNum, phaseTotal) for each map; the receiver changes
//! neither the map nor the `rand` calls; the receiver lives only for its bridge call (also after a panic in the
//! receiver); two threads do not mix reports; the bridge answer is the same with and without a receiver; the
//! rounding of `reportMapGenPhase` is the web one.

#![allow(dead_code)]

#[path = "../src/bridge.rs"]
mod bridge;

use std::fmt::Write as _;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};

use bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand, StartGameParams};
use civ_engine::domain::map_gen_progress::{install_progress_sink, MapGenPhaseKey, MapGenProgress};
use civ_engine::domain::map_generator::WorldType;
use civ_engine::domain::mapgen::generate::{
    generate, generate_with_switch, GeneratedWorld, RiverGenSwitch,
};
use civ_engine::domain::mapgen::params::{
    DensityTier, Difficulty, RiverGenPhase, WorldGenOptions, WorldGenerationPreset,
};
use serde_json::Value;

const PIN: &str = "07d2fbd72f758705f8e1d59cc4968027ffbafe75";
const VECTORS_76X52: &str =
    include_str!("p6_d4_gen_progress_vectors/web-d4-gen-progress-76x52.json");
const VECTORS_108X74: &str =
    include_str!("p6_d4_gen_progress_vectors/web-d4-gen-progress-108x74.json");
const GOLDEN_76X52: &str = include_str!("p6_d4_golden_maps_vectors/web-d4-76x52.json");
const GOLDEN_108X74: &str = include_str!("p6_d4_golden_maps_vectors/web-d4-108x74.json");
/// Same five 76x52 maps with the river switch of the web forced (`RIVER_MODE` of the generator): `all` = the
/// full river path (stage 3, decorative tributaries, dry patches), `main` = main rivers only, `off` = no rivers.
const VECTORS_76X52_RIVER_ALL: &str =
    include_str!("p6_d4_gen_progress_vectors/web-d4-gen-progress-76x52-river-all.json");
const VECTORS_76X52_RIVER_MAIN: &str =
    include_str!("p6_d4_gen_progress_vectors/web-d4-gen-progress-76x52-river-main.json");
const VECTORS_76X52_RIVER_OFF: &str =
    include_str!("p6_d4_gen_progress_vectors/web-d4-gen-progress-76x52-river-off.json");

fn text<'a>(v: &'a Value, key: &str) -> &'a str {
    v[key]
        .as_str()
        .unwrap_or_else(|| panic!("{key}: string expected"))
}

fn cases(src: &str) -> Vec<Value> {
    let file: Value = serde_json::from_str(src).expect("vectors json");
    assert_eq!(text(&file, "pin"), PIN);
    file["cases"].as_array().expect("cases").clone()
}

fn size_of(src: &str) -> (u32, u32) {
    let all = cases(src);
    let first = &all[0];
    (
        u32::try_from(first["width"].as_u64().expect("width")).expect("width fits u32"),
        u32::try_from(first["height"].as_u64().expect("height")).expect("height fits u32"),
    )
}

fn world_type(key: &str) -> WorldType {
    match key {
        "kontynenty" => WorldType::Continents,
        "pangea" => WorldType::Pangea,
        "wyspy" => WorldType::Islands,
        "ziemia" => WorldType::Earth,
        other => panic!("unknown world type {other}"),
    }
}

/// Web `MAP_GEN_PHASE_LABELS` keys and `Done` (`'Gotowe'`).
fn key_of(key: &str) -> MapGenPhaseKey {
    match key {
        "prep" => MapGenPhaseKey::Prep,
        "terrain" => MapGenPhaseKey::Terrain,
        "landSea" => MapGenPhaseKey::LandSea,
        "relief" => MapGenPhaseKey::Relief,
        "coast" => MapGenPhaseKey::Coast,
        "riversMain" => MapGenPhaseKey::RiversMain,
        "riversFill" => MapGenPhaseKey::RiversFill,
        "forest" => MapGenPhaseKey::Forest,
        "deposits" => MapGenPhaseKey::Deposits,
        "starts" => MapGenPhaseKey::Starts,
        "done" => MapGenPhaseKey::Done,
        other => panic!("unknown phase key {other}"),
    }
}

/// The web sequence of one case, in the port's report type.
fn expected_events(case: &Value) -> Vec<MapGenProgress> {
    case["progress"]
        .as_array()
        .expect("progress")
        .iter()
        .map(|e| MapGenProgress {
            phase_key: key_of(text(e, "key")),
            pct: u32::try_from(e["pct"].as_u64().expect("pct")).expect("pct fits u32"),
            phase_num: u32::try_from(e["phaseNum"].as_u64().expect("phaseNum")).expect("fits"),
            phase_total: u32::try_from(e["phaseTotal"].as_u64().expect("phaseTotal"))
                .expect("fits"),
        })
        .collect()
}

/// genOpts recorded from the web wizard (every field is required; same reading as the golden test).
fn gen_options(o: &Value) -> WorldGenOptions {
    assert_eq!(o.as_object().expect("genOpts").len(), 7, "genOpts fields");
    let density = &o["worldDensity"];
    let tier = |key: &str| DensityTier::from_key(text(density, key)).expect("density tier");
    WorldGenOptions {
        world_density: Some(WorldGenerationPreset {
            resources: tier("resources"),
            rivers: tier("rivers"),
            desert: tier("desert"),
            forest: tier("forest"),
            relief: tier("relief"),
        }),
        map_size_menu_label: Some(text(o, "mapSizeMenuLabel").to_owned()),
        land_fraction: Some(o["landFraction"].as_f64().expect("landFraction")),
        difficulty: Some(match text(o, "difficulty") {
            "easy" => Difficulty::Easy,
            "normal" => Difficulty::Normal,
            "hard" => Difficulty::Hard,
            other => panic!("unknown difficulty {other}"),
        }),
        civ_types_count: Some(o["civTypesCount"].as_i64().expect("civTypesCount")),
        city_states_count: Some(o["cityStatesCount"].as_i64().expect("cityStatesCount")),
        village_rewards_enabled: Some(
            o["villageRewardsEnabled"]
                .as_bool()
                .expect("villageRewardsEnabled"),
        ),
    }
}

/// Generates one web case without a receiver.
fn run_plain(case: &Value, (width, height): (u32, u32)) -> GeneratedWorld {
    generate(
        width,
        height,
        u32::try_from(case["seed"].as_u64().expect("seed")).expect("seed fits u32"),
        world_type(text(case, "typ")),
        Some(&gen_options(&case["genOpts"])),
    )
}

/// Generates one web case with a receiver; returns the map and every report in order.
fn run_with_sink(case: &Value, size: (u32, u32)) -> (GeneratedWorld, Vec<MapGenProgress>) {
    let collected = Arc::new(Mutex::new(Vec::new()));
    let sink_events = Arc::clone(&collected);
    let scope = install_progress_sink(Box::new(move |event| {
        sink_events.lock().expect("reports lock").push(event);
    }));
    let world = run_plain(case, size);
    drop(scope);
    let events = collected.lock().expect("reports lock").clone();
    (world, events)
}

/// Canonical text of the map (sorted hex keys, rivers, deposits, villages, starts, `rand` calls): equal texts
/// mean equal maps for the parts the bridge and the golden tests compare.
fn world_digest(world: &GeneratedWorld) -> String {
    let mut entries: Vec<(String, _)> = world
        .hexes
        .iter()
        .map(|(key, hex)| (key.to_string(), hex))
        .collect();
    entries.sort_by(|a, b| a.0.cmp(&b.0));
    let mut out = String::new();
    for (key, hex) in entries {
        writeln!(
            out,
            "{key}|{:?}|{:?}|{}|{:?}|{:?}",
            hex.terrain,
            hex.overlay,
            u8::from(hex.river_present),
            hex.river_edges,
            world
                .deposits
                .get(&key)
                .map(|d| (d.zloze.clone(), d.zloze_min_era)),
        )
        .expect("write");
    }
    for village in &world.villages {
        writeln!(out, "village {},{}", village.q, village.r).expect("write");
    }
    for (path, kind) in world.river_paths.iter().zip(&world.river_path_kinds) {
        let cells: Vec<String> = path.iter().map(|c| format!("{},{}", c.q, c.r)).collect();
        writeln!(out, "river {kind:?}:{}", cells.join(";")).expect("write");
    }
    for start in &world.start_positions {
        writeln!(out, "start {},{}", start.q, start.r).expect("write");
    }
    writeln!(out, "rand {}", world.rand_calls).expect("write");
    out
}

fn check_structure(events: &[MapGenProgress], tag: &str) {
    let first = events
        .first()
        .unwrap_or_else(|| panic!("{tag}: no reports"));
    assert_eq!(
        (first.phase_key, first.pct, first.phase_num),
        (MapGenPhaseKey::Prep, 0, 1),
        "{tag}: first report"
    );
    let last = events.last().expect("last");
    assert_eq!(
        (last.phase_key, last.pct, last.phase_num, last.phase_total),
        (MapGenPhaseKey::Done, 100, 10, 10),
        "{tag}: last report"
    );
    assert!(
        events.iter().all(|e| e.phase_total == 10),
        "{tag}: phaseTotal"
    );
}

/// Every web case: 5 seeds x 2 sizes, all 4 world types, land fraction up to 50 %.
#[test]
fn p6_d4_progress_vectors_cover_the_golden_maps() {
    let mut types_76 = std::collections::HashSet::new();
    let mut min_land = f64::MAX;
    for (src, golden, size) in [
        (VECTORS_76X52, GOLDEN_76X52, "Malenki"),
        (VECTORS_108X74, GOLDEN_108X74, "Maly"),
    ] {
        let vectors = cases(src);
        let golden_cases = cases(golden);
        assert_eq!(vectors.len(), 5, "{size}: five maps");
        let seeds: Vec<u64> = vectors
            .iter()
            .map(|c| c["seed"].as_u64().expect("seed"))
            .collect();
        let golden_seeds: Vec<u64> = golden_cases
            .iter()
            .map(|c| c["seed"].as_u64().expect("seed"))
            .collect();
        assert_eq!(seeds, golden_seeds, "{size}: seeds of the golden set");
        for case in &vectors {
            let tag = format!("{size} {}/{}", text(case, "typ"), case["seed"]);
            let golden_case = golden_cases
                .iter()
                .find(|g| g["seed"] == case["seed"] && g["typ"] == case["typ"])
                .unwrap_or_else(|| panic!("{tag}: no golden case"));
            assert_eq!(
                text(case, "full"),
                text(golden_case, "full"),
                "{tag}: map hash of the golden set"
            );
            assert_eq!(
                case["genOpts"], golden_case["genOpts"],
                "{tag}: genOpts of the golden set"
            );
            check_structure(&expected_events(case), &tag);
            min_land = min_land.min(
                case["genOpts"]["landFraction"]
                    .as_f64()
                    .expect("landFraction"),
            );
            if size == "Malenki" {
                types_76.insert(text(case, "typ").to_owned());
            }
        }
    }
    assert_eq!(types_76.len(), 4, "every world type on Malenki");
    assert!(min_land <= 0.5, "a map with land share up to 50 %");
}

/// One web case: the reports and the `rand` calls are the web ones; with `identity` the map is also compared with a
/// run without a receiver (done for the 76x52 maps; the 108x74 runs are the slow ones and stay within the time budget).
fn check_case(src: &str, index: usize, identity: bool) {
    let size = size_of(src);
    let case = &cases(src)[index];
    let tag = format!(
        "{}x{} {}/{}",
        size.0,
        size.1,
        text(case, "typ"),
        case["seed"]
    );
    let (world, events) = run_with_sink(case, size);
    assert_eq!(events, expected_events(case), "{tag}: report sequence");
    assert_eq!(
        world.rand_calls,
        case["randCalls"].as_u64().expect("randCalls"),
        "{tag}: rand calls"
    );
    if identity {
        let plain = run_plain(case, size);
        assert_eq!(
            world_digest(&world),
            world_digest(&plain),
            "{tag}: the receiver changes the map"
        );
    }
}

#[test]
fn p6_d4_progress_76x52_seed_17() {
    check_case(VECTORS_76X52, 0, true);
}

#[test]
fn p6_d4_progress_76x52_seed_4711() {
    check_case(VECTORS_76X52, 1, true);
}

#[test]
fn p6_d4_progress_76x52_seed_86420() {
    check_case(VECTORS_76X52, 2, true);
}

#[test]
fn p6_d4_progress_76x52_seed_314159() {
    check_case(VECTORS_76X52, 3, true);
}

#[test]
fn p6_d4_progress_76x52_seed_765432() {
    check_case(VECTORS_76X52, 4, true);
}

#[test]
fn p6_d4_progress_108x74_seed_17() {
    check_case(VECTORS_108X74, 0, false);
}

#[test]
fn p6_d4_progress_108x74_seed_4711() {
    check_case(VECTORS_108X74, 1, false);
}

#[test]
fn p6_d4_progress_108x74_seed_86420() {
    check_case(VECTORS_108X74, 2, false);
}

#[test]
fn p6_d4_progress_108x74_seed_314159() {
    check_case(VECTORS_108X74, 3, false);
}

#[test]
fn p6_d4_progress_108x74_seed_765432() {
    check_case(VECTORS_108X74, 4, false);
}

fn create_request(params: &StartGameParams) -> BridgeRequest {
    BridgeRequest::new(
        "create",
        EngineCommand::CreateSession {
            params: params.clone(),
        },
    )
}

/// Seeds of the bridge tests are their own: `CreateSession` with the same parameters is answered from the
/// faithful map cache of the process (`playable_map_gen.rs`, `FAITHFUL_MAP_CACHE`), which generates nothing and
/// reports nothing. The direct `generate` calls above do not use that cache.
fn malenki_params(seed: u32) -> StartGameParams {
    StartGameParams {
        map_size: "Malenki".to_owned(),
        seed,
        ..StartGameParams::default()
    }
}

/// The answer without the process-wide session counter (`sessionGeneration` grows with every session of the
/// process, so two sessions never share it); everything else must be equal.
fn answer_json(response: &impl serde::Serialize) -> Value {
    let mut value = serde_json::to_value(response).expect("json");
    value
        .as_object_mut()
        .expect("object")
        .remove("sessionGeneration");
    value
}

/// CreateSession with a receiver: the answer equals the answer without one, the reports start with
/// `prep 0` and end with `done 100`, and after the call the receiver is gone.
#[test]
fn p6_d4_progress_bridge_create_session_reports_and_answers_the_same() {
    let params = malenki_params(90_210);
    let collected = Arc::new(Mutex::new(Vec::new()));
    let sink_events = Arc::clone(&collected);
    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    let answer = bridge
        .handle_with_progress(
            create_request(&params),
            Box::new(move |event| sink_events.lock().expect("reports lock").push(event)),
        )
        .expect("create_session with receiver");
    let events = collected.lock().expect("reports lock").clone();
    check_structure(&events, "bridge CreateSession");

    // Same parameters without a receiver: answered from the cache, so the answer is the same map.
    let mut plain = EngineBridge::new(CivEngineAdapter::default());
    let expected = plain
        .handle(create_request(&params))
        .expect("create_session without receiver");
    assert_eq!(
        answer_json(&answer.response),
        answer_json(&expected.response),
        "answer with receiver"
    );

    let before = events.len();
    let _ = generate(76, 52, 17, WorldType::Continents, None);
    assert_eq!(
        collected.lock().expect("reports lock").len(),
        before,
        "no report after the bridge call returned"
    );
}

/// A receiver that panics is removed on unwinding: the next generation reports nothing and does not call it.
#[test]
fn p6_d4_progress_receiver_is_removed_after_a_panic() {
    let calls = Arc::new(AtomicUsize::new(0));
    let counter = Arc::clone(&calls);
    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    let outcome = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
        bridge.handle_with_progress(
            create_request(&malenki_params(90_211)),
            Box::new(move |_event| {
                if counter.fetch_add(1, Ordering::SeqCst) == 0 {
                    panic!("receiver failure (test)");
                }
            }),
        )
    }));
    assert!(outcome.is_err(), "the receiver panic reaches the caller");
    assert_eq!(
        calls.load(Ordering::SeqCst),
        1,
        "receiver called once before the panic"
    );
    let _ = generate(76, 52, 17, WorldType::Continents, None);
    assert_eq!(
        calls.load(Ordering::SeqCst),
        1,
        "receiver removed after the panic"
    );
}

/// The second CreateSession with the same parameters is answered from the faithful map cache, so the generator
/// does not run: its receiver gets exactly one report, `done 100`, and the answer equals the first answer.
#[test]
fn p6_d4_progress_bridge_cached_create_session_reports_done_only() {
    let params = malenki_params(90_212);
    let mut first_bridge = EngineBridge::new(CivEngineAdapter::default());
    let first_collected = Arc::new(Mutex::new(Vec::new()));
    let first_sink = Arc::clone(&first_collected);
    let first = first_bridge
        .handle_with_progress(
            create_request(&params),
            Box::new(move |event| first_sink.lock().expect("reports lock").push(event)),
        )
        .expect("first create_session");
    let first_events = first_collected.lock().expect("reports lock").clone();
    check_structure(&first_events, "bridge CreateSession (generated)");

    let mut second_bridge = EngineBridge::new(CivEngineAdapter::default());
    let second_collected = Arc::new(Mutex::new(Vec::new()));
    let second_sink = Arc::clone(&second_collected);
    let second = second_bridge
        .handle_with_progress(
            create_request(&params),
            Box::new(move |event| second_sink.lock().expect("reports lock").push(event)),
        )
        .expect("second create_session");
    let second_events = second_collected.lock().expect("reports lock").clone();
    assert_eq!(
        second_events,
        vec![MapGenProgress {
            phase_key: MapGenPhaseKey::Done,
            pct: 100,
            phase_num: 10,
            phase_total: 10,
        }],
        "cached CreateSession: done 100 only"
    );
    assert_eq!(
        answer_json(&first.response),
        answer_json(&second.response),
        "cached answer equals the generated one"
    );
}

/// One CreateSession through its own bridge with its own receiver; returns the reports it received.
fn bridge_reports(params: &StartGameParams) -> Vec<MapGenProgress> {
    let collected = Arc::new(Mutex::new(Vec::new()));
    let sink_events = Arc::clone(&collected);
    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    bridge
        .handle_with_progress(
            create_request(params),
            Box::new(move |event| sink_events.lock().expect("reports lock").push(event)),
        )
        .expect("create_session in thread");
    let events = collected.lock().expect("reports lock").clone();
    events
}

/// Two threads, each with its own bridge and receiver, generate at the same time: each receiver gets exactly
/// one generation (one `prep 0`, one `done 100`), so no report reaches the other thread.
#[test]
fn p6_d4_progress_threads_keep_their_own_reports() {
    let (events_a, events_b) = std::thread::scope(|scope| {
        let ha = scope.spawn(|| bridge_reports(&malenki_params(90_213)));
        let hb = scope.spawn(|| bridge_reports(&malenki_params(90_214)));
        (ha.join().expect("thread a"), hb.join().expect("thread b"))
    });
    for (tag, events) in [("thread a", &events_a), ("thread b", &events_b)] {
        check_structure(events, tag);
        let prep_starts = events
            .iter()
            .filter(|e| e.phase_key == MapGenPhaseKey::Prep && e.pct == 0)
            .count();
        let dones = events
            .iter()
            .filter(|e| e.phase_key == MapGenPhaseKey::Done)
            .count();
        assert_eq!((prep_starts, dones), (1, 1), "{tag}: one generation");
    }
}

/// `reportMapGenPhase` (mapGenProgress.ts:33-47) through the public sink: values evaluated from the pinned code
/// in node 22 (`clamp 0..100`, `Math.round` of the global share, cap 99, 100 only on the last phase at 100).
#[test]
fn p6_d4_progress_rounding_matches_the_web_report_map_gen_phase() {
    let table: [(u32, MapGenPhaseKey, f64, u32); 23] = [
        (1, MapGenPhaseKey::Prep, 0.0, 0),
        (1, MapGenPhaseKey::Prep, 100.0, 10),
        (2, MapGenPhaseKey::Terrain, 50.0, 15),
        (2, MapGenPhaseKey::Terrain, 100.0, 20),
        (3, MapGenPhaseKey::LandSea, 5.0, 21),
        (3, MapGenPhaseKey::LandSea, 55.0, 26),
        (4, MapGenPhaseKey::Relief, 75.0, 38),
        (5, MapGenPhaseKey::Coast, 20.0, 42),
        (5, MapGenPhaseKey::Coast, 25.0, 43),
        (5, MapGenPhaseKey::Coast, 12.5, 41),
        (6, MapGenPhaseKey::RiversMain, 0.0, 50),
        (6, MapGenPhaseKey::RiversMain, 100.0, 60),
        (6, MapGenPhaseKey::RiversMain, 150.0, 60),
        (6, MapGenPhaseKey::RiversMain, -5.0, 50),
        (7, MapGenPhaseKey::RiversFill, 29.75, 63),
        (7, MapGenPhaseKey::RiversFill, 80.0, 68),
        (8, MapGenPhaseKey::Forest, 10.0, 71),
        (9, MapGenPhaseKey::Deposits, 15.0, 82),
        (10, MapGenPhaseKey::Starts, 99.9, 99),
        (10, MapGenPhaseKey::Starts, 100.0, 100),
        (10, MapGenPhaseKey::Starts, 70.0, 97),
        (10, MapGenPhaseKey::Starts, 0.0, 90),
        (4, MapGenPhaseKey::Relief, 100.0 / 3.0, 33),
    ];
    let collected = Arc::new(Mutex::new(Vec::new()));
    let sink_events = Arc::clone(&collected);
    let scope = install_progress_sink(Box::new(move |event| {
        sink_events.lock().expect("reports lock").push(event);
    }));
    for (phase, key, local, _) in table {
        civ_engine::domain::map_gen_progress::report_map_gen_phase(phase, key, local);
    }
    drop(scope);
    let got: Vec<u32> = collected
        .lock()
        .expect("reports lock")
        .iter()
        .map(|e| e.pct)
        .collect();
    let want: Vec<u32> = table.iter().map(|row| row.3).collect();
    assert_eq!(got, want);
}

/// River switch of a vector file (`riverMode` of the web run; absent = the default switch of the web).
fn switch_of(file: &Value) -> RiverGenSwitch {
    match file
        .get("riverMode")
        .and_then(Value::as_str)
        .unwrap_or("default")
    {
        "default" => RiverGenSwitch::default(),
        "main" => RiverGenSwitch {
            enabled: true,
            phase: RiverGenPhase::Main,
        },
        "all" => RiverGenSwitch {
            enabled: true,
            phase: RiverGenPhase::All,
        },
        "off" => RiverGenSwitch {
            enabled: false,
            phase: RiverGenPhase::MainMedium,
        },
        other => panic!("unknown riverMode {other}"),
    }
}

/// Reports of the cases `indices` of one river-mode file (the cases are chosen to cover the branches: stage 3,
/// decorative tributaries and dry patches on land masses, the Pangea skip of the decorative stage, the main-only
/// and the rivers-off paths).
fn check_river_mode(src: &str, indices: &[usize]) {
    let file: Value = serde_json::from_str(src).expect("vectors json");
    assert_eq!(text(&file, "pin"), PIN);
    let switch = switch_of(&file);
    let size = size_of(src);
    let all = cases(src);
    for &index in indices {
        let case = &all[index];
        let tag = format!(
            "{} {}x{} {}/{}",
            text(&file, "riverMode"),
            size.0,
            size.1,
            text(case, "typ"),
            case["seed"]
        );
        let collected = Arc::new(Mutex::new(Vec::new()));
        let sink_events = Arc::clone(&collected);
        let scope = install_progress_sink(Box::new(move |event| {
            sink_events.lock().expect("reports lock").push(event);
        }));
        let world = generate_with_switch(
            size.0,
            size.1,
            u32::try_from(case["seed"].as_u64().expect("seed")).expect("seed fits u32"),
            world_type(text(case, "typ")),
            Some(&gen_options(&case["genOpts"])),
            switch,
        );
        drop(scope);
        let events = collected.lock().expect("reports lock").clone();
        assert_eq!(events, expected_events(case), "{tag}: report sequence");
        assert_eq!(
            world.rand_calls,
            case["randCalls"].as_u64().expect("randCalls"),
            "{tag}: rand calls"
        );
    }
}

#[test]
fn p6_d4_progress_river_all_path_76x52() {
    check_river_mode(VECTORS_76X52_RIVER_ALL, &[0, 1, 2]);
}

#[test]
fn p6_d4_progress_river_main_only_76x52() {
    check_river_mode(VECTORS_76X52_RIVER_MAIN, &[3]);
}

#[test]
fn p6_d4_progress_rivers_off_76x52() {
    check_river_mode(VECTORS_76X52_RIVER_OFF, &[4]);
}
