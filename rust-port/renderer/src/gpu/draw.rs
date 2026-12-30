//! Generic mesh draw of the world map (R-CLAUDE-R3D-JEDNOSTKI-A): one
//! pipeline family (`terrain.wgsl`) for every lit / unlit mesh batch — the
//! terrain build ([`super::terrain`]) and the exported scene trees of unit
//! tokens and city models ([`super::objects`]).
//!
//! Draw order follows three.js r169 `WebGLRenderer` (`projectObject` +
//! `WebGLRenderList.sort`): first every opaque batch, stably sorted by
//! `renderOrder` (three's further sort keys — program, material id, z — only
//! reorder draws whose result the depth test already decides); then every
//! transparent batch, sorted by `renderOrder`, then back to front by the
//! view depth of the geometry bounding-box centre for a mesh (three r169
//! `geometry.boundingSphere.center` → `applyMatrix4(matrixWorld)`), of the
//! object origin otherwise (sprites, `setFromMatrixPosition`), then
//! `applyMatrix4(_projScreenMatrix)`, clip `z` (not divided by `w`) descending.
//!
//! Material state per batch ([`BatchMaterial`]): `side` → face culling,
//! `transparent` → three `NormalBlending` (`SRC_ALPHA, ONE_MINUS_SRC_ALPHA`
//! for colour, `ONE, ONE_MINUS_SRC_ALPHA` for alpha), `depthWrite`,
//! `depthTest` (`LessEqual`, three's default `LessEqualDepth`). A world
//! matrix with a negative determinant flips the front face, as three does
//! (`object.matrixWorld.determinant() < 0` → `setFlipSided`).
//!
//! R-CLAUDE-R3D-JEDNOSTKI-B adds, per batch:
//! - the shading model ([`Shading`]): `MeshBasicMaterial` (unlit),
//!   `MeshLambertMaterial`, `MeshPhongMaterial` (three r169
//!   `RE_Direct_BlinnPhong`: `F_Schlick(specular, 1, v·h) × 0.25 ×
//!   D_BlinnPhong(shininess, n·h)`) and `MeshStandardMaterial` /
//!   `MeshPhysicalMaterial` (three r169 `RE_Direct_Physical`: GGX with
//!   `V_GGX_SmithCorrelated`, `D_GGX`, `F_Schlick`; `diffuseColor = color ×
//!   (1 − metalness)`, `specularColor = mix(0.04, color, metalness)`,
//!   `specularF90 = 1`, `roughness = min(max(roughness, 0.0525) +
//!   geometryRoughness, 1)` with `geometryRoughness` from the screen
//!   derivatives of the view-space normal). Indirect light (ambient +
//!   hemisphere) is diffuse only for every lit model: without an
//!   environment map three's `iblIrradiance` and `radiance` are zero, so
//!   `RE_IndirectSpecular_Physical` adds nothing;
//! - `material.polygonOffset` (`gl.polygonOffset(factor, units)`) as the
//!   pipeline depth bias (`slope_scale = factor`, `constant = units`);
//! - an optional colour map ([`BatchTexture`]): RGBA8 upload with a mip
//!   chain, three's default sampler (`LinearFilter` magnification,
//!   `LinearMipmapLinearFilter` minification, `ClampToEdgeWrapping`), UVs
//!   with three's default `flipY`, `diffuseColor *= texture(map, uv)`;
//! - the primitive topology ([`BatchTopology`]): triangles or line segments
//!   (`THREE.LineLoop` closed into a segment list, 1 px wide like WebGL).

use std::collections::HashMap;
use std::time::Instant;

use super::context::GpuContext;
use super::effects::{
    casts_shadow, receives_fog, receives_shadow, shadow_scene_key, FrameEffects, ShadowMapCache,
    ShadowSettings,
};
use super::error::GpuError;
use super::image::RgbaImage;
use super::lighting::SceneLights;
use super::offscreen::{read_texture_rgba8, view_proj_wgpu};
use crate::pick::camera::PickCamera;
use crate::pick::three::{Mat4, Vec3};
use crate::scene::FigureLod;

/// The camera of one mesh pass: three `matrixWorld` + `projectionMatrix`
/// for a `width × height` target (R-CLAUDE-R3D-BITWA-D). The world map uses
/// [`PickCamera`]; the battle uses its free `BattleCamera`
/// ([`super::battle`]).
pub trait DrawCamera {
    /// `(matrixWorld, projectionMatrix)` for a `width × height` target.
    fn view_matrices(&self, width: u32, height: u32) -> (Mat4, Mat4);
}

impl DrawCamera for PickCamera {
    fn view_matrices(&self, width: u32, height: u32) -> (Mat4, Mat4) {
        let m = self.matrices(f64::from(width), f64::from(height));
        (m.world, m.projection)
    }
}

/// Colour format of the world-map target: plain RGBA8; the shader encodes
/// sRGB itself (three `linearToOutputTexel`), so blending works on encoded
/// values like WebGL drawing into the canvas.
pub const MESH_TARGET_FORMAT: wgpu::TextureFormat = wgpu::TextureFormat::Rgba8Unorm;

/// Depth format of the world-map pass.
pub const MESH_DEPTH_FORMAT: wgpu::TextureFormat = wgpu::TextureFormat::Depth32Float;

/// WGSL source of the mesh pipeline.
pub const MESH_WGSL: &str = include_str!("terrain.wgsl");

/// Floats per instance: matrix (16), colour/opacity (4), emissive/flags (4),
/// normal matrix columns (3 × 4), specular/shininess (4) and metalness /
/// roughness / model (4).
const INSTANCE_FLOATS: usize = 44;

/// `vec4` attributes per instance.
const INSTANCE_VEC4S: usize = INSTANCE_FLOATS / 4;

/// Floats per vertex: position (3), linear vertex colour (3), normal (3)
/// and uv (2).
const VERTEX_FLOATS: usize = 11;

/// Shader flag: `MeshBasicMaterial` (no lighting).
const FLAG_UNLIT: u32 = 1;
/// Shader flag: smooth shading with the vertex normals.
const FLAG_SMOOTH: u32 = 2;
/// Shader flag: opaque material (three `#define OPAQUE`: alpha written as 1).
const FLAG_OPAQUE: u32 = 4;
/// Shader flag: the batch receives the sun shadow (three `receiveShadow`).
const FLAG_RECEIVE_SHADOW: u32 = 8;
/// Shader flag: the batch ignores the scene fog (three `material.fog = false`).
const FLAG_NO_FOG: u32 = 16;

/// Shading model ids of the shader (`pbr.z`).
const MODEL_LAMBERT: f32 = 0.0;
const MODEL_PHONG: f32 = 1.0;
const MODEL_STANDARD: f32 = 2.0;
const MODEL_EMISSIVE_MAP: f32 = 3.0;

/// Lighting model of a batch (three material class).
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Shading {
    /// `MeshBasicMaterial` / `LineBasicMaterial`: colour without lighting.
    Unlit,
    /// `MeshLambertMaterial`.
    Lambert,
    /// `MeshPhongMaterial`: linear `specular` colour and `shininess`.
    Phong {
        /// `material.specular` (linear).
        specular: [f32; 3],
        /// `material.shininess`.
        shininess: f32,
    },
    /// `MeshStandardMaterial` (and `MeshPhysicalMaterial` with its default
    /// `ior = 1.5`, `specularIntensity = 1`, which gives the same `F0 = 0.04`).
    Standard {
        /// `material.metalness`.
        metalness: f32,
        /// `material.roughness`.
        roughness: f32,
    },
    /// `makeFlatMaterial` (`unitStatPlate.ts:379-393`): a black
    /// `MeshStandardMaterial` (`roughness` 1, `metalness` 0) whose batch colour
    /// is `emissive` and whose map is both `map` and `emissiveMap`: the output
    /// is `colour × texel` plus the specular light of a black dielectric.
    EmissiveMap,
}

impl Shading {
    /// Three r169 defaults of `MeshPhongMaterial`: `specular = 0x111111`
    /// (linear), `shininess = 30`.
    #[must_use]
    #[allow(clippy::cast_possible_truncation)]
    pub fn phong_default() -> Self {
        let s = crate::terrain::color::srgb_to_linear(f64::from(0x11u8) / 255.0) as f32;
        Self::Phong {
            specular: [s; 3],
            shininess: 30.0,
        }
    }

    /// `true` for [`Shading::Unlit`].
    #[must_use]
    pub const fn is_unlit(self) -> bool {
        matches!(self, Self::Unlit)
    }

    /// `(specular rgb + shininess, metalness / roughness / model / 0)`.
    fn instance_params(self) -> ([f32; 4], [f32; 4]) {
        match self {
            Self::Unlit | Self::Lambert => ([0.0; 4], [0.0, 1.0, MODEL_LAMBERT, 0.0]),
            Self::Phong {
                specular,
                shininess,
            } => (
                [specular[0], specular[1], specular[2], shininess],
                [0.0, 1.0, MODEL_PHONG, 0.0],
            ),
            Self::Standard {
                metalness,
                roughness,
            } => ([0.0; 4], [metalness, roughness, MODEL_STANDARD, 0.0]),
            Self::EmissiveMap => ([0.0; 4], [0.0, 1.0, MODEL_EMISSIVE_MAP, 0.0]),
        }
    }
}

/// Primitive topology of a batch.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum BatchTopology {
    /// Triangle list.
    Triangles,
    /// Line segment list (index pairs).
    Lines,
}

/// A colour map of a batch (`material.map`), uploaded as RGBA8.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct BatchTexture {
    /// Width in texels.
    pub width: u32,
    /// Height in texels.
    pub height: u32,
    /// RGBA8 texels, row 0 = top row of the image.
    pub rgba: Vec<u8>,
    /// `texture.colorSpace === SRGBColorSpace`: texels are decoded from sRGB
    /// when sampled; otherwise (`NoColorSpace`, three's default for a
    /// `CanvasTexture`) they are used as they are.
    pub srgb: bool,
    /// `texture.flipY` (three default `true`): `uv.y = 0` is the bottom row.
    pub flip_y: bool,
    /// Minification through a mip chain (three's default
    /// `LinearMipmapLinearFilter` with `generateMipmaps`); `false` for
    /// `minFilter = LinearFilter` (only level 0 is uploaded and sampled,
    /// e.g. the city badge and yield label canvases, R-CLAUDE-R3D-ETYKIETY-A).
    pub mipmaps: bool,
}

impl BatchTexture {
    /// Number of mip levels of a full chain down to 1 × 1.
    #[must_use]
    pub fn mip_level_count(&self) -> u32 {
        if !self.mipmaps {
            return 1;
        }
        32 - self.width.max(self.height).max(1).leading_zeros()
    }

    /// Mip chain (level 0 first) by 2 × 2 box filtering (in linear space for
    /// an sRGB texture), like `gl.generateMipmap`.
    #[must_use]
    #[allow(
        clippy::cast_possible_truncation,
        clippy::cast_sign_loss,
        clippy::many_single_char_names
    )]
    pub fn mip_chain(&self) -> Vec<(u32, u32, Vec<u8>)> {
        use crate::terrain::color::{linear_to_srgb, srgb_to_linear};
        let decode = |v: u8, c: usize| {
            let f = f64::from(v) / 255.0;
            if self.srgb && c < 3 {
                srgb_to_linear(f)
            } else {
                f
            }
        };
        let encode = |f: f64, c: usize| {
            let g = if self.srgb && c < 3 {
                linear_to_srgb(f)
            } else {
                f
            };
            (g.clamp(0.0, 1.0) * 255.0).round() as u8
        };
        let mut out = vec![(self.width, self.height, self.rgba.clone())];
        if !self.mipmaps {
            return out;
        }
        while let Some((w, h, data)) = out.last() {
            if *w <= 1 && *h <= 1 {
                break;
            }
            let (w, h) = (*w, *h);
            let (nw, nh) = ((w / 2).max(1), (h / 2).max(1));
            let mut next = Vec::with_capacity((nw * nh * 4) as usize);
            for y in 0..nh {
                for x in 0..nw {
                    for c in 0..4 {
                        let mut sum = 0.0;
                        let mut n = 0.0;
                        for (dx, dy) in [(0, 0), (1, 0), (0, 1), (1, 1)] {
                            let sx = (x * 2 + dx).min(w - 1);
                            let sy = (y * 2 + dy).min(h - 1);
                            sum += decode(data[((sy * w + sx) * 4) as usize + c], c);
                            n += 1.0;
                        }
                        next.push(encode(sum / n, c));
                    }
                }
            }
            out.push((nw, nh, next));
        }
        out
    }
}

/// Which faces a batch culls (three `material.side`).
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum FaceSide {
    /// `FrontSide`: back faces culled.
    Front,
    /// `BackSide`: front faces culled.
    Back,
    /// `DoubleSide`: nothing culled.
    Double,
}

