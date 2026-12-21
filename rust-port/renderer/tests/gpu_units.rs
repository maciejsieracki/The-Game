//! Unit tokens and city models drawn on the terrain offscreen (feature `gpu`
//! only, R-CLAUDE-R3D-JEDNOSTKI-A).
//!
//! Fixture: the terrain map of `gpu_terrain.rs` (10 × 8 hexes, seed 42),
//! two cities (owners 0 and 1) and four units of the same two owners, one of
//! them standing on a city hex (web `_tokenPlacement`: city offset, extra
//! lift, `CITY_UNIT_SCALE`). The trees come from the CPU renderers
//! (`MapUnitRenderer::sync`, `CityRenderer::sync`, web parity tested
//! elsewhere) and are drawn by `gpu::render_world`. The frame is written to
//! `<CARGO_TARGET_DIR>/gpu_units/units_fixture.png`.
//!
//! Checks:
//! - every object is visible: around the projected centre of its world
//!   bounding box the frame differs from the terrain-only frame;
//! - owner colour: the frame is rendered twice, with the web palette and with
//!   a different palette for both owners; every pixel that changes must be
//!   explained by an owner-tinted material of the first frame — a Lambert
//!   colour `sRGB(albedo / π × irradiance(n))` for some normal `n` under the
//!   reference lights of `gpu_terrain.rs` (±3 per channel), or an unlit
//!   transparent ring blended (three `NormalBlending` on sRGB-encoded
//!   values) over the pixel of the frame drawn without the rings, possibly
//!   over one other ring (±3) — and both
//!   owners contribute pixels;
//! - depth: opaque draws are order independent (units before cities and the
//!   reverse give the same bytes) and the unit on the city hex is in front of
//!   the city model at its centre;
//! - determinism: two renders produce byte-identical buffers.
//!
//! Skip policy as in `gpu_offscreen.rs`: no adapter → PASS with an explicit
//! `SKIPPED` line on stderr; any other GPU error fails.
#![cfg(feature = "gpu")]

use std::collections::HashSet;
use std::io::Write as _;
use std::path::PathBuf;

use civ_renderer::camera::CameraController;
use civ_renderer::gpu::{
    camera_view_proj_wgpu, city_batches, render_world, unit_batches, GpuContext, GpuError,
    MeshBatch, RgbaImage,
};
use civ_renderer::map_units::MapUnitRenderer;
use civ_renderer::models::cities::renderer::{City, CityRenderOptions, CityRenderer};
use civ_renderer::pick::camera::{far_clip_roblox, PickCamera};
use civ_renderer::pick::hex::{ClientRect, HexCoord};
use civ_renderer::pick::terrain::Terrain;
use civ_renderer::terrain::color::{linear_to_srgb, srgb_to_linear};
use civ_renderer::terrain::{
    build_terrain, hash2d, MapDetailQuality, TerrainHex, TerrainInput, TerrainScene,
};
use civ_view_model as vm;

const MAP_W: u32 = 10;
const MAP_H: u32 = 8;
const SEED: i32 = 42;
const WIDTH: u32 = 640;
const HEIGHT: u32 = 480;
/// Clear colour (sRGB bytes): magenta, absent from the palettes.
const BACKGROUND: [u8; 4] = [255, 0, 255, 255];
const TOLERANCE: i32 = 3;

/// Web `OWNER_COLORS` (`units.ts:239-248`, `cities.ts:95-104`).
const WEB_OWNER_COLORS: [u32; 8] = [
    0x00ff_d54a,
    0x00e5_3935,
    0x0043_a047,
    0x001e_88e5,
    0x00fb_8c00,
    0x008e_24aa,
    0x0000_acc1,
    0x00f0_6292,
];
/// Second palette for owners 0 and 1 (detects owner-tinted pixels).
const ALT_COLORS: [u32; 2] = [0x0030_60d0, 0x0020_b0a0];

const CITY_HEXES: [(i32, i32); 2] = [(3, 3), (6, 4)];
/// (id, owner, hex); unit 4 stands on the first city.
const UNITS: [(u64, u64, (i32, i32)); 4] = [
    (1, 0, (2, 4)),
    (2, 1, (5, 2)),
    (3, 1, (7, 3)),
    (4, 0, (3, 3)),
];

