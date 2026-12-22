//! Shadow map cache on the session map (feature `gpu`,
//! R-CLAUDE-R3D-CIENIE-MGLA-C).
//!
//! The 168 × 120 session fixture with objects is drawn with the web roblox
//! High effects (sun shadow) through `gpu::render_session_world_cached`.
//! "PRZED" = every frame draws the shadow pass (`render_batches_with`, a new
//! cache per frame), "PO" = one [`ShadowMapCache`] kept across frames.
//!
//! Checks: unchanged consecutive frames draw one shadow pass and give the
//! bytes of the uncached frame; a fog change (fog on → off) and a caster
//! change (objects resynced without fog) draw a new pass; the cost of
//! `shadow_scene_key` for the whole map is reported (`SHADOW CACHE` lines).
//!
//! Skip policy as in `gpu_offscreen.rs`.
#![cfg(feature = "gpu")]

#[path = "fixtures/session_map/mod.rs"]
mod fixture;

use std::hash::{Hash as _, Hasher as _};
use std::io::Write as _;
use std::time::Instant;

use civ_renderer::camera::CameraController;
use civ_renderer::gpu::{
    render_batches_with, render_session_world_cached, session_world_batches, shadow_scene_key,
    FrameEffects, GpuContext, GpuError, QualityTier, RgbaImage, SceneLights, ShadowMapCache,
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

fn report(line: &str) {
    let mut err = std::io::stderr().lock();
    writeln!(err, "{line}").expect("write report to stderr");
}

fn context_or_skip(test: &str) -> Option<GpuContext> {
    match GpuContext::new_headless() {
        Ok(ctx) => {
            report(&format!(
                "SHADOW CACHE [{test}]: adapter {}",
                ctx.describe()
            ));
            Some(ctx)
        }
        Err(err @ GpuError::NoAdapter(_)) => {
            report(&format!("SKIPPED [{test}]: no GPU adapter ({err})"));
            None
        }
        Err(other) => panic!("SHADOW CACHE [{test}]: unexpected error (not a skip): {other}"),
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

fn effects() -> FrameEffects {
    FrameEffects::web_roblox(QualityTier::High, fixture::WIDTH, fixture::HEIGHT)
}

struct Setup {
    full: fixture::FullMap,
    compact: CompactSessionMap,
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

fn hash(img: &RgbaImage) -> u64 {
    let mut h = std::collections::hash_map::DefaultHasher::new();
    img.data.hash(&mut h);
    h.finish()
}

fn ms(t: Instant) -> f64 {
    t.elapsed().as_secs_f64() * 1000.0
}

#[test]
fn session_shadow_pass_cached_across_frames() {
    let Some(ctx) = context_or_skip("session") else {
        return;
    };
    let s = setup();
    let mut terrain = build_session_terrain(&s.compact, MapDetailQuality::High).expect("terrain");
    let fog_on = session_fog_sets(&s.compact, true).expect("fog");
    let fog_off = session_fog_sets(&s.compact, false).expect("fog off");
    let objs_on = objects(&s, true);
    let objs_off = objects(&s, false);
    let fx = effects();
    let cam = camera();

    // Cost of the cache key over the whole map.
    let (batches, stats, show) = session_world_batches(&mut terrain, &objs_on, &fog_on, true);
    let t = Instant::now();
    let key = shadow_scene_key(fx.shadow.as_ref(), &batches);
    let key_ms = ms(t);
    let t = Instant::now();
    assert_eq!(key, shadow_scene_key(fx.shadow.as_ref(), &batches));
    let key2_ms = ms(t);
    report(&format!(
        "SHADOW CACHE: map {}x{} hexes {} batches {} instances {} shadow_scene_key {key_ms:.2} ms / {key2_ms:.2} ms",
        fixture::WIDTH,
        fixture::HEIGHT,
        stats.hexes,
        stats.batches,
        stats.instances
    ));

    // PRZED: shadow pass every frame.
    let mut przed = Vec::new();
    let mut uncached = None;
    for _ in 0..3 {
        let t = Instant::now();
        let img = render_batches_with(
            &ctx,
            WIDTH,
            HEIGHT,
            &batches,
            &cam,
            &SceneLights::web_roblox(),
            if show {
                CLEAR
            } else {
                civ_renderer::gpu::fog_hidden_clear_color()
            },
            // `scene.fog = showOceanBackdrop ? sceneFog : null` (`scene.ts:3652`).
            &civ_renderer::gpu::backdrop_scene_fog(&fx, show),
        )
        .expect("uncached");
        przed.push(ms(t));
        uncached = Some(img);
    }
    let uncached = uncached.expect("frame");

    // PO: one cache across frames.
    let mut cache = ShadowMapCache::new();
    let mut po = Vec::new();
    let mut frames = Vec::new();
    for _ in 0..3 {
        let t = Instant::now();
        let (img, _, _) = render_session_world_cached(
            &ctx,
            WIDTH,
            HEIGHT,
            &mut terrain,
            &objs_on,
            &fog_on,
            true,
            &cam,
            CLEAR,
            &fx,
            &mut cache,
        )
        .expect("cached");
        po.push(ms(t));
        frames.push(img);
    }
    assert_eq!(cache.passes(), 1, "unchanged frames draw one shadow pass");
    for f in &frames {
        assert_eq!(f.data, uncached.data, "cached frame = uncached frame");
    }
    report(&format!(
        "SHADOW CACHE: PRZED (pass per frame) {:?} ms hash {:016x}",
        przed.iter().map(|v| v.round()).collect::<Vec<_>>(),
        hash(&uncached)
    ));
    report(&format!(
        "SHADOW CACHE: PO (cache) {:?} ms hash {:016x} passes {}",
        po.iter().map(|v| v.round()).collect::<Vec<_>>(),
        hash(&frames[0]),
        cache.passes()
    ));

    // Fog change: new pass, then cached again.
    let mut terrain_off =
        build_session_terrain(&s.compact, MapDetailQuality::High).expect("terrain");
    let render = |terrain: &mut _, objs, fog, cache: &mut ShadowMapCache| {
        render_session_world_cached(
            &ctx, WIDTH, HEIGHT, terrain, objs, fog, true, &cam, CLEAR, &fx, cache,
        )
        .expect("render")
        .0
    };
    let off1 = render(&mut terrain_off, &objs_off, &fog_off, &mut cache);
    assert_eq!(cache.passes(), 2, "fog / caster change draws a new pass");
    let off2 = render(&mut terrain_off, &objs_off, &fog_off, &mut cache);
    assert_eq!(cache.passes(), 2);
    assert_eq!(off1.data, off2.data);
    assert_ne!(off1.data, frames[0].data, "fog off changes the frame");

    // Caster change only (objects with fog off on the fogged terrain).
    let before = cache.passes();
    render(&mut terrain, &objs_off, &fog_on, &mut cache);
    assert_eq!(cache.passes(), before + 1, "object change draws a new pass");

    // Explicit invalidation.
    cache.mark_needs_update();
    render(&mut terrain, &objs_off, &fog_on, &mut cache);
    assert_eq!(cache.passes(), before + 2);
    report(&format!(
        "SHADOW CACHE: passes {} after 9 frames",
        cache.passes()
    ));
}
