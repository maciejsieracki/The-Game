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
//! Material mapping (three r169 → [`BatchMaterial`], R-CLAUDE-R3D-JEDNOSTKI-B):
//! - `MeshLambertMaterial` → [`Shading::Lambert`] (flat or smooth per
//!   `flatShading`, `emissive` added);
//! - `MeshStandardMaterial` / `MeshPhysicalMaterial` → [`Shading::Standard`]
//!   with the material `metalness` / `roughness` (every web unit and city
//!   builder uses `MeshStandardMaterial`, e.g. `braz-miecznik-opus5.ts:133-134`
//!   `mat(color, metalness = 0.1, roughness = 0.7, …)`);
//! - `MeshPhongMaterial` → [`Shading::Phong`] with three's defaults
//!   (`specular 0x111111`, `shininess 30`; no CPU builder sets other values,
//!   no web unit/city builder creates a Phong material);
//! - `MeshToonMaterial` → Lambert (toon gradient not modelled; no web
//!   unit/city builder uses it);
//! - `MeshBasicMaterial` and `LineBasicMaterial` → [`Shading::Unlit`];
//!   `THREE.LineLoop` nodes are drawn as closed segment lists (city map
//!   outlines, [`city_outline_batches`]);
//! - `MeshNormalMaterial` and sprites are not drawn by this pass: the
//!   exported unit and city trees contain no sprite (the revolt sprite and
//!   stat chips of `cities.ts` live outside the city model, and their glyph
//!   maps need the text rasteriser — they are drawn by [`super::sprites`],
//!   R-CLAUDE-R3D-ETYKIETY-A);
//! - `polygonOffset` → pipeline depth bias;
//! - `map`: the only [`crate::scene::Texture`] variant is a canvas glyph,
//!   used by sprites only; no unit / city / terrain mesh of the web has a
//!   map (pin `07d2fbd72`: the `map:` parameters of `gra/src/render` are
//!   the `SpriteMaterial`s of `cities.ts:822`, `cityMapStatChip.ts:1112`,
//!   `cityOkolicaOverlay.ts:214`), so mesh batches carry no texture; the
//!   map path of [`super::draw`] is exercised by the tests.
//!
//! Colour = `material.color` (linear) × vertex colour (when
//! `vertexColors`), opacity / `transparent` / `depthWrite` / `depthTest` /
//! `side` / `renderOrder` as in the material and node.

use super::context::GpuContext;
use super::draw::{
    geometry_bounds_center, render_batches, world_sort_point, BatchMaterial, BatchTopology,
    FaceSide, MeshBatch, Shading,
};
use super::error::GpuError;
use super::image::RgbaImage;
use super::lighting::SceneLights;
use super::terrain::terrain_batches;
use crate::map_units::MapUnitRenderer;
use crate::models::cities::renderer::{CityRenderer, SceneObject};
use crate::pick::camera::PickCamera;
use crate::scene::{GpuMesh, Material, MaterialKind, NodeId, NodeKind, Scene, Side, Topology};
use crate::terrain::TerrainScene;

/// [`BatchMaterial`] of a three material, `None` when this pass does not
/// draw it.
#[must_use]
#[allow(clippy::cast_possible_truncation)]
pub fn batch_material(m: &Material) -> Option<BatchMaterial> {
    let shading = match m.kind {
        MaterialKind::Basic | MaterialKind::LineBasic => Shading::Unlit,
        MaterialKind::Lambert | MaterialKind::Toon => Shading::Lambert,
        MaterialKind::Standard | MaterialKind::Physical => Shading::Standard {
            metalness: m.metalness as f32,
            roughness: m.roughness as f32,
        },
        MaterialKind::Phong => Shading::phong_default(),
        MaterialKind::Normal | MaterialKind::Sprite => return None,
    };
    let opacity = m.opacity as f32;
    let unlit = shading.is_unlit();
    Some(BatchMaterial {
        shading,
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
        polygon_offset: m
            .polygon_offset
            .map(|(factor, units)| (factor as f32, units as f32)),
    })
}

/// Segment index pairs of a closed line strip (`THREE.LineLoop`).
#[must_use]
pub fn line_loop_segments(loop_indices: &[u32]) -> Vec<u32> {
    let n = loop_indices.len();
    if n < 2 {
        return Vec::new();
    }
    (0..n)
        .flat_map(|i| [loop_indices[i], loop_indices[(i + 1) % n]])
        .collect()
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
        c.as_chunks::<4>()
            .0
            .iter()
            .flat_map(|p| [p[0], p[1], p[2]])
            .collect()
    } else {
        white()
    }
}

