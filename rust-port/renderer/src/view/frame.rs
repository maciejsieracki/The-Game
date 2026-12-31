//! T1 `R-RUSTPORT-P4-371-T1-FRAME-ADAPTER` (#371): ONE entry point from the
//! render DTO pair (`MapViewDto` + `RenderLayersDto`) and the client UI state
//! ([`MapUiState`] + `isSiegeMapPanelOpen()`) to the CPU state of the map
//! renderer ([`MapScene`]).
//!
//! No game rules and no new conversion: every value goes through the existing
//! adapters of [`super`] (Q1–Q6, R6); this module only
//! - builds their inputs from one frame ([`FrameInputs::from_dto`]), and
//! - calls the renderers in the order of the pin refreshes
//!   ([`MapScene::apply`]).
//!
//! Three parts:
//! - [`MapStatic`]: what is fixed for one game (`GetRenderMap`, once): the
//!   validated static map, the [`OverlayMap`] of the overlays and the hex
//!   grids of `new CityRenderer(scene, map)` / `new WonderRenderer(scene,
//!   map)` / `new UnitRenderer(scene, map)`. The surroundings map
//!   ([`super::okolica_map`]) and the terrain data ([`super::terrain_data`])
//!   read `hex_state` (`covering_improvement`, `terraces`), i.e. the dynamic
//!   layers, so they are built per frame in [`FrameInputs`];
//! - [`FrameInputs`]: every adapter input of one `GetRenderFrame` result;
//! - [`MapScene`]: the renderer state (terrain prisms, cities, revolt sprites,
//!   wonders, unit tokens, siege markers, overlay groups) and
//!   [`MapScene::apply`].
//!
//! Order of [`MapScene::apply`], pin `07d2fbd72` (`gra/src/main.ts` unless
//! stated). The reference sequence is the full map refresh after a load
//! (`main.ts:46138-46156`). [`MapScene`] makes the calls of that sequence
//! that reach the renderers it owns (terrain prisms, cities + revolt, wonders,
//! unit tokens, siege markers, overlay groups); the calls listed under "Not
//! synced by [`MapScene`]" below are NOT made, although some have CPU ports:
//! 1. `syncWonderRender()` (`:46139`) = `wonderRenderer.sync(placedWonderSnapshot(),
//!    { ownerColorFn: civColorFn })` (`:4316`) → [`WonderInputs::sync`]
//!    (its `reapplyWonderHexDecorHides()`, `:4317`, in step 6, see below);
//! 2. `syncUnitsRender()` (`:46142`): `unitRenderer.setForceVisibleUnitId`,
//!    `setCityHexKeys(cities)`, `unitRenderer.sync(src, display, …)`
//!    (`:14550-14553`, `render/units.ts:6095-6263`) → [`super::sync_units`]
//!    after `set_city_hex_keys` and the resolvers of
//!    `wireUnitRendererRingStance` (`:10344-10386`: ring stance, owner colour,
//!    owner emblem) from `owners[]` ([`UnitOwners`]);
//! 3. `cityRenderer.sync(cities, _cityRenderOpts())` (`:46143`) with its revolt
//!    calls (`render/cities.ts:541-599`) → [`CityInputs::sync_with_revolt`];
//! 4. `refreshTradeRoutesOverlay()` (`:46150`, body `:15379-15397`) → the
//!    trade route group of [`OverlayLayers`];
//! 5. `refreshSiegeMarkers()` (`:46151`, body `:17492-17530`) →
//!    `siegeMarkerRenderer.sync(oblegane, positions, { getTopY: (q, r) =>
//!    unitRenderer.topYAt(q, r), … })` (`:17521-17527`);
//! 6. `refreshFog()` (`:46152`, body `:13475-13519`): `setFog` (`:13491`,
//!    fog branch; `:13506` `setFog(ALL_KEYS, ALL_KEYS)` without fog) →
//!    [`super::apply_terrain_fog`] (both branches through [`FogSets`], whose
//!    sets are all keys when `viewer.fog_active` is off);
//!    `syncWorkerFieldOverlayFog` (`:13498`, `:13510`) is already applied by
//!    [`super::worker_field_overlay`]; `syncUnitsRender(visibleUnitsList(vis))`
//!    (`:13502`, `:13511`) repeats step 2 with the same list (the DTO units are
//!    already the visible ones), so it is not repeated;
//!    `cityRenderer.applyFogVisibility(vis, fogOn, ME())` (`:13503`, `:13512`)
//!    → [`super::apply_city_fog`]; `wonderRenderer.applyFogVisibility(vis,
//!    fogOn)` (`:13504`, `:13513`) → [`super::apply_wonder_fog`];
//!    `refreshTerritoryBorderOverlay()` (`:13518`) → the territory group;
//! 7. `refreshMapOverlayToggles()` (`:46156`, body `:15459-15463`): territory
//!    border (`:15582-15616`) and worker fields (`:15432-15448`); the ranges
//!    (`refreshRangeOverlays`, `:15626-15647`), the surroundings
//!    (`syncOkolicaOverlay`, `:6644-6666`) and the mine layer
//!    (`refreshMineEligibleOverlay`, `:15555-15568`) are the other groups of
//!    [`OverlayLayers`] (data only, no cross-order effect);
//! 8. `syncPlayerUnitSelectionOnMap()` (`:7115-7135`, called last after a turn,
//!    `:43792`) and `refreshBuildHighlight()` (`:16351-16396`) →
//!    [`super::UnitOverlayInputs::apply`] (selection ring, ONE highlight layer
//!    of decision Q6-2, route), after the siege map panel gate
//!    [`super::UnitOverlayInputs::with_siege_map_panel_open`] (`:7120-7122`).
//!
//! Improvements, deposit overlays and neutral villages
//! (R-CLAUDE-R3D-D1-ULEPSZENIA-SESJA-OKNO-20261223): `rebuildResourceOverlays()`
//! and `syncLivestockAndPlacedMeshes()` (`:46140-46141`, between steps 1 and
//! 2), then `syncVillageMeshes()` (`:13489`) and the three fog calls
//! (`:13495-13497`, `:13507-13509` without fog) of step 6 →
//! [`MapObjectsSync::sync`], one call in step 6 (the groups read only the hex
//! values and the fog, never the units or cities). They need the game rules
//! the DTO does not carry ([`ExternalInputs`]): nothing is drawn until the
//! caller gives them with [`MapScene::set_map_object_rules`].
//!
//! Forest / jungle clumps, dunes and oases
//! (R-CLAUDE-R3D-D1-OKNO-DEKOR-CUDA-20261223): `reapplyCityHexDecorHides()`
//! (`:46138`), `reapplyWonderHexDecorHides()` (`:4317`, end of
//! `syncWonderRender`), the hides of `syncImprovementDecorForHex` (`:16877`;
//! all three = [`FrameInputs::decor_hidden`], collected with the forest cuts
//! in the one lasting set [`MapScene::decor_hidden`]),
//! `syncForestForUnits(unitForestHexKeys)` (`:14562`) and the `applyZoomLodDecor` of
//! `setFog` → [`DecorSync::sync`], one call in step 6. The zoom LOD
//! (`zoomFlags.styledDecor`) is applied by the draw list of the window.
//!
//! The order that changes the state: every `applyFogVisibility` comes AFTER
//! the `sync` of its renderer (a `sync` sets `group.visible` from `isVisible`
//! / builds new models visible, the fog call then overrides it,
//! `render/cities.ts:740-763`, `wonderRenderer.ts`), and the selection /
//! highlight calls come after the unit sync.
//!
//! The `setFog` options of the same `refreshFog` pass (`FogRevealDto`:
//! `revealAllLand`, `riverRevealKeys`, gaps L1/L2) come with the frame
//! (`RenderLayersDto::reveal`, R-RUSTPORT-P4-403A-FOG-REVEAL-FRAME-Q1) and go
//! through [`FogReveal::from_dto`] into [`FrameInputs::land_reveal`],
//! [`FrameInputs::river_reveal_keys`] and [`FrameInputs::river_fog_active`].
//! [`MapScene`] draws no river ribbons, so the two river fields are data for
//! the river consumer only (debt RIVER-SCENE).
//!
//! Not carried by `RenderLayersDto` (so not invented here):
//! - `dimmedUnitIds` is per unit in the DTO (`UnitViewDto::dimmed`).
//!
//! Not synced by [`MapScene`] (pin calls of the sequences above whose
//! renderers [`MapScene`] does not own; debt DŁUG-T1-NOT-SYNCED of the T1
//! report, for the client topic):
//! - `cityRenderer.syncStatChips(cities, _cityRenderOpts(sharedVis))`
//!   (`main.ts:14563`, end of `syncUnitsRender`) — CPU port
//!   `cities::sync::stat_chips` (`sync_stat_chips`);
//! - in `refreshFog`: `syncCampMeshes()` (`:13488`): the DTO has no field for
//!   barbarian camps.
//!
//! So the fields [`MapUiState::hover_stat_chip_city_id`] and
//! [`MapUiState::city_panel_view_city_id`] have no reader in [`MapScene`]
//! (they are read only by the stat chip sync above), and
//! [`MapUiState::is_city_panel_open`] is read in [`MapScene`] only by the
//! territory border gate of [`overlay_layers`] (`territoryBorderVisible ||
//! isCityPanelOpen()`), not as `hideStatChips`.

