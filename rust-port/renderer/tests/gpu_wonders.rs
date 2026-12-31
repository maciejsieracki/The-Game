//! World wonders drawn on the terrain offscreen (feature `gpu` only,
//! R-CLAUDE-R3D-CUDA-A).
//!
//! Fixture: the terrain rule of `gpu_decor.rs` on a 10 × 14 map (seed 42)
//! with four wonders (`piramidy`, `kolos`, `koloseum` and a ruined
//! `ziggurat`) placed by the CPU `WonderRenderer` (web parity tested in
//! `wonders_web_parity.rs`) and one city (`CityRenderer`, the settlement
//! model; the web pin draws no separate building models on the map). The
//! frame is written to `<CARGO_TARGET_DIR>/gpu_wonders/wonders_fixture.png`
//! (with shadows and scene fog of the `high` tier; the frame must differ
//! from the plain one inside the wonder footprint).
//!
//! Checks:
//! - batch count = CPU export (one batch per rendered mesh / material group
//!   of every placed wonder tree); fogged wonders export none;
//! - batch world matrices = the CPU world matrices of the placed group
//!   (`group.position` / `scale` of `wonderRenderer.ts`);
//! - every wonder and the city are visible (footprint pixels differ from
//!   the terrain-only frame);
//! - lit colours: every opaque wonder batch rendered alone gives only
//!   pixels that are a three r169 lit colour (`gpu_reference.rs`) of its
//!   albedo for some normal, ±3 per channel;
//! - determinism: two renders (with and without effects) are byte-identical.
//!
//! Skip policy as in `gpu_offscreen.rs`: no adapter → PASS with an explicit
//! `SKIPPED` line on stderr; any other GPU error fails.
#![cfg(feature = "gpu")]

#[path = "gpu_reference.rs"]
mod reference;

use std::collections::{HashMap, HashSet};
use std::io::Write as _;
use std::path::PathBuf;

use civ_renderer::camera::CameraController;
use civ_renderer::gpu::{
    city_batches, placed_wonder_scene, project_to_pixel, render_batches, render_batches_with,
    render_world, scene_batches, terrain_batches, wonder_batches, BatchTopology, FrameEffects,
    GpuContext, GpuError, MeshBatch, QualityTier, RgbaImage, SceneLights, Shading,
};
use civ_renderer::models::cities::renderer::{City, CityRenderOptions, CityRenderer};
use civ_renderer::models::wonders::{PlacedWonder, WonderRenderOptions, WonderRenderer};
use civ_renderer::pick::camera::{far_clip_roblox, PickCamera};
use civ_renderer::pick::hex::{ClientRect, HexCoord};
use civ_renderer::pick::terrain::Terrain;
use civ_renderer::pick::three::Vec3;
use civ_renderer::terrain::{
    build_terrain, hash2d, MapDetailQuality, TerrainHex, TerrainInput, TerrainScene,
};
use reference::RefModel;

const MAP_W: u32 = 10;
const MAP_H: u32 = 14;
const SEED: i32 = 42;
const WIDTH: u32 = 1280;
const HEIGHT: u32 = 960;
/// Clear colour (sRGB bytes): magenta, absent from the wonder palette.
const BACKGROUND: [u8; 4] = [255, 0, 255, 255];
const TOLERANCE: i32 = 3;

/// `(wonderId, q, r, ownerId, ruin)`.
const WONDERS: [(&str, i32, i32, i32, bool); 4] = [
    ("piramidy", 3, 4, 0, false),
    ("kolos", 6, 5, 1, false),
    ("koloseum", 3, 8, 2, false),
    ("ziggurat", 6, 9, 3, true),
];
const CITY: (i32, i32) = (5, 7);

fn report(line: &str) {
    let mut err = std::io::stderr().lock();
    writeln!(err, "{line}").expect("write report to stderr");
}

fn context_or_skip(test: &str) -> Option<GpuContext> {
    match GpuContext::new_headless() {
        Ok(ctx) => {
            report(&format!("GPU WONDERS [{test}]: adapter {}", ctx.describe()));
            Some(ctx)
        }
        Err(err @ GpuError::NoAdapter(_)) => {
            report(&format!("SKIPPED [{test}]: no GPU adapter ({err})"));
            None
        }
        Err(other) => panic!("GPU WONDERS [{test}]: unexpected error (not a skip): {other}"),
    }
}

fn objects() -> HashSet<(i32, i32)> {
    WONDERS.iter().map(|w| (w.1, w.2)).chain([CITY]).collect()
}

