//! Caches behind the draw list of the map window
//! (R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224). In three a mesh added to the
//! scene lives there until its source changes; the window list is composed
//! again on every state change, hover hex, zoom level and glide frame, so its
//! batches are [`SharedBatch`]es and every cache here gives the SAME batch
//! while the source of that batch is the same. The source is compared, never
//! the exported batch: an unchanged batch is neither copied nor built again.
//!
//! The lists equal those of the plain exports ([`super::terrain_batches`],
//! [`super::unit_batches`], ...), which stay the only place that makes a batch.
//! A cache belongs to one [`MapScene`].

use std::collections::HashMap;
use std::sync::Arc;

use super::draw::{BatchTexture, MeshBatch, SharedBatch};
use super::fog_of_war::{fogged_layers, map_scene_fog};
use super::objects::{
    scene_batches, tag_node_shadow, HIGHLIGHT_LABEL, ROUTE_LABEL, SELECTION_LABEL,
};
use super::plates::{plate_texture, token_plate_batches};
use super::rivers::{entry_batch, entry_index, map_scene_river_fog};
use super::sprites::SpriteDraw;
use super::terrain::TerrainLayer;
use super::territory::{object_batch, TERRITORY_LABEL};
use crate::map_units::{MapToken, MapUnitRenderer};
use crate::models::cities::renderer::{CityRenderer, SceneObject};
use crate::models::misc::{OverlayGroup, OverlayObject};
use crate::pick::camera::PickCamera;
use crate::pick::hex::HexCoord;
use crate::pick::three::Mat4;
use crate::rivers::RiverRibbons;
use crate::scene::{Scene, ROOT};
use crate::units::overlay::emblem::OwnerEmblemContext;
use crate::units::overlay::stat_plate::StatPlateVitals;
use crate::units::overlay::TextureRef;
use crate::view::MapScene;

/// The batches of a list, shared from now on.
#[must_use]
pub fn share(batches: Vec<MeshBatch>) -> Vec<SharedBatch> {
    batches.into_iter().map(Arc::new).collect()
}

/// Which shadow flags the batches of a scene tree carry.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(super) enum ShadowTags {
    /// The flags of the label prefix alone.
    None,
    /// Those of the source node ([`tag_node_shadow`]).
    Node,
}

#[derive(Debug)]
struct SceneEntry {
    scene: Scene,
    batches: Vec<SharedBatch>,
    used: bool,
}

/// [`scene_batches`] of scene trees by label, exported again only when the
/// tree differs from the last one of that label.
#[derive(Debug, Default)]
pub(super) struct SceneBatchCache(HashMap<String, SceneEntry>);

impl SceneBatchCache {
    /// Appends the batches of `scene` labelled `label` to `out`.
    pub(super) fn extend(
        &mut self,
        label: String,
        scene: &Scene,
        tags: ShadowTags,
        out: &mut Vec<SharedBatch>,
    ) {
        if let Some(e) = self.0.get_mut(&label).filter(|e| e.scene == *scene) {
            e.used = true;
            out.extend_from_slice(&e.batches);
            return;
        }
        let mut batches = scene_batches(scene, &label);
        if tags == ShadowTags::Node {
            for b in &mut batches {
                tag_node_shadow(b, scene);
            }
        }
        let entry = SceneEntry {
            scene: scene.clone(),
            batches: share(batches),
            used: true,
        };
        out.extend_from_slice(&entry.batches);
        self.0.insert(label, entry);
    }

    /// Drops the trees not asked for since the last call.
    pub(super) fn sweep(&mut self) {
        self.0.retain(|_, e| std::mem::take(&mut e.used));
    }
}

/// [`super::map_scene_terrain_batches`], layer by layer.
#[derive(Debug, Default)]
pub struct TerrainBatchCache {
    revision: Option<u64>,
    batches: Vec<SharedBatch>,
}

impl TerrainBatchCache {
    /// The terrain of `scene` under the fog of its last frame.
    pub fn batches(&mut self, scene: &MapScene) -> &[SharedBatch] {
        if self.revision != Some(scene.terrain_revision()) {
            let fog = map_scene_fog(scene);
            let layers = match &fog {
                Some(_) => fogged_layers(scene.terrain(), scene.show_ocean_backdrop()),
                None => TerrainLayer::of(scene.terrain()),
            };
            let old = std::mem::take(&mut self.batches);
            let batches = layers.iter().map(|l| {
                let label = l.label();
                let kept = old.iter().find(|b| b.label == label);
                match kept.filter(|b| l.is_drawn_by(b, fog.as_ref())) {
                    Some(b) => Arc::clone(b),
                    None => Arc::new(l.batch(fog.as_ref())),
                }
            });
            self.batches = batches.collect();
            self.revision = Some(scene.terrain_revision());
        }
        &self.batches
    }
}