use std::collections::HashSet;

use civ_view_model as vm;

use super::cities::{apply_city_fog, apply_wonder_fog, CityAdapterError, CityInputs, WonderInputs};
use super::convert::{pick_hex, seed_i32, terrain};
use super::decor_hide::{solid_hidden_hexes, DecorHiddenHexes};
use super::fog::{FogReveal, FogRevealError, FogSets};
use super::overlays::{
    overlay_layers_cached, MapUiState, OverlayAdapterError, OverlayLayers, OverlayLayersInput,
    TerritoryBorderCache,
};
use super::terrain::{apply_terrain_fog, okolica_map, overlay_map, terrain_data, TerrainData};
use super::units::{sync_units, HighlightPriority, UnitOverlayInputs, UnitOwners};
use super::ViewAdapterError;
use crate::cities::revolt::RevoltRenderer;
use crate::decor::placement::sync::DecorSync;
use crate::decor::placement::ForestHexInput;
use crate::improvements::sync::{ExternalInputs, MapObjectsInput, MapObjectsSync};
use crate::map_units::MapUnitRenderer;
use crate::models::cities::renderer::CityRenderer;
use crate::models::improvements::Nakladka;
use crate::models::misc::siege::SiegeMarkerRenderer;
use crate::models::misc::OverlayMap;
use crate::models::unit_core::registry::NotYetPorted;
use crate::models::wonders::WonderRenderer;
use crate::pick::hex::HexCoord;
use crate::pick::terrain::Terrain;
use crate::pick::terrain::TerrainPickScene;
use crate::terrain::{build_terrain, MapDetailQuality, TerrainScene};

