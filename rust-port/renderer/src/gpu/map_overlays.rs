//! Draw data of the map overlays of a frame: trade routes, culture and
//! religion range, city surroundings with their yields, worker fields
//! (R-CLAUDE-R3D-D1-OKNO-NAKLADKI-20261224).
//!
//! The ONE conversion of these groups: the map window ([`MapOverlayCache`])
//! and the web comparison (`tests/gpu_web_compare.rs`) both go through
//! [`map_overlay_batches`] and [`map_overlay_sprites`].
//!
//! Web (pin `07d2fbd72`, `gra/src/main.ts`): `refreshRangeOverlays`
//! (`:15626-15648`), `refreshTradeRoutesOverlay` (`:15379-15397`),
//! `syncOkolicaOverlay` (`:6644-6666`), `refreshWorkerFieldOverlay`
//! (`:15432-15448`). Each adds its group to the scene itself, so none of them
//! is touched by the zoom LOD (`applyZoomLodDecor`); the fog acts only on the
//! worker icons (already in the sprite nodes). Whether a group exists at all
//! (switches, open city panel) is decided by [`crate::view::overlay_layers`].
//!
//! Draw order = `renderOrder`, then depth, then the order in the list (three:
//! object id): range tint 3 (relief drape 8), range line 5 / band 6, trade
//! route 7, worker icon 18, yield label 20. For comparison: territory bands 6,
//! city outline and badge 12. The sprites have `depthTest: false`.

use std::collections::HashMap;

use super::draw::{MeshBatch, SharedBatch};
use super::label_sprites::{worker_icon_sprites, yield_label_sprites};
use super::list_cache::{BillboardCache, OverlayGroupCache};
use super::sprites::SpriteDraw;
use super::territory::object_batch;
use crate::cities::overlay::okolica::CityOkolicaOverlay;
use crate::cities::overlay::worker_field::WorkerFieldOverlay;
use crate::cities::overlay::CanvasTexture;
use crate::models::misc::OverlayGroup;
use crate::pick::camera::PickCamera;
use crate::raster::RasterError;
use crate::view::OverlayLayers;

/// Label prefix of the culture range batches.
pub const CULTURE_RANGE_LABEL: &str = "culture-range";
/// Label prefix of the religion range batches.
pub const RELIGION_RANGE_LABEL: &str = "religion-range";
/// Label prefix of the trade route arcs: `trade-route@<index>`.
pub const TRADE_ROUTE_LABEL: &str = "trade-route";
/// Label prefix of the city surroundings batches (`okolica-range`,
/// `okolica-city-center`, `okolica-worked`).
pub const OKOLICA_LABEL: &str = "okolica-";

/// The overlay groups of one frame; `None` = the web draws no group.
#[derive(Debug, Clone, Copy, Default, PartialEq)]
pub struct MapOverlays<'a> {
    /// `cultureRangeGroup`.
    pub culture_range: Option<&'a OverlayGroup>,
    /// `religionRangeGroup`.
    pub religion_range: Option<&'a OverlayGroup>,
    /// `tradeRoutesOverlayGroup`.
    pub trade_routes: Option<&'a OverlayGroup>,
    /// `okolicaOverlayGroup`.
    pub okolica: Option<&'a CityOkolicaOverlay>,
    /// `workerFieldOverlayGroup`.
    pub worker_fields: Option<&'a WorkerFieldOverlay>,
}

impl<'a> From<&'a OverlayLayers> for MapOverlays<'a> {
    fn from(o: &'a OverlayLayers) -> Self {
        Self {
            culture_range: o.culture_range.as_ref(),
            religion_range: o.religion_range.as_ref(),
            trade_routes: o.trade_routes.as_ref(),
            okolica: o.okolica.as_ref(),
            worker_fields: o.worker_fields.as_ref(),
        }
    }
}

/// Every mesh group of `overlays` in draw list order, with its label prefix.
fn overlay_groups<'a>(
    o: &MapOverlays<'a>,
) -> impl Iterator<Item = (Option<&'a OverlayGroup>, &'a str)> {
    let okolica = o.okolica.map_or([None; 3], |o| {
        [Some(&o.range), Some(&o.center), o.worked.as_ref()]
    });
    let [range, center, worked] = okolica.map(|g| (g, g.map_or("", |g| g.name.as_str())));
    [
        (o.culture_range, CULTURE_RANGE_LABEL),
        (o.religion_range, RELIGION_RANGE_LABEL),
        (o.trade_routes, TRADE_ROUTE_LABEL),
        range,
        center,
        worked,
    ]
    .into_iter()
}

