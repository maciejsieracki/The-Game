//! Scene shadows and scene fog of the world map (R-CLAUDE-R3D-CIENIE-MGLA-A),
//! 1:1 with the web `buildScene` (pin `07d2fbd72`, `gra/src/render/scene.ts`)
//! and the quality presets of `gra/src/render/mapRenderStyle.ts`:
//!
//! - `renderer.shadowMap.enabled = preset.shadowsEnabled`,
//!   `renderer.shadowMap.type = THREE.PCFSoftShadowMap` (`scene.ts:1646-1647`);
//! - only the sun casts: `sun.castShadow = preset.shadowsEnabled`, map size
//!   `preset.shadowMapSize` (`:1679-1682`); the fill light does not cast
//!   (`:1695-1697`);
//! - sun shadow camera: orthographic, `near = 0.5`, `far = 500`, frustum
//!   `±sc` with `sc = max(70, max(szerokoscQ, wysokoscR) · R · 0.55)` for the
//!   roblox style (`:1683-1691`); the light sits at `(60, 100, 40)` and looks
//!   at its default target, the origin;
//! - no `shadow.bias` / `shadow.normalBias` anywhere in `gra/src` → three's
//!   defaults `0` / `0`;
//! - presets (`mapRenderStyle.ts:129-161`): `low` → shadows off, map 512,
//!   `fogFarMul 0.72`; `medium` (default) → shadows off, map 1024,
//!   `fogFarMul 0.9`; `high` → shadows on, map 1024, `fogFarMul 1.0`;
//! - fog (`scene.ts:1661-1667`, palette `mapRenderStyle.ts:560-566`): roblox
//!   has no `fogExp`, so `THREE.Fog(0xc8d6e0, 60, 680 · fogFarMul)`; the civ
//!   palette would use `FogExp2(0x9fcfe6, 0.0075)` (both modes are
//!   implemented).
//!
//! three r169 semantics reproduced by the shader (`terrain.wgsl`) and by the
//! CPU references here:
//!
//! - shadow pass: depth of the casters seen from the light camera; a
//!   `FrontSide` material renders its back faces, `BackSide` its front faces,
//!   `DoubleSide` both (`WebGLShadowMap` `shadowSide`);
//! - `getShadow` with `SHADOWMAP_TYPE_PCF_SOFT`: 4 × 4 texel footprint with
//!   bilinear edge weights, `texture2DCompare = step(z, depth)` on a
//!   `NearestFilter`, `ClampToEdge` depth map, outside the light frustum
//!   (`x`/`y` outside `0..1` or `z > 1`) the factor is 1; the factor scales
//!   the sun's direct light (diffuse and specular) of receivers only;
//! - `fog_fragment`: `fogFactor = smoothstep(near, far, depth)` (linear) or
//!   `1 − exp(−density² · depth²)` (exp2) with `depth = −mvPosition.z`,
//!   mixed AFTER `colorspace_fragment`, i.e. on sRGB-encoded values, with the
//!   fog colour in the output colour space (`getUnlitUniformColorSpace`).
//!
//! Which batches cast / receive (R-CLAUDE-R3D-CIENIE-MGLA-B): the web sets
//! `castShadow` / `receiveShadow` per mesh; [`WEB_SHADOW_FLAGS`] maps every
//! batch label prefix of the world map (terrain, coast, backdrop, forests,
//! improvements, deposits, villages, wonders, cities, siege camps, units,
//! outlines) to the web flags with the pin line (merged decor: to what the web
//! draws, no received shadow, see the table). On top of the flags a batch
//! must be "lit, opaque triangles" (unlit sprites, stat plates and transparent overlays
//! neither cast nor receive, as their web materials have no shadow chunk or
//! are transparent; the one exception are the build-mode ghosts, lit and
//! translucent, which receive). Labels outside the table keep that rule alone.
//!
//! Shadow map cache (web `renderer.shadowMap.autoUpdate = false` +
//! `needsUpdate = true` on a scene change, `scene.ts:1654-1655`,
//! `scene.ts:3249`, `scene.ts:3659`, `main.ts:3398/3426/17100`):
//! [`ShadowMapCache`] keeps the shadow map between frames and redraws it only
//! when [`ShadowMapCache::mark_needs_update`] was called or the caster set /
//! the light changed (key over the casters and [`ShadowSettings`]).

use super::draw::{BatchTopology, MeshBatch};
use super::objects::GHOST_LABEL;
use crate::jsmath::js_exp;
use crate::pick::hex::HEX_R;
use crate::terrain::color::Color;

/// Render quality setting (web `QualityTier`, `mapRenderStyle.ts:19`).
#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum QualityTier {
    /// `'low'`.
    Low,
    /// `'medium'` (web default).
    Medium,
    /// `'high'`.
    High,
}