// ------------------------------------------------------------ errors

/// A frame the renderer cannot take. Every adapter error is passed on as is;
/// nothing is clamped, skipped or defaulted.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum FrameError {
    /// `MapViewDto` failed [`civ_view_model::validate_map`] (the adapters key
    /// maps by coordinate and rely on it).
    Map(vm::ViewError),
    /// `RenderLayersDto.contract_version` differs from
    /// [`civ_view_model::CONTRACT_VERSION`].
    ContractVersion {
        /// [`civ_view_model::CONTRACT_VERSION`].
        expected: u16,
        /// The frame's value.
        actual: u16,
    },
    /// Terrain / fog adapters (e.g. `hex_state` or `fog.state` not parallel to
    /// `map.hexes`).
    View(ViewAdapterError),
    /// Cities / wonders adapters.
    City(CityAdapterError),
    /// Overlay adapters.
    Overlay(OverlayAdapterError),
    /// [`MapUnitRenderer::sync`] (missing unit model builder).
    Units(NotYetPorted),
    /// [`FogReveal::from_dto`]: `reveal` contradicts the map or the fog of
    /// the same frame.
    Reveal(FogRevealError),
}

impl From<FogRevealError> for FrameError {
    fn from(e: FogRevealError) -> Self {
        Self::Reveal(e)
    }
}

impl From<ViewAdapterError> for FrameError {
    fn from(e: ViewAdapterError) -> Self {
        Self::View(e)
    }
}

impl From<CityAdapterError> for FrameError {
    fn from(e: CityAdapterError) -> Self {
        Self::City(e)
    }
}

impl From<OverlayAdapterError> for FrameError {
    fn from(e: OverlayAdapterError) -> Self {
        Self::Overlay(e)
    }
}

impl From<NotYetPorted> for FrameError {
    fn from(e: NotYetPorted) -> Self {
        Self::Units(e)
    }
}

impl std::fmt::Display for FrameError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Map(e) => write!(f, "map: {e}"),
            Self::ContractVersion { expected, actual } => {
                write!(f, "contractVersion {actual}, expected {expected}")
            }
            Self::View(e) => e.fmt(f),
            Self::City(e) => e.fmt(f),
            Self::Overlay(e) => e.fmt(f),
            Self::Units(e) => write!(f, "units: {e:?}"),
            Self::Reveal(e) => write!(f, "reveal: {e}"),
        }
    }
}

impl std::error::Error for FrameError {}

// ------------------------------------------------------------ static map

/// The parts of one game that do not change between frames (`GetRenderMap`,
/// once per session).
#[derive(Debug, Clone, PartialEq)]
pub struct MapStatic {
    map: vm::MapViewDto,
    overlay_map: OverlayMap,
}

impl MapStatic {
    /// Validates and keeps the static map.
    ///
    /// # Errors
    ///
    /// [`FrameError::Map`] when the map fails
    /// [`civ_view_model::validate_map`].
    pub fn from_dto(map: &vm::MapViewDto) -> Result<Self, FrameError> {
        vm::validate_map(map).map_err(FrameError::Map)?;
        Ok(Self {
            map: map.clone(),
            overlay_map: overlay_map(map),
        })
    }

    /// The static map.
    #[must_use]
    pub const fn map(&self) -> &vm::MapViewDto {
        &self.map
    }

    /// [`super::overlay_map`] of the map.
    #[must_use]
    pub const fn overlay_map(&self) -> &OverlayMap {
        &self.overlay_map
    }

    fn hex_grid(&self) -> impl Iterator<Item = (HexCoord, Terrain)> + '_ {
        self.map
            .hexes
            .iter()
            .map(|h| (pick_hex(h.coord), terrain(h.teren_bazowy)))
    }

    /// `new CityRenderer(scene, map)` ([`super::city_renderer`]).
    #[must_use]
    pub fn city_renderer(&self) -> CityRenderer {
        super::city_renderer(&self.map)
    }

    /// `new WonderRenderer(scene, map)` ([`super::wonder_renderer`]).
    #[must_use]
    pub fn wonder_renderer(&self) -> WonderRenderer {
        super::wonder_renderer(&self.map)
    }

    /// `new UnitRenderer(scene, map)` (`render/units.ts:5864-5867`).
    #[must_use]
    pub fn unit_renderer(&self) -> MapUnitRenderer {
        MapUnitRenderer::new(self.hex_grid())
    }
}