/// Shading and fixed-function state of one batch.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct BatchMaterial {
    /// Lighting model.
    pub shading: Shading,
    /// Flat shading (face normal); otherwise the vertex normals are used.
    pub flat: bool,
    /// Linear emissive colour (added after lighting; lit models only).
    pub emissive: [f32; 3],
    /// `material.opacity` (used when `transparent`).
    pub opacity: f32,
    /// `material.transparent`.
    pub transparent: bool,
    /// `material.depthWrite`.
    pub depth_write: bool,
    /// `material.depthTest`.
    pub depth_test: bool,
    /// `material.side`.
    pub side: FaceSide,
    /// `material.polygonOffset` as (`polygonOffsetFactor`,
    /// `polygonOffsetUnits`); `None` when disabled.
    pub polygon_offset: Option<(f32, f32)>,
}

impl BatchMaterial {
    /// Opaque, flat-shaded, front-side Lambert (every terrain material).
    #[must_use]
    pub const fn lambert_flat() -> Self {
        Self {
            shading: Shading::Lambert,
            flat: true,
            emissive: [0.0; 3],
            opacity: 1.0,
            transparent: false,
            depth_write: true,
            depth_test: true,
            side: FaceSide::Front,
            polygon_offset: None,
        }
    }
}

/// One instanced draw: shared geometry, per-instance matrix + colour and the
/// material state.
#[derive(Clone, Debug, PartialEq)]
pub struct MeshBatch {
    /// Source of the batch, for diagnostics (`"prism:Laka"`, `"unit:u1#3"`...).
    pub label: String,
    /// Vertex positions, xyz per vertex.
    pub positions: Vec<f32>,
    /// Linear vertex colours, rgb per vertex (white without a `color` attribute).
    pub vertex_colors: Vec<f32>,
    /// Vertex normals, xyz per vertex (empty: flat shading only).
    pub normals: Vec<f32>,
    /// UVs, uv per vertex (empty: no map coordinates).
    pub uvs: Vec<f32>,
    /// Triangle list indices (generated `0..n` for a non-indexed mesh), or
    /// segment index pairs for [`BatchTopology::Lines`].
    pub indices: Vec<u32>,
    /// Primitive topology.
    pub topology: BatchTopology,
    /// Colour map (`material.map`).
    pub texture: Option<BatchTexture>,
    /// Instance world matrices (column-major).
    pub matrices: Vec<[f32; 16]>,
    /// Instance colours: linear `material.color × instanceColor`.
    pub colors: Vec<[f32; 3]>,
    /// Material state.
    pub material: BatchMaterial,
    /// `object.renderOrder`.
    pub render_order: i32,
    /// Local-space point whose view depth orders this batch among the
    /// transparent ones: three r169 `projectObject` takes
    /// `geometry.boundingSphere.center` for a `Mesh` / `Line` (the centre of
    /// the position bounding box, `Sphere.setFromBufferAttribute`), the object
    /// origin for a `Sprite`. `None` = the object origin. For an
    /// `InstancedMesh` (more than one matrix) a `Some` makes the sort point
    /// the centre of `InstancedMesh.computeBoundingSphere` (the union of the
    /// geometry sphere under every instance matrix), see [`view_depth`].
    pub sort_center: Option<[f64; 3]>,
    /// World sort point in `f64` of a batch with one matrix: `sort_center`
    /// under the `matrixWorld` three sorts with (`f64`), while `matrices` hold
    /// its `f32` copy for the GPU. Two objects closer in depth than an `f32`
    /// ulp (selection ring and route tube on flat land: 3e-9) sort wrong from
    /// the copy (R-CLAUDE-R3D-D1-PODSWIETLENIE-ZASIEGU-HIGH-20261224).
    /// `None` = computed from `matrices` (identity or `InstancedMesh`, whose
    /// instance matrices are `f32` in the web too). Code that replaces
    /// `matrices` must reset it.
    pub sort_point: Option<[f64; 3]>,
    /// The far version of a figure mesh: drawn instead of `indices` in the
    /// colour pass while the figure is small on screen (`lodMesh`,
    /// `kamien-roblox-g1.ts`). The shadow pass keeps `indices`, like three.
    pub figure_lod: Option<FigureLod>,
}

/// `geometry.computeBoundingSphere().center` of a flat `xyz` position list:
/// the centre of its bounding box (three r169 `BufferGeometry
/// .computeBoundingSphere`, `box.setFromBufferAttribute` →
/// `box.getCenter`, all in `f64`); `None` for an empty list (three: centre
/// `(0, 0, 0)`).
#[must_use]
pub fn geometry_bounds_center(positions: &[f32]) -> Option<[f64; 3]> {
    let mut min = [f32::INFINITY; 3];
    let mut max = [f32::NEG_INFINITY; 3];
    for p in positions.chunks_exact(3) {
        for k in 0..3 {
            min[k] = min[k].min(p[k]);
            max[k] = max[k].max(p[k]);
        }
    }
    if min[0] > max[0] {
        return None;
    }
    Some(std::array::from_fn(|k| {
        (f64::from(min[k]) + f64::from(max[k])) * 0.5
    }))
}

/// `sort_point` of a mesh: `center` (default: the origin) under its `f64`
/// `matrixWorld` (column-major elements).
#[must_use]
pub(super) fn world_sort_point(world: &[f64; 16], center: Option<[f64; 3]>) -> [f64; 3] {
    apply_point(world, center.unwrap_or([0.0; 3]))
}

/// `_projScreenMatrix` of three (`projectionMatrix × matrixWorldInverse`,
/// `f64`) of a camera given by its `matrixWorld` and `projectionMatrix`: the
/// matrix for [`draw_order`].
#[must_use]
pub fn sort_view_proj(world: &Mat4, projection: &Mat4) -> [f64; 16] {
    Mat4::multiply(projection, &world.invert()).e
}

fn normal_matrix(m: &[f32; 16]) -> [[f32; 4]; 3] {
    // Upper 3x3, column-major: a[c][r].
    let a: [[f64; 3]; 3] =
        std::array::from_fn(|c| std::array::from_fn(|r| f64::from(m[c * 4 + r])));
    // Inverse transpose = cofactor matrix / det.
    let cof =
        |r0: usize, r1: usize, c0: usize, c1: usize| a[c0][r0] * a[c1][r1] - a[c1][r0] * a[c0][r1];
    // Cofactor C[r][c] of element (row r, column c).
    let c = [
        [cof(1, 2, 1, 2), -cof(1, 2, 0, 2), cof(1, 2, 0, 1)],
        [-cof(0, 2, 1, 2), cof(0, 2, 0, 2), -cof(0, 2, 0, 1)],
        [cof(0, 1, 1, 2), -cof(0, 1, 0, 2), cof(0, 1, 0, 1)],
    ];
    let det = a[0][0] * c[0][0] + a[1][0] * c[0][1] + a[2][0] * c[0][2];
    let inv = if det.abs() > f64::EPSILON {
        1.0 / det
    } else {
        0.0
    };
    // (M^-1)^T = C / det; column `col` of it holds C[r][col] for r = 0..3.
    #[allow(clippy::cast_possible_truncation)]
    std::array::from_fn(|col| {
        [
            (c[0][col] * inv) as f32,
            (c[1][col] * inv) as f32,
            (c[2][col] * inv) as f32,
            0.0,
        ]
    })
}

/// Determinant of the upper 3x3 of a column-major matrix.
#[must_use]
pub fn det3(m: &[f32; 16]) -> f64 {
    let e = |c: usize, r: usize| f64::from(m[c * 4 + r]);
    e(0, 0) * (e(1, 1) * e(2, 2) - e(2, 1) * e(1, 2))
        - e(1, 0) * (e(0, 1) * e(2, 2) - e(2, 1) * e(0, 2))
        + e(2, 0) * (e(0, 1) * e(1, 2) - e(1, 1) * e(0, 2))
}

/// Below this height on screen (px) a figure is drawn in its far version
/// (`DETAIL_MIN_PX`, `kamien-roblox-g1.ts`).
pub const DETAIL_MIN_PX: f64 = 105.0;

impl MeshBatch {
    /// The indices the colour pass draws for a `height_px` tall target under
    /// the camera: the far version of a figure mesh smaller than
    /// [`DETAIL_MIN_PX`] (`figurePx`: `h * vh / (2 d tan(fov / 2)) * zoom`,
    /// with `d` the distance from the camera to the mesh origin and `h` the
    /// figure height under the mesh's largest scale), else `indices`.
    #[must_use]
    pub fn colour_indices(&self, camera: &Mat4, projection: &Mat4, height_px: u32) -> &[u32] {
        let (Some(lod), Some(m)) = (&self.figure_lod, self.matrices.first()) else {
            return &self.indices;
        };
        let w = |i: usize| f64::from(m[i]);
        let axis = |c: usize| w(c) * w(c) + w(c + 1) * w(c + 1) + w(c + 2) * w(c + 2);
        let scale = axis(0).max(axis(4)).max(axis(8)).sqrt();
        let [dx, dy, dz] = [0, 1, 2].map(|k| w(12 + k) - camera.e[12 + k]);
        let d = (dx * dx + dy * dy + dz * dz).sqrt();
        // `projection.e[5]` is `zoom / tan(fov / 2)` (negated by a mirrored camera).
        let cot = projection.e[5].abs();
        let px = lod.height * scale * f64::from(height_px) * cot / (2.0 * d.max(1e-4));
        if px < DETAIL_MIN_PX {
            &lod.far
        } else {
            &self.indices
        }
    }

    fn vertex_bytes(&self) -> Vec<u8> {
        let n = self.positions.len() / 3;
        let mut floats = Vec::with_capacity(n * VERTEX_FLOATS);
        for i in 0..n {
            floats.extend_from_slice(&self.positions[i * 3..i * 3 + 3]);
            match self.vertex_colors.get(i * 3..i * 3 + 3) {
                Some(c) => floats.extend_from_slice(c),
                None => floats.extend_from_slice(&[1.0; 3]),
            }
            match self.normals.get(i * 3..i * 3 + 3) {
                Some(c) => floats.extend_from_slice(c),
                None => floats.extend_from_slice(&[0.0, 1.0, 0.0]),
            }
            let flip = self.texture.as_ref().is_some_and(|t| t.flip_y);
            match self.uvs.get(i * 2..i * 2 + 2) {
                // wgpu `v = 0` is the first uploaded row (top of the image);
                // three `flipY` puts the top row at `uv.y = 1`.
                Some(uv) => {
                    floats.extend_from_slice(&[uv[0], if flip { 1.0 - uv[1] } else { uv[1] }])
                }
                None => floats.extend_from_slice(&[0.0, 0.0]),
            }
        }
        floats.iter().flat_map(|f| f.to_le_bytes()).collect()
    }

    fn flags(&self) -> u32 {
        let mut f = 0;
        if self.material.shading.is_unlit() {
            f |= FLAG_UNLIT;
        }
        if !self.material.transparent {
            f |= FLAG_OPAQUE;
        }
        if !self.material.flat && self.normals.len() == self.positions.len() {
            f |= FLAG_SMOOTH;
        }
        if receives_shadow(self) {
            f |= FLAG_RECEIVE_SHADOW;
        }
        if !receives_fog(self) {
            f |= FLAG_NO_FOG;
        }
        f
    }

    #[allow(clippy::cast_precision_loss)] // flags are tiny integers
    fn instance_bytes(&self) -> Vec<u8> {
        let opacity = if self.material.transparent {
            self.material.opacity
        } else {
            1.0
        };
        let e = self.material.emissive;
        let flags = self.flags() as f32;
        let (spec, pbr) = self.material.shading.instance_params();
        let mut floats = Vec::with_capacity(self.matrices.len() * INSTANCE_FLOATS);
        for (m, c) in self.matrices.iter().zip(&self.colors) {
            floats.extend_from_slice(m);
            floats.extend_from_slice(&[c[0], c[1], c[2], opacity]);
            floats.extend_from_slice(&[e[0], e[1], e[2], flags]);
            for col in normal_matrix(m) {
                floats.extend_from_slice(&col);
            }
            floats.extend_from_slice(&spec);
            floats.extend_from_slice(&pbr);
        }
        floats.iter().flat_map(|f| f.to_le_bytes()).collect()
    }

