//! Draw batches of the CPU overlay groups (`models::misc::OverlayGroup`) and
//! of the territory border bands of a [`MapScene`]
//! (R-CLAUDE-R3D-GRANICE-STREF-20261222).
//!
//! Web (pin `07d2fbd72`): `refreshTerritoryBorderOverlay` (`main.ts:15582-15616`)
//! adds `buildTerritoryBorderGroup(...)` (`render/rangeOverlay.ts:810-857`) to
//! the scene: per owner one identity band (`civColorFn`, inset `[0 … 0.45]`)
//! and one relation band (`relationColorFn`, `[0.45 … 0.675]`), each a
//! `THREE.Mesh` with a transparent `MeshBasicMaterial` (`depthWrite: false`,
//! double side, `renderOrder` 6). The fog filter is the producer's
//! (`collectTerritoryHexKeysByOwner` with `isMe || !fogOn || vis || explored`,
//! engine `render_frame::territory_view`); the renderer only draws the group
//! the frame built ([`crate::view::territory_border_group`]).

use super::draw::{geometry_bounds_center, BatchTopology, MeshBatch};
use super::objects::batch_material;
use crate::models::misc::{OverlayGroup, OverlayKind, OverlayObject};
use crate::view::MapScene;

/// Label prefix of the territory border batches ([`map_scene_territory_batches`]).
pub const TERRITORY_LABEL: &str = "territory";

/// Identity matrix (an overlay object sits at the scene origin).
const IDENTITY: [f32; 16] = [
    1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0,
];

fn object_batch(label: String, o: &OverlayObject) -> Option<MeshBatch> {
    let topology = match o.kind {
        OverlayKind::Mesh | OverlayKind::InstancedMesh => BatchTopology::Triangles,
        OverlayKind::LineSegments => BatchTopology::Lines,
        // `THREE.Line` (a strip) is not used by the drawn overlays.
        OverlayKind::Line => return None,
    };
    let material = batch_material(&o.material)?;
    let g = &o.geometry;
    let n = u32::try_from(g.positions.len() / 3).ok()?;
    let indices = g.indices.clone().unwrap_or_else(|| (0..n).collect());
    if indices.is_empty() {
        return None;
    }
    let matrices = if o.kind == OverlayKind::InstancedMesh {
        if o.instances.is_empty() {
            return None;
        }
        o.instances.clone()
    } else {
        vec![IDENTITY]
    };
    let colors = vec![o.material.linear_color().to_f32(); matrices.len()];
    Some(MeshBatch {
        label,
        positions: g.positions.clone(),
        vertex_colors: vec![1.0; g.positions.len()],
        normals: if g.normals.len() == g.positions.len() {
            g.normals.clone()
        } else {
            Vec::new()
        },
        uvs: Vec::new(),
        indices,
        topology,
        texture: None,
        matrices,
        colors,
        material,
        render_order: o.render_order,
        // The bands are transparent (`MeshBasicMaterial { transparent: true }`,
        // `rangeOverlay.ts:783-785`), so three r169 `projectObject` orders them by
        // `geometry.boundingSphere.center` (TRASA-MAE rule, as in `objects.rs`).
        sort_center: geometry_bounds_center(&g.positions),
    })
}

/// Draw batches of an overlay group, one per drawable child in
/// `group.children` order, labelled `"{label}:{child name}"`.
#[must_use]
pub fn overlay_group_batches(group: &OverlayGroup, label: &str) -> Vec<MeshBatch> {
    group
        .objects
        .iter()
        .filter_map(|o| object_batch(format!("{label}:{}", o.name), o))
        .collect()
}

/// The territory border bands of the last frame applied to `scene`
/// (`OverlayLayers.territory`); empty before a frame, with the borders
/// switched off or without any visible territory.
#[must_use]
pub fn map_scene_territory_batches(scene: &MapScene) -> Vec<MeshBatch> {
    scene
        .overlays()
        .and_then(|o| o.territory.as_ref())
        .map(|g| overlay_group_batches(g, TERRITORY_LABEL))
        .unwrap_or_default()
}
