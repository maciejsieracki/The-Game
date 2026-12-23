//! Session map objects under the fog of war offscreen (feature `gpu`,
//! R-CLAUDE-R3D-MGLA-WOJNY-B).
//!
//! The 168 × 120 session fixture with one set of objects per fog band
//! (`tests/fixtures/session_map/objects.rs`) is drawn by
//! `gpu::render_session_world_fogged`. "PRZED" = the MGLA-WOJNY-A frame
//! (terrain only, `render_session_map_fogged`), "PO" = terrain + objects.
//!
//! Checks (pin `07d2fbd72`, see `session_map::objects`):
//! - draw list: objects of the visible band drawn; enemy units / cities /
//!   wonders of the explored band absent; nothing of the unexplored band but
//!   the own unit; forest clumps of the unexplored band at `ZERO_MATRIX`,
//!   explored clumps at `FOG_EXPLORED_BRIGHTNESS`, villages / deposits /
//!   farms of the explored band dimmed (material colour × 0.175);
//! - pixels: the frame changes around visible-band objects and stays
//!   byte-identical around hidden ones;
//! - LOD: `styledDecor = false` drops forest, solids and coast batches;
//! - batch count bounded, deterministic frame.
//!
//! Skip policy as in `gpu_offscreen.rs`.
#![cfg(feature = "gpu")]

#[path = "fixtures/session_map/mod.rs"]
mod fixture;

use std::io::Write as _;
use std::path::PathBuf;
use std::time::Instant;

use civ_renderer::camera::CameraController;
use civ_renderer::gpu::{
    fog_of_war_from_sets, project_to_pixel, render_session_map_fogged, render_session_world_fogged,
    session_object_batches, GpuContext, GpuError, MeshBatch, RgbaImage,
};
use civ_renderer::pick::camera::{far_clip_roblox, PickCamera};
use civ_renderer::pick::hex::{axial_to_world, ClientRect, HexCoord};
use civ_renderer::pick::three::Vec3;
use civ_renderer::session_map::objects::SessionObjects;
use civ_renderer::session_map::{build_session_terrain, session_fog_sets};
use civ_renderer::terrain::{zero_matrix, MapDetailQuality, FOG_EXPLORED_BRIGHTNESS};
use fixture::objects::{external, frame, placements, Band, Kind, Placed};

const WIDTH: u32 = 1280;
const HEIGHT: u32 = 800;
const BACKGROUND: [u8; 4] = [255, 0, 255, 255];

fn report(line: &str) {
    let mut err = std::io::stderr().lock();
    writeln!(err, "{line}").expect("write report to stderr");
}

