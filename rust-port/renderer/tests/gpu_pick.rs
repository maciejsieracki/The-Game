//! Picking on the GPU frame (R-CLAUDE-R3D-ETYKIETY-B), `gpu::pick`.
//!
//! Fixture: a flat 10 × 8 map (sea border, meadow / plain inside), two
//! cities (hex (3, 3) with a unit on it, hex (6, 4) without) and three
//! units, drawn by `gpu::render_world` with the camera of
//! `CameraController::for_world_map`.
//!
//! Checks:
//! - unit: near the projected token origin there is a pixel picked as that
//!   unit (web: units first), and the GPU frame there differs from the
//!   terrain-only frame (the token is drawn at the picked pixel);
//! - city: the centre of the city hex without a unit is picked as `City`,
//!   the city hex with a unit as `Unit` (unit > city > hex);
//! - hex: the projected top centre of every inner hex is picked as that hex
//!   and the GPU frame there is terrain (not the clear colour);
//! - consistency with the CPU inverse projection (MAPA-KLIK-A,
//!   `pick::pixel_to_hex` / `pick::pick_map_target`): on a 6 × 5 grid of
//!   pixels (30 points) `gpu::pick` returns the same hex, and
//!   `project_to_pixel` agrees with the GPU view-projection
//!   (`camera_view_proj_wgpu`) to 1e-3 px;
//! - empty background: a pixel whose ray lands outside the map is
//!   `Background`;
//! - stat plates: `unit_plate_batches` gives 4 batches per token and
//!   changes the frame;
//! - determinism: picks are pure functions (same answer twice).
//!
//! Only the rendering checks need an adapter (no adapter → `SKIPPED` line,
//! PASS); the pick checks run whenever the `gpu` feature is on.
#![cfg(feature = "gpu")]

use civ_renderer::camera::CameraController;
use civ_renderer::map_units::MapUnitRenderer;
use civ_renderer::pick::camera::{far_clip_roblox, PickCamera};
use civ_renderer::pick::hex::{axial_to_world, ClientRect, HexCoord, HEX_R};
use civ_renderer::pick::terrain::{
    build_terrain_pick_scene, MapHex, Terrain, TerrainPickScene, TerrainSceneOptions,
};
use civ_renderer::pick::three::Vec3;
use civ_renderer::pick::{pick_map_target, pixel_to_hex, UnitPickModel};
use civ_view_model as vm;

use civ_renderer::gpu::{pick, project_to_pixel, GpuPick, PickTargets};

const MAP_W: i32 = 10;
const MAP_H: i32 = 8;
const SEED: i32 = 42;
const WIDTH: u32 = 640;
const HEIGHT: u32 = 480;
const CITY_HEXES: [HexCoord; 2] = [HexCoord { q: 3, r: 3 }, HexCoord { q: 6, r: 4 }];
const UNITS: [(u64, u64, (i32, i32)); 3] = [(1, 0, (2, 4)), (2, 1, (5, 2)), (3, 0, (3, 3))];

fn terrain_at(q: i32, r: i32) -> Terrain {
    let edge = q.min(r).min(MAP_W - 1 - q).min(MAP_H - 1 - r);
    if edge == 0 {
        Terrain::Morze
    } else if (q + r) % 2 == 0 {
        Terrain::Laka
    } else {
        Terrain::Rownina
    }
}

fn hexes() -> Vec<(HexCoord, Terrain)> {
    let mut out = Vec::new();
    for r in 0..MAP_H {
        for q in 0..MAP_W {
            out.push((HexCoord::new(q, r), terrain_at(q, r)));
        }
    }
    out
}

fn pick_scene() -> TerrainPickScene {
    let map: Vec<MapHex> = hexes()
        .into_iter()
        .map(|(coord, terrain)| MapHex {
            coord,
            terrain,
            prism_hidden: false,
            solid_hidden: false,
            terraces: false,
        })
        .collect();
    build_terrain_pick_scene(
        &map,
        None,
        TerrainSceneOptions {
            seed: SEED,
            solids_visible: false,
        },
    )
}

