//! Whole session map on the GPU (R-CLAUDE-R3D-MAPA-SESJI-A): the terrain
//! scene of [`crate::session_map::build_session_terrain`] drawn through the
//! terrain draw list ([`super::terrain::terrain_batches`]): one instanced
//! batch per terrain type / relief variant / coast layer, like the web
//! `InstancedMesh` layers (`scene.ts:1788, 1866-1883`).

use super::context::GpuContext;
use super::decor::{desert_batches, forest_batches, map_object_batches};
use super::draw::MeshBatch;
use super::draw::{render_batches, render_batches_cached};
use super::effects::{FrameEffects, ShadowMapCache};
use super::error::GpuError;
use super::fog_of_war::{
    apply_fog_of_war, backdrop_scene_fog, fog_hidden_clear_color, fog_of_war_batches, FogOfWar,
};
use super::image::RgbaImage;
use super::lighting::SceneLights;
use super::objects::{city_batches, city_outline_batches, unit_batches};
use super::rivers::{river_batches, RiverFog};
use super::sky::sky_decor_batches;
use super::terrain::{terrain_batches, TerrainBatch};
use super::wonders::wonder_batches;
use std::borrow::Borrow;
use std::collections::HashSet;

use crate::core::zoom_lod::ZoomLodFlags;
use crate::pick::camera::PickCamera;
use crate::session_map::objects::SessionObjects;
use crate::session_map::SessionTerrain;
use crate::view::FogSets;

/// Draw statistics of a session map frame.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct SessionMapStats {
    /// Hexes of the map.
    pub hexes: usize,
    /// Web C3 build slices.
    pub chunks: usize,
    /// Instanced draw batches.
    pub batches: usize,
    /// Instances over all batches.
    pub instances: usize,
}

/// Draw list of a session map and its statistics.
#[must_use]
pub fn session_map_batches(terrain: &SessionTerrain) -> (Vec<TerrainBatch>, SessionMapStats) {
    let batches = terrain_batches(&terrain.scene);
    let stats = SessionMapStats {
        hexes: terrain.data.hexes.len(),
        chunks: terrain.chunks.len(),
        batches: batches.len(),
        instances: batches.iter().map(|b| b.matrices.len()).sum(),
    };
    (batches, stats)
}

/// Renders the session map under the web world-map lights into a new
/// `width × height` offscreen target and reads it back.
///
/// # Errors
///
/// As [`super::terrain::render_terrain`].
pub fn render_session_map(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    terrain: &SessionTerrain,
    camera: &PickCamera,
    clear_color: [f64; 4],
) -> Result<(RgbaImage, SessionMapStats), GpuError> {
    let (batches, stats) = session_map_batches(terrain);
    let image = render_batches(
        ctx,
        width,
        height,
        &batches,
        camera,
        &SceneLights::web_roblox(),
        clear_color,
    )?;
    Ok((image, stats))
}

/// [`render_session_map`] under the fog of war (R-CLAUDE-R3D-MGLA-WOJNY-A):
/// applies `fog` to the prisms of `terrain` (`setFog`), the solids and coast
/// (`applyTerrainFog`), drops the ocean backdrop while unknown hexes remain
/// and clears to `FOG_HIDDEN_COLOR` then (else to `backdrop_clear`, the web
/// `palette.deepOcean` background). Returns the frame, the stats and
/// `showOceanBackdrop`.
///
/// # Errors
///
/// As [`super::terrain::render_terrain`].
pub fn render_session_map_fogged(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    terrain: &mut SessionTerrain,
    fog: &FogOfWar,
    camera: &PickCamera,
    backdrop_clear: [f64; 4],
) -> Result<(RgbaImage, SessionMapStats, bool), GpuError> {
    let show = apply_fog_of_war(&mut terrain.scene, fog);
    let batches = fog_of_war_batches(&terrain.scene, fog, show);
    let stats = SessionMapStats {
        hexes: terrain.data.hexes.len(),
        chunks: terrain.chunks.len(),
        batches: batches.len(),
        instances: batches.iter().map(|b| b.matrices.len()).sum(),
    };
    let clear = if show {
        backdrop_clear
    } else {
        fog_hidden_clear_color()
    };
    let image = render_batches(
        ctx,
        width,
        height,
        &batches,
        camera,
        &SceneLights::web_roblox(),
        clear,
    )?;
    Ok((image, stats, show))
}

