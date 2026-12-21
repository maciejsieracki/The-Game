//! Unit tokens and city models on the terrain (R-CLAUDE-R3D-JEDNOSTKI-A).
//!
//! Nothing is modelled here: the trees come from the CPU renderer modules
//! that already port the web 1:1 — [`crate::map_units::MapUnitRenderer`]
//! (`units.ts` `UnitRenderer`: `buildUnitModel` with the owner colour,
//! `_tokenPlacement` lift / city offset / relief, `_attachOwnerRing`) and
//! [`crate::models::cities::renderer::CityRenderer`] (`cities.ts`
//! `CityRenderer.sync`: `buildSettlementModelForStyle` roblox branch,
//! `CITY_LIFT`, `CITY_MODEL_SCALE`). Each tree is exported with
//! [`Scene::export_gpu`] (world transforms, materials, visibility) and turned
//! into [`MeshBatch`]es drawn by the shared mesh pipeline together with the
//! terrain ([`render_world`]).
//!
//! Material mapping (three r169 → [`BatchMaterial`]):
//! - `MeshLambertMaterial` → Lambert (flat or smooth per `flatShading`,
//!   `emissive` added);
//! - `MeshBasicMaterial` → unlit colour;
//! - `MeshStandardMaterial` / `Physical` / `Phong` / `Toon` → shaded with the
//!   same Lambert model (no specular / PBR term yet — a known deviation,
//!   NIE_ZMIERZONO against the web);
//! - `MeshNormalMaterial`, sprites and line loops are not drawn by this pass
//!   (overlays, labels and outlines belong to later topics);
//! - `map` textures and `polygonOffset` are not applied yet.
//!
//! Colour = `material.color` (linear) × vertex colour (when
//! `vertexColors`), opacity / `transparent` / `depthWrite` / `depthTest` /
//! `side` / `renderOrder` as in the material and node.

use super::context::GpuContext;
use super::draw::{render_batches, BatchMaterial, FaceSide, MeshBatch};
use super::error::GpuError;
use super::image::RgbaImage;
use super::lighting::SceneLights;
use super::terrain::terrain_batches;
use crate::map_units::MapUnitRenderer;
use crate::models::cities::renderer::{CityRenderer, SceneObject};
use crate::pick::camera::PickCamera;
use crate::scene::{GpuMesh, Material, MaterialKind, Scene, Side, Topology};
use crate::terrain::TerrainScene;

/// [`BatchMaterial`] of a three material, `None` when this pass does not
/// draw it.
#[must_use]
pub fn batch_material(m: &Material) -> Option<BatchMaterial> {
    let unlit = match m.kind {
        MaterialKind::Basic => true,
        MaterialKind::Lambert
        | MaterialKind::Standard
        | MaterialKind::Physical
        | MaterialKind::Phong
        | MaterialKind::Toon => false,
        MaterialKind::Normal | MaterialKind::Sprite | MaterialKind::LineBasic => return None,
    };
    #[allow(clippy::cast_possible_truncation)]
    let opacity = m.opacity as f32;
    Some(BatchMaterial {
        unlit,
        flat: m.flat_shading,
        emissive: if unlit { [0.0; 3] } else { m.emissive.to_f32() },
        opacity,
        transparent: m.transparent,
        depth_write: m.depth_write,
        depth_test: m.depth_test,
        side: match m.side {
            Side::Front => FaceSide::Front,
            Side::Back => FaceSide::Back,
            Side::Double => FaceSide::Double,
        },
    })
}

/// Linear rgb vertex colours of `mesh` when its material reads them, white
/// otherwise. Accepts 3- or 4-component colour attributes.
fn vertex_colors(mesh: &GpuMesh, material: &Material) -> Vec<f32> {
    let n = mesh.positions.len() / 3;
    let white = || vec![1.0; n * 3];
    if !material.vertex_colors {
        return white();
    }
    let Some(c) = mesh.colors.as_ref() else {
        return white();
    };
    if c.len() == n * 3 {
        c.clone()
    } else if c.len() == n * 4 {
        c.chunks_exact(4).flat_map(|p| [p[0], p[1], p[2]]).collect()
    } else {
        white()
    }
}

fn mesh_batch(
    label: String,
    mesh: &GpuMesh,
    material: &Material,
    indices: Vec<u32>,
) -> Option<MeshBatch> {
    let bm = batch_material(material)?;
    if indices.is_empty() {
        return None;
    }
    Some(MeshBatch {
        label,
        positions: mesh.positions.clone(),
        vertex_colors: vertex_colors(mesh, material),
        normals: if mesh.normals.len() == mesh.positions.len() {
            mesh.normals.clone()
        } else {
            Vec::new()
        },
        indices,
        matrices: vec![mesh.world],
        colors: vec![material.linear_color().to_f32()],
        material: bm,
        render_order: mesh.render_order,
    })
}

/// Draw batches of one scene tree: every rendered triangle mesh, split per
/// geometry group for a material array (three draws one call per group).
#[must_use]
pub fn scene_batches(scene: &Scene, label: &str) -> Vec<MeshBatch> {
    let export = scene.export_gpu(None);
    let mut out = Vec::new();
    for mesh in &export.meshes {
        if mesh.topology != Topology::Triangles {
            continue;
        }
        let name = format!("{label}#{}", mesh.node);
        if mesh.material_array {
            for g in &mesh.groups {
                let start = usize::try_from(g.start).unwrap_or(usize::MAX);
                let count = usize::try_from(g.count).unwrap_or(0);
                let end = start.saturating_add(count).min(mesh.indices.len());
                let indices = mesh.indices.get(start..end).unwrap_or(&[]).to_vec();
                out.extend(mesh_batch(
                    format!("{name}/g{}", g.slot),
                    mesh,
                    &g.material,
                    indices,
                ));
            }
        } else {
            out.extend(mesh_batch(name, mesh, &mesh.material, mesh.indices.clone()));
        }
    }
    out
}

/// Draw batches of every unit token (in `tokens` `Map` order); hidden tokens
/// (`visible = false`) produce none.
#[must_use]
pub fn unit_batches(units: &MapUnitRenderer) -> Vec<MeshBatch> {
    units
        .tokens()
        .flat_map(|t| scene_batches(&t.model, &format!("unit:{}", t.id)))
        .collect()
}

/// Draw batches of every city model of `cities` (scene order); hex outlines
/// (line loops) are not drawn by this pass.
#[must_use]
pub fn city_batches(cities: &CityRenderer) -> Vec<MeshBatch> {
    cities
        .scene()
        .iter()
        .filter_map(|o| match o {
            SceneObject::City(c) => Some(scene_batches(&c.model, &format!("city:{}", c.city_id))),
            SceneObject::Outline(_) => None,
        })
        .flatten()
        .collect()
}

/// Renders the terrain plus `objects` (e.g. [`unit_batches`] and
/// [`city_batches`]) under the web world-map lights
/// ([`SceneLights::web_roblox`]); see [`super::render_terrain`] for the
/// target and `clear_color`.
///
/// # Errors
///
/// As [`super::render_terrain`].
pub fn render_world(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    terrain: &TerrainScene,
    objects: &[MeshBatch],
    camera: &PickCamera,
    clear_color: [f64; 4],
) -> Result<RgbaImage, GpuError> {
    let mut batches = terrain_batches(terrain);
    batches.extend_from_slice(objects);
    render_batches(
        ctx,
        width,
        height,
        &batches,
        camera,
        &SceneLights::web_roblox(),
        clear_color,
    )
}
