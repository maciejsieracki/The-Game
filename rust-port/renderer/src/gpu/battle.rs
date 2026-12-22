//! Static battlefield + deployment drawn offscreen (R-CLAUDE-R3D-BITWA-B,
//! part B1): the scene built by the CPU port of `battle/battleScene.ts`
//! (pin `07d2fbd72`; [`crate::battle::field::build_battle_scene`] /
//! [`crate::battle::units::build_battle_scene_with_units`]) exported to
//! [`MeshBatch`]es and drawn through the shared mesh pipeline of
//! [`super::draw`].
//!
//! Nothing is modelled or placed here:
//! - ordinary meshes and line loops of [`FieldScene::scene`] (wall, city
//!   interior, deploy zone, unit groups and their bars) go through
//!   [`scene_batches`];
//! - each `THREE.InstancedMesh` of [`FieldScene::instanced`] (ground tiles,
//!   hill bumps, water, margins...) becomes one instanced batch with the
//!   first `count` instance matrices (`mesh.count`) and instance colours =
//!   `material.color × instanceColor` (white while `setColorAt` was never
//!   called), like `forest_batches` in [`super::decor`]. An instanced mesh
//!   not attached under the root (the web adds it after filling) or hidden
//!   (`visible = false` on it or an ancestor) draws nothing.
//!
//! Camera: the mesh pipeline takes a [`PickCamera`] (target + distance at
//! the map camera's fixed elevation). [`battle_overview_camera`] aims it at
//! the middle of the playable box. Mapping the battle's own
//! [`crate::battle::field::BattleCamera`] (free position + quaternion) into
//! the pipeline needs a view-projection input in `draw.rs` and belongs to
//! the window wiring (`src-tauri`), outside this part.

use super::context::GpuContext;
use super::draw::{render_batches, render_batches_with_target, MeshBatch};
use super::effects::FrameEffects;
use super::error::GpuError;
use super::image::RgbaImage;
use super::lighting::SceneLights;
use super::objects::scene_batches;
use super::wgpu;
use crate::battle::field::{cell_to_world, BattleField, FieldScene, PLAY_MID_COL, PLAY_MID_ROW};
use crate::pick::camera::PickCamera;
use crate::scene::{MeshData, Node, NodeKind, Scene, ROOT};
use crate::terrain::color::linear_to_srgb;

/// `true` when `node` is reached from the root through visible nodes only.
fn rendered(scene: &Scene, node: usize) -> bool {
    let mut cur = Some(node);
    while let Some(n) = cur {
        if !scene.nodes[n].visible {
            return false;
        }
        if n == ROOT {
            return true;
        }
        cur = scene.nodes[n].parent;
    }
    false
}

/// Instanced batches of `field` ([`FieldScene::instanced`] in creation
/// order; one batch per material group of the geometry).
#[must_use]
#[allow(clippy::cast_possible_truncation)]
pub fn battle_instanced_batches(field: &FieldScene) -> Vec<MeshBatch> {
    let mut out = Vec::new();
    for (idx, im) in field.instanced.iter().enumerate() {
        let count = im.count.min(im.capacity);
        if count == 0 || !rendered(&field.scene, im.node) {
            continue;
        }
        let Some(material) = field.scene.materials.get(im.material).cloned() else {
            continue;
        };
        let mut template = Scene::with_root(NodeKind::Group);
        let slot = template.add_material(material);
        let mut md = MeshData::new(im.geo.clone(), slot);
        md.materials = vec![slot];
        template.nodes[ROOT] = Node::new(NodeKind::Mesh(md));
        let label = format!("battle:inst{idx}#{}", im.node);
        for mut batch in scene_batches(&template, &label) {
            let base = batch.colors.first().copied().unwrap_or([1.0; 3]);
            batch.label.clone_from(&label);
            batch.matrices = (0..count)
                .map(|i| {
                    let mut m = [0.0f32; 16];
                    m.copy_from_slice(&im.matrices[i * 16..i * 16 + 16]);
                    m
                })
                .collect();
            batch.colors = (0..count)
                .map(|i| match &im.colors {
                    Some(c) => [
                        base[0] * c[i * 3],
                        base[1] * c[i * 3 + 1],
                        base[2] * c[i * 3 + 2],
                    ],
                    None => base,
                })
                .collect();
            out.push(batch);
        }
    }
    out
}

/// Every draw batch of the battle scene: the instanced ground first, then
/// the ordinary scene tree (wall, interior, deploy zone, units, bars).
#[must_use]
pub fn battle_batches(field: &FieldScene) -> Vec<MeshBatch> {
    let mut out = battle_instanced_batches(field);
    out.extend(scene_batches(&field.scene, "battle"));
    out
}

/// A [`PickCamera`] aimed at the middle of the playable box from `dist`.
#[must_use]
pub fn battle_overview_camera(dist: f64) -> PickCamera {
    let (x, z) = cell_to_world(f64::from(PLAY_MID_COL), f64::from(PLAY_MID_ROW));
    PickCamera {
        target_x: x,
        target_z: z,
        dist,
        far: 1000.0,
    }
}

/// `scene.background` as an sRGB-encoded clear colour.
#[must_use]
pub fn battle_clear_color(field: &BattleField) -> [f64; 4] {
    let b = field.env.background;
    [
        linear_to_srgb(b.r),
        linear_to_srgb(b.g),
        linear_to_srgb(b.b),
        1.0,
    ]
}

/// Renders the static battle scene (`field.field`) offscreen with the web
/// world lights ([`SceneLights::web_roblox`]) on the scene background.
///
/// # Errors
///
/// As [`render_batches`].
pub fn render_battle_field(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    field: &BattleField,
    camera: &PickCamera,
) -> Result<RgbaImage, GpuError> {
    render_batches(
        ctx,
        width,
        height,
        &battle_batches(&field.field),
        camera,
        &SceneLights::web_roblox(),
        battle_clear_color(field),
    )
}

/// [`render_battle_field`] without the readback (R-CLAUDE-R3D-BITWA-C): the
/// same batches, lights and clear colour, left on the GPU as an
/// `Rgba8Unorm` texture of sRGB-encoded bytes, for the window's GPU-copy
/// present path (`src-tauri/src/gpu3d`).
///
/// # Errors
///
/// As [`render_batches_with_target`].
pub fn render_battle_field_texture(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    field: &BattleField,
    camera: &PickCamera,
) -> Result<wgpu::Texture, GpuError> {
    render_batches_with_target(
        ctx,
        width,
        height,
        &battle_batches(&field.field),
        camera,
        &SceneLights::web_roblox(),
        battle_clear_color(field),
        &FrameEffects::NONE,
    )
}