/// Zoom LOD and `setFog` options of the session object pass
/// (R-CLAUDE-R3D-RZEKI-OKNO-LOD): `zoomFlags.styledDecor`,
/// `zoomFlags.rivers` (`zoomLod.ts:50-115`, `applyZoomLodDecor`,
/// `scene.ts:3431-3508`), `landReveal` and `riverRevealKeys` of `setFog`
/// (`scene.ts:3531-3532`, `main.ts:13491-13494`).
#[derive(Clone, Copy, Debug)]
pub struct SessionDraw<'a> {
    /// `zoomFlags.styledDecor` (forest / jungle clumps, solids, coast).
    pub styled_decor: bool,
    /// `zoomFlags.rivers` (river ribbons; `false` only at LOD level 4).
    pub rivers: bool,
    /// `opts.landReveal` of `setFog`.
    pub land_reveal: bool,
    /// `opts.riverRevealKeys` of `setFog` (`lastRiverRevealKeys`).
    pub river_reveal_keys: Option<&'a HashSet<String>>,
}

impl SessionDraw<'_> {
    /// Options with only `styledDecor` set: rivers on (LOD 0-3), `setFog`
    /// without options.
    #[must_use]
    pub const fn styled(styled_decor: bool) -> Self {
        Self {
            styled_decor,
            rivers: true,
            land_reveal: false,
            river_reveal_keys: None,
        }
    }

    /// Options of the zoom LOD `flags` (`setZoomLod`), `setFog` without
    /// options.
    #[must_use]
    pub const fn from_zoom(flags: &ZoomLodFlags) -> Self {
        Self {
            styled_decor: flags.styled_decor,
            rivers: flags.rivers,
            land_reveal: false,
            river_reveal_keys: None,
        }
    }
}

/// Draw batches of the session map objects (R-CLAUDE-R3D-MGLA-WOJNY-B), in
/// the web scene insertion order: river ribbons (`buildScene`,
/// `scene.ts:2860-2995`, fogged like `applyZoomLodDecor`, R-CLAUDE-R3D-RZEKI-GPU),
/// forest / jungle clumps (`applyLasFog` with
/// `fog`, only with `styled_decor`), improvements / deposits / villages,
/// wonders, cities, city outlines, unit tokens. Objects hidden by the fog
/// (`visible = false`) produce no batch; forest clumps keep their instance
/// slot with `ZERO_MATRIX`. Rivers on, `setFog` without options: see
/// [`session_object_batches_with`].
#[must_use]
pub fn session_object_batches(
    objects: &SessionObjects,
    fog: &FogSets,
    styled_decor: bool,
) -> Vec<MeshBatch> {
    session_object_batches_with(objects, fog, &SessionDraw::styled(styled_decor))
}

/// [`session_object_batches`] under the zoom LOD / `setFog` options `draw`
/// (R-CLAUDE-R3D-RZEKI-OKNO-LOD): no river batch while `zoomFlags.rivers` is
/// off (`waterMesh.visible = bankMesh.visible = zoomFlags.rivers && …`,
/// `scene.ts:3464-3506`); the river fog follows `landReveal` and
/// `riverRevealKeys`.
#[must_use]
pub fn session_object_batches_with(
    objects: &SessionObjects,
    fog: &FogSets,
    draw: &SessionDraw<'_>,
) -> Vec<MeshBatch> {
    let mut out = if draw.rivers {
        let river_fog = RiverFog::from_sets(
            fog,
            objects.hexes(),
            draw.land_reveal,
            draw.river_reveal_keys,
        );
        river_batches(&objects.rivers, &river_fog)
    } else {
        Vec::new()
    };
    if draw.styled_decor {
        out.extend(forest_batches(&objects.forests, Some(fog)));
        out.extend(desert_batches(&objects.desert, Some(fog)));
    }
    out.extend(map_object_batches(&objects.map_objects));
    out.extend(wonder_batches(&objects.wonders));
    out.extend(city_batches(&objects.cities));
    out.extend(city_outline_batches(&objects.cities));
    out.extend(unit_batches(&objects.units));
    out
}

/// [`FogOfWar`] of the terrain pass from the session [`FogSets`].
#[must_use]
pub fn fog_of_war_from_sets(fog: &FogSets, land_reveal: bool) -> FogOfWar {
    FogOfWar {
        active: fog.fog_on,
        visible: fog.visible.clone(),
        explored: fog.explored.clone(),
        land_reveal,
    }
}

/// Terrain part of `applyZoomLodDecor`: without `zoomFlags.styledDecor` the
/// mountain / hill solids and the coast instances are not drawn
/// (`scene.ts:3364-3396`). `batches` may be owned or shared
/// ([`super::draw::SharedBatch`]).
pub fn retain_terrain_at_zoom<B: Borrow<TerrainBatch>>(batches: &mut Vec<B>, styled_decor: bool) {
    if !styled_decor {
        batches.retain(|b| {
            let label = &b.borrow().label;
            !label.starts_with("solid:") && !label.starts_with("coast:")
        });
    }
}