    /// Whether the first instance mirrors (negative determinant): three then
    /// swaps the front face of the whole draw.
    fn flipped(&self) -> bool {
        self.matrices.first().is_some_and(|m| det3(m) < 0.0)
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
struct PipelineKey {
    topology: BatchTopology,
    /// Depth bias: (`constant`, `slope_scale` bits), zero when disabled.
    bias: (i32, u32),
    side: FaceSide,
    flipped: bool,
    transparent: bool,
    depth_write: bool,
    depth_test: bool,
    /// MSAA sample count of the mesh pass ([`GpuContext::msaa_samples`]).
    samples: u32,
}

impl PipelineKey {
    /// `mirrored`: the projection flips the frame, which reverses the winding.
    fn of(b: &MeshBatch, samples: u32, mirrored: bool) -> Self {
        let bias = match (b.topology, b.material.polygon_offset) {
            // wgpu accepts a depth bias on triangle topologies only (and
            // WebGL's POLYGON_OFFSET_FILL does not affect lines either).
            (BatchTopology::Triangles, Some((factor, units))) => {
                #[allow(clippy::cast_possible_truncation)]
                let constant = units.round() as i32;
                (constant, factor.to_bits())
            }
            _ => (0, 0.0f32.to_bits()),
        };
        Self {
            topology: b.topology,
            bias,
            side: b.material.side,
            flipped: b.flipped() ^ mirrored,
            transparent: b.material.transparent,
            depth_write: b.material.depth_write,
            depth_test: b.material.depth_test,
            samples,
        }
    }
}

pub(super) fn check_size(ctx: &GpuContext, width: u32, height: u32) -> Result<(), GpuError> {
    let max = ctx.device.limits().max_texture_dimension_2d;
    if width == 0 || height == 0 || width > max || height > max {
        return Err(GpuError::InvalidSize { width, height, max });
    }
    Ok(())
}

fn buffer_init(
    ctx: &GpuContext,
    label: &str,
    bytes: &[u8],
    usage: wgpu::BufferUsages,
) -> wgpu::Buffer {
    let buffer = ctx.device.create_buffer(&wgpu::BufferDescriptor {
        label: Some(label),
        size: bytes.len() as u64,
        usage: usage | wgpu::BufferUsages::COPY_DST,
        mapped_at_creation: false,
    });
    ctx.queue.write_buffer(&buffer, 0, bytes);
    buffer
}

fn target_texture(
    device: &wgpu::Device,
    label: &str,
    width: u32,
    height: u32,
    format: wgpu::TextureFormat,
    usage: wgpu::TextureUsages,
) -> wgpu::Texture {
    target_texture_ms(device, label, width, height, format, usage, 1)
}

fn target_texture_ms(
    device: &wgpu::Device,
    label: &str,
    width: u32,
    height: u32,
    format: wgpu::TextureFormat,
    usage: wgpu::TextureUsages,
    sample_count: u32,
) -> wgpu::Texture {
    device.create_texture(&wgpu::TextureDescriptor {
        label: Some(label),
        size: wgpu::Extent3d {
            width,
            height,
            depth_or_array_layers: 1,
        },
        mip_level_count: 1,
        sample_count,
        dimension: wgpu::TextureDimension::D2,
        format,
        usage,
        view_formats: &[],
    })
}

fn bind_group_layout(device: &wgpu::Device) -> wgpu::BindGroupLayout {
    device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
        label: Some("mesh bind group layout"),
        entries: &[wgpu::BindGroupLayoutEntry {
            binding: 0,
            visibility: wgpu::ShaderStages::VERTEX_FRAGMENT,
            ty: wgpu::BindingType::Buffer {
                ty: wgpu::BufferBindingType::Uniform,
                has_dynamic_offset: false,
                min_binding_size: None,
            },
            count: None,
        }],
    })
}

fn map_bind_group_layout(device: &wgpu::Device) -> wgpu::BindGroupLayout {
    device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
        label: Some("mesh map bind group layout"),
        entries: &[
            wgpu::BindGroupLayoutEntry {
                binding: 0,
                visibility: wgpu::ShaderStages::FRAGMENT,
                ty: wgpu::BindingType::Texture {
                    sample_type: wgpu::TextureSampleType::Float { filterable: true },
                    view_dimension: wgpu::TextureViewDimension::D2,
                    multisampled: false,
                },
                count: None,
            },
            wgpu::BindGroupLayoutEntry {
                binding: 1,
                visibility: wgpu::ShaderStages::FRAGMENT,
                ty: wgpu::BindingType::Sampler(wgpu::SamplerBindingType::Filtering),
                count: None,
            },
        ],
    })
}

/// Three's default texture sampler: `LinearFilter` magnification,
/// `LinearMipmapLinearFilter` minification, `ClampToEdgeWrapping`.
fn map_sampler(device: &wgpu::Device) -> wgpu::Sampler {
    device.create_sampler(&wgpu::SamplerDescriptor {
        label: Some("mesh map sampler"),
        address_mode_u: wgpu::AddressMode::ClampToEdge,
        address_mode_v: wgpu::AddressMode::ClampToEdge,
        address_mode_w: wgpu::AddressMode::ClampToEdge,
        mag_filter: wgpu::FilterMode::Linear,
        min_filter: wgpu::FilterMode::Linear,
        mipmap_filter: wgpu::MipmapFilterMode::Linear,
        ..Default::default()
    })
}

/// Uploads `tex` with its mip chain.
fn upload_texture(ctx: &GpuContext, tex: &BatchTexture) -> wgpu::Texture {
    let chain = tex.mip_chain();
    let texture = ctx.device.create_texture(&wgpu::TextureDescriptor {
        label: Some("mesh map"),
        size: wgpu::Extent3d {
            width: tex.width,
            height: tex.height,
            depth_or_array_layers: 1,
        },
        mip_level_count: u32::try_from(chain.len()).unwrap_or(1),
        sample_count: 1,
        dimension: wgpu::TextureDimension::D2,
        format: if tex.srgb {
            wgpu::TextureFormat::Rgba8UnormSrgb
        } else {
            wgpu::TextureFormat::Rgba8Unorm
        },
        usage: wgpu::TextureUsages::TEXTURE_BINDING | wgpu::TextureUsages::COPY_DST,
        view_formats: &[],
    });
    for (level, (w, h, data)) in chain.iter().enumerate() {
        ctx.queue.write_texture(
            wgpu::TexelCopyTextureInfo {
                texture: &texture,
                mip_level: u32::try_from(level).unwrap_or(0),
                origin: wgpu::Origin3d::ZERO,
                aspect: wgpu::TextureAspect::All,
            },
            data,
            wgpu::TexelCopyBufferLayout {
                offset: 0,
                bytes_per_row: Some(w * 4),
                rows_per_image: Some(*h),
            },
            wgpu::Extent3d {
                width: *w,
                height: *h,
                depth_or_array_layers: 1,
            },
        );
    }
    texture
}

fn create_pipeline(
    device: &wgpu::Device,
    layout: &wgpu::PipelineLayout,
    module: &wgpu::ShaderModule,
    key: PipelineKey,
) -> wgpu::RenderPipeline {
    let vertex_attrs: [wgpu::VertexAttribute; 4] = std::array::from_fn(|i| wgpu::VertexAttribute {
        format: if i < 3 {
            wgpu::VertexFormat::Float32x3
        } else {
            wgpu::VertexFormat::Float32x2
        },
        offset: (i * 12) as u64,
        // Locations 0..=2 (position, colour, normal) and 14 (uv).
        shader_location: if i < 3 {
            u32::try_from(i).unwrap_or(0)
        } else {
            14
        },
    });
    let instance_attrs: [wgpu::VertexAttribute; INSTANCE_VEC4S] =
        std::array::from_fn(|i| wgpu::VertexAttribute {
            format: wgpu::VertexFormat::Float32x4,
            offset: (i * 16) as u64,
            shader_location: u32::try_from(i + 3).unwrap_or(3),
        });
    let buffers = [
        Some(wgpu::VertexBufferLayout {
            array_stride: (VERTEX_FLOATS * 4) as u64,
            step_mode: wgpu::VertexStepMode::Vertex,
            attributes: &vertex_attrs,
        }),
        Some(wgpu::VertexBufferLayout {
            array_stride: (INSTANCE_FLOATS * 4) as u64,
            step_mode: wgpu::VertexStepMode::Instance,
            attributes: &instance_attrs,
        }),
    ];
    let cull_mode = match (key.topology, key.side) {
        (BatchTopology::Lines, _) | (_, FaceSide::Double) => None,
        (_, FaceSide::Front) => Some(wgpu::Face::Back),
        (_, FaceSide::Back) => Some(wgpu::Face::Front),
    };
    let blend = key.transparent.then_some(wgpu::BlendState {
        color: wgpu::BlendComponent {
            src_factor: wgpu::BlendFactor::SrcAlpha,
            dst_factor: wgpu::BlendFactor::OneMinusSrcAlpha,
            operation: wgpu::BlendOperation::Add,
        },
        alpha: wgpu::BlendComponent {
            src_factor: wgpu::BlendFactor::One,
            dst_factor: wgpu::BlendFactor::OneMinusSrcAlpha,
            operation: wgpu::BlendOperation::Add,
        },
    });
    device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
        label: Some("mesh pipeline"),
        layout: Some(layout),
        vertex: wgpu::VertexState {
            module,
            entry_point: Some("vs_main"),
            compilation_options: wgpu::PipelineCompilationOptions::default(),
            buffers: &buffers,
        },
        primitive: wgpu::PrimitiveState {
            topology: match key.topology {
                BatchTopology::Triangles => wgpu::PrimitiveTopology::TriangleList,
                BatchTopology::Lines => wgpu::PrimitiveTopology::LineList,
            },
            front_face: if key.flipped {
                wgpu::FrontFace::Cw
            } else {
                wgpu::FrontFace::Ccw
            },
            cull_mode,
            ..Default::default()
        },
        depth_stencil: Some(wgpu::DepthStencilState {
            format: MESH_DEPTH_FORMAT,
            depth_write_enabled: Some(key.depth_write),
            depth_compare: Some(if key.depth_test {
                wgpu::CompareFunction::LessEqual
            } else {
                wgpu::CompareFunction::Always
            }),
            stencil: wgpu::StencilState::default(),
            bias: wgpu::DepthBiasState {
                constant: key.bias.0,
                slope_scale: f32::from_bits(key.bias.1),
                clamp: 0.0,
            },
        }),
        multisample: wgpu::MultisampleState {
            count: key.samples,
            ..Default::default()
        },
        fragment: Some(wgpu::FragmentState {
            module,
            entry_point: Some("fs_main"),
            compilation_options: wgpu::PipelineCompilationOptions::default(),
            targets: &[Some(wgpu::ColorTargetState {
                format: MESH_TARGET_FORMAT,
                blend,
                write_mask: wgpu::ColorWrites::ALL,
            })],
        }),
        multiview_mask: None,
        cache: None,
    })
}

fn shadow_bind_group_layout(device: &wgpu::Device) -> wgpu::BindGroupLayout {
    device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
        label: Some("sun shadow bind group layout"),
        entries: &[wgpu::BindGroupLayoutEntry {
            binding: 0,
            visibility: wgpu::ShaderStages::FRAGMENT,
            ty: wgpu::BindingType::Texture {
                sample_type: wgpu::TextureSampleType::Depth,
                view_dimension: wgpu::TextureViewDimension::D2,
                multisampled: false,
            },
            count: None,
        }],
    })
}

/// WGSL source of the shadow (depth-only) pass.
pub const SHADOW_WGSL: &str = include_str!("shadow.wgsl");

/// Culling of a caster in the shadow pass: three `shadowSide` renders the
/// opposite side of single-sided materials (`FrontSide` → back faces).
fn shadow_cull(side: FaceSide) -> Option<wgpu::Face> {
    match side {
        FaceSide::Front => Some(wgpu::Face::Front),
        FaceSide::Back => Some(wgpu::Face::Back),
        FaceSide::Double => None,
    }
}

