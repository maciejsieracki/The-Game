//! Sun shadow and scene fog of the mesh pipeline (feature `gpu` only,
//! R-CLAUDE-R3D-CIENIE-MGLA-A), checked pixel by pixel against CPU
//! references written from three r169 (`shadowmap_pars_fragment`
//! `PCFSoftShadowMap`, `fog_fragment`) and the web constants of
//! `gra/src/render/scene.ts` / `mapRenderStyle.ts` (pin `07d2fbd72`):
//!
//! - shadow: a horizontal double-sided plate floats over a ground quad under
//!   the `high` preset (sun shadow map 1024, extent 70); every ground pixel
//!   whose CPU reference is not on a texel / plate-edge tie equals
//!   `sRGB(albedo / π · (irradiance − (1 − s) · sun))` (±2) with `s` the CPU
//!   PCF-soft factor from the analytic depth map of the plate; umbra,
//!   penumbra and lit pixels all occur;
//! - quality: `low` and `medium` have no shadows (like the web), so the
//!   frame equals the frame without effects byte for byte and the umbra
//!   pixels are lit;
//! - fog: unlit ground, linear fog (`smoothstep(near, far, depth)`) and exp2
//!   fog (`1 − exp(−d² · depth²)`), mixed on sRGB values (±2);
//! - determinism: the `high` frame with web fog renders byte-identical
//!   twice; PNGs go to `<CARGO_TARGET_DIR>/gpu_shadows/`.
//!
//! Skip policy as in `gpu_offscreen.rs`: no adapter → PASS with an explicit
//! `SKIPPED` line on stderr; any other GPU error fails.
#![cfg(feature = "gpu")]

use std::io::Write as _;
use std::path::PathBuf;

use civ_renderer::gpu::{
    pcf_soft, render_batches, render_batches_with, BatchMaterial, BatchTopology, FaceSide,
    FrameEffects, GpuContext, GpuError, MeshBatch, QualityTier, RgbaImage, SceneFog, SceneLights,
    Shading, ShadowSettings,
};
use civ_renderer::pick::camera::PickCamera;
use civ_renderer::terrain::color::linear_to_srgb;

const WIDTH: u32 = 320;
const HEIGHT: u32 = 240;
const CLEAR: [f64; 4] = [1.0, 0.0, 1.0, 1.0];
const GROUND_HALF: f64 = 30.0;
const PLATE_HALF: f64 = 2.0;
const PLATE_Y: f64 = 3.0;
const ALBEDO: [f32; 3] = [0.5, 0.45, 0.4];

fn report(line: &str) {
    let mut err = std::io::stderr().lock();
    writeln!(err, "{line}").expect("write report to stderr");
}

fn context_or_skip(test: &str) -> Option<GpuContext> {
    match GpuContext::new_headless() {
        Ok(ctx) => {
            report(&format!("GPU SHADOWS [{test}]: adapter {}", ctx.describe()));
            Some(ctx)
        }
        Err(err @ GpuError::NoAdapter(_)) => {
            report(&format!("SKIPPED [{test}]: no GPU adapter ({err})"));
            None
        }
        Err(other) => panic!("GPU SHADOWS [{test}]: unexpected error (not a skip): {other}"),
    }
}

fn camera() -> PickCamera {
    PickCamera {
        target_x: 0.0,
        target_z: 0.0,
        dist: 20.0,
        far: 500.0,
    }
}

const IDENTITY: [f32; 16] = [
    1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0,
];

/// Horizontal quad at height `y`, CCW seen from above (normal +y).
#[allow(clippy::cast_possible_truncation)]
fn quad(label: &str, half: f64, y: f64, material: BatchMaterial) -> MeshBatch {
    let (h, y) = (half as f32, y as f32);
    MeshBatch {
        label: label.to_owned(),
        positions: vec![-h, y, -h, -h, y, h, h, y, h, h, y, -h],
        vertex_colors: vec![1.0; 12],
        normals: vec![0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0, 0.0],
        uvs: Vec::new(),
        indices: vec![0, 1, 2, 0, 2, 3],
        topology: BatchTopology::Triangles,
        texture: None,
        matrices: vec![IDENTITY],
        colors: vec![ALBEDO],
        material,
        render_order: 0,
        sort_center: None,
        sort_point: None,
        figure_lod: None,
    }
}

fn shadow_scene() -> Vec<MeshBatch> {
    let plate = BatchMaterial {
        side: FaceSide::Double,
        ..BatchMaterial::lambert_flat()
    };
    vec![
        quad("ground", GROUND_HALF, 0.0, BatchMaterial::lambert_flat()),
        quad("plate", PLATE_HALF, PLATE_Y, plate),
    ]
}

