//! First real map frame offscreen (feature `gpu` only,
//! R-CLAUDE-R3D-TEREN-A).
//!
//! A deterministic fixture map (10 × 8 hexes, seed 42, every terrain type,
//! a sea ring with shallow water and coast) is built by the CPU terrain
//! module (`terrain::build_terrain`, web parity tested elsewhere) and drawn by
//! `gpu::render_terrain` through the default web camera of the world map
//! (`CameraController::for_world_map`, far plane `far_clip_roblox`). The frame
//! is written to `<CARGO_TARGET_DIR>/gpu_terrain/terrain_fixture.png`.
//!
//! Checks:
//! - the top-face centre of every flat dry-land hex (no mountain / hill solid
//!   on it) has the expected lit colour: `sRGB(Lambert(material.color ×
//!   instanceColor, n = +Y))` under the web world-map lights, computed by the
//!   reference function [`reference_lambert`] of this file straight from the
//!   web constants (`scene.ts:1670-1697, 3076`, three r169 Lambert), tolerance
//!   ±2 per channel (hardware sRGB encode vs three's `LinearToSRGB`, f32);
//! - the library lights equal the reference constants;
//! - mountains and hills are visible: every `Gory` / `Wzgorza` hex changes
//!   pixels against a render with the solids removed;
//! - lighting is applied: the lit frame differs from the unlit albedo;
//! - no pixel of the clear (background) colour at 7 sample points of every
//!   land hex (centre and 6 points at 0.6 R towards the corners);
//! - determinism: two renders produce byte-identical buffers.
//!
//! Skip policy as in `gpu_offscreen.rs`: no adapter → PASS with an explicit
//! `SKIPPED` line on stderr; any other GPU error fails.
#![cfg(feature = "gpu")]

use std::io::Write as _;
use std::path::PathBuf;

use civ_renderer::camera::CameraController;
use civ_renderer::gpu::{
    camera_view_proj_wgpu, render_terrain, terrain_batches, GpuContext, GpuError, RgbaImage,
    SceneLights,
};
use civ_renderer::pick::camera::{far_clip_roblox, PickCamera};
use civ_renderer::pick::hex::{ClientRect, HexCoord};
use civ_renderer::pick::terrain::Terrain;
use civ_renderer::terrain::color::{linear_to_srgb, srgb_to_linear};
use civ_renderer::terrain::{
    build_terrain, hash2d, MapDetailQuality, TerrainHex, TerrainInput, TerrainScene,
};

const MAP_W: u32 = 10;
const MAP_H: u32 = 8;
const SEED: i32 = 42;
const WIDTH: u32 = 320;
const HEIGHT: u32 = 240;
/// Clear colour (sRGB bytes): magenta, absent from the terrain palette.
const BACKGROUND: [u8; 4] = [255, 0, 255, 255];
const TOLERANCE: u8 = 2;

fn report(line: &str) {
    let mut err = std::io::stderr().lock();
    writeln!(err, "{line}").expect("write report to stderr");
}

fn context_or_skip(test: &str) -> Option<GpuContext> {
    match GpuContext::new_headless() {
        Ok(ctx) => {
            report(&format!("GPU TERRAIN [{test}]: adapter {}", ctx.describe()));
            Some(ctx)
        }
        Err(err @ GpuError::NoAdapter(_)) => {
            report(&format!("SKIPPED [{test}]: no GPU adapter ({err})"));
            None
        }
        Err(other) => panic!("GPU TERRAIN [{test}]: unexpected error (not a skip): {other}"),
    }
}

/// Deterministic fixture: outer ring deep sea, next ring shallow sea, land
/// inside with terrain chosen by `hash2d` (all six dry-land types appear).
fn fixture_hexes() -> Vec<TerrainHex> {
    const LAND: [Terrain; 6] = [
        Terrain::Laka,
        Terrain::Rownina,
        Terrain::Pustynia,
        Terrain::Wzgorza,
        Terrain::Gory,
        Terrain::Polarny,
    ];
    let mut out = Vec::new();
    for r in 0..i32::try_from(MAP_H).unwrap() {
        for q in 0..i32::try_from(MAP_W).unwrap() {
            let edge = q.min(r).min(9 - q).min(7 - r);
            let terrain = match edge {
                0 => Terrain::Morze,
                1 if (q + r) % 3 == 0 => Terrain::PlytkieMorze,
                _ => {
                    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
                    let i = (hash2d(q, r, SEED, 7) * 6.0).floor() as usize % 6;
                    LAND[i]
                }
            };
            out.push(TerrainHex {
                coord: HexCoord::new(q, r),
                terrain,
                terraces: false,
            });
        }
    }
    out
}