/// Clears `view` to depth 1 and, with `shadow` set, draws the depth of every
/// caster of `batches` seen from the light camera.
#[allow(clippy::cast_possible_truncation)]
fn encode_shadow_pass(
    ctx: &GpuContext,
    encoder: &mut wgpu::CommandEncoder,
    view: &wgpu::TextureView,
    shadow: Option<&ShadowSettings>,
    batches: &[MeshBatch],
) {
    let device = &ctx.device;
    let mut pass = encoder.begin_render_pass(&wgpu::RenderPassDescriptor {
        label: Some("sun shadow pass"),
        color_attachments: &[],
        depth_stencil_attachment: Some(wgpu::RenderPassDepthStencilAttachment {
            view,
            depth_ops: Some(wgpu::Operations {
                load: wgpu::LoadOp::Clear(1.0),
                store: wgpu::StoreOp::Store,
            }),
            stencil_ops: None,
        }),
        timestamp_writes: None,
        occlusion_query_set: None,
        multiview_mask: None,
    });
    let Some(shadow) = shadow else {
        return;
    };
    let casters: Vec<&MeshBatch> = batches
        .iter()
        .filter(|b| casts_shadow(b) && !b.matrices.is_empty() && !b.indices.is_empty())
        .collect();
    if casters.is_empty() {
        return;
    }
    let light_vp: Vec<u8> = shadow
        .view_proj()
        .iter()
        .flat_map(|v| (*v as f32).to_le_bytes())
        .collect();
    let uniform = buffer_init(
        ctx,
        "sun shadow uniform",
        &light_vp,
        wgpu::BufferUsages::UNIFORM,
    );
    let bgl = bind_group_layout(device);
    let layout = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
        label: Some("sun shadow pipeline layout"),
        bind_group_layouts: &[Some(&bgl)],
        immediate_size: 0,
    });
    let module = device.create_shader_module(wgpu::ShaderModuleDescriptor {
        label: Some("shadow.wgsl"),
        source: wgpu::ShaderSource::Wgsl(SHADOW_WGSL.into()),
    });
    let bind_group = device.create_bind_group(&wgpu::BindGroupDescriptor {
        label: Some("sun shadow uniform bind group"),
        layout: &bgl,
        entries: &[wgpu::BindGroupEntry {
            binding: 0,
            resource: uniform.as_entire_binding(),
        }],
    });
    let vertex_attrs = [wgpu::VertexAttribute {
        format: wgpu::VertexFormat::Float32x3,
        offset: 0,
        shader_location: 0,
    }];
    let instance_attrs: [wgpu::VertexAttribute; 4] =
        std::array::from_fn(|i| wgpu::VertexAttribute {
            format: wgpu::VertexFormat::Float32x4,
            offset: (i * 16) as u64,
            shader_location: u32::try_from(i + 3).unwrap_or(3),
        });
    let mut pipelines: HashMap<(FaceSide, bool), wgpu::RenderPipeline> = HashMap::new();
    let mut draws = Vec::with_capacity(casters.len());
    for b in casters {
        let key = (b.material.side, b.flipped());
        pipelines.entry(key).or_insert_with(|| {
            let buffers = [
                Some(wgpu::VertexBufferLayout {
                    array_stride: (VERTEX_FLOATS * 4) as u64,
                    step_mode: wgpu::VertexStepMode::Vertex,
                    attributes: &vertex_attrs,
                }),
                Some(wgpu::VertexBufferLayout {
                    array_stride: (INSTANCE_FLOATS * 4) as u64,
                    step_mode: wgpu::VertexStepMode::Instance,
                    attributes: &instance_attrs,
                }),
            ];
            device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
                label: Some("sun shadow pipeline"),
                layout: Some(&layout),
                vertex: wgpu::VertexState {
                    module: &module,
                    entry_point: Some("vs_shadow"),
                    compilation_options: wgpu::PipelineCompilationOptions::default(),
                    buffers: &buffers,
                },
                primitive: wgpu::PrimitiveState {
                    topology: wgpu::PrimitiveTopology::TriangleList,
                    front_face: if key.1 {
                        wgpu::FrontFace::Cw
                    } else {
                        wgpu::FrontFace::Ccw
                    },
                    cull_mode: shadow_cull(key.0),
                    ..Default::default()
                },
                depth_stencil: Some(wgpu::DepthStencilState {
                    format: MESH_DEPTH_FORMAT,
                    depth_write_enabled: Some(true),
                    depth_compare: Some(wgpu::CompareFunction::LessEqual),
                    stencil: wgpu::StencilState::default(),
                    bias: wgpu::DepthBiasState::default(),
                }),
                multisample: wgpu::MultisampleState::default(),
                fragment: None,
                multiview_mask: None,
                cache: None,
            })
        });
        let idx: Vec<u8> = b.indices.iter().flat_map(|i| i.to_le_bytes()).collect();
        draws.push((
            key,
            buffer_init(
                ctx,
                "shadow vertices",
                &b.vertex_bytes(),
                wgpu::BufferUsages::VERTEX,
            ),
            buffer_init(ctx, "shadow indices", &idx, wgpu::BufferUsages::INDEX),
            buffer_init(
                ctx,
                "shadow instances",
                &b.instance_bytes(),
                wgpu::BufferUsages::VERTEX,
            ),
            u32::try_from(b.indices.len()).unwrap_or(u32::MAX),
            u32::try_from(b.matrices.len()).unwrap_or(u32::MAX),
        ));
    }
    pass.set_bind_group(0, &bind_group, &[]);
    for (key, vertices, indices, instances, index_count, instance_count) in &draws {
        pass.set_pipeline(&pipelines[key]);
        pass.set_vertex_buffer(0, vertices.slice(..));
        pass.set_vertex_buffer(1, instances.slice(..));
        pass.set_index_buffer(indices.slice(..), wgpu::IndexFormat::Uint32);
        pass.draw_indexed(0..*index_count, 0, 0..*instance_count);
    }
}

/// Bounding sphere of a flat `xyz` position list as three r169
/// `BufferGeometry.computeBoundingSphere`: centre of the bounding box, radius
/// the largest distance from it; `None` for an empty list.
fn geometry_sphere(positions: &[f32]) -> Option<([f64; 3], f64)> {
    let c = geometry_bounds_center(positions)?;
    let mut r2 = 0.0f64;
    for p in positions.chunks_exact(3) {
        let d: f64 = (0..3)
            .map(|k| {
                let x = f64::from(p[k]) - c[k];
                x * x
            })
            .sum();
        r2 = r2.max(d);
    }
    Some((c, r2.sqrt()))
}

fn apply_point<T: Copy + Into<f64>>(m: &[T; 16], c: [f64; 3]) -> [f64; 3] {
    let e = |k: usize| -> f64 { m[k].into() };
    std::array::from_fn(|r| e(r) * c[0] + e(4 + r) * c[1] + e(8 + r) * c[2] + e(12 + r))
}

/// three r169 `Sphere.expandByPoint` (`radius < 0` = empty).
fn sphere_expand(s: &mut ([f64; 3], f64), p: [f64; 3]) {
    if s.1 < 0.0 {
        *s = (p, 0.0);
        return;
    }
    let v: [f64; 3] = std::array::from_fn(|k| p[k] - s.0[k]);
    let l2: f64 = v.iter().map(|x| x * x).sum();
    if l2 > s.1 * s.1 {
        let l = l2.sqrt();
        let delta = (l - s.1) * 0.5;
        for (c, d) in s.0.iter_mut().zip(v) {
            *c += d * delta / l;
        }
        s.1 += delta;
    }
}

/// three r169 `Sphere.union`.
fn sphere_union(s: &mut ([f64; 3], f64), o: ([f64; 3], f64)) {
    if o.1 < 0.0 {
        return;
    }
    if s.1 < 0.0 {
        *s = o;
        return;
    }
    if s.0 == o.0 {
        s.1 = s.1.max(o.1);
        return;
    }
    let d: [f64; 3] = std::array::from_fn(|k| o.0[k] - s.0[k]);
    let l = d.iter().map(|x| x * x).sum::<f64>().sqrt();
    let v: [f64; 3] = std::array::from_fn(|k| d[k] / l * o.1);
    sphere_expand(s, std::array::from_fn(|k| o.0[k] + v[k]));
    sphere_expand(s, std::array::from_fn(|k| o.0[k] - v[k]));
}

/// World sort point of an instanced batch: centre of three r169
/// `InstancedMesh.computeBoundingSphere` (geometry sphere under each
/// instance matrix — `Sphere.applyMatrix4`: centre transformed, radius times
/// `getMaxScaleOnAxis` — united in instance order). The port's matrices are
/// instance worlds (`matrixWorld × instanceMatrix`), so this equals three's
/// local union then `matrixWorld` for a translation / rotation / uniform
/// scale parent (every ported instanced tree).
fn instanced_sort_point(b: &MeshBatch) -> Option<[f64; 3]> {
    let (gc, gr) = geometry_sphere(&b.positions)?;
    let mut s = ([0.0; 3], -1.0);
    for m in &b.matrices {
        let col = |c: usize| {
            (0..3)
                .map(|r| {
                    let x = f64::from(m[c * 4 + r]);
                    x * x
                })
                .sum::<f64>()
        };
        let scale = col(0).max(col(1)).max(col(2)).sqrt();
        sphere_union(&mut s, (apply_point(m, gc), gr * scale));
    }
    Some(s.0)
}

/// Sort key `z` of three r169 `projectObject`: the clip-space `z` of the sort
/// point, NOT divided by `w` (`_vector4.applyMatrix4(_projScreenMatrix)`, then
/// `_vector4.z`). It grows with the view distance also behind the eye plane
/// (`w <= 0`), where `z / w` flips the order: a cloud whose centre is behind
/// the camera but whose sphere still touches the frustum
/// (R-CLAUDE-R3D-D1-RZEKI-SORT-HIGH-20261223). The sort point: for a single matrix
/// [`MeshBatch::sort_point`], else the [`MeshBatch::sort_center`] (else the
/// origin) under the matrix; for an instanced
/// batch with a `sort_center` the centre of the instance bounding sphere
/// (`instance_point`: [`instanced_sort_point`] or its value kept in an
/// [`InstanceSphereCache`]), else the origin of the first instance.
fn view_depth<T: Copy + Into<f64>>(
    view_proj: &[T; 16],
    b: &MeshBatch,
    instance_point: impl FnOnce() -> Option<[f64; 3]>,
) -> f64 {
    let Some(m) = b.matrices.first() else {
        return 0.0;
    };
    let known = if b.matrices.len() == 1 {
        b.sort_point
    } else if b.sort_center.is_some() {
        instance_point()
    } else {
        None
    };
    let w3 = known.unwrap_or_else(|| apply_point(m, b.sort_center.unwrap_or([0.0; 3])));
    let p = [w3[0], w3[1], w3[2], 1.0];
    (0..4)
        .map(|c| {
            let e: f64 = view_proj[c * 4 + 2].into();
            e * p[c]
        })
        .sum()
}

/// Whether two `f32` lists hold the same bits. Whole chunks are folded
/// without a branch per value, so the check is much cheaper than a content
/// hash (or the sphere itself).
fn same_bits(a: &[f32], b: &[f32]) -> bool {
    a.len() == b.len()
        && a.chunks(256).zip(b.chunks(256)).all(|(a, b)| {
            a.iter()
                .zip(b)
                .fold(0, |d, (x, y)| d | (x.to_bits() ^ y.to_bits()))
                == 0
        })
}

/// One sphere of an [`InstanceSphereCache`] with the inputs it was computed
/// from.
#[derive(Debug)]
struct InstanceSphere {
    positions: Vec<f32>,
    matrices: Vec<[f32; 16]>,
    point: Option<[f64; 3]>,
    /// Frame number of the last use.
    used: u64,
}

/// Sort points of instanced batches kept between frames
/// (R-CLAUDE-R3D-D1-SFERA-INSTANCJI-CACHE-20261223). three r169 computes
/// `InstancedMesh.boundingSphere` once per mesh (`WebGLRenderer.projectObject`
/// / `Frustum.intersectsObject`: only `if (object.boundingSphere === null)`)
/// and keeps it for the life of the mesh. A [`MeshBatch`] has no identity
/// between frames, so a sphere belongs to its geometry positions and instance
/// matrices, compared bit by bit: the same content is never computed again;
/// other content is another mesh and gets its own sphere. In the web pin
/// every transparent `InstancedMesh` (`rangeOverlay.ts:68`, battle water
/// `battleScene.ts:4955`) is likewise replaced, never edited after its first
/// frame. The one difference from three: `setMatrixAt` on a live mesh leaves
/// a stale sphere there, here the new matrices are measured.
#[derive(Debug, Default)]
pub(super) struct InstanceSphereCache {
    spheres: Vec<InstanceSphere>,
    frame: u64,
    computed: usize,
}

impl InstanceSphereCache {
    /// Spheres computed by the last [`Self::draw_order`].
    pub(super) const fn computed(&self) -> usize {
        self.computed
    }

    /// [`draw_order`] of the next frame: spheres of unchanged content are
    /// reused, those of batches no longer drawn are dropped.
    fn draw_order<T: Copy + Into<f64>>(
        &mut self,
        batches: &[MeshBatch],
        view_proj: &[T; 16],
    ) -> Vec<usize> {
        self.frame += 1;
        self.computed = 0;
        let order = draw_order_by(batches, view_proj, |i| self.point(&batches[i]));
        let frame = self.frame;
        self.spheres.retain(|s| s.used == frame);
        order
    }

    fn point(&mut self, b: &MeshBatch) -> Option<[f64; 3]> {
        let known = self.spheres.iter_mut().find(|s| {
            same_bits(s.matrices.as_flattened(), b.matrices.as_flattened())
                && same_bits(&s.positions, &b.positions)
        });
        if let Some(s) = known {
            s.used = self.frame;
            return s.point;
        }
        self.computed += 1;
        let point = instanced_sort_point(b);
        self.spheres.push(InstanceSphere {
            positions: b.positions.clone(),
            matrices: b.matrices.clone(),
            point,
            used: self.frame,
        });
        point
    }
}