/// Terrain rule of `gpu_decor.rs`; object hexes forced to flat land.
fn fixture_hexes() -> Vec<TerrainHex> {
    const LAND: [Terrain; 6] = [
        Terrain::Laka,
        Terrain::Rownina,
        Terrain::Pustynia,
        Terrain::Wzgorza,
        Terrain::Gory,
        Terrain::Polarny,
    ];
    let objects = objects();
    let (w, h) = (i32::try_from(MAP_W).unwrap(), i32::try_from(MAP_H).unwrap());
    let mut out = Vec::new();
    for r in 0..h {
        for q in 0..w {
            let edge = q.min(r).min(w - 1 - q).min(h - 1 - r);
            let terrain = match edge {
                0 => Terrain::Morze,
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

fn placed() -> Vec<PlacedWonder> {
    WONDERS
        .iter()
        .map(|&(id, q, r, owner_id, ruin)| PlacedWonder {
            wonder_id: id.to_string(),
            q,
            r,
            owner_id,
            ruin,
        })
        .collect()
}

struct World {
    terrain: TerrainScene,
    wonders: WonderRenderer,
    city: Vec<MeshBatch>,
}

fn world() -> World {
    let hexes = fixture_hexes();
    let grid: Vec<(HexCoord, Terrain)> = hexes.iter().map(|h| (h.coord, h.terrain)).collect();
    let mut wonders = WonderRenderer::new(grid.clone());
    wonders.sync(&placed(), WonderRenderOptions::default());
    let mut cities = CityRenderer::new(grid);
    cities.sync(
        &[City {
            id: "c0".into(),
            owner_id: 0,
            q: CITY.0,
            r: CITY.1,
            population: 6.0,
        }],
        &CityRenderOptions::default(),
    );
    World {
        terrain: build_terrain(&TerrainInput {
            seed: SEED,
            width: MAP_W,
            height: MAP_H,
            hexes: &hexes,
            rivers: &[],
            detail: MapDetailQuality::High,
        }),
        wonders,
        city: city_batches(&cities),
    }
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
    target.join("gpu_wonders").join(name)
}

#[test]
fn batches_match_cpu_export() {
    let w = world();
    let batches = wonder_batches(&w.wonders);
    let mut total = 0;
    for rw in w.wonders.wonders() {
        let scene = placed_wonder_scene(rw);
        let export = scene.export_gpu(None);
        let prefix = format!("wonder:{}#", rw.key);
        let mine: Vec<&MeshBatch> = batches
            .iter()
            .filter(|b| b.label.starts_with(&prefix))
            .collect();
        let expected = scene_batches(&scene, &format!("wonder:{}", rw.key));
        assert_eq!(mine.len(), expected.len(), "{}", rw.key);
        assert!(!mine.is_empty(), "{}: no batch", rw.key);
        assert!(export.meshes.len() <= mine.len(), "{}", rw.key);
        // World matrices = CPU world transform of the placed group.
        for b in &mine {
            let node: usize = b.label[prefix.len()..]
                .split(['/', '~'])
                .next()
                .and_then(|s| s.parse().ok())
                .expect("node id");
            let wm = export.meshes.iter().find(|m| m.node == node).expect("mesh");
            assert_eq!(b.matrices, vec![wm.world], "{}", b.label);
        }
        // Group origin = hex centre + lift, scale = WONDER_SCALE.
        let g = rw.world_matrix();
        let root = scene.world_matrices(None)[civ_renderer::scene::ROOT];
        assert_eq!(g, root, "{}: root world matrix", rw.key);
        total += mine.len();
    }
    assert_eq!(total, batches.len());
    report(&format!(
        "GPU WONDERS: {} wonders, {total} batches (= CPU export)",
        w.wonders.wonders().len()
    ));

    // Fog: only (3,4) visible → only its batches remain.
    let mut fogged = w.wonders.clone();
    let vis: HashSet<String> = ["3,4".to_string()].into_iter().collect();
    fogged.apply_fog_visibility(&vis, true);
    let fb = wonder_batches(&fogged);
    assert!(!fb.is_empty());
    assert!(fb
        .iter()
        .all(|b| b.label.starts_with("wonder:piramidy@3,4#")));
}

fn hex_object_footprint(
    ctx: &GpuContext,
    own: &[MeshBatch],
    base: &RgbaImage,
    frame: &RgbaImage,
) -> (usize, usize) {
    let alone = render_batches(
        ctx,
        WIDTH,
        HEIGHT,
        own,
        &camera(),
        &SceneLights::web_roblox(),
        clear(),
    )
    .expect("render alone");
    let (mut footprint, mut shown) = (0, 0);
    for y in 0..HEIGHT {
        for x in 0..WIDTH {
            if alone.pixel(x, y) != Some(BACKGROUND) {
                footprint += 1;
                if base.pixel(x, y) != frame.pixel(x, y) {
                    shown += 1;
                }
            }
        }
    }
    (footprint, shown)
}

#[test]
fn every_wonder_is_visible_and_deterministic() {
    let Some(ctx) = context_or_skip("visible") else {
        return;
    };
    let w = world();
    let mut objects = wonder_batches(&w.wonders);
    objects.extend(w.city.iter().cloned());
    let cam = camera();
    let base = render_world(&ctx, WIDTH, HEIGHT, &w.terrain, &[], &cam, clear()).expect("base");
    let frame =
        render_world(&ctx, WIDTH, HEIGHT, &w.terrain, &objects, &cam, clear()).expect("frame");
    let again =
        render_world(&ctx, WIDTH, HEIGHT, &w.terrain, &objects, &cam, clear()).expect("again");
    assert!(frame.data == again.data, "renders must be byte-identical");
    frame
        .save_png(&png_path("wonders_plain.png"))
        .expect("save png");

    let mut cases: Vec<(String, Vec<MeshBatch>)> = w
        .wonders
        .wonders()
        .iter()
        .map(|rw| {
            let p = format!("wonder:{}#", rw.key);
            (
                rw.key.clone(),
                objects
                    .iter()
                    .filter(|b| b.label.starts_with(&p))
                    .cloned()
                    .collect(),
            )
        })
        .collect();
    cases.push(("city".into(), w.city.clone()));
    for (name, own) in &cases {
        let (footprint, shown) = hex_object_footprint(&ctx, own, &base, &frame);
        report(&format!(
            "GPU WONDERS: {name}: footprint {footprint} px, {shown} changed in the frame"
        ));
        assert!(footprint >= 50, "{name}: footprint too small");
        assert!(shown * 2 >= footprint, "{name} not visible");
    }
    // Centre of each wonder projects inside the frame.
    for rw in w.wonders.wonders() {
        let p = rw.position;
        let px = project_to_pixel(Vec3::new(p.x, p.y, p.z), &cam, WIDTH, HEIGHT)
            .expect("in front of camera");
        assert!(
            px[0] >= 0.0 && px[0] < f64::from(WIDTH) && px[1] >= 0.0 && px[1] < f64::from(HEIGHT)
        );
    }

    // With effects (shadow map + scene fog of the high tier; the medium tier
    // has shadows disabled and its fog does not reach this camera, so it
    // would render byte-identical to the plain frame).
    let fx = FrameEffects::web_roblox(QualityTier::High, MAP_W, MAP_H);
    let mut all = terrain_batches(&w.terrain);
    all.extend(objects.iter().cloned());
    let lights = SceneLights::web_roblox();
    let a = render_batches_with(&ctx, WIDTH, HEIGHT, &all, &cam, &lights, clear(), &fx)
        .expect("effects frame");
    let b = render_batches_with(&ctx, WIDTH, HEIGHT, &all, &cam, &lights, clear(), &fx)
        .expect("effects frame again");
    assert!(a.data == b.data, "effects renders must be byte-identical");
    let terrain_only = terrain_batches(&w.terrain);
    let t = render_batches_with(
        &ctx,
        WIDTH,
        HEIGHT,
        &terrain_only,
        &cam,
        &lights,
        clear(),
        &fx,
    )
    .expect("effects terrain");
    let diff = (0..HEIGHT)
        .flat_map(|y| (0..WIDTH).map(move |x| (x, y)))
        .filter(|&(x, y)| a.pixel(x, y) != t.pixel(x, y))
        .count();
    report(&format!(
        "GPU WONDERS: with effects {diff} pixels differ from terrain only"
    ));
    assert!(diff > 1000);
    // Effects must actually reach the wonders: inside the footprint of all
    // wonder batches the effects frame differs from the plain frame.
    let wonder_only: Vec<MeshBatch> = objects
        .iter()
        .filter(|b| b.label.starts_with("wonder:"))
        .cloned()
        .collect();
    let mask = render_batches(
        &ctx,
        WIDTH,
        HEIGHT,
        &wonder_only,
        &cam,
        &SceneLights::web_roblox(),
        clear(),
    )
    .expect("wonders alone");
    let (mut wonder_px, mut fx_changed) = (0usize, 0usize);
    for y in 0..HEIGHT {
        for x in 0..WIDTH {
            if mask.pixel(x, y) != Some(BACKGROUND) {
                wonder_px += 1;
                if a.pixel(x, y) != frame.pixel(x, y) {
                    fx_changed += 1;
                }
            }
        }
    }
    report(&format!(
        "GPU WONDERS: effects change {fx_changed} of {wonder_px} wonder pixels vs the plain frame"
    ));
    assert!(a.data != frame.data, "effects frame equals the plain frame");
    assert!(
        fx_changed * 10 >= wonder_px,
        "effects (shadows/fog) do not reach the wonders"
    );
    let path = png_path("wonders_fixture.png");
    a.save_png(&path).expect("save png");
    report(&format!("GPU WONDERS: frame written to {}", path.display()));
}

fn albedos(b: &MeshBatch) -> Vec<[f64; 3]> {
    let mut verts: Vec<[u32; 3]> = b
        .vertex_colors
        .as_chunks::<3>()
        .0
        .iter()
        .map(|c| [c[0].to_bits(), c[1].to_bits(), c[2].to_bits()])
        .collect();
    verts.sort_unstable();
    verts.dedup();
    let c = b.colors[0];
    verts
        .iter()
        .map(|v| [0, 1, 2].map(|k| f64::from(f32::from_bits(v[k])) * f64::from(c[k])))
        .collect()
}

fn view_dir(x: u32, y: u32) -> [f64; 3] {
    let m = camera().matrices(f64::from(WIDTH), f64::from(HEIGHT));
    let nx = (f64::from(x) + 0.5) / f64::from(WIDTH) * 2.0 - 1.0;
    let ny = 1.0 - (f64::from(y) + 0.5) / f64::from(HEIGHT) * 2.0;
    let d = m.ray_from_ndc(nx, ny).direction;
    [-d.x, -d.y, -d.z]
}

#[test]
fn wonder_colours_match_cpu_reference() {
    let Some(ctx) = context_or_skip("colours") else {
        return;
    };
    let w = world();
    let lights = SceneLights::web_roblox();
    let (mut checked, mut skipped, mut pixels) = (0usize, 0usize, 0usize);
    for b in &wonder_batches(&w.wonders) {
        if b.material.transparent || b.topology != BatchTopology::Triangles || b.texture.is_some() {
            skipped += 1;
            continue;
        }
        let img = render_batches(
            &ctx,
            WIDTH,
            HEIGHT,
            std::slice::from_ref(b),
            &camera(),
            &lights,
            clear(),
        )
        .expect("render batch");
        let cands = albedos(b);
        let e = b.material.emissive.map(f64::from);
        let mut cache: HashMap<[u8; 4], bool> = HashMap::new();
        let mut bad = Vec::new();
        for y in 0..HEIGHT {
            for x in 0..WIDTH {
                let p = img.pixel(x, y).expect("pixel");
                if p == BACKGROUND {
                    continue;
                }
                pixels += 1;
                let got = [p[0], p[1], p[2]].map(i32::from);
                let ok = match b.material.shading {
                    Shading::EmissiveMap => panic!("{}: a token sign, not a wonder", b.label),
                    Shading::Unlit => cands.iter().any(|a| {
                        let s = a.map(reference::srgb8);
                        (0..3).all(|k| (s[k] - got[k]).abs() <= TOLERANCE)
                    }),
                    Shading::Lambert => *cache.entry(p).or_insert_with(|| {
                        cands.iter().any(|a| {
                            reference::best_over_normals(
                                RefModel::Lambert,
                                *a,
                                e,
                                [0.0, 1.0, 0.0],
                                got,
                            ) <= TOLERANCE
                        })
                    }),
                    Shading::Standard {
                        metalness,
                        roughness,
                    } => {
                        let v = view_dir(x, y);
                        cands.iter().any(|a| {
                            reference::best_over_normals(
                                RefModel::Standard(f64::from(metalness), f64::from(roughness)),
                                *a,
                                e,
                                v,
                                got,
                            ) <= TOLERANCE
                        })
                    }
                    Shading::Phong {
                        specular,
                        shininess,
                    } => {
                        let v = view_dir(x, y);
                        let model = RefModel::Phong(specular.map(f64::from), f64::from(shininess));
                        cands.iter().any(|a| {
                            reference::best_over_normals(model, *a, e, v, got) <= TOLERANCE
                        })
                    }
                };
                if !ok {
                    bad.push((x, y, p));
                }
            }
        }
        checked += 1;
        assert!(
            bad.is_empty(),
            "{}: {} pixels off the CPU reference, first {:?}",
            b.label,
            bad.len(),
            &bad[..bad.len().min(5)]
        );
    }
    report(&format!(
        "GPU WONDERS: colours of {checked} opaque batches match the CPU reference ({pixels} pixels); {skipped} not checked"
    ));
    assert!(checked >= 12);
}
