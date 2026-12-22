//! River ribbons of the session map (R-CLAUDE-R3D-RZEKI-GPU-20261222): the
//! compact `render_session` rivers (`map.rivers` + `map.riverRenderPaths`)
//! turned into the [`crate::rivers::build_river_ribbons`] input, exactly as
//! the web `buildScene` feeds `renderLandRiversFromPaths` /
//! `renderCoastalRiverExtension` (pin `07d2fbd72`, `scene.ts:2860-2995`):
//! terrain per hex, river paths with kinds, the engine render paths (the web
//! `landPath`, `scene.ts:1312-1318`), `computeRiverDeltaHexKeys` (`:2094`),
//! the default river stage (`getRiverRenderStage()`, `:1531`) and the
//! fast-path flags of `scene.ts:1605-1606`.
//!
//! The ribbons depend only on the static map, so they are built once per
//! session map ([`super::objects::SessionObjects::new`]); the fog of war is
//! applied at draw time ([`crate::gpu::rivers`]).

use std::collections::HashSet;

use civ_view_model as vm;

use super::{map_view, CompactSessionMap, SessionMapError};
use crate::core::map_style::{is_river_render_fast, is_scene_build_fast_path};
use crate::pick::hex::{HexCoord, HEX_R};
use crate::pick::terrain::Terrain;
use crate::rivers::{
    build_river_ribbons, RiverRibbonError, RiverRibbonInput, RiverRibbons,
    DEFAULT_RIVER_RENDER_STAGE,
};
use crate::terrain::coast::{river_delta_hexes, TerrainAt};
use crate::terrain::RiverPath;
use crate::view::{pick_hex, river_kind, terrain};

/// River ribbons of a session map view at the river render stage `stage`
/// (`getRiverRenderStage()`: `0` none, `1` main, `2` +medium (default),
/// `3`/`4` +short/tributary, `≥ 5` all).
///
/// # Errors
///
/// [`RiverRibbonError::RenderPathCount`] when `view.river_render_paths` is
/// not 1:1 with `view.rivers`.
pub fn river_ribbons_of_view(
    view: &vm::MapViewDto,
    stage: u8,
) -> Result<RiverRibbons, RiverRibbonError> {
    let terrains: Vec<Terrain> = view.hexes.iter().map(|h| terrain(h.teren_bazowy)).collect();
    let terrain_at: TerrainAt = view
        .hexes
        .iter()
        .zip(&terrains)
        .map(|(h, &t)| (pick_hex(h.coord), t))
        .collect();
    let rivers: Vec<RiverPath> = view
        .rivers
        .iter()
        .map(|r| RiverPath {
            hexes: r.hexes.iter().copied().map(pick_hex).collect(),
            kind: r.kind.map(river_kind),
        })
        .collect();
    let render_paths: Vec<Vec<HexCoord>> = view
        .river_render_paths
        .iter()
        .map(|p| p.iter().copied().map(pick_hex).collect())
        .collect();
    let delta: HashSet<HexCoord> = river_delta_hexes(&terrain_at, &rivers);
    let hex_count = view.hexes.len();
    let input = RiverRibbonInput {
        radius: HEX_R,
        terrain: &terrain_at,
        rivers: &rivers,
        render_paths: &render_paths,
        delta_hexes: &delta,
        stage,
        river_render_fast: is_river_render_fast(hex_count, rivers.len(), &terrains),
        scene_build_fast: is_scene_build_fast_path(hex_count),
    };
    build_river_ribbons(&input)
}

/// Error of [`session_river_ribbons`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SessionRiversError {
    /// Defective compact map.
    Map(SessionMapError),
    /// Rivers and render paths not 1:1.
    Rivers(RiverRibbonError),
}

impl std::fmt::Display for SessionRiversError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Map(e) => write!(f, "session map: {e}"),
            Self::Rivers(e) => write!(f, "session rivers: {e}"),
        }
    }
}

impl std::error::Error for SessionRiversError {}

/// River ribbons of the compact session map at the default river stage.
///
/// # Errors
///
/// [`SessionRiversError`].
pub fn session_river_ribbons(map: &CompactSessionMap) -> Result<RiverRibbons, SessionRiversError> {
    let view = map_view(map).map_err(SessionRiversError::Map)?;
    river_ribbons_of_view(&view, DEFAULT_RIVER_RENDER_STAGE).map_err(SessionRiversError::Rivers)
}
