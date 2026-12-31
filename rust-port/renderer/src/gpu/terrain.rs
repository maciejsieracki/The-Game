//! Terrain pipeline (R-CLAUDE-R3D-TEREN-A): draws the CPU terrain build of
//! [`crate::terrain::build_terrain`] offscreen.
//!
//! What is drawn, in this order (opaque, depth-tested, back faces culled like
//! three.js `FrontSide`):
//! 1. the ocean backdrop plane and the four world-frame bars
//!    ([`TerrainScene::backdrop`], `scene.ts:2997-3062`);
//! 2. the hex prisms, one instanced batch per terrain type
//!    ([`TerrainScene::prisms`]);
//! 3. the mountain and hill solids, one batch per variant
//!    ([`TerrainScene::gora`], [`TerrainScene::wzgorze`]; geometry
//!    [`crate::decor::relief::relief_geometria`] with its vertex colours,
//!    `TEREN_MATERIAL` = white Lambert, `scene.ts:1856-1880, 2414-2430`);
//! 4. the coast layers ("plaże", [`TerrainScene::coast`]).
//!
//! Colours: three.js multiplies `material.color` by `instanceColor` and the
//! vertex colour (all linear); the first product is precomputed per instance
//! on the CPU, the vertex colour is a vertex attribute. Shading is flat
//! `MeshLambertMaterial` under [`SceneLights`] (R-CLAUDE-R3D-TEREN-B); the
//! linear result is encoded to sRGB in the shader (three
//! `outputColorSpace = SRGBColorSpace`, `NoToneMapping` for roblox). Shadows,
//! scene fog and fog of war are not part of this pass yet.

use super::context::GpuContext;
use super::draw::{
    geometry_bounds_center, render_batches, BatchMaterial, BatchTopology, MeshBatch,
    MESH_DEPTH_FORMAT, MESH_TARGET_FORMAT, MESH_WGSL,
};
use super::error::GpuError;
use super::fog_of_war::{dim, FogOfWar};
use super::image::RgbaImage;
use super::lighting::SceneLights;
use crate::decor::relief::{relief_geometria, ReliefKind};
use crate::geom::Mesh;
use crate::pick::camera::PickCamera;
use crate::pick::terrain::Terrain;
use crate::terrain::{
    coast::CoastLayerKind, zero_matrix, InstanceLayer, PlacedMesh, SolidLayer, TerrainScene,
};

/// Colour format of the terrain target (since R-CLAUDE-R3D-JEDNOSTKI-A
/// plain RGBA8 with the sRGB encode in the shader, see [`super::draw`]).
pub const TERRAIN_TARGET_FORMAT: wgpu::TextureFormat = MESH_TARGET_FORMAT;

/// Depth format of the terrain pass.
pub const TERRAIN_DEPTH_FORMAT: wgpu::TextureFormat = MESH_DEPTH_FORMAT;

/// WGSL source of the terrain pipeline (the shared mesh pipeline).
pub const TERRAIN_WGSL: &str = MESH_WGSL;

/// One instanced terrain draw (the shared [`MeshBatch`]).
pub type TerrainBatch = MeshBatch;

fn terrain_batch(
    label: String,
    positions: Vec<f32>,
    vertex_colors: Vec<f32>,
    indices: Vec<u32>,
    matrices: Vec<[f32; 16]>,
    colors: Vec<[f32; 3]>,
) -> TerrainBatch {
    let sort_center = geometry_bounds_center(&positions);
    MeshBatch {
        label,
        positions,
        vertex_colors,
        normals: Vec::new(),
        uvs: Vec::new(),
        indices,
        topology: BatchTopology::Triangles,
        texture: None,
        matrices,
        colors,
        material: BatchMaterial::lambert_flat(),
        render_order: 0,
        group_order: 0,
        sort_center,
        sort_point: None,
    }
}

fn mesh_indices(mesh: &Mesh) -> Vec<u32> {
    mesh.indices.clone().unwrap_or_else(|| {
        let n = u32::try_from(mesh.positions.len() / 3).unwrap_or(u32::MAX);
        (0..n).collect()
    })
}