fn rect() -> ClientRect {
    ClientRect {
        left: 0.0,
        top: 0.0,
        width: f64::from(WIDTH),
        height: f64::from(HEIGHT),
    }
}

fn camera() -> PickCamera {
    let (w, h) = (MAP_W.unsigned_abs(), MAP_H.unsigned_abs());
    CameraController::for_world_map(w, h, rect()).pick_camera(far_clip_roblox(w, h))
}

fn unit_dto(id: u64, owner: u64, hex: (i32, i32)) -> vm::UnitViewDto {
    vm::UnitViewDto {
        id: vm::UnitId::try_new(id).unwrap(),
        owner_id: vm::OwnerRef::Player(vm::PlayerId::try_new(owner).unwrap()),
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

fn unit_renderer() -> MapUnitRenderer {
    let mut units = MapUnitRenderer::new(hexes());
    units.set_city_hex_keys(CITY_HEXES.into_iter().collect());
    let dtos: Vec<vm::UnitViewDto> = UNITS
        .iter()
        .map(|&(id, owner, hex)| unit_dto(id, owner, hex))
        .collect();
    units.sync(&dtos, None).expect("unit models");
    units
}

/// Top centre of a hex (world).
fn hex_top(scene: &TerrainPickScene, h: HexCoord) -> Vec3 {
    let (x, z) = axial_to_world(h, HEX_R);
    Vec3::new(x, scene.top_y_at(h), z)
}

fn targets<'a>(units: &'a [UnitPickModel], scene: &'a TerrainPickScene) -> PickTargets<'a> {
    PickTargets {
        units,
        city_hexes: &CITY_HEXES,
        terrain: scene,
    }
}

fn px(p: [f64; 2]) -> (u32, u32) {
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    (p[0].floor() as u32, p[1].floor() as u32)
}

/// A pixel near the projected token origin whose pick is that unit.
fn unit_pixel(
    cam: &PickCamera,
    t: &PickTargets<'_>,
    index: usize,
    origin: Vec3,
) -> Option<(u32, u32)> {
    let base = project_to_pixel(
        Vec3::new(origin.x, origin.y + 0.3, origin.z),
        cam,
        WIDTH,
        HEIGHT,
    )?;
    let (bx, by) = px(base);
    for d in 0i32..12 {
        for dy in -d..=d {
            for dx in -d..=d {
                let (x, y) = (bx.checked_add_signed(dx)?, by.checked_add_signed(dy)?);
                let p = pick(
                    [f64::from(x) + 0.5, f64::from(y) + 0.5],
                    cam,
                    WIDTH,
                    HEIGHT,
                    t,
                );
                if matches!(p, GpuPick::Unit { index: i, .. } if i == index) {
                    return Some((x, y));
                }
            }
        }
    }
    None
}

#[test]
fn pick_classes_and_cpu_consistency() {
    let cam = camera();
    let scene = pick_scene();
    let units = unit_renderer();
    let models = units.pick_models();
    assert_eq!(models.len(), UNITS.len());
    let t = targets(&models, &scene);

    // Units: every token pickable, with its hex.
    let tokens: Vec<_> = units.tokens().collect();
    for (i, m) in models.iter().enumerate() {
        let tok = tokens.iter().find(|k| k.id == m.id).expect("token");
        let (x, y, z) = tok.position();
        let (sx, sy) = unit_pixel(&cam, &t, i, Vec3::new(x, y, z)).expect("unit pixel");
        let p = pick(
            [f64::from(sx) + 0.5, f64::from(sy) + 0.5],
            &cam,
            WIDTH,
            HEIGHT,
            &t,
        );
        assert_eq!(p.hex(), Some(m.hex), "unit {} hex", m.id);
    }

    // City without a unit → City; city with a unit → Unit.
    let c1 = project_to_pixel(hex_top(&scene, CITY_HEXES[1]), &cam, WIDTH, HEIGHT).unwrap();
    assert_eq!(
        pick(c1, &cam, WIDTH, HEIGHT, &t),
        GpuPick::City {
            index: 1,
            hex: CITY_HEXES[1]
        }
    );
    let c0 = project_to_pixel(
        Vec3::new(
            hex_top(&scene, CITY_HEXES[0]).x,
            hex_top(&scene, CITY_HEXES[0]).y + 0.3,
            hex_top(&scene, CITY_HEXES[0]).z,
        ),
        &cam,
        WIDTH,
        HEIGHT,
    )
    .unwrap();
    assert!(
        matches!(pick(c0, &cam, WIDTH, HEIGHT, &t), GpuPick::Unit { hex, .. } if hex == CITY_HEXES[0]),
        "unit on the city wins"
    );

    // Hexes: the projected top centre of every inner hex without a unit /
    // city picks that hex.
    let occupied: Vec<HexCoord> = UNITS
        .iter()
        .map(|u| HexCoord::new(u.2 .0, u.2 .1))
        .chain(CITY_HEXES)
        .collect();
    let mut checked = 0;
    for (h, _) in hexes() {
        if occupied.contains(&h) {
            continue;
        }
        let Some(p) = project_to_pixel(hex_top(&scene, h), &cam, WIDTH, HEIGHT) else {
            continue;
        };
        if p[0] < 0.0 || p[1] < 0.0 || p[0] >= f64::from(WIDTH) || p[1] >= f64::from(HEIGHT) {
            continue;
        }
        let got = pick(p, &cam, WIDTH, HEIGHT, &t);
        assert!(
            matches!(got, GpuPick::Hex(hp) if hp.hex == h),
            "hex {h:?}: {got:?}"
        );
        checked += 1;
    }
    assert!(checked >= 20, "only {checked} hex centres on screen");

    // CPU inverse projection (MAPA-KLIK-A): same hex on a 6 × 5 pixel grid.
    let m = cam.matrices(f64::from(WIDTH), f64::from(HEIGHT));
    let mut agree = 0;
    for gy in 0..5u32 {
        for gx in 0..6u32 {
            let x = (f64::from(gx) + 0.5) * f64::from(WIDTH) / 6.0;
            let y = (f64::from(gy) + 0.5) * f64::from(HEIGHT) / 5.0;
            let gpu = pick([x, y], &cam, WIDTH, HEIGHT, &t);
            let cpu = pick_map_target(&m, &rect(), x, y, &models, &scene).expect("cpu pick");
            match gpu {
                GpuPick::Background => {
                    assert_eq!(scene.top_y_at(cpu.hex()), 0.0, "background on the map");
                }
                other => assert_eq!(other.hex(), Some(cpu.hex()), "pixel ({x}, {y})"),
            }
            if !matches!(gpu, GpuPick::Unit { .. }) {
                let terr = pixel_to_hex(&m, &rect(), x, y, &scene).expect("pixel_to_hex");
                if gpu != GpuPick::Background {
                    assert_eq!(gpu.hex(), Some(terr.hex));
                }
            }
            // Determinism.
            assert_eq!(gpu, pick([x, y], &cam, WIDTH, HEIGHT, &t));
            agree += 1;
        }
    }
    assert_eq!(agree, 30);

    // projection == GPU view-projection.
    let vp = civ_renderer::gpu::camera_view_proj_wgpu(&cam, WIDTH, HEIGHT);
    for (h, _) in hexes().into_iter().step_by(7) {
        let w = hex_top(&scene, h);
        let Some(p) = project_to_pixel(w, &cam, WIDTH, HEIGHT) else {
            continue;
        };
        let c: Vec<f64> = (0..4)
            .map(|row| {
                f64::from(vp[row]) * w.x
                    + f64::from(vp[4 + row]) * w.y
                    + f64::from(vp[8 + row]) * w.z
                    + f64::from(vp[12 + row])
            })
            .collect();
        let gx = (c[0] / c[3] + 1.0) * 0.5 * f64::from(WIDTH);
        let gy = (1.0 - c[1] / c[3]) * 0.5 * f64::from(HEIGHT);
        assert!(
            (gx - p[0]).abs() < 1e-3 && (gy - p[1]).abs() < 1e-3,
            "{h:?}"
        );
    }

    // Background: a ray landing far outside the map.
    let off = project_to_pixel(hex_top(&scene, HexCoord::new(-4, -3)), &cam, WIDTH, HEIGHT);
    let off = off.unwrap_or([1.0, 1.0]);
    assert_eq!(pick(off, &cam, WIDTH, HEIGHT, &t), GpuPick::Background);
    // Empty client rect → no ray → background.
    assert_eq!(pick([0.0, 0.0], &cam, 0, 0, &t), GpuPick::Background);
}

#[test]
fn picked_pixels_match_the_gpu_frame() {
    use civ_renderer::gpu::{render_world, unit_batches, GpuContext, GpuError};
    use civ_renderer::terrain::{build_terrain, MapDetailQuality, TerrainHex, TerrainInput};
    use std::io::Write as _;

    let ctx = match GpuContext::new_headless() {
        Ok(c) => c,
        Err(e @ GpuError::NoAdapter(_)) => {
            writeln!(
                std::io::stderr(),
                "SKIPPED [gpu-pick]: no GPU adapter ({e})"
            )
            .unwrap();
            return;
        }
        Err(e) => panic!("GPU PICK: unexpected error (not a skip): {e}"),
    };
    let cam = camera();
    let scene = pick_scene();
    let units = unit_renderer();
    let models = units.pick_models();
    let t = targets(&models, &scene);
    let thexes: Vec<TerrainHex> = hexes()
        .into_iter()
        .map(|(coord, terrain)| TerrainHex {
            coord,
            terrain,
            terraces: false,
        })
        .collect();
    let terrain = build_terrain(&TerrainInput {
        seed: SEED,
        width: MAP_W.unsigned_abs(),
        height: MAP_H.unsigned_abs(),
        hexes: &thexes,
        rivers: &[],
        detail: MapDetailQuality::High,
    });
    let clear = [1.0, 0.0, 1.0, 1.0];
    let bare = render_world(&ctx, WIDTH, HEIGHT, &terrain, &[], &cam, clear).expect("terrain");
    let full = render_world(
        &ctx,
        WIDTH,
        HEIGHT,
        &terrain,
        &unit_batches(&units),
        &cam,
        clear,
    )
    .expect("units");

    // Stat plates of every token: background, movement, HP, divider.
    let plates = civ_renderer::gpu::unit_plate_batches(&units);
    assert_eq!(plates.len(), UNITS.len() * 4, "plate batches");
    let mut all = unit_batches(&units);
    all.extend(plates);
    let with_plates =
        render_world(&ctx, WIDTH, HEIGHT, &terrain, &all, &cam, clear).expect("plates");
    assert_ne!(with_plates.data, full.data, "plates not drawn");

    let tokens: Vec<_> = units.tokens().collect();
    for (i, m) in models.iter().enumerate() {
        let tok = tokens.iter().find(|k| k.id == m.id).expect("token");
        let (x, y, z) = tok.position();
        let (sx, sy) = unit_pixel(&cam, &t, i, Vec3::new(x, y, z)).expect("unit pixel");
        // The token is drawn around the picked pixel (3 × 3 neighbourhood:
        // the rasteriser and the exact ray test may differ on an edge).
        let drawn = (-1i32..=1).any(|dy| {
            (-1i32..=1).any(|dx| {
                let (x, y) = (sx.saturating_add_signed(dx), sy.saturating_add_signed(dy));
                full.pixel(x, y) != bare.pixel(x, y)
            })
        });
        assert!(drawn, "unit {} not drawn at its picked pixel", m.id);
    }
    for (h, _) in hexes() {
        let Some(p) = project_to_pixel(hex_top(&scene, h), &cam, WIDTH, HEIGHT) else {
            continue;
        };
        let (x, y) = px(p);
        if x >= WIDTH || y >= HEIGHT {
            continue;
        }
        if let GpuPick::Hex(_) | GpuPick::City { .. } = pick(p, &cam, WIDTH, HEIGHT, &t) {
            assert_ne!(
                bare.pixel(x, y),
                Some([255, 0, 255, 255]),
                "hex {h:?}: clear colour under a picked hex"
            );
        }
    }
}
