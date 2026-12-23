//! Shadow map cache in the quality preset path (feature `gpu`,
//! R-CLAUDE-R3D-CIENIE-CACHE-20261223).
//!
//! Web (pin `07d2fbd72`): `renderer.shadowMap.autoUpdate = false` with
//! `needsUpdate = true` only on a real change: the first render
//! (`scene.ts:1654-1655`), the zoom LOD turning shadows back on
//! (`scene.ts:3249`), a fog diff that touched meshes (`scene.ts:3659`), a new
//! / removed caster (`main.ts:3398`, `:3426`, `:17100`, `:17225`) and every
//! frame of a move animation / gallery (`main.ts:44329`). With
//! `shadowMap.enabled = false` (Low / Medium preset, far zoom) three draws no
//! shadow pass at all. A preset change rebuilds the scene (first render =
//! one pass).
//!
//! The 168 × 120 session fixture is drawn with `QualityEffects` frame effects
//! through the per-device `GpuFrameCache` (window path) and through a
//! `ShadowMapCache` (session path):
//!
//! * N unchanged frames → one pass (the first);
//! * High → Medium (shadows off) → no pass; Medium → High → exactly one;
//! * a caster change → exactly one;
//! * the cached frame is byte-identical to the uncached one;
//! * frame times with a new cache per frame ("PRZED") and one cache ("PO").
//!
//! Skip policy as in `gpu_offscreen.rs`.
#![cfg(feature = "gpu")]

#[path = "fixtures/session_map/mod.rs"]
mod fixture;

use std::io::Write as _;
use std::time::Instant;

use civ_renderer::camera::CameraController;
use civ_renderer::gpu::{
    backdrop_scene_fog, read_texture_rgba8, render_batches_cached,
    render_batches_persistent_target, render_batches_with, session_world_batches, FrameEffects,
    GpuContext, GpuError, GpuFrameCache, MeshBatch, QualityEffects, SceneLights, ShadowMapCache,
};
use civ_renderer::pick::camera::{far_clip_roblox, PickCamera};
use civ_renderer::pick::hex::ClientRect;
use civ_renderer::session_map::objects::SessionObjects;
use civ_renderer::session_map::{build_session_terrain, session_fog_sets, CompactSessionMap};
use civ_renderer::terrain::MapDetailQuality;
use fixture::objects::{external, frame, placements, Placed};

const WIDTH: u32 = 640;
const HEIGHT: u32 = 400;
const CLEAR: [f64; 4] = [1.0, 0.0, 1.0, 1.0];
const FRAMES: usize = 5;

fn report(line: &str) {
    let mut err = std::io::stderr().lock();
    writeln!(err, "{line}").expect("write report to stderr");
}