/// The shadow / fog part of the web `ResolvedRenderPreset`.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct RenderPreset {
    /// `shadowsEnabled`.
    pub shadows_enabled: bool,
    /// `shadowMapSize`.
    pub shadow_map_size: u32,
    /// `fogFarMul`.
    pub fog_far_mul: f64,
}

impl QualityTier {
    /// Preset of this tier (`resolveRenderPreset`, `mapRenderStyle.ts:129-161`).
    #[must_use]
    pub const fn preset(self) -> RenderPreset {
        match self {
            Self::Low => RenderPreset {
                shadows_enabled: false,
                shadow_map_size: 512,
                fog_far_mul: 0.72,
            },
            Self::Medium => RenderPreset {
                shadows_enabled: false,
                shadow_map_size: 1024,
                fog_far_mul: 0.9,
            },
            Self::High => RenderPreset {
                shadows_enabled: true,
                shadow_map_size: 1024,
                fog_far_mul: 1.0,
            },
        }
    }
}

/// Sun shadow of a directional light (three `DirectionalLightShadow`).
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct ShadowSettings {
    /// Light position (`sun.position`).
    pub light_position: [f64; 3],
    /// Light target (`sun.target.position`).
    pub target: [f64; 3],
    /// Orthographic horizontal half extent: `left = −extent`,
    /// `right = extent`.
    pub extent: f64,
    /// Orthographic vertical half extent: `top = extent_y`,
    /// `bottom = −extent_y` (equal to `extent` on the world map; the battle
    /// sun has its own, R-CLAUDE-R3D-BITWA-D).
    pub extent_y: f64,
    /// `shadow.camera.near`.
    pub near: f64,
    /// `shadow.camera.far`.
    pub far: f64,
    /// `shadow.mapSize` (square).
    pub map_size: u32,
    /// `shadow.bias`.
    pub bias: f64,
    /// `shadow.normalBias`.
    pub normal_bias: f64,
}

