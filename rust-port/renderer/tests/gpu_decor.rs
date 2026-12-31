//! Map decorations drawn on the terrain offscreen (feature `gpu` only,
//! R-CLAUDE-R3D-DEKOR-A).
//!
//! Fixture: the terrain generator of `gpu_units.rs` on a 10 × 24 map (seed 42) with forest
//! clumps (temperate and tropical rows, so both `lasInst` and `djunglaInst`
//! layers), a farm, an iron mine, a road (road mask with two arms), a copper
//! deposit overlay and a neutral village. Placement and models come from
//! the CPU modules (`decor::placement::place_forests`,
//! `improvements::sync::MapObjectsLayer`, web parity tested elsewhere); the
//! frame is written to `<CARGO_TARGET_DIR>/gpu_decor/decor_fixture.png`.
//!
//! Rocks and bushes: the web meadow / plains micro-decor is disabled in the
//! pin (`scene.ts:1903-1909`, `DEKOR_ENABLED = false`), so nothing is drawn
//! for them; the mountain hex of the fixture is a terrain relief solid.
//!
//! Checks:
//! - every object is visible: around the projected centre of its world
//!   bounding box the frame differs from the terrain-only frame;
//! - lit colours: every opaque decoration batch rendered alone over the
//!   clear colour gives only pixels that are a three r169 lit colour
//!   (`gpu_reference.rs`) of one of its albedos (material colour × vertex
//!   colour × instance colour) for some normal, ±3 per channel;
//! - instancing: one batch per non-empty forest layer, instance count =
//!   CPU placement count (per layer and in total), hidden clumps keep their
//!   slot with the zero matrix, fog brightness scales the instance colour;
//! - determinism: two renders are byte-identical.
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
use civ_renderer::decor::placement::{place_forests, ForestHexInput, ForestKind, ForestPlacement};
use civ_renderer::gpu::{
    decor_batches, forest_batches, map_object_batches, project_to_pixel, render_batches,
    render_world, BatchTopology, GpuContext, GpuError, MeshBatch, RgbaImage, SceneLights, Shading,
};
use civ_renderer::improvements::sync::{
    ExternalInputs, HexObjectsInput, MapObjectsInput, MapObjectsLayer,
};
use civ_renderer::models::improvements::Nakladka;
use civ_renderer::pick::camera::{far_clip_roblox, PickCamera};
use civ_renderer::pick::hex::{ClientRect, HexCoord};
use civ_renderer::pick::terrain::Terrain;
use civ_renderer::pick::three::Vec3;
use civ_renderer::terrain::{
    build_terrain, hash2d, zero_matrix, MapDetailQuality, TerrainHex, TerrainInput, TerrainScene,
    FOG_EXPLORED_BRIGHTNESS,
};
use civ_renderer::view::FogSets;
use civ_view_model as vm;
use reference::RefModel;

const MAP_W: u32 = 10;
/// 24 rows: the smallest fixture height with tropical rows (7, 8) for the
/// jungle clumps (`climateZoneAt`, `isWarmJungleForestHex`).
const MAP_H: u32 = 24;
const SEED: i32 = 42;
const WIDTH: u32 = 1280;
const HEIGHT: u32 = 960;
/// Clear colour (sRGB bytes): magenta, absent from the decor palettes.
const BACKGROUND: [u8; 4] = [255, 0, 255, 255];
const TOLERANCE: i32 = 3;

/// Forest hexes (temperate and tropical rows).
const FOREST: [(i32, i32); 4] = [(3, 7), (6, 8), (3, 12), (6, 15)];
const FARM: (i32, i32) = (4, 10);
const MINE: (i32, i32) = (6, 11);
const ROAD: (i32, i32) = (7, 13);
const DEPOSIT: (i32, i32) = (2, 14);
const VILLAGE: (i32, i32) = (5, 13);

fn objects() -> HashSet<(i32, i32)> {
    FOREST
        .iter()
        .copied()
        .chain([FARM, MINE, ROAD, DEPOSIT, VILLAGE])
        .collect()
}