// ------------------------------------------------------------ frame inputs

/// `setFog(…)` called without options (`opts?.landReveal ?? false`,
/// `opts?.riverRevealKeys ?? null`, `scene.ts:3531-3532`): the reading of a
/// frame with `reveal = None`.
const NO_SET_FOG_OPTIONS: vm::map::FogRevealDto = vm::map::FogRevealDto {
    reveal_all_land: false,
    river_reveal_keys: None,
};

/// Every adapter input of one frame (`GetRenderFrame` result + UI state).
#[derive(Debug, Clone, PartialEq)]
pub struct FrameInputs {
    /// `viewer` (`ME()`, fog flag).
    pub viewer: vm::ViewerDto,
    /// `turn`.
    pub turn: u32,
    /// [`super::terrain_data`] of `map` + `hex_state`.
    pub terrain: TerrainData,
    /// [`FogSets::from_dto`] of `fog` with `viewer.fog_active`.
    pub fog: FogSets,
    /// `landReveal` of `setFog` (`main.ts:13491-13494`, `scene.ts:3532`):
    /// [`FogReveal::land_reveal`] of `reveal` (`false` without options).
    pub land_reveal: bool,
    /// `lastRiverRevealKeys` (`scene.ts:3531`): [`FogReveal::river_reveal_keys`]
    /// of `reveal` — the `"q,r"` keys of the start circle while the viewer
    /// awaits the first city (`startRevealKeysForRiverFog`,
    /// `main.ts:13074-13080`), else `None` (`null`). Data only: [`MapScene`]
    /// has no river ribbons (debt RIVER-SCENE); the reader is
    /// `decor::river_lod::merged_river_visible_in_fog` (`reveal`).
    pub river_reveal_keys: Option<HashSet<String>>,
    /// `lastAnyHidden = anyHiddenFinal && !landReveal` (`scene.ts:3629`,
    /// `:3654`): [`FogReveal::river_fog_active`] — the `fog_active` argument
    /// of `decor::river_lod::merged_river_visible_in_fog`. Data only, as
    /// [`Self::river_reveal_keys`].
    pub river_fog_active: bool,
    /// [`CityInputs::from_dto`] of `owners` + `cities`.
    pub cities: CityInputs,
    /// [`WonderInputs::from_dto`] of `owners` + `wonders`.
    pub wonders: WonderInputs,
    /// [`overlay_layers`] under the UI state; `units` already passed through
    /// [`super::UnitOverlayInputs::with_siege_map_panel_open`].
    pub overlays: OverlayLayers,
    /// `units[]` of [`super::sync_units`].
    pub units: Vec<vm::UnitViewDto>,
    /// `owners[]` as the resolvers of the unit renderer.
    pub unit_owners: UnitOwners,
    /// `stacks` of [`super::sync_units`].
    pub stacks: vm::StackViewDto,
    /// `setCityHexKeys(new Set(cities.map(c => keyOf(c.q, c.r))))`
    /// (`main.ts:14551`).
    pub city_hexes: HashSet<HexCoord>,
    /// Hexes the state of this frame hides ([`solid_hidden_hexes`] of cities,
    /// placed wonders and improvements); what is hidden in the running scene
    /// is [`MapScene::decor_hidden`].
    pub decor_hidden: HashSet<HexCoord>,
    /// The UI state the frame was built with.
    pub ui: MapUiState,
    /// `isSiegeMapPanelOpen()` the frame was built with.
    pub siege_map_panel_open: bool,
    /// [`MapObjectsInput::from_dto`]: improvements, deposits and villages.
    pub map_objects: MapObjectsInput,
    /// Hexes with `HexDynDto.covering_improvement`
    /// (`hexHasCoveringTerrainImprovement`).
    pub covering_improvement: HashSet<HexCoord>,
}

impl FrameInputs {
    /// Builds every input of the frame. The contract version is checked
    /// first; then the adapters run and their first error is returned.
    ///
    /// # Errors
    ///
    /// - [`FrameError::ContractVersion`] for `contract_version !=
    ///   CONTRACT_VERSION`;
    /// - [`FrameError::View`] for `hex_state` / `fog.state` not parallel to
    ///   `map.hexes` (and other conversion errors);
    /// - [`FrameError::City`], [`FrameError::Overlay`] from the adapters;
    /// - [`FrameError::Reveal`] from [`FogReveal::from_dto`].
    pub fn from_dto(
        map: &MapStatic,
        layers: &vm::RenderLayersDto,
        ui: &MapUiState,
        siege_map_panel_open: bool,
    ) -> Result<Self, FrameError> {
        Self::from_dto_with_priority(
            map,
            layers,
            ui,
            siege_map_panel_open,
            HighlightPriority::Build,
        )
    }

