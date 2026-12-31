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
use std::sync::Arc;

use civ_renderer::gpu::draw::render_batches_with_target;
use civ_renderer::gpu::effects::QualityTier;
use civ_renderer::gpu::{
    geometry_bounds_center, read_texture_rgba8, render_batches_cached,
    render_batches_persistent_target, render_batches_with, BatchMaterial, BatchTopology,
    FrameEffects, GpuContext, GpuError, GpuFrameCache, MeshBatch, SceneLights, ShadowMapCache,
};
use civ_renderer::pick::camera::PickCamera;
use civ_renderer::scene::FigureLod;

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
        sort_point: None,
        figure_lod: None,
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

/// Transparent tint with two instances at heights `y` and `y + 1`.
fn tint(label: &str, y: f32, color: [f32; 3]) -> MeshBatch {
    let mut b = quad(label, 0.0, y, 3.0, color);
    let mut second = b.matrices[0];
    second[12] += 2.0;
    second[13] += 1.0;
    b.matrices.push(second);
    b.colors.push(color);
    b.material.transparent = true;
    b.material.opacity = 0.5;
    b.material.depth_write = false;
    b.sort_center = geometry_bounds_center(&b.positions);
    b
}

/// R-CLAUDE-R3D-D1-SFERA-INSTANCJI-CACHE-20261223: three r169 computes
/// `InstancedMesh.boundingSphere` once per mesh, not once per frame.
#[test]
fn instance_spheres_are_computed_once_per_content() {
    let Some(ctx) = context_or_skip("instance_spheres") else {
        return;
    };
    let fx = FrameEffects::NONE;
    let mut batches = scene();
    batches.push(tint("low", 1.0, [0.9, 0.1, 0.1]));
    batches.push(tint("high", 3.0, [0.1, 0.1, 0.9]));
    let mut cache = GpuFrameCache::new();
    // The session path keeps its state in a `ShadowMapCache`.
    let mut session = ShadowMapCache::new();
    let mut frame = |batches: &[MeshBatch], computed: usize, what: &str| {
        let got = cached(&ctx, batches, &fx, &mut cache);
        let image = render_batches_cached(
            &ctx,
            WIDTH,
            HEIGHT,
            batches,
            &camera(),
            &SceneLights::web_roblox(),
            CLEAR,
            &fx,
            &mut session,
        )
        .expect("session frame");
        assert_eq!(image.data, got, "{what}: session frame");
        assert_eq!(session.instance_spheres(), computed, "{what}: session");
        assert_eq!(got, uncached(&ctx, batches, &fx), "{what}: same frame");
        assert_eq!(cache.stats().instance_spheres, computed, "{what}");
        got
    };
    let first = frame(&batches, 2, "first frame");
    for _ in 0..3 {
        assert_eq!(frame(&batches, 0, "unchanged"), first);
    }
    // A new colour uploads the batch but keeps its sphere.
    batches[2].colors = vec![[0.1, 0.9, 0.1]; 2];
    let recolored = frame(&batches, 0, "colour");
    assert_ne!(recolored, first);
    // Moved instances: that batch only, and the draw order follows (the
    // green tint is now above the blue one).
    for m in &mut batches[2].matrices {
        m[13] += 5.0;
    }
    assert_ne!(frame(&batches, 1, "moved instances"), recolored);
    frame(&batches, 0, "after the move");
    // New geometry.
    for p in &mut batches[3].positions {
        *p *= 0.5;
    }
    frame(&batches, 1, "new geometry");
    frame(&batches, 0, "after the new geometry");
}

/// A figure with a far version (`lodMesh` of `kamien-roblox-g1.ts`) on the
/// window path: at both camera distances the cached frame equals
/// `render_batches_with`, and it shows the far version only while the figure
/// is small on screen.
#[test]
fn cached_frames_draw_the_far_version_of_a_small_figure() {
    let Some(ctx) = context_or_skip("figure_lod") else {
        return;
    };
    let full = quad("figure", 0.0, 0.0, 5.0, [0.6, 0.5, 0.3]);
    // The far version keeps one of the two triangles.
    let mut far = full.clone();
    far.indices = vec![0, 1, 2];
    let mut figure = full.clone();
    // 64 px tall target, fov 50 deg: the figure is 105 px at a distance of
    // about 19.6.
    figure.figure_lod = Some(FigureLod {
        far: Arc::new(far.indices.clone()),
        height: 30.0,
    });
    let image = |batch: &MeshBatch, dist: f64| {
        render_batches_with(
            &ctx,
            WIDTH,
            HEIGHT,
            std::slice::from_ref(batch),
            &PickCamera { dist, ..camera() },
            &SceneLights::web_roblox(),
            CLEAR,
            &FrameEffects::NONE,
        )
        .expect("uncached frame")
        .data
    };
    let mut cache = GpuFrameCache::new();
    // Near, far and near again with one cache: a change of version uploads the
    // index buffer again.
    for (dist, version, other) in [
        (12.0, &full, &far),
        (30.0, &far, &full),
        (12.0, &full, &far),
    ] {
        let expected = image(version, dist);
        assert_ne!(expected, image(other, dist), "{dist}: the versions differ");
        assert_eq!(image(&figure, dist), expected, "{dist}: uncached");
        for uploads in [1, 0] {
            let t = render_batches_persistent_target(
                &ctx,
                WIDTH,
                HEIGHT,
                std::slice::from_ref(&figure),
                &PickCamera { dist, ..camera() },
                &SceneLights::web_roblox(),
                CLEAR,
                &FrameEffects::NONE,
                &mut cache,
            )
            .expect("cached frame");
            let got = read_texture_rgba8(&ctx, &t, WIDTH, HEIGHT).expect("readback");
            assert_eq!(got.data, expected, "{dist}: window path");
            assert_eq!(cache.stats().uploads, uploads, "{dist}");
        }
    }
}