/// Fogged terrain draw list plus the session map objects (see
/// [`render_session_world_fogged`]): applies the fog to `terrain` and
/// returns the batches, their stats and `showOceanBackdrop`.
#[must_use]
pub fn session_world_batches(
    terrain: &mut SessionTerrain,
    objects: &SessionObjects,
    fog: &FogSets,
    styled_decor: bool,
) -> (Vec<MeshBatch>, SessionMapStats, bool) {
    let fow = fog_of_war_from_sets(fog, false);
    terrain.scene.set_decor_hidden(&objects.decor_hidden);
    let show = apply_fog_of_war(&mut terrain.scene, &fow);
    let mut batches = fog_of_war_batches(&terrain.scene, &fow, show);
    retain_terrain_at_zoom(&mut batches, styled_decor);
    batches.extend(session_object_batches(objects, fog, styled_decor));
    batches.extend(session_sky_batches(terrain));
    let stats = SessionMapStats {
        hexes: terrain.data.hexes.len(),
        chunks: terrain.chunks.len(),
        batches: batches.len(),
        instances: batches.iter().map(|b| b.matrices.len()).sum(),
    };
    (batches, stats, show)
}

/// Sky clouds of the session map (`addRobloxSkyDecor`, `scene.ts:3075`,
/// see [`super::sky`]): placed over the map centre, `robloxLite` of the
/// terrain build; independent of the fog of war and of the zoom LOD.
#[must_use]
pub fn session_sky_batches(terrain: &SessionTerrain) -> Vec<MeshBatch> {
    sky_decor_batches(
        terrain.data.width,
        terrain.data.height,
        terrain.scene.roblox_lite,
    )
}

/// [`render_session_map_fogged`] plus the session map objects: the fogged
/// terrain draw list (with `styled_decor = false` the mountain / hill solids
/// and coast instances are dropped, `zoomLod.ts`, `scene.ts:3373-3392`), then
/// [`session_object_batches`]. Returns the frame, the stats over all batches
/// and `showOceanBackdrop`.
///
/// # Errors
///
/// As [`super::terrain::render_terrain`].
#[allow(clippy::too_many_arguments)]
pub fn render_session_world_fogged(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    terrain: &mut SessionTerrain,
    objects: &SessionObjects,
    fog: &FogSets,
    styled_decor: bool,
    camera: &PickCamera,
    backdrop_clear: [f64; 4],
) -> Result<(RgbaImage, SessionMapStats, bool), GpuError> {
    let (batches, stats, show) = session_world_batches(terrain, objects, fog, styled_decor);
    let image = render_batches(
        ctx,
        width,
        height,
        &batches,
        camera,
        &SceneLights::web_roblox(),
        world_clear(show, backdrop_clear),
    )?;
    Ok((image, stats, show))
}

/// [`render_session_world_fogged`] with frame effects (sun shadow, scene fog;
/// the scene fog is dropped while the ocean backdrop is hidden, web
/// `scene.fog = showOceanBackdrop ? sceneFog : null`, `scene.ts:3652`)
/// and a [`ShadowMapCache`] kept across frames by the caller
/// (R-CLAUDE-R3D-CIENIE-MGLA-C, web `shadowMap.autoUpdate = false`): the
/// shadow pass runs only when the casters / light changed (fog band, objects)
/// or the cache was marked; an unchanged map reuses the stored shadow map.
///
/// # Errors
///
/// As [`render_batches_cached`].
#[allow(clippy::too_many_arguments)]
pub fn render_session_world_cached(
    ctx: &GpuContext,
    width: u32,
    height: u32,
    terrain: &mut SessionTerrain,
    objects: &SessionObjects,
    fog: &FogSets,
    styled_decor: bool,
    camera: &PickCamera,
    backdrop_clear: [f64; 4],
    effects: &FrameEffects,
    cache: &mut ShadowMapCache,
) -> Result<(RgbaImage, SessionMapStats, bool), GpuError> {
    let (batches, stats, show) = session_world_batches(terrain, objects, fog, styled_decor);
    let image = render_batches_cached(
        ctx,
        width,
        height,
        &batches,
        camera,
        &SceneLights::web_roblox(),
        world_clear(show, backdrop_clear),
        &backdrop_scene_fog(effects, show),
        cache,
    )?;
    Ok((image, stats, show))
}

fn world_clear(show: bool, backdrop_clear: [f64; 4]) -> [f64; 4] {
    if show {
        backdrop_clear
    } else {
        fog_hidden_clear_color()
    }
}