fn sub(a: [f64; 3], b: [f64; 3]) -> [f64; 3] {
    [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

fn cross(a: [f64; 3], b: [f64; 3]) -> [f64; 3] {
    [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ]
}

fn dot(a: [f64; 3], b: [f64; 3]) -> f64 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

fn unit(v: [f64; 3]) -> [f64; 3] {
    let l = dot(v, v).sqrt();
    v.map(|c| c / l)
}

/// Column-major product `a · b`.
fn mul(a: &[f64; 16], b: &[f64; 16]) -> [f64; 16] {
    std::array::from_fn(|i| {
        let (c, r) = (i / 4, i % 4);
        (0..4).map(|k| a[k * 4 + r] * b[c * 4 + k]).sum()
    })
}

impl ShadowSettings {
    /// Sun shadow of the web world map, roblox style, for a map of
    /// `cols × rows` hexes (`szerokoscQ`, `wysokoscR`) and a square depth map
    /// of `map_size` texels (see the module docs).
    #[must_use]
    pub fn web_roblox(map_size: u32, cols: u32, rows: u32) -> Self {
        let extent = (f64::from(cols.max(rows)) * HEX_R * 0.55).max(70.0);
        Self {
            light_position: [60.0, 100.0, 40.0],
            target: [0.0; 3],
            extent,
            extent_y: extent,
            near: 0.5,
            far: 500.0,
            map_size,
            bias: 0.0,
            normal_bias: 0.0,
        }
    }

    /// World → light view (`shadow.camera.matrixWorldInverse`, three
    /// `lookAt` with up `(0, 1, 0)`), column-major.
    #[must_use]
    pub fn view_matrix(&self) -> [f64; 16] {
        let z = unit(sub(self.light_position, self.target));
        let mut x = cross([0.0, 1.0, 0.0], z);
        if dot(x, x) < 1e-12 {
            // three nudges z when it is parallel to up.
            x = cross([0.0, 1.0, 0.0], unit([z[0], z[1], z[2] + 1e-4]));
        }
        let x = unit(x);
        let y = cross(z, x);
        let p = self.light_position;
        [
            x[0],
            y[0],
            z[0],
            0.0,
            x[1],
            y[1],
            z[1],
            0.0,
            x[2],
            y[2],
            z[2],
            0.0,
            -dot(x, p),
            -dot(y, p),
            -dot(z, p),
            1.0,
        ]
    }

    /// Light view-projection in wgpu clip space (`z` in `0..1`, equal to
    /// three's `0.5 · ndc.z + 0.5` for an orthographic camera).
    #[must_use]
    pub fn view_proj(&self) -> [f64; 16] {
        let (e, ey) = (self.extent, self.extent_y);
        let (n, f) = (self.near, self.far);
        let proj = [
            1.0 / e,
            0.0,
            0.0,
            0.0,
            0.0,
            1.0 / ey,
            0.0,
            0.0,
            0.0,
            0.0,
            -1.0 / (f - n),
            0.0,
            0.0,
            0.0,
            -n / (f - n),
            1.0,
        ];
        mul(&proj, &self.view_matrix())
    }

    /// World → shadow coordinates `(u, v, z)`: `u` / `v` in `0..1` over the
    /// depth map (`v = 0` is the first texel row, the top of the light
    /// frustum), `z` the light depth in `0..1`.
    #[must_use]
    pub fn shadow_matrix(&self) -> [f64; 16] {
        let to_uv = [
            0.5, 0.0, 0.0, 0.0, 0.0, -0.5, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.5, 0.5, 0.0, 1.0,
        ];
        mul(&to_uv, &self.view_proj())
    }

    /// Shadow coordinates of world point `p` (see [`Self::shadow_matrix`]).
    #[must_use]
    pub fn shadow_coord(&self, p: [f64; 3]) -> [f64; 3] {
        let m = self.shadow_matrix();
        std::array::from_fn(|r| m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r])
    }
}

/// Scene fog (`THREE.Fog` / `THREE.FogExp2`); colours are sRGB-encoded
/// `0..=1` (the output colour space, see the module docs).
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum SceneFog {
    /// `THREE.Fog(color, near, far)`.
    Linear {
        /// Fog colour, sRGB-encoded.
        color: [f64; 3],
        /// `near`.
        near: f64,
        /// `far`.
        far: f64,
    },
    /// `THREE.FogExp2(color, density)`.
    Exp2 {
        /// Fog colour, sRGB-encoded.
        color: [f64; 3],
        /// `density`.
        density: f64,
    },
}

fn srgb_hex(hex: u32) -> [f64; 3] {
    [16, 8, 0].map(|s| f64::from((hex >> s) & 0xff) / 255.0)
}

fn smoothstep(e0: f64, e1: f64, x: f64) -> f64 {
    let t = ((x - e0) / (e1 - e0)).clamp(0.0, 1.0);
    t * t * (3.0 - 2.0 * t)
}

impl SceneFog {
    /// Fog of the web world map, roblox style, for a map of `cols × rows`
    /// hexes. In the pin the roblox branch of `buildScene` replaces the
    /// palette fog of `scene.ts:1661-1667` (`near 60`, `far 680 ×
    /// fogFarMul`) with `scene.ts:3072-3074`: `near = mapSpan × 0.28`,
    /// `far = max(mapSpan × 2.6, maxZoomDist × 5.5)`, `mapSpan =
    /// mapSpanForCam` (`scene.ts:3001-3003`); the quality preset does not
    /// apply.
    #[must_use]
    pub fn web_roblox(cols: u32, rows: u32) -> Self {
        let map_span = crate::gpu::sky_map_span(cols, rows);
        Self::Linear {
            color: srgb_hex(0x00c8_d6e0),
            near: map_span * 0.28,
            far: (map_span * 2.6).max(crate::pick::camera::max_zoom_dist(cols, rows) * 5.5),
        }
    }

    /// Fog of the web `civ` palette (`FogExp2(0x9fcfe6, 0.0075)`).
    #[must_use]
    pub fn web_civ() -> Self {
        Self::Exp2 {
            color: srgb_hex(0x009f_cfe6),
            density: 0.0075,
        }
    }

    /// Fog colour (sRGB-encoded).
    #[must_use]
    pub const fn color(&self) -> [f64; 3] {
        match *self {
            Self::Linear { color, .. } | Self::Exp2 { color, .. } => color,
        }
    }

    /// three `fogFactor` at view depth `depth` (`−mvPosition.z`).
    #[must_use]
    pub fn factor(&self, depth: f64) -> f64 {
        match *self {
            Self::Linear { near, far, .. } => smoothstep(near, far, depth),
            Self::Exp2 { density, .. } => 1.0 - js_exp(-density * density * depth * depth),
        }
    }

    /// Fogged output colour: `mix(srgb, fogColor, fogFactor)`.
    #[must_use]
    pub fn apply(&self, srgb: [f64; 3], depth: f64) -> [f64; 3] {
        let f = self.factor(depth);
        let c = self.color();
        [0, 1, 2].map(|k| srgb[k] + (c[k] - srgb[k]) * f)
    }

    /// Uniform floats: colour + mode (1 linear, 2 exp2), then near, far,
    /// density, 0.
    #[allow(clippy::cast_possible_truncation)]
    fn uniform_floats(&self) -> [f32; 8] {
        let c = self.color().map(|v| v as f32);
        match *self {
            Self::Linear { near, far, .. } => {
                [c[0], c[1], c[2], 1.0, near as f32, far as f32, 0.0, 0.0]
            }
            Self::Exp2 { density, .. } => [c[0], c[1], c[2], 2.0, 0.0, 0.0, density as f32, 0.0],
        }
    }
}

/// Shadows and fog of one frame. [`FrameEffects::NONE`] renders exactly like
/// before this topic.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct FrameEffects {
    /// Sun shadow; `None` = `renderer.shadowMap.enabled = false`.
    pub shadow: Option<ShadowSettings>,
    /// Scene fog; `None` = `scene.fog = null`.
    pub fog: Option<SceneFog>,
    /// `renderer.toneMapping = ACESFilmicToneMapping` with this
    /// `toneMappingExposure`; `None` = three's default `NoToneMapping`
    /// (the world map, roblox style).
    pub aces_exposure: Option<f64>,
}