    /// As [`Self::from_dto`], with the unit highlight layer chosen by
    /// `priority` (decision D-371-5b, [`super::units`]: the last writer of
    /// the single `setHighlight` layer, kept by the client). The selection
    /// ring and the route do not depend on it.
    ///
    /// # Errors
    ///
    /// As [`Self::from_dto`].
    pub fn from_dto_with_priority(
        map: &MapStatic,
        layers: &vm::RenderLayersDto,
        ui: &MapUiState,
        siege_map_panel_open: bool,
        priority: HighlightPriority,
    ) -> Result<Self, FrameError> {
        Self::from_dto_cached(
            map,
            layers,
            ui,
            siege_map_panel_open,
            priority,
            &mut TerritoryBorderCache::default(),
        )
    }

    /// As [`Self::from_dto_with_priority`], with the territory border group
    /// taken from `territory_cache` (the web signature cache of
    /// `refreshTerritoryBorderOverlay`, `main.ts:15602-15615`): the mesh is
    /// rebuilt only when the hex sets per owner or their colours change. The
    /// caller keeps one cache per session.
    ///
    /// # Errors
    ///
    /// As [`Self::from_dto`].
    pub fn from_dto_cached(
        map: &MapStatic,
        layers: &vm::RenderLayersDto,
        ui: &MapUiState,
        siege_map_panel_open: bool,
        priority: HighlightPriority,
        territory_cache: &mut TerritoryBorderCache,
    ) -> Result<Self, FrameError> {
        if layers.contract_version != vm::CONTRACT_VERSION {
            return Err(FrameError::ContractVersion {
                expected: vm::CONTRACT_VERSION,
                actual: layers.contract_version,
            });
        }
        let m = &map.map;
        let terrain = terrain_data(m, &layers.hex_state)?;
        let fog = FogSets::from_dto(m, &layers.fog, layers.viewer.fog_active)?;
        // `setFog(vis, exploredForRender, opts)` (`main.ts:13489-13494`); no
        // options = `setFog(ALL_KEYS, ALL_KEYS)` (`:13506`): `landReveal =
        // false`, `riverRevealKeys = null` (`scene.ts:3531-3532`).
        let reveal = FogReveal::from_dto(
            m,
            &fog,
            layers.reveal.as_ref().unwrap_or(&NO_SET_FOG_OPTIONS),
        )?;
        let river_fog_active = reveal.river_fog_active(&fog);
        let okolica = okolica_map(m, &layers.hex_state)?;
        let map_objects = MapObjectsInput::from_dto(m, &layers.hex_state)?;
        let covering_improvement = m
            .hexes
            .iter()
            .zip(&layers.hex_state)
            .filter(|(_, d)| d.covering_improvement)
            .map(|(h, _)| pick_hex(h.coord))
            .collect();
        let cities = CityInputs::from_dto(&layers.owners, &layers.cities)?;
        let wonders = WonderInputs::from_dto(&layers.owners, &layers.wonders)?;
        let mut overlays = overlay_layers_cached(
            &OverlayLayersInput {
                map: &okolica,
                viewer: &layers.viewer,
                owners: &layers.owners,
                territory: &layers.territory,
                overlays: &layers.overlays,
                sieges: &layers.sieges,
                fog: &fog,
            },
            ui,
            territory_cache,
        )?;
        overlays.units = UnitOverlayInputs::from_overlays_with_priority(&layers.overlays, priority)
            .with_siege_map_panel_open(siege_map_panel_open);
        let city_hexes: HashSet<HexCoord> = layers.cities.iter().map(|c| pick_hex(c.hex)).collect();
        let wonder_hexes = layers.wonders.iter().map(|w| pick_hex(w.hex));
        let decor_hidden = solid_hidden_hexes(
            m,
            &layers.hex_state,
            city_hexes.iter().copied().chain(wonder_hexes),
        )?;
        Ok(Self {
            viewer: layers.viewer,
            turn: layers.turn,
            terrain,
            fog,
            land_reveal: reveal.land_reveal,
            river_reveal_keys: reveal.river_reveal_keys,
            river_fog_active,
            cities,
            wonders,
            overlays,
            units: layers.units.clone(),
            unit_owners: UnitOwners::from_dto(&layers.owners, &layers.units)?,
            stacks: layers.stacks.clone(),
            city_hexes,
            decor_hidden,
            ui: *ui,
            siege_map_panel_open,
            map_objects,
            covering_improvement,
        })
    }
}

// ------------------------------------------------------------ scene

/// The CPU state of the strategic map renderer, fed only through
/// [`MapScene::apply`].
#[derive(Debug)]
pub struct MapScene {
    terrain: TerrainScene,
    show_ocean_backdrop: bool,
    /// Fog of the last applied frame and its `landReveal` (the solids,
    /// coast and backdrop of the draw list follow it, `applyTerrainFog`).
    last_fog: Option<(FogSets, bool)>,
    /// `lastRiverRevealKeys` of the last applied frame (`scene.ts:3531`,
    /// R-CLAUDE-R3D-RZEKI-OKNO-LOD): read by the river ribbons only.
    last_river_reveal_keys: Option<HashSet<String>>,
    cities: CityRenderer,
    revolt: RevoltRenderer,
    wonders: WonderRenderer,
    units: MapUnitRenderer,
    sieges: SiegeMarkerRenderer,
    overlays: Option<OverlayLayers>,
    /// `decorHiddenHexKeys` of this scene.
    decor_hidden: DecorHiddenHexes,
    /// Forest / jungle clumps, dunes and oases.
    decor: DecorSync,
    /// Improvement meshes, deposit overlays and villages.
    map_objects: MapObjectsSync,
    /// Game rules of the map objects; `None` until the caller gives them.
    map_object_rules: Option<ExternalInputs>,
    /// Map object inputs of the last applied frame.
    map_objects_input: Option<MapObjectsInput>,
    /// `covering_improvement` hexes of the last applied frame.
    covering_improvement: HashSet<HexCoord>,
    /// Number of [`Self::apply`] calls (cache key of derived data such as
    /// [`Self::terrain_pick_scene`]).
    applied: u64,
    /// See [`Self::terrain_revision`].
    terrain_revision: u64,
}

