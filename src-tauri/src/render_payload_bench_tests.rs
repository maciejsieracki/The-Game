//! Benchmark and regression gates of the compact `render_session` at 168x120 (R-CLAUDE-R3D-D3-DTO-BENCH-20261231).
//!
//! One command prints the table of both gates:
//! `cargo test --lib render_payload_bench -- --nocapture` (add `--release` for the figures of the report).
//! The tests are not ignored, so `tauri-gpu3d.yml` runs them as part of its serial
//! `cargo test --locked --features gpu3d -- --test-threads=1`.
//!
//! * Size gate: JSON bytes of the whole response, for the start and the late state of one fixed game. The seed
//!   is fixed, so the bytes are deterministic and the gate is a regression gate, not a noise gate: a change
//!   above [`SIZE_SLACK_PERCENT`] over the baselines below fails. A deliberate change of the format moves the
//!   baselines in the same commit.
//! * Time gate: the best of [`REPS`] runs of `encode_session` + JSON text, divided by the best of [`REPS`] runs
//!   of serializing a fixed reference vector in the same process. Absolute milliseconds are only printed: the
//!   speed of a CI runner changes them, and the ratio follows the runner much less.
//!
//! The "late" state is the one of `render_payload_limit_tests`: `found_first_city` and [`LATE_TURNS`] turns,
//! fog off, so all cities, units and the territory are in the response.

use super::render_payload_fog_tests::{bridge_with_game, compose, new_session_with, run};
use civ_engine::domain::playable::PlayableGame;
use civ_view_model::{MapViewDto, RenderLayersDto};
use std::hint::black_box;
use std::time::Instant;

use super::render_payload;

/// Turns played before the late state; the same as `render_payload_limit_tests`.
const LATE_TURNS: u32 = 60;
/// Runs per timed step; the best one is kept.
const REPS: usize = 5;
/// Length of the reference vector that calibrates the time gate.
const REFERENCE_LEN: u32 = 200_000;
/// Size of the whole response (JSON bytes) of the start state. Measured in debug and in release: 109 253 B
/// in both, so the bytes do not depend on the profile.
const SIZE_BASELINE_START: usize = 109_253;
/// Size of the whole response (JSON bytes) of the late state. Measured in debug and in release: 173 802 B.
const SIZE_BASELINE_LATE: usize = 173_802;
/// Allowed growth over the baselines, in percent. The bytes are deterministic, so the slack only
/// covers a deliberate, small change of the format.
const SIZE_SLACK_PERCENT: usize = 2;
/// Largest allowed ratio of the encode time to the reference time. Debug, the profile of the CI test step:
/// ratios 0.22 to 0.37 in five runs (reference about 32 ms), limit 0.7, so a slowdown of the encoding to
/// 0.84 (four extra encodings of the map) fails. Release: ratios 0.61 and 0.70 (reference 1.39 ms), limit 1.5.
const TIME_RATIO_LIMIT: f64 = if cfg!(debug_assertions) { 0.7 } else { 1.5 };

/// One measured state: the name, the response and the JSON size of the whole response.
struct State {
    name: &'static str,
    map: MapViewDto,
    frame: RenderLayersDto,
    baseline: usize,
}

/// The fixed game of this benchmark: continents, standard size, seed 13732, the default settings.
fn states() -> Vec<State> {
    let world = ("Kontynenty", "kontynenty");
    let (engine, generation) = new_session_with(world, "Normalny", 13_732, serde_json::json!({}));
    let (map, frame) = compose(&engine, generation);
    let start = State {
        name: "start",
        map,
        frame,
        baseline: SIZE_BASELINE_START,
    };

    run(&engine, serde_json::json!({"kind": "found_first_city"})).expect("found_first_city");
    for _ in 0..LATE_TURNS {
        run(&engine, serde_json::json!({"kind": "advance_turn"})).expect("advance_turn");
    }
    let mut game: PlayableGame = PlayableGame::from_state(
        engine
            .lock()
            .expect("engine lock")
            .adapter_mut()
            .state()
            .clone(),
    );
    game.fog_session_parts().1.fog_on = false;
    let (late_engine, late_generation) = bridge_with_game(game);
    let (map, frame) = compose(&late_engine, late_generation);
    let late = State {
        name: "late",
        map,
        frame,
        baseline: SIZE_BASELINE_LATE,
    };
    vec![start, late]
}

/// The fastest of [`REPS`] runs of `once`, in milliseconds.
fn best_ms(mut once: impl FnMut()) -> f64 {
    (0..REPS)
        .map(|_| {
            let started = Instant::now();
            once();
            started.elapsed().as_secs_f64() * 1000.0
        })
        .fold(f64::INFINITY, f64::min)
}

/// The time of serializing a fixed vector in this process: the unit of the time gate.
fn reference_ms() -> f64 {
    let reference: Vec<u32> = (0..REFERENCE_LEN)
        .map(|i| i.wrapping_mul(2_654_435_761))
        .collect();
    best_ms(|| {
        black_box(serde_json::to_string(black_box(&reference)).expect("json"));
    })
}

#[test]
fn render_payload_bench_size_and_time_168x120() {
    let reference = reference_ms();
    eprintln!("bench | reference vector {REFERENCE_LEN} u32 | {reference:.3} ms");
    let mut failures = Vec::new();
    for state in states() {
        let total =
            serde_json::to_string(&render_payload::encode_session(1, &state.map, &state.frame))
                .expect("json")
                .len();
        let pipeline = best_ms(|| {
            let packed = render_payload::encode_session(1, &state.map, &state.frame);
            black_box(serde_json::to_string(black_box(&packed)).expect("json"));
        });
        let ratio = pipeline / reference;
        let limit = state.baseline + state.baseline * SIZE_SLACK_PERCENT / 100;
        eprintln!(
            "bench | 168x120 {} | total={total} B | baseline={} B | limit={limit} B | \
             encode+json={pipeline:.3} ms | ratio={ratio:.2} | ratio limit={TIME_RATIO_LIMIT:.2}",
            state.name, state.baseline,
        );
        if total > limit {
            failures.push(format!(
                "{}: total {total} B > {limit} B (baseline {} B + {SIZE_SLACK_PERCENT} %)",
                state.name, state.baseline
            ));
        }
        if ratio > TIME_RATIO_LIMIT {
            failures.push(format!(
                "{}: encode time ratio {ratio:.2} > {TIME_RATIO_LIMIT:.2}",
                state.name
            ));
        }
    }
    assert!(failures.is_empty(), "{failures:#?}");
}