impl FrameEffects {
    /// No shadows, no fog.
    pub const NONE: Self = Self {
        shadow: None,
        fog: None,
        aces_exposure: None,
    };

    /// Shadows and fog of the web world map (roblox style) for render
    /// quality `quality` and a map of `cols × rows` hexes.
    #[must_use]
    pub fn web_roblox(quality: QualityTier, cols: u32, rows: u32) -> Self {
        let preset = quality.preset();
        Self {
            shadow: preset
                .shadows_enabled
                .then(|| ShadowSettings::web_roblox(preset.shadow_map_size, cols, rows)),
            fog: Some(SceneFog::web_roblox(cols, rows)),
            aces_exposure: None,
        }
    }

    /// Uniform floats appended to the scene block of `terrain.wgsl`: shadow
    /// matrix (16), shadow params (enabled, map size, bias, normal bias), fog
    /// colour + mode, fog near / far / density, tone mapping (enabled,
    /// exposure).
    #[must_use]
    #[allow(clippy::cast_possible_truncation, clippy::cast_precision_loss)]
    pub fn uniform_floats(&self) -> Vec<f32> {
        let mut v = Vec::with_capacity(32);
        match &self.shadow {
            Some(s) => {
                v.extend(s.shadow_matrix().map(|x| x as f32));
                v.extend_from_slice(&[1.0, s.map_size as f32, s.bias as f32, s.normal_bias as f32]);
            }
            None => {
                v.extend_from_slice(&[0.0; 16]);
                v.extend_from_slice(&[0.0, 1.0, 0.0, 0.0]);
            }
        }
        match &self.fog {
            Some(f) => v.extend_from_slice(&f.uniform_floats()),
            None => v.extend_from_slice(&[0.0; 8]),
        }
        match self.aces_exposure {
            Some(e) => v.extend_from_slice(&[1.0, e as f32, 0.0, 0.0]),
            None => v.extend_from_slice(&[0.0, 1.0, 0.0, 0.0]),
        }
        v
    }
}

/// Web `castShadow` / `receiveShadow` of a batch family (pin `07d2fbd72`).
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct ShadowFlags {
    /// `castShadow`.
    pub cast: bool,
    /// `receiveShadow`.
    pub receive: bool,
}

/// One row of [`WEB_SHADOW_FLAGS`].
#[derive(Clone, Copy, Debug)]
pub struct ShadowFlagRow {
    /// Batch label prefix.
    pub prefix: &'static str,
    /// Web flags.
    pub flags: ShadowFlags,
    /// Source in `gra/src` at pin `07d2fbd72`.
    pub web: &'static str,
    /// The family keeps the flags of each source mesh: a label ending in a
    /// node tag ([`NODE_SHADOW_TAG_SEP`] + `cr` / `c-` / `-r` / `--`) takes
    /// the tag, `flags` is the fallback for untagged labels.
    pub per_node: bool,
}

/// Separator of the node shadow tag at the end of a batch label.
pub const NODE_SHADOW_TAG_SEP: char = '~';

const fn row(prefix: &'static str, cast: bool, receive: bool, web: &'static str) -> ShadowFlagRow {
    ShadowFlagRow {
        prefix,
        flags: ShadowFlags { cast, receive },
        web,
        per_node: false,
    }
}

const fn node_row(
    prefix: &'static str,
    cast: bool,
    receive: bool,
    web: &'static str,
) -> ShadowFlagRow {
    ShadowFlagRow {
        per_node: true,
        ..row(prefix, cast, receive, web)
    }
}

/// Flags of a trailing node tag of `label`, `None` without one.
fn node_tag_flags(label: &str) -> Option<ShadowFlags> {
    let (_, tag) = label.rsplit_once(NODE_SHADOW_TAG_SEP)?;
    let (cast, receive) = match tag {
        "cr" => (true, true),
        "c-" => (true, false),
        "-r" => (false, true),
        "--" => (false, false),
        _ => return None,
    };
    Some(ShadowFlags { cast, receive })
}

