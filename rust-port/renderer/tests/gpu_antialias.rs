//! MSAA of the mesh pass (feature `gpu` only,
//! R-CLAUDE-R3D-ANTYALIASING-20261222): web `WebGLRenderer({ antialias })`
//! (`scene.ts:1625`, `antialias` of `resolveRenderPreset`,
//! `mapRenderStyle.ts:133-151`) ↔ [`GpuContext::set_antialias`].
//!
//! - off (default, web `medium`): every pixel is either the clear colour or
//!   the flat quad colour (hard edges);
//! - on (web `high`): edge pixels get blended colours, interior pixels stay
//!   identical to the single-sampled frame;
//! - adapter without 4× multisampling: `set_antialias(true)` falls back to 1
//!   sample and the frame equals the AA-off frame.
//!
//! Skip policy as in `gpu_offscreen.rs`: no adapter → PASS with `SKIPPED`.
#![cfg(feature = "gpu")]

use std::collections::HashSet;
use std::io::Write as _;

use civ_renderer::gpu::{
    render_batches, BatchMaterial, BatchTopology, FaceSide, GpuContext, GpuError, MeshBatch,
    RgbaImage, SceneLights, MSAA_SAMPLES,
};
use civ_renderer::pick::camera::PickCamera;

const WIDTH: u32 = 160;
const HEIGHT: u32 = 120;
const CLEAR: [f64; 4] = [1.0, 0.0, 1.0, 1.0];

fn report(line: &str) {
    let mut err = std::io::stderr().lock();
    writeln!(err, "{line}").expect("write report to stderr");
}

fn context_or_skip(test: &str) -> Option<GpuContext> {
    match GpuContext::new_headless() {
        Ok(ctx) => {
            report(&format!(
                "GPU ANTIALIAS [{test}]: adapter {} msaa_max={}",
                ctx.describe(),
                ctx.msaa_max
            ));
            Some(ctx)
        }
        Err(err @ GpuError::NoAdapter(_)) => {
            report(&format!("SKIPPED [{test}]: no GPU adapter ({err})"));
            None
        }
        Err(other) => panic!("GPU ANTIALIAS [{test}]: unexpected error: {other}"),
    }
}

/// Unlit-looking flat quad rotated 30° about Y (edges not pixel aligned).
fn quad() -> MeshBatch {
    let h = 4.0f32;
    let (s, c) = (0.5f32, 0.866_025_4f32);
    let m = [
        c, 0.0, -s, 0.0, 0.0, 1.0, 0.0, 0.0, s, 0.0, c, 0.0, 0.0, 0.0, 0.0, 1.0,
    ];
    MeshBatch {
        label: "aa:quad".to_owned(),
        positions: vec![-h, 0.0, -h, -h, 0.0, h, h, 0.0, h, h, 0.0, -h],
        vertex_colors: vec![1.0; 12],
        normals: vec![0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0],
        uvs: Vec::new(),
        indices: vec![0, 1, 2, 0, 2, 3],
        topology: BatchTopology::Triangles,
        texture: None,
        matrices: vec![m],
        colors: vec![[0.2, 0.6, 0.3]],
        material: BatchMaterial {
            side: FaceSide::Double,
            ..BatchMaterial::lambert_flat()
        },
        render_order: 0,
        group_order: 0,
        sort_center: None,
        sort_point: None,
    }
}

fn render(ctx: &GpuContext) -> RgbaImage {
    let cam = PickCamera {
        target_x: 0.0,
        target_z: 0.0,
        dist: 14.0,
        far: 500.0,
    };
    render_batches(
        ctx,
        WIDTH,
        HEIGHT,
        &[quad()],
        &cam,
        &SceneLights::web_roblox(),
        CLEAR,
    )
    .expect("render")
}

fn colours(img: &RgbaImage) -> HashSet<[u8; 4]> {
    img.data
        .as_chunks::<4>()
        .0
        .iter()
        .map(|p| [p[0], p[1], p[2], p[3]])
        .collect()
}

#[test]
fn antialias_off_by_default_hard_edges() {
    let Some(ctx) = context_or_skip("off") else {
        return;
    };
    assert_eq!(ctx.msaa_samples, 1, "web default quality: antialias false");
    let img = render(&ctx);
    let set = colours(&img);
    report(&format!(
        "GPU ANTIALIAS [off]: distinct colours {}",
        set.len()
    ));
    assert_eq!(set.len(), 2, "clear + flat quad only: {set:?}");
}

#[test]
fn antialias_on_blends_edges_keeps_interior() {
    let Some(mut ctx) = context_or_skip("on") else {
        return;
    };
    let off = render(&ctx);
    let samples = ctx.set_antialias(true);
    let on = render(&ctx);
    if ctx.msaa_max < MSAA_SAMPLES {
        report("GPU ANTIALIAS [on]: adapter without MSAA 4x -> fallback 1x (logged)");
        assert_eq!(samples, 1);
        assert_eq!(off.data, on.data, "fallback must render like AA off");
        return;
    }
    assert_eq!(samples, MSAA_SAMPLES);
    let set = colours(&on);
    let changed = off
        .data
        .as_chunks::<4>()
        .0
        .iter()
        .zip(on.data.as_chunks::<4>().0.iter())
        .filter(|(a, b)| a != b)
        .count();
    let total = (WIDTH * HEIGHT) as usize;
    report(&format!(
        "GPU ANTIALIAS [on]: distinct colours {} changed pixels {changed}/{total}",
        set.len()
    ));
    assert!(set.len() > 2, "MSAA must produce blended edge colours");
    assert!(changed > 0, "edges must change");
    assert!(
        changed * 10 < total,
        "only edge pixels change ({changed}/{total})"
    );
    // Switching off again restores the single-sampled frame exactly.
    assert_eq!(ctx.set_antialias(false), 1);
    assert_eq!(render(&ctx).data, off.data);
}

#[test]
fn antialias_fallback_without_adapter_support() {
    let Some(mut ctx) = context_or_skip("fallback") else {
        return;
    };
    let off = render(&ctx);
    // An adapter without 4× multisampling of the mesh formats.
    ctx.msaa_max = 1;
    assert_eq!(ctx.set_antialias(true), 1, "fallback 1x");
    assert_eq!(ctx.msaa_samples, 1);
    assert_eq!(render(&ctx).data, off.data, "fallback renders like AA off");
}