fn context_or_skip(test: &str) -> Option<GpuContext> {
    match GpuContext::new_headless() {
        Ok(ctx) => {
            report(&format!(
                "SHADOW PRESETS [{test}]: adapter {}",
                ctx.describe()
            ));
            Some(ctx)
        }
        Err(err @ GpuError::NoAdapter(_)) => {
            report(&format!("SKIPPED [{test}]: no GPU adapter ({err})"));
            None
        }
        Err(other) => panic!("SHADOW PRESETS [{test}]: unexpected error (not a skip): {other}"),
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

struct World {
    full: fixture::FullMap,
    compact: CompactSessionMap,
    placed: Vec<Placed>,
}

fn world() -> World {
    let full = fixture::full_map(fixture::WIDTH, fixture::HEIGHT);
    let compact = fixture::compact(&full).compact;
    let placed = placements(&full);
    World {
        full,
        compact,
        placed,
    }
}

/// Batches of the whole map with fog of war on; `drop_objects` removes the
/// placed objects (a caster change).
fn batches(w: &World, drop_objects: bool) -> (Vec<MeshBatch>, bool) {
    let mut terrain = build_session_terrain(&w.compact, MapDetailQuality::High).expect("terrain");
    let fog = session_fog_sets(&w.compact, true).expect("fog");
    let mut objs = SessionObjects::new(&w.compact).expect("objects");
    let placed: &[Placed] = if drop_objects {
        &w.placed[..w.placed.len() / 2]
    } else {
        &w.placed
    };
    objs.sync(&frame(&w.full, placed), &external(), &fog)
        .expect("sync");
    let (b, _, show) = session_world_batches(&mut terrain, &objs, &fog, true);
    (b, show)
}

fn fx(q: &str, show: bool) -> FrameEffects {
    let quality = QualityEffects::from_web_ids(q, "high", fixture::WIDTH, fixture::HEIGHT);
    backdrop_scene_fog(&quality.frame_effects(true, show), show)
}

fn clear(show: bool) -> [f64; 4] {
    if show {
        CLEAR
    } else {
        civ_renderer::gpu::fog_hidden_clear_color()
    }
}

fn persistent(
    ctx: &GpuContext,
    b: &[MeshBatch],
    show: bool,
    effects: &FrameEffects,
    cache: &mut GpuFrameCache,
) -> Vec<u8> {
    let t = render_batches_persistent_target(
        ctx,
        WIDTH,
        HEIGHT,
        b,
        &camera(),
        &SceneLights::web_roblox(),
        clear(show),
        effects,
        cache,
    )
    .expect("persistent");
    read_texture_rgba8(ctx, &t, WIDTH, HEIGHT)
        .expect("readback")
        .data
}

fn ms(t: Instant) -> f64 {
    t.elapsed().as_secs_f64() * 1000.0
}

fn rounded(v: &[f64]) -> Vec<f64> {
    v.iter().map(|x| (x * 10.0).round() / 10.0).collect()
}

#[test]
fn preset_path_shadow_map_cached() {
    let Some(ctx) = context_or_skip("window") else {
        return;
    };
    let w = world();
    let (b, show) = batches(&w, false);
    let high = fx("high", show);
    let medium = fx("medium", show);
    assert!(high.shadow.is_some() && medium.shadow.is_none());

    // Reference: uncached frame (a new shadow map per frame).
    let mut przed = Vec::new();
    let mut reference = Vec::new();
    for _ in 0..FRAMES {
        let t = Instant::now();
        let img = render_batches_with(
            &ctx,
            WIDTH,
            HEIGHT,
            &b,
            &camera(),
            &SceneLights::web_roblox(),
            clear(show),
            &high,
        )
        .expect("uncached");
        przed.push(ms(t));
        reference = img.data;
    }

    // Window path: one GpuFrameCache.
    let mut cache = GpuFrameCache::new();
    let mut po = Vec::new();
    for i in 0..FRAMES {
        let t = Instant::now();
        let img = persistent(&ctx, &b, show, &high, &mut cache);
        po.push(ms(t));
        assert_eq!(img, reference, "cached frame {i} = uncached frame");
        assert_eq!(
            cache.stats().shadow_redrawn,
            i == 0,
            "frame {i} shadow pass"
        );
    }
    assert_eq!(
        cache.shadow_mut().passes(),
        1,
        "{FRAMES} unchanged frames draw one shadow pass"
    );
    report(&format!(
        "SHADOW PRESETS: 168x120 High PRZED (uncached) {:?} ms, PO (GpuFrameCache) {:?} ms",
        rounded(&przed),
        rounded(&po)
    ));

    // High -> Medium: shadows off, no shadow pass (three: shadowMap.enabled = false).
    for _ in 0..FRAMES {
        persistent(&ctx, &b, show, &medium, &mut cache);
    }
    let after_medium = cache.shadow_mut().passes();
    report(&format!(
        "SHADOW PRESETS: passes after High x{FRAMES} + Medium x{FRAMES}: {after_medium}"
    ));
    assert_eq!(after_medium, 1, "Medium (shadows off) draws no shadow pass");
    assert!(!cache.stats().shadow_redrawn);
    assert_eq!(cache.shadow_passes(), after_medium);

    // Medium -> High: exactly one pass, frame = uncached High frame.
    for _ in 0..FRAMES {
        let img = persistent(&ctx, &b, show, &high, &mut cache);
        assert_eq!(img, reference, "High again = uncached High frame");
    }
    assert_eq!(cache.shadow_mut().passes(), 2, "Medium -> High: one pass");

    // Caster change: exactly one pass.
    let (b2, show2) = batches(&w, true);
    for _ in 0..FRAMES {
        persistent(&ctx, &b2, show2, &high, &mut cache);
    }
    assert_eq!(cache.shadow_mut().passes(), 3, "caster change: one pass");

    // Explicit needsUpdate while shadows are off waits for the next shadowed frame.
    cache.shadow_mut().mark_needs_update();
    persistent(&ctx, &b2, show2, &medium, &mut cache);
    assert_eq!(cache.shadow_mut().passes(), 3);
    persistent(&ctx, &b2, show2, &high, &mut cache);
    persistent(&ctx, &b2, show2, &high, &mut cache);
    assert_eq!(cache.shadow_mut().passes(), 4);
    report(&format!(
        "SHADOW PRESETS: passes total {} (expected 4)",
        cache.shadow_mut().passes()
    ));
}

#[test]
fn session_path_quality_switch() {
    let Some(ctx) = context_or_skip("session") else {
        return;
    };
    let w = world();
    let (b, show) = batches(&w, false);
    let mut cache = ShadowMapCache::new();
    let mut frames = Vec::new();
    for q in ["high", "low", "medium", "high"] {
        for _ in 0..FRAMES {
            let img = render_batches_cached(
                &ctx,
                WIDTH,
                HEIGHT,
                &b,
                &camera(),
                &SceneLights::web_roblox(),
                clear(show),
                &fx(q, show),
                &mut cache,
            )
            .expect("cached");
            frames.push((q, img.data));
        }
    }
    report(&format!(
        "SHADOW PRESETS: session High/Low/Medium/High x{FRAMES}: passes {}",
        cache.passes()
    ));
    assert_eq!(cache.passes(), 2, "one pass per switch to High");
    let first = &frames[0].1;
    let last = &frames[frames.len() - 1].1;
    assert_eq!(first, last, "High after a switch = first High frame");
}
