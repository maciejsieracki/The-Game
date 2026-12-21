//! CPU reference of the three.js r169 shading models drawn by `gpu::draw`
//! (R-CLAUDE-R3D-JEDNOSTKI-B), written from the three r169 shader chunks and
//! the web light constants, independently of the renderer code:
//!
//! - lights: `gra/src/render/scene.ts:1670-1697, 3076` (pin `07d2fbd72`):
//!   `HemisphereLight(0xffffff, 0x88cc88, 1.05)`, sun
//!   `DirectionalLight(0xfffef0, 1.25)` at `(60, 100, 40)`, fill
//!   `DirectionalLight(0xbcd4ff, 0.35)` at `(-50, 60, -30)`,
//!   `AmbientLight(0xffffff, 0.3)`;
//! - `lights_lambert_pars_fragment` / `lights_phong_pars_fragment` /
//!   `lights_physical_pars_fragment` + `bsdfs` (`BRDF_Lambert`,
//!   `F_Schlick`, `V_GGX_SmithCorrelated`, `D_GGX`, `BRDF_GGX`,
//!   `D_BlinnPhong`, `BRDF_BlinnPhong`);
//! - indirect light is diffuse only (no environment map: `iblIrradiance`
//!   and `radiance` are zero).
//!
//! Included by the GPU tests with `#[path]`; as a test target of its own it
//! only checks a few closed-form values.
#![cfg(feature = "gpu")]
#![allow(dead_code)]

use civ_renderer::terrain::color::{linear_to_srgb, srgb_to_linear};

/// Lighting model of the reference.
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum RefModel {
    /// `MeshLambertMaterial`.
    Lambert,
    /// `MeshPhongMaterial` (`specular` linear, `shininess`).
    Phong([f64; 3], f64),
    /// `MeshStandardMaterial` (`metalness`, effective `roughness` before
    /// the `max(…, 0.0525)` / `min(…, 1)` clamps).
    Standard(f64, f64),
}

fn lin(hex: u32, i: f64) -> [f64; 3] {
    [16, 8, 0].map(|s| srgb_to_linear(f64::from((hex >> s) & 255) / 255.0) * i)
}

/// Unit vector.
#[must_use]
pub fn norm(v: [f64; 3]) -> [f64; 3] {
    let l = (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]).sqrt();
    v.map(|c| c / l)
}

/// Dot product.
#[must_use]
pub fn dot(a: [f64; 3], b: [f64; 3]) -> f64 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

/// Sun and fill: (linear colour × intensity, unit direction to the light).
#[must_use]
pub fn directional() -> [([f64; 3], [f64; 3]); 2] {
    [
        (lin(0xfffef0, 1.25), norm([60.0, 100.0, 40.0])),
        (lin(0xbcd4ff, 0.35), norm([-50.0, 60.0, -30.0])),
    ]
}

fn f_schlick(f0: [f64; 3], f90: f64, dot_vh: f64) -> [f64; 3] {
    let fresnel = 2f64.powf((-5.55473 * dot_vh - 6.98316) * dot_vh);
    f0.map(|f| f * (1.0 - fresnel) + f90 * fresnel)
}

fn brdf_ggx(l: [f64; 3], v: [f64; 3], n: [f64; 3], f0: [f64; 3], roughness: f64) -> [f64; 3] {
    let alpha = roughness * roughness;
    let h = norm([l[0] + v[0], l[1] + v[1], l[2] + v[2]]);
    let dot_nl = dot(n, l).clamp(0.0, 1.0);
    let dot_nv = dot(n, v).clamp(0.0, 1.0);
    let dot_nh = dot(n, h).clamp(0.0, 1.0);
    let dot_vh = dot(v, h).clamp(0.0, 1.0);
    let f = f_schlick(f0, 1.0, dot_vh);
    let a2 = alpha * alpha;
    let gv = dot_nl * (a2 + (1.0 - a2) * dot_nv * dot_nv).sqrt();
    let gl = dot_nv * (a2 + (1.0 - a2) * dot_nl * dot_nl).sqrt();
    let vis = 0.5 / (gv + gl).max(1e-6);
    let denom = dot_nh * dot_nh * (a2 - 1.0) + 1.0;
    let d = std::f64::consts::FRAC_1_PI * a2 / (denom * denom);
    f.map(|c| c * vis * d)
}

fn brdf_blinn_phong(l: [f64; 3], v: [f64; 3], n: [f64; 3], spec: [f64; 3], shin: f64) -> [f64; 3] {
    let h = norm([l[0] + v[0], l[1] + v[1], l[2] + v[2]]);
    let dot_nh = dot(n, h).clamp(0.0, 1.0);
    let dot_vh = dot(v, h).clamp(0.0, 1.0);
    let f = f_schlick(spec, 1.0, dot_vh);
    let d = std::f64::consts::FRAC_1_PI * (shin * 0.5 + 1.0) * dot_nh.powf(shin);
    f.map(|c| c * 0.25 * d)
}

