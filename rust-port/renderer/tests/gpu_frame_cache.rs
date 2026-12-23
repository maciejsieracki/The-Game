//! `render_batches_persistent_target` (R-CLAUDE-R3D-WYDAJNOSC-DUZA-MAPA-20261222):
//! the GPU state of the mesh pass is kept between frames in a
//! `GpuFrameCache`. The frame is byte-identical to the uncached
//! `render_batches_with_target`; unchanged batches are not uploaded again and
//! buffers of batches missing from a frame are freed.
//!
//! Skip policy as in `gpu_offscreen.rs`: no adapter -> PASS with an explicit
//! `SKIPPED` line on stderr; any other GPU error fails.
#![cfg(feature = "gpu")]

use std::io::Write as _;

use civ_renderer::gpu::draw::render_batches_with_target;
use civ_renderer::gpu::effects::QualityTier;
use civ_renderer::gpu::{
    read_texture_rgba8, render_batches_persistent_target, BatchMaterial, BatchTopology,
    FrameEffects, GpuContext, GpuError, GpuFrameCache, MeshBatch, SceneLights,
};
use civ_renderer::pick::camera::PickCamera;

const WIDTH: u32 = 96;
const HEIGHT: u32 = 64;
const CLEAR: [f64; 4] = [0.2, 0.1, 0.4, 1.0];

fn context_or_skip(test: &str) -> Option<GpuContext> {
    match GpuContext::new_headless() {
        Ok(ctx) => Some(ctx),
        Err(err @ GpuError::NoAdapter(_)) => {
            let _ = writeln!(
                std::io::stderr(),
                "SKIPPED [{test}]: no GPU adapter ({err})"
            );
            None
        }
        Err(other) => panic!("GPU FRAME CACHE [{test}]: unexpected error: {other}"),
    }
}

fn quad(label: &str, x: f32, y: f32, size: f32, color: [f32; 3]) -> MeshBatch {
    let m = [
        1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, x, y, 0.0, 1.0,
    ];
    MeshBatch {
        label: label.to_owned(),
        positions: vec![
            -size, 0.0, -size, -size, 0.0, size, size, 0.0, size, size, 0.0, -size,
        ],
        vertex_colors: vec![1.0; 12],
        normals: vec![0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0],
        uvs: Vec::new(),
        indices: vec![0, 1, 2, 0, 2, 3],
        topology: BatchTopology::Triangles,
        texture: None,
        matrices: vec![m],
        colors: vec![color],
        material: BatchMaterial::lambert_flat(),
        render_order: 0,
        sort_center: None,
    }
}

fn scene() -> Vec<MeshBatch> {
    vec![
        quad("ground", 0.0, 0.0, 6.0, [0.6, 0.5, 0.3]),
        quad("block", 1.0, 1.0, 1.5, [0.2, 0.7, 0.3]),
    ]
}

fn camera() -> PickCamera {
    PickCamera {
        target_x: 0.0,
        target_z: 0.0,
        dist: 20.0,
        far: 500.0,
    }
}

fn uncached(ctx: &GpuContext, batches: &[MeshBatch], fx: &FrameEffects) -> Vec<u8> {
    let t = render_batches_with_target(
        ctx,
        WIDTH,
        HEIGHT,
        batches,
        &camera(),
        &SceneLights::web_roblox(),
        CLEAR,
        fx,
    )
    .expect("uncached frame");
    read_texture_rgba8(ctx, &t, WIDTH, HEIGHT)
        .expect("readback")
        .data
}

fn cached(
    ctx: &GpuContext,
    batches: &[MeshBatch],
    fx: &FrameEffects,
    cache: &mut GpuFrameCache,
) -> Vec<u8> {
    let t = render_batches_persistent_target(
        ctx,
        WIDTH,
        HEIGHT,
        batches,
        &camera(),
        &SceneLights::web_roblox(),
        CLEAR,
        fx,
        cache,
    )
    .expect("cached frame");
    read_texture_rgba8(ctx, &t, WIDTH, HEIGHT)
        .expect("readback")
        .data
}

#[test]
fn cached_frames_equal_uncached_and_reuse_buffers() {
    let Some(mut ctx) = context_or_skip("frame_cache") else {
        return;
    };
    let mut batches = scene();
    let effects = [
        FrameEffects::NONE,
        FrameEffects::web_roblox(QualityTier::High, 24, 16),
    ];
    for msaa in [false, true] {
        ctx.set_antialias(msaa);
        for fx in &effects {
            let mut cache = GpuFrameCache::new();
            let reference = uncached(&ctx, &batches, fx);
            assert_eq!(cached(&ctx, &batches, fx, &mut cache), reference, "frame 1");
            assert_eq!(cache.stats().uploads, 2);
            assert_eq!(cache.stats().draws, 2);
            // Same content: nothing uploaded, same bytes.
            assert_eq!(cached(&ctx, &batches, fx, &mut cache), reference, "frame 2");
            assert_eq!(cache.stats().uploads, 0);
            assert_eq!(cache.stats().reused, 2);

            // One batch changes: only it is uploaded; the old buffers go.
            batches[1].colors[0] = [0.9, 0.1, 0.1];
            let changed = uncached(&ctx, &batches, fx);
            assert_ne!(changed, reference, "the change is visible");
            assert_eq!(cached(&ctx, &batches, fx, &mut cache), changed, "frame 3");
            assert_eq!(cache.stats().uploads, 1);
            assert_eq!(cache.stats().reused, 1);
            assert_eq!(cache.meshes(), 2, "stale buffers freed");
            batches = scene();
        }
    }
}
