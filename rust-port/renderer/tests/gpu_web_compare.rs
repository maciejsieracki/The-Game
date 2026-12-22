//! Scene export for the web ↔ Rust screenshot comparison (feature `gpu`,
//! R-CLAUDE-R3D-OFFSCREEN-B).
//!
//! Renders a small deterministic map (the session map fixture generator at
//! `MAP_W × MAP_H`, seed `fixture::SEED`) offscreen through the default web
//! world-map camera and writes, into `<CARGO_TARGET_DIR>/web_compare/`:
//! - `rust.png` — the offscreen frame (`FRAME_W × FRAME_H`);
//! - `map.json` — the same map as a web `GameMap` (`types/map.ts`, pin
//!   `07d2fbd72`), the input of `tools/web_compare/` which renders it with the
//!   web `buildScene` in headless Chromium and compares both images.
//!
//! `WEB_COMPARE_SCENE=rivers` (R-CLAUDE-R3D-RZEKI-GPU-20261222) swaps the
//! map for `fixture::river_map` (two main rivers into the sea); both scenes
//! draw the river ribbons (`gpu::river_batches`, fog off);
//! `WEB_COMPARE_NO_RIVERS=1` leaves them out (the "before" measurement).
//!
//! Skip policy as in `gpu_offscreen.rs`: no adapter → PASS with an explicit
//! `SKIPPED` line on stderr; any other GPU error fails.
#![cfg(feature = "gpu")]

#[path = "fixtures/session_map/mod.rs"]
mod fixture;

use std::fmt::Write as _;
use std::io::Write as _;
use std::path::PathBuf;

use civ_renderer::camera::CameraController;
use civ_renderer::gpu::lighting::SceneLights;
use civ_renderer::gpu::{
    receives_fog, receives_shadow, render_batches_with, river_batches, session_map_batches,
    session_sky_batches, FrameEffects, GpuContext, GpuError, QualityTier, RiverFog,
};
use civ_renderer::pick::camera::{far_clip_roblox, PickCamera};
use civ_renderer::pick::hex::ClientRect;
use civ_renderer::session_map::build_session_terrain;
use civ_renderer::session_map::rivers::session_river_ribbons;
use civ_renderer::terrain::MapDetailQuality;
use civ_view_model as vm;

/// Map size of the compared scene (small, so the web build stays fast).
const MAP_W: u32 = 24;
const MAP_H: u32 = 16;
/// Frame size (both renderers).
const FRAME_W: u32 = 640;
const FRAME_H: u32 = 400;
/// Clear colour = the web `scene.background` of this scene (`#d4e0e8`, read
/// back by `tools/web_compare/entry.ts`); the ocean backdrop covers the whole
/// frame in both renderers, so it is not expected to be visible.
const BACKGROUND: [u8; 4] = [212, 224, 232, 255];

fn report(line: &str) {
    let mut err = std::io::stderr().lock();
    writeln!(err, "{line}").expect("write report to stderr");
}

fn out_dir() -> PathBuf {
    let dir = std::env::var_os("CARGO_TARGET_DIR")
        .map_or_else(|| PathBuf::from("target"), PathBuf::from)
        .join("web_compare");
    std::fs::create_dir_all(&dir).expect("output dir");
    dir
}

fn camera() -> PickCamera {
    let rect = ClientRect {
        left: 0.0,
        top: 0.0,
        width: f64::from(FRAME_W),
        height: f64::from(FRAME_H),
    };
    CameraController::for_world_map(MAP_W, MAP_H, rect).pick_camera(far_clip_roblox(MAP_W, MAP_H))
}

fn terrain_str(t: vm::Terrain) -> String {
    serde_json::to_value(t)
        .expect("terrain json")
        .as_str()
        .expect("terrain string")
        .to_owned()
}

/// The fixture map as a web `GameMap` JSON (all hexes visible, no overlays).
fn game_map_json(full: &fixture::FullMap) -> String {
    let mut hexes = String::new();
    for (i, h) in full.view.hexes.iter().enumerate() {
        let (q, r) = (h.coord.q, h.coord.r);
        let edges: Vec<String> = h.rzeka_krawedzie.iter().map(u8::to_string).collect();
        if i > 0 {
            hexes.push(',');
        }
        write!(
            hexes,
            "\"{q},{r}\":{{\"coords\":{{\"q\":{q},\"r\":{r}}},\"terenBazowy\":\"{}\",\
             \"nakladka\":\"brak\",\"ulepszenie\":\"brak\",\"wlasciciel\":null,\
             \"wioska\":{{\"istnieje\":false,\"ludnosc\":0}},\"widocznosc\":{{}},\
             \"rzeka\":{{\"obecna\":{},\"krawedzie\":[{}]}},\"terasy\":{}}}",
            terrain_str(h.teren_bazowy),
            !edges.is_empty(),
            edges.join(","),
            full.hex_state[i].terraces
        )
        .expect("write");
    }
    let paths: Vec<String> = full
        .view
        .rivers
        .iter()
        .map(|p| {
            let pts: Vec<String> = p
                .hexes
                .iter()
                .map(|c| format!("{{\"q\":{},\"r\":{}}}", c.q, c.r))
                .collect();
            format!("[{}]", pts.join(","))
        })
        .collect();
    let kinds: Vec<String> = full
        .view
        .rivers
        .iter()
        .map(|p| serde_json::to_string(&p.kind.unwrap_or(vm::RiverKind::Main)).expect("kind json"))
        .collect();
    format!(
        "{{\"szerokoscQ\":{},\"wysokoscR\":{},\"seed\":{},\"hexes\":{{{hexes}}},\
         \"riverPaths\":[{}],\"riverPathKinds\":[{}]}}",
        full.view.width,
        full.view.height,
        full.view.seed,
        paths.join(","),
        kinds.join(",")
    )
}