fn mesh_batch(
    label: String,
    mesh: &GpuMesh,
    material: &Material,
    indices: Vec<u32>,
    topology: BatchTopology,
    group_order: i32,
) -> Option<MeshBatch> {
    let bm = batch_material(material)?;
    if indices.is_empty() {
        return None;
    }
    // A line loop only takes a line material (three draws `LineLoop` with any
    // material, but only `LineBasicMaterial` is used by the ported trees);
    // a line material on a triangle mesh is not drawn.
    if (topology == BatchTopology::Lines) != (material.kind == MaterialKind::LineBasic) {
        return None;
    }
    let sort_center = geometry_bounds_center(&mesh.positions);
    Some(MeshBatch {
        label,
        positions: mesh.positions.clone(),
        vertex_colors: vertex_colors(mesh, material),
        normals: if mesh.normals.len() == mesh.positions.len() {
            mesh.normals.clone()
        } else {
            Vec::new()
        },
        uvs: if mesh.uvs.len() * 3 == mesh.positions.len() * 2 {
            mesh.uvs.clone()
        } else {
            Vec::new()
        },
        indices,
        topology,
        texture: None,
        matrices: vec![mesh.world],
        colors: vec![material.linear_color().to_f32()],
        material: bm,
        render_order: mesh.render_order,
        group_order,
        sort_center,
        sort_point: Some(world_sort_point(&mesh.world_f64, sort_center)),
    })
}

/// One batch of line segments (`positions` in the local space of `node`,
/// `indices` as pairs) for a `THREE.Line` that the scene tree only carries as
/// a placeholder node (the deploy-cell outlines). `sort_center` is the
/// bounding-box centre of the source geometry, as three sorts a line.
pub(super) fn segment_batch(
    label: String,
    scene: &Scene,
    node: NodeId,
    material: &Material,
    positions: Vec<f32>,
    indices: Vec<u32>,
    sort_center: Option<[f64; 3]>,
) -> Option<MeshBatch> {
    let bm = batch_material(material)?;
    if indices.is_empty() {
        return None;
    }
    let world = scene.world_matrices(None)[node].e;
    #[allow(clippy::cast_possible_truncation)]
    let matrix = world.map(|v| v as f32);
    Some(MeshBatch {
        label,
        vertex_colors: vec![1.0; positions.len()],
        positions,
        normals: Vec::new(),
        uvs: Vec::new(),
        indices,
        topology: BatchTopology::Lines,
        texture: None,
        matrices: vec![matrix],
        colors: vec![material.linear_color().to_f32()],
        material: bm,
        render_order: scene.nodes[node].render_order,
        group_order: group_order(scene, node),
        sort_center,
        sort_point: Some(world_sort_point(&world, sort_center)),
    })
}

/// `groupOrder` of `node` in three r169 `projectObject`: the `renderOrder` of the
/// nearest group over it (`if (object.isGroup) groupOrder = object.renderOrder`).
pub(super) fn group_order(scene: &Scene, node: NodeId) -> i32 {
    let mut at = Some(node);
    while let Some(n) = at.map(|i| &scene.nodes[i]) {
        if matches!(n.kind, NodeKind::Group) {
            return n.render_order;
        }
        at = n.parent;
    }
    0
}

