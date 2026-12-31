//! Fog of war on the session map offscreen (feature `gpu`,
//! R-CLAUDE-R3D-MGLA-WOJNY-A).
//!
//! The 168 × 120 session fixture (`tests/fixtures/session_map`) has three fog
//! bands: `q < w/3` visible, else `r < h/2` explored, else unexplored. Its
//! compact fog (RLE) is decoded by `session_map::session_fog_sets` and drawn
//! by `gpu::render_session_map_fogged`.
//!
//! "PRZED" = the frame of `render_session_map` (MAPA-SESJI-A: fog decoded but
//! not applied), "PO" = the fogged frame. Sampled at the projected centres of
//! interior hexes of each band (pin parameters: `FOG_EXPLORED_BRIGHTNESS =
//! 0.175`, `FOG_HIDDEN_COLOR = 0x0b0d12`, `render/scene.ts:165`,
//! `game/visibility.ts:31`):
//! - visible: identical to the unfogged frame;
//! - explored: darker than the unfogged frame (colour × 0.175 before light);
//! - unexplored: prisms, solids and coast hidden → the hidden background;
//! - no unknown hex left → ocean backdrop back (`showOceanBackdrop`).
//!
//! Skip policy as in `gpu_offscreen.rs`.
#![cfg(feature = "gpu")]

#[path = "fixtures/session_map/mod.rs"]
mod fixture;

use std::collections::HashSet;
use std::io::Write as _;
use std::path::PathBuf;

use civ_renderer::camera::CameraController;
use civ_renderer::gpu::{
    apply_fog_of_war, drawn_instances, fog_hidden_clear_color, fog_of_war_batches,
    project_to_pixel, render_session_map, render_session_map_fogged, FogOfWar, GpuContext,
    GpuError, RgbaImage,
};
use civ_renderer::pick::camera::{far_clip_roblox, PickCamera};
use civ_renderer::pick::hex::{axial_to_world, ClientRect, HexCoord};
use civ_renderer::pick::three::Vec3;
use civ_renderer::session_map::{build_session_terrain, session_fog_sets};
use civ_renderer::terrain::MapDetailQuality;
use civ_view_model as vm;

const WIDTH: u32 = 640;
const HEIGHT: u32 = 400;
const BACKGROUND: [u8; 4] = [255, 0, 255, 255];
const HIDDEN: [u8; 4] = [0x0b, 0x0d, 0x12, 255];

fn report(line: &str) {
    let mut err = std::io::stderr().lock();
    writeln!(err, "{line}").expect("write report to stderr");
}

