//! Static battlefield + deployment drawn offscreen (R-CLAUDE-R3D-BITWA-B,
//! part B1): the scene built by the CPU port of `battle/battleScene.ts`
//! (pin `07d2fbd72`; [`crate::battle::field::build_battle_scene`] /
//! [`crate::battle::units::build_battle_scene_with_units`]) exported to
//! [`MeshBatch`]es and drawn through the shared mesh pipeline of
//! [`super::draw`].
//!
//! Nothing is modelled or placed here:
//! - the outlines of the deploy previews ([`FieldScene::lines`], dashed ones
//!   cut into their dashes) go through [`battle_line_batches`];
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
//! Camera (R-CLAUDE-R3D-BITWA-D): the mesh pipeline takes any
//! [`DrawCamera`]. The battle is drawn through its own
//! [`BattleCamera`] (`PerspectiveCamera(48, aspect, 0.1, 4000)` with the free
//! position + quaternion of `_applyCamera`, `battleScene.ts:3436-3437`);
//! like `_syncRendererSize` (`:8554-8564`) the aspect follows the target
//! size. [`battle_overview_camera`] (a map-style [`PickCamera`]) is kept
//! for tests only.
//!
//! Shadows and fog (R-CLAUDE-R3D-BITWA-D, [`battle_effects`]): the battle
//! renderer always has `shadowMap.enabled = true` / `PCFSoftShadowMap`
//! (`:3415-3416`) — the web battle does not read the map quality setting —
//! with the sun shadow camera of `:3454-3462` (2048², near 1, far 220,
//! ±0.6 × field width, ±0.7 × field height), and the final
//! `FogExp2(0x05070b, 0.005)` (`:3468`). Each batch label carries the
//! `castShadow` / `receiveShadow` of its node (`battle/cr`, `battle/c-`,
//! `battle/-r`, `battle/--`, see [`super::effects::WEB_SHADOW_FLAGS`]).
//!
//! Order arrows (R-CLAUDE-R3D-D1-BITWA-ROZKAZY-20261231): two arrows may lie
//! exactly on each other (the preview over the destination of a marching unit,
//! `_updateOrderPreview` `:11577` on `_refreshQueuedOrderVisuals` `:11520`).
//! three.js then draws the object created first (`a.id - b.id`), while the
//! tree order has the `orderPreview` group before the arrows at rest; so the
//! batches of the `orderLines` sub-tree are listed in node creation order, which
//! the stable sort of [`super::draw::draw_order`] keeps for equal depths.

