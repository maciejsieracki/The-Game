//! R-CLAUDE-R3D-D3-ODSWIEZANIE-SUPER-HUGE-20261224: work done by one refresh, the unchanged answers and the
//! order of the engine thread.

use super::render_payload_fog_tests::{new_session_with, run, Engine};
use super::*;
use civ_client::{MapDetailQuality, RenderClient};
use civ_engine::domain::map_gen_progress::{MapGenPhaseKey, MapGenProgress};
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;

fn small_session(seed: u32) -> (Engine, u64) {
    let extra = serde_json::json!({"mapSize": "Malenki", "civTypesCount": 4, "cityStatesCount": 3});
    new_session_with(("Wyspy", "wyspy"), "Normalny", seed, extra)
}

/// Runs `work` and returns its result with the number of maps and frames the engine composed for it.
fn counted<T>(work: impl FnOnce() -> T) -> (T, (u32, u32)) {
    COMPOSED.with(|n| n.set((0, 0)));
    let result = work();
    (result, COMPOSED.with(std::cell::Cell::get))
}

fn json<T: Serialize>(value: &T) -> String {
    serde_json::to_string(value).expect("json")
}

fn render(engine: &Engine, cache: &MapCache, generation: u64, format: Option<u32>) -> String {
    json(&cached_session_response(engine.clone(), cache, generation, format).expect("render"))
}

/// The answer made the way it was made before this topic: `RenderClient` builds the renderer scene, and its
/// accepted map and frame are encoded.
fn render_before(engine: &Engine, generation: u64, format: Option<u32>) -> String {
    let source = EngineBridgeRenderSource::new(engine.clone(), generation);
    let mut client = RenderClient::new(source, MapDetailQuality::High);
    client
        .on_session_created_for_generation(generation)
        .expect("map");
    client
        .on_state_changed_for_generation(generation)
        .expect("frame");
    let map = client.map().expect("map").map().clone();
    let frame = client.last_frame().expect("frame").clone();
    if format == Some(2) {
        json(&render_payload::encode_session(generation, &map, &frame))
    } else {
        json(&RenderSessionSnapshot {
            session_generation: generation,
            map: RenderMapPayload(map),
            frame: RenderFramePayload(frame),
        })
    }
}

#[test]
fn a_refresh_composes_one_frame_and_no_map() {
    let (engine, generation) = small_session(13_732);
    let cache = MapCache::default();
    let work = || counted(|| render(&engine, &cache, generation, Some(2))).1;
    assert_eq!(work(), (1, 1), "first answer of the session");
    assert_eq!(work(), (0, 1), "refresh");
    run(&engine, serde_json::json!({"kind": "found_first_city"})).expect("found_first_city");
    run(&engine, serde_json::json!({"kind": "advance_turn"})).expect("advance_turn");
    assert_eq!(work(), (0, 1), "refresh after orders");
    let full = counted(|| render(&engine, &cache, generation, None)).1;
    assert_eq!(full, (1, 1), "the full format");
}

#[test]
fn answers_are_byte_for_byte_the_ones_of_the_render_client() {
    let (engine, generation) = small_session(99);
    let cache = MapCache::default();
    for command in [
        "get_state",
        "found_first_city",
        "advance_turn",
        "advance_turn",
    ] {
        run(&engine, serde_json::json!({ "kind": command })).expect(command);
        for format in [Some(2), None] {
            assert!(
                render(&engine, &cache, generation, format)
                    == render_before(&engine, generation, format),
                "{command}: format {format:?}"
            );
        }
    }
}

/// The kept map must not survive another session or another terrain of the same session.
#[test]
fn the_kept_map_is_used_only_for_its_own_terrain() {
    let cache = MapCache::default();
    let (engine, first) = small_session(1);
    let old = render(&engine, &cache, first, Some(2));

    let mut state = engine.lock().expect("lock").adapter().state().clone();
    let tile = &mut state.map.tiles[40];
    tile.terrain = if tile.terrain == civ_engine::domain::playable::PlayableTerrain::Hills {
        civ_engine::domain::playable::PlayableTerrain::Plains
    } else {
        civ_engine::domain::playable::PlayableTerrain::Hills
    };
    *engine.lock().expect("lock").adapter_mut() =
        CivEngineAdapter::from_game(civ_engine::PlayableGame::from_state(state));
    let (changed, work) = counted(|| render(&engine, &cache, first, Some(2)));
    assert_eq!(work, (1, 1));
    assert_ne!(changed, old);
    assert!(changed == render_before(&engine, first, Some(2)));

    let second = run(&engine, serde_json::json!({"kind": "create_session"}))
        .expect("create_session")
        .session_generation
        .expect("generation");
    let stale = |cache: &MapCache| {
        cached_session_response(engine.clone(), cache, first, Some(2)).expect_err("stale session")
    };
    let error = stale(&cache);
    assert_eq!(
        error,
        stale(&MapCache::default()),
        "the same refusal with a kept map"
    );
    assert!(error.to_string().contains("get_render_map"), "{error}");
    assert!(render(&engine, &cache, second, Some(2)) == render_before(&engine, second, Some(2)));
}