/// Source of the rows of the merged decor: `collapseToMergedMesh` sets
/// `receiveShadow = true`, but the web draws no shadow on the result, so the
/// rows have `receive = false`. The merged geometry has no `normal` attribute
/// (`mergeDecor.ts:134-140`), so the vertex shader reads the zero vector and
/// `shadowmap_vertex` of three r169 normalises it; the shadow coordinate most
/// likely becomes NaN and fails the frustum test of `getShadow`, i.e. "lit".
/// The effect is measured (llvmpipe and SwiftShader): with a `normal` added to
/// the merged mesh the web draws those shadows, and without them the port is
/// closer to the pin in every changed frame (`tools/web_compare/README.md`,
/// "Shadows on merged decor").
const MERGED_DECOR: &str =
    "render/mergeDecor.ts:134-144 (receiveShadow = true, but no normal: no shadow drawn)";

/// Web shadow flags per batch label prefix (first match wins). A flag the
/// web never sets is three's default `false`; [`MERGED_DECOR`] rows hold what
/// the web draws, not the flag it sets.
pub const WEB_SHADOW_FLAGS: &[ShadowFlagRow] = &[
    // Terrain hex prisms (InstancedMesh per terrain).
    row("prism:", true, true, "render/scene.ts:1790-1791"),
    // Mountain peaks / hill bumps.
    row("solid:gora", true, true, "render/scene.ts:1840-1841"),
    row("solid:wzgorze", true, true, "render/scene.ts:1849-1850"),
    // Coast water / sand instances (flushCoastLayer).
    row("coast:", false, true, "render/scene.ts:2767-2768"),
    // Deep ocean plane: receive off, cast never set.
    row("backdrop:ocean", false, false, "render/scene.ts:3039"),
    // World frame bars.
    row("backdrop:frame", true, true, "render/scene.ts:3056-3057"),
    // Forest / jungle instanced layers.
    row("las:", true, true, "render/scene.ts:1806-1807"),
    row("djungla:", true, true, "render/scene.ts:1806-1807"),
    // Per-hex decor collapsed by collapseToMergedMesh (villages main.ts:3382,
    // camps main.ts:3410, deposits main.ts:3179, improvements main.ts:17091):
    // casts, receives nothing. `camp:` is drawn only by tests so far.
    row("improvement:", true, false, MERGED_DECOR),
    row("deposit:", true, false, MERGED_DECOR),
    row("village:", true, false, MERGED_DECOR),
    row("camp:", true, false, MERGED_DECOR),
    // Desert dune (one icosahedron) stays below the collapse limit of
    // `styledOverlays` (`scene.ts:2796-2830`, 7 meshes), so it keeps its own
    // flags; the oasis group is collapsed.
    row(
        "dune#",
        true,
        false,
        "render/mapRenderStyle.ts:1935 (buildStyleDune)",
    ),
    row("oasis#", true, false, MERGED_DECOR),
    // Wonder models (`wonderModels.ts`): flags of each mesh, tagged per node
    // by `gpu::wonders`; `box` casts and receives, `cyl` / `cone` cast only,
    // the colosseum arena receives only. Fallback = `box`.
    node_row(
        "wonder:",
        true,
        true,
        "render/wonderModels.ts:38-39,49,59,278 (node flags)",
    ),
    // City models (roblox style, cities.ts:241-250): flags of each mesh,
    // tagged per node by `gpu::objects`; B / CYL / CONE parts (bodies and
    // roofs) cast only, the `plac` circle neither. Fallback = cast only.
    node_row(
        "city:",
        true,
        false,
        "render/miasto-kamien.ts:106,120,133 / miasto-braz.ts:116,130,143 (node flags)",
    ),
    // Siege camps (`siegeCampModels.ts`): flags of each mesh, tagged per node
    // by `gpu::siege_cache`; bodies, heads, tents, ram body / roof / beam,
    // tower and ramp cast only, every other mesh sets neither flag, as the
    // disc and ring of `siegeMarker.ts`. Fallback = cast only.
    node_row(
        "siege:",
        true,
        false,
        "render/siegeCampModels.ts:22,26,47,53,58,80,93,112 (node flags)",
    ),
    // Build-mode ghosts: `applyGhostMaterial` clears `castShadow`, each mesh
    // keeps `receiveShadow`, tagged per node by `gpu::ghost_batches`.
    node_row("ghost:", false, true, "main.ts:15719-15724 (node flags)"),
    // Unit models: no castShadow / receiveShadow in units.ts (three default).
    row(
        "unit:",
        false,
        false,
        "render/units.ts (unset, three default false)",
    ),
    // Stars of a unit token: no flags either.
    row(
        "stars:",
        false,
        false,
        "render/unitVeteranBadges.ts (unset, three default false)",
    ),
    row(
        "commander:",
        false,
        false,
        "render/unitVeteranBadges.ts (unset, three default false)",
    ),
    // Battle scene (battle/battleScene.ts): flags copied from each node into
    // the label by `gpu::battle` (cast / receive).
    row(
        "battle/cr",
        true,
        true,
        "battle/battleScene.ts (node flags)",
    ),
    row(
        "battle/c-",
        true,
        false,
        "battle/battleScene.ts (node flags)",
    ),
    row(
        "battle/-r",
        false,
        true,
        "battle/battleScene.ts (node flags)",
    ),
    row(
        "battle/--",
        false,
        false,
        "battle/battleScene.ts (node flags)",
    ),
    // River ribbons, mouths, estuary funnels (flushRiverBucket).
    row("river:", false, false, "render/riverLod.ts:111-112"),
    // Selection outlines: never set (three default).
    row("outline:", false, false, "main.ts outline clones (unset)"),
];