use super::context::GpuContext;
use super::draw::{geometry_bounds_center, render_batches_with_target, DrawCamera, MeshBatch};
use super::effects::{FrameEffects, SceneFog, ShadowSettings};
use super::error::GpuError;
use super::image::RgbaImage;
use super::lighting::{DirLight, SceneLights};
use super::objects::{scene_batches, segment_batch};
use super::offscreen::read_texture_rgba8;
use super::wgpu;
use crate::battle::field::{
    cell_to_world, BattleCamera, BattleField, Dash, FieldScene, LightKind, PLAY_MID_COL,
    PLAY_MID_ROW,
};
use crate::pick::camera::PickCamera;
use crate::pick::three::Mat4;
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
        let label = format!(
            "battle/{}:inst{idx}#{}",
            shadow_tag(&field.scene, im.node),
            im.node
        );
        for mut batch in scene_batches(&template, &label) {
            let base = batch.colors.first().copied().unwrap_or([1.0; 3]);
            batch.label.clone_from(&label);
            batch.sort_point = None;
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

/// `segments` of a polyline drawn with `LineDashedMaterial`: only the parts
/// where `mod(scale × lineDistance, dashSize + gapSize) <= dashSize` (three
/// r169 `linedashed` fragment shader). `lineDistance` runs linearly along a
/// segment, so a cut in model space is the cut of the fragment test.
#[allow(clippy::cast_possible_truncation)]
fn dashed_segments(points: &[f32], distances: &[f32], dash: Dash) -> (Vec<f32>, Vec<u32>) {
    let period = dash.dash_size + dash.gap_size;
    let mut positions = Vec::new();
    for (i, pair) in distances.windows(2).enumerate() {
        let (d0, d1) = (
            f64::from(pair[0]) * dash.scale,
            f64::from(pair[1]) * dash.scale,
        );
        if d1 <= d0 || period <= 0.0 {
            continue;
        }
        let mut start = (d0 / period).floor() * period;
        while start < d1 {
            let (a, b) = (start.max(d0), (start + dash.dash_size).min(d1));
            if b > a {
                for d in [a, b] {
                    let t = (d - d0) / (d1 - d0);
                    for k in 0..3 {
                        let (p, q) = (
                            f64::from(points[i * 3 + k]),
                            f64::from(points[i * 3 + 3 + k]),
                        );
                        positions.push((p + (q - p) * t) as f32);
                    }
                }
            }
            start += period;
        }
    }
    let indices = (0..u32::try_from(positions.len() / 3).unwrap_or(0)).collect();
    (positions, indices)
}

/// The outlines of the deploy previews (`_appendDeployCellOutline`,
/// `battleScene.ts` @ `07d2fbd72`): the `THREE.Line`s of the `deployGhosts`
/// group ([`FieldScene::lines`], placeholder nodes of the scene tree) as line
/// segment batches, dashed ones cut into their dashes. Lines outside that
/// group are not drawn by this pass.
#[must_use]
pub fn battle_line_batches(field: &FieldScene) -> Vec<MeshBatch> {
    let Some(ghost) = field.deploy_ghost_group else {
        return Vec::new();
    };
    let mut out = Vec::new();
    for line in &field.lines {
        if field.scene.nodes[line.node].parent != Some(ghost) || !rendered(&field.scene, line.node)
        {
            continue;
        }
        let Some(material) = field.scene.materials.get(line.material) else {
            continue;
        };
        let points = &line.geo.mesh().positions;
        let (positions, indices) = match (line.dash, &line.line_distances) {
            (Some(dash), Some(distances)) => dashed_segments(points, distances, dash),
            _ => {
                let n = u32::try_from(points.len() / 3).unwrap_or(0);
                let indices = (1..n).flat_map(|i| [i - 1, i]).collect();
                (points.clone(), indices)
            }
        };
        out.extend(segment_batch(
            format!(
                "battle/{}:line#{}",
                shadow_tag(&field.scene, line.node),
                line.node
            ),
            &field.scene,
            line.node,
            material,
            positions,
            indices,
            geometry_bounds_center(points),
        ));
    }
    out
}

/// Every draw batch of the battle scene: the instanced ground first, then
/// the ordinary scene tree (wall, interior, deploy zone, units, bars) and the
/// outlines of the deploy previews.
#[must_use]
pub fn battle_batches(field: &FieldScene) -> Vec<MeshBatch> {
    let mut out = battle_instanced_batches(field);
    let arrows = order_line_nodes(&field.scene);
    // `(index in out, node)` of the order-arrow batches.
    let mut arrow_slots = Vec::new();
    for mut b in scene_batches(&field.scene, "battle") {
        // `scene_batches` labels are `battle#<node>[/g<slot>]`.
        let node = b
            .label
            .strip_prefix("battle#")
            .and_then(|r| r.split('/').next())
            .and_then(|n| n.parse::<usize>().ok());
        if let Some(node) = node {
            b.label = format!(
                "battle/{}:{}",
                shadow_tag(&field.scene, node),
                &b.label["battle".len()..]
            );
            if arrows.contains(&node) {
                arrow_slots.push((out.len(), node));
            }
        }
        out.push(b);
    }
    order_by_creation(&mut out, &arrow_slots);
    out.extend(battle_line_batches(field));
    out
}

/// The nodes under the `orderLines` group of the root (`:3470-3475`), empty
/// without it.
fn order_line_nodes(scene: &Scene) -> Vec<usize> {
    let lines = scene.nodes[ROOT]
        .children
        .iter()
        .copied()
        .find(|&c| scene.nodes[c].name == "orderLines");
    lines.map_or_else(Vec::new, |g| {
        scene.subtree(g).into_iter().map(|(n, _)| n).collect()
    })
}

/// Puts the batches at `slots` (`(index in batches, node)`) in node order, each
/// into one of the same indices.
fn order_by_creation(batches: &mut [MeshBatch], slots: &[(usize, usize)]) {
    let mut taken: Vec<(usize, MeshBatch)> = slots
        .iter()
        .map(|&(at, node)| (node, batches[at].clone()))
        .collect();
    taken.sort_by_key(|&(node, _)| node);
    for (&(at, _), (_, batch)) in slots.iter().zip(taken) {
        batches[at] = batch;
    }
}

/// `cr` / `c-` / `-r` / `--`: `castShadow` / `receiveShadow` of `node`.
fn shadow_tag(scene: &Scene, node: usize) -> &'static str {
    scene
        .nodes
        .get(node)
        .map_or("--", |n| match (n.cast_shadow, n.receive_shadow) {
            (true, true) => "cr",
            (true, false) => "c-",
            (false, true) => "-r",
            (false, false) => "--",
        })
}