#[test]
fn dropping_the_unsent_state_does_not_change_the_json() {
    let (engine, _) = small_session(13_732);
    for command in ["get_state", "found_first_city", "advance_turn"] {
        let request: BridgeRequest = serde_json::from_value(serde_json::json!({
            "contractVersion": 1, "requestId": command, "command": {"kind": command},
        }))
        .expect("request");
        let mut dispatch = handle_request(&engine, request, |_, _| {}).expect(command);
        let wire = |dispatch: &BridgeDispatch| (json(&dispatch.response), json(&dispatch.events));
        let before = wire(&dispatch);
        assert!(before.0.contains("\"tileCount\":3952"), "76x52 tiles");
        drop_unsent_state(&mut dispatch);
        let BridgeResult::State { state } = &dispatch.response.result else {
            panic!("state answer");
        };
        assert!(state.map.tiles.is_empty() && state.map.features.is_empty());
        for BridgeEvent::StateChanged { state, .. } in &dispatch.events {
            assert!(state.map.tiles.is_empty() && state.map.features.is_empty());
        }
        assert!(wire(&dispatch) == before, "{command}");

        // A map whose tile count is not `width * height` keeps its tiles: the count is sent.
        let BridgeResult::State { state } = &mut dispatch.response.result else {
            panic!("state answer");
        };
        state.map.tiles = engine.lock().expect("lock").adapter().state().map.tiles[1..].to_vec();
        let before = wire(&dispatch);
        assert!(before.0.contains("\"tileCount\":3951"));
        drop_unsent_state(&mut dispatch);
        assert!(wire(&dispatch) == before, "{command}: odd map");
    }
}

#[test]
fn only_the_engine_commands_leave_the_main_thread() {
    assert!(runs_on_engine_thread("engine_command"));
    assert!(runs_on_engine_thread("render_session"));
    for command in ["get_map_view", "set_map_view", "focus_map3d", "gpu3d_input"] {
        assert!(!runs_on_engine_thread(command), "{command}");
    }
}

/// The wiring itself needs a running event loop, which this crate's tests do not have (Tauri's mock runtime is
/// not enabled), so its order is read from the source. `tests/bridge_contract.cjs` sends one order through the
/// registered handler of a copy of this crate with the mock runtime.
#[test]
fn the_commands_are_wired_to_the_engine_thread_and_events_go_first() {
    let source: String = include_str!("lib.rs")
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ");
    assert!(source.contains(
        ".invoke_handler(shell_commands(tauri::generate_handler![ engine_command, render_session,"
    ));
    assert!(source.contains("{ guarded_commands(with_engine_thread(commands)) }"));
    let body = source
        .split("fn engine_command<R: Runtime>(")
        .nth(1)
        .and_then(|rest| rest.split("/// Response of `render_session`").next())
        .expect("engine_command");
    let steps = [
        "handle_request(&state.0, request",
        "gpu3d::siege_answer(&app, skip, response)",
        "drop_unsent_state(&mut dispatch)",
        "app.emit(event.channel(), event)",
        "after_main_thread(&app)",
        "gpu3d::notify_state_changed(&app, generation)",
        "Ok(dispatch.response)",
    ];
    let at: Vec<usize> = steps
        .iter()
        .map(|step| body.find(step).unwrap_or_else(|| panic!("no step {step}")))
        .collect();
    assert!(at.is_sorted(), "{at:?}");
}