fn render(ctx: &GpuContext, batches: &[MeshBatch], fx: &FrameEffects) -> RgbaImage {
    render_batches_with(
        ctx,
        WIDTH,
        HEIGHT,
        batches,
        &camera(),
        &SceneLights::web_roblox(),
        CLEAR,
        fx,
    )
    .expect("render batches")
}

fn pixel(img: &RgbaImage, x: u32, y: u32) -> [i32; 3] {
    let i = ((y * img.width + x) * 4) as usize;
    [0, 1, 2].map(|k| i32::from(img.data[i + k]))
}

/// Camera ray through the centre of pixel (x, y): (origin, unit direction).
fn pixel_ray(x: u32, y: u32) -> ([f64; 3], [f64; 3]) {
    let m = camera().matrices(f64::from(WIDTH), f64::from(HEIGHT));
    let nx = (f64::from(x) + 0.5) / f64::from(WIDTH) * 2.0 - 1.0;
    let ny = 1.0 - (f64::from(y) + 0.5) / f64::from(HEIGHT) * 2.0;
    let r = m.ray_from_ndc(nx, ny);
    (
        [r.origin.x, r.origin.y, r.origin.z],
        [r.direction.x, r.direction.y, r.direction.z],
    )
}

/// Hit of a ray with the plane `y = h`.
fn hit_y(o: [f64; 3], d: [f64; 3], h: f64) -> Option<[f64; 3]> {
    if d[1].abs() < 1e-12 {
        return None;
    }
    let t = (h - o[1]) / d[1];
    (t > 0.0).then(|| [o[0] + d[0] * t, h, o[2] + d[2] * t])
}

/// Ground point seen at pixel (x, y), `None` when the plate (with a margin)
/// or nothing is in front of it.
fn ground_hit(x: u32, y: u32) -> Option<[f64; 3]> {
    let (o, d) = pixel_ray(x, y);
    if let Some(p) = hit_y(o, d, PLATE_Y) {
        if p[0].abs() <= PLATE_HALF + 0.2 && p[2].abs() <= PLATE_HALF + 0.2 {
            return None;
        }
    }
    hit_y(o, d, 0.0).filter(|p| p[0].abs() < GROUND_HALF - 0.5 && p[2].abs() < GROUND_HALF - 0.5)
}

/// Analytic shadow depth map of the plate (half size `half`): the light
/// depth of the plate under the centre of texel (i, j), `1.0` elsewhere
/// (the ground faces the light, so `FrontSide` culls it from the pass).
fn plate_depth(s: &ShadowSettings, half: f64) -> impl Fn(i64, i64) -> f64 {
    let m = s.shadow_matrix();
    let size = f64::from(s.map_size);
    move |i, j| {
        #[allow(clippy::cast_precision_loss)]
        let (u, v) = ((i as f64 + 0.5) / size, (j as f64 + 0.5) / size);
        // Solve u = M0·(x, Y, z, 1), v = M1·(x, Y, z, 1) for (x, z).
        let row = |r: usize| (m[r], m[8 + r], m[4 + r] * PLATE_Y + m[12 + r]);
        let (a, b, c) = row(0);
        let (d, e, f) = row(1);
        let det = a * e - b * d;
        let x = ((u - c) * e - b * (v - f)) / det;
        let z = (a * (v - f) - (u - c) * d) / det;
        if x.abs() <= half && z.abs() <= half {
            m[2] * x + m[6] * PLATE_Y + m[10] * z + m[14]
        } else {
            1.0
        }
    }
}

/// CPU shadow factor at ground point `p`, `None` on a tie (texel boundary
/// or plate edge) where `f32` rounding may pick the other texel.
fn reference_shadow(s: &ShadowSettings, p: [f64; 3]) -> Option<f64> {
    let c = s.shadow_coord(p);
    let size = f64::from(s.map_size);
    let eps = 2e-3;
    let base = pcf_soft(plate_depth(s, PLATE_HALF), s.map_size, c);
    let mut variants = vec![
        pcf_soft(plate_depth(s, PLATE_HALF - 0.01), s.map_size, c),
        pcf_soft(plate_depth(s, PLATE_HALF + 0.01), s.map_size, c),
    ];
    for (du, dv) in [(eps, 0.0), (-eps, 0.0), (0.0, eps), (0.0, -eps)] {
        let cc = [c[0] + du / size, c[1] + dv / size, c[2]];
        variants.push(pcf_soft(plate_depth(s, PLATE_HALF), s.map_size, cc));
    }
    variants
        .iter()
        .all(|v| (v - base).abs() < 0.02)
        .then_some(base)
}

