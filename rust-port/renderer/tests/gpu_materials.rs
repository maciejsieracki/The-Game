//! Materials of the shared mesh pipeline (feature `gpu` only,
//! R-CLAUDE-R3D-JEDNOSTKI-B): three r169 shading models, colour maps and
//! `polygonOffset`, checked pixel by pixel against a CPU reference
//! (`gpu_reference.rs`, written from the three shader chunks and the web
//! light constants).
//!
//! - shading: a large flat quad tilted so that the sun highlight lies in the
//!   frame is drawn with Lambert, Phong (three defaults) and Standard
//!   (`metalness` / `roughness` of the web unit builders and a shiny metal);
//!   at every sampled pixel the view direction is the camera ray of that
//!   pixel, the expected colour is `sRGB(shade(model, albedo, n, v))` (±3);
//! - colour map: an 8 × 8 texture on a quad facing the camera, unlit; every
//!   sampled pixel equals the CPU bilinear sample (three `LinearFilter`
//!   magnification, `ClampToEdge`, `flipY`) for a `NoColorSpace` and an
//!   `SRGBColorSpace` texture (±2);
//! - `polygonOffset`: two coplanar quads with different triangulations;
//!   with `(-2, -2)` (web `rangeOverlay`) the offset quad wins every pixel,
//!   with `(+2, +2)` (web rivers) it loses every pixel; without an offset
//!   the mix is reported;
//! - determinism: the material frame renders byte-identical twice; it is
//!   written to `<CARGO_TARGET_DIR>/gpu_materials/materials.png`.
//!
//! Skip policy as in `gpu_offscreen.rs`: no adapter → PASS with an explicit
//! `SKIPPED` line on stderr; any other GPU error fails.
#![cfg(feature = "gpu")]

#[path = "gpu_reference.rs"]
mod reference;

use std::io::Write as _;
use std::path::PathBuf;

use civ_renderer::gpu::{
    render_batches, BatchMaterial, BatchTexture, BatchTopology, FaceSide, GpuContext, GpuError,
    MeshBatch, RgbaImage, SceneLights, Shading,
};
use civ_renderer::pick::camera::PickCamera;
use civ_renderer::terrain::color::{linear_to_srgb, srgb_to_linear, Color};
use reference::{dot, norm, shade8, RefModel};

const WIDTH: u32 = 320;
const HEIGHT: u32 = 240;
const CLEAR: [f64; 4] = [1.0, 0.0, 1.0, 1.0];

fn report(line: &str) {
    let mut err = std::io::stderr().lock();
    writeln!(err, "{line}").expect("write report to stderr");
}

