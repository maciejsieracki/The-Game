//! Offscreen GPU chain CPU → pixels (feature `gpu` only,
//! R-CLAUDE-R3D-OFFSCREEN-A).
//!
//! Renders a known scene (background + one ground quad under the map camera)
//! into an offscreen texture, reads it back, checks pixels and writes a PNG to
//! `<CARGO_TARGET_DIR>/gpu_offscreen/`.
//!
//! Skip policy (runtime detection, no `#[ignore]`): when no adapter exists
//! (`GpuError::NoAdapter`), each test PASSES after writing an explicit
//! `SKIPPED: no GPU adapter` line to the real stderr. Any other GPU error
//! FAILS the test, so a misconfiguration is never reported as a skip.
#![cfg(feature = "gpu")]

use std::io::Write as _;
use std::path::PathBuf;

use civ_renderer::gpu::{render_ground_quad, GpuContext, GpuError, GroundQuadScene, RgbaImage};
use civ_renderer::pick::camera::PickCamera;

const WIDTH: u32 = 160;
const HEIGHT: u32 = 120;
const BACKGROUND: [u8; 4] = [26, 51, 77, 255];
const QUAD: [u8; 4] = [230, 128, 26, 255];

/// Write one report line to the real stderr, bypassing libtest capture.
fn report(line: &str) {
    let mut err = std::io::stderr().lock();
    writeln!(err, "{line}").expect("write report to stderr");
}

/// Headless context, or `None` (with a SKIPPED report) when no adapter exists.
fn context_or_skip(test: &str) -> Option<GpuContext> {
    match GpuContext::new_headless() {
        Ok(ctx) => {
            report(&format!(
                "GPU OFFSCREEN [{test}]: adapter {}",
                ctx.describe()
            ));
            Some(ctx)
        }
        Err(err @ GpuError::NoAdapter(_)) => {
            report(&format!("SKIPPED [{test}]: no GPU adapter ({err})"));
            None
        }
        Err(other) => panic!("GPU OFFSCREEN [{test}]: unexpected error (not a skip): {other}"),
    }
}

fn unit(c: [u8; 4]) -> [f64; 4] {
    c.map(|v| f64::from(v) / 255.0)
}

fn scene(quad_x: f64, quad_z: f64) -> GroundQuadScene {
    GroundQuadScene {
        camera: PickCamera {
            target_x: 0.0,
            target_z: 0.0,
            dist: 20.0,
            far: 1000.0,
        },
        quad_center_x: quad_x,
        quad_center_z: quad_z,
        quad_half_size: 4.0,
        quad_color: unit(QUAD),
        clear_color: unit(BACKGROUND),
    }
}

fn png_path(name: &str) -> PathBuf {
    let target = std::env::var_os("CARGO_TARGET_DIR")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("target"));
    target.join("gpu_offscreen").join(name)
}

fn assert_px(img: &RgbaImage, x: u32, y: u32, want: [u8; 4], what: &str) {
    let got = img.pixel(x, y).expect("pixel inside image");
    let close = got.iter().zip(want).all(|(&g, w)| g.abs_diff(w) <= 1);
    assert!(
        close,
        "{what}: pixel ({x},{y}) = {got:?}, expected {want:?} (±1)"
    );
}

#[test]
fn offscreen_ground_quad_center_and_background_corners() {
    let Some(ctx) = context_or_skip("quad") else {
        return;
    };
    let img = render_ground_quad(&ctx, WIDTH, HEIGHT, &scene(0.0, 0.0)).expect("render");
    assert_eq!((img.width, img.height), (WIDTH, HEIGHT));
    assert_eq!(img.data.len(), (WIDTH * HEIGHT * 4) as usize);

    // The camera looks at the target (0, 0): the quad centre projects to the
    // middle of the image.
    assert_px(&img, WIDTH / 2, HEIGHT / 2, QUAD, "centre");
    for (x, y) in [
        (0, 0),
        (WIDTH - 1, 0),
        (0, HEIGHT - 1),
        (WIDTH - 1, HEIGHT - 1),
    ] {
        assert_px(&img, x, y, BACKGROUND, "corner");
    }
    let quad_px = img.data.chunks(4).filter(|p| p[..3] == QUAD[..3]).count();
    assert!(
        quad_px > 100 && quad_px < (WIDTH * HEIGHT) as usize / 2,
        "quad covers {quad_px} pixels (expected a visible part of the frame)"
    );

    let path = png_path("ground_quad_center.png");
    img.save_png(&path).expect("save png");
    let bytes = std::fs::read(&path).expect("read png back");
    assert_eq!(&bytes[..8], b"\x89PNG\r\n\x1a\n", "PNG signature");
    report(&format!(
        "GPU OFFSCREEN [quad]: wrote {} ({} bytes, quad pixels {quad_px})",
        path.display(),
        bytes.len()
    ));
}

#[test]
fn offscreen_camera_uniform_moves_the_quad_out_of_view() {
    let Some(ctx) = context_or_skip("camera") else {
        return;
    };
    // Same quad far outside the frustum: only background remains, so the
    // camera uniform really drives the vertex positions.
    let img = render_ground_quad(&ctx, WIDTH, HEIGHT, &scene(500.0, 500.0)).expect("render");
    assert!(
        img.data.chunks(4).all(|p| p == BACKGROUND),
        "quad outside the view must leave only the background"
    );
    // Quad shifted to +x lands in the right half of the image.
    let img = render_ground_quad(&ctx, WIDTH, HEIGHT, &scene(6.0, 0.0)).expect("render");
    assert_px(
        &img,
        WIDTH / 2,
        HEIGHT / 2,
        BACKGROUND,
        "centre after +x shift",
    );
    assert_px(
        &img,
        WIDTH * 3 / 4 + 4,
        HEIGHT / 2,
        QUAD,
        "right half after +x shift",
    );
    img.save_png(&png_path("ground_quad_shift_x.png"))
        .expect("save png");
}

#[test]
fn offscreen_rejects_zero_size() {
    let Some(ctx) = context_or_skip("size") else {
        return;
    };
    let err = render_ground_quad(&ctx, 0, HEIGHT, &scene(0.0, 0.0)).expect_err("zero width");
    assert!(
        matches!(err, GpuError::InvalidSize { width: 0, .. }),
        "{err}"
    );
}