/// Draw order of `batches` (see the module docs): indices into `batches`.
/// The renderer passes the `f64` matrix of [`sort_view_proj`]; the `f32`
/// uniform matrix gives the same order except for depths closer than its
/// precision.
#[must_use]
pub fn draw_order<T: Copy + Into<f64>>(batches: &[MeshBatch], view_proj: &[T; 16]) -> Vec<usize> {
    draw_order_by(batches, view_proj, |i| instanced_sort_point(&batches[i]))
}

/// [`draw_order`] with the instance bounding sphere centre of batch `i`
/// supplied by `instance_point` (called only for transparent batches with
/// more than one instance and a [`MeshBatch::sort_center`]).
fn draw_order_by<T: Copy + Into<f64>>(
    batches: &[MeshBatch],
    view_proj: &[T; 16],
    mut instance_point: impl FnMut(usize) -> Option<[f64; 3]>,
) -> Vec<usize> {
    let mut opaque: Vec<usize> = (0..batches.len())
        .filter(|&i| !batches[i].material.transparent)
        .collect();
    opaque.sort_by_key(|&i| batches[i].render_order);
    let mut transparent: Vec<(usize, f64)> = (0..batches.len())
        .filter(|&i| batches[i].material.transparent)
        .map(|i| {
            let depth = view_depth(view_proj, &batches[i], || instance_point(i));
            (i, depth)
        })
        .collect();
    transparent.sort_by(|a, b| {
        batches[a.0]
            .render_order
            .cmp(&batches[b.0].render_order)
            .then(b.1.total_cmp(&a.1))
    });
    opaque.extend(transparent.into_iter().map(|(i, _)| i));
    opaque
}

/// Renders `batches` seen through `camera` under `lights` into a new
/// `width × height` offscreen target cleared to `clear_color` (sRGB-encoded
/// values in `0..=1`) and reads it back (sRGB-encoded RGBA8).
///
/// # Errors
///
/// [`GpuError::InvalidSize`] for a zero or oversized target and
/// [`GpuError::Readback`] when the readback fails.
pub fn render_batches(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    batches: &[MeshBatch],
    camera: &(impl DrawCamera + ?Sized),
    lights: &SceneLights,
    clear_color: [f64; 4],
) -> Result<RgbaImage, GpuError> {
    render_batches_with(
        ctx,
        width,
        height,
        batches,
        camera,
        lights,
        clear_color,
        &FrameEffects::NONE,
    )
}

/// [`render_batches`] with the sun shadow and the scene fog of `effects`
/// (R-CLAUDE-R3D-CIENIE-MGLA-A, see [`super::effects`]): when
/// `effects.shadow` is set, the casters ([`casts_shadow`]) are first drawn
/// into a depth map from the light camera, then the receivers sample it with
/// three's `PCFSoftShadowMap` filter; `effects.fog` is mixed into every
/// fragment after the sRGB encoding.
///
/// # Errors
///
/// As [`render_batches`]; [`GpuError::InvalidSize`] also for a zero or
/// oversized shadow map.
#[allow(
    clippy::too_many_lines,
    clippy::cast_possible_truncation,
    clippy::too_many_arguments
)]
pub fn render_batches_with(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    batches: &[MeshBatch],
    camera: &(impl DrawCamera + ?Sized),
    lights: &SceneLights,
    clear_color: [f64; 4],
    effects: &FrameEffects,
) -> Result<RgbaImage, GpuError> {
    let color = render_batches_with_target(
        ctx,
        width,
        height,
        batches,
        camera,
        lights,
        clear_color,
        effects,
    )?;
    read_texture_rgba8(ctx, &color, width, height)
}

/// [`render_batches_with`] without the readback: returns the submitted
/// `width × height` colour target ([`MESH_TARGET_FORMAT`], sRGB-encoded bytes
/// in a plain `Rgba8Unorm` texture) so a caller can present it on the GPU
/// (`copy_texture_to_texture` or sampling). Usages: `RENDER_ATTACHMENT`,
/// `COPY_SRC`, `TEXTURE_BINDING` (R-CLAUDE-R3D-OKNO-B).
///
/// # Errors
///
/// As [`render_batches_with`], except [`GpuError::Readback`].
#[allow(
    clippy::too_many_lines,
    clippy::cast_possible_truncation,
    clippy::too_many_arguments
)]
pub fn render_batches_with_target(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    batches: &[MeshBatch],
    camera: &(impl DrawCamera + ?Sized),
    lights: &SceneLights,
    clear_color: [f64; 4],
    effects: &FrameEffects,
) -> Result<wgpu::Texture, GpuError> {
    render_batches_cached_target(
        ctx,
        width,
        height,
        batches,
        camera,
        lights,
        clear_color,
        effects,
        &mut ShadowMapCache::new(),
    )
}

/// [`render_batches_with`] with a [`ShadowMapCache`] kept by the caller
/// (web `shadowMap.autoUpdate = false`): the shadow pass runs only when the
/// casters / light changed or [`ShadowMapCache::mark_needs_update`] was
/// called (R-CLAUDE-R3D-CIENIE-MGLA-B).
///
/// # Errors
///
/// As [`render_batches_with`].
#[allow(clippy::too_many_arguments)]
pub fn render_batches_cached(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    batches: &[MeshBatch],
    camera: &(impl DrawCamera + ?Sized),
    lights: &SceneLights,
    clear_color: [f64; 4],
    effects: &FrameEffects,
    cache: &mut ShadowMapCache,
) -> Result<RgbaImage, GpuError> {
    let color = render_batches_cached_target(
        ctx,
        width,
        height,
        batches,
        camera,
        lights,
        clear_color,
        effects,
        cache,
    )?;
    read_texture_rgba8(ctx, &color, width, height)
}

/// [`render_batches_cached`] without the readback (see
/// [`render_batches_with_target`]).
///
/// # Errors
///
/// As [`render_batches_with_target`].
#[allow(
    clippy::too_many_lines,
    clippy::cast_possible_truncation,
    clippy::too_many_arguments
)]
pub fn render_batches_cached_target(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    batches: &[MeshBatch],
    camera: &(impl DrawCamera + ?Sized),
    lights: &SceneLights,
    clear_color: [f64; 4],
    effects: &FrameEffects,
    cache: &mut ShadowMapCache,
) -> Result<wgpu::Texture, GpuError> {
    check_size(ctx, width, height)?;
    if let Some(s) = &effects.shadow {
        check_size(ctx, s.map_size, s.map_size)?;
    }
    let device = &ctx.device;

    let color = target_texture(
        device,
        "mesh color target",
        width,
        height,
        MESH_TARGET_FORMAT,
        wgpu::TextureUsages::RENDER_ATTACHMENT
            | wgpu::TextureUsages::COPY_SRC
            | wgpu::TextureUsages::TEXTURE_BINDING,
    );
    let color_view = color.create_view(&wgpu::TextureViewDescriptor::default());
    // MSAA (web `WebGLRenderer({ antialias: true })`): the pass draws into a
    // multisampled colour + depth pair and resolves into `color`
    // (R-CLAUDE-R3D-ANTYALIASING-20261222).
    let samples = ctx.msaa_samples.max(1);
    let msaa_color = (samples > 1).then(|| {
        target_texture_ms(
            device,
            "mesh color msaa",
            width,
            height,
            MESH_TARGET_FORMAT,
            wgpu::TextureUsages::RENDER_ATTACHMENT,
            samples,
        )
    });
    let msaa_view = msaa_color
        .as_ref()
        .map(|t| t.create_view(&wgpu::TextureViewDescriptor::default()));
    let depth = target_texture_ms(
        device,
        "mesh depth",
        width,
        height,
        MESH_DEPTH_FORMAT,
        wgpu::TextureUsages::RENDER_ATTACHMENT,
        samples,
    );
    let depth_view = depth.create_view(&wgpu::TextureViewDescriptor::default());

    let (cam_world, cam_projection) = camera.view_matrices(width, height);
    let view_proj = view_proj_wgpu(&cam_world, &cam_projection);
    let eye = Vec3::new(cam_world.e[12], cam_world.e[13], cam_world.e[14]);
    let view = cam_world.invert().to_f32();
    let mut uniform_floats: Vec<f32> = view_proj.to_vec();
    uniform_floats.extend_from_slice(&view);
    uniform_floats.extend_from_slice(&[eye.x as f32, eye.y as f32, eye.z as f32, 1.0]);
    uniform_floats.extend(lights.uniform_floats());
    uniform_floats.extend(effects.uniform_floats());
    let uniform_bytes: Vec<u8> = uniform_floats
        .iter()
        .flat_map(|f| f.to_le_bytes())
        .collect();
    let uniform = buffer_init(
        ctx,
        "mesh scene uniform",
        &uniform_bytes,
        wgpu::BufferUsages::UNIFORM,
    );
    let bgl = bind_group_layout(device);
    let map_bgl = map_bind_group_layout(device);
    let shadow_bgl = shadow_bind_group_layout(device);
    let sampler = map_sampler(device);
    let layout = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
        label: Some("mesh pipeline layout"),
        bind_group_layouts: &[Some(&bgl), Some(&map_bgl), Some(&shadow_bgl)],
        immediate_size: 0,
    });
    let module = device.create_shader_module(wgpu::ShaderModuleDescriptor {
        label: Some("terrain.wgsl"),
        source: wgpu::ShaderSource::Wgsl(MESH_WGSL.into()),
    });
    let bind_group = device.create_bind_group(&wgpu::BindGroupDescriptor {
        label: Some("mesh bind group"),
        layout: &bgl,
        entries: &[wgpu::BindGroupEntry {
            binding: 0,
            resource: uniform.as_entire_binding(),
        }],
    });

    let map_bind_group = |texture: &wgpu::Texture| {
        let view = texture.create_view(&wgpu::TextureViewDescriptor::default());
        device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("mesh map bind group"),
            layout: &map_bgl,
            entries: &[
                wgpu::BindGroupEntry {
                    binding: 0,
                    resource: wgpu::BindingResource::TextureView(&view),
                },
                wgpu::BindGroupEntry {
                    binding: 1,
                    resource: wgpu::BindingResource::Sampler(&sampler),
                },
            ],
        })
    };
    // Batches without a map sample a 1 × 1 white texel (factor 1).
    let white = upload_texture(
        ctx,
        &BatchTexture {
            width: 1,
            height: 1,
            rgba: vec![255; 4],
            srgb: false,
            flip_y: false,
            mipmaps: false,
        },
    );
    let white_group = map_bind_group(&white);

    struct Gpu {
        key: PipelineKey,
        map: Option<wgpu::BindGroup>,
        vertices: wgpu::Buffer,
        indices: wgpu::Buffer,
        instances: wgpu::Buffer,
        index_count: u32,
        instance_count: u32,
    }
    let mut pipelines: HashMap<PipelineKey, wgpu::RenderPipeline> = HashMap::new();
    let draws: Vec<Gpu> = cache
        .spheres
        .draw_order(batches, &sort_view_proj(&cam_world, &cam_projection))
        .into_iter()
        .map(|i| &batches[i])
        .filter(|b| !b.matrices.is_empty() && !b.indices.is_empty())
        .map(|b| {
            let key = PipelineKey::of(b, samples, cam_projection.e[5] < 0.0);
            pipelines
                .entry(key)
                .or_insert_with(|| create_pipeline(device, &layout, &module, key));
            let pos = b.vertex_bytes();
            let drawn = b.colour_indices(&cam_world, &cam_projection, height);
            let idx: Vec<u8> = drawn.iter().flat_map(|i| i.to_le_bytes()).collect();
            Gpu {
                key,
                map: b
                    .texture
                    .as_ref()
                    .map(|t| map_bind_group(&upload_texture(ctx, t))),
                vertices: buffer_init(ctx, "mesh vertices", &pos, wgpu::BufferUsages::VERTEX),
                indices: buffer_init(ctx, "mesh indices", &idx, wgpu::BufferUsages::INDEX),
                instances: buffer_init(
                    ctx,
                    "mesh instances",
                    &b.instance_bytes(),
                    wgpu::BufferUsages::VERTEX,
                ),
                index_count: u32::try_from(drawn.len()).unwrap_or(u32::MAX),
                instance_count: u32::try_from(b.matrices.len()).unwrap_or(u32::MAX),
            }
        })
        .collect();

    let mut encoder = device.create_command_encoder(&wgpu::CommandEncoderDescriptor {
        label: Some("mesh frame"),
    });
    // Sun shadow map (a 1 × 1 cleared map when shadows are off: the shader
    // does not read it then, but the binding must exist).
    // The map is kept in `cache` and redrawn only on a scene change (web
    // `shadowMap.autoUpdate = false` + `needsUpdate`).
    // No shadows: no pass; the stored map (or a 1 x 1 one) is only bound.
    let wanted = effects.shadow.as_ref().map(|s| s.map_size);
    let key = shadow_scene_key(effects.shadow.as_ref(), batches);
    let redraw = cache.take_update(key, wanted);
    let (tex, shadow_size) = cache.take_map(wanted).unwrap_or_else(|| {
        let size = wanted.unwrap_or(1);
        let t = target_texture(
            device,
            "sun shadow map",
            size,
            size,
            MESH_DEPTH_FORMAT,
            wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::TEXTURE_BINDING,
        );
        (t, size)
    });
    let shadow_view = tex.create_view(&wgpu::TextureViewDescriptor::default());
    cache.map = Some((tex, shadow_size));
    if redraw {
        encode_shadow_pass(
            ctx,
            &mut encoder,
            &shadow_view,
            effects.shadow.as_ref(),
            batches,
        );
    }
    let shadow_group = device.create_bind_group(&wgpu::BindGroupDescriptor {
        label: Some("sun shadow bind group"),
        layout: &shadow_bgl,
        entries: &[wgpu::BindGroupEntry {
            binding: 0,
            resource: wgpu::BindingResource::TextureView(&shadow_view),
        }],
    });

    let [r, g, b, a] = clear_color;
    {
        let mut pass = encoder.begin_render_pass(&wgpu::RenderPassDescriptor {
            label: Some("mesh pass"),
            color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                view: msaa_view.as_ref().unwrap_or(&color_view),
                depth_slice: None,
                resolve_target: msaa_view.as_ref().map(|_| &color_view),
                ops: wgpu::Operations {
                    load: wgpu::LoadOp::Clear(wgpu::Color { r, g, b, a }),
                    // The multisampled buffer is only needed until resolve.
                    store: if msaa_view.is_some() {
                        wgpu::StoreOp::Discard
                    } else {
                        wgpu::StoreOp::Store
                    },
                },
            })],
            depth_stencil_attachment: Some(wgpu::RenderPassDepthStencilAttachment {
                view: &depth_view,
                depth_ops: Some(wgpu::Operations {
                    load: wgpu::LoadOp::Clear(1.0),
                    store: wgpu::StoreOp::Discard,
                }),
                stencil_ops: None,
            }),
            timestamp_writes: None,
            occlusion_query_set: None,
            multiview_mask: None,
        });
        pass.set_bind_group(0, &bind_group, &[]);
        pass.set_bind_group(2, &shadow_group, &[]);
        for gb in &draws {
            pass.set_pipeline(&pipelines[&gb.key]);
            pass.set_bind_group(1, gb.map.as_ref().unwrap_or(&white_group), &[]);
            pass.set_vertex_buffer(0, gb.vertices.slice(..));
            pass.set_vertex_buffer(1, gb.instances.slice(..));
            pass.set_index_buffer(gb.indices.slice(..), wgpu::IndexFormat::Uint32);
            pass.draw_indexed(0..gb.index_count, 0, 0..gb.instance_count);
        }
    }
    ctx.queue.submit([encoder.finish()]);
    Ok(color)
}