fn fixture_scene(hexes: &[TerrainHex]) -> TerrainScene {
    build_terrain(&TerrainInput {
        seed: SEED,
        width: MAP_W,
        height: MAP_H,
        hexes,
        rivers: &[],
        detail: MapDetailQuality::High,
    })
}

fn default_camera() -> PickCamera {
    let rect = ClientRect {
        left: 0.0,
        top: 0.0,
        width: f64::from(WIDTH),
        height: f64::from(HEIGHT),
    };
    CameraController::for_world_map(MAP_W, MAP_H, rect).pick_camera(far_clip_roblox(MAP_W, MAP_H))
}

fn clear() -> [f64; 4] {
    BACKGROUND.map(|v| f64::from(v) / 255.0)
}

fn png_path(name: &str) -> PathBuf {
    let target = std::env::var_os("CARGO_TARGET_DIR")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("target"));
    target.join("gpu_terrain").join(name)
}

fn mul(m: &[f32; 16], p: [f32; 4]) -> [f32; 4] {
    let mut o = [0.0f32; 4];
    for (row, out) in o.iter_mut().enumerate() {
        *out = (0..4).map(|c| m[c * 4 + row] * p[c]).sum();
    }
    o
}

/// Pixel of a world point, or `None` when outside the target.
#[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
fn project(view_proj: &[f32; 16], p: [f32; 3]) -> Option<(u32, u32)> {
    let c = mul(view_proj, [p[0], p[1], p[2], 1.0]);
    let (nx, ny) = (c[0] / c[3], c[1] / c[3]);
    let x = ((nx + 1.0) * 0.5 * WIDTH as f32).floor();
    let y = ((1.0 - ny) * 0.5 * HEIGHT as f32).floor();
    (x >= 0.0 && y >= 0.0 && x < WIDTH as f32 && y < HEIGHT as f32).then_some((x as u32, y as u32))
}

#[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
fn srgb8(linear: f32) -> u8 {
    (linear_to_srgb(f64::from(linear)).clamp(0.0, 1.0) * 255.0).round() as u8
}

/// One prism instance: hex, top-centre world point, top radius, expected sRGB.
struct Probe {
    hex: HexCoord,
    terrain: Terrain,
    top: [f32; 3],
    want: [u8; 4],
}

fn prism_probes(scene: &TerrainScene) -> Vec<Probe> {
    let mut out = Vec::new();
    for (t, layer) in &scene.prisms {
        let top_y = layer
            .geometry
            .positions
            .chunks(3)
            .map(|p| p[1])
            .fold(f32::NEG_INFINITY, f32::max);
        for (i, m) in layer.matrices.iter().enumerate() {
            let c = mul(m, [0.0, top_y, 0.0, 1.0]);
            let inst = layer.colors[i];
            #[allow(clippy::cast_possible_truncation)]
            let albedo: Vec<f64> = (0..3)
                .map(|k| f64::from((layer.material_color[k] * f64::from(inst[k])) as f32))
                .collect();
            let lit = reference_lambert([albedo[0], albedo[1], albedo[2]], [0.0, 1.0, 0.0]);
            #[allow(clippy::cast_possible_truncation)]
            let lin: Vec<f32> = lit.iter().map(|&v| v as f32).collect();
            out.push(Probe {
                hex: layer.hexes[i],
                terrain: *t,
                top: [c[0], c[1], c[2]],
                want: [srgb8(lin[0]), srgb8(lin[1]), srgb8(lin[2]), 255],
            });
        }
    }
    out
}

/// Reference: three r169 `MeshLambertMaterial` under the web world-map lights
/// (roblox): `albedo / π × (ambient + mix(ground, sky, 0.5·n_y + 0.5) +
/// Σ saturate(n·l) × light)`, light colour = sRGB→linear(hex) × intensity.
fn reference_lambert(albedo: [f64; 3], n: [f64; 3]) -> [f64; 3] {
    fn lin(hex: u32, i: f64) -> [f64; 3] {
        [16, 8, 0].map(|s| srgb_to_linear(f64::from((hex >> s) & 255) / 255.0) * i)
    }
    fn norm(v: [f64; 3]) -> [f64; 3] {
        let l = (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]).sqrt();
        v.map(|c| c / l)
    }
    let ambient = lin(0xffffff, 0.3);
    let sky = lin(0xffffff, 1.05);
    let ground = lin(0x88cc88, 1.05);
    let lights = [
        (lin(0xfffef0, 1.25), norm([60.0, 100.0, 40.0])),
        (lin(0xbcd4ff, 0.35), norm([-50.0, 60.0, -30.0])),
    ];
    let w = 0.5 * n[1] + 0.5;
    let mut out = [0.0; 3];
    for k in 0..3 {
        let mut irr = ambient[k] + ground[k] + (sky[k] - ground[k]) * w;
        for (c, d) in &lights {
            let ndl = (n[0] * d[0] + n[1] * d[1] + n[2] * d[2]).clamp(0.0, 1.0);
            irr += ndl * c[k];
        }
        out[k] = albedo[k] / std::f64::consts::PI * irr;
    }
    out
}