#[test]
fn web_compare_scene_exports_rust_frame_and_map() {
    let mut ctx = match GpuContext::new_headless() {
        Ok(ctx) => ctx,
        Err(err @ GpuError::NoAdapter(_)) => {
            report(&format!("SKIPPED [web_compare]: no GPU adapter ({err})"));
            return;
        }
        Err(other) => panic!("WEB COMPARE: unexpected error (not a skip): {other}"),
    };
    report(&format!("WEB COMPARE: adapter {}", ctx.describe()));
    let scene = std::env::var("WEB_COMPARE_SCENE").unwrap_or_default();
    let full = if scene == "rivers" {
        fixture::river_map(MAP_W, MAP_H)
    } else {
        fixture::full_map(MAP_W, MAP_H)
    };
    let compact = fixture::compact(&full);
    let terrain =
        build_session_terrain(&compact.compact, MapDetailQuality::High).expect("compact map");
    let clear = BACKGROUND.map(|v| f64::from(v) / 255.0);
    // Terrain + the web sky clouds (`addRobloxSkyDecor`, R-CLAUDE-R3D-CHMURY).
    let (mut batches, stats) = session_map_batches(&terrain);
    batches.extend(session_sky_batches(&terrain));
    // River ribbons of `buildScene` (R-CLAUDE-R3D-RZEKI-GPU): fog of war off
    // (every hex visible), `fog: false`, no shadows.
    let ribbons = session_river_ribbons(&compact.compact).expect("river ribbons");
    let rivers = river_batches(&ribbons, &RiverFog::off());
    assert!(rivers
        .iter()
        .all(|b| !receives_fog(b) && !receives_shadow(b)));
    let river_count = rivers.len();
    if scene == "rivers" {
        assert!(river_count >= 2, "river scene draws ribbons");
    }
    // `WEB_COMPARE_NO_RIVERS=1`: the frame without rivers (the measurement
    // before R-CLAUDE-R3D-RZEKI-GPU).
    if std::env::var_os("WEB_COMPARE_NO_RIVERS").is_none() {
        batches.extend(rivers);
    }
    let lights = SceneLights::web_roblox();
    // Scene fog + (no) shadows of the web world map at `renderQuality:
    // 'medium'` (`scene.ts:3072-3074`, R-CLAUDE-R3D-MGLA-SCENY).
    // `WEB_COMPARE_QUALITY=high` (R-CLAUDE-R3D-ANTYALIASING-20261222): web
    // `renderQuality: 'high'` (shadows, `antialias: true`,
    // `mapRenderStyle.ts:139-146`) ↔ `QualityTier::High` + MSAA 4×;
    // `WEB_COMPARE_MSAA=0` keeps the Rust frame single-sampled (the
    // measurement before MSAA).
    let high = std::env::var("WEB_COMPARE_QUALITY").is_ok_and(|q| q == "high");
    let tier = if high {
        QualityTier::High
    } else {
        QualityTier::Medium
    };
    let effects = FrameEffects::web_roblox(tier, MAP_W, MAP_H);
    assert_eq!(effects.shadow.is_some(), high);
    assert!(effects.fog.is_some());
    let msaa_off = std::env::var("WEB_COMPARE_MSAA").is_ok_and(|v| v == "0");
    let samples = ctx.set_antialias(high && !msaa_off);
    eprintln!("WEB COMPARE quality={tier:?} msaa samples={samples}");
    // Ocean plane + frame bars are `fog: false` in the web (`scene.ts:3029`, `:3043`).
    let backdrop: Vec<_> = batches
        .iter()
        .filter(|b| b.label.starts_with("backdrop:"))
        .collect();
    assert_eq!(backdrop.len(), 5, "ocean + 4 frame bars");
    assert!(backdrop.iter().all(|b| !receives_fog(b)));
    assert!(batches
        .iter()
        .filter(|b| b.label.starts_with("prism:"))
        .all(receives_fog));
    let draw = || {
        render_batches_with(
            &ctx,
            FRAME_W,
            FRAME_H,
            &batches,
            &camera(),
            &lights,
            clear,
            &effects,
        )
    };
    let img = draw().expect("render");
    let again = draw().expect("render 2");
    assert_eq!(img.data, again.data, "deterministic frame");
    assert_eq!(stats.hexes, (MAP_W * MAP_H) as usize);
    let dir = out_dir();
    img.save_png(&dir.join("rust.png")).expect("png");
    let json = game_map_json(&full);
    std::fs::write(dir.join("map.json"), &json).expect("map.json");
    let background = img
        .data
        .chunks_exact(4)
        .filter(|p| *p == BACKGROUND)
        .count();
    report(&format!(
        "WEB COMPARE: scene {scene:?} map {MAP_W}x{MAP_H} frame {FRAME_W}x{FRAME_H}, river batches \
         {river_count}, background px {background}, written {}",
        dir.display()
    ));
    assert!(background < (FRAME_W * FRAME_H) as usize, "map visible");
}