/// FNV-1a style mix of 32-bit words (fast content key of a batch).
#[derive(Clone, Copy)]
struct WordHash(u64);

impl WordHash {
    const fn new() -> Self {
        Self(0xcbf2_9ce4_8422_2325)
    }
    fn word(&mut self, w: u32) {
        self.0 = (self.0 ^ u64::from(w)).wrapping_mul(0x0000_0100_0000_01b3);
        self.0 ^= self.0 >> 29;
    }
    fn len(&mut self, n: usize) {
        self.word(u32::try_from(n).unwrap_or(u32::MAX));
    }
    fn floats(&mut self, v: &[f32]) {
        self.len(v.len());
        for f in v {
            self.word(f.to_bits());
        }
    }
    fn words(&mut self, v: &[u32]) {
        self.len(v.len());
        for w in v {
            self.word(*w);
        }
    }
    fn bytes(&mut self, v: &[u8]) {
        self.len(v.len());
        let mut chunks = v.chunks_exact(4);
        for c in &mut chunks {
            self.word(u32::from_le_bytes([c[0], c[1], c[2], c[3]]));
        }
        for b in chunks.remainder() {
            self.word(u32::from(*b));
        }
    }
}

/// Content key of the GPU buffers of `b` (vertices, indices, instances and
/// map): two batches with the same key upload the same bytes.
fn mesh_key(b: &MeshBatch, indices: &[u32]) -> u64 {
    let mut h = WordHash::new();
    h.floats(&b.positions);
    h.floats(&b.vertex_colors);
    h.floats(&b.normals);
    h.floats(&b.uvs);
    h.words(indices);
    h.len(b.matrices.len());
    for m in &b.matrices {
        for v in m {
            h.word(v.to_bits());
        }
    }
    h.len(b.colors.len());
    for c in &b.colors {
        for v in c {
            h.word(v.to_bits());
        }
    }
    // Material inputs of `instance_bytes` (opacity, emissive, flags, shading).
    h.word(u32::from(b.material.transparent));
    h.word(b.material.opacity.to_bits());
    for v in b.material.emissive {
        h.word(v.to_bits());
    }
    h.word(b.flags());
    let (spec, pbr) = b.material.shading.instance_params();
    for v in spec.iter().chain(&pbr) {
        h.word(v.to_bits());
    }
    match &b.texture {
        None => h.word(0),
        Some(t) => {
            h.word(1);
            h.word(t.width);
            h.word(t.height);
            h.word(u32::from(t.srgb) | u32::from(t.flip_y) << 1 | u32::from(t.mipmaps) << 2);
            h.bytes(&t.rgba);
        }
    }
    h.0
}

/// Device objects of the mesh pass that never change between frames.
struct MeshPassShared {
    bgl: wgpu::BindGroupLayout,
    map_bgl: wgpu::BindGroupLayout,
    shadow_bgl: wgpu::BindGroupLayout,
    sampler: wgpu::Sampler,
    layout: wgpu::PipelineLayout,
    module: wgpu::ShaderModule,
    uniform: Option<wgpu::Buffer>,
    bind_group: Option<wgpu::BindGroup>,
    white_group: wgpu::BindGroup,
    pipelines: HashMap<PipelineKey, wgpu::RenderPipeline>,
    /// Multisampled colour + depth targets of the last size / sample count.
    targets: Option<PassTargets>,
}

/// Multisampled colour (MSAA only) + depth targets for `(width, height, samples)`.
struct PassTargets {
    key: (u32, u32, u32),
    msaa: Option<wgpu::Texture>,
    depth: wgpu::Texture,
}

/// GPU buffers of one batch kept between frames.
struct CachedMesh {
    map: Option<wgpu::BindGroup>,
    vertices: wgpu::Buffer,
    indices: wgpu::Buffer,
    instances: wgpu::Buffer,
    index_count: u32,
    instance_count: u32,
    /// Frame number of the last use (unused meshes are dropped).
    used: u64,
}

/// Counters of the last frame drawn with a [`GpuFrameCache`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct FrameCacheStats {
    /// Draw calls of the mesh pass.
    pub draws: usize,
    /// Batches whose buffers were uploaded this frame (new content).
    pub uploads: usize,
    /// Batches drawn from buffers kept from an earlier frame.
    pub reused: usize,
    /// Instance bounding spheres computed this frame for the transparent
    /// sort (three `InstancedMesh.computeBoundingSphere`): 0 while no
    /// instance matrix or geometry changes.
    pub instance_spheres: usize,
    /// Render pipelines kept by the cache.
    pub pipelines: usize,
    /// Whether this frame drew the sun shadow pass (web
    /// `shadowMap.needsUpdate`; cached map reused otherwise).
    pub shadow_redrawn: bool,
}

/// CPU wall-clock times (nanoseconds) of the phases of the last frame drawn
/// with a [`GpuFrameCache`] (R-CLAUDE-R3D-WYDAJNOSC-KLATKI-20261223):
/// diagnostics only, they never change the frame.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct FrameCpuTimes {
    /// Uniforms, targets and scene uniform upload.
    pub setup_ns: u64,
    /// Draw order (opaque by `renderOrder`, transparent back to front).
    pub order_ns: u64,
    /// Content keys of the batches, pipeline lookup and buffer uploads.
    pub meshes_ns: u64,
    /// Shadow scene key (caster / light change detection).
    pub shadow_key_ns: u64,
    /// Shadow pass (when redrawn), mesh pass encoding and queue submit.
    pub encode_ns: u64,
}

/// GPU state of the mesh pass kept between frames of one [`GpuContext`]
/// (three.js keeps the geometry buffers, compiled programs and the shadow
/// map of a mesh between `renderer.render` calls; the uncached
/// [`render_batches_with_target`] rebuilt all of them every frame):
/// pipelines, shader, layouts, the scene uniform, the multisampled targets,
/// the shadow map ([`ShadowMapCache`]), the bounding spheres of transparent
/// instanced batches and the vertex / index / instance buffers of every
/// batch, keyed by content. A batch drawn with the same
/// content as in an earlier frame is not uploaded again; buffers of batches
/// missing from a frame are freed after it. Use one cache per device.
#[derive(Default)]
pub struct GpuFrameCache {
    shared: Option<MeshPassShared>,
    meshes: HashMap<u64, CachedMesh>,
    shadow: ShadowMapCache,
    frame: u64,
    stats: FrameCacheStats,
    cpu: FrameCpuTimes,
}

impl std::fmt::Debug for GpuFrameCache {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("GpuFrameCache")
            .field("meshes", &self.meshes.len())
            .field("frame", &self.frame)
            .field("stats", &self.stats)
            .finish_non_exhaustive()
    }
}

impl GpuFrameCache {
    /// Empty cache (the first frame uploads everything).
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// Counters of the last frame.
    #[must_use]
    pub const fn stats(&self) -> FrameCacheStats {
        self.stats
    }

    /// CPU phase times of the last frame (diagnostics).
    #[must_use]
    pub const fn cpu_times(&self) -> FrameCpuTimes {
        self.cpu
    }

    /// `(width, height, samples)` of the depth / MSAA targets kept by the
    /// cache (one set at a time: a new size or sample count replaces and
    /// frees the old one), `None` before the first frame.
    #[must_use]
    pub fn pass_target_key(&self) -> Option<(u32, u32, u32)> {
        self.shared
            .as_ref()
            .and_then(|s| s.targets.as_ref())
            .map(|t| t.key)
    }

    /// Batches with GPU buffers kept by the cache.
    #[must_use]
    pub fn meshes(&self) -> usize {
        self.meshes.len()
    }

    /// The shadow map cache (web `shadowMap.needsUpdate`).
    pub fn shadow_mut(&mut self) -> &mut ShadowMapCache {
        &mut self.shadow
    }

    /// Shadow passes drawn so far (diagnostics, [`ShadowMapCache::passes`]).
    #[must_use]
    pub fn shadow_passes(&self) -> u64 {
        self.shadow.passes()
    }
}

fn elapsed_ns(t: Instant) -> u64 {
    u64::try_from(t.elapsed().as_nanos()).unwrap_or(u64::MAX)
}

fn mesh_pass_shared(ctx: &GpuContext) -> MeshPassShared {
    let device = &ctx.device;
    let bgl = bind_group_layout(device);
    let map_bgl = map_bind_group_layout(device);
    let shadow_bgl = shadow_bind_group_layout(device);
    let sampler = map_sampler(device);
    let layout = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
        label: Some("mesh pipeline layout"),
        bind_group_layouts: &[Some(&bgl), Some(&map_bgl), Some(&shadow_bgl)],
        immediate_size: 0,
    });
    let module = device.create_shader_module(wgpu::ShaderModuleDescriptor {
        label: Some("terrain.wgsl"),
        source: wgpu::ShaderSource::Wgsl(MESH_WGSL.into()),
    });
    let white = upload_texture(
        ctx,
        &BatchTexture {
            width: 1,
            height: 1,
            rgba: vec![255; 4],
            srgb: false,
            flip_y: false,
            mipmaps: false,
        },
    );
    let white_group = map_group(device, &map_bgl, &sampler, &white);
    MeshPassShared {
        bgl,
        map_bgl,
        shadow_bgl,
        sampler,
        layout,
        module,
        uniform: None,
        bind_group: None,
        white_group,
        pipelines: HashMap::new(),
        targets: None,
    }
}