fn render(ctx: &GpuContext, scene: &TerrainScene) -> RgbaImage {
    render_terrain(ctx, WIDTH, HEIGHT, scene, &default_camera(), clear()).expect("render terrain")
}

#[test]
fn fixture_scene_has_every_terrain_and_coast() {
    let hexes = fixture_hexes();
    let scene = fixture_scene(&hexes);
    for t in Terrain::ALL {
        assert!(scene.prism_layer(t).is_some(), "fixture lacks {t:?}");
    }
    assert!(!scene.coast.is_empty(), "fixture has no coast layer");
    assert!(scene.backdrop.is_some());
    let batches = terrain_batches(&scene);
    let labels: Vec<&str> = batches.iter().map(|b| b.label.as_str()).collect();
    report(&format!("GPU TERRAIN batches: {labels:?}"));
    assert_eq!(labels[0], "backdrop:ocean");
    let instances: usize = batches
        .iter()
        .filter(|b| b.label.starts_with("prism:"))
        .map(|b| b.matrices.len())
        .sum();
    assert_eq!(instances, hexes.len(), "one prism per hex");
}

#[test]
fn terrain_frame_hex_colours_match() {
    let Some(ctx) = context_or_skip("colours") else {
        return;
    };
    let scene = fixture_scene(&fixture_hexes());
    let img = render(&ctx, &scene);
    let path = png_path("terrain_fixture.png");
    img.save_png(&path).expect("save PNG");
    report(&format!("GPU TERRAIN PNG: {}", path.display()));

    let vp = camera_view_proj_wgpu(&default_camera(), WIDTH, HEIGHT);
    let mut checked = 0;
    for p in prism_probes(&scene) {
        if !p.terrain.is_dry_land() || has_solid(p.terrain) {
            continue;
        }
        let (x, y) = project(&vp, p.top).expect("land hex centre inside the frame");
        let got = img.pixel(x, y).unwrap();
        let ok = got
            .iter()
            .zip(p.want)
            .all(|(&g, w)| g.abs_diff(w) <= TOLERANCE);
        assert!(
            ok,
            "hex {:?} ({:?}) at ({x},{y}): got {got:?}, want {:?} ±{TOLERANCE}",
            p.hex, p.terrain, p.want
        );
        checked += 1;
    }
    report(&format!("GPU TERRAIN: {checked} land hex centres match"));
    assert!(checked >= 20, "too few land hexes checked: {checked}");
}

#[test]
fn terrain_frame_has_no_background_inside_land() {
    let Some(ctx) = context_or_skip("no-background") else {
        return;
    };
    let scene = fixture_scene(&fixture_hexes());
    let img = render(&ctx, &scene);
    let vp = camera_view_proj_wgpu(&default_camera(), WIDTH, HEIGHT);
    let mut samples = 0;
    for p in prism_probes(&scene) {
        if !p.terrain.is_dry_land() {
            continue;
        }
        let mut points = vec![p.top];
        for k in 0..6 {
            // Pointy-top hex: corners at 30° + 60°·k.
            let a = (30.0f32 + 60.0 * k as f32).to_radians();
            points.push([p.top[0] + 0.6 * a.cos(), p.top[1], p.top[2] + 0.6 * a.sin()]);
        }
        for pt in points {
            let (x, y) = project(&vp, pt).expect("land sample inside the frame");
            let got = img.pixel(x, y).unwrap();
            assert_ne!(
                got, BACKGROUND,
                "background at ({x},{y}) inside land hex {:?}",
                p.hex
            );
            samples += 1;
        }
    }
    // The backdrop covers the whole view: no background anywhere.
    let bg = img.data.chunks(4).filter(|px| *px == BACKGROUND).count();
    report(&format!(
        "GPU TERRAIN: {samples} land samples, {bg} background pixels in frame"
    ));
    assert_eq!(bg, 0, "background visible through the ocean backdrop");
}

#[test]
fn terrain_frame_is_deterministic() {
    let Some(ctx) = context_or_skip("determinism") else {
        return;
    };
    let scene = fixture_scene(&fixture_hexes());
    let a = render(&ctx, &scene);
    let b = render(&ctx, &scene);
    assert_eq!(a.data.len(), (WIDTH * HEIGHT * 4) as usize);
    assert!(a == b, "two renders of the same scene differ");
}