/// Draw batches of one scene tree: every rendered triangle mesh, split per
/// geometry group for a material array (three draws one call per group),
/// and every rendered line loop (closed segment list).
#[must_use]
pub fn scene_batches(scene: &Scene, label: &str) -> Vec<MeshBatch> {
    let export = scene.export_gpu(None);
    let mut out = Vec::new();
    for mesh in &export.meshes {
        let group_order = group_order(scene, mesh.node);
        let name = format!("{label}#{}", mesh.node);
        if mesh.topology == Topology::LineLoop {
            out.extend(mesh_batch(
                name,
                mesh,
                &mesh.material,
                line_loop_segments(&mesh.indices),
                BatchTopology::Lines,
                group_order,
            ));
            continue;
        }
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
                    BatchTopology::Triangles,
                    group_order,
                ));
            }
        } else {
            out.extend(mesh_batch(
                name,
                mesh,
                &mesh.material,
                mesh.indices.clone(),
                BatchTopology::Triangles,
                group_order,
            ));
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

/// Label prefix of the hex highlight discs ([`unit_overlay_batches`]).
pub const HIGHLIGHT_LABEL: &str = "highlight";
/// Label prefix of the selected-army ring ([`unit_overlay_batches`]).
pub const SELECTION_LABEL: &str = "selection";
/// Label prefix of the movement route ([`unit_overlay_batches`]).
pub const ROUTE_LABEL: &str = "route";

/// Draw batches of the three non-token overlays of `units`
/// (R-CLAUDE-R3D-ZAZNACZENIE-3D, `units.ts` @ `07d2fbd72`): the highlight
/// discs of `setHighlight` (`:6524-6556`, reachable range or build set),
/// the selection ring of `setSelectionHex` (`:6571-6591`) and the route of
/// `setPathRoute` (`:6608-6684`: tube, dots, destination torus), in the
/// order the pin adds them to the scene (`syncPlayerUnitSelectionOnMap`,
/// `main.ts:7119-7132`: ring, highlight, route). Every material is a
/// transparent `MeshBasicMaterial` with `depthWrite = false`, mapped to an
/// unlit blended batch. The turn-number sprites of the route
/// ([`crate::map_units::RouteLabel`]) are canvas sprites and are not part of
/// this pass.
#[must_use]
pub fn unit_overlay_batches(units: &MapUnitRenderer) -> Vec<MeshBatch> {
    let mut out = Vec::new();
    if let Some(sel) = units.selection() {
        out.extend(scene_batches(&sel.scene, SELECTION_LABEL));
    }
    if let Some(hl) = units.highlight() {
        out.extend(scene_batches(&hl.scene, HIGHLIGHT_LABEL));
    }
    if let Some(route) = units.path_route() {
        out.extend(scene_batches(&route.scene, ROUTE_LABEL));
    }
    out
}

/// Draw batches of every city model of `cities` (scene order); hex outlines
/// (line loops) are not drawn by this pass.
#[must_use]
pub fn city_batches(cities: &CityRenderer) -> Vec<MeshBatch> {
    cities
        .scene()
        .iter()
        .filter_map(|o| match o {
            SceneObject::City(c) => Some(
                scene_batches(&c.model, &format!("city:{}", c.city_id))
                    .into_iter()
                    .map(|mut b| {
                        tag_node_shadow(&mut b, &c.model);
                        b
                    })
                    .collect::<Vec<_>>(),
            ),
            SceneObject::Outline(_) => None,
        })
        .flatten()
        .collect()
}

/// Appends the node shadow tag ([`super::effects::NODE_SHADOW_TAG_SEP`] +
/// `cr` / `c-` / `-r` / `--`) of the source node to a `scene_batches` label
/// (`<label>#<node>[/g<slot>]`), so the per-mesh web `castShadow` /
/// `receiveShadow` survive batching. Roblox map style (pin `07d2fbd72`,
/// `mapRenderStyle.ts:40`, `cities.ts:241-250`): every `B` / `CYL` / `CONE`
/// part of `miasto-kamien.ts:106,120,133` / `miasto-braz.ts:116,130,143`
/// (bodies and roofs alike) is `castShadow` only, the `plac` circle sets
/// neither flag.
pub(super) fn tag_node_shadow(b: &mut MeshBatch, scene: &Scene) {
    let node = b
        .label
        .rsplit_once('#')
        .and_then(|(_, r)| r.split('/').next())
        .and_then(|n| n.parse::<usize>().ok());
    let tag = node.and_then(|n| scene.nodes.get(n)).map_or("--", |n| {
        match (n.cast_shadow, n.receive_shadow) {
            (true, true) => "cr",
            (true, false) => "c-",
            (false, true) => "-r",
            (false, false) => "--",
        }
    });
    b.label.push(super::effects::NODE_SHADOW_TAG_SEP);
    b.label.push_str(tag);
}

/// Label prefix of the build-mode ghosts ([`ghost_batches`]).
pub const GHOST_LABEL: &str = "ghost:";

/// Draw batches of one build-mode ghost ([`crate::improvements::ghost`]),
/// labels `ghost:<name>#<node>~<shadow tag>`: the web only clears `castShadow`
/// of its meshes (`main.ts:15719-15724`).
#[must_use]
pub fn ghost_batches(ghost: &Scene, name: &str) -> Vec<MeshBatch> {
    let mut out = scene_batches(ghost, &format!("{GHOST_LABEL}{name}"));
    for b in &mut out {
        tag_node_shadow(b, ghost);
    }
    out
}

/// Draw batches of the city hex outlines of `cities` (`cityMapOutline.ts`:
/// two transparent `LineLoop`s per city, `renderOrder` 12, scene order).
#[must_use]
pub fn city_outline_batches(cities: &CityRenderer) -> Vec<MeshBatch> {
    cities
        .scene()
        .iter()
        .filter_map(|o| match o {
            SceneObject::Outline(c) => {
                Some(scene_batches(&c.model, &format!("outline:{}", c.city_id)))
            }
            SceneObject::City(_) => None,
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