#[allow(clippy::cast_possible_truncation)]
fn srgb8(linear: f64) -> i32 {
    (linear_to_srgb(linear.clamp(0.0, 1.0)) * 255.0).round() as i32
}

/// Expected lit ground colour with sun shadow factor `s`.
fn expected_ground(s: f64) -> [i32; 3] {
    let lights = SceneLights::web_roblox();
    let n = [0.0, 1.0, 0.0];
    let irr = lights.irradiance(n);
    let sun = lights.directional[0];
    let ndl = sun.direction[1].clamp(0.0, 1.0);
    [0, 1, 2].map(|k| {
        let e = irr[k] - (1.0 - s) * ndl * sun.color[k];
        srgb8(f64::from(ALBEDO[k]) * std::f64::consts::FRAC_1_PI * e)
    })
}

fn high_no_fog() -> FrameEffects {
    FrameEffects {
        fog: None,
        ..FrameEffects::web_roblox(QualityTier::High, 10, 10)
    }
}

fn out_dir() -> PathBuf {
    std::env::var_os("CARGO_TARGET_DIR")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("target"))
        .join("gpu_shadows")
}

#[test]
fn sun_shadow_matches_cpu_pcf_soft() {
    let Some(ctx) = context_or_skip("shadow") else {
        return;
    };
    let fx = high_no_fog();
    let shadow = fx.shadow.expect("high preset casts shadows");
    assert_eq!(shadow.map_size, 1024);
    let img = render(&ctx, &shadow_scene(), &fx);
    img.save_png(&out_dir().join("shadow_high.png"))
        .expect("write png");
    let (mut checked, mut skipped, mut umbra, mut penumbra, mut lit) = (0, 0, 0, 0, 0);
    let mut worst = 0;
    for y in 0..HEIGHT {
        for x in 0..WIDTH {
            let Some(p) = ground_hit(x, y) else {
                continue;
            };
            let Some(s) = reference_shadow(&shadow, p) else {
                skipped += 1;
                continue;
            };
            let want = expected_ground(s);
            let got = pixel(&img, x, y);
            let err = (0..3).map(|k| (got[k] - want[k]).abs()).max().unwrap_or(0);
            worst = worst.max(err);
            assert!(
                err <= 2,
                "pixel ({x}, {y}) ground {p:?}: got {got:?}, want {want:?} (s = {s})"
            );
            checked += 1;
            if s < 0.01 {
                umbra += 1;
            } else if s > 0.99 {
                lit += 1;
            } else {
                penumbra += 1;
            }
        }
    }
    report(&format!(
        "GPU SHADOWS [shadow]: {checked} ground pixels checked (umbra {umbra}, penumbra {penumbra}, lit {lit}), {skipped} tie pixels skipped, max channel error {worst}"
    ));
    assert!(umbra > 50, "too few umbra pixels: {umbra}");
    assert!(penumbra > 10, "too few penumbra pixels: {penumbra}");
    assert!(lit > 1000, "too few lit pixels: {lit}");
    assert!(skipped * 10 < checked, "too many tie pixels: {skipped}");
    // The umbra is darker than the lit ground by the full sun term.
    let (dark, bright) = (expected_ground(0.0), expected_ground(1.0));
    assert!(
        (0..3).all(|k| dark[k] + 10 < bright[k]),
        "{dark:?} vs {bright:?}"
    );
}

