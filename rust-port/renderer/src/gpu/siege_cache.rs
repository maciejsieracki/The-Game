//! Cache of the siege marker draw data (R-CLAUDE-R3D-PICK-TEREN-20261222,
//! remark of the FC of R-CLAUDE-R3D-MIASTO-OKNO).
//!
//! `refreshSiegeMarkers` (`main.ts:17521-17527`, pin `07d2fbd72`) rebuilds
//! the marker groups only when the sieges change; the frame loop of the web
//! only renders them. The native window used to re-export the marker models
//! (`scene_batches` + `export_gpu`) every frame. [`SiegeBatchCache`] keeps
//! the static mesh batches and the GPU export of every marker until the
//! [`SiegeMarkerRenderer`] state changes; per frame only the camera-facing
//! sprite quads are rebuilt (billboards depend on the camera, as in the web).

use crate::gpu::draw::MeshBatch;
use crate::gpu::objects::{group_order, scene_batches, tag_node_shadow};
use crate::gpu::sprites::export_sprite_batches;
use crate::models::misc::siege::SiegeMarkerRenderer;
use crate::pick::camera::PickCamera;
use crate::raster::RasterError;
use crate::scene::GpuExport;

#[derive(Debug)]
struct Entry {
    label: String,
    statics: Vec<MeshBatch>,
    export: GpuExport,
    /// [`MeshBatch::group_order`] of every sprite of `export`.
    sprite_groups: Vec<i32>,
}

/// Siege marker batches rebuilt only when the markers change.
#[derive(Debug, Default)]
pub struct SiegeBatchCache {
    key: Option<SiegeMarkerRenderer>,
    entries: Vec<Entry>,
    rebuilds: u64,
}

impl SiegeBatchCache {
    /// Empty cache.
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// How many times the marker data was rebuilt (diagnostics / tests).
    #[must_use]
    pub const fn rebuilds(&self) -> u64 {
        self.rebuilds
    }

    /// Draw batches of the siege markers of `sieges` for `camera` on a
    /// `width` x `height` viewport: label `siege:<city id>`, the static
    /// meshes of the marker model (`siege:<city id>#<node>~<shadow tag>`,
    /// web `castShadow` / `receiveShadow` of the source mesh,
    /// `siegeCampModels.ts`), then its sprites. The model data is rebuilt
    /// only when `sieges` differs from the last call.
    ///
    /// # Errors
    ///
    /// When a sprite glyph cannot be painted.
    pub fn batches(
        &mut self,
        sieges: &SiegeMarkerRenderer,
        camera: &PickCamera,
        width: u32,
        height: u32,
    ) -> Result<Vec<MeshBatch>, RasterError> {
        if self.key.as_ref() != Some(sieges) {
            self.entries = sieges
                .markers
                .iter()
                .map(|(city_id, marker)| {
                    let label = format!("siege:{city_id}");
                    let mut statics = scene_batches(&marker.model, &label);
                    for b in &mut statics {
                        tag_node_shadow(b, &marker.model);
                    }
                    let export = marker.model.export_gpu(None);
                    let sprites = export.sprites.iter();
                    Entry {
                        statics,
                        sprite_groups: sprites
                            .map(|s| group_order(&marker.model, s.node))
                            .collect(),
                        export,
                        label,
                    }
                })
                .collect();
            self.key = Some(sieges.clone());
            self.rebuilds += 1;
        }
        let mut out = Vec::new();
        for e in &self.entries {
            out.extend(e.statics.iter().cloned());
            let sprites = export_sprite_batches(&e.export, &e.label, camera, width, height)?;
            out.extend(
                (sprites.into_iter().zip(&e.sprite_groups))
                    .map(|(b, &group_order)| MeshBatch { group_order, ..b }),
            );
        }
        Ok(out)
    }
}
