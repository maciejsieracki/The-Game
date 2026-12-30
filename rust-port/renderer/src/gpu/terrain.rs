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
use super::image::RgbaImage;
use super::lighting::SceneLights;
use crate::decor::relief::{relief_geometria, ReliefKind};
use crate::geom::Mesh;
use crate::pick::camera::PickCamera;
use crate::terrain::{InstanceLayer, PlacedMesh, SolidLayer, TerrainScene};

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
        sort_center,
        sort_point: None,
        figure_lod: None,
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

fn layer_batch(label: String, layer: &InstanceLayer) -> TerrainBatch {
    let white = [1.0f32; 3];
    let colors = (0..layer.matrices.len())
        .map(|i| mul_color(layer.material_color, *layer.colors.get(i).unwrap_or(&white)))
        .collect();
    terrain_batch(
        label,
        layer.geometry.positions.clone(),
        white_vertices(&layer.geometry),
        mesh_indices(&layer.geometry),
        layer.matrices.clone(),
        colors,
    )
}

fn placed_batch(label: String, mesh: &PlacedMesh, color: [f64; 3]) -> TerrainBatch {
    terrain_batch(
        label,
        mesh.geometry.positions.clone(),
        white_vertices(&mesh.geometry),
        mesh_indices(&mesh.geometry),
        vec![mesh.world.to_f32()],
        vec![mul_color(color, [1.0; 3])],
    )
}

/// Mountain / hill solid batch: relief geometry with its vertex colours under
/// the white `TEREN_MATERIAL`, white instance colour.
fn solid_batch(label: String, kind: ReliefKind, layer: &SolidLayer) -> TerrainBatch {
    let geo = relief_geometria(kind, i32::try_from(layer.variant).unwrap_or(0));
    let mesh = &geo.mesh;
    let vertex_colors = geo
        .colors
        .as_ref()
        .filter(|c| c.len() == mesh.positions.len())
        .map_or_else(|| white_vertices(mesh), Clone::clone);
    terrain_batch(
        label,
        mesh.positions.clone(),
        vertex_colors,
        mesh_indices(mesh),
        layer.matrices.clone(),
        vec![[1.0; 3]; layer.matrices.len()],
    )
}

/// Draw list of a terrain scene, in draw order; empty layers are skipped.
#[must_use]
pub fn terrain_batches(scene: &TerrainScene) -> Vec<TerrainBatch> {
    let mut out = Vec::new();
    if let Some(b) = &scene.backdrop {
        out.push(placed_batch(
            "backdrop:ocean".into(),
            &b.ocean,
            b.ocean_color,
        ));
        for (i, bar) in b.frame.iter().enumerate() {
            out.push(placed_batch(
                format!("backdrop:frame{i}"),
                bar,
                b.frame_color,
            ));
        }
    }
    for (t, layer) in &scene.prisms {
        out.push(layer_batch(format!("prism:{t:?}"), layer));
    }
    for layer in &scene.gora {
        out.push(solid_batch(
            format!("solid:gora{}", layer.variant),
            ReliefKind::Gora,
            layer,
        ));
    }
    for layer in &scene.wzgorze {
        out.push(solid_batch(
            format!("solid:wzgorze{}", layer.variant),
            ReliefKind::Wzgorze,
            layer,
        ));
    }
    for (kind, layer) in &scene.coast {
        out.push(layer_batch(format!("coast:{}", kind.web_name()), layer));
    }
    out.retain(|b| !b.matrices.is_empty() && !b.indices.is_empty());
    out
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
