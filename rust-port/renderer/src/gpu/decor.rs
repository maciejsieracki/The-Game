//! Map decorations on the terrain (R-CLAUDE-R3D-DEKOR-A): forest / jungle
//! clumps, terrain improvements (farms, mines, roads...), resource deposit
//! overlays and neutral villages, drawn through the shared mesh pipeline of
//! [`super::draw`].
//!
//! Nothing is modelled or placed here; the CPU modules already port the web
//! 1:1 (pin `07d2fbd72`):
//! - forest / jungle: [`crate::decor::placement::ForestPlacement`]
//!   (`gra/src/render/scene.ts:2348-2374` placement, `:3307-3328`
//!   `applyLasFog`). The web draws them as one `THREE.InstancedMesh` per
//!   variant (`scene.ts:1877-1899`: `lasInst[v]` with `lasGeometria(v)` and
//!   `LAS_MATERIAL`, `djunglaInst[v]` with `djunglaGeometria(v)` and
//!   `DJUNGLA_MATERIAL`); [`forest_batches`] emits exactly one instanced
//!   [`MeshBatch`] per non-empty layer, one instance per placed clump
//!   (hidden clumps keep their slot with `ZERO_MATRIX`, like the web
//!   `setMatrixAt(i, ZERO_MATRIX)`), instance colour = fog brightness
//!   (`setColorAt(i, (bri, bri, bri))`);
//! - improvements, deposit overlays and villages:
//!   [`crate::improvements::sync::MapObjectsLayer`] (`gra/src/main.ts`
//!   `spawnImprovementMesh` `:17043-17102`, `rebuildResourceOverlays`
//!   `:3233-3264`, `syncVillageMeshes` `:3360-3399`). The web adds each of
//!   them as an ordinary `THREE.Group` of meshes (no instancing), so
//!   [`map_object_batches`] exports each group with [`scene_batches`]
//!   (one single-instance batch per mesh / material group).
//!
//! Out of scope on purpose:
//! - meadow / plains micro-decor (rocks, bushes, flowers:
//!   `dekor-laki-rowniny.ts`): the pin builds it only behind
//!   `DEKOR_ENABLED = false` (`scene.ts:1903-1909`), so the web draws none;
//! - hill / mountain solids are part of the terrain build
//!   ([`super::terrain::terrain_batches`]);
//! - wonders, rivers, fog of war overlays: separate topics;
//! - the battle scene: [`super::battle`].

use super::draw::MeshBatch;
use super::objects::scene_batches;
use crate::decor::forest::{las_geometria, las_material};
use crate::decor::jungle::{djungla_geometria, djungla_material};
use crate::decor::placement::desert::{DesertKind, DesertPlacement};
use crate::decor::placement::{ForestKind, ForestLayer, ForestPlacement};
use crate::geom::Mat4;
use crate::improvements::sync::MapObjectsLayer;
use crate::scene::{Geo, MeshData, Node, NodeKind, Scene, ROOT};
use crate::view::FogSets;

/// A one-mesh scene of `geometry` with `material` (the `InstancedMesh`
/// template before instancing: identity transform).
fn template(layer: &ForestLayer) -> Scene {
    let v = i32::try_from(layer.variant).unwrap_or(0);
    let (geometry, material) = match layer.kind {
        ForestKind::Las => (las_geometria(v), las_material()),
        ForestKind::Djungla => (djungla_geometria(v), djungla_material()),
    };
    let mut scene = Scene::with_root(NodeKind::Group);
    let slot = scene.add_material(material);
    let mut md = MeshData::new(Geo::Buffer(geometry), slot);
    md.materials = vec![slot];
    let node = Node::new(NodeKind::Mesh(md));
    scene.nodes[ROOT] = node;
    scene
}

/// Label of a forest layer batch (`"las:l<v>"` / `"djungla:d<v>"`).
#[must_use]
pub fn forest_layer_label(layer: &ForestLayer) -> String {
    match layer.kind {
        ForestKind::Las => format!("las:l{}", layer.variant),
        ForestKind::Djungla => format!("djungla:d{}", layer.variant),
    }
}

