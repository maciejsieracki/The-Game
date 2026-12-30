//! `render_batches_with_target` (R-CLAUDE-R3D-OKNO-B): the frame stays on the
//! GPU as a texture; reading that texture back gives exactly the bytes of
//! `render_batches_with` (the readback wrapper), and the texture can be
//! sampled and copied (the window presents it without a CPU round trip).
//!
//! Skip policy as in `gpu_offscreen.rs`: no adapter → PASS with an explicit
//! `SKIPPED` line on stderr; any other GPU error fails.
#![cfg(feature = "gpu")]

use std::io::Write as _;

use civ_renderer::gpu::draw::{render_batches_with_target, MESH_TARGET_FORMAT};
use civ_renderer::gpu::{
    read_texture_rgba8, render_batches_with, wgpu, BatchMaterial, BatchTopology, FrameEffects,
    GpuContext, GpuError, MeshBatch, SceneLights,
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
        Err(other) => panic!("GPU RENDER TARGET [{test}]: unexpected error: {other}"),
    }
}

fn scene() -> Vec<MeshBatch> {
    let id = [
        1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0,
    ];
    vec![MeshBatch {
        label: "ground".to_owned(),
        positions: vec![
            -5.0, 0.0, -5.0, -5.0, 0.0, 5.0, 5.0, 0.0, 5.0, 5.0, 0.0, -5.0,
        ],
        vertex_colors: vec![1.0; 12],
        normals: vec![0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0],
        uvs: Vec::new(),
        indices: vec![0, 1, 2, 0, 2, 3],
        topology: BatchTopology::Triangles,
        texture: None,
        matrices: vec![id],
        colors: vec![[0.6, 0.5, 0.3]],
        material: BatchMaterial::lambert_flat(),
        render_order: 0,
        sort_center: None,
        sort_point: None,
        figure_lod: None,
    }]
}

fn camera() -> PickCamera {
    PickCamera {
        target_x: 0.0,
        target_z: 0.0,
        dist: 20.0,
        far: 500.0,
    }
}

#[test]
fn target_texture_equals_the_readback_frame() {
    let Some(ctx) = context_or_skip("target_equals_readback") else {
        return;
    };
    let batches = scene();
    let lights = SceneLights::web_roblox();
    let reference = render_batches_with(
        &ctx,
        WIDTH,
        HEIGHT,
        &batches,
        &camera(),
        &lights,
        CLEAR,
        &FrameEffects::NONE,
    )
    .expect("readback render");
    let texture = render_batches_with_target(
        &ctx,
        WIDTH,
        HEIGHT,
        &batches,
        &camera(),
        &lights,
        CLEAR,
        &FrameEffects::NONE,
    )
    .expect("target render");
    assert_eq!(texture.format(), MESH_TARGET_FORMAT);
    assert_eq!((texture.width(), texture.height()), (WIDTH, HEIGHT));
    let usage = texture.usage();
    assert!(usage.contains(wgpu::TextureUsages::COPY_SRC));
    assert!(usage.contains(wgpu::TextureUsages::TEXTURE_BINDING));
    let back = read_texture_rgba8(&ctx, &texture, WIDTH, HEIGHT).expect("readback");
    assert_eq!(
        back.data, reference.data,
        "texture bytes differ from the readback frame"
    );
    // The scene is not empty: the ground differs from the clear colour.
    let first = &back.data[0..4];
    assert!(back.data.chunks(4).any(|p| p != first), "frame is uniform");
}

#[test]
fn invalid_size_is_rejected_without_a_texture() {
    let Some(ctx) = context_or_skip("invalid_size") else {
        return;
    };
    let err = render_batches_with_target(
        &ctx,
        0,
        HEIGHT,
        &scene(),
        &camera(),
        &SceneLights::web_roblox(),
        CLEAR,
        &FrameEffects::NONE,
    )
    .expect_err("zero width");
    assert!(matches!(err, GpuError::InvalidSize { .. }), "{err}");
}