/// Whether `a` and `b` show every hex of one map alike. The visible hexes and
/// `prism_hidden` give the state of each hex; the other sets of [`FogSets`]
/// hold the same states under other keys ([`FogSets::from_dto`]).
fn same_fog_state(a: &FogSets, b: &FogSets) -> bool {
    a.fog_on == b.fog_on
        && a.prism_hidden == b.prism_hidden
        && a.explored.len() == b.explored.len()
        && a.visible == b.visible
}

impl MapScene {
    /// `buildScene(map, …)` + the renderer constructors: the terrain is built
    /// ONCE from the terrain data of `first` (the pin builds the scene once
    /// per game, `main.ts:2173`, `:44769`; `terraces` are read only there,
    /// `scene.ts:2465-2470`). Nothing is synced yet: call [`Self::apply`].
    #[must_use]
    pub fn new(map: &MapStatic, first: &FrameInputs, detail: MapDetailQuality) -> Self {
        Self {
            terrain: build_terrain(&first.terrain.input(detail)),
            show_ocean_backdrop: true,
            last_fog: None,
            last_river_reveal_keys: None,
            cities: map.city_renderer(),
            revolt: RevoltRenderer::new(),
            wonders: map.wonder_renderer(),
            units: map.unit_renderer(),
            sieges: SiegeMarkerRenderer::default(),
            overlays: None,
            decor_hidden: DecorHiddenHexes::default(),
            decor: DecorSync::new(seed_i32(map.map.seed), map.map.height, map.hex_grid()),
            map_objects: MapObjectsSync::default(),
            map_object_rules: None,
            map_objects_input: None,
            covering_improvement: HashSet::new(),
            applied: 0,
            terrain_revision: 0,
        }
    }

    /// Synchronises the renderer state with one frame, in the pin order of
    /// the module header (steps 1–8). Applying the same frame again leaves the
    /// state unchanged (the pin calls `refreshFog()` from many places).
    ///
    /// # Errors
    ///
    /// [`FrameError::Units`] from [`MapUnitRenderer::sync`] (missing model
    /// builder); [`FrameError::City`] when `viewer.owner_id` does not fit the
    /// renderer's `i32` (city fog). The state may be partially updated then.
    pub fn apply(&mut self, f: &FrameInputs) -> Result<(), FrameError> {
        self.applied += 1;
        // 1. syncWonderRender (`main.ts:46139`, `:4316`).
        f.wonders.sync(&mut self.wonders);
        // 2. syncUnitsRender (`:46142`, `:14550-14553`).
        self.units.set_city_hex_keys(f.city_hexes.clone());
        f.unit_owners.apply(&mut self.units);
        sync_units(&mut self.units, &f.units, &f.stacks, &f.ui)?;
        // 3. cityRenderer.sync + revolt (`:46143`, `render/cities.ts:541-599`).
        f.cities
            .sync_with_revolt(&mut self.cities, &mut self.revolt);
        // hideDecorAtHex on city, placed wonder, improvement and cut forest
        // hexes ([`super::decor_hide`]): solids / coast here, forest and
        // desert in `sync_decor`, both from the one set of this scene.
        let las = f.map_objects.hexes.iter();
        let las = las.filter(|h| h.nakladka == Nakladka::Las);
        if self
            .decor_hidden
            .advance(&f.decor_hidden, las.map(|h| h.coord))
        {
            self.terrain.set_decor_hidden(&self.decor_hidden);
            self.terrain_revision += 1;
        }
        // 5. refreshSiegeMarkers (`:46151`, `:17521-17527`), getTopY =
        //    unitRenderer.topYAt(q, r) (`:17522`).
        let s = &f.overlays.sieges;
        let units = &self.units;
        #[allow(clippy::cast_possible_truncation)]
        let top_y = move |q: f64, r: f64| units.top_y_at(HexCoord::new(q as i32, r as i32));
        self.sieges.sync(&s.ids, &s.positions, &top_y, &s.options);
        // 6. refreshFog (`:46152`, `:13475-13519`).
        self.show_ocean_backdrop = apply_terrain_fog(&mut self.terrain, &f.fog, f.land_reveal);
        let same_fog = self
            .last_fog
            .as_ref()
            .is_some_and(|(fog, reveal)| *reveal == f.land_reveal && same_fog_state(fog, &f.fog));
        if !same_fog || self.last_river_reveal_keys != f.river_reveal_keys {
            self.last_fog = Some((f.fog.clone(), f.land_reveal));
            self.last_river_reveal_keys.clone_from(&f.river_reveal_keys);
            self.terrain_revision += 1;
        }
        if self.map_objects_input.as_ref() != Some(&f.map_objects) {
            self.map_objects_input = Some(f.map_objects.clone());
        }
        self.covering_improvement
            .clone_from(&f.covering_improvement);
        self.sync_map_objects();
        self.sync_decor(f);
        apply_city_fog(&mut self.cities, &f.fog, &f.viewer)?;
        apply_wonder_fog(&mut self.wonders, &f.fog);
        // 4./6./7. trade routes, territory, worker fields, ranges,
        //    surroundings, mine layer: the groups of the frame.
        self.overlays = Some(f.overlays.clone());
        // 8. syncPlayerUnitSelectionOnMap (`:7115-7135`) + refreshBuildHighlight
        //    (`:16351-16396`).
        f.overlays.units.apply(&mut self.units);
        Ok(())
    }