/// Instanced draw batches of the forest / jungle clumps, in the web draw
/// order ([`ForestPlacement::layers`]: `lasInst[0..NL)`, then
/// `djunglaInst[0..NDJ)`). One batch per non-empty layer; its instances are
/// the layer's clumps after `applyLasFog` (`fog = None` before the first
/// `setFog`, every clump at full brightness).
#[must_use]
#[allow(clippy::cast_possible_truncation)] // brightness f64 → f32 GPU colour
pub fn forest_batches(placement: &ForestPlacement, fog: Option<&FogSets>) -> Vec<MeshBatch> {
    let mut out = Vec::new();
    for layer in placement.layers() {
        if layer.hexes.is_empty() {
            continue;
        }
        let states = placement.apply_las_fog(layer, fog);
        let label = forest_layer_label(layer);
        for mut batch in scene_batches(&template(layer), &label) {
            let base = batch.colors.first().copied().unwrap_or([1.0; 3]);
            batch.label.clone_from(&label);
            batch.sort_point = None;
            batch.matrices = states.iter().map(|s| s.matrix).collect();
            batch.colors = states
                .iter()
                .map(|s| {
                    // A hidden clump keeps its last colour in the web; with
                    // a zero matrix it draws nothing, so 1.0 is as good.
                    let b = s.brightness.unwrap_or(1.0) as f32;
                    [base[0] * b, base[1] * b, base[2] * b]
                })
                .collect();
            out.push(batch);
        }
    }
    out
}

/// Draw batches of the desert dunes and oases (`styledOverlays` of
/// `Pustynia` hexes, `scene.ts:2568-2607`). The web merges each heavy
/// overlay group into one mesh (`collapseToMergedMesh`, `:2796-2830`); here
/// every kind is drawn instanced: one batch per mesh / material group of the
/// kind's template ([`DesertPlacement::template`]), one instance per visible
/// overlay (`instance = placement × node matrix`), instance colour = material
/// colour × fog brightness (`applyFogDimToObject3D`, `:3507-3513`). Labels
/// `"dune#…"` / `"oasis#…"`.
#[must_use]
#[allow(clippy::cast_possible_truncation)] // f64 matrices / brightness → f32 GPU data
pub fn desert_batches(placement: &DesertPlacement, fog: Option<&FogSets>) -> Vec<MeshBatch> {
    let mut out = Vec::new();
    for (kind, label) in [(DesertKind::Dune, "dune"), (DesertKind::Oasis, "oasis")] {
        let Some(template) = placement.template(kind) else {
            continue;
        };
        let instances = placement.visible_instances(kind, fog);
        if instances.is_empty() {
            continue;
        }
        for mut batch in scene_batches(&template, label) {
            let node = batch.matrices.first().copied().unwrap_or([0.0; 16]);
            let node = Mat4 {
                e: node.map(f64::from),
            };
            let base = batch.colors.first().copied().unwrap_or([1.0; 3]);
            batch.sort_point = None;
            batch.matrices = instances
                .iter()
                .map(|(o, _)| o.placement.mul(&node).e.map(|v| v as f32))
                .collect();
            batch.colors = instances
                .iter()
                .map(|(_, b)| {
                    let b = *b as f32;
                    [base[0] * b, base[1] * b, base[2] * b]
                })
                .collect();
            out.push(batch);
        }
    }
    out
}

/// Draw batches of the improvement meshes, deposit overlays and villages of
/// `layer`, in the web scene insertion order of each map
/// (`improvementMeshes`, `resourceOverlays`, `villageMeshes`). Hidden groups
/// (`visible = false`, e.g. fogged) produce none.
#[must_use]
pub fn map_object_batches(layer: &MapObjectsLayer) -> Vec<MeshBatch> {
    let mut out = Vec::new();
    for e in layer.improvement_meshes() {
        out.extend(scene_batches(
            &e.group,
            &format!("improvement:{},{}", e.hex.0, e.hex.1),
        ));
    }
    for e in layer.resource_overlays() {
        out.extend(scene_batches(
            &e.group,
            &format!("deposit:{},{}", e.hex.0, e.hex.1),
        ));
    }
    for e in layer.village_meshes() {
        out.extend(scene_batches(
            &e.group,
            &format!("village:{},{}", e.hex.0, e.hex.1),
        ));
    }
    out
}

/// Every decoration batch: [`forest_batches`] then [`map_object_batches`].
#[must_use]
pub fn decor_batches(
    placement: &ForestPlacement,
    objects: &MapObjectsLayer,
    fog: Option<&FogSets>,
) -> Vec<MeshBatch> {
    let mut out = forest_batches(placement, fog);
    out.extend(map_object_batches(objects));
    out
}