impl DrawCamera for BattleCamera {
    /// `camera.aspect = w / h; updateProjectionMatrix()`
    /// (`_syncRendererSize`), then `matrixWorld` from position + quaternion.
    fn view_matrices(&self, width: u32, height: u32) -> (Mat4, Mat4) {
        let mut cam = *self;
        cam.aspect = f64::from(width) / f64::from(height);
        (cam.world_matrix(), cam.projection_matrix())
    }
}

/// The sun shadow of the battle: the first `DirectionalLight` with
/// `castShadow` and its `light.shadow` camera (`:3448-3462`), `None` when
/// the scene has none.
#[must_use]
pub fn battle_shadow(field: &FieldScene) -> Option<ShadowSettings> {
    field.lights.iter().find_map(|l| {
        let LightKind::Directional {
            target_position,
            shadow,
            ..
        } = &l.kind
        else {
            return None;
        };
        let node = field.scene.nodes.get(l.node)?;
        if !node.cast_shadow {
            return None;
        }
        #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
        let map_size = shadow.map_size.0.max(shadow.map_size.1) as u32;
        Some(ShadowSettings {
            light_position: [node.position.x, node.position.y, node.position.z],
            target: [target_position.x, target_position.y, target_position.z],
            extent: (shadow.right - shadow.left) * 0.5,
            extent_y: (shadow.top - shadow.bottom) * 0.5,
            near: shadow.near,
            far: shadow.far,
            map_size,
            bias: shadow.bias,
            normal_bias: shadow.normal_bias,
        })
    })
}

/// Shadows and fog of the battle frame (see the module docs).
#[must_use]
pub fn battle_effects(field: &BattleField) -> FrameEffects {
    let fog = field.env.fog_color;
    FrameEffects {
        shadow: if field.renderer.shadow_map_enabled {
            battle_shadow(&field.field)
        } else {
            None
        },
        fog: Some(SceneFog::Exp2 {
            color: [
                linear_to_srgb(fog.r),
                linear_to_srgb(fog.g),
                linear_to_srgb(fog.b),
            ],
            density: field.env.fog_density,
        }),
        aces_exposure: (field.renderer.tone_mapping == ACES_FILMIC_TONE_MAPPING)
            .then_some(field.renderer.tone_mapping_exposure),
    }
}

/// `THREE.ACESFilmicToneMapping`.
pub const ACES_FILMIC_TONE_MAPPING: u32 = 4;

