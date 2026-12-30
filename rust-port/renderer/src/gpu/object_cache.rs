//! Cache of the improvement / deposit / village draw data of the map window
//! (R-CLAUDE-R3D-D1-ULEPSZENIA-SESJA-OKNO-20261223): [`super::map_object_batches`]
//! exports every group, while the window composes its object list on
//! every hover hex and zoom level. The batches are kept until
//! [`MapObjectsSync::revision`] changes. [`DecorBatchCache`] and
//! [`WonderBatchCache`] do the same for the forest / desert decor and the
//! wonders (R-CLAUDE-R3D-D1-OKNO-DEKOR-CUDA-20261223). A new revision exports
//! only the groups that changed; the batches of the others stay the same
//! ([`SharedBatch`]).

use std::sync::Arc;

use crate::decor::placement::desert::DesertKind;
use crate::decor::placement::sync::DecorSync;
use crate::geom::Mat4;
use crate::gpu::decor::{
    desert_instances, desert_kind_batches, forest_layer_batch, forest_layer_is_drawn_by,
    forest_layer_label,
};
use crate::gpu::draw::SharedBatch;
use crate::gpu::list_cache::{share, SceneBatchCache, ShadowTags};
use crate::gpu::wonders::placed_wonder_scene;
use crate::improvements::sync::MapObjectsSync;
use crate::models::wonders::WonderRenderer;
use crate::scene::Scene;
use crate::view::FogSets;

/// Map object batches of one [`MapObjectsSync`], rebuilt only on a new
/// revision. A cache belongs to one scene: revisions of different scenes are
/// not comparable.
#[derive(Debug, Default)]
pub struct MapObjectBatchCache {
    revision: Option<u64>,
    batches: Vec<SharedBatch>,
    groups: SceneBatchCache,
    rebuilds: u64,
}

impl MapObjectBatchCache {
    /// [`super::map_object_batches`] of the current groups.
    pub fn batches(&mut self, objects: &MapObjectsSync) -> &[SharedBatch] {
        if self.revision != Some(objects.revision()) {
            let layer = objects.layer();
            self.batches.clear();
            for (kind, groups) in [
                ("improvement", layer.improvement_meshes()),
                ("deposit", layer.resource_overlays()),
                ("village", layer.village_meshes()),
            ] {
                for e in groups {
                    let label = format!("{kind}:{},{}", e.hex.0, e.hex.1);
                    let (tags, out) = (ShadowTags::None, &mut self.batches);
                    self.groups.extend(label, &e.group, tags, out);
                }
            }
            self.groups.sweep();
            self.revision = Some(objects.revision());
            self.rebuilds += 1;
        }
        &self.batches
    }

    /// How many times the batches were exported (diagnostics / tests).
    #[must_use]
    pub const fn rebuilds(&self) -> u64 {
        self.rebuilds
    }
}

/// The batches of one desert kind and what they were made of.
#[derive(Debug)]
struct DesertKindEntry {
    template: Scene,
    instances: Vec<(Mat4, f64)>,
    batches: Vec<SharedBatch>,
}

/// Forest / jungle and dune / oasis batches of one [`DecorSync`], rebuilt
/// only on a new revision of their part (a unit step in a forest leaves the
/// desert alone). Belongs to one scene, as [`MapObjectBatchCache`].
#[derive(Debug, Default)]
pub struct DecorBatchCache {
    forest_revision: Option<u64>,
    forest: Vec<SharedBatch>,
    desert_revision: Option<u64>,
    desert: Vec<SharedBatch>,
    desert_kinds: [Option<DesertKindEntry>; 2],
    rebuilds: u64,
}

impl DecorBatchCache {
    /// [`super::forest_batches`] of the current clumps; `fog` is the fog of the
    /// last [`DecorSync::sync`].
    pub fn forest(&mut self, decor: &DecorSync, fog: &FogSets) -> &[SharedBatch] {
        if self.forest_revision != Some(decor.forest_revision()) {
            let placement = decor.forests();
            let old = std::mem::take(&mut self.forest);
            for layer in placement.layers().filter(|l| !l.hexes.is_empty()) {
                let states = placement.apply_las_fog(layer, Some(fog));
                let label = forest_layer_label(layer);
                let kept = old.iter().find(|b| b.label == label);
                self.forest.extend(
                    match kept.filter(|b| forest_layer_is_drawn_by(layer, &states, b)) {
                        Some(b) => Some(Arc::clone(b)),
                        None => forest_layer_batch(layer, &states).map(Arc::new),
                    },
                );
            }
            self.forest_revision = Some(decor.forest_revision());
            self.rebuilds += 1;
        }
        &self.forest
    }

    /// [`super::desert_batches`] of the current overlays; `fog` as in
    /// [`Self::forest`].
    pub fn desert(&mut self, decor: &DecorSync, fog: &FogSets) -> &[SharedBatch] {
        if self.desert_revision != Some(decor.desert_revision()) {
            let placement = decor.desert();
            self.desert.clear();
            let kinds = [(DesertKind::Dune, "dune"), (DesertKind::Oasis, "oasis")];
            for (slot, (kind, label)) in self.desert_kinds.iter_mut().zip(kinds) {
                let Some(template) = placement.template(kind) else {
                    *slot = None;
                    continue;
                };
                let instances = desert_instances(placement, kind, Some(fog));
                let same = |e: &DesertKindEntry| e.instances == instances && e.template == template;
                if !slot.as_ref().is_some_and(same) {
                    *slot = Some(DesertKindEntry {
                        batches: share(desert_kind_batches(&template, label, &instances)),
                        template,
                        instances,
                    });
                }
                self.desert
                    .extend(slot.iter().flat_map(|e| &e.batches).cloned());
            }
            self.desert_revision = Some(decor.desert_revision());
            self.rebuilds += 1;
        }
        &self.desert
    }

    /// How many times a part was exported (diagnostics / tests).
    #[must_use]
    pub const fn rebuilds(&self) -> u64 {
        self.rebuilds
    }
}

/// Wonder batches of one [`WonderRenderer`], rebuilt only when a wonder
/// appears, disappears, is hidden / shown or gets another model. The place
/// is part of `key` and the model follows `visual_key`
/// (`wonderRenderer.ts:71-112`), so those two and `visible` are enough.
#[derive(Debug, Default)]
pub struct WonderBatchCache {
    state: Option<Vec<(String, String, bool)>>,
    batches: Vec<SharedBatch>,
    groups: SceneBatchCache,
    rebuilds: u64,
}

impl WonderBatchCache {
    /// [`super::wonder_batches`] of the current wonders.
    pub fn batches(&mut self, wonders: &WonderRenderer) -> &[SharedBatch] {
        let state: Vec<_> = wonders
            .wonders()
            .iter()
            .map(|w| (w.key.clone(), w.visual_key.clone(), w.visible()))
            .collect();
        if self.state.as_ref() != Some(&state) {
            self.batches.clear();
            for w in wonders.wonders().iter().filter(|w| w.visible()) {
                let label = format!("wonder:{}", w.key);
                let (tags, out) = (ShadowTags::Node, &mut self.batches);
                let scene = placed_wonder_scene(w);
                self.groups.extend(label, &scene, tags, out);
            }
            self.groups.sweep();
            self.state = Some(state);
            self.rebuilds += 1;
        }
        &self.batches
    }

    /// How many times the batches were exported (diagnostics / tests).
    #[must_use]
    pub const fn rebuilds(&self) -> u64 {
        self.rebuilds
    }
}