    /// Forest and desert decor of the frame `f`, hidden on
    /// [`Self::decor_hidden`] (the set of the terrain solids).
    fn sync_decor(&mut self, f: &FrameInputs) {
        // `unitForestHexKeys` (`main.ts:14554-14562`): the stack
        // representatives and the forced-visible unit.
        let shown: HashSet<vm::UnitId> = f
            .stacks
            .visible_ids
            .iter()
            .copied()
            .chain(f.ui.force_visible_unit_id)
            .collect();
        self.decor.sync(
            f.map_objects.hexes.iter().map(|h| ForestHexInput {
                coord: h.coord,
                terrain: h.terrain,
                las: h.nakladka == Nakladka::Las,
            }),
            &self.decor_hidden,
            f.units
                .iter()
                .filter(|u| shown.contains(&u.id))
                .map(|u| pick_hex(u.hex)),
            &f.fog,
        );
    }

    /// `decorHiddenHexKeys` of this scene: the hides of every frame since
    /// [`Self::new`], for solids, coast, forest and desert alike.
    #[must_use]
    pub const fn decor_hidden(&self) -> &DecorHiddenHexes {
        &self.decor_hidden
    }

    /// Forest / jungle clumps, dunes and oases.
    #[must_use]
    pub const fn decor(&self) -> &DecorSync {
        &self.decor
    }

    /// The map object groups of the last frame under the current rules.
    fn sync_map_objects(&mut self) {
        if let (Some(rules), Some(input), Some((fog, _))) = (
            &self.map_object_rules,
            &self.map_objects_input,
            &self.last_fog,
        ) {
            self.map_objects.sync(input, rules, fog);
        }
    }

    /// The game rules of the improvements, deposits and villages that the
    /// frame does not carry ([`ExternalInputs`], gaps G1-G4 and G6 of
    /// [`crate::improvements::sync`]). Without them no map object is drawn;
    /// a change is applied to the last frame at once. Equal rules do nothing.
    pub fn set_map_object_rules(&mut self, rules: ExternalInputs) {
        if self.map_object_rules.as_ref() == Some(&rules) {
            return;
        }
        self.map_object_rules = Some(rules);
        self.sync_map_objects();
    }

    /// The rules of the last [`Self::set_map_object_rules`].
    #[must_use]
    pub const fn map_object_rules(&self) -> Option<&ExternalInputs> {
        self.map_object_rules.as_ref()
    }

    /// Improvement meshes, deposit overlays and villages.
    #[must_use]
    pub const fn map_objects(&self) -> &MapObjectsSync {
        &self.map_objects
    }

    /// Map object inputs (`HexDynDto` values per hex) of the last frame.
    #[must_use]
    pub const fn map_objects_input(&self) -> Option<&MapObjectsInput> {
        self.map_objects_input.as_ref()
    }

    /// Hexes with `HexDynDto.covering_improvement` in the last frame.
    #[must_use]
    pub const fn covering_improvement(&self) -> &HashSet<HexCoord> {
        &self.covering_improvement
    }

    /// How many frames [`Self::apply`] has applied (also counts a failed
    /// apply, which may have changed part of the state).
    #[must_use]
    pub const fn applied_frames(&self) -> u64 {
        self.applied
    }

    /// Grows with every [`Self::apply`] that changed the fog, the river reveal
    /// keys or the hidden decor: while it stands, terrain and rivers are drawn
    /// as before.
    #[must_use]
    pub const fn terrain_revision(&self) -> u64 {
        self.terrain_revision
    }

    /// The terrain prisms (`setFog` state).
    #[must_use]
    pub const fn terrain(&self) -> &TerrainScene {
        &self.terrain
    }

    /// Fog sets and `landReveal` of the last [`Self::apply`] (`None` before
    /// the first frame).
    #[must_use]
    pub fn last_fog(&self) -> Option<(&FogSets, bool)> {
        self.last_fog.as_ref().map(|(f, r)| (f, *r))
    }

    /// `lastRiverRevealKeys` of the last [`Self::apply`] (`opts.riverRevealKeys`
    /// of `setFog`, `scene.ts:3531`; `None` without options or before a frame).
    #[must_use]
    pub const fn last_river_reveal_keys(&self) -> Option<&HashSet<String>> {
        self.last_river_reveal_keys.as_ref()
    }