/// The battle lights (`:3439-3466`: ambient, hemisphere, sun, fill) read
/// from `field.lights` in the form the mesh shader uploads them: ambient
/// lights summed, the first hemisphere light (direction = its normalised
/// position), the first two directional lights (direction = position −
/// `target.position`, normalised). Colours are linear × intensity.
#[must_use]
pub fn battle_lights(field: &FieldScene) -> SceneLights {
    let scaled = |c: crate::terrain::color::Color, i: f64| [c.r * i, c.g * i, c.b * i];
    let unit = |v: [f64; 3]| {
        let l = (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]).sqrt();
        if l > 0.0 {
            v.map(|c| c / l)
        } else {
            [0.0, 1.0, 0.0]
        }
    };
    let pos = |id: usize| {
        field
            .scene
            .nodes
            .get(id)
            .map_or([0.0; 3], |n| [n.position.x, n.position.y, n.position.z])
    };
    let none = DirLight {
        color: [0.0; 3],
        direction: [0.0, 1.0, 0.0],
    };
    let mut out = SceneLights {
        ambient: [0.0; 3],
        hemi_sky: [0.0; 3],
        hemi_ground: [0.0; 3],
        hemi_direction: [0.0, 1.0, 0.0],
        directional: [none, none],
    };
    let mut hemi_seen = false;
    let mut dir_count = 0;
    for l in &field.lights {
        match &l.kind {
            LightKind::Ambient => {
                let c = scaled(l.color, l.intensity);
                for (a, v) in out.ambient.iter_mut().zip(c) {
                    *a += v;
                }
            }
            LightKind::Hemisphere { ground } if !hemi_seen => {
                hemi_seen = true;
                out.hemi_sky = scaled(l.color, l.intensity);
                out.hemi_ground = scaled(*ground, l.intensity);
                out.hemi_direction = unit(pos(l.node));
            }
            LightKind::Directional {
                target_position, ..
            } if dir_count < 2 => {
                let p = pos(l.node);
                out.directional[dir_count] = DirLight {
                    color: scaled(l.color, l.intensity),
                    direction: unit([
                        p[0] - target_position.x,
                        p[1] - target_position.y,
                        p[2] - target_position.z,
                    ]),
                };
                dir_count += 1;
            }
            _ => {}
        }
    }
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

/// [`render_battle_field_texture`] read back as RGBA bytes: the picture of the
/// window, for tests and offscreen frames.
///
/// # Errors
///
/// As [`render_battle_field_texture`] and [`read_texture_rgba8`].
pub fn render_battle_field(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    field: &BattleField,
    camera: &(impl DrawCamera + ?Sized),
) -> Result<RgbaImage, GpuError> {
    let texture = render_battle_field_texture(ctx, width, height, field, camera)?;
    read_texture_rgba8(ctx, &texture, width, height)
}

/// Renders the static battle scene (`field.field`) with the web battle lights
/// ([`battle_lights`]) and ACES tone mapping on the scene background, with the
/// battle shadows and fog ([`battle_effects`]); `camera` is normally
/// `field.camera` ([`BattleCamera`]). Always antialiased when the adapter can
/// ([`GpuContext::antialiased`]): the web battle has its own
/// `WebGLRenderer({ antialias: true })` (`battleScene.ts:3413`) and reads no map
/// quality, so `ctx.msaa_samples`, set from it, is not used here.
///
/// The picture stays on the GPU (R-CLAUDE-R3D-BITWA-C) as an `Rgba8Unorm`
/// texture of sRGB-encoded bytes, for the window's GPU-copy present path
/// (`src-tauri/src/gpu3d`).
///
/// # Errors
///
/// As [`render_batches_with_target`].
pub fn render_battle_field_texture(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    field: &BattleField,
    camera: &(impl DrawCamera + ?Sized),
) -> Result<wgpu::Texture, GpuError> {
    render_batches_with_target(
        &ctx.antialiased(),
        width,
        height,
        &battle_batches(&field.field),
        camera,
        &battle_lights(&field.field),
        battle_clear_color(field),
        &battle_effects(field),
    )
}
