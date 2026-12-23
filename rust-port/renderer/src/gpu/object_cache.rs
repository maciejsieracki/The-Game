//! Cache of the improvement / deposit / village draw data of the map window
//! (R-CLAUDE-R3D-D1-ULEPSZENIA-SESJA-OKNO-20261223): [`map_object_batches`]
//! exports every group again, while the window composes its object list on
//! every hover hex and zoom level. The batches are kept until
//! [`MapObjectsSync::revision`] changes.

use crate::gpu::decor::map_object_batches;
use crate::gpu::draw::MeshBatch;
use crate::improvements::sync::MapObjectsSync;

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