/// Web flags of `label` ([`WEB_SHADOW_FLAGS`]), `None` outside the table.
#[must_use]
pub fn web_shadow_flags(label: &str) -> Option<ShadowFlags> {
    WEB_SHADOW_FLAGS
        .iter()
        .find(|r| label.starts_with(r.prefix))
        .map(|r| {
            if r.per_node {
                node_tag_flags(label).unwrap_or(r.flags)
            } else {
                r.flags
            }
        })
}

fn shadow_capable(b: &MeshBatch) -> bool {
    lit_triangles(b) && !b.material.transparent
}

fn lit_triangles(b: &MeshBatch) -> bool {
    b.topology == BatchTopology::Triangles && !b.material.shading.is_unlit()
}

/// Whether `b` is drawn into the shadow map (see the module docs).
#[must_use]
pub fn casts_shadow(b: &MeshBatch) -> bool {
    shadow_capable(b) && web_shadow_flags(&b.label).is_none_or(|f| f.cast)
}

/// Whether `b` is darkened by the sun shadow (see the module docs). A
/// build-mode ghost is lit and translucent: three shades it with the shadow
/// too.
#[must_use]
pub fn receives_shadow(b: &MeshBatch) -> bool {
    if b.label.starts_with(GHOST_LABEL) {
        return lit_triangles(b) && web_shadow_flags(&b.label).is_some_and(|f| f.receive);
    }
    shadow_capable(b) && web_shadow_flags(&b.label).is_none_or(|f| f.receive)
}

/// Label prefixes of the web materials created with `fog: false` on the
/// world map: the deep-ocean plane (`scene.ts:3026-3030`) and the frame bars
/// (`scene.ts:3043`); river water and deltas (`riverWaterMat` /
/// `coastDeltaMat`, `scene.ts:2016`, `:2028`, [`super::rivers`]).
pub const NO_FOG_LABELS: [&str; 2] = ["backdrop:", "river:"];

/// Whether `b` is mixed with the scene fog (three `material.fog`, default
/// `true`).
#[must_use]
pub fn receives_fog(b: &MeshBatch) -> bool {
    !NO_FOG_LABELS.iter().any(|p| b.label.starts_with(p))
}

/// Key of the shadow map content: the light and every caster.
#[must_use]
pub fn shadow_scene_key(
    shadow: Option<&ShadowSettings>,
    batches: &[impl std::borrow::Borrow<MeshBatch>],
) -> u64 {
    use std::hash::{Hash as _, Hasher as _};
    let mut h = std::collections::hash_map::DefaultHasher::new();
    match shadow {
        None => 0u8.hash(&mut h),
        Some(s) => {
            1u8.hash(&mut h);
            for v in s.light_position.iter().chain(&s.target) {
                v.to_bits().hash(&mut h);
            }
            for v in [s.extent, s.extent_y, s.near, s.far, s.bias, s.normal_bias] {
                v.to_bits().hash(&mut h);
            }
            s.map_size.hash(&mut h);
            let batches = batches.iter().map(std::borrow::Borrow::borrow);
            for b in batches.filter(|b| casts_shadow(b)) {
                b.label.hash(&mut h);
                format!("{:?}", b.material.side).hash(&mut h);
                for v in &b.positions {
                    v.to_bits().hash(&mut h);
                }
                b.indices.hash(&mut h);
                for m in &b.matrices {
                    for v in m {
                        v.to_bits().hash(&mut h);
                    }
                }
            }
        }
    }
    h.finish()
}