/// [`super::map_scene_river_batches`] of one set of ribbons, ribbon by ribbon.
#[derive(Debug, Default)]
pub struct RiverBatchCache {
    revision: Option<u64>,
    ribbons: Vec<Option<SharedBatch>>,
}

impl RiverBatchCache {
    /// The river list; empty with `zoom_rivers` off.
    pub fn batches(
        &mut self,
        ribbons: &RiverRibbons,
        scene: &MapScene,
        all_hexes: &[HexCoord],
        zoom_rivers: bool,
    ) -> Vec<SharedBatch> {
        if !zoom_rivers {
            return Vec::new();
        }
        if self.revision != Some(scene.terrain_revision()) {
            let fog = map_scene_river_fog(scene, all_hexes);
            self.ribbons.resize(ribbons.entries.len(), None);
            let slots = self.ribbons.iter_mut().zip(&ribbons.entries);
            for (i, (slot, entry)) in slots.enumerate() {
                // The fog changes nothing but the index of a ribbon.
                let index = entry_index(entry, &fog);
                if slot.as_ref().map(|b| &b.indices) != index.as_ref() {
                    *slot = index.and_then(|x| entry_batch(i, entry, x)).map(Arc::new);
                }
            }
            self.revision = Some(scene.terrain_revision());
        }
        self.ribbons.iter().flatten().cloned().collect()
    }
}

#[derive(Debug)]
struct OverlayEntry {
    label: String,
    object: OverlayObject,
    batch: Option<SharedBatch>,
}

/// [`super::overlay_group_batches`] of one group, object by object.
#[derive(Debug, Default)]
pub struct OverlayGroupCache(Vec<OverlayEntry>);

impl OverlayGroupCache {
    /// Whether the last group had exactly these `objects`.
    fn shows(&self, objects: &[OverlayObject]) -> bool {
        self.0.len() == objects.len() && self.0.iter().zip(objects).all(|(e, o)| e.object == *o)
    }

    /// The batches of `group`; `label` gets the number of batches before this
    /// one and the object. `None` draws nothing and keeps the last group: a
    /// switch or the city panel hides it and may show it again.
    pub(super) fn batches(
        &mut self,
        group: Option<&OverlayGroup>,
        label: impl Fn(usize, &OverlayObject) -> String,
    ) -> impl Iterator<Item = &SharedBatch> {
        let shown = group.is_some();
        let objects = group.map_or(&[][..], |g| &g.objects);
        if shown && !self.shows(objects) {
            let mut old = std::mem::take(&mut self.0);
            let mut drawn = 0;
            for object in objects {
                let label = label(drawn, object);
                let same = |e: &OverlayEntry| e.label == label && e.object == *object;
                let entry = match old.iter().position(same) {
                    Some(i) => old.swap_remove(i),
                    None => OverlayEntry {
                        batch: object_batch(label.clone(), object).map(Arc::new),
                        object: object.clone(),
                        label,
                    },
                };
                drawn += usize::from(entry.batch.is_some());
                self.0.push(entry);
            }
        }
        let shown = self.0.iter().filter(move |_| shown);
        shown.filter_map(|e| e.batch.as_ref())
    }

    /// The territory borders of the last frame
    /// ([`super::map_scene_territory_batches`]).
    pub fn territory(&mut self, scene: &MapScene) -> impl Iterator<Item = &SharedBatch> {
        let group = scene.overlays().and_then(|o| o.territory.as_ref());
        self.batches(group, |_, o| format!("{TERRITORY_LABEL}:{}", o.name))
    }
}

/// What the stat plate of a token depends on.
#[derive(Debug, PartialEq)]
struct PlateKey {
    world: Mat4,
    owner: Option<OwnerEmblemContext>,
    vitals: StatPlateVitals,
}

#[derive(Debug)]
struct PlateEntry {
    key: PlateKey,
    batches: Vec<SharedBatch>,
    used: bool,
}

/// [`super::unit_batches`], [`super::unit_overlay_batches`] and
/// [`super::unit_plate_batches`], token by token: a glide frame makes only the
/// batches of the moving stack.
#[derive(Debug, Default)]
pub struct UnitBatchCache {
    scenes: SceneBatchCache,
    plates: HashMap<String, PlateEntry>,
    textures: HashMap<TextureRef, Option<BatchTexture>>,
}