#[test]
fn quality_without_shadows_like_web() {
    let Some(ctx) = context_or_skip("quality") else {
        return;
    };
    let batches = shadow_scene();
    let plain = render_batches(
        &ctx,
        WIDTH,
        HEIGHT,
        &batches,
        &camera(),
        &SceneLights::web_roblox(),
        CLEAR,
    )
    .expect("render");
    let high = render(&ctx, &batches, &high_no_fog());
    let shadow = high_no_fog().shadow.expect("high shadow");
    for q in [QualityTier::Low, QualityTier::Medium] {
        let fx = FrameEffects {
            fog: None,
            ..FrameEffects::web_roblox(q, 10, 10)
        };
        assert!(
            fx.shadow.is_none(),
            "{q:?} must not cast shadows (web preset)"
        );
        let img = render(&ctx, &batches, &fx);
        assert_eq!(
            img.data, plain.data,
            "{q:?}: frame differs from no-effects frame"
        );
        // Every umbra pixel of the high frame is lit here.
        let mut umbra = 0;
        for y in 0..HEIGHT {
            for x in 0..WIDTH {
                let Some(p) = ground_hit(x, y) else {
                    continue;
                };
                if reference_shadow(&shadow, p) == Some(0.0) {
                    umbra += 1;
                    let (got, want) = (pixel(&img, x, y), expected_ground(1.0));
                    assert!(
                        (0..3).all(|k| (got[k] - want[k]).abs() <= 2),
                        "{q:?} ({x}, {y}): {got:?} vs {want:?}"
                    );
                    let h = pixel(&high, x, y);
                    assert!(h[0] + 10 < got[0], "high frame not darker at ({x}, {y})");
                }
            }
        }
        assert!(umbra > 50, "{q:?}: too few umbra pixels {umbra}");
        report(&format!(
            "GPU SHADOWS [quality]: {q:?} no shadow, identical to plain frame, {umbra} umbra pixels lit"
        ));
    }
}

/// View depth (`−mvPosition.z`) of world point `p`.
fn view_depth(p: [f64; 3]) -> f64 {
    let view = camera()
        .matrices(f64::from(WIDTH), f64::from(HEIGHT))
        .world
        .invert();
    let e = view.e;
    -(e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14])
}

fn check_fog(ctx: &GpuContext, fog: SceneFog, name: &str) {
    let unlit = BatchMaterial {
        shading: Shading::Unlit,
        ..BatchMaterial::lambert_flat()
    };
    let batches = [quad("ground", GROUND_HALF, 0.0, unlit)];
    let fx = FrameEffects {
        shadow: None,
        fog: Some(fog),
        aces_exposure: None,
    };
    let img = render(ctx, &batches, &fx);
    img.save_png(&out_dir().join(format!("fog_{name}.png")))
        .expect("write png");
    let base = ALBEDO.map(|c| linear_to_srgb(f64::from(c)));
    let (mut checked, mut min_f, mut max_f) = (0, 1.0_f64, 0.0_f64);
    for y in 0..HEIGHT {
        for x in 0..WIDTH {
            let (o, d) = pixel_ray(x, y);
            let Some(p) = hit_y(o, d, 0.0)
                .filter(|p| p[0].abs() < GROUND_HALF - 0.5 && p[2].abs() < GROUND_HALF - 0.5)
            else {
                continue;
            };
            let depth = view_depth(p);
            let want = fog.apply(base, depth).map(|c| (c * 255.0).round() as i32);
            let got = pixel(&img, x, y);
            assert!(
                (0..3).all(|k| (got[k] - want[k]).abs() <= 2),
                "{name} fog ({x}, {y}) depth {depth}: got {got:?}, want {want:?}"
            );
            let f = fog.factor(depth);
            min_f = min_f.min(f);
            max_f = max_f.max(f);
            checked += 1;
        }
    }
    report(&format!(
        "GPU SHADOWS [fog {name}]: {checked} pixels, fog factor {min_f:.3}..{max_f:.3}"
    ));
    assert!(checked > 10_000, "{name}: too few pixels");
    assert!(max_f - min_f > 0.3, "{name}: fog factor range too small");
}

#[test]
fn scene_fog_matches_three_formula() {
    let Some(ctx) = context_or_skip("fog") else {
        return;
    };
    let fog_srgb = [200.0 / 255.0, 214.0 / 255.0, 224.0 / 255.0];
    check_fog(
        &ctx,
        SceneFog::Linear {
            color: fog_srgb,
            near: 15.0,
            far: 32.0,
        },
        "linear",
    );
    check_fog(
        &ctx,
        SceneFog::Exp2 {
            color: [159.0 / 255.0, 207.0 / 255.0, 230.0 / 255.0],
            density: 0.05,
        },
        "exp2",
    );
}

#[test]
fn shadow_and_fog_frame_is_deterministic() {
    let Some(ctx) = context_or_skip("determinism") else {
        return;
    };
    let fx = FrameEffects::web_roblox(QualityTier::High, 10, 10);
    let a = render(&ctx, &shadow_scene(), &fx);
    let b = render(&ctx, &shadow_scene(), &fx);
    assert_eq!(a.data, b.data, "two renders differ");
    let path = out_dir().join("shadow_fog_high.png");
    a.save_png(&path).expect("write png");
    report(&format!(
        "GPU SHADOWS [determinism]: identical frames, written to {}",
        path.display()
    ));
}