fn context_or_skip(test: &str) -> Option<GpuContext> {
    match GpuContext::new_headless() {
        Ok(ctx) => {
            report(&format!("FOG OF WAR [{test}]: adapter {}", ctx.describe()));
            Some(ctx)
        }
        Err(err @ GpuError::NoAdapter(_)) => {
            report(&format!("SKIPPED [{test}]: no GPU adapter ({err})"));
            None
        }
        Err(other) => panic!("FOG OF WAR [{test}]: unexpected error (not a skip): {other}"),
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
        .join("gpu_fog_of_war");
    std::fs::create_dir_all(&target).expect("png dir");
    target.join(name)
}

fn pixel(img: &RgbaImage, p: [f64; 2]) -> Option<[u8; 4]> {
    let (x, y) = (p[0].floor(), p[1].floor());
    if x < 0.0 || y < 0.0 || x >= f64::from(img.width) || y >= f64::from(img.height) {
        return None;
    }
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    let i = ((y as usize) * img.width as usize + x as usize) * 4;
    Some([
        img.data[i],
        img.data[i + 1],
        img.data[i + 2],
        img.data[i + 3],
    ])
}

fn lum(p: [u8; 4]) -> f64 {
    f64::from(p[0]) + f64::from(p[1]) + f64::from(p[2])
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
enum Band {
    Visible,
    Explored,
    Unexplored,
}

/// Interior hexes of each band (two hexes away from band borders and map
/// edges), projected to pixels.
fn samples(cam: &PickCamera) -> Vec<(Band, [f64; 2])> {
    let (w, h) = (
        i32::try_from(fixture::WIDTH).unwrap(),
        i32::try_from(fixture::HEIGHT).unwrap(),
    );
    let mut out = Vec::new();
    for r in 2..h - 2 {
        for q in 2..w - 2 {
            let band = if q < w / 3 - 2 {
                Band::Visible
            } else if q < w / 3 + 2 || (r >= h / 2 - 2 && r < h / 2 + 2) {
                continue;
            } else if r < h / 2 {
                Band::Explored
            } else {
                Band::Unexplored
            };
            let (x, z) = axial_to_world(HexCoord { q, r }, 1.0);
            if let Some(p) = project_to_pixel(Vec3::new(x, 0.0, z), cam, WIDTH, HEIGHT) {
                out.push((band, p));
            }
        }
    }
    out
}

fn all_hexes() -> HashSet<HexCoord> {
    let (w, h) = (
        i32::try_from(fixture::WIDTH).unwrap(),
        i32::try_from(fixture::HEIGHT).unwrap(),
    );
    (0..h)
        .flat_map(|r| (0..w).map(move |q| HexCoord { q, r }))
        .collect()
}

#[test]
fn fog_of_war_three_states_offscreen() {
    let Some(ctx) = context_or_skip("3 stany") else {
        return;
    };
    let full = fixture::full_map(fixture::WIDTH, fixture::HEIGHT);
    let compact = fixture::compact(&full).compact;
    let cam = camera();

    // PRZED: MAPA-SESJI-A frame (fog decoded, not applied).
    let plain = build_session_terrain(&compact, MapDetailQuality::High).expect("terrain");
    let (img_before, _) =
        render_session_map(&ctx, WIDTH, HEIGHT, &plain, &cam, clear()).expect("render plain");

    // PO: fog sets from the compact RLE fog.
    let sets = session_fog_sets(&compact, true).expect("fog sets");
    let fog = FogOfWar {
        active: sets.fog_on,
        visible: sets.visible.clone(),
        explored: sets.explored.clone(),
        land_reveal: false,
    };
    let n_vis = full
        .fog
        .iter()
        .filter(|s| **s == vm::FogState::Visible)
        .count();
    let n_unk = full
        .fog
        .iter()
        .filter(|s| **s == vm::FogState::Unexplored)
        .count();
    assert_eq!(fog.visible.len(), n_vis);
    assert_eq!(fog.explored.len(), full.fog.len() - n_unk);

    let mut fogged = build_session_terrain(&compact, MapDetailQuality::High).expect("terrain");
    let (img_after, stats, show) =
        render_session_map_fogged(&ctx, WIDTH, HEIGHT, &mut fogged, &fog, &cam, clear())
            .expect("render fogged");
    assert!(!show, "unknown hexes left → no ocean backdrop");
    let mut again = build_session_terrain(&compact, MapDetailQuality::High).expect("terrain");
    let (img_again, _, _) =
        render_session_map_fogged(&ctx, WIDTH, HEIGHT, &mut again, &fog, &cam, clear())
            .expect("render again");
    assert_eq!(img_after.data, img_again.data, "deterministic fogged frame");

    // Instances: no prism / solid / coast instance of an unknown hex drawn.
    let mut probe = build_session_terrain(&compact, MapDetailQuality::High).expect("terrain");
    let show_p = apply_fog_of_war(&mut probe.scene, &fog);
    let batches = fog_of_war_batches(&probe.scene, &fog, show_p);
    assert!(batches.iter().all(|b| !b.label.starts_with("backdrop:")));
    let unknown: HashSet<HexCoord> = all_hexes()
        .into_iter()
        .filter(|h| !fog.explored.contains(h))
        .collect();
    let mut leaked = 0usize;
    for (_, l) in &probe.scene.prisms {
        leaked += l
            .hexes
            .iter()
            .zip(&l.matrices)
            .filter(|(h, m)| unknown.contains(h) && **m != civ_renderer::terrain::zero_matrix())
            .count();
    }
    let solids = probe
        .scene
        .gora
        .iter()
        .map(|l| ("gora", l))
        .chain(probe.scene.wzgorze.iter().map(|l| ("wzgorze", l)));
    for (kind, l) in solids {
        let label = format!("solid:{kind}{}", l.variant);
        if let Some(b) = batches.iter().find(|b| b.label == label) {
            leaked += l
                .hexes
                .iter()
                .zip(&b.matrices)
                .filter(|(h, m)| unknown.contains(h) && **m != civ_renderer::terrain::zero_matrix())
                .count();
        }
    }
    assert_eq!(leaked, 0, "instances of unknown hexes drawn");
    let drawn = drawn_instances(&batches);
    let total: usize = batches.iter().map(|b| b.matrices.len()).sum();
    report(&format!(
        "FOG OF WAR: hexes={} visible={} explored(+visible)={} unknown={} batches={} \
         instances={} drawn={drawn}",
        stats.hexes,
        fog.visible.len(),
        fog.explored.len(),
        unknown.len(),
        stats.batches,
        total
    ));

    // Pixel bands.
    let mut vis_same = 0usize;
    let mut vis_n = 0usize;
    let (mut exp_before, mut exp_after, mut exp_n) = (0.0, 0.0, 0usize);
    let (mut unk_hidden_before, mut unk_hidden_after, mut unk_n) = (0usize, 0usize, 0usize);
    for (band, p) in samples(&cam) {
        let (Some(b), Some(a)) = (pixel(&img_before, p), pixel(&img_after, p)) else {
            continue;
        };
        match band {
            Band::Visible => {
                vis_n += 1;
                vis_same += usize::from(a == b);
            }
            Band::Explored => {
                exp_n += 1;
                exp_before += lum(b);
                exp_after += lum(a);
            }
            Band::Unexplored => {
                unk_n += 1;
                unk_hidden_before += usize::from(b == HIDDEN);
                unk_hidden_after += usize::from(a == HIDDEN);
            }
        }
    }
    #[allow(clippy::cast_precision_loss)]
    let (exp_b, exp_a) = (
        exp_before / exp_n.max(1) as f64,
        exp_after / exp_n.max(1) as f64,
    );
    report(&format!(
        "FOG OF WAR PRZED: widoczne={vis_n} probek, odkryte srednia jasnosc={exp_b:.1}, \
         nieodkryte jako FOG_HIDDEN={unk_hidden_before}/{unk_n}"
    ));
    report(&format!(
        "FOG OF WAR PO: widoczne identyczne={vis_same}/{vis_n}, odkryte srednia jasnosc={exp_a:.1} \
         (x{:.3}), nieodkryte jako FOG_HIDDEN={unk_hidden_after}/{unk_n}",
        exp_a / exp_b.max(1e-9)
    ));
    img_before
        .save_png(&png_path("fog_przed_168x120.png"))
        .expect("png");
    img_after
        .save_png(&png_path("fog_po_168x120.png"))
        .expect("png");

    assert!(
        vis_n > 100 && exp_n > 100 && unk_n > 100,
        "samples in frame"
    );
    assert!(vis_same * 100 >= vis_n * 95, "visible band unchanged");
    assert!(exp_a < exp_b * 0.5, "explored band dimmed (×0.175)");
    assert!(exp_a > 0.0, "explored band drawn");
    assert_eq!(unk_hidden_before, 0, "PRZED: unknown hexes drawn");
    assert!(unk_hidden_after * 100 >= unk_n * 95, "unknown band hidden");
    let hidden_clear = fog_hidden_clear_color();
    assert!((hidden_clear[0] - 11.0 / 255.0).abs() < 1e-12);
}

#[test]
fn fog_of_war_all_explored_shows_ocean_backdrop() {
    let Some(ctx) = context_or_skip("odkryte") else {
        return;
    };
    let full = fixture::full_map(fixture::WIDTH, fixture::HEIGHT);
    let compact = fixture::compact(&full).compact;
    let cam = camera();
    let all = all_hexes();
    let fog = FogOfWar {
        active: true,
        visible: HashSet::new(),
        explored: all,
        land_reveal: false,
    };
    let mut t = build_session_terrain(&compact, MapDetailQuality::High).expect("terrain");
    let (img, _, show) =
        render_session_map_fogged(&ctx, WIDTH, HEIGHT, &mut t, &fog, &cam, clear()).expect("r");
    assert!(show, "no unknown hex → ocean backdrop");
    let batches = fog_of_war_batches(&t.scene, &fog, show);
    assert!(batches.iter().any(|b| b.label == "backdrop:ocean"));
    let hidden = img
        .data
        .as_chunks::<4>()
        .0
        .iter()
        .filter(|p| **p == HIDDEN)
        .count();
    report(&format!("FOG OF WAR odkryte: FOG_HIDDEN pikseli={hidden}"));
    assert_eq!(hidden, 0);
    img.save_png(&png_path("fog_odkryte_168x120.png"))
        .expect("png");

    // Fog off == every hex visible.
    let off = FogOfWar {
        active: false,
        visible: HashSet::new(),
        explored: HashSet::new(),
        land_reveal: false,
    };
    let mut t2 = build_session_terrain(&compact, MapDetailQuality::High).expect("terrain");
    let (img_off, _, show_off) =
        render_session_map_fogged(&ctx, WIDTH, HEIGHT, &mut t2, &off, &cam, clear()).expect("r");
    assert!(show_off);
    let vis = FogOfWar {
        active: true,
        visible: all_hexes(),
        explored: all_hexes(),
        land_reveal: false,
    };
    let mut t3 = build_session_terrain(&compact, MapDetailQuality::High).expect("terrain");
    let (img_vis, _, _) =
        render_session_map_fogged(&ctx, WIDTH, HEIGHT, &mut t3, &vis, &cam, clear()).expect("r");
    assert_eq!(img_off.data, img_vis.data, "fog off == all visible");
}
