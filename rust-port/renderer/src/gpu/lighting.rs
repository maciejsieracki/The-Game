//! Scene lights of the world map (R-CLAUDE-R3D-TEREN-B), 1:1 with the web
//! `buildScene` for the roblox style (pin `07d2fbd72`,
//! `gra/src/render/scene.ts`):
//!
//! - `HemisphereLight(0xffffff, 0x88cc88, 1.05)` (`:1670-1675`), direction
//!   = default `position` `(0, 1, 0)`;
//! - sun `DirectionalLight(0xfffef0, 1.25)` at `(60, 100, 40)` (`:1677-1678`),
//!   target at the origin;
//! - fill `DirectionalLight(0xbcd4ff, 0.35)` at `(-50, 60, -30)`
//!   (`:1695-1697`);
//! - `AmbientLight(0xffffff, 0.3)` (`:3076`, roblox only).
//!
//! Tone mapping: only the `civ` style sets `ACESFilmicToneMapping`
//! (`:1642-1645`); roblox keeps three's default `NoToneMapping`. Output colour
//! space is three's default `SRGBColorSpace` (the sRGB render target).
//!
//! Light colours are linear (`new Color(hex)` converts sRGB → linear) times
//! the intensity; three r155+ uploads `color × intensity` with no `π` factor,
//! and `MeshLambertMaterial` (per fragment, r169) evaluates
//! `outgoing = diffuse / π × (ambient + hemi(n) + Σ saturate(n·l) × light)`
//! with `hemi(n) = mix(ground, sky, 0.5 · n·up + 0.5)`.

use crate::terrain::color::Color;

/// One directional light: linear colour × intensity, unit direction towards
/// the light.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct DirLight {
    /// Linear colour × intensity.
    pub color: [f64; 3],
    /// Unit vector from the surface towards the light.
    pub direction: [f64; 3],
}

/// Lights of a scene in the form three.js uploads them.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct SceneLights {
    /// `ambientLightColor` (sum of ambient lights).
    pub ambient: [f64; 3],
    /// Hemisphere sky colour × intensity.
    pub hemi_sky: [f64; 3],
    /// Hemisphere ground colour × intensity.
    pub hemi_ground: [f64; 3],
    /// Hemisphere unit direction (towards the sky).
    pub hemi_direction: [f64; 3],
    /// Directional lights (sun, fill).
    pub directional: [DirLight; 2],
}

fn scaled(hex: u32, intensity: f64) -> [f64; 3] {
    Color::from_hex(hex).to_array().map(|c| c * intensity)
}

fn unit(v: [f64; 3]) -> [f64; 3] {
    let l = (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]).sqrt();
    v.map(|c| c / l)
}

fn dot(a: [f64; 3], b: [f64; 3]) -> f64 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

impl SceneLights {
    /// Lights of the web world map, roblox style (see module docs).
    #[must_use]
    pub fn web_roblox() -> Self {
        Self {
            ambient: scaled(0x00ff_ffff, 0.3),
            hemi_sky: scaled(0x00ff_ffff, 1.05),
            hemi_ground: scaled(0x0088_cc88, 1.05),
            hemi_direction: [0.0, 1.0, 0.0],
            directional: [
                DirLight {
                    color: scaled(0x00ff_fef0, 1.25),
                    direction: unit([60.0, 100.0, 40.0]),
                },
                DirLight {
                    color: scaled(0x00bc_d4ff, 0.35),
                    direction: unit([-50.0, 60.0, -30.0]),
                },
            ],
        }
    }

    /// Lambert irradiance (before the `diffuse / π` factor) at unit normal `n`.
    #[must_use]
    pub fn irradiance(&self, n: [f64; 3]) -> [f64; 3] {
        let w = 0.5 * dot(n, self.hemi_direction) + 0.5;
        let mut out = [0.0; 3];
        for (k, o) in out.iter_mut().enumerate() {
            *o = self.ambient[k]
                + self.hemi_ground[k]
                + (self.hemi_sky[k] - self.hemi_ground[k]) * w;
        }
        for d in &self.directional {
            let ndl = dot(n, d.direction).clamp(0.0, 1.0);
            for (k, o) in out.iter_mut().enumerate() {
                *o += ndl * d.color[k];
            }
        }
        out
    }

    /// Linear outgoing colour of a Lambert surface with linear `albedo`.
    #[must_use]
    pub fn lambert(&self, albedo: [f64; 3], n: [f64; 3]) -> [f64; 3] {
        let irr = self.irradiance(n);
        [0, 1, 2].map(|k| albedo[k] * std::f64::consts::FRAC_1_PI * irr[k])
    }

    /// Uniform block layout of `terrain.wgsl` after the view-projection:
    /// ambient, hemi sky, hemi ground, hemi dir, sun colour, sun dir, fill
    /// colour, fill dir (each `vec4<f32>`, `w` unused).
    #[must_use]
    #[allow(clippy::cast_possible_truncation)]
    pub fn uniform_floats(&self) -> Vec<f32> {
        let mut v = Vec::with_capacity(32);
        let mut push =
            |a: [f64; 3]| v.extend_from_slice(&[a[0] as f32, a[1] as f32, a[2] as f32, 0.0]);
        push(self.ambient);
        push(self.hemi_sky);
        push(self.hemi_ground);
        push(self.hemi_direction);
        for d in &self.directional {
            push(d.color);
            push(d.direction);
        }
        v
    }
}