impl UnitBatchCache {
    /// Token models, the selection ring, highlight discs and route (the last
    /// two only with `orders`), then the plates.
    pub fn batches(&mut self, units: &MapUnitRenderer, orders: bool) -> Vec<SharedBatch> {
        let mut out = Vec::new();
        let tags = ShadowTags::None;
        for t in units.tokens() {
            let label = format!("unit:{}", t.id);
            self.scenes.extend(label, &t.model, tags, &mut out);
        }
        let highlight = units.highlight().filter(|_| orders);
        let route = units.path_route().filter(|_| orders);
        let overlays = [
            (SELECTION_LABEL, units.selection().map(|s| &s.scene)),
            (HIGHLIGHT_LABEL, highlight.map(|h| &h.scene)),
            (ROUTE_LABEL, route.map(|r| &r.scene)),
        ];
        for (label, scene) in overlays {
            if let Some(scene) = scene {
                self.scenes.extend(label.to_owned(), scene, tags, &mut out);
            }
        }
        self.scenes.sweep();
        for t in units.tokens().filter(|t| t.visible()) {
            self.extend_plate(t, &mut out);
        }
        self.plates.retain(|_, e| std::mem::take(&mut e.used));
        out
    }

    fn extend_plate(&mut self, t: &MapToken, out: &mut Vec<SharedBatch>) {
        let key = PlateKey {
            world: Mat4 {
                e: t.model.local_matrix(ROOT).e,
            },
            owner: t.overlays.plate_owner.clone(),
            vitals: t.overlays.plate_vitals,
        };
        if let Some(e) = self.plates.get_mut(&t.id).filter(|e| e.key == key) {
            e.used = true;
            out.extend_from_slice(&e.batches);
            return;
        }
        let textures = &mut self.textures;
        let mut resolve = |r: &TextureRef| {
            if !textures.contains_key(r) {
                textures.insert(r.clone(), plate_texture(r));
            }
            textures[r].clone()
        };
        let entry = PlateEntry {
            key,
            batches: share(token_plate_batches(t, &mut resolve)),
            used: true,
        };
        out.extend_from_slice(&entry.batches);
        self.plates.insert(t.id.clone(), entry);
    }
}

/// [`super::city_batches`] and [`super::city_outline_batches`], city by city.
#[derive(Debug, Default)]
pub struct CityBatchCache(SceneBatchCache);

impl CityBatchCache {
    /// Every city model, then every outline.
    pub fn batches(&mut self, cities: &CityRenderer) -> Vec<SharedBatch> {
        let (mut out, mut outlines) = (Vec::new(), Vec::new());
        for o in cities.scene() {
            match o {
                SceneObject::City(c) => {
                    let label = format!("city:{}", c.city_id);
                    self.0.extend(label, &c.model, ShadowTags::Node, &mut out);
                }
                SceneObject::Outline(c) => {
                    let label = format!("outline:{}", c.city_id);
                    let tags = ShadowTags::None;
                    self.0.extend(label, &c.model, tags, &mut outlines);
                }
            }
        }
        self.0.sweep();
        out.append(&mut outlines);
        out
    }
}

#[derive(Debug)]
struct Billboard {
    sprite: SpriteDraw,
    batch: SharedBatch,
}

/// Camera-facing quads by sprite label: a sprite that did not change keeps
/// its batch while the camera stands, also when it is left out for a while
/// (the city panel hides the other cities). A moving camera makes the four
/// corners again; the texture is shared either way ([`BatchTexture::rgba`]).
#[derive(Debug, Default)]
pub struct BillboardCache {
    camera: Option<Mat4>,
    quads: HashMap<String, Billboard>,
}

impl BillboardCache {
    /// [`SpriteDraw::batch`] of every one of `sprites`, the whole set of a
    /// frame (their labels are unique).
    pub fn batches<'a>(
        &mut self,
        sprites: impl IntoIterator<Item = &'a SpriteDraw>,
        camera: &PickCamera,
        width: u32,
        height: u32,
    ) -> Vec<SharedBatch> {
        let world = camera.matrices(f64::from(width), f64::from(height)).world;
        if self.camera != Some(world) {
            self.quads.clear();
            self.camera = Some(world);
        }
        let mut out = Vec::new();
        for s in sprites {
            let known = self.quads.get(&s.label).filter(|q| q.sprite == *s);
            if let Some(q) = known {
                out.push(Arc::clone(&q.batch));
                continue;
            }
            let batch = Arc::new(s.batch_for_camera_world(&world));
            out.push(Arc::clone(&batch));
            let quad = Billboard {
                sprite: s.clone(),
                batch,
            };
            self.quads.insert(s.label.clone(), quad);
        }
        out
    }
}

/// The caches of the list parts without a revision of their own.
#[derive(Debug, Default)]
pub struct MapListCache {
    /// Terrain.
    pub terrain: TerrainBatchCache,
    /// River ribbons.
    pub rivers: RiverBatchCache,
    /// Territory borders.
    pub territory: OverlayGroupCache,
    /// Unit tokens, their overlays and plates.
    pub units: UnitBatchCache,
    /// City models and outlines.
    pub cities: CityBatchCache,
}