fn report(line: &str) {
    let mut err = std::io::stderr().lock();
    writeln!(err, "{line}").expect("write report to stderr");
}

fn context_or_skip(test: &str) -> Option<GpuContext> {
    match GpuContext::new_headless() {
        Ok(ctx) => {
            report(&format!("GPU DECOR [{test}]: adapter {}", ctx.describe()));
            Some(ctx)
        }
        Err(err @ GpuError::NoAdapter(_)) => {
            report(&format!("SKIPPED [{test}]: no GPU adapter ({err})"));
            None
        }
        Err(other) => panic!("GPU DECOR [{test}]: unexpected error (not a skip): {other}"),
    }
}

/// Terrain rule of `gpu_units.rs`; decoration hexes forced to flat land so that
/// no relief solid hides them.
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
    let mut out = Vec::new();
    for r in 0..i32::try_from(MAP_H).unwrap() {
        for q in 0..i32::try_from(MAP_W).unwrap() {
            let (w, h) = (i32::try_from(MAP_W).unwrap(), i32::try_from(MAP_H).unwrap());
            let edge = q.min(r).min(w - 1 - q).min(h - 1 - r);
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

fn placement(hexes: &[TerrainHex]) -> ForestPlacement {
    let input: Vec<ForestHexInput> = hexes
        .iter()
        .map(|h| ForestHexInput {
            coord: h.coord,
            terrain: h.terrain,
            las: FOREST.contains(&(h.coord.q, h.coord.r)),
        })
        .collect();
    place_forests(SEED, MAP_H, &input)
}

fn map_objects(hexes: &[TerrainHex]) -> MapObjectsLayer {
    let input = MapObjectsInput {
        seed: SEED,
        hexes: hexes
            .iter()
            .map(|h| {
                let k = (h.coord.q, h.coord.r);
                let layers: Option<Vec<String>> = if k == FARM {
                    Some(vec!["farma".into()])
                } else if k == MINE {
                    Some(vec!["kopalnia_zelaza".into()])
                } else if k == ROAD {
                    Some(vec!["droga".into()])
                } else {
                    None
                };
                HexObjectsInput {
                    coord: h.coord,
                    terrain: h.terrain,
                    nakladka: Nakladka::Brak,
                    ulepszenia: layers,
                    ulepszenie: vm::Ulepszenie::Brak,
                    improvement_key: None,
                    zloze: (k == DEPOSIT).then(|| "miedz".to_string()),
                    village_present: k == VILLAGE,
                    // Road arms towards two neighbours (bits 0 and 3).
                    road_mask: if k == ROAD { 0b0000_1001 } else { 0 },
                }
            })
            .collect(),
    };
    let ext = ExternalInputs {
        show_resource_deposit_overlay: true,
        lama_deposit_visible: true,
        zloze_hidden: HashSet::new(),
        deposit_overlay_suppressed: HashSet::new(),
        preserves_hill_relief: HashSet::new(),
    };
    let mut layer = MapObjectsLayer::new();
    layer.rebuild_resource_overlays(&input, &ext);
    layer.sync_livestock_and_placed_meshes(&input, &ext);
    layer.sync_village_meshes(&input);
    layer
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
    target.join("gpu_decor").join(name)
}

struct World {
    terrain: TerrainScene,
    forest: ForestPlacement,
    objects: MapObjectsLayer,
}

fn world() -> World {
    let hexes = fixture_hexes();
    World {
        terrain: terrain_scene(&hexes),
        forest: placement(&hexes),
        objects: map_objects(&hexes),
    }
}

fn transform(m: &[f32; 16], p: [f32; 3]) -> [f64; 3] {
    let m = m.map(f64::from);
    let (x, y, z) = (f64::from(p[0]), f64::from(p[1]), f64::from(p[2]));
    [
        m[0] * x + m[4] * y + m[8] * z + m[12],
        m[1] * x + m[5] * y + m[9] * z + m[13],
        m[2] * x + m[6] * y + m[10] * z + m[14],
    ]
}

/// Centre of the world bounding box of the batches whose label starts with
/// `prefix`, restricted to instances placed on `hex` (`None`: all).
fn world_centre(batches: &[MeshBatch], prefix: &str, hex_centre: Option<(f64, f64)>) -> Vec3 {
    let mut lo = [f64::INFINITY; 3];
    let mut hi = [f64::NEG_INFINITY; 3];
    for b in batches.iter().filter(|b| b.label.starts_with(prefix)) {
        for m in &b.matrices {
            if *m == zero_matrix() {
                continue;
            }
            if let Some((x, z)) = hex_centre {
                let (dx, dz) = (f64::from(m[12]) - x, f64::from(m[14]) - z);
                if dx.hypot(dz) > 0.5 {
                    continue;
                }
            }
            for p in b.positions.as_chunks::<3>().0 {
                let w = transform(m, [p[0], p[1], p[2]]);
                for k in 0..3 {
                    lo[k] = lo[k].min(w[k]);
                    hi[k] = hi[k].max(w[k]);
                }
            }
        }
    }
    assert!(lo[0].is_finite(), "no geometry for {prefix}");
    Vec3::new(
        (lo[0] + hi[0]) / 2.0,
        (lo[1] + hi[1]) / 2.0,
        (lo[2] + hi[2]) / 2.0,
    )
}

fn changed_near(a: &RgbaImage, b: &RgbaImage, centre: [f64; 2], radius: i64) -> usize {
    #[allow(clippy::cast_possible_truncation)]
    let (cx, cy) = (centre[0].floor() as i64, centre[1].floor() as i64);
    let mut n = 0;
    for y in (cy - radius)..=(cy + radius) {
        for x in (cx - radius)..=(cx + radius) {
            let (Ok(xu), Ok(yu)) = (u32::try_from(x), u32::try_from(y)) else {
                continue;
            };
            if let (Some(p), Some(q)) = (a.pixel(xu, yu), b.pixel(xu, yu)) {
                if p != q {
                    n += 1;
                }
            }
        }
    }
    n
}

#[test]
fn instancing_matches_cpu_placement() {
    let w = world();
    let batches = forest_batches(&w.forest, None);
    let non_empty: Vec<_> = w.forest.layers().filter(|l| !l.hexes.is_empty()).collect();
    assert_eq!(
        batches.len(),
        non_empty.len(),
        "one batch per non-empty layer"
    );
    for (b, l) in batches.iter().zip(&non_empty) {
        assert_eq!(b.matrices.len(), l.hexes.len(), "{}", b.label);
        assert_eq!(b.colors.len(), l.hexes.len(), "{}", b.label);
        assert_eq!(b.matrices, l.matrices, "{}: original matrices", b.label);
    }
    let total: usize = batches.iter().map(|b| b.matrices.len()).sum();
    assert_eq!(total, w.forest.instance_count());
    assert_eq!(total, FOREST.len());
    let kinds: HashSet<ForestKind> = non_empty.iter().map(|l| l.kind).collect();
    report(&format!(
        "GPU DECOR: {} forest layers, {total} instances, kinds {kinds:?}",
        batches.len()
    ));
    assert_eq!(kinds.len(), 2, "fixture must cover las and djungla layers");

    // hideDecorAtHex: the slot stays, the matrix is zeroed.
    let mut hidden = w.forest.clone();
    hidden.hide_decor_at_hex(HexCoord::new(FOREST[0].0, FOREST[0].1));
    let hb = forest_batches(&hidden, None);
    let total_hidden: usize = hb.iter().map(|b| b.matrices.len()).sum();
    assert_eq!(total_hidden, total);
    let zeros = hb
        .iter()
        .flat_map(|b| &b.matrices)
        .filter(|m| **m == zero_matrix())
        .count();
    assert_eq!(zeros, 1);
}

#[test]
fn fog_brightness_scales_instance_colours() {
    let w = world();
    // FOREST[0] visible, FOREST[1] explored only, the rest unexplored.
    let v = HexCoord::new(FOREST[0].0, FOREST[0].1);
    let e = HexCoord::new(FOREST[1].0, FOREST[1].1);
    let fog = FogSets {
        fog_on: true,
        visible: [v].into_iter().collect(),
        explored: [v, e].into_iter().collect(),
        visible_keys: HashSet::new(),
        visible_hex_keys: HashSet::new(),
        explored_hex_keys: HashSet::new(),
        prism_hidden: Vec::new(),
    };
    let batches = forest_batches(&w.forest, Some(&fog));
    let mut seen = HashMap::new();
    for (b, l) in batches
        .iter()
        .zip(w.forest.layers().filter(|l| !l.hexes.is_empty()))
    {
        for ((m, c), h) in b.matrices.iter().zip(&b.colors).zip(&l.hexes) {
            seen.insert(*h, (*m == zero_matrix(), c[0]));
        }
    }
    #[allow(clippy::cast_possible_truncation)]
    let explored = FOG_EXPLORED_BRIGHTNESS as f32;
    assert_eq!(seen[&v], (false, 1.0));
    assert_eq!(seen[&e], (false, explored));
    for &(q, r) in &FOREST[2..] {
        assert!(seen[&HexCoord::new(q, r)].0, "unexplored clump hidden");
    }
}

fn render(ctx: &GpuContext, w: &World, objects: &[MeshBatch]) -> RgbaImage {
    render_world(ctx, WIDTH, HEIGHT, &w.terrain, objects, &camera(), clear()).expect("render world")
}

#[test]
fn every_decoration_is_visible_and_deterministic() {
    let Some(ctx) = context_or_skip("visible") else {
        return;
    };
    let w = world();
    let decor = decor_batches(&w.forest, &w.objects, None);
    let base = render(&ctx, &w, &[]);
    let frame = render(&ctx, &w, &decor);
    let again = render(&ctx, &w, &decor);
    assert!(
        frame.data == again.data,
        "two renders must be byte-identical"
    );
    let path = png_path("decor_fixture.png");
    frame.save_png(&path).expect("save png");
    base.save_png(&png_path("decor_terrain_only.png"))
        .expect("save png");
    report(&format!("GPU DECOR: frame written to {}", path.display()));

    let cam = camera();
    let hex_xz = |q: i32, r: i32| {
        civ_renderer::pick::hex::axial_to_world(HexCoord::new(q, r), civ_renderer::pick::hex::HEX_R)
    };
    let mut cases: Vec<(String, Vec3)> = FOREST
        .iter()
        .map(|&(q, r)| {
            let (x, z) = hex_xz(q, r);
            let prefix = if decor
                .iter()
                .filter(|b| b.label.starts_with("las:"))
                .any(|b| {
                    b.matrices
                        .iter()
                        .any(|m| (f64::from(m[12]) - x).hypot(f64::from(m[14]) - z) < 0.5)
                }) {
                "las:"
            } else {
                "djungla:"
            };
            (
                format!("{prefix}({q},{r})"),
                world_centre(&decor, prefix, Some((x, z))),
            )
        })
        .collect();
    for (name, hex) in [
        ("improvement", FARM),
        ("improvement", MINE),
        ("improvement", ROAD),
        ("deposit", DEPOSIT),
        ("village", VILLAGE),
    ] {
        let prefix = format!("{name}:{},{}", hex.0, hex.1);
        cases.push((prefix.clone(), world_centre(&decor, &prefix, None)));
    }
    let lights = SceneLights::web_roblox();
    for (name, centre) in &cases {
        let px = project_to_pixel(*centre, &cam, WIDTH, HEIGHT).expect("in front of camera");
        let n = changed_near(&base, &frame, px, 8);
        // Footprint of the object alone (same camera, no occluder).
        let prefix = name.split('(').next().expect("prefix");
        let own: Vec<MeshBatch> = decor
            .iter()
            .filter(|b| b.label.starts_with(prefix))
            .map(|b| {
                let mut b = b.clone();
                let keep: Vec<usize> = (0..b.matrices.len())
                    .filter(|&i| {
                        let m = b.matrices[i];
                        let c = project_to_pixel(
                            Vec3::new(f64::from(m[12]), f64::from(m[13]), f64::from(m[14])),
                            &cam,
                            WIDTH,
                            HEIGHT,
                        );
                        !name.contains('(')
                            || c.is_some_and(|c| (c[0] - px[0]).hypot(c[1] - px[1]) < 40.0)
                    })
                    .collect();
                b.matrices = keep.iter().map(|&i| b.matrices[i]).collect();
                b.colors = keep.iter().map(|&i| b.colors[i]).collect();
                b
            })
            .filter(|b| !b.matrices.is_empty())
            .collect();
        let alone = render_batches(&ctx, WIDTH, HEIGHT, &own, &cam, &lights, clear())
            .expect("render object alone");
        let (mut footprint, mut shown) = (0usize, 0usize);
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
        report(&format!(
            "GPU DECOR: {name} at ({:.1},{:.1}) px: {n} changed pixels near the centre, footprint {footprint}, {shown} of them changed in the frame",
            px[0], px[1]
        ));
        assert!(footprint >= 4, "{name}: empty footprint");
        assert!(
            shown * 2 >= footprint,
            "{name} not visible ({shown} of {footprint} footprint pixels changed)"
        );
    }
}

/// Lit colour candidates of a batch: model and linear albedos.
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
    let mut inst: Vec<[u32; 3]> = b.colors.iter().map(|c| c.map(f32::to_bits)).collect();
    inst.sort_unstable();
    inst.dedup();
    let mut out = Vec::new();
    for v in &verts {
        for c in &inst {
            out.push(
                [0, 1, 2]
                    .map(|k| f64::from(f32::from_bits(v[k])) * f64::from(f32::from_bits(c[k]))),
            );
        }
    }
    out
}

fn view_dir(x: u32, y: u32) -> [f64; 3] {
    let m = camera().matrices(f64::from(WIDTH), f64::from(HEIGHT));
    let nx = (f64::from(x) + 0.5) / f64::from(WIDTH) * 2.0 - 1.0;
    let ny = 1.0 - (f64::from(y) + 0.5) / f64::from(HEIGHT) * 2.0;
    let d = m.ray_from_ndc(nx, ny).direction;
    [-d.x, -d.y, -d.z]
}

#[test]
fn decoration_colours_match_cpu_reference() {
    let Some(ctx) = context_or_skip("colours") else {
        return;
    };
    let w = world();
    let decor = decor_batches(&w.forest, &w.objects, None);
    let lights = SceneLights::web_roblox();
    let (mut checked, mut skipped, mut pixels) = (0usize, 0usize, 0usize);
    for b in &decor {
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
                        let extra: &[f64] = if b.material.flat {
                            &[0.0]
                        } else {
                            &[0.0, 0.03, 0.06, 0.1, 0.15, 0.25, 0.4]
                        };
                        cands.iter().any(|a| {
                            extra.iter().any(|g| {
                                reference::best_over_normals(
                                    RefModel::Standard(
                                        f64::from(metalness),
                                        f64::from(roughness) + g,
                                    ),
                                    *a,
                                    e,
                                    v,
                                    got,
                                ) <= TOLERANCE
                            })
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
                    Shading::EmissiveMap => panic!("{}: a token sign, not decor", b.label),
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
        "GPU DECOR: colours of {checked} opaque batches match the CPU reference ({pixels} pixels); {skipped} transparent/line batches not checked"
    ));
    assert!(checked >= 6);
}

#[test]
fn map_objects_export_all_groups() {
    let w = world();
    let b = map_object_batches(&w.objects);
    for prefix in [
        format!("improvement:{},{}", FARM.0, FARM.1),
        format!("improvement:{},{}", MINE.0, MINE.1),
        format!("improvement:{},{}", ROAD.0, ROAD.1),
        format!("deposit:{},{}", DEPOSIT.0, DEPOSIT.1),
        format!("village:{},{}", VILLAGE.0, VILLAGE.1),
    ] {
        let n = b.iter().filter(|x| x.label.starts_with(&prefix)).count();
        report(&format!("GPU DECOR: {prefix}: {n} batches"));
        assert!(n > 0, "{prefix} exports no batch");
    }
}
