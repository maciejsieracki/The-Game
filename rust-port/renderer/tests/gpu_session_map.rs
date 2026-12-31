//! Whole session map offscreen (feature `gpu`, R-CLAUDE-R3D-MAPA-SESJI-A).
//!
//! The deterministic 168 × 120 fixture (`tests/fixtures/session_map`) is
//! encoded as the compact `render_session` (format 2), decoded by
//! `session_map::build_session_terrain` and drawn by
//! `gpu::render_session_map` through the default web world-map camera.
//!
//! Reported on stderr (`SESSION MAP` lines): hexes, web C3 chunks, instanced
//! batches, instances and wall-clock times: decode + scene build, and the
//! frame (batch upload + draw + readback) — "PRZED" is the existing path from
//! the full DTO (`view::terrain_data`), "PO" the compact path. The times are
//! measured on whatever adapter is found (llvmpipe in CI); real-GPU numbers are
//! not measured here.
//!
//! Checks: the render succeeds, batch count is bounded by the per-type
//! instancing (no per-hex draws), the frame is not the clear colour, both
//! paths give byte-identical frames, the frame is deterministic.
//!
//! Skip policy as in `gpu_offscreen.rs`: no adapter → PASS with an explicit
//! `SKIPPED` line on stderr; any other GPU error fails.
#![cfg(feature = "gpu")]

#[path = "fixtures/session_map/mod.rs"]
mod fixture;

use std::io::Write as _;
use std::path::PathBuf;
use std::time::Instant;

use civ_renderer::camera::CameraController;
use civ_renderer::gpu::{render_session_map, session_map_batches, GpuContext, GpuError};
use civ_renderer::pick::camera::{far_clip_roblox, PickCamera};
use civ_renderer::pick::hex::ClientRect;
use civ_renderer::session_map::{build_chunks, build_session_terrain, SessionTerrain};
use civ_renderer::terrain::{build_terrain, MapDetailQuality};
use civ_renderer::view::terrain_data;

const WIDTH: u32 = 640;
const HEIGHT: u32 = 400;
const BACKGROUND: [u8; 4] = [255, 0, 255, 255];

fn report(line: &str) {
    let mut err = std::io::stderr().lock();
    writeln!(err, "{line}").expect("write report to stderr");
}

fn context_or_skip(test: &str) -> Option<GpuContext> {
    match GpuContext::new_headless() {
        Ok(ctx) => {
            report(&format!("SESSION MAP [{test}]: adapter {}", ctx.describe()));
            Some(ctx)
        }
        Err(err @ GpuError::NoAdapter(_)) => {
            report(&format!("SKIPPED [{test}]: no GPU adapter ({err})"));
            None
        }
        Err(other) => panic!("SESSION MAP [{test}]: unexpected error (not a skip): {other}"),
    }
}

fn camera() -> PickCamera {
    let rect = ClientRect {
        left: 0.0,
        top: 0.0,
        width: f64::from(WIDTH),
        height: f64::from(HEIGHT),
    };
    CameraController::for_world_map(fixture::WIDTH, fixture::HEIGHT, rect)
        .pick_camera(far_clip_roblox(fixture::WIDTH, fixture::HEIGHT))
}

fn clear() -> [f64; 4] {
    BACKGROUND.map(|v| f64::from(v) / 255.0)
}

fn png_path(name: &str) -> PathBuf {
    let target = std::env::var_os("CARGO_TARGET_DIR")
        .map_or_else(|| PathBuf::from("target"), PathBuf::from)
        .join("gpu_session_map");
    std::fs::create_dir_all(&target).expect("png dir");
    target.join(name)
}

fn ms(t: Instant) -> f64 {
    t.elapsed().as_secs_f64() * 1000.0
}

#[test]
fn session_map_168x120_renders_offscreen() {
    let Some(ctx) = context_or_skip("168x120") else {
        return;
    };
    let full = fixture::full_map(fixture::WIDTH, fixture::HEIGHT);
    let compact = fixture::compact(&full);

    // PRZED: the existing adapter from the full DTO.
    let t = Instant::now();
    let data = terrain_data(&full.view, &full.hex_state).expect("full adapter");
    let before = SessionTerrain {
        scene: build_terrain(&data.input(MapDetailQuality::High)),
        chunks: build_chunks(data.hexes.len()),
        data,
    };
    let before_build = ms(t);
    let t = Instant::now();
    let (img_before, stats_before) =
        render_session_map(&ctx, WIDTH, HEIGHT, &before, &camera(), clear()).expect("render full");
    let before_frame = ms(t);

    // PO: compact payload → session map.
    let t = Instant::now();
    let after = build_session_terrain(&compact.compact, MapDetailQuality::High).expect("compact");
    let after_build = ms(t);
    let t = Instant::now();
    let (img_after, stats) = render_session_map(&ctx, WIDTH, HEIGHT, &after, &camera(), clear())
        .expect("render compact");
    let after_frame = ms(t);
    let t = Instant::now();
    let (img_again, _) =
        render_session_map(&ctx, WIDTH, HEIGHT, &after, &camera(), clear()).expect("render again");
    let warm_frame = ms(t);

    report(&format!(
        "SESSION MAP 168x120: hexes={} chunks={} batches={} instances={}",
        stats.hexes, stats.chunks, stats.batches, stats.instances
    ));
    report(&format!(
        "SESSION MAP PRZED (pelne DTO): build={before_build:.1} ms frame={before_frame:.1} ms"
    ));
    report(&format!(
        "SESSION MAP PO (kompakt format 2): build={after_build:.1} ms frame={after_frame:.1} ms, \
         ponowna klatka={warm_frame:.1} ms (llvmpipe/adapter testu; realne GPU: NIE_ZMIERZONO)"
    ));
    img_after
        .save_png(&png_path("session_map_168x120.png"))
        .expect("png");

    assert_eq!(stats, stats_before);
    assert_eq!(stats.hexes, 168 * 120);
    assert_eq!(stats.chunks, 11);
    assert!(stats.instances >= stats.hexes, "every hex drawn");
    // Per-type instancing: 8 prism types + 2×5 relief variants + 2 backdrop
    // items (ocean + 4 bars) + coast layers — far below one draw per hex.
    assert!(stats.batches <= 40, "batches {}", stats.batches);
    assert_eq!(img_after.data, img_before.data, "compact == full DTO frame");
    assert_eq!(img_after.data, img_again.data, "deterministic frame");
    let background = img_after
        .data
        .as_chunks::<4>()
        .0
        .iter()
        .filter(|p| **p == BACKGROUND)
        .count();
    let total = (WIDTH * HEIGHT) as usize;
    report(&format!(
        "SESSION MAP: background pixels {background}/{total}"
    ));
    assert!(background < total / 2, "map covers the frame");
    let (batches, _) = session_map_batches(&after);
    assert!(batches.iter().all(|b| !b.matrices.is_empty()));
}
