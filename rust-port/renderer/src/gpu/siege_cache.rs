//! Cache of the siege marker draw data (R-CLAUDE-R3D-PICK-TEREN-20261222,
//! remark of the FC of R-CLAUDE-R3D-MIASTO-OKNO).
//!
//! `refreshSiegeMarkers` (`main.ts:17521-17527`, pin `07d2fbd72`) rebuilds
//! the marker groups only when the sieges change; the frame loop of the web
//! only renders them. The native window used to re-export the marker models
//! (`scene_batches` + `export_gpu`) every frame. [`SiegeBatchCache`] keeps
//! the static mesh batches and the sprites of every marker until the
//! [`SiegeMarkerRenderer`] state changes; only a moving camera makes the
//! camera-facing sprite quads again (billboards depend on the camera, as in
//! the web).

use crate::gpu::draw::SharedBatch;
use crate::gpu::list_cache::{BillboardCache, SceneBatchCache, ShadowTags};
use crate::gpu::objects::group_order;
use crate::gpu::sprites::{export_sprites, GlyphTextures, SpriteDraw};
use crate::models::misc::siege::SiegeMarkerRenderer;
use crate::pick::camera::PickCamera;
use crate::raster::RasterError;

#[derive(Debug)]
struct Entry {
    statics: Vec<SharedBatch>,
    sprites: Vec<SpriteDraw>,
}

/// Siege marker batches rebuilt only when the markers change.
#[derive(Debug, Default)]
pub struct SiegeBatchCache {
    key: Option<SiegeMarkerRenderer>,
    entries: Vec<Entry>,
    models: SceneBatchCache,
    glyphs: GlyphTextures,
    billboards: BillboardCache,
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
    ) -> Result<Vec<SharedBatch>, RasterError> {
        if self.key.as_ref() != Some(sieges) {
            let mut entries = Vec::with_capacity(sieges.markers.len());
            for (city_id, marker) in &sieges.markers {
                let label = format!("siege:{city_id}");
                let export = marker.model.export_gpu(None);
                let mut sprites = export_sprites(&export, &label, &mut self.glyphs)?;
                for (sprite, source) in sprites.iter_mut().zip(&export.sprites) {
                    sprite.group_order = group_order(&marker.model, source.node);
                }
                let mut statics = Vec::new();
                let tags = ShadowTags::Node;
                self.models.extend(label, &marker.model, tags, &mut statics);
                entries.push(Entry { statics, sprites });
            }
            self.models.sweep();
            self.entries = entries;
            self.key = Some(sieges.clone());
            self.rebuilds += 1;
        }
        let sprites = self.entries.iter().flat_map(|e| &e.sprites);
        let quads = self.billboards.batches(sprites, camera, width, height);
        let mut quads = quads.into_iter();
        let mut out = Vec::new();
        for e in &self.entries {
            out.extend_from_slice(&e.statics);
            out.extend(quads.by_ref().take(e.sprites.len()));
        }
        Ok(out)
    }
}