/// Shadow map kept between frames (web `shadowMap.autoUpdate = false`).
///
/// Web (pin `07d2fbd72`) sets `renderer.shadowMap.needsUpdate = true` on the
/// first render (`scene.ts:1654-1655`), when the zoom LOD turns shadows back
/// on (`scene.ts:3249`), on a fog diff that touched meshes (`scene.ts:3659`),
/// on a new / removed caster (`main.ts:3398`, `:3426`, `:17100`, `:17225`)
/// and on every frame of a move animation (`main.ts:44329`). Here the caster
/// / light changes are detected by [`shadow_scene_key`] and the rest is
/// [`ShadowMapCache::mark_needs_update`]. With shadows off
/// (`shadowMap.enabled = false`: Low / Medium preset, far zoom) three draws
/// no shadow pass and keeps `needsUpdate` for the next shadowed frame; the
/// first shadowed frame after that (quality switch back to High) draws
/// exactly one pass (R-CLAUDE-R3D-CIENIE-CACHE-20261223).
#[derive(Debug, Default)]
pub struct ShadowMapCache {
    pub(crate) map: Option<(wgpu::Texture, u32)>,
    key: Option<u64>,
    needs_update: bool,
    passes: u64,
    redrawn: bool,
    /// Bounding spheres of the transparent instanced batches, the other
    /// state three keeps per mesh between frames
    /// (R-CLAUDE-R3D-D1-SFERA-INSTANCJI-CACHE-20261223).
    pub(super) spheres: super::draw::InstanceSphereCache,
}

impl ShadowMapCache {
    /// Empty cache: the first frame draws the shadow map.
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// Web `renderer.shadowMap.needsUpdate = true`.
    pub fn mark_needs_update(&mut self) {
        self.needs_update = true;
    }

    /// Number of shadow passes drawn so far (diagnostics).
    #[must_use]
    pub fn passes(&self) -> u64 {
        self.passes
    }

    /// Instance bounding spheres computed by the last frame for the
    /// transparent sort (diagnostics; three computes one per
    /// `InstancedMesh`, not one per frame).
    #[must_use]
    pub fn instance_spheres(&self) -> usize {
        self.spheres.computed()
    }

    /// Whether the last frame drew the shadow pass (diagnostics).
    #[must_use]
    pub fn redrawn_last_frame(&self) -> bool {
        self.redrawn
    }

    /// Whether the next frame with `key` must redraw the map of `size`
    /// texels (`None`: shadows off, never redrawn); records the key and
    /// counts the pass when it must.
    pub(crate) fn take_update(&mut self, key: u64, size: Option<u32>) -> bool {
        let Some(size) = size else {
            // `shadowMap.enabled = false`: no pass; the stored key changes so
            // the next shadowed frame redraws, `needs_update` is kept.
            self.key = Some(key);
            self.redrawn = false;
            return false;
        };
        let size_ok = self.map.as_ref().is_some_and(|(_, s)| *s == size);
        let must = self.needs_update || self.key != Some(key) || !size_ok;
        if must {
            self.needs_update = false;
            self.key = Some(key);
            self.passes += 1;
        }
        self.redrawn = must;
        must
    }

    /// The stored map when it fits a frame: the map of `size` texels for a
    /// shadowed frame, any stored map for a frame without shadows (the
    /// shader does not sample it, the binding only has to exist).
    pub(crate) fn take_map(&mut self, size: Option<u32>) -> Option<(wgpu::Texture, u32)> {
        match (self.map.take(), size) {
            (Some(m), None) => Some(m),
            (Some(m), Some(s)) if m.1 == s => Some(m),
            _ => None,
        }
    }
}

/// CPU reference of three r169 `getShadow` for `PCFSoftShadowMap` at shadow
/// coordinates `coord` (`(u, v, z + bias)`), with `depth_at(column, row)`
/// the stored light depth of a texel (`1.0` where nothing was drawn) of a
/// `size × size` map. Indices are clamped to the map (`ClampToEdge`).
#[must_use]
#[allow(clippy::cast_possible_truncation)]
pub fn pcf_soft(depth_at: impl Fn(i64, i64) -> f64, size: u32, coord: [f64; 3]) -> f64 {
    let [u, v, z] = coord;
    if !(0.0..=1.0).contains(&u) || !(0.0..=1.0).contains(&v) || z > 1.0 {
        return 1.0;
    }
    let s = f64::from(size);
    let texel = 1.0 / s;
    let fx = (u * s + 0.5).fract();
    let fy = (v * s + 0.5).fract();
    let bu = u - fx * texel;
    let bv = v - fy * texel;
    let max = i64::from(size) - 1;
    let cmp = |dx: f64, dy: f64| {
        let i = (((bu + dx * texel) * s).floor() as i64).clamp(0, max);
        let j = (((bv + dy * texel) * s).floor() as i64).clamp(0, max);
        if z <= depth_at(i, j) {
            1.0
        } else {
            0.0
        }
    };
    let mix = |a: f64, b: f64, t: f64| a + (b - a) * t;
    (cmp(0.0, 0.0)
        + cmp(1.0, 0.0)
        + cmp(0.0, 1.0)
        + cmp(1.0, 1.0)
        + mix(cmp(-1.0, 0.0), cmp(2.0, 0.0), fx)
        + mix(cmp(-1.0, 1.0), cmp(2.0, 1.0), fx)
        + mix(cmp(0.0, -1.0), cmp(0.0, 2.0), fy)
        + mix(cmp(1.0, -1.0), cmp(1.0, 2.0), fy)
        + mix(
            mix(cmp(-1.0, -1.0), cmp(2.0, -1.0), fx),
            mix(cmp(-1.0, 2.0), cmp(2.0, 2.0), fx),
            fy,
        ))
        / 9.0
}