/// Hexes carrying a mountain / hill solid on top (fixture has no terraces).
fn has_solid(t: Terrain) -> bool {
    matches!(t, Terrain::Gory | Terrain::Wzgorza)
}

#[test]
fn library_lights_match_reference() {
    let lights = SceneLights::web_roblox();
    for n in [
        [0.0, 1.0, 0.0],
        [1.0, 0.0, 0.0],
        [0.0, 0.0, -1.0],
        [0.0, -1.0, 0.0],
        [0.6, 0.48, 0.64],
    ] {
        let albedo = [0.3, 0.5, 0.7];
        let got = lights.lambert(albedo, n);
        let want = reference_lambert(albedo, n);
        for k in 0..3 {
            assert!(
                (got[k] - want[k]).abs() < 1e-12,
                "n={n:?}: {got:?} vs {want:?}"
            );
        }
    }
}

#[test]
fn mountains_and_hills_are_visible() {
    let Some(ctx) = context_or_skip("solids") else {
        return;
    };
    let scene = fixture_scene(&fixture_hexes());
    let solids: usize = scene
        .gora
        .iter()
        .chain(&scene.wzgorze)
        .map(|l| l.matrices.len())
        .sum();
    assert!(solids > 0, "fixture has no mountain / hill solids");
    let with = render(&ctx, &scene);
    let mut flat = scene.clone();
    for l in flat.gora.iter_mut().chain(flat.wzgorze.iter_mut()) {
        l.matrices.clear();
        l.hexes.clear();
    }
    let without = render(&ctx, &flat);
    let vp = camera_view_proj_wgpu(&default_camera(), WIDTH, HEIGHT);
    let mut hexes = 0;
    for p in prism_probes(&scene) {
        if !has_solid(p.terrain) {
            continue;
        }
        let mut points = vec![p.top];
        for k in 0..6 {
            let a = (30.0f32 + 60.0 * k as f32).to_radians();
            points.push([p.top[0] + 0.4 * a.cos(), p.top[1], p.top[2] + 0.4 * a.sin()]);
        }
        let changed = points
            .iter()
            .filter_map(|&pt| project(&vp, pt))
            .any(|(x, y)| with.pixel(x, y).unwrap() != without.pixel(x, y).unwrap());
        assert!(
            changed,
            "solid on {:?} ({:?}) not visible",
            p.hex, p.terrain
        );
        hexes += 1;
    }
    let diff = with
        .data
        .chunks(4)
        .zip(without.data.chunks(4))
        .filter(|(a, b)| a != b)
        .count();
    report(&format!(
        "GPU TERRAIN: {solids} solids on {hexes} hexes, {diff} pixels changed by solids"
    ));
    let path = png_path("terrain_fixture_flat.png");
    without.save_png(&path).expect("save PNG");
}

#[test]
fn lighting_shades_faces_differently() {
    let Some(ctx) = context_or_skip("lighting") else {
        return;
    };
    let scene = fixture_scene(&fixture_hexes());
    let img = render(&ctx, &scene);
    // Lit top colour must differ from the unlit albedo for every flat land hex.
    let vp = camera_view_proj_wgpu(&default_camera(), WIDTH, HEIGHT);
    for p in prism_probes(&scene) {
        if !p.terrain.is_dry_land() || has_solid(p.terrain) {
            continue;
        }
        let layer = scene.prism_layer(p.terrain).unwrap();
        let i = layer.hexes.iter().position(|h| *h == p.hex).unwrap();
        #[allow(clippy::cast_possible_truncation)]
        let unlit: Vec<u8> = (0..3)
            .map(|k| srgb8((layer.material_color[k] * f64::from(layer.colors[i][k])) as f32))
            .collect();
        let (x, y) = project(&vp, p.top).unwrap();
        let got = img.pixel(x, y).unwrap();
        assert!(
            got.iter()
                .zip(&unlit)
                .any(|(g, u)| g.abs_diff(*u) > TOLERANCE),
            "hex {:?} looks unlit: {got:?}",
            p.hex
        );
    }
    // Distinct colours in the frame: faces of the same material get different
    // shades (sides vs tops, solids), so there are many more than terrain types.
    let mut colours: Vec<&[u8]> = img.data.chunks(4).collect();
    colours.sort_unstable();
    colours.dedup();
    report(&format!("GPU TERRAIN: {} distinct colours", colours.len()));
    assert!(colours.len() > 40, "too few shades: {}", colours.len());
}