#[allow(clippy::cast_possible_truncation)] // f64 → f32 for the GPU buffer
fn mul_color(material: [f64; 3], instance: [f32; 3]) -> [f32; 3] {
    [
        (material[0] * f64::from(instance[0])) as f32,
        (material[1] * f64::from(instance[1])) as f32,
        (material[2] * f64::from(instance[2])) as f32,
    ]
}

fn white_vertices(mesh: &Mesh) -> Vec<f32> {
    vec![1.0; mesh.positions.len()]
}

/// One drawn layer of a terrain scene: the only place that knows its label,
/// geometry and instances, for the plain list, the fog of war and
/// [`super::list_cache::TerrainBatchCache`] alike.
pub(super) enum TerrainLayer<'a> {
    /// Ocean plane or a frame bar.
    Backdrop(String, &'a PlacedMesh, [f64; 3]),
    /// Hex prisms of one terrain type (their fog is in the layer, `setFog`).
    Prism(Terrain, &'a InstanceLayer),
    /// Mountain / hill solid: relief geometry with its vertex colours under
    /// the white `TEREN_MATERIAL`.
    Solid(ReliefKind, &'a SolidLayer),
    /// Coast layer.
    Coast(CoastLayerKind, &'a InstanceLayer),
}

impl<'a> TerrainLayer<'a> {
    /// The layers of `scene`, in draw order; empty ones are skipped.
    pub(super) fn of(scene: &'a TerrainScene) -> Vec<Self> {
        let mut out = Vec::new();
        if let Some(b) = &scene.backdrop {
            let ocean = "backdrop:ocean".to_owned();
            out.push(Self::Backdrop(ocean, &b.ocean, b.ocean_color));
            for (i, bar) in b.frame.iter().enumerate() {
                let label = format!("backdrop:frame{i}");
                out.push(Self::Backdrop(label, bar, b.frame_color));
            }
        }
        out.extend(scene.prisms.iter().map(|(t, l)| Self::Prism(*t, l)));
        let solid = |kind| move |l| Self::Solid(kind, l);
        out.extend(scene.gora.iter().map(solid(ReliefKind::Gora)));
        out.extend(scene.wzgorze.iter().map(solid(ReliefKind::Wzgorze)));
        out.extend(scene.coast.iter().map(|(k, l)| Self::Coast(*k, l)));
        out.retain(|l| l.instances() > 0);
        out
    }

    /// Batch label.
    pub(super) fn label(&self) -> String {
        match self {
            Self::Backdrop(label, ..) => label.clone(),
            Self::Prism(t, _) => format!("prism:{t:?}"),
            Self::Solid(ReliefKind::Gora, l) => format!("solid:gora{}", l.variant),
            Self::Solid(ReliefKind::Wzgorze, l) => format!("solid:wzgorze{}", l.variant),
            Self::Coast(kind, _) => format!("coast:{}", kind.web_name()),
        }
    }

    /// Whether this is the ocean plane or the frame (`showOceanBackdrop`).
    pub(super) const fn is_backdrop(&self) -> bool {
        matches!(self, Self::Backdrop(..))
    }

    fn instances(&self) -> usize {
        match self {
            Self::Backdrop(..) => 1,
            Self::Solid(_, l) => l.matrices.len(),
            Self::Prism(_, l) | Self::Coast(_, l) => l.matrices.len(),
        }
    }

    /// Matrix and colour of instance `i`; `fog` = `applyTerrainFog` of the
    /// solids and the coast (a hidden instance gets the zero matrix, a shown
    /// one the material colour times its brightness).
    fn instance(&self, i: usize, fog: Option<&FogOfWar>) -> ([f32; 16], [f32; 3]) {
        const WHITE: [f32; 3] = [1.0; 3];
        let (matrix, color, material, hex) = match self {
            Self::Backdrop(_, mesh, color) => {
                return (mesh.world.to_f32(), mul_color(*color, WHITE));
            }
            Self::Solid(_, l) => (l.matrices[i], WHITE, [1.0; 3], l.hexes.get(i)),
            Self::Prism(_, l) | Self::Coast(_, l) => {
                let instance = *l.colors.get(i).unwrap_or(&WHITE);
                let color = mul_color(l.material_color, instance);
                let hex = matches!(self, Self::Coast(..)).then(|| l.hexes.get(i));
                (l.matrices[i], color, l.material_color, hex.flatten())
            }
        };
        match fog.zip(hex) {
            None => (matrix, color),
            Some((fog, h)) => {
                let bri = fog.brightness(*h);
                if bri <= 0.0 {
                    (zero_matrix(), color)
                } else {
                    (matrix, dim(material, bri))
                }
            }
        }
    }

    /// The draw batch of the layer under `fog`.
    pub(super) fn batch(&self, fog: Option<&FogOfWar>) -> TerrainBatch {
        let (matrices, colors) = (0..self.instances()).map(|i| self.instance(i, fog)).unzip();
        let (positions, vertex_colors, indices) = match self {
            Self::Backdrop(_, PlacedMesh { geometry, .. }, _)
            | Self::Prism(_, InstanceLayer { geometry, .. })
            | Self::Coast(_, InstanceLayer { geometry, .. }) => (
                geometry.positions.clone(),
                white_vertices(geometry),
                mesh_indices(geometry),
            ),
            Self::Solid(kind, l) => {
                let geo = relief_geometria(*kind, i32::try_from(l.variant).unwrap_or(0));
                let mesh = &geo.mesh;
                let colors = geo.colors.as_ref();
                let colors = colors.filter(|c| c.len() == mesh.positions.len());
                (
                    mesh.positions.clone(),
                    colors.map_or_else(|| white_vertices(mesh), Clone::clone),
                    mesh_indices(mesh),
                )
            }
        };
        terrain_batch(
            self.label(),
            positions,
            vertex_colors,
            indices,
            matrices,
            colors,
        )
    }

    /// Whether `batch`, drawn earlier for this layer, still is its
    /// [`Self::batch`] under `fog`. Reads the instances only: the geometry of
    /// a layer never changes.
    pub(super) fn is_drawn_by(&self, batch: &TerrainBatch, fog: Option<&FogOfWar>) -> bool {
        batch.matrices.len() == self.instances()
            && (0..self.instances())
                .all(|i| (batch.matrices[i], batch.colors[i]) == self.instance(i, fog))
    }
}

/// Draw list of a terrain scene, in draw order; empty layers are skipped.
#[must_use]
pub fn terrain_batches(scene: &TerrainScene) -> Vec<TerrainBatch> {
    let layers = TerrainLayer::of(scene);
    layers.iter().map(|l| l.batch(None)).collect()
}

/// Renders `scene` seen through `camera` under the web world-map lights
/// ([`SceneLights::web_roblox`]) into a new `width × height` offscreen target
/// cleared to `clear_color` (sRGB-encoded bytes in `0..=1`) and reads it back
/// (sRGB-encoded RGBA8).
///
/// # Errors
///
/// [`GpuError::InvalidSize`] for a zero or oversized target and
/// [`GpuError::Readback`] when the readback fails.
pub fn render_terrain(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    scene: &TerrainScene,
    camera: &PickCamera,
    clear_color: [f64; 4],
) -> Result<RgbaImage, GpuError> {
    render_terrain_lit(
        ctx,
        width,
        height,
        scene,
        camera,
        &SceneLights::web_roblox(),
        clear_color,
    )
}

/// [`render_terrain`] with explicit lights.
///
/// # Errors
///
/// As [`render_terrain`].
pub fn render_terrain_lit(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    scene: &TerrainScene,
    camera: &PickCamera,
    lights: &SceneLights,
    clear_color: [f64; 4],
) -> Result<RgbaImage, GpuError> {
    render_batches(
        ctx,
        width,
        height,
        &terrain_batches(scene),
        camera,
        lights,
        clear_color,
    )
}