fn map_group(
    device: &wgpu::Device,
    map_bgl: &wgpu::BindGroupLayout,
    sampler: &wgpu::Sampler,
    texture: &wgpu::Texture,
) -> wgpu::BindGroup {
    let view = texture.create_view(&wgpu::TextureViewDescriptor::default());
    device.create_bind_group(&wgpu::BindGroupDescriptor {
        label: Some("mesh map bind group"),
        layout: map_bgl,
        entries: &[
            wgpu::BindGroupEntry {
                binding: 0,
                resource: wgpu::BindingResource::TextureView(&view),
            },
            wgpu::BindGroupEntry {
                binding: 1,
                resource: wgpu::BindingResource::Sampler(sampler),
            },
        ],
    })
}

/// [`render_batches_cached_target`] with the GPU state kept in `cache`
/// between frames (R-CLAUDE-R3D-WYDAJNOSC-DUZA-MAPA-20261222): the same
/// draw order, pipelines, uniforms and shadow pass, so the frame is the same;
/// only the unchanged buffers are not uploaded again. A new colour target is
/// returned every frame (a caller may keep the previous one).
///
/// # Errors
///
/// As [`render_batches_with_target`].
#[allow(
    clippy::too_many_lines,
    clippy::cast_possible_truncation,
    clippy::too_many_arguments
)]
pub fn render_batches_persistent_target(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    batches: &[MeshBatch],
    camera: &(impl DrawCamera + ?Sized),
    lights: &SceneLights,
    clear_color: [f64; 4],
    effects: &FrameEffects,
    cache: &mut GpuFrameCache,
) -> Result<wgpu::Texture, GpuError> {
    let t_setup = Instant::now();
    check_size(ctx, width, height)?;
    if let Some(s) = &effects.shadow {
        check_size(ctx, s.map_size, s.map_size)?;
    }
    let device = &ctx.device;
    cache.frame += 1;
    let frame = cache.frame;
    let shared = cache.shared.get_or_insert_with(|| mesh_pass_shared(ctx));

    let color = target_texture(
        device,
        "mesh color target",
        width,
        height,
        MESH_TARGET_FORMAT,
        wgpu::TextureUsages::RENDER_ATTACHMENT
            | wgpu::TextureUsages::COPY_SRC
            | wgpu::TextureUsages::TEXTURE_BINDING,
    );
    let color_view = color.create_view(&wgpu::TextureViewDescriptor::default());
    let samples = ctx.msaa_samples.max(1);
    let target_key = (width, height, samples);
    if shared.targets.as_ref().map(|t| t.key) != Some(target_key) {
        let msaa = (samples > 1).then(|| {
            target_texture_ms(
                device,
                "mesh color msaa",
                width,
                height,
                MESH_TARGET_FORMAT,
                wgpu::TextureUsages::RENDER_ATTACHMENT,
                samples,
            )
        });
        let depth = target_texture_ms(
            device,
            "mesh depth",
            width,
            height,
            MESH_DEPTH_FORMAT,
            wgpu::TextureUsages::RENDER_ATTACHMENT,
            samples,
        );
        shared.targets = Some(PassTargets {
            key: target_key,
            msaa,
            depth,
        });
    }
    let (msaa_view, depth_view) = {
        let PassTargets { msaa, depth, .. } =
            shared.targets.as_ref().ok_or(GpuError::InvalidSize {
                width,
                height,
                max: 0,
            })?;
        (
            msaa.as_ref()
                .map(|t| t.create_view(&wgpu::TextureViewDescriptor::default())),
            depth.create_view(&wgpu::TextureViewDescriptor::default()),
        )
    };

    let (cam_world, cam_projection) = camera.view_matrices(width, height);
    let view_proj = view_proj_wgpu(&cam_world, &cam_projection);
    let eye = Vec3::new(cam_world.e[12], cam_world.e[13], cam_world.e[14]);
    let view = cam_world.invert().to_f32();
    let mut uniform_floats: Vec<f32> = view_proj.to_vec();
    uniform_floats.extend_from_slice(&view);
    uniform_floats.extend_from_slice(&[eye.x as f32, eye.y as f32, eye.z as f32, 1.0]);
    uniform_floats.extend(lights.uniform_floats());
    uniform_floats.extend(effects.uniform_floats());
    let uniform_bytes: Vec<u8> = uniform_floats
        .iter()
        .flat_map(|f| f.to_le_bytes())
        .collect();
    let uniform_ok = shared
        .uniform
        .as_ref()
        .is_some_and(|u| u.size() == uniform_bytes.len() as u64);
    if uniform_ok {
        if let Some(u) = &shared.uniform {
            ctx.queue.write_buffer(u, 0, &uniform_bytes);
        }
    } else {
        let uniform = buffer_init(
            ctx,
            "mesh scene uniform",
            &uniform_bytes,
            wgpu::BufferUsages::UNIFORM,
        );
        shared.bind_group = Some(device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("mesh bind group"),
            layout: &shared.bgl,
            entries: &[wgpu::BindGroupEntry {
                binding: 0,
                resource: uniform.as_entire_binding(),
            }],
        }));
        shared.uniform = Some(uniform);
    }

    let mut cpu = FrameCpuTimes {
        setup_ns: elapsed_ns(t_setup),
        ..FrameCpuTimes::default()
    };
    let mut stats = FrameCacheStats::default();
    let mut draws: Vec<(PipelineKey, u64)> = Vec::new();
    let t_order = Instant::now();
    let order = cache
        .shadow
        .spheres
        .draw_order(batches, &sort_view_proj(&cam_world, &cam_projection));
    cpu.order_ns = elapsed_ns(t_order);
    let t_meshes = Instant::now();
    stats.instance_spheres = cache.shadow.spheres.computed();
    for i in order {
        let b = &batches[i];
        if b.matrices.is_empty() || b.indices.is_empty() {
            continue;
        }
        let key = PipelineKey::of(b, samples, cam_projection.e[5] < 0.0);
        if !shared.pipelines.contains_key(&key) {
            let p = create_pipeline(device, &shared.layout, &shared.module, key);
            shared.pipelines.insert(key, p);
        }
        let drawn = b.colour_indices(&cam_world, &cam_projection, height);
        let mk = mesh_key(b, drawn);
        match cache.meshes.get_mut(&mk) {
            Some(m) => {
                m.used = frame;
                stats.reused += 1;
            }
            None => {
                let pos = b.vertex_bytes();
                let idx: Vec<u8> = drawn.iter().flat_map(|i| i.to_le_bytes()).collect();
                let mesh = CachedMesh {
                    map: b.texture.as_ref().map(|t| {
                        map_group(
                            device,
                            &shared.map_bgl,
                            &shared.sampler,
                            &upload_texture(ctx, t),
                        )
                    }),
                    vertices: buffer_init(ctx, "mesh vertices", &pos, wgpu::BufferUsages::VERTEX),
                    indices: buffer_init(ctx, "mesh indices", &idx, wgpu::BufferUsages::INDEX),
                    instances: buffer_init(
                        ctx,
                        "mesh instances",
                        &b.instance_bytes(),
                        wgpu::BufferUsages::VERTEX,
                    ),
                    index_count: u32::try_from(drawn.len()).unwrap_or(u32::MAX),
                    instance_count: u32::try_from(b.matrices.len()).unwrap_or(u32::MAX),
                    used: frame,
                };
                cache.meshes.insert(mk, mesh);
                stats.uploads += 1;
            }
        }
        draws.push((key, mk));
    }
    stats.draws = draws.len();
    stats.pipelines = shared.pipelines.len();
    cpu.meshes_ns = elapsed_ns(t_meshes);

    let mut encoder = device.create_command_encoder(&wgpu::CommandEncoderDescriptor {
        label: Some("mesh frame"),
    });
    // No shadows: no pass; the stored map (or a 1 x 1 one) is only bound.
    let wanted = effects.shadow.as_ref().map(|s| s.map_size);
    let t_key = Instant::now();
    let key = shadow_scene_key(effects.shadow.as_ref(), batches);
    cpu.shadow_key_ns = elapsed_ns(t_key);
    let t_encode = Instant::now();
    let redraw = cache.shadow.take_update(key, wanted);
    stats.shadow_redrawn = redraw;
    let (tex, shadow_size) = cache.shadow.take_map(wanted).unwrap_or_else(|| {
        let size = wanted.unwrap_or(1);
        let t = target_texture(
            device,
            "sun shadow map",
            size,
            size,
            MESH_DEPTH_FORMAT,
            wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::TEXTURE_BINDING,
        );
        (t, size)
    });
    let shadow_view = tex.create_view(&wgpu::TextureViewDescriptor::default());
    cache.shadow.map = Some((tex, shadow_size));
    if redraw {
        encode_shadow_pass(
            ctx,
            &mut encoder,
            &shadow_view,
            effects.shadow.as_ref(),
            batches,
        );
    }
    let shadow_group = device.create_bind_group(&wgpu::BindGroupDescriptor {
        label: Some("sun shadow bind group"),
        layout: &shared.shadow_bgl,
        entries: &[wgpu::BindGroupEntry {
            binding: 0,
            resource: wgpu::BindingResource::TextureView(&shadow_view),
        }],
    });

    let [r, g, b, a] = clear_color;
    {
        let mut pass = encoder.begin_render_pass(&wgpu::RenderPassDescriptor {
            label: Some("mesh pass"),
            color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                view: msaa_view.as_ref().unwrap_or(&color_view),
                depth_slice: None,
                resolve_target: msaa_view.as_ref().map(|_| &color_view),
                ops: wgpu::Operations {
                    load: wgpu::LoadOp::Clear(wgpu::Color { r, g, b, a }),
                    store: if msaa_view.is_some() {
                        wgpu::StoreOp::Discard
                    } else {
                        wgpu::StoreOp::Store
                    },
                },
            })],
            depth_stencil_attachment: Some(wgpu::RenderPassDepthStencilAttachment {
                view: &depth_view,
                depth_ops: Some(wgpu::Operations {
                    load: wgpu::LoadOp::Clear(1.0),
                    store: wgpu::StoreOp::Discard,
                }),
                stencil_ops: None,
            }),
            timestamp_writes: None,
            occlusion_query_set: None,
            multiview_mask: None,
        });
        if let Some(bg) = &shared.bind_group {
            pass.set_bind_group(0, bg, &[]);
        }
        pass.set_bind_group(2, &shadow_group, &[]);
        for (key, mk) in &draws {
            let m = &cache.meshes[mk];
            pass.set_pipeline(&shared.pipelines[key]);
            pass.set_bind_group(1, m.map.as_ref().unwrap_or(&shared.white_group), &[]);
            pass.set_vertex_buffer(0, m.vertices.slice(..));
            pass.set_vertex_buffer(1, m.instances.slice(..));
            pass.set_index_buffer(m.indices.slice(..), wgpu::IndexFormat::Uint32);
            pass.draw_indexed(0..m.index_count, 0, 0..m.instance_count);
        }
    }
    ctx.queue.submit([encoder.finish()]);
    cpu.encode_ns = elapsed_ns(t_encode);
    cache.meshes.retain(|_, m| m.used == frame);
    cache.stats = stats;
    cache.cpu = cpu;
    Ok(color)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn batch(order: i32, transparent: bool, z: f32) -> MeshBatch {
        let mut m = [0.0f32; 16];
        m[0] = 1.0;
        m[5] = 1.0;
        m[10] = 1.0;
        m[15] = 1.0;
        m[14] = z;
        MeshBatch {
            label: String::new(),
            positions: vec![0.0; 9],
            vertex_colors: Vec::new(),
            normals: Vec::new(),
            uvs: Vec::new(),
            indices: vec![0, 1, 2],
            topology: BatchTopology::Triangles,
            texture: None,
            matrices: vec![m],
            colors: vec![[1.0; 3]],
            material: BatchMaterial {
                transparent,
                ..BatchMaterial::lambert_flat()
            },
            render_order: order,
            sort_center: None,
            sort_point: None,
            figure_lod: None,
        }
    }

    /// `figurePx` of `kamien-roblox-g1.ts`: the far version is drawn while the
    /// figure is under [`DETAIL_MIN_PX`] on screen.
    #[test]
    fn a_small_figure_draws_its_far_version() {
        let mut camera = Mat4 { e: [0.0; 16] };
        let mut projection = Mat4 { e: [0.0; 16] };
        // `1 / tan(45 deg / 2)`.
        projection.e[5] = 1.0 + std::f64::consts::SQRT_2;
        let far = vec![9, 9, 9];
        let mut b = batch(0, false, 0.0);
        b.figure_lod = Some(crate::scene::FigureLod {
            far: std::sync::Arc::new(far.clone()),
            height: 0.66,
        });
        // 0.66 * 400 * e[5] / (2 d) = 105 at d = 3.035.
        for (distance, expected) in [(3.0, vec![0, 1, 2]), (3.1, far.clone())] {
            camera.e[14] = distance;
            assert_eq!(b.colour_indices(&camera, &projection, 400), expected);
        }
        // A figure without a far version keeps its indices.
        camera.e[14] = 100.0;
        b.figure_lod = None;
        assert_eq!(b.colour_indices(&camera, &projection, 400), [0, 1, 2]);
    }

    #[test]
    fn opaque_first_then_transparent_back_to_front() {
        // view_proj = identity → depth = world z.
        let mut id = [0.0f32; 16];
        id[0] = 1.0;
        id[5] = 1.0;
        id[10] = 1.0;
        id[15] = 1.0;
        let b = vec![
            batch(0, true, 0.2),
            batch(5, false, 0.0),
            batch(0, false, 0.0),
            batch(0, true, 0.8),
            batch(-1, true, 0.1),
        ];
        assert_eq!(draw_order(&b, &id), vec![2, 1, 4, 3, 0]);
    }

    #[test]
    fn transparent_mesh_sorts_by_geometry_bounds_centre() {
        // three r169 sorts a mesh by `geometry.boundingSphere.center`: a
        // world-space tube at the origin whose geometry lies at z 0.9 is
        // farther than a disc at z 0.5 and is drawn first.
        let mut id = [0.0f32; 16];
        id[0] = 1.0;
        id[5] = 1.0;
        id[10] = 1.0;
        id[15] = 1.0;
        let mut tube = batch(0, true, 0.0);
        tube.positions = vec![0.0, 0.0, 0.8, 1.0, 0.0, 1.0, 0.0, 1.0, 0.9];
        tube.sort_center = geometry_bounds_center(&tube.positions);
        assert_eq!(
            tube.sort_center,
            Some([0.5, 0.5, (f64::from(0.8f32) + 1.0) * 0.5])
        );
        let disc = batch(0, true, 0.5);
        assert_eq!(draw_order(&[disc.clone(), tube.clone()], &id), vec![1, 0]);
        // Without the centre (the origin, z 0) the tube was drawn last.
        tube.sort_center = None;
        assert_eq!(draw_order(&[disc, tube], &id), vec![0, 1]);
        assert_eq!(geometry_bounds_center(&[]), None);
    }

    #[test]
    fn transparent_order_is_clip_z_also_behind_the_eye_plane() {
        // three r169 sorts by `_vector4.z` after `_projScreenMatrix`, without
        // the perspective divide. Perspective (wgpu clip, near 0.5, far
        // 1600), eye at the origin looking down -z: the centres at z -0.08
        // (in front of the eye) and +0.17 (behind it). Farthest first: -5,
        // -0.08, +0.17; with `z / w` the last one (w < 0) came first.
        let (near, far) = (0.5f32, 1600.0f32);
        let mut p = [0.0f32; 16];
        p[0] = 1.0;
        p[5] = 1.0;
        p[10] = far / (near - far);
        p[11] = -1.0;
        p[14] = near * far / (near - far);
        let b = [
            batch(0, true, 0.17),
            batch(0, true, -0.08),
            batch(0, true, -5.0),
        ];
        assert_eq!(draw_order(&b, &p), vec![2, 1, 0]);
    }

    fn translate(x: f32, y: f32, z: f32, s: f32) -> [f32; 16] {
        let mut m = [0.0f32; 16];
        m[0] = s;
        m[5] = s;
        m[10] = s;
        m[15] = 1.0;
        m[12] = x;
        m[13] = y;
        m[14] = z;
        m
    }

    #[test]
    fn sphere_union_matches_three() {
        // three r169 Sphere.union: (0,0,0) r1 ∪ (4,0,0) r1 = (2,0,0) r3.
        let mut s = ([0.0; 3], 1.0);
        sphere_union(&mut s, ([4.0, 0.0, 0.0], 1.0));
        assert_eq!(s, ([2.0, 0.0, 0.0], 3.0));
        // Empty ∪ x = x; x ∪ empty = x; equal centres keep the larger radius.
        let mut e = ([0.0; 3], -1.0);
        sphere_union(&mut e, ([1.0, 2.0, 3.0], 0.5));
        assert_eq!(e, ([1.0, 2.0, 3.0], 0.5));
        sphere_union(&mut e, ([9.0; 3], -1.0));
        assert_eq!(e, ([1.0, 2.0, 3.0], 0.5));
        sphere_union(&mut e, ([1.0, 2.0, 3.0], 2.0));
        assert_eq!(e, ([1.0, 2.0, 3.0], 2.0));
        // Contained sphere: unchanged.
        let mut c = ([0.0; 3], 5.0);
        sphere_union(&mut c, ([1.0, 0.0, 0.0], 1.0));
        assert_eq!(c, ([0.0; 3], 5.0));
    }

    #[test]
    fn geometry_sphere_is_box_centre_and_max_distance() {
        let (c, r) = geometry_sphere(&[0.0, 0.0, 0.0, 2.0, 0.0, 0.0, 0.0, 0.0, 4.0]).unwrap();
        assert_eq!(c, [1.0, 0.0, 2.0]);
        assert!((r - 5.0f64.sqrt()).abs() < 1e-12);
        assert!(geometry_sphere(&[]).is_none());
    }

    #[test]
    fn instanced_transparent_sorts_by_instance_bounding_sphere() {
        // three r169 InstancedMesh: the sort point is the centre of the union
        // of the geometry sphere under every instance matrix, not the first
        // instance. Instances at z 0 and z 1 (point geometry) → centre z 0.5.
        let id = translate(0.0, 0.0, 0.0, 1.0);
        let mut inst = batch(0, true, 0.0);
        inst.matrices = vec![translate(0.0, 0.0, 0.0, 1.0), translate(0.0, 0.0, 1.0, 1.0)];
        inst.sort_center = geometry_bounds_center(&inst.positions);
        let near = batch(0, true, 0.3);
        let far = batch(0, true, 0.7);
        let all = [near.clone(), inst.clone(), far.clone()];
        assert_eq!(draw_order(&all, &id), vec![2, 1, 0]);
        assert!((instanced_sort_point(&inst).unwrap()[2] - 0.5).abs() < 1e-12);
        // Scaled instance: radius × getMaxScaleOnAxis. Geometry r 1 around
        // the origin; instance A at x 0 (r 1), B at x 10 scale 3 (r 3):
        // union centre x = (−1 + 13) / 2 = 6.
        let mut big = batch(0, true, 0.0);
        big.positions = vec![-1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0];
        big.matrices = vec![
            translate(0.0, 0.0, 0.0, 1.0),
            translate(10.0, 0.0, 0.0, 3.0),
        ];
        big.sort_center = geometry_bounds_center(&big.positions);
        assert!((instanced_sort_point(&big).unwrap()[0] - 6.0).abs() < 1e-12);
        // renderOrder still wins over depth.
        let mut late = inst.clone();
        late.render_order = 1;
        assert_eq!(draw_order(&[late, far.clone()], &id), vec![1, 0]);
        // Without a sort centre (legacy) the first instance origin (z 0) is
        // used: drawn last.
        inst.sort_center = None;
        assert_eq!(draw_order(&[near, inst, far], &id), vec![2, 0, 1]);
    }

    /// Transparent instanced batch of the three r169 reference below.
    fn three_instanced() -> MeshBatch {
        let mut b = batch(0, true, 0.0);
        b.positions = vec![-1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.5];
        b.matrices = vec![
            translate(0.0, 0.0, 0.0, 1.0),
            translate(4.0, 0.0, 2.0, 1.0),
            translate(1.0, 0.0, 7.0, 2.0),
        ];
        b.sort_center = geometry_bounds_center(&b.positions);
        b
    }

    #[test]
    fn same_bits_sees_every_value() {
        let a: Vec<f32> = (0..600u16).map(f32::from).collect();
        assert!(same_bits(&a, &a.clone()));
        for i in [0, 255, 256, 599] {
            let mut b = a.clone();
            b[i] += 0.5;
            assert!(!same_bits(&a, &b), "value {i}");
        }
        assert!(!same_bits(&a, &a[..599]));
        assert!(same_bits(&[], &[]));
    }

    #[test]
    fn instance_sphere_is_computed_once_and_follows_content() {
        // Centres of `InstancedMesh.boundingSphere` printed by three r169
        // (node, `Frustum.intersectsObject` on a new mesh per content; five
        // frames of one mesh computed the sphere once).
        let base = three_instanced();
        let mut moved = base.clone();
        moved.matrices[1] = translate(4.0, 0.0, -9.0, 1.0);
        let mut geometry = base.clone();
        geometry.positions = vec![-1.0, 0.0, 0.0, 3.0, 0.0, 0.0, 0.0, 2.0, 0.5];
        // Hidden instance (web `ZERO_MATRIX`) and a smaller `count`.
        let mut zero = base.clone();
        zero.matrices[1] = translate(0.0, 0.0, 0.0, 0.0);
        let mut two = base.clone();
        two.matrices.truncate(2);
        let cases = [
            (base, [1.595_212_309_648_503_6, 0.0, 3.779_923_064_696_852]),
            (
                geometry,
                [3.0, 1.501_100_563_608_118_7, 4.381_878_522_550_742],
            ),
            (
                moved,
                [1.665_090_535_585_789_2, 0.0, -0.314_813_793_133_023_7],
            ),
            (zero, [0.570_421_302_600_680_9, 0.0, 4.385_554_443_854_936]),
            (two, [2.0, 0.0, 1.25]),
        ];
        let id = translate(0.0, 0.0, 0.0, 1.0);
        let mut cache = InstanceSphereCache::default();
        for (n, (b, three)) in cases.iter().enumerate() {
            let p = instanced_sort_point(b).unwrap();
            for k in 0..3 {
                assert!((p[k] - three[k]).abs() < 1e-9, "{p:?} vs {three:?}");
            }
            let all = std::slice::from_ref(b);
            for repeat in 0..5 {
                let order = cache.draw_order(all, &id);
                assert_eq!(order, vec![0]);
                let expected = usize::from(repeat == 0);
                assert_eq!(cache.computed(), expected, "case {n} frame {repeat}");
                // Exactly the current sphere is kept, the replaced one freed.
                let kept: Vec<_> = cache.spheres.iter().map(|s| s.point).collect();
                assert_eq!(kept, vec![Some(p)], "case {n}");
            }
        }
        // Colour and opacity do not enter the sphere.
        let mut tinted = cases[4].0.clone();
        tinted.colors[0] = [0.5; 3];
        tinted.material.opacity = 0.25;
        cache.draw_order(&[tinted], &id);
        assert_eq!(cache.computed(), 0);
    }

    #[test]
    fn sprite_sorts_by_origin_world_geometry_by_bounds_centre() {
        // three r169: a Sprite sorts by its matrixWorld position (port:
        // sort_center None + origin translation); a Mesh with world-space
        // geometry under an identity matrix (rivers, plates, territory)
        // by the geometry bounds centre.
        let id = translate(0.0, 0.0, 0.0, 1.0);
        let sprite = batch(0, true, 0.6);
        let mut ribbon = batch(0, true, 0.0);
        ribbon.positions = vec![0.0, 0.0, 0.8, 1.0, 0.0, 1.0, 0.0, 1.0, 0.8];
        ribbon.sort_center = geometry_bounds_center(&ribbon.positions);
        assert_eq!(
            draw_order(&[sprite.clone(), ribbon.clone()], &id),
            vec![1, 0]
        );
        ribbon.sort_center = None;
        assert_eq!(draw_order(&[sprite, ribbon], &id), vec![0, 1]);
    }

    #[test]
    fn normal_matrix_is_inverse_transpose() {
        // Non-uniform scale (2, 4, 1): normals scale by (1/2, 1/4, 1).
        let mut m = [0.0f32; 16];
        m[0] = 2.0;
        m[5] = 4.0;
        m[10] = 1.0;
        m[15] = 1.0;
        let n = normal_matrix(&m);
        assert!((n[0][0] - 0.5).abs() < 1e-6);
        assert!((n[1][1] - 0.25).abs() < 1e-6);
        assert!((n[2][2] - 1.0).abs() < 1e-6);
        assert!(n[0][1].abs() < 1e-6 && n[1][0].abs() < 1e-6);
        // A rotation is its own inverse transpose.
        let (s, c) = (0.6f32, 0.8f32);
        let mut r = [0.0f32; 16];
        r[0] = c;
        r[1] = s;
        r[4] = -s;
        r[5] = c;
        r[10] = 1.0;
        r[15] = 1.0;
        let n = normal_matrix(&r);
        assert!((n[0][0] - c).abs() < 1e-6 && (n[0][1] - s).abs() < 1e-6);
        assert!((n[1][0] + s).abs() < 1e-6 && (n[1][1] - c).abs() < 1e-6);
        assert!(det3(&r) > 0.0);
        r[10] = -1.0;
        assert!(det3(&r) < 0.0);
    }
}