fn context_or_skip(test: &str) -> Option<GpuContext> {
    match GpuContext::new_headless() {
        Ok(ctx) => {
            report(&format!(
                "GPU MATERIALS [{test}]: adapter {}",
                ctx.describe()
            ));
            Some(ctx)
        }
        Err(err @ GpuError::NoAdapter(_)) => {
            report(&format!("SKIPPED [{test}]: no GPU adapter ({err})"));
            None
        }
        Err(other) => panic!("GPU MATERIALS [{test}]: unexpected error (not a skip): {other}"),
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

fn add(a: [f64; 3], b: [f64; 3]) -> [f64; 3] {
    [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
}

fn scale(a: [f64; 3], s: f64) -> [f64; 3] {
    a.map(|c| c * s)
}

fn cross(a: [f64; 3], b: [f64; 3]) -> [f64; 3] {
    [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ]
}

fn eye() -> [f64; 3] {
    let p = camera().position();
    [p.x, p.y, p.z]
}

/// Plane basis: (normal, t1, t2) with `t1 × t2 = normal`.
fn basis(n: [f64; 3]) -> ([f64; 3], [f64; 3], [f64; 3]) {
    let t1 = norm(cross([0.0, 1.0, 0.0], n));
    let t2 = cross(n, t1);
    (n, t1, t2)
}

/// Normal whose half vector with the sun is the view direction at the
/// target: the sun highlight is at the centre of the frame.
fn highlight_normal() -> [f64; 3] {
    let v = norm(eye());
    let l = reference::directional()[0].1;
    norm(add(v, l))
}

fn identity() -> [f32; 16] {
    let mut m = [0.0f32; 16];
    m[0] = 1.0;
    m[5] = 1.0;
    m[10] = 1.0;
    m[15] = 1.0;
    m
}

/// A grid of `cells × cells` quads (two triangles each, diagonal per
/// `flip_diagonal`) spanning `[-size, size]²` of the plane through the
/// origin with normal `n`; UVs `0..1` along (t1, t2).
#[allow(clippy::cast_possible_truncation)]
fn plane(
    n: [f64; 3],
    size: f64,
    cells: u32,
    flip_diagonal: bool,
) -> (Vec<f32>, Vec<f32>, Vec<f32>, Vec<u32>) {
    let (n, t1, t2) = basis(n);
    let (mut pos, mut nor, mut uv, mut idx) = (Vec::new(), Vec::new(), Vec::new(), Vec::new());
    for j in 0..=cells {
        for i in 0..=cells {
            let a = -1.0 + 2.0 * f64::from(i) / f64::from(cells);
            let b = -1.0 + 2.0 * f64::from(j) / f64::from(cells);
            let p = add(scale(t1, a * size), scale(t2, b * size));
            pos.extend(p.map(|c| c as f32));
            nor.extend(n.map(|c| c as f32));
            uv.extend([((a + 1.0) / 2.0) as f32, ((b + 1.0) / 2.0) as f32]);
        }
    }
    let w = cells + 1;
    for j in 0..cells {
        for i in 0..cells {
            let (a, b, c, d) = (
                j * w + i,
                j * w + i + 1,
                (j + 1) * w + i + 1,
                (j + 1) * w + i,
            );
            if flip_diagonal {
                idx.extend([a, b, d, b, c, d]);
            } else {
                idx.extend([a, b, c, a, c, d]);
            }
        }
    }
    (pos, nor, uv, idx)
}

fn material(shading: Shading) -> BatchMaterial {
    BatchMaterial {
        shading,
        flat: true,
        emissive: [0.0; 3],
        opacity: 1.0,
        transparent: false,
        depth_write: true,
        depth_test: true,
        side: FaceSide::Double,
        polygon_offset: None,
    }
}

fn batch(
    label: &str,
    geo: (Vec<f32>, Vec<f32>, Vec<f32>, Vec<u32>),
    color: [f32; 3],
    m: BatchMaterial,
) -> MeshBatch {
    let (positions, normals, uvs, indices) = geo;
    MeshBatch {
        label: label.to_owned(),
        vertex_colors: vec![1.0; positions.len()],
        positions,
        normals,
        uvs,
        indices,
        topology: BatchTopology::Triangles,
        texture: None,
        matrices: vec![identity()],
        colors: vec![color],
        material: m,
        render_order: 0,
        group_order: 0,
        sort_center: None,
        sort_point: None,
    }
}

fn render(ctx: &GpuContext, batches: &[MeshBatch]) -> RgbaImage {
    render_batches(
        ctx,
        WIDTH,
        HEIGHT,
        batches,
        &camera(),
        &SceneLights::web_roblox(),
        CLEAR,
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

/// Plane coordinates (a, b) in units of `size` of the hit of pixel (x, y)
/// with the plane through the origin with normal `n`.
fn hit(n: [f64; 3], size: f64, x: u32, y: u32) -> Option<(f64, f64, [f64; 3])> {
    let (o, d) = pixel_ray(x, y);
    let (n, t1, t2) = basis(n);
    let den = dot(d, n);
    if den.abs() < 1e-9 {
        return None;
    }
    let t = -dot(o, n) / den;
    if t <= 0.0 {
        return None;
    }
    let p = add(o, scale(d, t));
    Some((dot(p, t1) / size, dot(p, t2) / size, d))
}

const ALBEDO_HEX: u32 = 0x00c8_843e;

fn albedo() -> [f64; 3] {
    Color::from_hex(ALBEDO_HEX).to_array()
}

#[allow(clippy::cast_possible_truncation)]
fn models() -> Vec<(&'static str, Shading, RefModel)> {
    let s = srgb_to_linear(f64::from(0x11u8) / 255.0);
    vec![
        ("lambert", Shading::Lambert, RefModel::Lambert),
        (
            "phong-default",
            Shading::phong_default(),
            RefModel::Phong([s; 3], 30.0),
        ),
        (
            "standard-web-default",
            Shading::Standard {
                metalness: 0.1,
                roughness: 0.7,
            },
            RefModel::Standard(0.1, 0.7),
        ),
        (
            "standard-boat",
            Shading::Standard {
                metalness: 0.05,
                roughness: 0.85,
            },
            RefModel::Standard(0.05, 0.85),
        ),
        (
            "standard-copper",
            Shading::Standard {
                metalness: 0.55,
                roughness: 0.32,
            },
            RefModel::Standard(0.55, 0.32),
        ),
        (
            "standard-shiny-metal",
            Shading::Standard {
                metalness: 0.9,
                roughness: 0.2,
            },
            RefModel::Standard(0.9, 0.2),
        ),
    ]
}

#[test]
fn shading_models_match_three_reference() {
    let Some(ctx) = context_or_skip("shading") else {
        return;
    };
    let n = highlight_normal();
    let size = 60.0;
    #[allow(clippy::cast_possible_truncation)]
    let color = albedo().map(|c| c as f32);
    let mut lambert_frame: Option<RgbaImage> = None;
    for (name, shading, model) in models() {
        let frame = render(
            &ctx,
            &[batch(
                name,
                plane(n, size, 1, false),
                color,
                material(shading),
            )],
        );
        let (mut samples, mut worst, mut brightest) = (0, 0, 0);
        for y in (2..HEIGHT).step_by(6) {
            for x in (2..WIDTH).step_by(6) {
                let Some((a, b, d)) = hit(n, size, x, y) else {
                    continue;
                };
                assert!(a.abs() < 0.98 && b.abs() < 0.98, "quad covers the frame");
                // `albedo` is the f32 colour the GPU gets.
                let alb = color.map(f64::from);
                let want = shade8(model, alb, [0.0; 3], n, d.map(|c| -c));
                let got = pixel(&frame, x, y);
                let diff = (0..3).map(|k| (want[k] - got[k]).abs()).max().unwrap();
                worst = worst.max(diff);
                brightest = brightest.max(got.iter().sum::<i32>());
                samples += 1;
                assert!(
                    diff <= 3,
                    "{name}: pixel ({x},{y}) got {got:?}, reference {want:?}"
                );
            }
        }
        report(&format!(
            "GPU MATERIALS: {name}: {samples} pixels within ±{worst} of the three r169 reference, brightest rgb sum {brightest}"
        ));
        assert!(samples > 1500);
        if name == "lambert" {
            lambert_frame = Some(frame);
        } else if let Some(l) = &lambert_frame {
            // Specular models differ from Lambert at the highlight.
            let (cx, cy) = (WIDTH / 2, HEIGHT / 2);
            assert_ne!(
                pixel(&frame, cx, cy),
                pixel(l, cx, cy),
                "{name}: no specular"
            );
        }
    }
}

/// 8 × 8 test texture: distinct texels, top-left red-ish, asymmetric in both
/// axes (a flip or a transpose changes the samples).
fn test_texture(srgb: bool) -> BatchTexture {
    let mut rgba = Vec::new();
    for y in 0..8u32 {
        for x in 0..8u32 {
            let r = u8::try_from(255 - x * 30).unwrap();
            let g = u8::try_from(y * 33).unwrap();
            let b = u8::try_from((x * 7 + y * 19) % 256).unwrap();
            rgba.extend([r, g, b, 255]);
        }
    }
    BatchTexture {
        width: 8,
        height: 8,
        rgba: rgba.into(),
        srgb,
        flip_y: true,
        mipmaps: true,
    }
}

/// CPU bilinear sample (linear values) of level 0 at `uv` with `flipY`.
fn sample(tex: &BatchTexture, u: f64, v: f64) -> [f64; 3] {
    let (w, h) = (f64::from(tex.width), f64::from(tex.height));
    let tx = u * w - 0.5;
    let ty = (1.0 - v) * h - 0.5;
    let (x0, y0) = (tx.floor(), ty.floor());
    let (fx, fy) = (tx - x0, ty - y0);
    let texel = |x: f64, y: f64| {
        #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
        let (xi, yi) = (x.clamp(0.0, w - 1.0) as u32, y.clamp(0.0, h - 1.0) as u32);
        let i = ((yi * tex.width + xi) * 4) as usize;
        [0, 1, 2].map(|k| {
            let c = f64::from(tex.rgba[i + k]) / 255.0;
            if tex.srgb {
                srgb_to_linear(c)
            } else {
                c
            }
        })
    };
    let (a, b, c, d) = (
        texel(x0, y0),
        texel(x0 + 1.0, y0),
        texel(x0, y0 + 1.0),
        texel(x0 + 1.0, y0 + 1.0),
    );
    [0, 1, 2].map(|k| {
        let top = a[k] * (1.0 - fx) + b[k] * fx;
        let bot = c[k] * (1.0 - fx) + d[k] * fx;
        top * (1.0 - fy) + bot * fy
    })
}

#[test]
fn colour_map_is_sampled_like_three() {
    let Some(ctx) = context_or_skip("map") else {
        return;
    };
    let n = norm(eye());
    let size = 5.0;
    for srgb in [false, true] {
        let tex = test_texture(srgb);
        assert_eq!(tex.mip_level_count(), 4);
        let chain = tex.mip_chain();
        assert_eq!(
            chain.iter().map(|c| (c.0, c.1)).collect::<Vec<_>>(),
            vec![(8, 8), (4, 4), (2, 2), (1, 1)]
        );
        let mut b = batch(
            "map",
            plane(n, size, 1, false),
            [1.0; 3],
            material(Shading::Unlit),
        );
        b.texture = Some(tex.clone());
        let frame = render(&ctx, &[b]);
        let (mut samples, mut worst, mut worst_lin) = (0, 0, 0.0f64);
        for y in (0..HEIGHT).step_by(3) {
            for x in (0..WIDTH).step_by(3) {
                let Some((a, bb, _)) = hit(n, size, x, y) else {
                    continue;
                };
                if a.abs() > 0.97 || bb.abs() > 0.97 {
                    continue;
                }
                let (u, v) = ((a + 1.0) / 2.0, (bb + 1.0) / 2.0);
                let lin = sample(&tex, u, v);
                let want = lin.map(|c| {
                    #[allow(clippy::cast_possible_truncation)]
                    let r = (linear_to_srgb(c).clamp(0.0, 1.0) * 255.0).round() as i32;
                    r
                });
                let got = pixel(&frame, x, y);
                let diff = (0..3).map(|k| (want[k] - got[k]).abs()).max().unwrap();
                // The sampler filters in the texel domain with 8-bit
                // precision; near black the sRGB output encode magnifies one
                // linear step to several output steps, so a pixel also passes
                // within 1.5 linear bytes of the reference (the texel ramp is
                // up to 30 bytes per texel, ~1.2 bytes per screen pixel here:
                // a small sub-pixel difference of the UV interpolation).
                let lin_diff = (0..3)
                    .map(|k| {
                        let g = srgb_to_linear(f64::from(got[k]) / 255.0) * 255.0;
                        (g - lin[k] * 255.0).abs()
                    })
                    .fold(0.0, f64::max);
                worst = worst.max(diff);
                worst_lin = worst_lin.max(lin_diff);
                samples += 1;
                assert!(
                    diff <= 2 || lin_diff <= 1.5,
                    "srgb={srgb}: pixel ({x},{y}) uv ({u:.3},{v:.3}) got {got:?}, reference {want:?} (linear {lin:?}, linear diff {lin_diff:.3})"
                );
            }
        }
        report(&format!(
            "GPU MATERIALS: map srgb={srgb}: {samples} pixels, worst ±{worst} sRGB / ±{worst_lin:.2} linear bytes vs the bilinear reference"
        ));
        assert!(samples > 500);
    }
}

#[test]
fn polygon_offset_resolves_coplanar_quads() {
    let Some(ctx) = context_or_skip("polygon offset") else {
        return;
    };
    let n = highlight_normal();
    let size = 8.0;
    let red = [1.0f32, 0.0, 0.0];
    let green = [0.0f32, 1.0, 0.0];
    let run = |offset: Option<(f32, f32)>| {
        let mut base = batch(
            "base",
            plane(n, size, 1, false),
            red,
            material(Shading::Unlit),
        );
        base.render_order = 0;
        let mut m = material(Shading::Unlit);
        m.polygon_offset = offset;
        let mut over = batch("over", plane(n, size, 7, true), green, m);
        over.render_order = 1;
        let frame = render(&ctx, &[base, over]);
        let (mut r, mut g) = (0, 0);
        for y in 0..HEIGHT {
            for x in 0..WIDTH {
                let Some((a, b, _)) = hit(n, size, x, y) else {
                    continue;
                };
                if a.abs() > 0.95 || b.abs() > 0.95 {
                    continue;
                }
                match pixel(&frame, x, y) {
                    [255, 0, 0] => r += 1,
                    [0, 255, 0] => g += 1,
                    other => panic!("unexpected colour {other:?} at ({x},{y})"),
                }
            }
        }
        (r, g)
    };
    let (r0, g0) = run(None);
    let (r1, g1) = run(Some((-2.0, -2.0)));
    let (r2, g2) = run(Some((2.0, 2.0)));
    report(&format!(
        "GPU MATERIALS: polygonOffset none: {r0} base / {g0} over; (-2,-2): {r1} / {g1}; (+2,+2): {r2} / {g2}"
    ));
    assert!(g1 > 1000 && r1 == 0, "(-2,-2) must win every pixel");
    assert!(r2 > 1000 && g2 == 0, "(+2,+2) must lose every pixel");
}

/// A material without a depth test writes no depth either, whatever its
/// `depthWrite` (WebGL with `DEPTH_TEST` disabled): the badge of a city
/// (`cityMapStatChip.ts:1111-1116`) does not hide the ring of the unit drawn
/// after it, although the ring lies farther away.
#[test]
fn no_depth_test_writes_no_depth() {
    let Some(ctx) = context_or_skip("no depth test") else {
        return;
    };
    let n = highlight_normal();
    let run = |depth_test: bool| {
        let near = BatchMaterial {
            transparent: true,
            depth_test,
            ..material(Shading::Unlit)
        };
        let mut badge = batch("badge", plane(n, 6.0, 1, false), [1.0, 0.0, 0.0], near);
        #[allow(clippy::cast_possible_truncation)]
        let toward = scale(norm(eye()), 3.0).map(|c| c as f32);
        badge.matrices[0][12..15].copy_from_slice(&toward);
        let far = BatchMaterial {
            transparent: true,
            ..material(Shading::Unlit)
        };
        let mut ring = batch("ring", plane(n, 6.0, 1, false), [0.0, 1.0, 0.0], far);
        ring.group_order = 55;
        pixel(&render(&ctx, &[badge, ring]), WIDTH / 2, HEIGHT / 2)
    };
    assert_eq!(run(true), [255, 0, 0], "with the test the near one hides");
    assert_eq!(run(false), [0, 255, 0], "without it the later one is drawn");
}

#[test]
fn materials_render_deterministically() {
    let Some(ctx) = context_or_skip("determinism") else {
        return;
    };
    // Four quads side by side: Lambert, Phong, Standard, textured.
    let n = highlight_normal();
    let (_, t1, _) = basis(n);
    #[allow(clippy::cast_possible_truncation)]
    let color = albedo().map(|c| c as f32);
    let mut batches = Vec::new();
    for (i, (name, shading, _)) in models().into_iter().enumerate().take(4) {
        let mut b = batch(name, plane(n, 1.6, 4, false), color, material(shading));
        #[allow(clippy::cast_possible_truncation)]
        let off = scale(t1, (f64::from(u32::try_from(i).unwrap()) - 1.5) * 3.4).map(|c| c as f32);
        b.matrices[0][12] = off[0];
        b.matrices[0][13] = off[1];
        b.matrices[0][14] = off[2];
        if i == 3 {
            b.texture = Some(test_texture(true));
        }
        batches.push(b);
    }
    let a = render(&ctx, &batches);
    let b = render(&ctx, &batches);
    assert_eq!(a.data, b.data, "two renders differ");
    let target = std::env::var_os("CARGO_TARGET_DIR")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("target"));
    let path = target.join("gpu_materials").join("materials.png");
    a.save_png(&path).expect("write png");
    report(&format!(
        "GPU MATERIALS: deterministic frame written to {}",
        path.display()
    ));
}