fn context_or_skip(test: &str) -> Option<GpuContext> {
    match GpuContext::new_headless() {
        Ok(ctx) => {
            report(&format!(
                "SESSION OBJECTS [{test}]: adapter {}",
                ctx.describe()
            ));
            Some(ctx)
        }
        Err(err @ GpuError::NoAdapter(_)) => {
            report(&format!("SKIPPED [{test}]: no GPU adapter ({err})"));
            None
        }
        Err(other) => panic!("SESSION OBJECTS [{test}]: unexpected error (not a skip): {other}"),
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
        .join("gpu_session_objects");
    std::fs::create_dir_all(&target).expect("png dir");
    target.join(name)
}

struct Setup {
    full: fixture::FullMap,
    compact: civ_renderer::session_map::CompactSessionMap,
    placed: Vec<Placed>,
}

fn setup() -> Setup {
    let full = fixture::full_map(fixture::WIDTH, fixture::HEIGHT);
    let compact = fixture::compact(&full).compact;
    let placed = placements(&full);
    Setup {
        full,
        compact,
        placed,
    }
}

fn objects(s: &Setup, fog_active: bool) -> SessionObjects {
    let fog = session_fog_sets(&s.compact, fog_active).expect("fog");
    let mut o = SessionObjects::new(&s.compact).expect("objects");
    o.sync(&frame(&s.full, &s.placed), &external(), &fog)
        .expect("sync");
    o
}

fn has(batches: &[MeshBatch], prefix: &str) -> bool {
    batches.iter().any(|b| b.label.starts_with(prefix))
}

fn first_color(batches: &[MeshBatch], prefix: &str) -> [f32; 3] {
    batches
        .iter()
        .find(|b| b.label.starts_with(prefix))
        .and_then(|b| b.colors.first().copied())
        .expect("batch colour")
}

#[test]
fn draw_list_follows_fog() {
    let s = setup();
    let fog = session_fog_sets(&s.compact, true).expect("fog");
    let fog_off = session_fog_sets(&s.compact, false).expect("fog off");
    let on = session_object_batches(&objects(&s, true), &fog, true);
    let off = session_object_batches(&objects(&s, false), &fog_off, true);

    for p in &s.placed {
        let label = p.label();
        let drawn = has(&on, &label);
        let expected = match (p.kind, p.band) {
            (Kind::Forest, _) => continue,
            (Kind::OwnUnit | Kind::OwnCity, _) => true,
            (Kind::GarrisonEnemy, _) => false,
            (Kind::EnemyUnit | Kind::EnemyCity | Kind::Wonder, b) => b == Band::Visible,
            (Kind::Village | Kind::Deposit | Kind::Farm, b) => b != Band::Unexplored,
        };
        assert_eq!(drawn, expected, "{p:?} drawn");
        if p.kind == Kind::EnemyCity {
            let outline = format!("outline:c{}#", p.id);
            assert_eq!(has(&on, &outline), expected, "outline {p:?}");
        }
        // Dimming of the explored objects (`applyFogDimToObject3D`).
        if matches!(p.kind, Kind::Village | Kind::Deposit | Kind::Farm)
            && p.band != Band::Unexplored
        {
            let a = first_color(&on, &label);
            let b = first_color(&off, &label);
            let k = if p.band == Band::Explored {
                FOG_EXPLORED_BRIGHTNESS
            } else {
                1.0
            };
            for c in 0..3 {
                let want = f64::from(b[c]) * k;
                assert!(
                    (f64::from(a[c]) - want).abs() < 1e-4,
                    "{p:?} colour {a:?} vs {b:?} × {k}"
                );
            }
        }
    }

    // Forest: one instanced batch per layer; per clump brightness.
    let zero = zero_matrix();
    let forest: Vec<&Placed> = s.placed.iter().filter(|p| p.kind == Kind::Forest).collect();
    let o = objects(&s, true);
    let mut seen = 0;
    for layer in o.forests.layers() {
        let label = civ_renderer::gpu::forest_layer_label(layer);
        let Some(batch) = on.iter().find(|b| b.label == label) else {
            continue;
        };
        let base = off
            .iter()
            .find(|b| b.label == label)
            .expect("fog-off layer");
        for (i, h) in layer.hexes.iter().enumerate() {
            let Some(p) = forest.iter().find(|p| HexCoord::new(p.q, p.r) == *h) else {
                continue;
            };
            seen += 1;
            match p.band {
                Band::Unexplored => assert_eq!(batch.matrices[i], zero, "{p:?}"),
                Band::Explored => {
                    let want = f64::from(base.colors[i][0]) * FOG_EXPLORED_BRIGHTNESS;
                    assert!((f64::from(batch.colors[i][0]) - want).abs() < 1e-4, "{p:?}");
                }
                Band::Visible => assert_eq!(batch.colors[i], base.colors[i], "{p:?}"),
            }
        }
    }
    assert_eq!(seen, forest.len(), "every forest hex placed");

    // LOD: no forest without styledDecor.
    let lod = session_object_batches(&o, &fog, false);
    assert!(!lod
        .iter()
        .any(|b| b.label.starts_with("las:") || b.label.starts_with("djungla:")));
}

fn hex_pixel(cam: &PickCamera, q: i32, r: i32) -> Option<[f64; 2]> {
    let (x, z) = axial_to_world(HexCoord { q, r }, 1.0);
    project_to_pixel(Vec3::new(x, 0.0, z), cam, WIDTH, HEIGHT)
}

/// Pixels that differ between `a` and `b` within `radius` of `c`.
fn changed_near(a: &RgbaImage, b: &RgbaImage, c: [f64; 2], radius: i64) -> usize {
    #[allow(clippy::cast_possible_truncation)]
    let (cx, cy) = (c[0] as i64, c[1] as i64);
    let (w, h) = (i64::from(a.width), i64::from(a.height));
    let mut n = 0;
    for y in (cy - radius).max(0)..(cy + radius).min(h) {
        for x in (cx - radius).max(0)..(cx + radius).min(w) {
            let i = usize::try_from((y * w + x) * 4).unwrap();
            if a.data[i..i + 4] != b.data[i..i + 4] {
                n += 1;
            }
        }
    }
    n
}

#[test]
fn session_objects_fog_offscreen() {
    let Some(ctx) = context_or_skip("obiekty+mgla") else {
        return;
    };
    let s = setup();
    let cam = camera();
    let fog = session_fog_sets(&s.compact, true).expect("fog");

    // PRZED: MGLA-WOJNY-A frame (terrain only).
    let mut t0 = build_session_terrain(&s.compact, MapDetailQuality::High).expect("terrain");
    let t = Instant::now();
    let (before, stats_before, _) = render_session_map_fogged(
        &ctx,
        WIDTH,
        HEIGHT,
        &mut t0,
        &fog_of_war_from_sets(&fog, false),
        &cam,
        clear(),
    )
    .expect("render terrain");
    let before_ms = t.elapsed().as_secs_f64() * 1000.0;

    // PO: terrain + objects.
    let t = Instant::now();
    let mut o = objects(&s, true);
    // The pixel checks below isolate the map objects (units, cities,
    // wonders, improvements) against the terrain-only frame; the static
    // desert dunes / oases of the styled terrain (drawn on explored hexes
    // too, dimmed, like the web) are covered by `decor_desert_placement.rs`
    // and web_compare (R-CLAUDE-R3D-DEKOR-PARYTET-20261223).
    o.desert = Default::default();
    let sync_ms = t.elapsed().as_secs_f64() * 1000.0;
    let mut t1 = build_session_terrain(&s.compact, MapDetailQuality::High).expect("terrain");
    let t = Instant::now();
    let (after, stats, show) =
        render_session_world_fogged(&ctx, WIDTH, HEIGHT, &mut t1, &o, &fog, true, &cam, clear())
            .expect("render world");
    let after_ms = t.elapsed().as_secs_f64() * 1000.0;
    let mut t2 = build_session_terrain(&s.compact, MapDetailQuality::High).expect("terrain");
    let (again, _, _) =
        render_session_world_fogged(&ctx, WIDTH, HEIGHT, &mut t2, &o, &fog, true, &cam, clear())
            .expect("render again");
    let mut t3 = build_session_terrain(&s.compact, MapDetailQuality::High).expect("terrain");
    let (lod, stats_lod, _) =
        render_session_world_fogged(&ctx, WIDTH, HEIGHT, &mut t3, &o, &fog, false, &cam, clear())
            .expect("render lod");

    report(&format!(
        "SESSION OBJECTS PRZED (teren+mgla): batches={} instances={} frame={before_ms:.1} ms",
        stats_before.batches, stats_before.instances
    ));
    report(&format!(
        "SESSION OBJECTS PO (teren+mgla+obiekty): batches={} instances={} sync={sync_ms:.1} ms \
         frame={after_ms:.1} ms; LOD styledDecor=false: batches={} \
         (llvmpipe/adapter testu; realne GPU: NIE_ZMIERZONO)",
        stats.batches, stats.instances, stats_lod.batches
    ));
    before
        .save_png(&png_path("session_terrain_fog.png"))
        .expect("png");
    after
        .save_png(&png_path("session_objects_fog.png"))
        .expect("png");
    lod.save_png(&png_path("session_objects_fog_lod2.png"))
        .expect("png");

    assert!(!show);
    assert_eq!(after.data, again.data, "deterministic frame");
    assert!(stats.batches > stats_before.batches, "objects add batches");
    assert!(stats_lod.batches < stats.batches, "LOD drops batches");
    // Object batches: tens per object at most, never one per hex.
    assert!(
        stats.batches - stats_before.batches < 2000,
        "batches {}",
        stats.batches
    );

    let mut vis_changed = 0;
    for p in &s.placed {
        let Some(c) = hex_pixel(&cam, p.q, p.r) else {
            continue;
        };
        let n = changed_near(&before, &after, c, 3);
        let hidden = match (p.kind, p.band) {
            (Kind::OwnUnit | Kind::OwnCity, _) => false,
            (Kind::GarrisonEnemy, _) => true,
            (_, Band::Unexplored) => true,
            (Kind::EnemyUnit | Kind::EnemyCity | Kind::Wonder, Band::Explored) => true,
            _ => false,
        };
        report(&format!(
            "  {:?} {:?} ({},{}): changed px={n}",
            p.band, p.kind, p.q, p.r
        ));
        if hidden {
            assert_eq!(n, 0, "hidden object leaves the frame unchanged {p:?}");
        } else if p.band == Band::Visible {
            vis_changed += usize::from(n > 0);
        }
    }
    assert!(
        vis_changed >= 5,
        "visible-band objects drawn ({vis_changed})"
    );
}