fn report(line: &str) {
    let mut err = std::io::stderr().lock();
    writeln!(err, "{line}").expect("write report to stderr");
}

fn context_or_skip(test: &str) -> Option<GpuContext> {
    match GpuContext::new_headless() {
        Ok(ctx) => {
            report(&format!("GPU UNITS [{test}]: adapter {}", ctx.describe()));
            Some(ctx)
        }
        Err(err @ GpuError::NoAdapter(_)) => {
            report(&format!("SKIPPED [{test}]: no GPU adapter ({err})"));
            None
        }
        Err(other) => panic!("GPU UNITS [{test}]: unexpected error (not a skip): {other}"),
    }
}

/// Terrain fixture of `gpu_terrain.rs`; the object hexes are forced to
/// flat land (meadow / plain) so that no relief solid hides them.
fn fixture_hexes() -> Vec<TerrainHex> {
    const LAND: [Terrain; 6] = [
        Terrain::Laka,
        Terrain::Rownina,
        Terrain::Pustynia,
        Terrain::Wzgorza,
        Terrain::Gory,
        Terrain::Polarny,
    ];
    let objects: HashSet<(i32, i32)> = CITY_HEXES
        .iter()
        .copied()
        .chain(UNITS.iter().map(|u| u.2))
        .collect();
    let mut out = Vec::new();
    for r in 0..i32::try_from(MAP_H).unwrap() {
        for q in 0..i32::try_from(MAP_W).unwrap() {
            let edge = q.min(r).min(9 - q).min(7 - r);
            let terrain = match edge {
                0 => Terrain::Morze,
                1 if (q + r) % 3 == 0 && !objects.contains(&(q, r)) => Terrain::PlytkieMorze,
                _ if objects.contains(&(q, r)) => {
                    if (q + r) % 2 == 0 {
                        Terrain::Laka
                    } else {
                        Terrain::Rownina
                    }
                }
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

fn terrain_scene(hexes: &[TerrainHex]) -> TerrainScene {
    build_terrain(&TerrainInput {
        seed: SEED,
        width: MAP_W,
        height: MAP_H,
        hexes,
        rivers: &[],
        detail: MapDetailQuality::High,
    })
}

fn camera() -> PickCamera {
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
    target.join("gpu_units").join(name)
}

fn palette(alt: bool) -> impl Fn(i64) -> u32 {
    move |owner: i64| {
        let i = usize::try_from(owner.rem_euclid(8)).unwrap_or(0);
        if alt && i < 2 {
            ALT_COLORS[i]
        } else {
            WEB_OWNER_COLORS[i]
        }
    }
}

fn player(n: u64) -> vm::OwnerRef {
    vm::OwnerRef::Player(vm::PlayerId::try_new(n).unwrap())
}

fn unit_dto(id: u64, owner: u64, hex: (i32, i32)) -> vm::UnitViewDto {
    vm::UnitViewDto {
        id: vm::UnitId::try_new(id).unwrap(),
        owner_id: player(owner),
        type_id: "Wojownik".to_owned(),
        category: "maczuga".to_owned(),
        hex: vm::HexCoord::new(hex.0, hex.1),
        ruch_max: 2.0,
        ruch_left: 2.0,
        hp: 10.0,
        hp_max: Some(10.0),
        embarked: false,
        in_garnizon: false,
        is_general: false,
        veteran_stars: 0,
        armor_badge_level: 0,
        soft_badge_level: 0,
        dimmed: false,
    }
}

struct Objects {
    units: Vec<MeshBatch>,
    cities: Vec<MeshBatch>,
}

fn objects(hexes: &[TerrainHex], alt: bool) -> Objects {
    let grid: Vec<(HexCoord, Terrain)> = hexes.iter().map(|h| (h.coord, h.terrain)).collect();
    let mut units = MapUnitRenderer::new(grid.clone());
    units.set_city_hex_keys(
        CITY_HEXES
            .iter()
            .map(|&(q, r)| HexCoord::new(q, r))
            .collect(),
    );
    units.set_owner_color_fn(palette(alt));
    let dtos: Vec<vm::UnitViewDto> = UNITS
        .iter()
        .map(|&(id, owner, hex)| unit_dto(id, owner, hex))
        .collect();
    units.sync(&dtos, None).expect("unit models");

    let mut cities = CityRenderer::new(grid);
    let list: Vec<City> = CITY_HEXES
        .iter()
        .enumerate()
        .map(|(i, &(q, r))| City {
            id: format!("c{i}"),
            owner_id: i32::try_from(i).unwrap(),
            q,
            r,
            population: 3.0,
        })
        .collect();
    let col = palette(alt);
    let color_fn = move |owner: i32| col(i64::from(owner));
    let opts = CityRenderOptions {
        owner_color_fn: Some(&color_fn),
        ..CityRenderOptions::default()
    };
    cities.sync(&list, &opts);
    Objects {
        units: unit_batches(&units),
        cities: city_batches(&cities),
    }
}

fn render(ctx: &GpuContext, terrain: &TerrainScene, batches: &[MeshBatch]) -> RgbaImage {
    render_world(ctx, WIDTH, HEIGHT, terrain, batches, &camera(), clear()).expect("render world")
}

fn pixel(img: &RgbaImage, x: u32, y: u32) -> [u8; 4] {
    let i = ((y * img.width + x) * 4) as usize;
    [
        img.data[i],
        img.data[i + 1],
        img.data[i + 2],
        img.data[i + 3],
    ]
}

fn mul(m: &[f32; 16], p: [f32; 4]) -> [f32; 4] {
    let mut o = [0.0f32; 4];
    for (row, out) in o.iter_mut().enumerate() {
        *out = (0..4).map(|c| m[c * 4 + row] * p[c]).sum();
    }
    o
}

#[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
fn project(view_proj: &[f32; 16], p: [f32; 3]) -> Option<(u32, u32)> {
    let c = mul(view_proj, [p[0], p[1], p[2], 1.0]);
    let (nx, ny) = (c[0] / c[3], c[1] / c[3]);
    let x = ((nx + 1.0) * 0.5 * WIDTH as f32).floor();
    let y = ((1.0 - ny) * 0.5 * HEIGHT as f32).floor();
    (x >= 0.0 && y >= 0.0 && x < WIDTH as f32 && y < HEIGHT as f32).then_some((x as u32, y as u32))
}

/// World bounding-box centre of the opaque batches whose label starts with
/// `prefix` (`"unit:4#"`, `"city:c0#"`).
fn object_centre(batches: &[MeshBatch], prefix: &str) -> [f32; 3] {
    let mut lo = [f32::INFINITY; 3];
    let mut hi = [f32::NEG_INFINITY; 3];
    for b in batches
        .iter()
        .filter(|b| b.label.starts_with(prefix) && !b.material.transparent)
    {
        for m in &b.matrices {
            for p in b.positions.chunks_exact(3) {
                let w = mul(m, [p[0], p[1], p[2], 1.0]);
                for k in 0..3 {
                    lo[k] = lo[k].min(w[k]);
                    hi[k] = hi[k].max(w[k]);
                }
            }
        }
    }
    assert!(lo[0].is_finite(), "no opaque batch for {prefix}");
    [0, 1, 2].map(|k| 0.5 * (lo[k] + hi[k]))
}

/// Screen rectangle (inclusive) of the projected world bounding box of the
/// opaque batches of `prefix`.
#[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
fn screen_rect(vp: &[f32; 16], batches: &[MeshBatch], prefix: &str) -> (u32, u32, u32, u32) {
    let (mut lo, mut hi) = ([f32::INFINITY; 3], [f32::NEG_INFINITY; 3]);
    for b in batches
        .iter()
        .filter(|b| b.label.starts_with(prefix) && !b.material.transparent)
    {
        for m in &b.matrices {
            for p in b.positions.chunks_exact(3) {
                let w = mul(m, [p[0], p[1], p[2], 1.0]);
                for k in 0..3 {
                    lo[k] = lo[k].min(w[k]);
                    hi[k] = hi[k].max(w[k]);
                }
            }
        }
    }
    let (mut x0, mut y0, mut x1, mut y1) = (u32::MAX, u32::MAX, 0, 0);
    for i in 0..8 {
        let c = [0, 1, 2].map(|k| if i & (1 << k) == 0 { lo[k] } else { hi[k] });
        let (x, y) = project(vp, c).expect("object box on screen");
        x0 = x0.min(x);
        y0 = y0.min(y);
        x1 = x1.max(x);
        y1 = y1.max(y);
    }
    (x0, y0, x1, y1)
}

/// Reference Lambert of `gpu_terrain.rs` (web lights `scene.ts:1670-1697,
/// 3076`, three r169 Lambert), straight from the web constants.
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

#[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
fn srgb8(linear: f64) -> i32 {
    (linear_to_srgb(linear).clamp(0.0, 1.0) * 255.0).round() as i32
}

/// Owner-tinted material of the first frame.
#[derive(Clone, Copy, Debug)]
enum Tint {
    /// Lambert albedo (linear) + emissive.
    Lit([f64; 3], [f64; 3]),
    /// Unlit transparent colour (sRGB 0..255) and opacity.
    Ring([f64; 3], f64),
}

/// Materials whose colour differs between the two palettes (the owner
/// tint, including colours derived from it), with the owner (0/1) they
/// belong to.
fn owner_tints(web: &Objects, alt: &Objects) -> Vec<(Tint, usize)> {
    let a: Vec<&MeshBatch> = web.units.iter().chain(&web.cities).collect();
    let b: Vec<&MeshBatch> = alt.units.iter().chain(&alt.cities).collect();
    assert_eq!(a.len(), b.len(), "same draw list for both palettes");
    let mut out = Vec::new();
    for (x, y) in a.iter().zip(&b) {
        assert_eq!(x.label, y.label);
        if x.colors == y.colors && x.vertex_colors == y.vertex_colors {
            continue;
        }
        let owner = owner_of(&x.label);
        let c = x.colors[0].map(f64::from);
        if x.material.unlit {
            let s = c.map(|v| linear_to_srgb(v).clamp(0.0, 1.0) * 255.0);
            out.push((Tint::Ring(s, f64::from(x.material.opacity)), owner));
        } else {
            let e = x.material.emissive.map(f64::from);
            let mut seen: Vec<[u32; 3]> = Vec::new();
            for vc in x.vertex_colors.chunks_exact(3) {
                let key = [vc[0].to_bits(), vc[1].to_bits(), vc[2].to_bits()];
                if seen.contains(&key) {
                    continue;
                }
                seen.push(key);
                let albedo = [0, 1, 2].map(|k| c[k] * f64::from(vc[k]));
                out.push((Tint::Lit(albedo, e), owner));
            }
        }
    }
    out
}

fn owner_of(label: &str) -> usize {
    let id = label.split(['#', ':']).nth(1).expect("label kind:id#node");
    if let Some(c) = id.strip_prefix('c') {
        return c.parse().expect("city index = owner");
    }
    let uid: u64 = id.parse().expect("unit id");
    usize::try_from(UNITS.iter().find(|u| u.0 == uid).expect("unit").1).unwrap()
}

/// Unit normals sampled over the sphere.
fn normals() -> Vec<[f64; 3]> {
    let mut out = Vec::new();
    let (nt, np) = (90, 180);
    for i in 0..=nt {
        let t = std::f64::consts::PI * f64::from(i) / f64::from(nt);
        for j in 0..np {
            let p = 2.0 * std::f64::consts::PI * f64::from(j) / f64::from(np);
            out.push([t.sin() * p.cos(), t.cos(), t.sin() * p.sin()]);
        }
    }
    out
}

/// three `NormalBlending` of `src` (sRGB 0..255) with opacity `a` over `dst`,
/// rounded to bytes like the 8-bit target.
#[allow(clippy::cast_possible_truncation)]
fn blend(src: [f64; 3], a: f64, dst: [f64; 3]) -> [i32; 3] {
    [0, 1, 2].map(|k| (src[k] * a + dst[k] * (1.0 - a)).round() as i32)
}

fn close(a: [i32; 3], b: [i32; 3]) -> bool {
    (0..3).all(|k| (a[k] - b[k]).abs() <= TOLERANCE)
}

#[test]
fn units_and_cities_drawn_in_owner_colours() {
    let Some(ctx) = context_or_skip("owner colours") else {
        return;
    };
    let hexes = fixture_hexes();
    let terrain = terrain_scene(&hexes);
    let web = objects(&hexes, false);
    let alt = objects(&hexes, true);
    let all_web: Vec<MeshBatch> = web.units.iter().chain(&web.cities).cloned().collect();
    let all_alt: Vec<MeshBatch> = alt.units.iter().chain(&alt.cities).cloned().collect();

    let bare = render(&ctx, &terrain, &[]);
    let frame = render(&ctx, &terrain, &all_web);
    let frame_alt = render(&ctx, &terrain, &all_alt);
    // Destination of the transparent rings: the same frame without them.
    let opaque_web: Vec<MeshBatch> = all_web
        .iter()
        .filter(|b| !b.material.transparent)
        .cloned()
        .collect();
    let under_rings = render(&ctx, &terrain, &opaque_web);
    let path = png_path("units_fixture.png");
    frame.save_png(&path).expect("write fixture png");
    report(&format!(
        "GPU UNITS: fixture frame written to {}",
        path.display()
    ));

    // Every object is visible: inside the screen rectangle of its world
    // bounding box enough pixels differ from the terrain-only frame.
    let vp = camera_view_proj_wgpu(&camera(), WIDTH, HEIGHT);
    let mut prefixes: Vec<String> = UNITS.iter().map(|u| format!("unit:{}#", u.0)).collect();
    prefixes.extend((0..CITY_HEXES.len()).map(|i| format!("city:c{i}#")));
    for prefix in &prefixes {
        let (x0, y0, x1, y1) = screen_rect(&vp, &all_web, prefix);
        let mut differ = 0;
        for y in y0..=y1 {
            for x in x0..=x1 {
                if pixel(&frame, x, y) != pixel(&bare, x, y) {
                    differ += 1;
                }
            }
        }
        let area = (x1 - x0 + 1) * (y1 - y0 + 1);
        report(&format!(
            "GPU UNITS: {prefix} screen box ({x0},{y0})-({x1},{y1}): {differ}/{area} pixels differ from terrain"
        ));
        assert!(differ * 4 >= area, "{prefix}: object not drawn in its box");
    }

    // Owner colour of every changed pixel.
    let tints = owner_tints(&web, &alt);
    assert!(!tints.is_empty(), "no owner-tinted material");
    let dirs = normals();
    let lit_sets: Vec<(Vec<[i32; 3]>, Tint, usize)> = tints
        .iter()
        .map(|&(t, owner)| {
            let set = match t {
                Tint::Lit(albedo, e) => {
                    let mut v: Vec<[i32; 3]> = dirs
                        .iter()
                        .map(|&n| {
                            let l = reference_lambert(albedo, n);
                            [0, 1, 2].map(|k| srgb8(l[k] + e[k]))
                        })
                        .collect();
                    v.sort_unstable();
                    v.dedup();
                    v
                }
                Tint::Ring(..) => Vec::new(),
            };
            (set, t, owner)
        })
        .collect();
    let mut changed = 0usize;
    let mut explained = 0usize;
    let mut per_owner = [0usize; 2];
    let mut unexplained: Vec<(u32, u32, [u8; 4])> = Vec::new();
    for y in 0..HEIGHT {
        for x in 0..WIDTH {
            let p = pixel(&frame, x, y);
            if p == pixel(&frame_alt, x, y) {
                continue;
            }
            changed += 1;
            let got = [i32::from(p[0]), i32::from(p[1]), i32::from(p[2])];
            let dst = pixel(&under_rings, x, y);
            let hit = lit_sets.iter().find(|(set, t, _)| match *t {
                Tint::Lit(..) => set.iter().any(|&s| close(s, got)),
                Tint::Ring(src, a) => {
                    let d = [0, 1, 2].map(|k| f64::from(dst[k]));
                    // One ring over the opaque frame, or over another ring
                    // (rings of neighbouring tokens overlap at the city
                    // offset).
                    close(blend(src, a, d), got)
                        || tints.iter().any(|(t2, _)| match *t2 {
                            Tint::Ring(src2, a2) => {
                                let under = blend(src2, a2, d).map(f64::from);
                                close(blend(src, a, under), got)
                            }
                            Tint::Lit(..) => false,
                        })
                }
            });
            if let Some((_, _, owner)) = hit {
                explained += 1;
                per_owner[*owner] += 1;
            } else if unexplained.len() < 8 {
                unexplained.push((x, y, p));
            }
        }
    }
    report(&format!(
        "GPU UNITS: {changed} owner-tinted pixels, {explained} explained by the reference \
         (owner 0: {}, owner 1: {}); {} tinted materials; first unexplained: {unexplained:?}",
        per_owner[0],
        per_owner[1],
        tints.len()
    ));
    assert!(
        per_owner[0] >= 50 && per_owner[1] >= 50,
        "both owners tint pixels"
    );
    assert_eq!(
        explained, changed,
        "every owner-tinted pixel matches the reference"
    );
}

#[test]
fn depth_orders_objects() {
    let Some(ctx) = context_or_skip("depth") else {
        return;
    };
    let hexes = fixture_hexes();
    let terrain = terrain_scene(&hexes);
    let web = objects(&hexes, false);
    let units_first: Vec<MeshBatch> = web.units.iter().chain(&web.cities).cloned().collect();
    let cities_first: Vec<MeshBatch> = web.cities.iter().chain(&web.units).cloned().collect();
    let a = render(&ctx, &terrain, &units_first);
    let b = render(&ctx, &terrain, &cities_first);
    assert!(
        a.data == b.data,
        "opaque draw order must not change the frame"
    );

    // The unit on the city hex: at its centre the full frame shows the unit
    // (same pixel as the frame with that unit alone), not the city behind.
    let vp = camera_view_proj_wgpu(&camera(), WIDTH, HEIGHT);
    let c = object_centre(&web.units, "unit:4#");
    let (x, y) = project(&vp, c).expect("unit centre on screen");
    let unit_alone: Vec<MeshBatch> = web
        .units
        .iter()
        .filter(|b| b.label.starts_with("unit:4#"))
        .cloned()
        .collect();
    let city_alone: Vec<MeshBatch> = web
        .cities
        .iter()
        .filter(|b| b.label.starts_with("city:c0#"))
        .cloned()
        .collect();
    let bare = render(&ctx, &terrain, &[]);
    let only_unit = render(&ctx, &terrain, &unit_alone);
    let only_city = render(&ctx, &terrain, &city_alone);
    let mut both_batches = unit_alone.clone();
    both_batches.extend(city_alone);
    let both = render(&ctx, &terrain, &both_batches);
    report(&format!(
        "GPU UNITS: unit 4 centre ({x},{y}) unit {:?} city {:?} both {:?}",
        pixel(&only_unit, x, y),
        pixel(&only_city, x, y),
        pixel(&both, x, y)
    ));
    assert_eq!(pixel(&both, x, y), pixel(&only_unit, x, y));
    // Every pixel covered by the pair shows one of them (whichever is in
    // front), and where only the city covers the terrain the combined frame
    // keeps the city (depth-tested, not overwritten by the later draw).
    let mut city_only = 0;
    for y in 0..HEIGHT {
        for x in 0..WIDTH {
            let (t, u, c, p) = (
                pixel(&bare, x, y),
                pixel(&only_unit, x, y),
                pixel(&only_city, x, y),
                pixel(&both, x, y),
            );
            if u == t && c == t {
                continue;
            }
            assert!(p == u || p == c, "pixel ({x},{y}) shows neither object");
            if u == t {
                city_only += 1;
                assert_eq!(p, c, "pixel ({x},{y}) lost the city");
            }
        }
    }
    report(&format!(
        "GPU UNITS: {city_only} pixels covered by the city alone"
    ));
    assert!(city_only > 20, "city visible beside the unit");
}

#[test]
fn objects_render_deterministically() {
    let Some(ctx) = context_or_skip("determinism") else {
        return;
    };
    let hexes = fixture_hexes();
    let terrain = terrain_scene(&hexes);
    let web = objects(&hexes, false);
    let all: Vec<MeshBatch> = web.units.iter().chain(&web.cities).cloned().collect();
    let a = render(&ctx, &terrain, &all);
    let b = render(&ctx, &terrain, &all);
    assert!(a.data == b.data, "two renders must be byte-identical");
}