/// Label of the drawn object `i` of the group `prefix`. The trade arcs have no
/// `name`: they are numbered in `group.children` order.
fn overlay_label(prefix: &str, i: usize, name: &str) -> String {
    if prefix == TRADE_ROUTE_LABEL {
        format!("{prefix}@{i}")
    } else {
        format!("{prefix}:{name}")
    }
}

/// The meshes and lines of `overlays` (they do not depend on the camera).
#[must_use]
pub fn map_overlay_batches(overlays: &MapOverlays<'_>) -> Vec<MeshBatch> {
    let mut out = Vec::new();
    for (group, prefix) in overlay_groups(overlays) {
        let first = out.len();
        for o in group.iter().flat_map(|g| &g.objects) {
            let label = overlay_label(prefix, out.len() - first, &o.name);
            out.extend(object_batch(label, o));
        }
    }
    out
}

/// The sprites of `overlays`: worker icons, then the yield labels. `textures`
/// is the web `workerSpriteCache`.
///
/// # Errors
/// [`RasterError`] when an icon canvas cannot be painted.
pub fn map_overlay_sprites<S: std::hash::BuildHasher>(
    overlays: &MapOverlays<'_>,
    textures: &mut HashMap<String, CanvasTexture, S>,
) -> Result<Vec<SpriteDraw>, RasterError> {
    let mut out = match overlays.worker_fields {
        Some(w) => worker_icon_sprites(w, textures)?,
        None => Vec::new(),
    };
    if let Some(o) = overlays.okolica {
        out.extend(yield_label_sprites(o));
    }
    Ok(out)
}

/// Owned copy of the groups the cache was built from.
#[derive(Debug, Default)]
struct Source {
    culture_range: Option<OverlayGroup>,
    religion_range: Option<OverlayGroup>,
    trade_routes: Option<OverlayGroup>,
    okolica: Option<CityOkolicaOverlay>,
    worker_fields: Option<WorkerFieldOverlay>,
}

impl Source {
    fn of(o: &MapOverlays<'_>) -> Self {
        Self {
            culture_range: o.culture_range.cloned(),
            religion_range: o.religion_range.cloned(),
            trade_routes: o.trade_routes.cloned(),
            okolica: o.okolica.cloned(),
            worker_fields: o.worker_fields.cloned(),
        }
    }

    fn view(&self) -> MapOverlays<'_> {
        MapOverlays {
            culture_range: self.culture_range.as_ref(),
            religion_range: self.religion_range.as_ref(),
            trade_routes: self.trade_routes.as_ref(),
            okolica: self.okolica.as_ref(),
            worker_fields: self.worker_fields.as_ref(),
        }
    }
}

/// Overlay draw data of the map window, converted again only when a group
/// changes: a hover hex or a zoom level composes the object list from the kept
/// batches, a camera move only turns the kept sprites to the camera.
#[derive(Debug, Default)]
pub struct MapOverlayCache {
    source: Source,
    groups: [OverlayGroupCache; 6],
    batches: Vec<SharedBatch>,
    sprites: Vec<SpriteDraw>,
    billboards: BillboardCache,
    worker_textures: HashMap<String, CanvasTexture>,
    rebuilds: u64,
}

impl MapOverlayCache {
    fn sync(&mut self, overlays: &MapOverlays<'_>) -> Result<(), RasterError> {
        if self.source.view() == *overlays {
            return Ok(());
        }
        self.sprites = map_overlay_sprites(overlays, &mut self.worker_textures)?;
        self.batches.clear();
        for ((group, prefix), cache) in overlay_groups(overlays).zip(&mut self.groups) {
            let batches = cache.batches(group, |i, o| overlay_label(prefix, i, &o.name));
            self.batches.extend(batches.cloned());
        }
        self.source = Source::of(overlays);
        self.rebuilds += 1;
        Ok(())
    }

    /// [`map_overlay_batches`] of the current groups.
    ///
    /// # Errors
    /// [`RasterError`] when an icon canvas cannot be painted.
    pub fn batches(&mut self, overlays: &MapOverlays<'_>) -> Result<&[SharedBatch], RasterError> {
        self.sync(overlays)?;
        Ok(&self.batches)
    }

    /// [`map_overlay_sprites`] of the current groups as billboards of `camera`
    /// on a `width` x `height` viewport.
    ///
    /// # Errors
    /// As [`Self::batches`].
    pub fn sprite_batches(
        &mut self,
        overlays: &MapOverlays<'_>,
        camera: &PickCamera,
        width: u32,
        height: u32,
    ) -> Result<Vec<SharedBatch>, RasterError> {
        self.sync(overlays)?;
        let quads = &mut self.billboards;
        Ok(quads.batches(&self.sprites, camera, width, height))
    }

    /// How many times the groups were converted (diagnostics / tests).
    #[must_use]
    pub const fn rebuilds(&self) -> u64 {
        self.rebuilds
    }
}