/// Linear sun colour × intensity used by the shadowed term (convenience for
/// references): the web roblox sun `0xfffef0 × 1.25`.
#[must_use]
pub fn web_roblox_sun_color() -> [f64; 3] {
    Color::from_hex(0x00ff_fef0).to_array().map(|c| c * 1.25)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn presets_match_web() {
        assert!(!QualityTier::Low.preset().shadows_enabled);
        assert!(!QualityTier::Medium.preset().shadows_enabled);
        assert!(QualityTier::High.preset().shadows_enabled);
        assert_eq!(QualityTier::Low.preset().shadow_map_size, 512);
        assert_eq!(QualityTier::High.preset().shadow_map_size, 1024);
        let fx = FrameEffects::web_roblox(QualityTier::Medium, 40, 30);
        assert!(fx.shadow.is_none());
        assert_eq!(
            fx.fog,
            Some(SceneFog::Linear {
                color: srgb_hex(0x00c8_d6e0),
                near: 74.0 * 0.28,
                far: 320.0 * 5.5
            })
        );
    }

    #[test]
    fn roblox_fog_matches_scene_ts_3074() {
        // 168 × 120: mapSpan = 168 × 1.85 = 310.8, maxZoomDist = 372.96.
        let SceneFog::Linear { near, far, .. } = SceneFog::web_roblox(168, 120) else {
            panic!("linear fog expected");
        };
        assert!((near - 310.8 * 0.28).abs() < 1e-9);
        assert!((far - 310.8 * 1.2 * 5.5).abs() < 1e-9);
        // Every quality tier gets the same fog (the preset does not apply).
        for q in [QualityTier::Low, QualityTier::Medium, QualityTier::High] {
            assert_eq!(
                FrameEffects::web_roblox(q, 24, 16).fog,
                Some(SceneFog::web_roblox(24, 16))
            );
        }
    }

    #[test]
    fn shadow_extent_rule() {
        assert!((ShadowSettings::web_roblox(1024, 40, 30).extent - 70.0).abs() < 1e-12);
        assert!((ShadowSettings::web_roblox(1024, 168, 120).extent - 92.4).abs() < 1e-9);
    }

    #[test]
    fn light_axis_maps_to_centre() {
        let s = ShadowSettings::web_roblox(1024, 10, 10);
        // The target projects to the centre; depth grows away from the light.
        let c = s.shadow_coord([0.0; 3]);
        assert!((c[0] - 0.5).abs() < 1e-12 && (c[1] - 0.5).abs() < 1e-12);
        let d = dot(s.light_position, s.light_position).sqrt();
        assert!((c[2] - (d - 0.5) / 499.5).abs() < 1e-12);
        // Higher points are closer to the light and higher on the map (v up).
        let up = s.shadow_coord([0.0, 10.0, 0.0]);
        assert!(up[2] < c[2] && up[1] < 0.5);
    }

    #[test]
    fn pcf_soft_limits() {
        let lit = pcf_soft(|_, _| 1.0, 64, [0.3, 0.4, 0.5]);
        let dark = pcf_soft(|_, _| 0.1, 64, [0.3, 0.4, 0.5]);
        let outside = pcf_soft(|_, _| 0.1, 64, [1.2, 0.4, 0.5]);
        assert!((lit - 1.0).abs() < 1e-12);
        assert!(dark.abs() < 1e-12);
        assert!((outside - 1.0).abs() < 1e-12);
        // Half-plane occluder: a value strictly between 0 and 1 at the edge.
        let edge = pcf_soft(|i, _| if i < 32 { 0.1 } else { 1.0 }, 64, [0.5, 0.5, 0.5]);
        assert!(edge > 0.0 && edge < 1.0);
    }

    #[test]
    fn fog_formulas() {
        let f = SceneFog::Linear {
            color: srgb_hex(0x00c8_d6e0),
            near: 60.0,
            far: 680.0,
        };
        assert!(f.factor(10.0).abs() < 1e-12);
        assert!((f.factor(370.0) - 0.5).abs() < 1e-12);
        assert!((f.factor(1000.0) - 1.0).abs() < 1e-12);
        let e = SceneFog::web_civ();
        let k = 0.0075_f64 * 0.0075 * 100.0 * 100.0;
        assert!((e.factor(100.0) - (1.0 - js_exp(-k))).abs() < 1e-12);
        let out = f.apply([0.0, 0.0, 0.0], 370.0);
        assert!((out[0] - 0.5 * 200.0 / 255.0).abs() < 1e-12);
    }
}