/// Orders sent one after another without waiting run one after another, each with its events before its
/// answer, while the sending thread stays free and a third thread (the 3D window) reads the same engine.
#[test]
fn orders_keep_their_order_off_the_sending_thread() {
    const ORDERS: usize = 40;
    let (engine, _) = small_session(13_732);
    run(&engine, serde_json::json!({"kind": "found_first_city"})).expect("found_first_city");
    let worker = EngineThread::spawn();
    let (log, seen) = mpsc::channel();
    let main_thread = std::thread::current().id();

    let stop = Arc::new(AtomicBool::new(false));
    let window = {
        let (engine, stop) = (engine.clone(), Arc::clone(&stop));
        std::thread::spawn(move || {
            while !stop.load(Ordering::Relaxed) {
                let turn = engine.lock().expect("lock").adapter().state().turn;
                assert!(turn >= 1);
                std::thread::yield_now();
            }
        })
    };

    // The engine is busy (this thread holds it): sending must return all the same.
    let busy = engine.lock().expect("lock");
    let first_turn = busy.adapter().state().turn;
    for number in 0..ORDERS {
        let (engine, log) = (engine.clone(), log.clone());
        worker.run(move || {
            assert_ne!(std::thread::current().id(), main_thread);
            let kind = if number % 2 == 0 {
                "advance_turn"
            } else {
                "get_state"
            };
            let request = BridgeRequest::new(
                number.to_string(),
                if number % 2 == 0 {
                    EngineCommand::AdvanceTurn
                } else {
                    EngineCommand::GetState
                },
            );
            let dispatch = handle_request(&engine, request, |_, _| {}).expect(kind);
            for event in &dispatch.events {
                let BridgeEvent::StateChanged {
                    request_id, state, ..
                } = event;
                log.send((request_id.clone(), "event", state.turn))
                    .expect("log");
            }
            let BridgeResult::State { state } = &dispatch.response.result else {
                panic!("state answer");
            };
            log.send((dispatch.response.request_id.clone(), "answer", state.turn))
                .expect("log");
        });
    }
    assert!(
        seen.try_recv().is_err(),
        "nothing ran while the engine was held"
    );
    drop(busy);
    drop(log);

    let mut got = Vec::new();
    while let Ok(entry) = seen.recv_timeout(Duration::from_secs(120)) {
        got.push(entry);
    }
    stop.store(true, Ordering::Relaxed);
    window.join().expect("window thread");
    let mut want = Vec::new();
    for number in 0..ORDERS {
        let turn = first_turn + number as u32 / 2 + 1;
        if number % 2 == 0 {
            want.push((number.to_string(), "event", turn));
        }
        want.push((number.to_string(), "answer", turn));
    }
    assert_eq!(got, want);
}

/// `handle_with_progress` called from the engine thread: the reports come one by one while the map is made,
/// all of them before the event and the answer of the same command, and the next command waits for its turn.
#[test]
fn map_generation_progress_goes_before_the_answer_on_the_engine_thread() {
    #[derive(Debug, PartialEq)]
    enum Entry {
        Progress(MapGenProgress),
        Event,
        Answer(&'static str),
    }
    let engine = small_session(13_732).0;
    let worker = EngineThread::spawn();
    let (log, seen) = mpsc::channel();
    let request = |id: &str, seed: u32| -> BridgeRequest {
        serde_json::from_value(serde_json::json!({
            "contractVersion": 1, "requestId": id,
            "command": {"kind": "create_session", "params": {"seed": seed, "mapSize": "Malenki"}},
        }))
        .expect("request")
    };
    // The second creation has the same map: it is answered from the map cache.
    for (id, seed) in [("generated", 424_243), ("cached", 424_243)] {
        let (engine, log, request) = (engine.clone(), log.clone(), request(id, seed));
        worker.run(move || {
            let reports = log.clone();
            let sink = Box::new(move |event| reports.send(Entry::Progress(event)).expect("log"));
            let dispatch = lock_engine(&engine)
                .expect("lock")
                .handle_with_progress(request, sink)
                .expect(id);
            for _ in &dispatch.events {
                log.send(Entry::Event).expect("log");
            }
            log.send(Entry::Answer(id)).expect("log");
        });
    }
    let last = log;
    worker.run(move || {
        let request = BridgeRequest::new("next", EngineCommand::GetState);
        handle_request(&engine, request, |_, _| {}).expect("get_state");
        last.send(Entry::Answer("next")).expect("log");
    });

    let mut got = Vec::new();
    while let Ok(entry) = seen.recv_timeout(Duration::from_secs(120)) {
        got.push(entry);
    }
    let done = Entry::Progress(MapGenProgress {
        phase_key: MapGenPhaseKey::Done,
        pct: 100,
        phase_num: 10,
        phase_total: 10,
    });
    let reports = got
        .iter()
        .take_while(|entry| matches!(entry, Entry::Progress(_)))
        .count();
    assert!(reports > 10, "{got:?}");
    assert_eq!(got[reports - 1], done);
    assert_eq!(
        got[reports..],
        [
            Entry::Event,
            Entry::Answer("generated"),
            done,
            Entry::Event,
            Entry::Answer("cached"),
            Entry::Answer("next"),
        ]
    );
}

#[test]
fn a_panicking_order_does_not_stop_the_next_ones() {
    let worker = EngineThread::spawn();
    let (log, seen) = mpsc::channel();
    worker.run(|| panic!("expected by the test"));
    worker.run(move || log.send(7).expect("log"));
    assert_eq!(seen.recv_timeout(Duration::from_secs(60)), Ok(7));
}