    /// `showOceanBackdrop` returned by the last `setFog`.
    #[must_use]
    pub const fn show_ocean_backdrop(&self) -> bool {
        self.show_ocean_backdrop
    }

    /// The city models and outlines.
    #[must_use]
    pub const fn cities(&self) -> &CityRenderer {
        &self.cities
    }

    /// The revolt sprites.
    #[must_use]
    pub const fn revolt(&self) -> &RevoltRenderer {
        &self.revolt
    }

    /// The wonder models.
    #[must_use]
    pub const fn wonders(&self) -> &WonderRenderer {
        &self.wonders
    }

    /// The unit tokens, highlight, selection ring and route.
    #[must_use]
    pub const fn units(&self) -> &MapUnitRenderer {
        &self.units
    }

    /// The unit renderer, for the resolvers [`MapScene`] does not set
    /// (`setRingStanceResolver`, `setOwnerColorFn`, `setOwnerEmblemResolver`,
    /// `main.ts:10344-10384`).
    pub fn units_mut(&mut self) -> &mut MapUnitRenderer {
        &mut self.units
    }

    /// The siege markers.
    #[must_use]
    pub const fn sieges(&self) -> &SiegeMarkerRenderer {
        &self.sieges
    }

    /// The terrain pick list of this scene (`terrainPickMeshes`,
    /// `scene.ts:3682-3695`, pin `07d2fbd72`) built from the **render**
    /// layers, so the pick sees exactly the drawn geometry: the prism layers
    /// with their `setFog` matrices (hidden hexes and the roblox ocean hide
    /// carry `ZERO_MATRIX`), then the mountain and hill solid variants, whose
    /// instances hidden by `applyTerrainFog` (brightness 0) get
    /// `ZERO_MATRIX` too. `solids_visible` is `zoomFlags.styledDecor`
    /// (`mesh.visible` of the solids). `topYAt` = [`MapUnitRenderer::top_y_at`]
    /// of every prism hex. Instances resolve to their hex
    /// (`resolveTerrainPick`, `scene.ts:3092`).
    ///
    /// `hideDecorAtHex` on city / wonder / improvement hexes is in the render layers
    /// ([`TerrainScene::set_decor_hidden`] in [`Self::apply`]), so those
    /// solids carry `ZERO_MATRIX` here and the ray falls to the prism, as in
    /// the web (`terrainPickMeshes` share the zeroed instance matrices).
    #[must_use]
    pub fn terrain_pick_scene(&self, solids_visible: bool) -> TerrainPickScene {
        use crate::decor::relief::{gora_geometria, wzgorze_geometria};
        use crate::pick::raycast::{InstancedPickMesh, Side, TriGeometry};
        use crate::pick::terrain::{zero_matrix, TerrainMeshKind};
        use std::collections::HashMap;

        let hidden = |h: &HexCoord| match &self.last_fog {
            Some((f, _)) => f.fog_on && !f.visible.contains(h) && !f.explored.contains(h),
            None => false,
        };
        let terrain = &self.terrain;
        let mut meshes = Vec::new();
        let mut kinds = Vec::new();
        let mut top_y = HashMap::new();
        for (t, layer) in &terrain.prisms {
            for h in &layer.hexes {
                top_y.insert(*h, self.units.top_y_at(*h));
            }
            meshes.push(InstancedPickMesh {
                geometry: TriGeometry::new(
                    layer.geometry.positions.clone(),
                    layer.geometry.indices.clone(),
                ),
                side: Side::Front,
                visible: true,
                matrices: layer.matrices.clone(),
                hexes: layer.hexes.iter().copied().map(Some).collect(),
            });
            kinds.push(TerrainMeshKind::Prism(*t));
        }
        let zero = zero_matrix();
        for (is_gora, layers) in [(true, &terrain.gora), (false, &terrain.wzgorze)] {
            for l in layers {
                #[allow(clippy::cast_possible_truncation, clippy::cast_possible_wrap)]
                let v = l.variant as i32;
                let g = if is_gora {
                    gora_geometria(v)
                } else {
                    wzgorze_geometria(v)
                };
                meshes.push(InstancedPickMesh {
                    geometry: TriGeometry::new(g.mesh.positions.clone(), g.mesh.indices.clone()),
                    side: Side::Front,
                    visible: solids_visible,
                    matrices: l
                        .matrices
                        .iter()
                        .zip(&l.hexes)
                        .map(|(m, h)| if hidden(h) { zero } else { *m })
                        .collect(),
                    hexes: l.hexes.iter().copied().map(Some).collect(),
                });
                kinds.push(if is_gora {
                    TerrainMeshKind::Gora(l.variant)
                } else {
                    TerrainMeshKind::Wzgorze(l.variant)
                });
            }
        }
        TerrainPickScene::from_parts(meshes, kinds, top_y)
    }

    /// The overlay groups of the last applied frame (`None` before the first).
    #[must_use]
    pub const fn overlays(&self) -> Option<&OverlayLayers> {
        self.overlays.as_ref()
    }
}
