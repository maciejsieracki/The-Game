//! Cache of the improvement / deposit / village draw data of the map window
//! (R-CLAUDE-R3D-D1-ULEPSZENIA-SESJA-OKNO-20261223): [`map_object_batches`]
//! exports every group again, while the window composes its object list on
//! every hover hex and zoom level. The batches are kept until
//! [`MapObjectsSync::revision`] changes. [`DecorBatchCache`] and
//! [`WonderBatchCache`] do the same for the forest / desert decor and the
//! wonders (R-CLAUDE-R3D-D1-OKNO-DEKOR-CUDA-20261223).

use crate::decor::placement::sync::DecorSync;
use crate::gpu::decor::{desert_batches, forest_batches, map_object_batches};
use crate::gpu::draw::MeshBatch;
use crate::gpu::wonders::wonder_batches;
use crate::improvements::sync::MapObjectsSync;
use crate::models::wonders::WonderRenderer;
use crate::view::FogSets;

/// Map object batches of one [`MapObjectsSync`], rebuilt only on a new
/// revision. A cache belongs to one scene: revisions of different scenes are
/// not comparable.
#[derive(Debug, Default)]
pub struct MapObjectBatchCache {
    revision: Option<u64>,
    batches: Vec<MeshBatch>,
    rebuilds: u64,
}

impl MapObjectBatchCache {
    /// [`map_object_batches`] of the current groups.
    pub fn batches(&mut self, objects: &MapObjectsSync) -> &[MeshBatch] {
        if self.revision != Some(objects.revision()) {
            self.batches = map_object_batches(objects.layer());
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

/// Forest / jungle and dune / oasis batches of one [`DecorSync`], rebuilt
/// only on a new revision of their part (a unit step in a forest leaves the
/// desert alone). Belongs to one scene, as [`MapObjectBatchCache`].
#[derive(Debug, Default)]
pub struct DecorBatchCache {
    forest_revision: Option<u64>,
    forest: Vec<MeshBatch>,
    desert_revision: Option<u64>,
    desert: Vec<MeshBatch>,
    rebuilds: u64,
}

impl DecorBatchCache {
    /// [`forest_batches`] of the current clumps; `fog` is the fog of the
    /// last [`DecorSync::sync`].
    pub fn forest(&mut self, decor: &DecorSync, fog: &FogSets) -> &[MeshBatch] {
        if self.forest_revision != Some(decor.forest_revision()) {
            self.forest = forest_batches(decor.forests(), Some(fog));
            self.forest_revision = Some(decor.forest_revision());
            self.rebuilds += 1;
        }
        &self.forest
    }

    /// [`desert_batches`] of the current overlays; `fog` as in
    /// [`Self::forest`].
    pub fn desert(&mut self, decor: &DecorSync, fog: &FogSets) -> &[MeshBatch] {
        if self.desert_revision != Some(decor.desert_revision()) {
            self.desert = desert_batches(decor.desert(), Some(fog));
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
    batches: Vec<MeshBatch>,
    rebuilds: u64,
}

impl WonderBatchCache {
    /// [`wonder_batches`] of the current wonders.
    pub fn batches(&mut self, wonders: &WonderRenderer) -> &[MeshBatch] {
        let state: Vec<_> = wonders
            .wonders()
            .iter()
            .map(|w| (w.key.clone(), w.visual_key.clone(), w.visible()))
            .collect();
        if self.state.as_ref() != Some(&state) {
            self.batches = wonder_batches(wonders);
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