/// Linear outgoing colour of a surface with linear diffuse colour `albedo`,
/// unit normal `n` and unit view direction `v` (surface → camera), plus
/// `emissive`.
#[must_use]
pub fn shade(
    model: RefModel,
    albedo: [f64; 3],
    emissive: [f64; 3],
    n: [f64; 3],
    v: [f64; 3],
) -> [f64; 3] {
    let ambient = lin(0xffffff, 0.3);
    let sky = lin(0xffffff, 1.05);
    let ground = lin(0x88cc88, 1.05);
    let w = 0.5 * n[1] + 0.5;
    let dirs = directional();
    let mut irr = [0.0; 3];
    for k in 0..3 {
        irr[k] = ambient[k] + ground[k] + (sky[k] - ground[k]) * w;
    }
    let mut direct = [[0.0; 3]; 2];
    for (i, (c, l)) in dirs.iter().enumerate() {
        let ndl = dot(n, *l).clamp(0.0, 1.0);
        direct[i] = c.map(|x| x * ndl);
    }
    let inv_pi = std::f64::consts::FRAC_1_PI;
    let mut out = [0.0; 3];
    match model {
        RefModel::Lambert => {
            for k in 0..3 {
                out[k] = albedo[k] * inv_pi * (irr[k] + direct[0][k] + direct[1][k]);
            }
        }
        RefModel::Phong(spec, shin) => {
            for k in 0..3 {
                out[k] = albedo[k] * inv_pi * (irr[k] + direct[0][k] + direct[1][k]);
            }
            for (i, (_, l)) in dirs.iter().enumerate() {
                let s = brdf_blinn_phong(*l, v, n, spec, shin);
                for k in 0..3 {
                    out[k] += direct[i][k] * s[k];
                }
            }
        }
        RefModel::Standard(metal, rough) => {
            let diffuse = albedo.map(|a| a * (1.0 - metal));
            let f0 = albedo.map(|a| 0.04 + (a - 0.04) * metal);
            let r = rough.clamp(0.0525, 1.0);
            for k in 0..3 {
                out[k] = diffuse[k] * inv_pi * (irr[k] + direct[0][k] + direct[1][k]);
            }
            for (i, (_, l)) in dirs.iter().enumerate() {
                let s = brdf_ggx(*l, v, n, f0, r);
                for k in 0..3 {
                    out[k] += direct[i][k] * s[k];
                }
            }
        }
    }
    [0, 1, 2].map(|k| out[k] + emissive[k])
}

/// sRGB byte of a linear value (three `sRGBTransferOETF`, saturated).
#[must_use]
#[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
pub fn srgb8(linear: f64) -> i32 {
    (linear_to_srgb(linear.clamp(0.0, 1.0)) * 255.0).round() as i32
}

/// sRGB bytes of [`shade`].
#[must_use]
pub fn shade8(
    model: RefModel,
    albedo: [f64; 3],
    emissive: [f64; 3],
    n: [f64; 3],
    v: [f64; 3],
) -> [i32; 3] {
    shade(model, albedo, emissive, n, v).map(srgb8)
}

/// Unit normal of polar angle `t` and azimuth `p`.
#[must_use]
pub fn sphere(t: f64, p: f64) -> [f64; 3] {
    [t.sin() * p.cos(), t.cos(), t.sin() * p.sin()]
}

/// Smallest max-channel distance between `got` and [`shade8`] over all unit
/// normals (coarse grid, then local refinement around the best cells).
#[must_use]
pub fn best_over_normals(
    model: RefModel,
    albedo: [f64; 3],
    emissive: [f64; 3],
    v: [f64; 3],
    got: [i32; 3],
) -> i32 {
    let pi = std::f64::consts::PI;
    let dist = |t: f64, p: f64| {
        let s = shade8(model, albedo, emissive, sphere(t, p), v);
        (0..3)
            .map(|k| (s[k] - got[k]).abs())
            .max()
            .unwrap_or(i32::MAX)
    };
    let (nt, np) = (24, 48);
    let (st, sp) = (pi / f64::from(nt), 2.0 * pi / f64::from(np));
    let mut cells: Vec<(i32, f64, f64)> = Vec::new();
    for i in 0..=nt {
        for j in 0..np {
            let (t, p) = (st * f64::from(i), sp * f64::from(j));
            cells.push((dist(t, p), t, p));
        }
    }
    cells.sort_by_key(|c| c.0);
    let mut best = cells[0].0;
    for &(_, t0, p0) in cells.iter().take(6) {
        let (mut t, mut p, mut dt, mut dp) = (t0, p0, st, sp);
        for _ in 0..4 {
            let mut local = (dist(t, p), t, p);
            for a in -4..=4 {
                for b in -4..=4 {
                    let (tt, pp) = (t + dt * f64::from(a) / 4.0, p + dp * f64::from(b) / 4.0);
                    let d = dist(tt, pp);
                    if d < local.0 {
                        local = (d, tt, pp);
                    }
                }
            }
            (t, p) = (local.1, local.2);
            best = best.min(local.0);
            dt /= 4.0;
            dp /= 4.0;
        }
        if best == 0 {
            break;
        }
    }
    best
}

#[test]
fn reference_closed_forms() {
    // Lambert facing straight up, no specular: albedo / π × irradiance.
    let up = [0.0, 1.0, 0.0];
    let l = shade(RefModel::Lambert, [1.0; 3], [0.0; 3], up, up);
    let s = shade(RefModel::Standard(0.0, 1.0), [1.0; 3], [0.0; 3], up, up);
    // Standard with metalness 0 = Lambert + a positive specular term.
    for k in 0..3 {
        assert!(s[k] > l[k]);
    }
    // Fully metallic: no diffuse at all, and the indirect light is diffuse
    // only, so a normal facing away from both directional lights is black.
    let down = [0.0, -1.0, 0.0];
    let m = shade(RefModel::Standard(1.0, 0.5), [0.8; 3], [0.0; 3], down, down);
    assert!(m.iter().all(|c| c.abs() < 1e-12));
    // Phong = Lambert + a positive Blinn-Phong term.
    let p = shade(RefModel::Phong([0.01; 3], 30.0), [0.5; 3], [0.0; 3], up, up);
    let q = shade(RefModel::Lambert, [0.5; 3], [0.0; 3], up, up);
    for k in 0..3 {
        assert!(p[k] > q[k]);
    }
}
