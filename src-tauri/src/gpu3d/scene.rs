//! State -> scene: the engine session as the CPU renderer scene and the
//! draw batches of the GPU layer.
//!
//! The scene comes from the production `RenderClient` (the same adapter the
//! 2D/IPC path uses: `GetRenderMap` once per session, `GetRenderFrame` per
//! state change), so the 3D window shows exactly what the engine state says:
//! terrain prisms, river ribbons (under the fog of war and `riverRevealKeys`
//! of the frame, gated by `zoomFlags.rivers`, R-CLAUDE-R3D-RZEKI-OKNO-LOD),
//! unit tokens, city models and city outlines, the unit stat plates
//! (`unitStatPlate.ts`, R-CLAUDE-R3D-ETYKIETY-HUD) and the city badges
//! (`cityMapStatChip.ts` sprites, billboarded for the frame camera, badge
//! zoom LOD `setBadgeZoomLod`, hidden with the fog-hidden city group),
//! improvements, deposits and neutral villages
//! (R-CLAUDE-R3D-D1-ULEPSZENIA-SESJA-OKNO-20261223), forest / jungle clumps,
//! dunes, oases and wonders (R-CLAUDE-R3D-D1-OKNO-DEKOR-CUDA-20261223).
//!
//! The graphics quality settings of the session (`renderQuality`,
//! `mapDetailQuality`, web `main.ts:37473-37475`) are applied like the web
//! `resolveRenderPreset` (R-CLAUDE-R3D-JAKOSC-PRESETY-20261222, see
//! `civ_renderer::gpu::quality`): sun shadows, the `robloxLite` terrain and
//! clouds, the roblox scene fog. A settings change seen on a state refresh
//! switches the effects of the next frame without reloading the session.

use std::collections::{HashMap, HashSet};
use std::sync::{Arc, Mutex};

use civ_client::{MapScene, RenderClient};
use civ_engine::domain::auto_improvements::relief_preserving::preserves_hill_relief;
use civ_engine::domain::improvement_build::is_inca_civ;
use civ_engine::domain::improvements::{hex_suppresses_deposit_overlay, HexLike};
use civ_engine::domain::mapgen::params::{visible_zloze, DepositEraHex};
use civ_engine::domain::playable::PlayableState;
use civ_engine::domain::start_position::Overlay;
use civ_engine::domain::turn_war_epoch::{empire_epoch_for_owner, game_start_era, owner_era_facts};
use civ_engine::domain::types::PositionDto;
use civ_renderer::camera::CameraController;
use civ_renderer::cities::overlay::badge_assets::BundledBadgeAssets;
use civ_renderer::cities::overlay::CanvasTexture;
use civ_renderer::cities::revolt::RevoltCityInput;
use civ_renderer::cities::CityStatChips;
use civ_renderer::core::map_style::{quality_from_web_id, QualityTier, DEFAULT_MAP_RENDER_OPTIONS};
use civ_renderer::core::zoom_lod::{
    normalized_zoom_t, resolve_zoom_lod_level, zoom_lod_flags, ZoomLodFlags,
};
use civ_renderer::gpu::draw::{render_batches_with, render_batches_with_target};
use civ_renderer::gpu::sprites::{export_sprites, route_label_sprites_with, GlyphTextures};
use civ_renderer::gpu::{
    city_badge_sprites, map_scene_background, retain_terrain_at_zoom, share, small_part_cutoff,
    wgpu, BatchTexture, BillboardCache, DecorBatchCache, FrameEffects, GpuContext, MapListCache,
    MapObjectBatchCache, MapOverlayCache, MapOverlays, QualityEffects, RgbaImage, SceneLights,
    SharedBatch, SiegeBatchCache, WonderBatchCache,
};
use civ_renderer::improvements::sync::build::ulepszenie_web;
use civ_renderer::improvements::sync::{
    merged_improvement_layers, ExternalInputs, MapObjectsInput,
};
use civ_renderer::models::misc::siege::{SiegeMarkerRenderer, SiegeMarkerSyncOptions};
use civ_renderer::pick::accel::{ray_to_hex_indexed, TerrainPickIndex};
use civ_renderer::pick::camera::{far_clip_roblox, PickCamera, FOV_DEG};
use civ_renderer::pick::hex::{ClientRect, HexCoord};
use civ_renderer::pick::terrain::TerrainPickScene;
use civ_renderer::rivers::{RiverRibbons, DEFAULT_RIVER_RENDER_STAGE};
use civ_renderer::session_map::rivers::river_ribbons_of_view;
use civ_renderer::view::{FogSets, MapUiState};

use super::build_ghost::BuildView;
use super::map_ui::{BuildMode, MapUi};
use super::march_audio::UnitsSeen;
use super::siege_labels::{SiegeLabels, Viewport};
use super::sign_list::SignList;
use crate::bridge::{CivEngineAdapter, EngineBridge};

#[cfg(test)]
use super::map_ui_tests::EditedSource as Source;
#[cfg(not(test))]
use crate::EngineBridgeRenderSource as Source;

/// Background of the window before the session scene exists (solid frame);
/// a built scene clears to `map_scene_background` (web `palette.deepOcean` /
/// `FOG_HIDDEN_COLOR`, `scene.ts:3649-3651`).
pub const CLEAR_COLOR: [f64; 4] = [0.035, 0.06, 0.11, 1.0];

type SharedEngine = Arc<Mutex<EngineBridge<CivEngineAdapter>>>;

/// The renderer scene of one engine session.
pub struct SessionScene {
    engine: SharedEngine,
    client: RenderClient<Source>,
    generation: u64,
    /// Quality settings of the session resolved for its map.
    quality: QualityEffects,
    /// Clouds of `addRobloxSkyDecor(..., robloxLite)` for `quality`.
    sky: Vec<SharedBatch>,
    /// `zoomLodFlags(level, true).shadows` of the current camera: the zoom
    /// level allows shadows (level 0); the preset decides the rest.
    zoom_shadows: bool,
    /// `zoomFlags.pixelRatioMul` of the current camera (`zoomLod.ts`),
    /// used by [`Self::pixel_ratio`] (`applyZoomGpuSettings`).
    zoom_pixel_ratio_mul: f64,
    /// `zoomFlags.styledDecor` of the current camera: the mountain / hill
    /// solids and the coast of [`Self::world_batches`] and of the terrain
    /// pick ([`Self::pick_hex`]).
    zoom_styled_decor: bool,
    map_size: (u32, u32),
    /// River ribbons of the static map (built once, `buildScene`).
    rivers: RiverRibbons,
    /// Every map hex (`lastAnyHidden` of the river fog).
    hexes: Vec<HexCoord>,
    /// City badges (`statSprites`, `badgeLodLevel`).
    chips: CityStatChips,
    /// Painted badge canvases per `cityMapBadgeKey` (`statTexCache`).
    badge_textures: HashMap<String, CanvasTexture>,
    /// The badge under the cursor (`statChipHoverCityId`, `main.ts:2938`).
    hover_badge: Option<civ_view_model::CityId>,
    /// Test edit of the badge DTOs (the engine reports no production yet).
    #[cfg(test)]
    pub(crate) test_badge: Option<fn(&mut civ_view_model::CityBadgeDto)>,
    /// The start hex the web camera focuses on a new game
    /// (`beginOnboardingFoundCity`, `main.ts:16419-16422`), `None` once the
    /// seat owns a city.
    start_focus: Option<(i32, i32)>,
    /// Terrain pick list of the drawn terrain and its grid
    /// (R-CLAUDE-R3D-PICK-TEREN), keyed by the fog of the last frame.
    pick: Mutex<PickCache>,
    /// Siege marker batches, rebuilt only when the sieges change.
    siege_cache: Mutex<SiegeBatchCache>,
    /// `isAnimating` of the player move glide: the range and the route are
    /// not drawn (`startAnimatedMove`, `main.ts:31425-31428`).
    gliding: bool,
    /// Order state of the last frame ([`session_order`]); a change clears
    /// the hover.
    order: SessionOrder,
    /// `hoverKey` left behind by a cancelled march: the web clears the route
    /// but keeps the key (`main.ts:31071-31073`), so this hex draws no route
    /// until the cursor leaves it (`k === hoverKey`, `:32318`).
    spent_hover: Option<HexCoord>,
    /// Improvement, deposit and village batches, exported only when the
    /// groups change.
    map_object_cache: Mutex<MapObjectBatchCache>,
    /// Forest / jungle, dune and oasis batches.
    decor_cache: Mutex<DecorBatchCache>,
    /// Wonder batches.
    wonder_cache: Mutex<WonderBatchCache>,
    /// Trade routes, ranges, city surroundings and worker fields.
    overlay_cache: Mutex<MapOverlayCache>,
    /// Terrain, rivers, borders, units and cities
    /// (R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224).
    lists: Mutex<MapListCache>,
    /// Veteran / commander stars, badges, medallions and general bands.
    signs: Mutex<SignList>,
    /// Small-part cut-off of the camera for the stars ([`Self::set_sign_lod`]);
    /// `None` = no frame yet.
    sign_cutoff: Option<f64>,
    /// City badges, revolt glyphs and route turn labels.
    labels: Mutex<LabelCache>,
    /// `now` of the last window frame (seconds), the time of the siege marker
    /// pulse; `None` = no frame yet.
    pulse_sec: Option<f64>,
    /// Build mode of `main`: ghost and mine layer.
    build: BuildView,
}

/// Billboards the scene makes itself, with their painted canvases.
#[derive(Default)]
struct LabelCache {
    badges: BillboardCache,
    revolts: BillboardCache,
    glyphs: GlyphTextures,
    route: BillboardCache,
    route_textures: HashMap<String, BatchTexture>,
    sieges: SiegeLabels,
}

/// Selection, its hex and its planned march (destination, attack target).
type SessionOrder = (
    Option<u64>,
    Option<PositionDto>,
    Option<(i32, i32, Option<u64>)>,
);

/// The pick list of the drawn terrain and its grid. The terrain meshes of a
/// [`SessionScene`] are built once (a new `mapDetailQuality` builds a new
/// scene), so the list only changes with the fog of the applied frame
/// (hidden hexes are zeroed) and with `decorHiddenHexKeys` (solids of those
/// hexes are zeroed; the set only grows, so its size tells): a frame that
/// only moves the hover / route preview (cursor move, `set_hover_hex`) keeps
/// the index (R-CLAUDE-R3D-ZAZNACZENIE-B r4).
#[derive(Default)]
struct PickCache {
    key: Option<Option<(FogSets, bool)>>,
    decor_hidden: usize,
    /// `zoomFlags.styledDecor` of the built list.
    solids_visible: bool,
    built: Option<(TerrainPickScene, TerrainPickIndex)>,
    builds: u64,
}

/// `zoomFlags` of the camera distance `dist` within `(min_dist, max_dist)`
/// (`setZoomLod`, `scene.ts:3516-3523`, `main.ts:44289`). `shadows` is
/// computed with the base flag `true` = "the zoom level allows shadows";
/// the quality preset (`preset.shadowsEnabled`) is applied per frame by
/// [`SessionScene`], so a settings change needs no LOD rebuild.
#[must_use]
pub fn zoom_flags_at(dist: f64, min_dist: f64, max_dist: f64) -> ZoomLodFlags {
    zoom_lod_flags(
        resolve_zoom_lod_level(normalized_zoom_t(dist, min_dist, max_dist)),
        true,
    )
}

/// `renderQuality` / `mapDetailQuality` web strings of the engine session
/// (`StartGameParams`, stored by USTAW-JAKOSC-A).
fn session_quality_ids(engine: &SharedEngine) -> Result<(String, String), String> {
    let engine = engine
        .lock()
        .map_err(|_| "engine lock poisoned".to_owned())?;
    let params = &engine.adapter().state().params;
    Ok((
        params.render_quality.clone(),
        params.map_detail_quality.clone(),
    ))
}

/// `selectedId` of the session (`EngineCommand::SelectUnit`, set by the
/// game UI on a map click, MAPA-KLIK): the selection the window frame
/// shows.
fn session_selected_unit(engine: &SharedEngine) -> Result<Option<u64>, String> {
    let engine = engine
        .lock()
        .map_err(|_| "engine lock poisoned".to_owned())?;
    Ok(engine.adapter().state().selected_unit_id)
}

/// What the web sets `hoverKey = null` / clears the hover route for when it
/// changes: the selection (`main.ts:7096-7106`, `:7247-7248`), a march order
/// (`:31290`), its executed segment (`:31425-31426`) or the cancelled march
/// (`clearPlannedMarch`, `:31071-31073`).
fn session_order(engine: &SharedEngine) -> Result<SessionOrder, String> {
    let engine = engine
        .lock()
        .map_err(|_| "engine lock poisoned".to_owned())?;
    let state = engine.adapter().state();
    let selected = state.selected_unit_id;
    let hex = state
        .units
        .iter()
        .find(|u| Some(u.id.get()) == selected)
        .map(|u| u.position);
    let march = state
        .planned_marches
        .iter()
        .find(|m| Some(m.unit_id.get()) == selected)
        .map(|m| (m.dest_q, m.dest_r, m.attack_unit_id.map(|id| id.get())));
    Ok((selected, hex, march))
}

/// Web `beginOnboardingFoundCity` (`main.ts:16405-16423`): while the
/// active seat awaits its first city, `playerStartHexFor(ME())` is the hex
/// the camera focuses (`camCtrl.focusAt(.., 22)`).
fn session_start_focus(engine: &SharedEngine) -> Result<Option<(i32, i32)>, String> {
    let engine = engine
        .lock()
        .map_err(|_| "engine lock poisoned".to_owned())?;
    let adapter = engine.adapter();
    let fog = adapter.fog_session();
    let seat = fog.active_seat;
    if !adapter.state().is_awaiting_first_city(seat) {
        return Ok(None);
    }
    Ok(fog.player_start_hex_by_owner.get(&seat).copied())
}

/// The game rules of improvements and deposits the frame does not carry, for
/// the seat `viewer`, answered by the engine (web pin `07d2fbd72`):
/// - `showResourceDepositOverlay`: the start value `true` (`main.ts:15423`;
///   the window has no toggle, like the other UI flags of `WEB_INITIAL`);
/// - `isLamaDepositVisibleForCiv(player.civType)` (`main.ts:3105-3107`,
///   = `isIncaCiv`, `livestock-unlock.ts`);
/// - `visibleZloze(hex, overlayDepositEra)` with `overlayDepositEra =
///   player.era` (`main.ts:3213`, `:14037`);
/// - `hexSuppressesDepositOverlay(hex, placed)` (`main.ts:3113-3121`);
/// - `preservesHillRelief(mergedImprovementLayers(hex))` (`main.ts:16848`).
fn map_object_rules(
    state: &PlayableState,
    viewer: i64,
    input: &MapObjectsInput,
) -> Result<ExternalInputs, String> {
    let (era, _) = empire_epoch_for_owner(
        viewer,
        &owner_era_facts(state),
        game_start_era(&state.params.epoch_id),
    )
    .map_err(|e| format!("viewer era: {e}"))?;
    #[allow(clippy::cast_possible_truncation)] // era index
    let era = era as i64;
    let civ = state
        .players
        .iter()
        .find(|p| i64::try_from(p.id.get()) == Ok(viewer))
        .map(|p| p.civilization.as_str());
    let min_era: HashMap<(i32, i32), i32> = state
        .map
        .features
        .hexes
        .iter()
        .filter_map(|f| {
            let key = (i32::from(f.position.x()), i32::from(f.position.y()));
            f.deposit_min_era.map(|e| (key, e))
        })
        .collect();
    let mut rules = ExternalInputs {
        show_resource_deposit_overlay: true,
        lama_deposit_visible: is_inca_civ(civ),
        zloze_hidden: HashSet::new(),
        deposit_overlay_suppressed: HashSet::new(),
        preserves_hill_relief: HashSet::new(),
    };
    for h in &input.hexes {
        let key = h.key();
        if h.zloze.is_some() {
            let deposit = DepositEraHex {
                zloze: h.zloze.clone(),
                zloze_min_era: min_era.get(&key).copied().map(i64::from),
            };
            if visible_zloze(&deposit, era).is_none() {
                rules.zloze_hidden.insert(key);
            }
        }
        let layers = merged_improvement_layers(h);
        if layers.is_empty() {
            continue;
        }
        if preserves_hill_relief(&layers) {
            rules.preserves_hill_relief.insert(key);
        }
        let like = HexLike {
            ulepszenie: Some(ulepszenie_web(h.ulepszenie).to_owned()),
            ulepszenia: h.ulepszenia.clone(),
            nakladka: Overlay::from_web_value(h.nakladka.as_str()),
            zloze: h.zloze.clone(),
        };
        if hex_suppresses_deposit_overlay(&like, h.ulepszenia.as_deref()) {
            rules.deposit_overlay_suppressed.insert(key);
        }
    }
    Ok(rules)
}

fn tier_or(id: &str, default: QualityTier) -> QualityTier {
    quality_from_web_id(id).unwrap_or(default)
}

/// `zoomFlags` before the first `setZoomLod` (`currentZoomLod = 0`,
/// `scene.ts:3223-3224`).
#[must_use]
pub fn initial_zoom_flags() -> ZoomLodFlags {
    zoom_lod_flags(resolve_zoom_lod_level(0.0), true)
}

impl SessionScene {
    /// Loads the session `generation` from `engine`: map once, then the frame.
    ///
    /// # Errors
    ///
    /// A message when the engine rejects the generation (stale or unknown
    /// session) or the renderer cannot compose the frame.
    pub fn load(engine: SharedEngine, generation: u64) -> Result<Self, String> {
        let (render_id, detail_id) = session_quality_ids(&engine)?;
        let render = tier_or(&render_id, DEFAULT_MAP_RENDER_OPTIONS.render_quality);
        let detail = tier_or(&detail_id, DEFAULT_MAP_RENDER_OPTIONS.map_detail_quality);
        Self::load_with(engine, generation, render, detail)
    }

    /// [`Self::load`] with explicit quality settings (the terrain is built
    /// with `detail`).
    ///
    /// # Errors
    ///
    /// As [`Self::load`].
    pub fn load_with(
        engine: SharedEngine,
        generation: u64,
        render: QualityTier,
        detail: QualityTier,
    ) -> Result<Self, String> {
        let source = Source::new(Arc::clone(&engine), generation);
        let mut client = RenderClient::new(source, detail);
        client
            .on_session_created_for_generation(generation)
            .map_err(|e| format!("render map for session {generation}: {e}"))?;
        client
            .on_state_changed_for_generation(generation)
            .map_err(|e| format!("render frame for session {generation}: {e}"))?;
        let map = client
            .map()
            .ok_or_else(|| "RenderClient accepted no map".to_owned())?
            .map();
        let map_size = (map.width, map.height);
        let rivers = river_ribbons_of_view(map, DEFAULT_RIVER_RENDER_STAGE)
            .map_err(|e| format!("river ribbons of session {generation}: {e}"))?;
        let hexes = map
            .hexes
            .iter()
            .map(|h| HexCoord::new(h.coord.q, h.coord.r))
            .collect();
        if client.scene().is_none() {
            return Err("RenderClient built no scene".to_owned());
        }
        let quality = QualityEffects::new(render, detail, map_size.0, map_size.1);
        let start_focus = session_start_focus(&engine)?;
        let order = session_order(&engine)?;
        let mut scene = Self {
            engine,
            client,
            generation,
            sky: share(quality.sky_batches()),
            quality,
            zoom_shadows: true,
            zoom_pixel_ratio_mul: initial_zoom_flags().pixel_ratio_mul,
            zoom_styled_decor: initial_zoom_flags().styled_decor,
            map_size,
            rivers,
            hexes,
            chips: CityStatChips::new(None),
            badge_textures: HashMap::new(),
            hover_badge: None,
            #[cfg(test)]
            test_badge: None,
            start_focus,
            pick: Mutex::new(PickCache::default()),
            siege_cache: Mutex::new(SiegeBatchCache::new()),
            gliding: false,
            order,
            spent_hover: None,
            map_object_cache: Mutex::new(MapObjectBatchCache::default()),
            decor_cache: Mutex::new(DecorBatchCache::default()),
            wonder_cache: Mutex::new(WonderBatchCache::default()),
            overlay_cache: Mutex::default(),
            lists: Mutex::default(),
            signs: Mutex::default(),
            sign_cutoff: None,
            labels: Mutex::default(),
            pulse_sec: None,
            build: BuildView::default(),
        };
        scene.sync_map_object_rules()?;
        scene.sync_selection()?;
        scene.sync_badges(false)?;
        Ok(scene)
    }

    /// Gives the scene the engine's rules for the improvements and deposits of
    /// the last frame ([`map_object_rules`]); unchanged rules do nothing.
    fn sync_map_object_rules(&mut self) -> Result<(), String> {
        let viewer = self
            .client
            .last_frame()
            .map(|f| civ_renderer::view::owner_i64(f.viewer.owner_id))
            .ok_or_else(|| "no frame".to_owned())?;
        let input = self
            .scene()?
            .map_objects_input()
            .ok_or_else(|| "no frame applied".to_owned())?;
        let rules = {
            let engine = self
                .engine
                .lock()
                .map_err(|_| "engine lock poisoned".to_owned())?;
            map_object_rules(engine.adapter().state(), viewer, input)?
        };
        self.client
            .scene_mut()
            .ok_or_else(|| "renderer scene is not built".to_owned())?
            .set_map_object_rules(rules);
        Ok(())
    }

    /// How many times the improvement / deposit / village batches were
    /// exported (cache diagnostics).
    #[must_use]
    pub fn map_object_rebuilds(&self) -> u64 {
        self.map_object_cache.lock().map_or(0, |c| c.rebuilds())
    }

    /// How many times the forest / desert and the wonder batches were
    /// exported (cache diagnostics).
    #[must_use]
    pub fn decor_rebuilds(&self) -> (u64, u64) {
        (
            self.decor_cache.lock().map_or(0, |c| c.rebuilds()),
            self.wonder_cache.lock().map_or(0, |c| c.rebuilds()),
        )
    }

    /// The badge part of `CityRenderer.sync` (`cities.ts:542-610`) after the
    /// city models of the last frame, or `syncStatChips` (`:644-660`) after a
    /// badge LOD or hover change (`lod_only`). UI state = the one of `main`
    /// ([`Self::set_map_ui`]) plus the hovered badge.
    fn sync_badges(&mut self, lod_only: bool) -> Result<(), String> {
        let cities = self
            .client
            .last_frame()
            .map(|f| f.cities.clone())
            .unwrap_or_default();
        #[cfg(test)]
        let cities = {
            let mut cities = cities;
            if let Some(edit) = self.test_badge {
                cities.iter_mut().for_each(|c| edit(&mut c.badge));
            }
            cities
        };
        let models = self
            .client
            .scene()
            .ok_or_else(|| "renderer scene is not built".to_owned())?
            .cities();
        let ui = MapUiState {
            hover_stat_chip_city_id: self.hover_badge,
            ..self.client.ui().map_ui
        };
        let r = if lod_only {
            self.chips.sync_stat_chips(&cities, models, &ui)
        } else {
            self.chips.sync_after_city_models(&cities, models, &ui)
        };
        r.map_err(|e| format!("city badges: {e}"))?;
        // `statTexCache`: a hover keeps the texture of the other state.
        let cached: Vec<&str> = self
            .chips
            .textures()
            .iter()
            .map(|t| t.key.as_str())
            .collect();
        self.badge_textures
            .retain(|k, _| cached.contains(&k.as_str()));
        Ok(())
    }

    /// Shows the map with the interface state of `main` (web
    /// `applyCityPanelWorldView`, `main.ts:6589-6615`, and the toggles of the
    /// minimap): the frame in memory is composed again, the engine is not
    /// asked, except for the hexes of a new build mode
    /// ([`Self::set_build_mode`]). Returns `true` when the state changed, an
    /// equal one does nothing. The switches and the city panel keep the hover,
    /// the selection and the route.
    ///
    /// # Errors
    ///
    /// When the frame cannot be composed or the engine refuses the build mode.
    pub fn set_map_ui(&mut self, ui: &MapUi) -> Result<bool, String> {
        let gates = self.apply_map_ui(ui.renderer())?;
        Ok(self.set_build_mode(&ui.build_mode)? || gates)
    }

    fn apply_map_ui(&mut self, map_ui: MapUiState) -> Result<bool, String> {
        if self.client.ui().map_ui == map_ui {
            return Ok(false);
        }
        self.client
            .set_map_ui(map_ui)
            .map_err(|e| format!("map UI state: {e}"))?;
        self.sync_badges(false)?;
        Ok(true)
    }

    /// `isVisible` of `_cityRenderOpts` (`main.ts:2973-2976`): under the city
    /// panel only its city is on the map.
    fn city_shown(&self, city_id: &str) -> bool {
        let panel = self.client.ui().map_ui.city_panel_view_city_id;
        panel.is_none_or(|id| civ_renderer::view::city_id_string(id) == city_id)
    }

    /// Keys of the painted badge textures in memory, sorted.
    #[cfg(test)]
    pub(super) fn badge_texture_keys(&self) -> Vec<String> {
        let mut keys: Vec<String> = self.badge_textures.keys().cloned().collect();
        keys.sort();
        keys
    }

    /// The city whose drawn badge is under the CSS-pixel point `client`
    /// (`pickStatChipCityIdAt`, see [`super::plate_pick`]).
    ///
    /// # Errors
    ///
    /// When the scene was not built.
    pub fn badge_city_at(
        &self,
        camera: &PickCamera,
        rect: &ClientRect,
        client: (f64, f64),
    ) -> Result<Option<civ_view_model::CityId>, String> {
        let models = self.scene()?.cities();
        let hit = super::plate_pick::badge_city_at(&self.chips, models, camera, rect, client);
        let cities = self.client.last_frame().map(|f| f.cities.as_slice());
        Ok(hit.and_then(|id| {
            let mut ids = cities.unwrap_or_default().iter().map(|c| c.id);
            ids.find(|c| civ_renderer::view::city_id_string(*c) == id)
        }))
    }

    /// `statChipHoverCityId = city` + `syncStatChips` when it changed
    /// (`main.ts:32263-32266`); returns `true` on a change.
    ///
    /// # Errors
    ///
    /// When a badge cannot be laid out or the scene was not built.
    pub fn set_hover_badge(
        &mut self,
        city: Option<civ_view_model::CityId>,
    ) -> Result<bool, String> {
        if self.hover_badge == city {
            return Ok(false);
        }
        self.hover_badge = city;
        self.sync_badges(true)?;
        Ok(true)
    }

    /// `cityRenderer.setBadgeZoomLod(dist)` + `syncStatChips` on a level
    /// change (`main.ts:44302-44303`); `true` when the level changed.
    ///
    /// # Errors
    ///
    /// When a badge cannot be laid out or the scene was not built.
    pub fn set_badge_zoom_lod(&mut self, dist: f64) -> Result<bool, String> {
        if !self.chips.set_badge_zoom_lod(dist) {
            return Ok(false);
        }
        self.sync_badges(true)?;
        Ok(true)
    }

    /// The city badges (`statSprites`) of the last frame (diagnostics /
    /// tests).
    #[must_use]
    pub fn badges(&self) -> &CityStatChips {
        &self.chips
    }

    /// The camera-facing badge quads of the visible cities for `camera` on a
    /// `width` x `height` viewport (sprites: rebuilt per frame), then the
    /// worker icons and yield labels ([`Self::map_overlay_labels`]).
    ///
    /// # Errors
    ///
    /// When a badge cannot be painted or the scene was not built.
    pub fn label_batches(
        &mut self,
        camera: &PickCamera,
        width: u32,
        height: u32,
    ) -> Result<Vec<SharedBatch>, String> {
        let models = self
            .client
            .scene()
            .ok_or_else(|| "renderer scene is not built".to_owned())?
            .cities();
        // Medallion images of the pin (civ sigil, leader portrait), painted
        // once per badge key and cached in `badge_textures`
        // (R-CLAUDE-R3D-MEDALION-OBRAZY-20261222).
        let sprites = city_badge_sprites(
            &self.chips,
            models,
            Some(&BundledBadgeAssets),
            None,
            &mut self.badge_textures,
        )
        .map_err(|e| format!("city badge paint: {e:?}"))?;
        let labels = self
            .labels
            .get_mut()
            .map_err(|_| "label cache lock poisoned".to_owned())?;
        let mut out = labels.badges.batches(&sprites, camera, width, height);
        out.extend(self.map_overlay_labels(camera, width, height)?);
        Ok(out)
    }

    /// The trade routes, culture / religion range and city surroundings of the
    /// last frame (R-CLAUDE-R3D-D1-OKNO-NAKLADKI-20261224): behind the borders
    /// in the list, outside the unit range; `renderOrder` puts them between
    /// the objects and the city outlines.
    fn extend_map_overlays(
        &self,
        scene: &MapScene,
        batches: &mut Vec<SharedBatch>,
    ) -> Result<(), String> {
        let Some(layers) = scene.overlays() else {
            return Ok(());
        };
        let mut cache = self
            .overlay_cache
            .lock()
            .map_err(|_| "overlay cache lock poisoned".to_owned())?;
        let overlays = cache
            .batches(&MapOverlays::from(layers))
            .map_err(|e| format!("map overlay paint: {e:?}"))?;
        batches.extend_from_slice(overlays);
        Ok(())
    }

    /// The worker icons and the yield labels of the last frame as billboards
    /// of `camera`; the icons themselves are kept between frames.
    fn map_overlay_labels(
        &self,
        camera: &PickCamera,
        width: u32,
        height: u32,
    ) -> Result<Vec<SharedBatch>, String> {
        let Some(layers) = self.scene()?.overlays() else {
            return Ok(Vec::new());
        };
        self.overlay_cache
            .lock()
            .map_err(|_| "overlay cache lock poisoned".to_owned())?
            .sprite_batches(&MapOverlays::from(layers), camera, width, height)
            .map_err(|e| format!("map overlay paint: {e:?}"))
    }

    /// How many times the map overlays were converted (cache diagnostics).
    #[must_use]
    pub fn map_overlay_rebuilds(&self) -> u64 {
        self.overlay_cache.lock().map_or(0, |c| c.rebuilds())
    }

    /// The revolt and siege icons over the cities for `camera` on a
    /// `width` x `height` viewport (R-CLAUDE-R3D-MIASTO-OKNO): the revolt
    /// sprite of a city group (`_syncRevolt`, `cities.ts:812-831`: `!` glyph
    /// at local `(0, 1.35, 0)`, hidden with the fog-hidden group) and the
    /// siege markers of `refreshSiegeMarkers` (`main.ts:17521-17527`: disc,
    /// ring, camp models and the siege sprite). Sprites are billboards of
    /// this frame's camera, so a moving camera makes their quads again.
    ///
    /// # Errors
    ///
    /// When a glyph cannot be painted or the scene was not built.
    pub fn city_alert_batches(
        &self,
        camera: &PickCamera,
        width: u32,
        height: u32,
    ) -> Result<Vec<SharedBatch>, String> {
        let scene = self.scene()?;
        let paint = |e| format!("city alert glyph: {e:?}");
        let mut labels = self
            .labels
            .lock()
            .map_err(|_| "label cache lock poisoned".to_owned())?;
        let mut revolts = Vec::new();
        let shown = scene.revolt().sprites().iter();
        for s in shown.filter(|s| self.city_shown(&s.city_id)) {
            let Some(parent) = scene.cities().city(&s.city_id) else {
                continue;
            };
            let input = RevoltCityInput {
                city_id: s.city_id.clone(),
                revolt: true,
                unit_count_on_hex: 0,
            };
            let overlay = scene.revolt().city_overlay_scene(&input, parent);
            let export = overlay.export_gpu(None);
            let prefix = format!("revolt:{}", s.city_id);
            revolts.extend(export_sprites(&export, &prefix, &mut labels.glyphs).map_err(paint)?);
        }
        let mut out = labels.revolts.batches(&revolts, camera, width, height);
        let mut sieges = self
            .siege_cache
            .lock()
            .map_err(|_| "siege cache lock poisoned".to_owned())?;
        let mut markers = sieges
            .batches(scene.sieges(), camera, width, height)
            .map_err(paint)?;
        if let Some(sec) = self.pulse_sec {
            pulse_siege_batches(&mut markers, scene.sieges(), sec);
        }
        out.extend(markers);
        Ok(out)
    }

    /// The time of `siegeMarkerRenderer.pulse(now)` (`main.ts:44270-44273`), once
    /// per window frame, `now` in seconds.
    pub fn set_pulse_time(&mut self, now: f64) {
        self.pulse_sec = Some(now);
    }

    /// `cities.some(c => c.oblegane)` (`main.ts:44270`): the marks move.
    #[must_use]
    pub fn besieged(&self) -> bool {
        self.scene().is_ok_and(|s| !s.sieges().markers.is_empty())
    }

    /// Switches the build mode (`main` changed its build panel); `false` = it
    /// is the mode in use. The engine frame then carries the hexes of the mode.
    ///
    /// # Errors
    ///
    /// When the engine refuses the frame.
    pub fn set_build_mode(&mut self, mode: &BuildMode) -> Result<bool, String> {
        if self.build.mode() == mode {
            return Ok(false);
        }
        mode.apply(&mut self.client)
            .map_err(|e| format!("build mode {mode:?}: {e}"))?;
        self.build.set_mode(mode.clone());
        Ok(true)
    }

    /// The siege markers of the last frame.
    #[cfg(test)]
    pub(super) fn siege_markers(&self) -> Option<&SiegeMarkerRenderer> {
        self.client.scene().map(MapScene::sieges)
    }

    /// Frames applied to the scene (each one is an answer of the engine or a
    /// new composition of the last answer).
    #[cfg(test)]
    pub(super) fn applied_frames(&self) -> u64 {
        self.client.scene().map_or(0, MapScene::applied_frames)
    }

    /// Input of the map objects of the last frame.
    #[cfg(test)]
    pub(super) fn map_objects_input(&self) -> Option<&MapObjectsInput> {
        self.client.scene().and_then(MapScene::map_objects_input)
    }

    /// The build mode in use, its ghost and layer counters.
    #[must_use]
    pub const fn build_view(&self) -> &BuildView {
        &self.build
    }

    /// The cursor on `hex` in build mode ([`BuildView::hover`]); `true` when
    /// the ghost changed.
    ///
    /// # Errors
    ///
    /// When the engine lock is poisoned or its era data are bad.
    pub fn build_hover(&mut self, hex: Option<HexCoord>) -> Result<bool, String> {
        let (Some(scene), Some(frame)) = (self.client.scene(), self.client.last_frame()) else {
            return Ok(false);
        };
        let Some(objects) = scene.map_objects_input() else {
            return Ok(false);
        };
        let frame = (frame, scene.applied_frames());
        self.build.hover(hex, frame, objects, &self.engine)
    }

    /// The mine layer and the ghost of the build mode (nothing without one).
    pub fn build_mode_batches(&mut self) -> Vec<SharedBatch> {
        let layers = self.client.scene().and_then(MapScene::overlays);
        self.build
            .batches(layers.and_then(|l| l.mine_eligible.as_ref()))
    }

    /// The turn labels over the route preview of the selected unit
    /// (R-CLAUDE-R3D-ZAZNACZENIE-B; `setPathRoute(hexes, { turnStops })`,
    /// `main.ts:31175-31206`, sprites of `_makePathTurnLabelSprite`,
    /// `units.ts:6666-6711` @ `07d2fbd72`): one billboard per turn stop of
    /// `overlays.pathRoute`, for `camera` on a `width` x `height` viewport.
    /// Empty without a route.
    ///
    /// # Errors
    ///
    /// When a label cannot be painted or the scene was not built.
    pub fn route_label_batches(
        &self,
        camera: &PickCamera,
        width: u32,
        height: u32,
    ) -> Result<Vec<SharedBatch>, String> {
        if self.gliding {
            return Ok(Vec::new());
        }
        let Some(route) = self.scene()?.units().path_route() else {
            return Ok(Vec::new());
        };
        let mut labels = self
            .labels
            .lock()
            .map_err(|_| "label cache lock poisoned".to_owned())?;
        let sprites = route_label_sprites_with(route, &mut labels.route_textures)
            .map_err(|e| format!("route turn label: {e:?}"))?;
        Ok(labels.route.batches(&sprites, camera, width, height))
    }

    /// The siege labels of the web over the besieged cities of the last frame
    /// ([`super::siege_labels`]): screen-space quads for `camera` on a window of
    /// `css` CSS pixels drawn at `target` pixels, with the title `title`. Empty
    /// without a siege.
    ///
    /// # Errors
    ///
    /// When the scene was not built.
    pub fn siege_label_batches(
        &self,
        camera: &PickCamera,
        css: (f64, f64),
        target: (u32, u32),
        title: &str,
    ) -> Result<Vec<SharedBatch>, String> {
        let units = self.scene()?.units();
        let Some(frame) = self.client.last_frame() else {
            return Ok(Vec::new());
        };
        let view = Viewport {
            camera,
            css,
            target,
        };
        let mut labels = self
            .labels
            .lock()
            .map_err(|_| "label cache lock poisoned".to_owned())?;
        Ok(labels.sieges.batches(frame, units, &view, title))
    }

    /// How many times the terrain pick index was built (cache diagnostics).
    #[must_use]
    pub fn pick_index_builds(&self) -> u64 {
        self.pick.lock().map_or(0, |c| c.builds)
    }

    /// How many times the territory border mesh was built in this session
    /// (cache diagnostics; `territoryBorderSignature`, `main.ts:15518`).
    #[must_use]
    pub const fn territory_border_builds(&self) -> u64 {
        self.client.territory_border_builds()
    }

    /// How many times the siege marker data was rebuilt (cache diagnostics).
    #[must_use]
    pub fn siege_rebuilds(&self) -> u64 {
        self.siege_cache.lock().map_or(0, |c| c.rebuilds())
    }

    /// The map hex under the window point `(client_x, client_y)` (CSS
    /// pixels of `rect`) for `camera`: `pixelToHex` with
    /// `terrainPickMeshes` (`input/picker.ts:195-249`, pin `07d2fbd72`)
    /// over the drawn terrain (prisms + mountain / hill solids under the
    /// fog of the last frame), so a cursor on the slope of a hill picks
    /// that hill and not the hex behind it. While `styledDecor` is off the
    /// solids are not drawn and not picked (`picker.ts:199-212`,
    /// `object.visible === false` is skipped). The pick list and its grid are
    /// rebuilt only after a new frame or a change of `styledDecor`. `None`
    /// when the ray misses the map.
    ///
    /// # Errors
    ///
    /// When the scene was not built.
    pub fn pick_hex(
        &self,
        camera: &PickCamera,
        rect: &ClientRect,
        client_x: f64,
        client_y: f64,
    ) -> Result<Option<HexCoord>, String> {
        let scene = self.scene()?;
        let matrices = camera.matrices(rect.width, rect.height);
        let Some(ray) = matrices.ray_from_client(client_x, client_y, rect) else {
            return Ok(None);
        };
        let mut cache = self
            .pick
            .lock()
            .map_err(|_| "pick cache lock poisoned".to_owned())?;
        let fog = scene.last_fog();
        let same = cache
            .key
            .as_ref()
            .is_some_and(|k| k.as_ref().map(|(f, r)| (f, *r)) == fog)
            && cache.decor_hidden == scene.decor_hidden().len()
            && cache.solids_visible == self.zoom_styled_decor;
        if cache.built.is_none() || !same {
            let pick_scene = scene.terrain_pick_scene(self.zoom_styled_decor);
            let index = TerrainPickIndex::build(&pick_scene);
            cache.built = Some((pick_scene, index));
            cache.key = Some(fog.map(|(f, r)| (f.clone(), r)));
            cache.decor_hidden = scene.decor_hidden().len();
            cache.solids_visible = self.zoom_styled_decor;
            cache.builds += 1;
        }
        let Some((pick_scene, index)) = cache.built.as_ref() else {
            return Ok(None);
        };
        let pick = ray_to_hex_indexed(&ray, pick_scene, index);
        Ok(pick.map(|p| p.hex).filter(|h| self.hexes.contains(h)))
    }

    /// The last applied frame (`None` before the first one).
    #[must_use]
    pub fn last_frame(&self) -> Option<&civ_view_model::RenderLayersDto> {
        self.client.last_frame()
    }

    /// The unit tokens of the scene (token positions, placements).
    #[must_use]
    pub fn units(&self) -> Option<&civ_renderer::map_units::MapUnitRenderer> {
        self.client.scene().map(MapScene::units)
    }

    /// The unit tokens of the scene, for the move glide
    /// (`unitRenderer.setTokenWorldPosition`, R-CLAUDE-R3D-ANIMACJA-RUCHU-OKNO).
    pub fn units_mut(&mut self) -> Option<&mut civ_renderer::map_units::MapUnitRenderer> {
        self.client.scene_mut().map(MapScene::units_mut)
    }

    /// The last executed `MoveUnit` segment of the session engine (web
    /// `movePath` of `startAnimatedMove`, R-CLAUDE-R3D-RUCH-SCIEZKA-20261223).
    ///
    /// # Errors
    ///
    /// When the engine lock is poisoned.
    pub fn last_player_move(
        &self,
    ) -> Result<Option<civ_engine::domain::playable::PlayerMoveRecord>, String> {
        let engine = self
            .engine
            .lock()
            .map_err(|_| "engine lock poisoned".to_owned())?;
        Ok(engine.adapter().last_player_move().cloned())
    }

    /// `selectedId` the last frame was asked with.
    #[must_use]
    pub fn selected_unit(&self) -> Option<u64> {
        self.client.ui().frame_ui.selected_unit_id
    }

    /// Owner and hex of every unit of the engine, for the march sounds of the end of a turn.
    pub fn units_seen(&self) -> Result<UnitsSeen, String> {
        let engine = self
            .engine
            .lock()
            .map_err(|_| "engine lock poisoned".to_owned())?;
        let adapter = engine.adapter();
        let viewer = adapter.fog_session().active_seat.get();
        Ok(UnitsSeen::of(self.generation, viewer, adapter.state()))
    }

    /// The hover hex the last frame was asked with (`hoverKey`).
    #[must_use]
    pub fn hover_hex(&self) -> Option<HexCoord> {
        self.client
            .ui()
            .frame_ui
            .hover
            .map(|p| HexCoord::new(i32::from(p.x()), i32::from(p.y())))
    }

    /// Re-reads the frame of the same session after a state change.
    ///
    /// # Errors
    ///
    /// As [`Self::load`].
    pub fn refresh(&mut self) -> Result<(), String> {
        self.client
            .on_state_changed_for_generation(self.generation)
            .map_err(|e| format!("render frame for session {}: {e}", self.generation))?;
        self.sync_map_object_rules()?;
        self.sync_selection()?;
        let order = session_order(&self.engine)?;
        if order != self.order {
            // Only the plan is gone (`clearPlannedMarch`): `hoverKey` stays;
            // every other change sets `hoverKey = null`.
            let cancelled = (order.0, order.1) == (self.order.0, self.order.1) && order.2.is_none();
            self.spent_hover = self.hover_hex().filter(|_| cancelled);
            self.order = order;
            if self.hover_hex().is_some() {
                self.set_hover_hex(None)?;
            }
        }
        let (render_id, detail_id) = session_quality_ids(&self.engine)?;
        let render = tier_or(&render_id, self.quality.render_quality);
        let detail = tier_or(&detail_id, self.quality.map_detail_quality);
        self.set_quality(render, detail)?;
        // Badges after the new frame (and after a terrain rebuild, which
        // replaces the city models) - ETYKIETY-HUD `CityRenderer.sync`.
        self.sync_badges(false)
    }

    /// `selectPlayerUnit` / `clearPlayerUnitSelection` (`main.ts:7233-7269`,
    /// `:7090-7106`) for the window: the selection enters the frame UI of
    /// the engine (`RenderUiParams.selected_unit_id`) and the new frame
    /// carries the selection ring, the reachable range and the route
    /// (`syncPlayerUnitSelectionOnMap`, `main.ts:7115-7135`).
    ///
    /// # Errors
    ///
    /// When the engine refuses the frame.
    pub fn select_unit(&mut self, unit_id: Option<u64>) -> Result<(), String> {
        self.client
            .select_unit(unit_id)
            .map_err(|e| format!("select unit {unit_id:?}: {e}"))
    }

    /// Follows the session selection (`EngineCommand::SelectUnit` of the
    /// game UI): a changed `selectedId` asks the engine for the frame with
    /// the selection overlays; an equal one does nothing.
    fn sync_selection(&mut self) -> Result<(), String> {
        let selected = session_selected_unit(&self.engine)?;
        if self.client.ui().frame_ui.selected_unit_id == selected {
            return Ok(());
        }
        self.select_unit(selected)
    }

    /// Start / end of a player move glide: while it runs the range and the
    /// route of the frame are not drawn, the ring stays (on the destination,
    /// `main.ts:31423-31428`); its end shows the overlays of the frame again
    /// (`main.ts:44165-44196`).
    pub fn set_gliding(&mut self, gliding: bool) {
        self.gliding = gliding;
    }

    /// The hex under the cursor (`hoverKey`, `refreshHoverPathPreview`,
    /// `main.ts:31181-31211`): the route preview of the selected unit goes
    /// to that hex. `None` clears the hover.
    ///
    /// # Errors
    ///
    /// When the engine refuses the frame.
    pub fn set_hover_hex(&mut self, hex: Option<HexCoord>) -> Result<(), String> {
        let hover = match hex {
            None => None,
            Some(h) => Some(PositionDto::new(
                u16::try_from(h.q).map_err(|_| format!("hover hex {h:?} off the map"))?,
                u16::try_from(h.r).map_err(|_| format!("hover hex {h:?} off the map"))?,
            )),
        };
        let mut ui = self.client.ui().frame_ui.clone();
        ui.hover = hover;
        self.client
            .set_frame_ui(ui)
            .map_err(|e| format!("hover {hex:?}: {e}"))
    }

    /// The hover for the hex under the cursor (`k === hoverKey`,
    /// `main.ts:32318`): `None` while the cursor stays on the hex it had when
    /// the march was cancelled; any other hex (or none) ends that.
    pub fn hover_after_cancel(&mut self, hex: Option<HexCoord>) -> Option<HexCoord> {
        if hex.is_some() && hex == self.spent_hover {
            return None;
        }
        self.spent_hover = None;
        hex
    }

    /// Applies new quality settings without restarting the session: the
    /// render preset (shadows) and the clouds switch at once; a new
    /// `mapDetailQuality` also rebuilds the terrain meshes (`robloxLite`),
    /// like the web `buildScene` after a settings change. Returns `true`
    /// when anything changed.
    ///
    /// # Errors
    ///
    /// As [`Self::load`] when the terrain is rebuilt.
    pub fn set_quality(
        &mut self,
        render: QualityTier,
        detail: QualityTier,
    ) -> Result<bool, String> {
        if render == self.quality.render_quality && detail == self.quality.map_detail_quality {
            return Ok(false);
        }
        if detail != self.quality.map_detail_quality {
            let zoom_shadows = self.zoom_shadows;
            let zoom_pixel_ratio_mul = self.zoom_pixel_ratio_mul;
            let zoom_styled_decor = self.zoom_styled_decor;
            let mut rebuilt =
                Self::load_with(Arc::clone(&self.engine), self.generation, render, detail)?;
            rebuilt.zoom_shadows = zoom_shadows;
            rebuilt.zoom_pixel_ratio_mul = zoom_pixel_ratio_mul;
            rebuilt.zoom_styled_decor = zoom_styled_decor;
            rebuilt.spent_hover = self.spent_hover;
            // Keep the badge LOD of the camera and the painted badge cache
            // (`badgeLodLevel`, `statTexCache` survive the web `buildScene`).
            std::mem::swap(&mut rebuilt.chips, &mut self.chips);
            std::mem::swap(&mut rebuilt.badge_textures, &mut self.badge_textures);
            rebuilt.hover_badge = self.hover_badge;
            rebuilt.pulse_sec = self.pulse_sec;
            rebuilt.sign_cutoff = self.sign_cutoff;
            rebuilt.apply_map_ui(self.client.ui().map_ui)?;
            if *self.build.mode() != (BuildMode::Off {}) {
                rebuilt
                    .client
                    .set_ui(self.client.ui().clone())
                    .map_err(|e| format!("build mode after a rebuild: {e}"))?;
                std::mem::swap(&mut rebuilt.build, &mut self.build);
            }
            rebuilt.sync_badges(false)?;
            *self = rebuilt;
            return Ok(true);
        }
        self.quality = QualityEffects::new(render, detail, self.map_size.0, self.map_size.1);
        self.sky = share(self.quality.sky_batches());
        Ok(true)
    }

    /// Quality settings in use.
    #[must_use]
    pub const fn quality(&self) -> &QualityEffects {
        &self.quality
    }

    /// `zoomFlags.shadows` of the current camera (`zoomLodFlags(level,
    /// true).shadows`, see [`zoom_flags_at`]).
    pub fn set_zoom_shadows(&mut self, allowed: bool) {
        self.zoom_shadows = allowed;
    }

    /// Zoom flags of the current camera that the scene keeps: `shadows` and
    /// `pixelRatioMul` (`applyZoomGpuSettings`, `scene.ts:3241-3248`) and
    /// `styledDecor` of the terrain layers (`applyZoomLodDecor`,
    /// `:3373-3396`; the draw list must be built again,
    /// [`Self::world_batches`]).
    pub fn set_zoom_flags(&mut self, zoom: &ZoomLodFlags) {
        self.zoom_shadows = zoom.shadows;
        self.zoom_pixel_ratio_mul = zoom.pixel_ratio_mul;
        self.zoom_styled_decor = zoom.styled_decor;
    }

    /// Pixel ratio of the next frame at device ratio `device_pixel_ratio`
    /// (window scale factor): `effectivePixelRatio(preset.pixelRatioMax,
    /// zoomFlags.pixelRatioMul)` (`scene.ts:3243`, `zoomLod.ts:117-120`);
    /// at zoom level 0 `Math.min(devicePixelRatio, preset.pixelRatioMax)`
    /// (`scene.ts:1630`).
    #[must_use]
    pub fn pixel_ratio(&self, device_pixel_ratio: f64) -> f64 {
        self.quality
            .zoom_pixel_ratio(device_pixel_ratio, self.zoom_pixel_ratio_mul)
    }

    /// Shadow map and fog of the next frame (quality preset, zoom level,
    /// `scene.fog = showOceanBackdrop ? sceneFog : null`).
    ///
    /// # Errors
    ///
    /// When the scene was not built.
    pub fn frame_effects(&self) -> Result<FrameEffects, String> {
        let scene = self.scene()?;
        Ok(self
            .quality
            .frame_effects(self.zoom_shadows, scene.show_ocean_backdrop()))
    }

    /// Session generation this scene shows.
    #[must_use]
    pub const fn generation(&self) -> u64 {
        self.generation
    }

    /// Map size in hexes (width, height).
    #[must_use]
    pub const fn map_size(&self) -> (u32, u32) {
        self.map_size
    }

    /// The start hex the new-game camera focuses (web
    /// `beginOnboardingFoundCity`), `None` once the seat owns a city.
    #[must_use]
    pub const fn start_focus(&self) -> Option<(i32, i32)> {
        self.start_focus
    }

    /// Whether the active seat awaits its first city now (web
    /// `foundCityMode`), read from the engine.
    ///
    /// # Errors
    ///
    /// When the engine lock is poisoned.
    pub fn awaiting_first_city(&self) -> Result<bool, String> {
        let engine = self
            .engine
            .lock()
            .map_err(|_| "engine lock poisoned".to_owned())?;
        let adapter = engine.adapter();
        let seat = adapter.fog_session().active_seat;
        Ok(adapter.state().is_awaiting_first_city(seat))
    }

    /// The battle start of the last frame (`RenderLayersDto.battle`;
    /// `None` = no battle open over the map).
    #[must_use]
    pub fn battle(&self) -> Option<&civ_view_model::BattleViewDto> {
        self.client.last_frame().and_then(|f| f.battle.as_ref())
    }

    fn scene(&self) -> Result<&MapScene, String> {
        self.client
            .scene()
            .ok_or_else(|| "renderer scene is not built".to_owned())
    }

    /// Draw batches of the objects on the terrain, in the order of
    /// `civ_renderer::gpu::session_object_batches`: river ribbons, forest /
    /// jungle clumps, dunes and oases (`buildScene`), improvements, deposits
    /// and villages, wonders, then territory borders, map overlays (ranges,
    /// trade routes, city surroundings), units, cities, outlines and the unit
    /// signs with the general bands ([`Self::sign_batches`]). The rivers
    /// follow the fog of the last frame and its `riverRevealKeys`, and are
    /// left out while `zoom.rivers` is off (`applyZoomLodDecor`,
    /// `scene.ts:3431-3508`). `applyZoomLodDecor` touches no improvement,
    /// deposit or village group (`main.ts` adds them to the scene itself), so
    /// they are drawn at every zoom level; the same holds for the wonders.
    /// Forest, dunes and oases are left out while `zoom.styled_decor` is off
    /// (levels 2+, `scene.ts:3381-3389`, `:3507-3513`).
    ///
    /// A batch whose source did not change since the last call is the same
    /// [`SharedBatch`], not a copy (`civ_renderer::gpu::list_cache`).
    ///
    /// # Errors
    ///
    /// When the scene was not built.
    pub fn object_batches(&self, zoom: &ZoomLodFlags) -> Result<Vec<SharedBatch>, String> {
        self.shown_batches_with_units(zoom).map(|(b, _)| b)
    }

    /// [`Self::object_batches_with_units`] without the cities that the city
    /// panel hides: the renderer syncs its cities by the fog alone. The cities
    /// are after the units, so the range stays right. The marks of the build
    /// mode and of a siege stay: the web asks no city panel about them.
    ///
    /// # Errors
    ///
    /// When the scene was not built.
    pub fn shown_batches_with_units(
        &self,
        zoom: &ZoomLodFlags,
    ) -> Result<(Vec<SharedBatch>, std::ops::Range<usize>), String> {
        let (mut batches, units) = self.object_batches_with_units(zoom)?;
        batches.retain(|b| {
            let label = b.label.strip_prefix("city:");
            let label = label.or_else(|| b.label.strip_prefix("outline:"));
            label.is_none_or(|l| self.city_shown(l.split('#').next().unwrap_or(l)))
        });
        Ok((batches, units))
    }

    /// [`Self::object_batches`] with the index range of the unit part
    /// ([`Self::unit_object_batches`]) in the returned list, so a move glide
    /// frame can replace only that part (R-CLAUDE-R3D-RUCH-SCIEZKA-20261223).
    ///
    /// # Errors
    ///
    /// When the scene was not built.
    pub fn object_batches_with_units(
        &self,
        zoom: &ZoomLodFlags,
    ) -> Result<(Vec<SharedBatch>, std::ops::Range<usize>), String> {
        let scene = self.scene()?;
        let mut lists = self.lists()?;
        let rivers = &mut lists.rivers;
        let mut batches = rivers.batches(&self.rivers, scene, &self.hexes, zoom.rivers);
        if let Some((fog, _)) = scene.last_fog().filter(|_| zoom.styled_decor) {
            let mut cache = self
                .decor_cache
                .lock()
                .map_err(|_| "decor cache lock poisoned".to_owned())?;
            batches.extend_from_slice(cache.forest(scene.decor(), fog));
            batches.extend_from_slice(cache.desert(scene.decor(), fog));
        }
        // Improvements, deposits, villages: opaque, before the transparent
        // border bands and outside the unit range.
        batches.extend_from_slice(
            self.map_object_cache
                .lock()
                .map_err(|_| "map object cache lock poisoned".to_owned())?
                .batches(scene.map_objects()),
        );
        batches.extend_from_slice(
            self.wonder_cache
                .lock()
                .map_err(|_| "wonder cache lock poisoned".to_owned())?
                .batches(scene.wonders()),
        );
        // R-CLAUDE-R3D-GRANICE-STREF: territory border bands of the frame
        // (`refreshTerritoryBorderOverlay`, `main.ts:15582-15616`; fog filter
        // of the engine, `renderOrder` 6, transparent, no depth write).
        batches.extend(lists.territory.territory(scene).cloned());
        self.extend_map_overlays(scene, &mut batches)?;
        let start = batches.len();
        batches.extend(lists.units.batches(scene.units(), !self.gliding));
        let units = start..batches.len();
        batches.extend(lists.cities.batches(scene.cities()));
        self.signs()?
            .extend(scene.units(), self.sign_cutoff, &mut batches);
        Ok((batches, units))
    }

    /// The signs of the visible unit tokens (veteran stars, commander star,
    /// Barracks / Forge badges, owner medallion) and the bands of the visible
    /// generals: the last objects of [`Self::object_batches`]. They follow the
    /// token positions of a move glide and the camera LOD ([`Self::set_sign_lod`]).
    ///
    /// # Errors
    ///
    /// When the scene was not built.
    pub fn sign_batches(&self) -> Result<Vec<SharedBatch>, String> {
        let units = self.scene()?.units();
        let mut out = Vec::new();
        self.signs()?.extend(units, self.sign_cutoff, &mut out);
        Ok(out)
    }

    /// The camera part of the signs in every web frame (`main.ts:44289-44293`):
    /// `applyGeneralRingLod` widens the general bands and `applySmallPartLod`
    /// hides the stars below 3 px at camera distance `dist` over a canvas
    /// `viewport_h` CSS px tall. The list is refreshed with
    /// [`Self::sign_batches`].
    pub fn set_sign_lod(&mut self, dist: f64, viewport_h: f64) {
        self.sign_cutoff = Some(small_part_cutoff(dist, FOV_DEG, viewport_h));
        if let Some(units) = self.units_mut() {
            units.apply_general_ring_lod(dist, FOV_DEG, viewport_h);
        }
    }

    /// Times the token signs were exported (cache diagnostics).
    #[must_use]
    pub fn sign_exports(&self) -> u64 {
        self.signs.lock().map_or(0, |c| c.exports())
    }

    fn signs(&self) -> Result<std::sync::MutexGuard<'_, SignList>, String> {
        self.signs
            .lock()
            .map_err(|_| "sign cache lock poisoned".to_owned())
    }

    /// The unit part of [`Self::object_batches`]: token models, then the
    /// selection ring, reachable / build highlight discs and the movement
    /// route of the frame (`overlays.selection`, `reachable`, `pathRoute`,
    /// applied to the unit renderer by `MapScene`; `units.ts:6524-6684`,
    /// R-CLAUDE-R3D-ZAZNACZENIE-3D), then the unit plates. The only part
    /// that follows the token positions of a move glide.
    ///
    /// # Errors
    ///
    /// When the scene was not built.
    pub fn unit_object_batches(&self) -> Result<Vec<SharedBatch>, String> {
        let units = self.scene()?.units();
        Ok(self.lists()?.units.batches(units, !self.gliding))
    }

    fn lists(&self) -> Result<std::sync::MutexGuard<'_, MapListCache>, String> {
        self.lists
            .lock()
            .map_err(|_| "list cache lock poisoned".to_owned())
    }

    /// Number of terrain prism layers (diagnostics / tests).
    ///
    /// # Errors
    ///
    /// When the scene was not built.
    pub fn terrain_layers(&self) -> Result<usize, String> {
        Ok(self.scene()?.terrain().prisms.len())
    }

    /// The whole draw list of a frame and its clear colour: the terrain under
    /// the fog of war of the last frame (prisms `setFog`, solids / coast
    /// `applyTerrainFog`, backdrop only with `showOceanBackdrop`; no solids
    /// and no coast while `styledDecor` of [`Self::set_zoom_flags`] is off,
    /// `scene.ts:3373-3396`), then `objects`. Without the fog pass the solids and the ocean backdrop of
    /// unknown hexes were drawn over the zeroed land prisms: hills on a sea
    /// plane where the land should be (R-CLAUDE-R3D-TEREN-NATYWNY).
    ///
    /// # Errors
    ///
    /// When the scene was not built.
    pub fn world_batches(
        &self,
        objects: &[SharedBatch],
    ) -> Result<(Vec<SharedBatch>, [f64; 4]), String> {
        let scene = self.scene()?;
        // The cache keeps every layer, so zooming back in gives the very
        // batches again; the list only leaves out the layers of this zoom.
        let mut batches = self.lists()?.terrain.batches(scene).to_vec();
        retain_terrain_at_zoom(&mut batches, self.zoom_styled_decor);
        batches.extend_from_slice(objects);
        // `addRobloxSkyDecor` puts the clouds straight into the scene: not
        // under the fog of war, not LOD-gated (`gpu::sky`).
        batches.extend_from_slice(&self.sky);
        Ok((batches, map_scene_background(scene)))
    }

    /// Renders the world offscreen at `width` x `height` with `camera` (the
    /// window's [`super::camera::CameraRig`], or [`world_camera`] = the web
    /// start camera over the whole map).
    ///
    /// # Errors
    ///
    /// The GPU error text (zero or oversized target, readback failure) or a
    /// missing scene.
    pub fn render(
        &self,
        ctx: &GpuContext,
        width: u32,
        height: u32,
        objects: &[SharedBatch],
        camera: &PickCamera,
    ) -> Result<RgbaImage, String> {
        let (batches, clear) = self.world_batches(objects)?;
        render_batches_with(
            ctx,
            width,
            height,
            &batches,
            camera,
            &SceneLights::web_roblox(),
            clear,
            &self.frame_effects()?,
        )
        .map_err(|e| format!("render_world {width}x{height}: {e}"))
    }

    /// [`Self::render`] without the readback: the frame stays on the GPU as
    /// an `Rgba8Unorm` texture holding the same sRGB-encoded bytes (the same
    /// batches, lights and clear colour as `render_world`), ready to be
    /// copied into the swap-chain texture.
    ///
    /// # Errors
    ///
    /// The GPU error text (zero or oversized target) or a missing scene.
    pub fn render_texture(
        &self,
        ctx: &GpuContext,
        width: u32,
        height: u32,
        objects: &[SharedBatch],
        camera: &PickCamera,
    ) -> Result<wgpu::Texture, String> {
        let (batches, clear) = self.world_batches(objects)?;
        render_batches_with_target(
            ctx,
            width,
            height,
            &batches,
            camera,
            &SceneLights::web_roblox(),
            clear,
            &self.frame_effects()?,
        )
        .map_err(|e| format!("render_world_texture {width}x{height}: {e}"))
    }
}

/// `siegeMarkerRenderer.pulse(sec)` on the draw data of `sieges`: the scale of
/// the ring and the opacity of the sprite. The cached marker data stay as
/// built, so the ring and the sprite are new batches in every frame; the disc
/// and the camps stay the batches of the cache. The two values come from the
/// renderer's `pulse` on a bare marker.
fn pulse_siege_batches(batches: &mut [SharedBatch], sieges: &SiegeMarkerRenderer, sec: f64) {
    if sieges.markers.is_empty() {
        return;
    }
    let mut bare = SiegeMarkerRenderer::new();
    bare.sync(
        &[String::new()],
        &[(String::new(), (0.0, 0.0))],
        &|_, _| 0.0,
        &SiegeMarkerSyncOptions::default(),
    );
    bare.pulse(sec);
    let Some((_, marker)) = bare.markers.first() else {
        return;
    };
    let nodes = &marker.model.nodes;
    let scale = nodes[marker.ring].scale.x;
    let opacity = nodes[marker.sprite]
        .sprite_material()
        .map_or(1.0, |m| marker.model.materials[m].opacity);
    for (id, m) in &sieges.markers {
        let ring = format!("siege:{id}#{}~", m.ring);
        let sprite = format!("siege:{id}/sprite#{}", m.sprite);
        for b in batches.iter_mut() {
            #[allow(clippy::cast_possible_truncation)] // GPU values
            if b.label.starts_with(&ring) {
                // `ring.scale.set(pulse, pulse, 1)`: the last local transform.
                let ring = Arc::make_mut(b);
                for v in ring.matrices.iter_mut().flat_map(|m| &mut m[..8]) {
                    *v = (f64::from(*v) * scale) as f32;
                }
            } else if b.label == sprite {
                Arc::make_mut(b).material.opacity = opacity as f32;
            }
        }
    }
}

/// The map camera for a canvas of `width` x `height` pixels (web
/// `CameraController::for_world_map`, far plane of the roblox scene).
#[must_use]
pub fn world_camera(map_size: (u32, u32), width: u32, height: u32) -> PickCamera {
    let rect = ClientRect {
        left: 0.0,
        top: 0.0,
        width: f64::from(width),
        height: f64::from(height),
    };
    CameraController::for_world_map(map_size.0, map_size.1, rect)
        .pick_camera(far_clip_roblox(map_size.0, map_size.1))
}

#[cfg(test)]
impl SessionScene {
    /// Puts a scene of the DTO `map` + `layers` into the window: the engine
    /// session knows neither desert, mountains nor a shore (`terrain_labels`
    /// of the engine), the DTO does.
    pub(super) fn test_show(
        &mut self,
        map: &civ_view_model::MapViewDto,
        layers: &civ_view_model::RenderLayersDto,
    ) -> civ_client::MapStatic {
        use civ_client::{FrameInputs, MapStatic};
        let map = MapStatic::from_dto(map).expect("map");
        let inputs =
            FrameInputs::from_dto(&map, layers, &MapUiState::WEB_INITIAL, false).expect("inputs");
        let detail = self.quality.map_detail_quality;
        let mut new = MapScene::new(&map, &inputs, detail);
        new.apply(&inputs).expect("apply");
        *self.client.scene_mut().expect("scene") = new;
        // The batch caches belong to the replaced scene.
        self.map_object_cache = Mutex::default();
        self.decor_cache = Mutex::default();
        self.wonder_cache = Mutex::default();
        self.overlay_cache = Mutex::default();
        self.lists = Mutex::default();
        self.signs = Mutex::default();
        self.labels = Mutex::default();
        self.pick = Mutex::default();
        map
    }

    /// A new frame `layers` of the DTO scene of [`Self::test_show`] (fog of
    /// war changes).
    pub(super) fn test_apply(
        &mut self,
        map: &civ_client::MapStatic,
        layers: &civ_view_model::RenderLayersDto,
    ) {
        let ui = MapUiState::WEB_INITIAL;
        let inputs = civ_client::FrameInputs::from_dto(map, layers, &ui, false).expect("inputs");
        let scene = self.client.scene_mut().expect("scene");
        scene.apply(&inputs).expect("apply");
    }

    /// The window map and frame of this session with mountains, hills and a
    /// shore near the first unit, all visible; returns the DTOs for
    /// [`Self::test_show`] and the painted hexes.
    pub(super) fn test_relief_and_shore(
        &self,
    ) -> (
        civ_view_model::MapViewDto,
        civ_view_model::RenderLayersDto,
        Vec<civ_view_model::HexCoord>,
    ) {
        use civ_view_model::{FogState, Nakladka, Terrain};
        let mut map = self.client.map().expect("map").map().clone();
        let mut dto = self.last_frame().expect("frame").clone();
        dto.fog.state.fill(FogState::Visible);
        let at = dto.units.first().expect("a unit").hex;
        let taken: HashSet<_> = dto
            .units
            .iter()
            .map(|u| u.hex)
            .chain(dto.cities.iter().map(|c| c.hex))
            .collect();
        let mut painted = Vec::new();
        for (h, d) in map.hexes.iter_mut().zip(&mut dto.hex_state) {
            let (dq, dr) = (h.coord.q - at.q, h.coord.r - at.r);
            let ring = dq.abs().max(dr.abs()).max((dq + dr).abs());
            if !(2..=4).contains(&ring) || taken.contains(&h.coord) || d.village_present {
                continue;
            }
            h.teren_bazowy = match (ring, (h.coord.q + h.coord.r).rem_euclid(2)) {
                (2, _) => Terrain::Gory,
                (3, _) => Terrain::Wzgorza,
                (_, 0) => Terrain::PlytkieMorze,
                _ => Terrain::Rownina,
            };
            d.nakladka = Nakladka::Brak;
            d.zloze = None;
            painted.push(h.coord);
        }
        (map, dto, painted)
    }

    /// The map and a fully visible frame of this session with units that carry
    /// every sign of the web on free flat land next to the first unit: ids
    /// 9301 (3 stars, Forge 3, Barracks 1), 9302 (1 star, commander), 9303
    /// (nothing), 9304 (2 stars, foreign owner) and 9305 (commander, 3 stars,
    /// not in `visibleIds`). The stack vitals are left out, so the levels are
    /// those of the units.
    pub(super) fn test_sign_frame(
        &self,
    ) -> (civ_view_model::MapViewDto, civ_view_model::RenderLayersDto) {
        use civ_view_model::{self as vm, FogState, RelationToViewer, Terrain};
        let map = self.client.map().expect("map").map().clone();
        let mut dto = self.last_frame().expect("frame").clone();
        dto.fog.state.fill(FogState::Visible);
        let base = dto.units.first().expect("a unit").clone();
        let taken: HashSet<_> = (dto.units.iter().map(|u| u.hex))
            .chain(dto.cities.iter().map(|c| c.hex))
            .collect();
        let mut free: Vec<_> = map
            .hexes
            .iter()
            .filter(|h| matches!(h.teren_bazowy, Terrain::Laka | Terrain::Rownina))
            .map(|h| h.coord)
            .filter(|c| !taken.contains(c))
            .collect();
        free.sort_by_key(|c| (c.q - base.hex.q).abs() + (c.r - base.hex.r).abs());
        let mut enemy = dto.owners.first().expect("an owner").clone();
        let next = 1 + dto
            .owners
            .iter()
            .map(|o| o.owner_id.legacy_i64())
            .max()
            .unwrap_or(0);
        let next = u64::try_from(next).expect("owner id");
        enemy.owner_id = vm::OwnerRef::Player(vm::PlayerId::try_new(next).expect("owner id"));
        enemy.relation_to_viewer = RelationToViewer::Wojna;
        let enemy_id = enemy.owner_id;
        dto.owners.push(enemy);
        let rows = [
            (9301, base.owner_id, 3, 3, 1, false),
            (9302, base.owner_id, 1, 0, 0, true),
            (9303, base.owner_id, 0, 0, 0, false),
            (9304, enemy_id, 2, 0, 0, false),
            (9305, base.owner_id, 3, 0, 0, true),
        ];
        dto.stacks.vitals_by_rep_id.clear();
        for ((id, owner, stars, armor, soft, general), hex) in rows.into_iter().zip(free) {
            let mut u = base.clone();
            u.id = vm::UnitId::try_new(id).expect("id");
            u.owner_id = owner;
            u.hex = hex;
            u.veteran_stars = stars;
            u.armor_badge_level = armor;
            u.soft_badge_level = soft;
            u.is_general = general;
            if id != 9305 {
                dto.stacks.visible_ids.push(u.id);
            }
            dto.units.push(u);
        }
        (map, dto)
    }

    /// [`Self::object_batches`] and [`Self::world_batches`] made by the plain
    /// exports, without any cache.
    pub(super) fn exported_batches(
        &self,
        zoom: &ZoomLodFlags,
    ) -> (Vec<SharedBatch>, Vec<SharedBatch>) {
        use civ_renderer::gpu::{self, TokenSignTextures, HIGHLIGHT_LABEL, ROUTE_LABEL};
        use civ_renderer::units::overlay::bundled::BundledTokenAssets;
        let scene = self.scene().expect("scene");
        let mut out = gpu::map_scene_river_batches(&self.rivers, scene, &self.hexes, zoom.rivers);
        if let Some((fog, _)) = scene.last_fog().filter(|_| zoom.styled_decor) {
            out.extend(gpu::forest_batches(scene.decor().forests(), Some(fog)));
            out.extend(gpu::desert_batches(scene.decor().desert(), Some(fog)));
        }
        out.extend(gpu::map_object_batches(scene.map_objects().layer()));
        out.extend(gpu::wonder_batches(scene.wonders()));
        out.extend(gpu::map_scene_territory_batches(scene));
        if let Some(layers) = scene.overlays() {
            out.extend(gpu::map_overlay_batches(&MapOverlays::from(layers)));
        }
        let units = scene.units();
        out.extend(gpu::unit_batches(units));
        let orders = [HIGHLIGHT_LABEL, ROUTE_LABEL];
        out.extend(
            gpu::unit_overlay_batches(units)
                .into_iter()
                .filter(|b| !self.gliding || !orders.iter().any(|p| b.label.starts_with(p))),
        );
        out.extend(gpu::unit_plate_batches(units));
        out.extend(gpu::city_batches(scene.cities()));
        out.extend(gpu::city_outline_batches(scene.cities()));
        // The city panel hides the models and outlines of the other cities.
        out.retain(|b| {
            let mut kinds = ["city:", "outline:"].iter();
            let id = kinds.find_map(|k| b.label.strip_prefix(k));
            id.is_none_or(|l| self.city_shown(l.split('#').next().unwrap_or(l)))
        });
        out.extend(gpu::unit_sign_batches(
            units,
            &BundledTokenAssets,
            &mut TokenSignTextures::default(),
            self.sign_cutoff,
        ));
        out.extend(gpu::general_ring_batches(units));
        let objects = share(out);
        let mut terrain = gpu::map_scene_terrain_batches(scene);
        retain_terrain_at_zoom(&mut terrain, zoom.styled_decor);
        let mut world = share(terrain);
        world.extend_from_slice(&objects);
        world.extend(share(self.quality.sky_batches()));
        (objects, world)
    }

    /// [`Self::label_batches`] and [`Self::city_alert_batches`] made by the
    /// plain exports, without any cache and with the revolts of all cities.
    pub(super) fn exported_labels(&self, camera: &PickCamera, w: u32, h: u32) -> Vec<SharedBatch> {
        use civ_renderer::gpu::{
            map_overlays::map_overlay_sprites, sprites::export_sprite_batches,
        };
        let scene = self.scene().expect("scene");
        let (cities, assets) = (scene.cities(), BundledBadgeAssets);
        let mut sprites = city_badge_sprites(
            &self.chips,
            cities,
            Some(&assets),
            None,
            &mut HashMap::new(),
        )
        .expect("badges");
        if let Some(layers) = scene.overlays() {
            let icons = map_overlay_sprites(&MapOverlays::from(layers), &mut HashMap::new());
            sprites.extend(icons.expect("icons"));
        }
        let mut out: Vec<_> = sprites.iter().map(|s| s.batch(camera, w, h)).collect();
        for s in scene.revolt().sprites() {
            let Some(parent) = cities.city(&s.city_id) else {
                continue;
            };
            let input = RevoltCityInput {
                city_id: s.city_id.clone(),
                revolt: true,
                unit_count_on_hex: 0,
            };
            let export = scene.revolt().city_overlay_scene(&input, parent);
            let prefix = format!("revolt:{}", s.city_id);
            let icon = export_sprite_batches(&export.export_gpu(None), &prefix, camera, w, h);
            out.extend(icon.expect("revolt"));
        }
        share(out)
    }

    /// Terrain batches before the objects in the world list.
    pub(super) fn terrain_batch_count(&self) -> usize {
        let mut terrain =
            civ_renderer::gpu::map_scene_terrain_batches(self.scene().expect("scene"));
        retain_terrain_at_zoom(&mut terrain, self.zoom_styled_decor);
        terrain.len()
    }
}

/// Frames of a crowded 168x120 map for the draw list tests of the window
/// (R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224): the session after the first
/// city, its frame edited as a DTO.
#[cfg(test)]
pub(super) struct DenseFrames {
    pub(super) scene: SessionScene,
    pub(super) dto: civ_view_model::RenderLayersDto,
    /// Free flat land hexes, in map order.
    pub(super) land: Vec<civ_view_model::HexCoord>,
    map: civ_client::MapStatic,
    territory: civ_renderer::view::TerritoryBorderCache,
}

#[cfg(test)]
impl DenseFrames {
    /// `objects` improvements, `units` more units and `icons` worker icons.
    pub(super) fn new(objects: usize, units: usize, icons: usize) -> Self {
        use crate::bridge::{BridgeRequest, EngineCommand};
        use civ_view_model as vm;
        let engine: SharedEngine =
            Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
        let send = |command| {
            let request = BridgeRequest::new("gpu3d-dense", command);
            let answer = engine.lock().expect("lock").handle(request);
            answer.expect("command").response.session_generation
        };
        let params = Default::default();
        let generation = send(EngineCommand::CreateSession { params }).expect("generation");
        send(EngineCommand::FoundFirstCity { position: None });
        let scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        let map = scene.client.map().expect("map").clone();
        let mut dto = scene.last_frame().expect("frame").clone();
        dto.fog.state.fill(vm::FogState::Visible);
        let mut taken: HashSet<_> = dto.cities.iter().map(|c| c.hex).collect();
        taken.extend(dto.units.iter().map(|u| u.hex));
        let mut land = Vec::new();
        for (h, d) in map.map().hexes.iter().zip(&mut dto.hex_state) {
            let flat = matches!(h.teren_bazowy, vm::Terrain::Laka | vm::Terrain::Rownina);
            if !flat || taken.contains(&h.coord) || d.village_present {
                continue;
            }
            land.push(h.coord);
            if land.len() <= objects {
                let kinds = ["farma", "kopalnia_miedzi", "pastwisko"];
                d.nakladka = vm::Nakladka::Brak;
                d.zloze = None;
                d.ulepszenia = Some(vec![kinds[land.len() % kinds.len()].to_owned()]);
            }
        }
        let me = dto.viewer.owner_id;
        let free = |i: usize| land[(objects + 7 * i) % land.len()];
        let first = dto.cities[0].clone();
        for i in 1..12_u64 {
            let mut c = first.clone();
            c.id = vm::CityId::try_new(9000 + i).expect("id");
            c.hex = land[1500 + 97 * usize::try_from(i).expect("small")];
            dto.cities.push(c);
        }
        let unit = dto.units[0].clone();
        for i in 0..units {
            let mut u = unit.clone();
            u.id = vm::UnitId::try_new(9100 + i as u64).expect("id");
            u.hex = free(i);
            dto.stacks.visible_ids.push(u.id);
            dto.units.push(u);
        }
        let o = &mut dto.overlays;
        o.culture_range = Some(land.iter().take(600).copied().collect());
        o.trade_routes = (0..40)
            .map(|i| vm::TradeRouteDto {
                from: land[i],
                to: land[i + 200],
                medium: vm::TradeMedium::Lad,
            })
            .collect();
        o.worker_fields = (land.iter().take(icons).copied())
            .map(|hex| vm::WorkerFieldDto { hex, owner_id: me })
            .collect();
        o.selection = Some(vm::SelectionDto {
            hex: unit.hex,
            owner_id: me,
        });
        o.reachable = land.iter().skip(300).take(40).copied().collect();
        let mut out = Self {
            scene,
            dto,
            land,
            map,
            territory: Default::default(),
        };
        out.route_to(5);
        out.show();
        out
    }

    /// Two wonders, a city in revolt and a besieged one. Apart from
    /// [`Self::new`], so the map of the cost measurement stays as it was.
    pub(super) fn add_wonders_and_alerts(&mut self) {
        let owner_id = self.dto.viewer.owner_id;
        self.dto.wonders = ([("piramidy", 2200), ("stonehenge", 2300)].iter())
            .map(|&(id, i)| civ_view_model::PlacedWonderDto {
                wonder_id: id.to_owned(),
                hex: self.land[i],
                owner_id,
                ruin: false,
            })
            .collect();
        self.dto.cities[2].revolt = true;
        self.besiege(3);
        self.show();
    }

    /// A siege of city number `i` with one camp.
    pub(super) fn besiege(&mut self, i: usize) {
        let city = &self.dto.cities[i];
        let siege = civ_view_model::SiegeViewDto {
            city_id: city.id,
            city_hex: city.hex,
            camp_hexes: vec![civ_view_model::overlays::SiegeCampDto {
                hex: civ_view_model::HexCoord::new(city.hex.q + 1, city.hex.r),
                owner_id: self.dto.viewer.owner_id,
            }],
            ready_machines: Vec::new(),
        };
        self.dto.sieges.push(siege);
    }

    /// The hover route to the free hex number `i`.
    pub(super) fn route_to(&mut self, i: usize) {
        let hexes = self.land[i..i + 6].to_vec();
        let turn_stops = vec![civ_view_model::overlays::PathTurnStopDto {
            hex: hexes[5],
            turn: 2,
        }];
        self.dto.overlays.path_route =
            Some(civ_view_model::overlays::PathRouteDto { hexes, turn_stops });
    }

    /// The frame of the DTO, as the client applies it.
    pub(super) fn show(&mut self) {
        let inputs = civ_client::FrameInputs::from_dto_cached(
            &self.map,
            &self.dto,
            &MapUiState::WEB_INITIAL,
            false,
            civ_client::HighlightPriority::Build,
            &mut self.territory,
        );
        let scene = self.scene.client.scene_mut().expect("scene");
        scene.apply(&inputs.expect("inputs")).expect("apply");
    }

    /// Hex number `i` of [`Self::land`] gets the improvement `key`.
    pub(super) fn improve(&mut self, i: usize, key: &str) {
        let at = self.land[i];
        let hexes = &self.map.map().hexes;
        let i = hexes.iter().position(|h| h.coord == at).expect("hex");
        self.dto.hex_state[i].ulepszenia = Some(vec![key.to_owned()]);
    }

    /// Fog of hex number `i` of [`Self::land`].
    pub(super) fn fog(&mut self, i: usize, state: civ_view_model::FogState) {
        let at = self.land[i];
        let hexes = &self.map.map().hexes;
        let i = hexes.iter().position(|h| h.coord == at).expect("hex");
        self.dto.fog.state[i] = state;
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::bridge::{BridgeRequest, EngineCommand};
    use crate::gpu3d::camera::{CameraRig, WindowInput};
    use civ_renderer::decor::placement::sync::DecorSync;
    use civ_renderer::decor::placement::ForestHexInput;
    use civ_renderer::gpu::GpuError;

    fn engine_with_session() -> (SharedEngine, u64) {
        let engine: SharedEngine =
            Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
        let generation = engine
            .lock()
            .expect("engine lock")
            .handle(BridgeRequest::new(
                "gpu3d-test",
                EngineCommand::CreateSession {
                    params: Default::default(),
                },
            ))
            .expect("CreateSession")
            .response
            .session_generation
            .expect("generation");
        (engine, generation)
    }

    #[test]
    fn engine_session_maps_to_a_terrain_scene_and_object_batches() {
        let (engine, generation) = engine_with_session();
        let mut scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        assert_eq!(scene.generation(), generation);
        let (w, h) = scene.map_size();
        assert!(w > 0 && h > 0, "map size comes from the engine map");
        assert!(
            scene.terrain_layers().expect("terrain") > 0,
            "terrain prisms"
        );
        let objects = scene
            .object_batches(&super::initial_zoom_flags())
            .expect("objects");
        // A fresh session may have no city/unit yet; the draw order contract is
        // checked by the renderer tests, here only that the mapping runs.
        assert!(objects.iter().all(|b| !b.label.is_empty()));
        scene.refresh().expect("refresh after a state change");
        assert_eq!(scene.map_size(), (w, h));
    }

    #[test]
    fn stale_or_unknown_generation_is_refused() {
        let (engine, generation) = engine_with_session();
        let err = SessionScene::load(engine, generation + 1000).err();
        assert!(err.is_some(), "an unknown session must not load");
    }

    #[test]
    fn world_camera_follows_the_map_size() {
        let small = world_camera((8, 5), 640, 400);
        let large = world_camera((168, 120), 640, 400);
        assert!(large.far > small.far, "far plane grows with the map");
        assert!(large.dist > small.dist, "start distance grows with the map");
    }

    #[test]
    fn session_renders_offscreen_when_a_gpu_exists() {
        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err @ GpuError::NoAdapter(_)) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d scene render", &err);
                return;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        let (engine, generation) = engine_with_session();
        let scene = SessionScene::load(engine, generation).expect("load");
        let objects = scene
            .object_batches(&super::initial_zoom_flags())
            .expect("objects");
        let camera = world_camera(scene.map_size(), 320, 200);
        let image = scene
            .render(&ctx, 320, 200, &objects, &camera)
            .expect("render");
        assert_eq!((image.width, image.height), (320, 200));
        let first = image.pixel(0, 0).expect("pixel");
        assert!(
            image.data.as_chunks::<4>().0.iter().any(|px| *px != first),
            "the frame holds more than one colour (terrain is drawn)"
        );
        let again = scene
            .render(&ctx, 320, 200, &objects, &camera)
            .expect("render again");
        assert_eq!(image, again, "rendering is deterministic");
        // The GPU path (no readback) holds exactly the same bytes.
        let texture = scene
            .render_texture(&ctx, 320, 200, &objects, &camera)
            .expect("render texture");
        let back = civ_renderer::gpu::read_texture_rgba8(&ctx, &texture, 320, 200)
            .expect("texture readback");
        assert_eq!(back, image, "texture frame == render_world frame");

        // KAMERA-B: the window camera drives the frame. The rig's start
        // camera gives the same frame; after a wheel zoom and a pan the
        // frame differs.
        let (mw, mh) = scene.map_size();
        let mut rig = CameraRig::new(320, 200);
        rig.set_map(mw, mh, 1);
        let start = rig.pick_camera().expect("rig camera");
        let same = scene
            .render(&ctx, 320, 200, &objects, &start)
            .expect("render rig start");
        assert_eq!(same, image, "rig start camera == world_camera frame");
        assert!(rig.apply(&WindowInput::Wheel {
            x: 160.0,
            y: 100.0,
            delta_y: -1.0,
        }));
        rig.apply(&WindowInput::KeyDown { key: "KeyD".into() });
        assert!(rig.tick(0.1));
        let moved = rig.pick_camera().expect("rig camera");
        let panned = scene
            .render(&ctx, 320, 200, &objects, &moved)
            .expect("render panned");
        assert_ne!(panned, image, "the frame changes after zoom + pan");
    }

    /// R-CLAUDE-R3D-TEREN-NATYWNY: the window frame of a fresh 168x120
    /// session (fog on, only the start area known) follows the web fog of
    /// war: no relief solid of an unknown hex, no ocean backdrop while
    /// unknown hexes remain (clear = `FOG_HIDDEN_COLOR`), and the known land
    /// is drawn with its own colours, not the sea colour.
    #[test]
    fn window_frame_hides_unknown_relief_and_shows_known_land() {
        use civ_renderer::gpu::{drawn_instances, fog_hidden_clear_color};
        let (engine, generation) = engine_with_session();
        let scene = SessionScene::load(engine, generation).expect("load");
        let (batches, clear) = scene.world_batches(&[]).expect("batches");
        let map = scene.scene().expect("scene");
        let (fog, _) = map.last_fog().expect("frame fog");
        assert!(fog.fog_on, "a fresh session has the fog of war on");
        assert!(!map.show_ocean_backdrop(), "unknown hexes remain");
        assert_eq!(clear, fog_hidden_clear_color());
        assert!(batches.iter().all(|b| !b.label.starts_with("backdrop:")));
        let zero = civ_renderer::terrain::zero_matrix();
        for layer in &map.terrain().wzgorze {
            let b = batches
                .iter()
                .find(|b| b.label == format!("solid:wzgorze{}", layer.variant))
                .expect("hill batch");
            for (m, h) in b.matrices.iter().zip(&layer.hexes) {
                if !fog.visible.contains(h) && !fog.explored.contains(h) {
                    assert_eq!(*m, zero, "hill of unknown hex {h:?} is hidden");
                }
            }
        }
        assert!(drawn_instances(&batches) > 0, "the known area is drawn");

        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err @ GpuError::NoAdapter(_)) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d window frame", &err);
                return;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        let objects = scene
            .object_batches(&super::initial_zoom_flags())
            .expect("objects");
        let camera = world_camera(scene.map_size(), 1280, 800);
        let image = scene
            .render(&ctx, 1280, 800, &objects, &camera)
            .expect("render");
        if let Ok(path) = std::env::var("CIV_GPU3D_FRAME_PNG") {
            image
                .save_png(std::path::Path::new(&path))
                .expect("save png");
        }
        // The old frame was ~97 % sea-coloured backdrop (0x3f6b80-ish);
        // now no pixel has the backdrop colour and the known land shows
        // green (g > r, g > b).
        let sea = |px: &[u8; 4]| px[0] < 0x50 && (0x60..0x78).contains(&px[1]) && px[2] > 0x78;
        let green = |px: &[u8; 4]| px[1] > px[0] + 10 && px[1] > px[2] + 10;
        let px = image.data.as_chunks::<4>().0.iter();
        let sea_n = px.clone().filter(|p| sea(p)).count();
        let green_n = px.filter(|p| green(p)).count();
        eprintln!("gpu3d window frame: sea-coloured px = {sea_n}, green land px = {green_n}");
        assert_eq!(sea_n, 0, "no ocean backdrop over unknown hexes");
        assert!(green_n > 1000, "the known land is drawn: {green_n}");
    }

    /// R-CLAUDE-R3D-ETYKIETY-HUD: after the first city of a 168x120 session
    /// the window draws the unit stat plates (`unitStatPlate.ts`) and one
    /// city badge per fog-visible city with a visible group
    /// (`cities.ts:542-592`, `isVisible` = `fog_visible`), billboarded over
    /// the city for the frame camera; a fog-hidden city gets none; the badge
    /// LOD follows the camera distance (`setBadgeZoomLod`).
    #[test]
    fn window_labels_plates_and_city_badges_follow_fog_and_camera() {
        use civ_renderer::pick::three::Vec3;
        let (engine, generation) = engine_with_session();
        engine
            .lock()
            .expect("engine lock")
            .handle(BridgeRequest::new(
                "gpu3d-test",
                EngineCommand::FoundFirstCity { position: None },
            ))
            .expect("FoundFirstCity");
        let mut scene = SessionScene::load(engine, generation).expect("load");
        assert_eq!(scene.map_size(), (168, 120), "default session map");
        let frame = scene.client.last_frame().expect("frame").clone();
        assert!(!frame.cities.is_empty(), "the session has cities");
        let models = scene.scene().expect("scene").cities();
        let shown: Vec<String> = frame
            .cities
            .iter()
            .filter(|c| {
                let id = civ_renderer::view::city_id_string(c.id);
                c.fog_visible && models.city(&id).is_some_and(|g| g.visible())
            })
            .map(|c| civ_renderer::view::city_id_string(c.id))
            .collect();
        let hidden = frame.cities.iter().filter(|c| !c.fog_visible).count();
        eprintln!(
            "cities: {} total, {} badge-visible, {hidden} fog-hidden",
            frame.cities.len(),
            shown.len()
        );
        assert!(!shown.is_empty(), "the capital is visible");
        let objects = scene
            .object_batches(&super::initial_zoom_flags())
            .expect("objects");
        let plates = objects
            .iter()
            .filter(|b| b.label.starts_with("plate:"))
            .count();
        eprintln!("plate batches: {plate}", plate = plates);
        assert!(plates > 0, "unit stat plates are drawn");

        let (w, h) = (1280u32, 800u32);
        let models = scene.scene().expect("scene").cities();
        let capital = models.city(&shown[0]).expect("capital group");
        let root = capital.model.local_matrix(civ_renderer::scene::ROOT);
        let target = Vec3::new(root.e[12], root.e[13], root.e[14]);
        let camera = PickCamera {
            target_x: target.x,
            target_z: target.z,
            dist: 12.0,
            ..world_camera(scene.map_size(), w, h)
        };
        let labels = scene.label_batches(&camera, w, h).expect("labels");
        let mut ids: Vec<String> = labels
            .iter()
            .map(|b| b.label.trim_start_matches("badge:").to_owned())
            .collect();
        ids.sort();
        let mut want = shown.clone();
        want.sort();
        assert_eq!(ids, want, "one badge per visible city, none in the fog");
        for b in &labels {
            assert!(!b.material.depth_test, "badges draw over the map");
            assert!(b.texture.is_some(), "badge canvas painted");
        }
        // The capital badge projects above the capital on screen.
        let badge = labels
            .iter()
            .find(|b| b.label == format!("badge:{}", shown[0]))
            .expect("capital badge");
        let m = badge.matrices[0];
        let centre = Vec3::new(f64::from(m[12]), f64::from(m[13]), f64::from(m[14]));
        let px = civ_renderer::gpu::project_to_pixel(centre, &camera, w, h);
        let city_px = civ_renderer::gpu::project_to_pixel(target, &camera, w, h);
        eprintln!("capital px {city_px:?}, badge px {px:?}");
        let (px, city_px) = (
            px.expect("badge on screen"),
            city_px.expect("city on screen"),
        );
        assert!(px[1] < city_px[1], "badge above the city");
        assert!(
            (px[0] - city_px[0]).abs() < 2.0,
            "badge centred over the city"
        );

        let lod0 = scene.badges().lod_level();
        assert!(
            !scene.set_badge_zoom_lod(200.0).expect("lod"),
            "far = level 0"
        );
        assert!(scene.set_badge_zoom_lod(4.0).expect("lod"));
        assert_ne!(scene.badges().lod_level(), lod0, "near camera = other LOD");
        assert!(!scene.set_badge_zoom_lod(4.0).expect("lod"), "same level");
        assert!(
            scene
                .badges()
                .chips()
                .iter()
                .all(|c| c.key.ends_with("|l2")),
            "badges rebuilt at the near LOD"
        );
        let far = scene.label_batches(&camera, w, h).expect("labels");
        assert_eq!(far.len(), labels.len());

        // INTEG JAKOSC x ETYKIETY: a mapDetailQuality change rebuilds the
        // terrain and city models; the badges follow the new models and
        // keep the camera badge LOD (no reset to level 0).
        let lod_near = scene.badges().lod_level();
        let detail = if scene.quality().map_detail_quality == QualityTier::Low {
            QualityTier::High
        } else {
            QualityTier::Low
        };
        let render = scene.quality().render_quality;
        assert!(scene.set_quality(render, detail).expect("detail"));
        assert_eq!(scene.badges().lod_level(), lod_near, "badge LOD kept");
        let rebuilt = scene.label_batches(&camera, w, h).expect("labels");
        assert_eq!(rebuilt.len(), labels.len(), "badges after a rebuild");
        scene.refresh().expect("refresh");
        assert_eq!(
            scene.label_batches(&camera, w, h).expect("labels").len(),
            labels.len(),
            "badges after a refresh"
        );

        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err @ GpuError::NoAdapter(_)) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d labels frame", &err);
                return;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        assert!(scene.set_badge_zoom_lod(camera.dist).is_ok());
        let labels = scene.label_batches(&camera, w, h).expect("labels");
        let without = scene.render(&ctx, w, h, &objects, &camera).expect("render");
        let mut with = objects.clone();
        with.extend(labels);
        let image = scene.render(&ctx, w, h, &with, &camera).expect("render");
        for (var, img) in [
            ("CIV_GPU3D_LABELS_BEFORE_PNG", &without),
            ("CIV_GPU3D_LABELS_AFTER_PNG", &image),
        ] {
            if let Ok(path) = std::env::var(var) {
                img.save_png(std::path::Path::new(&path)).expect("png");
            }
        }
        let diff = image
            .data
            .as_chunks::<4>()
            .0
            .iter()
            .zip(without.data.as_chunks::<4>().0.iter())
            .filter(|(a, b)| a != b)
            .count();
        eprintln!("pixels changed by the badges: {diff}");
        assert!(diff > 200, "the badges are drawn: {diff}");
    }

    /// R-CLAUDE-R3D-RZEKI-OKNO-LOD: the window path of a fresh 168x120
    /// session draws the river ribbons like the web: under the fog of war of
    /// the frame (`riverHidden = isHidden && !riverRevealKeys.has`), with the
    /// start reveal keys of the engine (`startRevealKeysForRiverFog`), and
    /// only while `zoomFlags.rivers` (LOD 0-3; off at level 4).
    #[test]
    fn window_rivers_follow_fog_reveal_keys_and_zoom_lod() {
        use civ_renderer::gpu::{river_batches, RiverFog, RIVER_LABEL};
        let (engine, generation) = engine_with_session();
        let scene = SessionScene::load(engine, generation).expect("load");
        assert_eq!(scene.map_size(), (168, 120), "default session map");
        let map = scene.scene().expect("scene");
        let (fog, land_reveal) = map.last_fog().expect("frame fog");
        let reveal = map.last_river_reveal_keys();
        assert!(fog.fog_on);
        assert!(
            !scene.rivers.entries.is_empty(),
            "the session map has rivers"
        );
        let count = |b: &[SharedBatch]| -> (usize, usize) {
            let r: Vec<_> = b
                .iter()
                .filter(|b| b.label.starts_with(RIVER_LABEL))
                .collect();
            (r.len(), r.iter().map(|b| b.indices.len()).sum())
        };
        let full = count(&share(river_batches(&scene.rivers, &RiverFog::off())));
        let no_keys = count(&share(river_batches(
            &scene.rivers,
            &RiverFog::from_sets(fog, scene.hexes.iter().copied(), land_reveal, None),
        )));
        let lod0 = initial_zoom_flags();
        let objects = scene.object_batches(&lod0).expect("objects");
        let window = count(&objects);
        eprintln!(
            "rivers: entries = {}, full (no fog) = {full:?}, fog without keys = {no_keys:?}, \
             window (fog + reveal keys {}) = {window:?}",
            scene.rivers.entries.len(),
            reveal.map_or(0, std::collections::HashSet::len),
        );
        assert!(
            window.1 < full.1,
            "rivers under the unknown area are hidden"
        );
        assert!(window.1 >= no_keys.1, "reveal keys only add river quads");
        if let Some(keys) = reveal {
            assert!(!keys.is_empty(), "start reveal circle");
        }

        // Zoom LOD: rivers on at levels 0-3, off at level 4 (`zoomLod.ts`).
        let (min_d, max_d) = (10.0, 110.0);
        for (dist, on) in [(10.0, true), (60.0, true), (85.0, true), (110.0, false)] {
            let z = zoom_flags_at(dist, min_d, max_d);
            assert_eq!(z.rivers, on, "zoomFlags.rivers at dist {dist}");
            let n = count(&scene.object_batches(&z).expect("objects")).0;
            assert_eq!(n > 0, on && window.0 > 0, "river batches at dist {dist}");
        }
        let far = scene
            .object_batches(&zoom_flags_at(max_d, min_d, max_d))
            .expect("objects");
        assert_eq!(count(&far), (0, 0), "no river at LOD 4");
        // Beside the rivers only the forest / desert decor is LOD-gated.
        let decor = |b: &&SharedBatch| {
            let mut kinds = FOREST.iter().chain(&DESERT);
            kinds.any(|k| b.label.starts_with(k))
        };
        assert_eq!(far.iter().filter(decor).count(), 0, "no decor at LOD 4");
        assert_eq!(
            far.len(),
            objects.len() - window.0 - objects.iter().filter(decor).count(),
            "only rivers and decor are LOD-gated"
        );

        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err @ GpuError::NoAdapter(_)) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d window rivers", &err);
                return;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        // Close-up over the visible rivers (the whole-map start camera is at
        // the far LOD and the start-area rivers are sub-pixel there).
        let (mut sx, mut sz, mut n) = (0.0_f64, 0.0_f64, 0.0_f64);
        for b in objects.iter().filter(|b| b.label.starts_with(RIVER_LABEL)) {
            for &i in &b.indices {
                let i = i as usize * 3;
                sx += f64::from(b.positions[i]);
                sz += f64::from(b.positions[i + 2]);
                n += 1.0;
            }
        }
        let rect = ClientRect {
            left: 0.0,
            top: 0.0,
            width: 1280.0,
            height: 800.0,
        };
        let mut controller = CameraController::for_world_map(168, 120, rect);
        controller.focus_at(sx / n.max(1.0), sz / n.max(1.0), Some(18.0));
        let (dmin, dmax) = controller.dist_limits();
        assert!(
            zoom_flags_at(controller.focus_state().dist, dmin, dmax).rivers,
            "rivers on at the close-up distance"
        );
        let camera = controller.pick_camera(far_clip_roblox(168, 120));
        let with = scene
            .render(&ctx, 1280, 800, &objects, &camera)
            .expect("render");
        let without = scene
            .render(&ctx, 1280, 800, &far, &camera)
            .expect("render");
        if let Ok(dir) = std::env::var("CIV_GPU3D_RIVERS_DIR") {
            let dir = std::path::Path::new(&dir);
            with.save_png(&dir.join("okno-rzeki-lod0.png"))
                .expect("png");
            without
                .save_png(&dir.join("okno-rzeki-lod4.png"))
                .expect("png");
        }
        let diff = with
            .data
            .as_chunks::<4>()
            .0
            .iter()
            .zip(without.data.as_chunks::<4>().0.iter())
            .filter(|(a, b)| a != b)
            .count();
        eprintln!("gpu3d window rivers: px differing LOD0 vs LOD4 = {diff}");
        if window.1 > 0 {
            assert!(diff > 0, "visible rivers change the frame");
        }
    }

    /// R-CLAUDE-R3D-JAKOSC-PRESETY-20261222: the quality settings of the
    /// session drive the window effects (`resolveRenderPreset`); a change
    /// switches them without reloading the session, and the three presets
    /// give different frames (offscreen PNGs with `CIV_GPU3D_QUALITY_DIR`).
    #[test]
    fn quality_presets_drive_window_effects() {
        use civ_renderer::pick::hex::{axial_to_world, HEX_R};
        let (engine, generation) = engine_with_session();
        let mut scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        // Defaults of StartGameParams: render medium, detail medium.
        assert_eq!(scene.quality().render_quality, QualityTier::Medium);
        assert_eq!(scene.quality().map_detail_quality, QualityTier::Medium);
        // 168 x 120 > LARGE_MAP_LITE_HEX_THRESHOLD: robloxLite on every tier.
        assert!(scene.quality().roblox_lite());
        let clouds = |s: &SessionScene| {
            s.world_batches(&[])
                .expect("batches")
                .0
                .iter()
                .filter(|b| b.label.starts_with(civ_renderer::gpu::SKY_LABEL))
                .count()
        };
        assert_eq!(clouds(&scene), 14 * 5, "robloxLite clouds");

        let tiers = [
            ("niska", QualityTier::Low),
            ("srednia", QualityTier::Medium),
            ("wysoka", QualityTier::High),
        ];
        for (_, t) in tiers {
            scene.set_quality(t, QualityTier::Medium).expect("set");
            scene.set_zoom_shadows(true);
            let fx = scene.frame_effects().expect("fx");
            assert_eq!(fx.shadow.is_some(), t == QualityTier::High, "{t:?}");
            scene.set_zoom_shadows(false);
            assert!(scene.frame_effects().expect("fx").shadow.is_none());
            // Fresh session: unknown hexes remain, scene.fog = null.
            assert!(scene.frame_effects().expect("fx").fog.is_none());
        }
        assert!(!scene
            .set_quality(QualityTier::High, QualityTier::Medium)
            .expect("same"));
        // A detail change rebuilds the terrain of the same session.
        assert!(scene
            .set_quality(QualityTier::High, QualityTier::Low)
            .expect("detail"));
        assert_eq!(scene.generation(), generation);
        assert_eq!(scene.quality().map_detail_quality, QualityTier::Low);

        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err @ GpuError::NoAdapter(_)) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d quality presets", &err);
                return;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        // The web sun shadow box is fixed around the world origin
        // (`sun.target` = (0, 0, 0), half extent `max(70, maxDim * R *
        // 0.55)`, `scene.ts:1678-1691`), so on 168 x 120 the start area may
        // lie outside it (as in the web). The frames use the 8 x 5 fixture
        // session, which lies inside the box, with the bundled web preset
        // (`bundledMapQualityPreset`: render = detail = the menu tier).
        let engine: SharedEngine = Arc::new(Mutex::new(EngineBridge::new(
            CivEngineAdapter::with_fixture_map(),
        )));
        let generation = engine
            .lock()
            .expect("engine lock")
            .handle(BridgeRequest::new(
                "gpu3d-quality",
                EngineCommand::CreateSession {
                    params: Default::default(),
                },
            ))
            .expect("CreateSession")
            .response
            .session_generation
            .expect("generation");
        let mut scene = SessionScene::load(engine, generation).expect("load fixture");
        let (mw, mh) = scene.map_size();
        // Close-up (zoom level 0) over the known start area.
        let map = scene.scene().expect("scene");
        let (fog, _) = map.last_fog().expect("fog");
        let known: Vec<_> = fog.visible.iter().copied().collect();
        assert!(!known.is_empty());
        let (mut sx, mut sz) = (0.0, 0.0);
        for h in &known {
            let (x, z) = axial_to_world(*h, HEX_R);
            sx += x;
            sz += z;
        }
        #[allow(clippy::cast_precision_loss)]
        let n = known.len() as f64;
        let rect = ClientRect {
            left: 0.0,
            top: 0.0,
            width: 960.0,
            height: 600.0,
        };
        // The web start camera of the fixture map (zoom level 0) looks at
        // the start area from above the clouds.
        let mut controller = CameraController::for_world_map(mw, mh, rect);
        let start = controller.focus_state().dist;
        controller.focus_at(sx / n, sz / n, Some(start));
        let (dmin, dmax) = controller.dist_limits();
        let zoom = zoom_flags_at(controller.focus_state().dist, dmin, dmax);
        assert!(zoom.shadows, "zoom level 0 allows shadows");
        let camera = controller.pick_camera(far_clip_roblox(mw, mh));
        let mut frames = Vec::new();
        for (name, t) in tiers {
            scene.set_quality(t, t).expect("set");
            assert_eq!(
                scene.quality().roblox_lite(),
                t == QualityTier::Low,
                "{t:?}"
            );
            scene.set_zoom_shadows(zoom.shadows);
            let objects = scene.object_batches(&zoom).expect("objects");
            let image = scene
                .render(&ctx, 960, 600, &objects, &camera)
                .expect("render");
            if let Ok(dir) = std::env::var("CIV_GPU3D_QUALITY_DIR") {
                image
                    .save_png(&std::path::Path::new(&dir).join(format!("jakosc-{name}.png")))
                    .expect("png");
            }
            frames.push(image);
        }
        let diff = |a: &RgbaImage, b: &RgbaImage| {
            a.data
                .as_chunks::<4>()
                .0
                .iter()
                .zip(b.data.as_chunks::<4>().0.iter())
                .filter(|(x, y)| x != y)
                .count()
        };
        let low_mid = diff(&frames[0], &frames[1]);
        let mid_high = diff(&frames[1], &frames[2]);
        eprintln!("gpu3d quality: px differing low/medium = {low_mid}, medium/high = {mid_high}");
        // low vs medium: only robloxLite (terrain meshes, 14 vs 36 clouds)
        // and GPU options the offscreen frame does not use (pixel ratio).
        assert!(mid_high > 0, "high draws sun shadows");
    }

    /// R-CLAUDE-R3D-MIASTO-OKNO: after `FoundFirstCity` on a 168x120 session
    /// every fog-visible city has its model batches (`city:<id>#...`) in the
    /// window object list, placed on the city hex, and the model changes the
    /// pixels around the city in the offscreen window frame (diagnosis: the
    /// level-1 model `P1` is a campfire + tipi of r <= 0.42, partly behind
    /// the garrison token at `CITY_UNIT_OFFSET`, as in the web).
    #[test]
    fn window_draws_city_models_of_the_live_session() {
        use civ_renderer::pick::three::Vec3;
        let (engine, generation) = engine_with_session();
        engine
            .lock()
            .expect("engine lock")
            .handle(BridgeRequest::new(
                "gpu3d-test",
                EngineCommand::FoundFirstCity { position: None },
            ))
            .expect("FoundFirstCity");
        let scene = SessionScene::load(engine, generation).expect("load");
        let frame = scene.client.last_frame().expect("frame").clone();
        let models = scene.scene().expect("scene").cities();
        let visible: Vec<String> = frame
            .cities
            .iter()
            .filter(|c| c.fog_visible)
            .map(|c| civ_renderer::view::city_id_string(c.id))
            .collect();
        assert!(!visible.is_empty(), "the capital is fog-visible");
        let objects = scene
            .object_batches(&super::initial_zoom_flags())
            .expect("objects");
        let capital = models.city(&visible[0]).expect("capital group");
        let root = capital.model.local_matrix(civ_renderer::scene::ROOT);
        let target = Vec3::new(root.e[12], root.e[13], root.e[14]);
        for id in &visible {
            let pre = format!("city:{id}#");
            let mine: Vec<&SharedBatch> = objects
                .iter()
                .filter(|b| b.label.starts_with(&pre))
                .collect();
            let tris: usize = mine.iter().map(|b| b.indices.len() / 3).sum();
            let inst: usize = mine.iter().map(|b| b.matrices.len()).sum();
            let (mut lo, mut hi) = ([f32::MAX; 3], [f32::MIN; 3]);
            for b in &mine {
                for m in &b.matrices {
                    for v in b.positions.as_chunks::<3>().0 {
                        for k in 0..3 {
                            let w = m[k] * v[0] + m[4 + k] * v[1] + m[8 + k] * v[2] + m[12 + k];
                            lo[k] = lo[k].min(w);
                            hi[k] = hi[k].max(w);
                        }
                    }
                }
            }
            eprintln!(
                "city {id}: batches {} tris {tris} instances {inst} visible {} world box {lo:?}..{hi:?}",
                mine.len(),
                models.city(id).is_some_and(|g| g.visible())
            );
            assert!(!mine.is_empty() && inst > 0, "model of {id} drawn");
            // Level 1 of `miasto-kamien.ts` (P1 = 176 tri: campfire + tipi).
            assert_eq!(tris, 176, "level-1 stone-age settlement of {id}");
        }
        eprintln!("capital root {target:?}");
        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err @ GpuError::NoAdapter(_)) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d city models", &err);
                return;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        let (w, h) = (1280u32, 800u32);
        let camera = PickCamera {
            target_x: target.x,
            target_z: target.z,
            dist: 12.0,
            ..world_camera(scene.map_size(), w, h)
        };
        let without: Vec<SharedBatch> = objects
            .iter()
            .filter(|b| !b.label.starts_with("city:"))
            .cloned()
            .collect();
        let with = scene.render(&ctx, w, h, &objects, &camera).expect("render");
        let bare = scene.render(&ctx, w, h, &without, &camera).expect("render");
        if let Ok(dir) = std::env::var("CIV_GPU3D_CITY_DIR") {
            let dir = std::path::Path::new(&dir);
            with.save_png(&dir.join("okno-miasto.png")).expect("png");
            bare.save_png(&dir.join("okno-bez-modelu.png"))
                .expect("png");
        }
        let px = civ_renderer::gpu::project_to_pixel(target, &camera, w, h).expect("on screen");
        let (cx, cy) = (px[0] as i64, px[1] as i64);
        let mut near = 0;
        let mut all = 0;
        for (i, (a, b)) in with
            .data
            .as_chunks::<4>()
            .0
            .iter()
            .zip(bare.data.as_chunks::<4>().0.iter())
            .enumerate()
        {
            if a != b {
                all += 1;
                let (x, y) = ((i as i64) % i64::from(w), (i as i64) / i64::from(w));
                if (x - cx).abs() < 150 && (y - cy).abs() < 150 {
                    near += 1;
                }
            }
        }
        eprintln!("city model px: {all} changed, {near} within 150 px of the capital {px:?}");
        assert!(near > 100, "the city model is drawn at the capital: {near}");
    }

    /// R-CLAUDE-R3D-MIASTO-OKNO: the revolt `!` sprite (`cities.ts:812-831`)
    /// and the siege marker (`refreshSiegeMarkers`, `main.ts:17521-17527`)
    /// of the capital are drawn by the window path once the frame carries
    /// `revolt` / a `SiegeViewDto`; without them nothing is added.
    #[test]
    fn window_draws_revolt_and_siege_icons_over_the_city() {
        use civ_client::FrameInputs;
        use civ_renderer::pick::three::Vec3;
        let (engine, generation) = engine_with_session();
        engine
            .lock()
            .expect("engine lock")
            .handle(BridgeRequest::new(
                "gpu3d-test",
                EngineCommand::FoundFirstCity { position: None },
            ))
            .expect("FoundFirstCity");
        let mut scene = SessionScene::load(engine, generation).expect("load");
        let (w, h) = (1280u32, 800u32);
        let mut dto = scene.client.last_frame().expect("frame").clone();
        let capital = dto
            .cities
            .iter()
            .position(|c| c.fog_visible)
            .expect("visible capital");
        let id = civ_renderer::view::city_id_string(dto.cities[capital].id);
        let root = scene
            .scene()
            .expect("scene")
            .cities()
            .city(&id)
            .expect("capital group")
            .model
            .local_matrix(civ_renderer::scene::ROOT);
        let target = Vec3::new(root.e[12], root.e[13], root.e[14]);
        let camera = PickCamera {
            target_x: target.x,
            target_z: target.z,
            dist: 12.0,
            ..world_camera(scene.map_size(), w, h)
        };
        let before = scene.city_alert_batches(&camera, w, h).expect("alerts");
        assert!(before.is_empty(), "no revolt / siege at the start");

        dto.cities[capital].revolt = true;
        dto.sieges = vec![civ_view_model::SiegeViewDto {
            city_id: dto.cities[capital].id,
            city_hex: dto.cities[capital].hex,
            camp_hexes: Vec::new(),
            ready_machines: Vec::new(),
        }];
        let inputs = FrameInputs::from_dto(
            scene.client.map().expect("map"),
            &dto,
            &MapUiState::WEB_INITIAL,
            false,
        )
        .expect("frame inputs");
        scene
            .client
            .scene_mut()
            .expect("scene")
            .apply(&inputs)
            .expect("apply");
        let alerts = scene.city_alert_batches(&camera, w, h).expect("alerts");
        // R-CLAUDE-R3D-PICK-TEREN: the siege marker data is built once per
        // siege state; further frames (also with another camera) reuse it.
        let rebuilds = scene.siege_rebuilds();
        let moved = PickCamera {
            dist: 14.0,
            ..camera
        };
        for cam in [&camera, &moved, &camera] {
            let again = scene.city_alert_batches(cam, w, h).expect("alerts");
            assert_eq!(again.len(), alerts.len());
        }
        assert_eq!(
            scene.siege_rebuilds(),
            rebuilds,
            "0 rebuilds of the siege markers without a state change"
        );
        let labels: Vec<&str> = alerts.iter().map(|b| b.label.as_str()).collect();
        eprintln!("alert batches: {labels:?}");
        assert!(
            labels
                .iter()
                .any(|l| l.starts_with(&format!("revolt:{id}/sprite#"))),
            "revolt sprite of the capital"
        );
        assert!(
            labels.iter().any(|l| l.starts_with(&format!("siege:{id}"))),
            "siege marker of the capital"
        );
        let revolt = alerts
            .iter()
            .find(|b| b.label.starts_with("revolt:"))
            .expect("revolt");
        assert!(revolt.texture.is_some(), "revolt glyph painted");
        assert!(!revolt.material.depth_test, "revolt icon over the map");

        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err @ GpuError::NoAdapter(_)) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d city alerts", &err);
                return;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        let objects = scene
            .object_batches(&super::initial_zoom_flags())
            .expect("objects");
        let bare = scene.render(&ctx, w, h, &objects, &camera).expect("render");
        let mut with = objects.clone();
        with.extend(alerts);
        let image = scene.render(&ctx, w, h, &with, &camera).expect("render");
        if let Ok(dir) = std::env::var("CIV_GPU3D_CITY_DIR") {
            let dir = std::path::Path::new(&dir);
            image
                .save_png(&dir.join("okno-bunt-oblezenie.png"))
                .expect("png");
        }
        let diff = image
            .data
            .as_chunks::<4>()
            .0
            .iter()
            .zip(bare.data.as_chunks::<4>().0.iter())
            .filter(|(a, b)| a != b)
            .count();
        eprintln!("pixels changed by the revolt / siege icons: {diff}");
        assert!(diff > 500, "the icons are drawn: {diff}");
    }

    /// R-CLAUDE-R3D-ZAZNACZENIE-3D: on a 168x120 session after the first
    /// city, a unit selected by the game UI (`EngineCommand::SelectUnit`,
    /// MAPA-KLIK) reaches the window frame: the selection ring on its hex,
    /// one highlight disc per hex of the engine reachable range
    /// (`reachable_overlay`, `main.ts:7119-7132`) and, with the cursor on a
    /// reachable hex, the route tube to it (`refreshHoverPathPreview`). The
    /// offscreen frame around the unit changes; with `CIV_GPU3D_SELECTION_DIR`
    /// the before / after frames are written there.
    #[test]
    fn window_frame_shows_selection_reachable_range_and_route() {
        use civ_engine::domain::overlays_view::reachable_overlay;
        use civ_renderer::gpu::{HIGHLIGHT_LABEL, ROUTE_LABEL, SELECTION_LABEL};
        let (engine, generation) = engine_with_session();
        engine
            .lock()
            .expect("engine lock")
            .handle(BridgeRequest::new(
                "gpu3d-test",
                EngineCommand::FoundFirstCity { position: None },
            ))
            .expect("FoundFirstCity");
        let mut scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        assert_eq!(scene.map_size(), (168, 120), "default session map");
        let zoom = super::initial_zoom_flags();
        let count = |b: &[SharedBatch], p: &str| {
            b.iter()
                .filter(|x| x.label.starts_with(p))
                .map(|x| x.matrices.len().max(1))
                .sum::<usize>()
        };
        let before = scene.object_batches(&zoom).expect("objects");
        assert_eq!(
            count(&before, SELECTION_LABEL),
            0,
            "no selection at the start"
        );
        assert_eq!(count(&before, HIGHLIGHT_LABEL), 0);
        assert_eq!(count(&before, ROUTE_LABEL), 0);

        // The first player unit with a non-empty reachable range.
        let frame = scene.client.last_frame().expect("frame").clone();
        let me = frame.viewer.owner_id;
        let mut picked = None;
        for u in frame.units.iter().filter(|u| u.owner_id == me) {
            let id = u.id.get();
            engine
                .lock()
                .expect("engine lock")
                .handle(BridgeRequest::new(
                    "gpu3d-test",
                    EngineCommand::SelectUnit { unit_id: id },
                ))
                .expect("SelectUnit");
            let reach = reachable_overlay(engine.lock().expect("lock").adapter().state());
            if !reach.is_empty() {
                picked = Some((id, u.hex, reach));
                break;
            }
        }
        let (unit_id, unit_hex, reach) = picked.expect("a player unit can move");
        scene.refresh().expect("refresh after SelectUnit");
        assert_eq!(scene.client.ui().frame_ui.selected_unit_id, Some(unit_id));
        let frame = scene.client.last_frame().expect("frame").clone();
        let sel = frame.overlays.selection.expect("frame selection");
        assert_eq!(sel.hex, unit_hex, "ring on the unit hex");
        let mut want: Vec<(i32, i32)> = reach.iter().map(|h| (h.q, h.r)).collect();
        want.sort_unstable();
        want.dedup();
        let units = scene.scene().expect("scene").units();
        let hl = units.highlight().expect("reachable highlight");
        let mut got: Vec<(i32, i32)> = hl.hexes.iter().map(|h| (h.q, h.r)).collect();
        got.sort_unstable();
        assert_eq!(got, want, "highlight discs == engine reachable range");
        let selected = scene.object_batches(&zoom).expect("objects");
        eprintln!(
            "unit {unit_id} at {unit_hex:?}: reachable {} hexes, discs {}",
            want.len(),
            count(&selected, HIGHLIGHT_LABEL)
        );
        assert_eq!(count(&selected, HIGHLIGHT_LABEL), want.len());
        assert_eq!(count(&selected, SELECTION_LABEL), 1);

        // Cursor on the farthest reachable hex: the route preview.
        let target = reach
            .iter()
            .copied()
            .max_by_key(|h| (h.q - unit_hex.q).abs() + (h.r - unit_hex.r).abs())
            .expect("target");
        scene
            .set_hover_hex(Some(HexCoord::new(target.q, target.r)))
            .expect("hover");
        let frame = scene.client.last_frame().expect("frame").clone();
        let route = frame.overlays.path_route.expect("route to the hover hex");
        assert_eq!(
            route.hexes.first(),
            Some(&unit_hex),
            "route starts at the unit"
        );
        assert_eq!(
            route.hexes.last().map(|h| (h.q, h.r)),
            Some((target.q, target.r))
        );
        let routed = scene.object_batches(&zoom).expect("objects");
        let tube_dots_dest = route.hexes.len().saturating_sub(2) + 2;
        assert_eq!(
            count(&routed, ROUTE_LABEL),
            tube_dots_dest,
            "tube + dots + torus"
        );

        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err @ GpuError::NoAdapter(_)) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d selection frame", &err);
                return;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        let (w, h) = (1280u32, 800u32);
        let (x, z) = civ_renderer::pick::hex::axial_to_world(
            HexCoord::new(unit_hex.q, unit_hex.r),
            civ_renderer::pick::hex::HEX_R,
        );
        let camera = PickCamera {
            target_x: x,
            target_z: z,
            dist: 14.0,
            ..world_camera(scene.map_size(), w, h)
        };
        let img_before = scene.render(&ctx, w, h, &before, &camera).expect("before");
        let img_after = scene.render(&ctx, w, h, &routed, &camera).expect("after");
        if let Ok(dir) = std::env::var("CIV_GPU3D_SELECTION_DIR") {
            let dir = std::path::Path::new(&dir);
            img_before
                .save_png(&dir.join("selection-before.png"))
                .expect("png");
            img_after
                .save_png(&dir.join("selection-after.png"))
                .expect("png");
        }
        let diff = img_before
            .data
            .as_chunks::<4>()
            .0
            .iter()
            .zip(img_after.data.as_chunks::<4>().0.iter())
            .filter(|(a, b)| a != b)
            .count();
        eprintln!("pixels changed by selection + range + route: {diff}");
        assert!(diff > 2000, "the overlays are drawn: {diff}");

        // Clearing the selection (`clearPlayerUnitSelection`) removes every
        // overlay from the frame.
        scene.select_unit(None).expect("deselect");
        let cleared = scene.object_batches(&zoom).expect("objects");
        assert_eq!(count(&cleared, SELECTION_LABEL), 0);
        assert_eq!(count(&cleared, HIGHLIGHT_LABEL), 0);
        assert_eq!(count(&cleared, ROUTE_LABEL), 0);
    }

    /// R-CLAUDE-R3D-ZAZNACZENIE-B on a 168x120 session after the first
    /// city: (1) the turn labels of the route preview (one sprite per turn
    /// stop, text = turn number, `units.ts:6666-6711`), (2) the window
    /// cursor picks the hover hex (`pick_hex` -> `set_hover_hex`, route to
    /// the hex under the cursor), (3) `EngineCommand::ClearSelection`
    /// clears the overlays for good (a later refresh keeps them cleared).
    /// With `CIV_GPU3D_SELECTION_DIR` the frame with the labels is written
    /// there (`selection-turns.png`, `selection-cleared.png`).
    #[test]
    #[allow(clippy::too_many_lines)]
    fn window_route_turn_labels_hover_pick_and_clear_selection() {
        use civ_renderer::gpu::sprites::ROUTE_TURN_LABEL;
        use civ_renderer::gpu::{HIGHLIGHT_LABEL, ROUTE_LABEL, SELECTION_LABEL};
        let (engine, generation) = engine_with_session();
        let send = |cmd: EngineCommand| {
            engine
                .lock()
                .expect("engine lock")
                .handle(BridgeRequest::new("gpu3d-test", cmd))
                .map(|_| ())
        };
        send(EngineCommand::FoundFirstCity { position: None }).expect("FoundFirstCity");
        let mut scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        assert_eq!(scene.map_size(), (168, 120));
        let frame = scene.client.last_frame().expect("frame").clone();
        let me = frame.viewer.owner_id;
        let unit = frame
            .units
            .iter()
            .find(|u| u.owner_id == me)
            .expect("a player unit")
            .clone();
        send(EngineCommand::SelectUnit {
            unit_id: unit.id.get(),
        })
        .expect("SelectUnit");
        scene.refresh().expect("refresh");
        assert_eq!(scene.selected_unit(), Some(unit.id.get()));
        let (w, h) = (1280u32, 800u32);
        let map_size = scene.map_size();
        let camera_at = |q: i32, r: i32| {
            let (x, z) = civ_renderer::pick::hex::axial_to_world(
                HexCoord::new(q, r),
                civ_renderer::pick::hex::HEX_R,
            );
            PickCamera {
                target_x: x,
                target_z: z,
                dist: 14.0,
                ..world_camera(map_size, w, h)
            }
        };

        // (1) A hover hex a few turns away: one label per turn stop.
        let mut multi = None;
        'search: for d in 3..=8 {
            for (dq, dr) in [(d, 0), (-d, 0), (0, d), (0, -d), (d, -d), (-d, d)] {
                let target = HexCoord::new(unit.hex.q + dq, unit.hex.r + dr);
                if !scene.hexes.contains(&target) {
                    continue;
                }
                scene.set_hover_hex(Some(target)).expect("hover");
                let f = scene.client.last_frame().expect("frame");
                if let Some(route) = f.overlays.path_route.as_ref() {
                    if route.turn_stops.len() >= 2 {
                        multi = Some((target, route.clone()));
                        break 'search;
                    }
                }
            }
        }
        let (target, route) = multi.expect("a route of two or more turns");
        let camera = camera_at(target.q, target.r);
        let labels = scene
            .route_label_batches(&camera, w, h)
            .expect("route labels");
        let want: Vec<String> = route
            .turn_stops
            .iter()
            .map(|s| s.turn.to_string())
            .collect();
        let got: Vec<String> = labels
            .iter()
            .map(|b| {
                assert!(b.label.starts_with(ROUTE_TURN_LABEL), "{}", b.label);
                b.label.rsplit(':').next().unwrap_or_default().to_owned()
            })
            .collect();
        eprintln!(
            "route to {target:?}: {} hexes, turn labels {got:?}",
            route.hexes.len()
        );
        assert_eq!(got, want, "one label per turn stop, text = turn");
        assert_eq!(
            labels.len(),
            route.turn_stops.len(),
            "label count == turns of the route"
        );
        let last_turn = route.turn_stops.last().map(|s| s.turn).expect("stops");
        assert!(last_turn >= 2, "a multi-turn route");
        assert!(labels.iter().all(|b| !b.material.depth_test));
        assert!(labels.iter().all(|b| b.render_order == 12));

        // (2) The cursor in the middle of a window looking at a hex picks it.
        let rect = ClientRect {
            left: 0.0,
            top: 0.0,
            width: f64::from(w),
            height: f64::from(h),
        };
        let other = route.hexes[route.hexes.len() / 2];
        let other = HexCoord::new(other.q, other.r);
        let picked = scene
            .pick_hex(
                &camera_at(other.q, other.r),
                &rect,
                f64::from(w) / 2.0,
                f64::from(h) / 2.0,
            )
            .expect("pick");
        assert_eq!(picked, Some(other), "cursor at the screen centre");
        assert_eq!(
            scene
                .pick_hex(&camera_at(other.q, other.r), &rect, -5000.0, -5000.0)
                .expect("pick"),
            None,
            "off the map: no hover"
        );
        scene.set_hover_hex(picked).expect("hover from the cursor");
        let hovered = scene.client.last_frame().expect("frame").clone();
        let r2 = hovered
            .overlays
            .path_route
            .expect("route to the picked hex");
        assert_eq!(
            r2.hexes.last().map(|h| (h.q, h.r)),
            Some((other.q, other.r))
        );
        assert_eq!(scene.hover_hex(), Some(other));

        // Frames: route with turn labels.
        scene.set_hover_hex(Some(target)).expect("hover back");
        let zoom = super::initial_zoom_flags();
        let mut objects = scene.object_batches(&zoom).expect("objects");
        objects.extend(scene.route_label_batches(&camera, w, h).expect("labels"));

        // (3) ClearSelection: overlays gone, and a refresh keeps them gone.
        send(EngineCommand::ClearSelection).expect("ClearSelection");
        scene.refresh().expect("refresh after ClearSelection");
        scene.refresh().expect("second refresh");
        assert_eq!(scene.selected_unit(), None);
        let count =
            |b: &[SharedBatch], p: &str| b.iter().filter(|x| x.label.starts_with(p)).count();
        let cleared = scene.object_batches(&zoom).expect("objects");
        assert_eq!(count(&cleared, SELECTION_LABEL), 0);
        assert_eq!(count(&cleared, HIGHLIGHT_LABEL), 0);
        assert_eq!(count(&cleared, ROUTE_LABEL), 0);
        assert!(scene
            .route_label_batches(&camera, w, h)
            .expect("labels")
            .is_empty());

        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err @ GpuError::NoAdapter(_)) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d route turn labels frame", &err);
                return;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        let img_turns = scene.render(&ctx, w, h, &objects, &camera).expect("turns");
        let img_cleared = scene
            .render(&ctx, w, h, &cleared, &camera)
            .expect("cleared");
        if let Ok(dir) = std::env::var("CIV_GPU3D_SELECTION_DIR") {
            let dir = std::path::Path::new(&dir);
            img_turns
                .save_png(&dir.join("selection-turns.png"))
                .expect("png");
            img_cleared
                .save_png(&dir.join("selection-cleared.png"))
                .expect("png");
        }
        let diff = img_turns
            .data
            .as_chunks::<4>()
            .0
            .iter()
            .zip(img_cleared.data.as_chunks::<4>().0.iter())
            .filter(|(a, b)| a != b)
            .count();
        eprintln!("pixels changed by the route + turn labels: {diff}");
        assert!(diff > 1000, "route and labels drawn: {diff}");
    }

    /// The window loop: Escape clears the selection in the engine, a cursor
    /// move with nothing selected leaves no hover.
    #[test]
    fn window_escape_clears_the_engine_selection() {
        let (engine, generation) = engine_with_session();
        let send = |cmd: EngineCommand| {
            engine
                .lock()
                .expect("engine lock")
                .handle(BridgeRequest::new("gpu3d-test", cmd))
                .map(|_| ())
        };
        send(EngineCommand::FoundFirstCity { position: None }).expect("FoundFirstCity");
        let mut scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        let frame = scene.client.last_frame().expect("frame").clone();
        let me = frame.viewer.owner_id;
        let id = frame
            .units
            .iter()
            .find(|u| u.owner_id == me)
            .expect("unit")
            .id
            .get();
        send(EngineCommand::SelectUnit { unit_id: id }).expect("select");
        scene.refresh().expect("refresh");
        assert_eq!(scene.selected_unit(), Some(id));
        let mut rig = CameraRig::new(1280, 800);
        let (mw, mh) = scene.map_size();
        rig.set_map(mw, mh, generation);
        let mut world = crate::gpu3d::runtime::test_world(scene);
        let mut state = crate::gpu3d::pacing::LoopState::new(1280, 800);
        state.frame_ready();
        crate::gpu3d::runtime::test_map_input(
            &mut world,
            &engine,
            &rig,
            &mut state,
            &WindowInput::KeyDown {
                key: "Escape".into(),
            },
        );
        assert_eq!(
            engine
                .lock()
                .expect("lock")
                .adapter()
                .state()
                .selected_unit_id,
            None,
            "engine selection cleared"
        );
        assert_eq!(
            state.plan(),
            crate::gpu3d::pacing::FramePlan::Redraw,
            "redraw after the deselect"
        );
        let scene = crate::gpu3d::runtime::test_scene(&world);
        assert_eq!(scene.selected_unit(), None);
    }

    /// R-CLAUDE-R3D-START-WIDOK: a fresh session (the `create_session`
    /// path) before the first city: (1) the known area is the web start
    /// circle `computeVisibleAt(playerStartHex, startRevealRadius = 8)`
    /// (`main.ts:13035-13038`, `startScoring.ts:17-23`; 217 hexes inland), no
    /// player unit yet (web: the units come with the first city); (3) the
    /// window camera starts like `beginOnboardingFoundCity` (`main.ts:16419-
    /// 16422`): target = start hex, dist 22, and five wheel notches out keep
    /// the start hex in the frame (`camera.ts:154-161,215-220`: the wheel
    /// only scales `dist` around the target).
    #[test]
    fn window_start_view_focuses_the_start_circle_like_the_web() {
        use crate::gpu3d::camera::{CameraRig, WindowInput, START_FOCUS_DIST};
        use civ_renderer::pick::hex::{axial_to_world, HEX_R};
        let (engine, generation) = engine_with_session();
        let scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        let start = scene.start_focus().expect("start hex while awaiting city");
        let map = scene.scene().expect("scene");
        let (fog, _) = map.last_fog().expect("frame fog");
        let start_hex = HexCoord::new(start.0, start.1);
        let disk = |h: &HexCoord| {
            let dq = h.q - start_hex.q;
            let dr = h.r - start_hex.r;
            (dq.abs() + dr.abs() + (dq + dr).abs()) / 2 <= 8
        };
        let want: usize = scene.hexes.iter().filter(|h| disk(h)).count();
        eprintln!(
            "start view: start={start:?} visible={} explored={} want={want}",
            fog.visible.len(),
            fog.explored.len()
        );
        assert_eq!(fog.visible.len(), want, "web start circle r = 8");
        assert!(fog.visible.iter().all(disk));
        let frame = scene.client.last_frame().expect("frame").clone();
        let me = frame.viewer.owner_id;
        assert_eq!(
            frame.units.iter().filter(|u| u.owner_id == me).count(),
            0,
            "web: no player unit before the first city"
        );

        let (w, h) = (1280_u32, 800_u32);
        let (mw, mh) = scene.map_size();
        let mut rig = CameraRig::new(w, h);
        rig.set_map_focus(mw, mh, generation, scene.start_focus());
        let (sx, sz) = axial_to_world(start_hex, HEX_R);
        let st = rig.focus_state().expect("focus");
        assert!((st.x - sx).abs() < 1e-9 && (st.z - sz).abs() < 1e-9);
        assert!((st.dist - START_FOCUS_DIST).abs() < 1e-9);

        let on_screen = |rig: &CameraRig| {
            let m = rig.view_proj().expect("view proj");
            let (x, y, z) = (sx as f32, 0.0_f32, sz as f32);
            let cx = m[0] * x + m[4] * y + m[8] * z + m[12];
            let cy = m[1] * x + m[5] * y + m[9] * z + m[13];
            let cw = m[3] * x + m[7] * y + m[11] * z + m[15];
            cw > 0.0 && (cx / cw).abs() < 0.9 && (cy / cw).abs() < 0.9
        };
        assert!(on_screen(&rig), "start hex in the frame");
        for _ in 0..5 {
            rig.apply(&WindowInput::Wheel {
                x: 640.0,
                y: 400.0,
                delta_y: 1.0,
            });
        }
        let out = rig.focus_state().expect("focus");
        assert!(out.dist > st.dist, "wheel zoomed out");
        assert!((out.x - sx).abs() < 1e-9 && (out.z - sz).abs() < 1e-9);
        assert!(on_screen(&rig), "start hex in the frame after 5 notches");

        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err @ GpuError::NoAdapter(_)) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d start view", &err);
                return;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        let objects = scene
            .object_batches(&super::initial_zoom_flags())
            .expect("objects");
        let green = |img: &RgbaImage| {
            img.data
                .as_chunks::<4>()
                .0
                .iter()
                .filter(|p| p[1] > p[0] + 10 && p[1] > p[2] + 10)
                .count()
        };
        let old = scene
            .render(&ctx, w, h, &objects, &world_camera((mw, mh), w, h))
            .expect("render old start");
        let mut rig0 = CameraRig::new(w, h);
        rig0.set_map_focus(mw, mh, generation, scene.start_focus());
        let new = scene
            .render(&ctx, w, h, &objects, &rig0.pick_camera().expect("cam"))
            .expect("render start");
        let zoomed = scene
            .render(&ctx, w, h, &objects, &rig.pick_camera().expect("cam"))
            .expect("render zoomed out");
        let (g_old, g_new, g_out) = (green(&old), green(&new), green(&zoomed));
        eprintln!(
            "start view green px: map-centre camera {g_old}, start focus {g_new}, +5 wheel {g_out}"
        );
        if let Ok(dir) = std::env::var("CIV_GPU3D_START_DIR") {
            let dir = std::path::Path::new(&dir);
            old.save_png(&dir.join("start-przed-kamera-srodek-mapy.png"))
                .expect("png");
            new.save_png(&dir.join("start-po-kamera-na-starcie.png"))
                .expect("png");
            zoomed
                .save_png(&dir.join("start-po-kolko-5.png"))
                .expect("png");
        }
        assert!(
            g_new > g_old * 10,
            "the start circle fills the frame: {g_new} vs {g_old}"
        );
        assert!(g_out > 1000, "start circle visible after zoom out: {g_out}");
    }

    /// R-CLAUDE-R3D-GRANICE-STREF: after `FoundFirstCity` on a 168x120
    /// session the window object list carries the territory border bands of
    /// the frame (`buildTerritoryBorderGroup`, `rangeOverlay.ts:810-857`): per
    /// owner one identity band (`civColorFn`) and one relation band, each with
    /// exactly one quad per boundary edge of the owner's hex set (edges counted
    /// here independently: a hex side whose neighbour is not in the set).
    /// The fog filter of the web (`isMe || !fogOn || vis || explored`,
    /// `main.ts:15592-15598`) leaves no foreign territory hex the viewer has
    /// not explored, and a foreign city hidden in the fog has no border.
    #[test]
    fn window_draws_territory_borders_of_the_live_session() {
        use std::collections::HashSet;
        let (engine, generation) = engine_with_session();
        engine
            .lock()
            .expect("engine lock")
            .handle(BridgeRequest::new(
                "gpu3d-test",
                EngineCommand::FoundFirstCity { position: None },
            ))
            .expect("FoundFirstCity");
        let scene = SessionScene::load(engine, generation).expect("load");
        assert_eq!(scene.map_size(), (168, 120), "default session map");
        let frame = scene.client.last_frame().expect("frame").clone();
        let viewer = frame.viewer.owner_id;
        assert!(frame.viewer.fog_active, "fog of war on");
        let objects = scene
            .object_batches(&super::initial_zoom_flags())
            .expect("objects");
        let borders: Vec<&SharedBatch> = objects
            .iter()
            .filter(|b| b.label.starts_with("territory:"))
            .collect();
        let by_owner = &frame.territory.by_owner;
        assert!(
            by_owner
                .iter()
                .any(|o| o.owner_id == viewer && !o.hexes.is_empty()),
            "the capital has a territory"
        );
        assert_eq!(
            borders.len(),
            2 * by_owner.len(),
            "identity + relation per owner"
        );
        let (_, explored) = {
            let (fog, _) = scene.scene().expect("scene").last_fog().expect("fog");
            (fog.visible.clone(), fog.explored.clone())
        };
        let dirs = [(1, 0), (1, -1), (0, -1), (-1, 0), (-1, 1), (0, 1)];
        let mut total_edges = 0usize;
        for o in by_owner {
            let set: HashSet<(i32, i32)> = o.hexes.iter().map(|h| (h.q, h.r)).collect();
            let edges: usize = set
                .iter()
                .map(|&(q, r)| {
                    dirs.iter()
                        .filter(|(dq, dr)| !set.contains(&(q + dq, r + dr)))
                        .count()
                })
                .sum();
            total_edges += edges;
            let id = civ_renderer::view::owner_i64(o.owner_id);
            for kind in ["border", "relation"] {
                let label = format!("territory:territory-{kind}-{id}");
                let b = borders
                    .iter()
                    .find(|b| b.label == label)
                    .unwrap_or_else(|| panic!("{label} drawn"));
                assert_eq!(
                    b.indices.len() / 6,
                    edges,
                    "{label}: one quad per boundary edge"
                );
                assert!(b.material.transparent && !b.material.depth_write);
                assert_eq!(b.render_order, 6, "{label}: renderOrder 6");
            }
            if o.owner_id != viewer {
                for h in &o.hexes {
                    let c = civ_renderer::pick::hex::HexCoord::new(h.q, h.r);
                    assert!(explored.contains(&c), "foreign border hex {h:?} explored");
                }
            }
            eprintln!(
                "territory owner {id}: {} hexes, {edges} boundary edges",
                o.hexes.len()
            );
        }
        // Fog: every foreign border hex is explored (checked per hex above),
        // so a hidden foreign city never gets a border band around it.
        let owners_with_border: HashSet<_> = by_owner.iter().map(|o| o.owner_id).collect();
        eprintln!(
            "territory: {} owners, {total_edges} boundary edges, owners with border {}",
            by_owner.len(),
            owners_with_border.len()
        );

        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err @ GpuError::NoAdapter(_)) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d territory", &err);
                return;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        let mine = by_owner.iter().find(|o| o.owner_id == viewer).expect("own");
        let c = civ_renderer::pick::hex::axial_to_world(
            civ_renderer::pick::hex::HexCoord::new(mine.hexes[0].q, mine.hexes[0].r),
            civ_renderer::pick::hex::HEX_R,
        );
        let (w, h) = (1280u32, 800u32);
        let camera = PickCamera {
            target_x: c.0,
            target_z: c.1,
            dist: 18.0,
            ..world_camera(scene.map_size(), w, h)
        };
        let without: Vec<SharedBatch> = objects
            .iter()
            .filter(|b| !b.label.starts_with("territory:"))
            .cloned()
            .collect();
        let with = scene.render(&ctx, w, h, &objects, &camera).expect("render");
        let bare = scene.render(&ctx, w, h, &without, &camera).expect("render");
        if let Ok(dir) = std::env::var("CIV_GPU3D_TERRITORY_DIR") {
            let dir = std::path::Path::new(&dir);
            with.save_png(&dir.join("okno-granice.png")).expect("png");
            bare.save_png(&dir.join("okno-bez-granic.png"))
                .expect("png");
        }
        let changed = with
            .data
            .as_chunks::<4>()
            .0
            .iter()
            .zip(bare.data.as_chunks::<4>().0.iter())
            .filter(|(a, b)| a != b)
            .count();
        eprintln!("territory px changed: {changed}");
        assert!(changed > 1000, "the border bands are drawn: {changed}");
    }

    /// R-CLAUDE-R3D-GRANICE-CACHE-20261223: the border mesh of the window is
    /// built once and reused while the frame keeps the same hex sets and
    /// colours (`territoryBorderSignature`, `main.ts:15518-15531`,
    /// `:15603-15604`): re-reading the frame N times and moving the hover
    /// (a new frame from the engine) do not rebuild it; the object list
    /// stays identical.
    #[test]
    fn window_territory_border_mesh_is_cached_across_frames() {
        let (engine, generation) = engine_with_session();
        engine
            .lock()
            .expect("engine lock")
            .handle(BridgeRequest::new(
                "gpu3d-test",
                EngineCommand::FoundFirstCity { position: None },
            ))
            .expect("FoundFirstCity");
        let mut scene = SessionScene::load(engine, generation).expect("load");
        assert_eq!(scene.territory_border_builds(), 1, "first frame builds");
        let zoom = super::initial_zoom_flags();
        let territory = |s: &SessionScene| -> Vec<SharedBatch> {
            s.object_batches(&zoom)
                .expect("objects")
                .into_iter()
                .filter(|b| b.label.starts_with("territory:"))
                .collect()
        };
        let before = territory(&scene);
        assert!(!before.is_empty(), "borders drawn");
        let t = std::time::Instant::now();
        for _ in 0..5 {
            scene.refresh().expect("refresh");
        }
        scene
            .set_hover_hex(Some(HexCoord::new(1, 1)))
            .expect("hover");
        eprintln!("5 refreshes + hover: {:?}", t.elapsed());
        assert_eq!(
            scene.territory_border_builds(),
            1,
            "frames without a territory change reuse the mesh"
        );
        let after = territory(&scene);
        assert_eq!(before.len(), after.len());
        for (a, b) in before.iter().zip(&after) {
            assert_eq!(a.label, b.label);
            assert_eq!(a.positions, b.positions, "{}", a.label);
            assert_eq!(a.indices, b.indices, "{}", a.label);
            assert_eq!(a.colors, b.colors, "{}", a.label);
        }
    }

    /// The hexes [`session_with_map_objects`] put its objects on.
    #[derive(Debug, Clone, Copy)]
    struct ObjectHexes {
        farm: (i32, i32),
        deposit: (i32, i32),
        village: (i32, i32),
        /// Copper under a copper mine: the mine suppresses the overlay.
        mine: (i32, i32),
        /// Coal: never visible (`isDepositVisible`, `deposit-era.ts:18-23`).
        coal: (i32, i32),
    }

    /// A 168x120 session after the first city whose engine state (written
    /// through the save, so the DTO is the engine's own `GetRenderFrame`)
    /// has an improvement, deposits and a village on visible flat hexes.
    fn session_with_map_objects() -> (SharedEngine, u64, ObjectHexes) {
        let (engine, generation) = engine_with_session();
        let send = |command| {
            engine
                .lock()
                .expect("engine lock")
                .handle(BridgeRequest::new("gpu3d-objects", command))
                .expect("command")
                .response
        };
        send(EngineCommand::FoundFirstCity { position: None });
        let scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        let frame = scene.last_frame().expect("frame").clone();
        let map = scene.client.map().expect("map").map().clone();
        let mut free = map
            .hexes
            .iter()
            .zip(&frame.hex_state)
            .zip(&frame.fog.state)
            .filter(|((h, d), f)| {
                **f == civ_view_model::FogState::Visible
                    && matches!(
                        h.teren_bazowy,
                        civ_view_model::Terrain::Laka | civ_view_model::Terrain::Rownina
                    )
                    && d.nakladka == civ_view_model::Nakladka::Brak
                    && d.zloze.is_none()
                    && !d.village_present
                    && frame.cities.iter().all(|c| c.hex != h.coord)
            })
            .map(|((h, _), _)| (h.coord.q, h.coord.r));
        let mut next = || free.next().expect("a free visible flat hex");
        let at = ObjectHexes {
            farm: next(),
            deposit: next(),
            village: next(),
            mine: next(),
            coal: next(),
        };
        let save = send(EngineCommand::SaveGame).save_game.expect("save text");
        let mut json: serde_json::Value = serde_json::from_str(&save).expect("save json");
        assert_eq!(edit_session_map(&mut json, at), 1, "one map in the save");
        let generation = send(EngineCommand::LoadGame {
            save: json.to_string(),
        })
        .session_generation
        .expect("generation");
        (engine, generation, at)
    }

    /// Writes the objects of `at` into the session map of a save
    /// (`PlayableMap`: `improvements`, `features.hexes`).
    fn edit_session_map(v: &mut serde_json::Value, at: ObjectHexes) -> usize {
        use serde_json::{json, Value};
        match v {
            Value::Array(a) => a.iter_mut().map(|x| edit_session_map(x, at)).sum(),
            Value::Object(m) if m.contains_key("tiles") && m.contains_key("features") => {
                let pos = |(q, r): (i32, i32)| json!({ "x": q, "y": r });
                for (hex, key) in [(at.farm, "farma"), (at.mine, "kopalnia_miedzi")] {
                    let row = json!({
                        "position": pos(hex), "ulepszenia": [key]
                    });
                    let list = m.entry("improvements").or_insert_with(|| json!([]));
                    list.as_array_mut().expect("improvements").push(row);
                }
                let features = m["features"].as_object_mut().expect("features");
                let hexes = features.entry("hexes").or_insert_with(|| json!([]));
                let hexes = hexes.as_array_mut().expect("feature hexes");
                for (hex, fields) in [
                    (
                        at.deposit,
                        json!({ "deposit": "miedz", "depositMinEra": 1 }),
                    ),
                    (at.mine, json!({ "deposit": "miedz", "depositMinEra": 1 })),
                    (at.coal, json!({ "deposit": "wegiel", "depositMinEra": 1 })),
                    (
                        at.village,
                        json!({ "village": true, "villagePopulation": 1 }),
                    ),
                ] {
                    let i = match hexes.iter().position(|h| h["position"] == pos(hex)) {
                        Some(i) => i,
                        None => {
                            hexes.push(json!({ "position": pos(hex) }));
                            hexes.len() - 1
                        }
                    };
                    for (k, val) in fields.as_object().expect("fields") {
                        hexes[i][k] = val.clone();
                    }
                }
                1
            }
            Value::Object(m) => m.values_mut().map(|x| edit_session_map(x, at)).sum(),
            _ => 0,
        }
    }

    fn labelled(batches: &[SharedBatch], kind: &str, (q, r): (i32, i32)) -> Vec<SharedBatch> {
        let pre = format!("{kind}:{q},{r}#");
        batches
            .iter()
            .filter(|b| b.label.starts_with(&pre))
            .cloned()
            .collect()
    }

    fn is_map_object(b: &SharedBatch) -> bool {
        ["improvement:", "deposit:", "village:"]
            .iter()
            .any(|p| b.label.starts_with(p))
    }

    /// Criterion 1 of R-CLAUDE-R3D-D1-ULEPSZENIA-SESJA-OKNO-20261223: a farm,
    /// a deposit and a village of the engine session are in the object list
    /// of the window, placed on their hexes.
    #[test]
    fn window_draws_improvements_deposits_and_villages_of_the_session() {
        use civ_renderer::pick::hex::{axial_to_world, HEX_R};
        let (engine, generation, at) = session_with_map_objects();
        let scene = SessionScene::load(engine, generation).expect("load");
        let frame = scene.last_frame().expect("frame").clone();
        let map = scene.client.map().expect("map").map().clone();
        let dyn_of = |k: (i32, i32)| {
            let i = map
                .hexes
                .iter()
                .position(|h| (h.coord.q, h.coord.r) == k)
                .expect("hex");
            frame.hex_state[i].clone()
        };
        assert_eq!(dyn_of(at.farm).ulepszenia, Some(vec!["farma".to_owned()]));
        assert_eq!(dyn_of(at.deposit).zloze.as_deref(), Some("miedz"));
        assert!(dyn_of(at.village).village_present, "village in the DTO");

        let (batches, units) = scene
            .object_batches_with_units(&super::initial_zoom_flags())
            .expect("objects");
        for (kind, hex) in [
            ("improvement", at.farm),
            ("deposit", at.deposit),
            ("village", at.village),
        ] {
            let mine = labelled(&batches, kind, hex);
            assert!(!mine.is_empty(), "{kind} of {hex:?} in the window list");
            let (x, z) = axial_to_world(HexCoord::new(hex.0, hex.1), HEX_R);
            for b in &mine {
                let m = b.matrices[0];
                let d = (f64::from(m[12]) - x).hypot(f64::from(m[14]) - z);
                assert!(d <= HEX_R, "{} stands on its hex: {d}", b.label);
            }
        }
        // The unit range holds exactly the unit part.
        let labels = |b: &[SharedBatch]| b.iter().map(|b| b.label.clone()).collect::<Vec<_>>();
        assert_eq!(
            labels(&batches[units.clone()]),
            labels(&scene.unit_object_batches().expect("units"))
        );
        assert!(!units.is_empty(), "the garrison is drawn");
        // Order: rivers, forest / desert, map objects, territory, units.
        let first = batches.iter().position(is_map_object).expect("first");
        let last = batches.iter().rposition(is_map_object).expect("last");
        assert!(batches[first..=last].iter().all(is_map_object), "one block");
        let before = [civ_renderer::gpu::RIVER_LABEL]
            .into_iter()
            .chain(FOREST)
            .chain(DESERT)
            .collect::<Vec<_>>();
        assert!(batches[..first]
            .iter()
            .all(|b| before.iter().any(|p| b.label.starts_with(p))));
        assert!(batches[last + 1].label.starts_with("territory:"));
        assert!(last < units.start);
    }

    /// The rules the frame does not carry come from the engine: a copper
    /// mine suppresses the overlay of its deposit (`hexSuppressesDepositOverlay`), coal is
    /// never shown (`isDepositVisible`).
    #[test]
    fn window_map_object_rules_come_from_the_engine() {
        let (engine, generation, at) = session_with_map_objects();
        let scene = SessionScene::load(engine, generation).expect("load");
        let batches = scene
            .object_batches(&super::initial_zoom_flags())
            .expect("objects");
        assert!(!labelled(&batches, "improvement", at.mine).is_empty());
        assert!(labelled(&batches, "deposit", at.mine).is_empty());
        assert!(labelled(&batches, "deposit", at.coal).is_empty());
        let rules = scene.scene().expect("scene").map_object_rules();
        let rules = rules.expect("rules");
        assert!(rules.show_resource_deposit_overlay);
        assert!(!rules.lama_deposit_visible, "Romans see no llama deposit");
        assert!(rules.zloze_hidden.contains(&at.coal));
        assert!(!rules.zloze_hidden.contains(&at.deposit));
        assert!(rules.deposit_overlay_suppressed.contains(&at.mine));
    }

    /// A state change reads the engine's rules again (web
    /// `syncResourceOverlayAtHex` reads the current hex): stale rules of the
    /// scene do not survive [`SessionScene::refresh`].
    #[test]
    fn window_refresh_reads_the_map_object_rules_again() {
        let (engine, generation, at) = session_with_map_objects();
        let mut scene = SessionScene::load(engine, generation).expect("load");
        let zoom = super::initial_zoom_flags();
        let rules_of = |s: &SessionScene| {
            let map_scene = s.scene().expect("scene");
            map_scene.map_object_rules().expect("rules").clone()
        };
        let from_engine = rules_of(&scene);
        assert!(from_engine.deposit_overlay_suppressed.contains(&at.mine));

        let mut stale = from_engine.clone();
        stale.deposit_overlay_suppressed.clear();
        let map_scene = scene.client.scene_mut().expect("scene");
        map_scene.set_map_object_rules(stale);
        let before = scene.object_batches(&zoom).expect("objects");
        assert!(
            !labelled(&before, "deposit", at.mine).is_empty(),
            "stale rules show the deposit under the mine"
        );

        scene.refresh().expect("refresh");
        assert_eq!(rules_of(&scene), from_engine, "rules of the engine");
        let after = scene.object_batches(&zoom).expect("objects");
        assert!(labelled(&after, "deposit", at.mine).is_empty());
        assert!(!labelled(&after, "deposit", at.deposit).is_empty());
    }

    /// Criterion 3: `covering_improvement` of the engine frame reaches
    /// [`MapScene`] hex by hex.
    #[test]
    fn window_scene_keeps_covering_improvement_of_the_frame() {
        let (engine, generation, at) = session_with_map_objects();
        let scene = SessionScene::load(engine, generation).expect("load");
        let frame = scene.last_frame().expect("frame");
        let want: HashSet<HexCoord> = scene
            .client
            .map()
            .expect("map")
            .map()
            .hexes
            .iter()
            .zip(&frame.hex_state)
            .filter(|(_, d)| d.covering_improvement)
            .map(|(h, _)| HexCoord::new(h.coord.q, h.coord.r))
            .collect();
        let got = scene.scene().expect("scene").covering_improvement();
        assert_eq!(*got, want);
        for (q, r) in [at.farm, at.mine] {
            assert!(got.contains(&HexCoord::new(q, r)), "{q},{r}");
        }
        assert!(!got.contains(&HexCoord::new(at.deposit.0, at.deposit.1)));
    }

    /// Criterion 2 in the window: explored hexes are dimmed, unknown ones
    /// draw nothing (`syncResourceOverlayFog` / `syncImprovementMeshFog` /
    /// `syncSettlementMeshFog`), and no zoom level hides the objects
    /// (`applyZoomLodDecor` does not touch them).
    #[test]
    fn window_map_objects_follow_fog_and_ignore_zoom_lod() {
        use civ_client::FrameInputs;
        use civ_renderer::terrain::FOG_EXPLORED_BRIGHTNESS;
        use civ_view_model::FogState;
        let (engine, generation, at) = session_with_map_objects();
        let mut scene = SessionScene::load(engine, generation).expect("load");
        let kinds = [
            ("improvement", at.farm),
            ("deposit", at.deposit),
            ("village", at.village),
        ];
        let zoom = super::initial_zoom_flags();
        let mut dto = scene.last_frame().expect("frame").clone();
        let mut with_fog = |scene: &mut SessionScene, state: FogState| {
            let map = scene.client.map().expect("map");
            for (h, f) in map.map().hexes.iter().zip(&mut dto.fog.state) {
                if kinds.iter().any(|(_, k)| *k == (h.coord.q, h.coord.r)) {
                    *f = state;
                }
            }
            let inputs =
                FrameInputs::from_dto(map, &dto, &MapUiState::WEB_INITIAL, false).expect("inputs");
            let map_scene = scene.client.scene_mut().expect("scene");
            map_scene.apply(&inputs).expect("apply");
            scene.object_batches(&zoom).expect("objects")
        };
        let visible = with_fog(&mut scene, FogState::Visible);
        let explored = with_fog(&mut scene, FogState::Explored);
        let hidden = with_fog(&mut scene, FogState::Unexplored);
        let again = with_fog(&mut scene, FogState::Visible);
        #[allow(clippy::cast_possible_truncation)]
        let dim = FOG_EXPLORED_BRIGHTNESS as f32;
        for (kind, hex) in kinds {
            let (v, e) = (
                labelled(&visible, kind, hex),
                labelled(&explored, kind, hex),
            );
            assert!(!v.is_empty(), "{kind} visible");
            assert_eq!(v.len(), e.len(), "{kind} explored is still drawn");
            for (a, b) in v.iter().zip(&e) {
                assert_eq!(a.positions, b.positions);
                for k in 0..3 {
                    assert!(
                        (a.colors[0][k] * dim - b.colors[0][k]).abs() < 1e-6,
                        "{} dimmed",
                        b.label
                    );
                }
            }
            assert!(labelled(&hidden, kind, hex).is_empty(), "{kind} unknown");
            assert_eq!(labelled(&again, kind, hex).len(), v.len(), "{kind} back");
        }

        let count = |z: &ZoomLodFlags| {
            let b = scene.object_batches(z).expect("objects");
            b.iter().filter(|b| is_map_object(b)).count()
        };
        let near = count(&zoom);
        assert!(near > 0);
        for t in [0.1, 0.3, 0.5, 0.7, 1.0] {
            assert_eq!(count(&zoom_flags_at(t, 0.0, 1.0)), near, "zoom t = {t}");
        }
    }

    /// Criterion 4: frames without a change of the objects neither build a
    /// group nor export a batch again.
    #[test]
    fn window_map_objects_are_not_rebuilt_without_a_change() {
        let (engine, generation, _) = session_with_map_objects();
        let t = std::time::Instant::now();
        let mut scene = SessionScene::load(engine, generation).expect("load");
        eprintln!("map objects: load {:?}", t.elapsed());
        let zoom = super::initial_zoom_flags();
        let before = scene.object_batches(&zoom).expect("objects");
        let stats = |s: &SessionScene| {
            let o = s.scene().expect("scene").map_objects();
            (o.revision(), o.hex_builds(), s.map_object_rebuilds())
        };
        let first = stats(&scene);
        assert_eq!(first.2, 1, "one export");
        let t = std::time::Instant::now();
        for i in 0..5 {
            scene.refresh().expect("refresh");
            scene
                .set_hover_hex(Some(HexCoord::new(i, 1)))
                .expect("hover");
            scene
                .object_batches(&zoom_flags_at(f64::from(i) / 4.0, 0.0, 1.0))
                .expect("objects");
        }
        eprintln!("map objects: 5 refresh + hover + zoom {:?}", t.elapsed());
        assert_eq!(stats(&scene), first, "nothing built again");
        let after = scene.object_batches(&zoom).expect("objects");
        let labels = |b: &[SharedBatch]| {
            b.iter()
                .filter(|b| is_map_object(b))
                .map(|b| b.label.clone())
                .collect::<Vec<_>>()
        };
        assert_eq!(labels(&before), labels(&after));
    }

    /// The farm, the deposit and the village change the pixels of the window
    /// frame at their hexes.
    #[test]
    fn window_frame_shows_the_map_objects() {
        use civ_renderer::pick::hex::{axial_to_world, HEX_R};
        use civ_renderer::pick::three::Vec3;
        let (engine, generation, at) = session_with_map_objects();
        let scene = SessionScene::load(engine, generation).expect("load");
        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err @ GpuError::NoAdapter(_)) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d map objects", &err);
                return;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        let objects = scene
            .object_batches(&super::initial_zoom_flags())
            .expect("objects");
        let (w, h) = (640u32, 400u32);
        for (kind, hex) in [
            ("improvement", at.farm),
            ("deposit", at.deposit),
            ("village", at.village),
        ] {
            let (x, z) = axial_to_world(HexCoord::new(hex.0, hex.1), HEX_R);
            let camera = PickCamera {
                target_x: x,
                target_z: z,
                dist: 10.0,
                ..world_camera(scene.map_size(), w, h)
            };
            let pre = format!("{kind}:{},{}#", hex.0, hex.1);
            let without: Vec<SharedBatch> = objects
                .iter()
                .filter(|b| !b.label.starts_with(&pre))
                .cloned()
                .collect();
            let with = scene.render(&ctx, w, h, &objects, &camera).expect("render");
            let bare = scene.render(&ctx, w, h, &without, &camera).expect("render");
            if let Ok(dir) = std::env::var("CIV_GPU3D_OBJECTS_DIR") {
                with.save_png(&std::path::Path::new(&dir).join(format!("okno-{kind}.png")))
                    .expect("png");
            }
            let px = civ_renderer::gpu::project_to_pixel(Vec3::new(x, 0.0, z), &camera, w, h)
                .expect("on screen");
            let near = with
                .data
                .as_chunks::<4>()
                .0
                .iter()
                .zip(bare.data.as_chunks::<4>().0.iter())
                .enumerate()
                .filter(|(i, (a, b))| {
                    #[allow(clippy::cast_precision_loss)]
                    let (px_x, px_y) = ((i % w as usize) as f64, (i / w as usize) as f64);
                    a != b && (px_x - px[0]).hypot(px_y - px[1]) < 80.0
                })
                .count();
            eprintln!("{kind} {hex:?}: {near} px changed");
            assert!(near > 50, "{kind} is drawn: {near} px");
        }
    }

    // ---- R-CLAUDE-R3D-D1-OKNO-DEKOR-CUDA-20261223: forest, desert, wonders

    /// The hexes [`session_with_decor`] put its decor on (all visible).
    #[derive(Debug, Clone, Copy)]
    struct DecorHexes {
        wood: (i32, i32),
        /// A second forest, for the clearing.
        cut: (i32, i32),
        /// A wonder on a forest tile.
        wonder: (i32, i32),
        /// A forest tile where a wonder is built later.
        site: (i32, i32),
        /// The first city, its tile made a forest in the save; the engine clears
        /// a forest under a city on load (`enforceNoForestUnderCities`).
        city: (i32, i32),
    }

    const WONDER: &str = "piramidy";

    /// Writes tile terrains and the placed wonders into a save.
    fn edit_decor(
        save: &str,
        tiles: &[((i32, i32), &str)],
        wonders: &[(i32, i32)],
        owner: &serde_json::Value,
    ) -> String {
        use serde_json::{json, Value};
        fn walk(v: &mut Value, tiles: &[((i32, i32), &str)]) -> usize {
            match v {
                Value::Array(a) => a.iter_mut().map(|x| walk(x, tiles)).sum(),
                Value::Object(m) if m.contains_key("tiles") && m.contains_key("features") => {
                    let list = m["tiles"].as_array_mut().expect("tiles");
                    let mut n = 0;
                    for ((q, r), terrain) in tiles {
                        let t = list
                            .iter_mut()
                            .find(|t| t["position"] == json!({ "x": q, "y": r }))
                            .expect("tile");
                        // `"Forest"` of an old save loads as plains with the overlay.
                        t["terrain"] = json!(terrain);
                        t["forest"] = json!(false);
                        n += 1;
                    }
                    n
                }
                Value::Object(m) => m.values_mut().map(|x| walk(x, tiles)).sum(),
                _ => 0,
            }
        }
        let mut json: Value = serde_json::from_str(save).expect("save json");
        assert_eq!(walk(&mut json, tiles), tiles.len(), "tiles in one map");
        json["meta"]["placedWorldWonders"] = wonders
            .iter()
            .map(|(q, r)| json!({ "wonderId": WONDER, "q": q, "r": r, "ownerId": owner }))
            .collect();
        json.to_string()
    }

    fn save_of(engine: &SharedEngine) -> String {
        let mut engine = engine.lock().expect("engine lock");
        engine
            .handle(BridgeRequest::new("gpu3d-decor", EngineCommand::SaveGame))
            .expect("save")
            .response
            .save_game
            .expect("save text")
    }

    /// The engine state changes under the same session generation (the
    /// engine has no command yet that clears a forest or builds a wonder).
    fn change_state(engine: &SharedEngine, save: &str) {
        use crate::bridge::EnginePort;
        let mut engine = engine.lock().expect("engine lock");
        engine.adapter_mut().load_game(save).expect("load game");
    }

    fn owner_json(engine: &SharedEngine) -> serde_json::Value {
        let engine = engine.lock().expect("engine lock");
        serde_json::to_value(engine.adapter().state().cities[0].owner_id).expect("owner")
    }

    fn session_with_decor() -> (SharedEngine, u64, DecorHexes) {
        let (engine, generation) = engine_with_session();
        engine
            .lock()
            .expect("engine lock")
            .handle(BridgeRequest::new(
                "gpu3d-decor",
                EngineCommand::FoundFirstCity { position: None },
            ))
            .expect("city");
        let scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        let frame = scene.last_frame().expect("frame").clone();
        let map = scene.client.map().expect("map").map().clone();
        let mut free = map
            .hexes
            .iter()
            .zip(&frame.hex_state)
            .zip(&frame.fog.state)
            .filter(|((h, d), f)| {
                **f == civ_view_model::FogState::Visible
                    && h.teren_bazowy == civ_view_model::Terrain::Rownina
                    && d.zloze.is_none()
                    && !d.village_present
                    && frame.cities.iter().all(|c| c.hex != h.coord)
                    && frame.units.iter().all(|u| u.hex != h.coord)
            })
            .map(|((h, _), _)| (h.coord.q, h.coord.r));
        let mut next = || free.next().expect("a free visible flat hex");
        let city = frame.cities[0].hex;
        let at = DecorHexes {
            wood: next(),
            cut: next(),
            wonder: next(),
            site: next(),
            city: (city.q, city.r),
        };
        let forest = [at.wood, at.cut, at.wonder, at.site, at.city].map(|h| (h, "Forest"));
        let save = edit_decor(
            &save_of(&engine),
            &forest,
            &[at.wonder],
            &owner_json(&engine),
        );
        change_state(&engine, &save);
        (engine, generation, at)
    }

    const FOREST: [&str; 2] = ["las:", "djungla:"];
    const DESERT: [&str; 2] = ["dune", "oasis"];

    /// First colour channel of every drawn instance (non-zero matrix) of the
    /// batches labelled `kinds…` that stands on `hex`.
    fn drawn_on(batches: &[SharedBatch], kinds: &[&str], (q, r): (i32, i32)) -> Vec<f32> {
        use civ_renderer::pick::hex::{axial_to_world, HEX_R};
        let (x, z) = axial_to_world(HexCoord::new(q, r), HEX_R);
        batches
            .iter()
            .filter(|b| kinds.iter().any(|k| b.label.starts_with(k)))
            .flat_map(|b| b.matrices.iter().zip(&b.colors))
            .filter(|(m, _)| m[0] != 0.0 || m[2] != 0.0 || m[5] != 0.0)
            .filter(|(m, _)| (f64::from(m[12]) - x).hypot(f64::from(m[14]) - z) < HEX_R * 0.8)
            .map(|(_, c)| c[0])
            .collect()
    }

    fn wonder_label(hex: (i32, i32)) -> String {
        format!("wonder:{WONDER}@{},{}#", hex.0, hex.1)
    }

    fn has_wonder(batches: &[SharedBatch], hex: (i32, i32)) -> bool {
        let label = wonder_label(hex);
        batches.iter().any(|b| b.label.starts_with(&label))
    }

    /// [`SessionScene::test_show`]: a terrain arranged by the test, independent
    /// of the generated session map.
    fn show_dto(
        scene: &mut SessionScene,
        map: &civ_view_model::MapViewDto,
        layers: &civ_view_model::RenderLayersDto,
    ) -> civ_client::MapStatic {
        scene.test_show(map, layers)
    }

    fn apply_dto(
        scene: &mut SessionScene,
        map: &civ_client::MapStatic,
        layers: &civ_view_model::RenderLayersDto,
    ) {
        scene.test_apply(map, layers);
    }

    /// The session map with every fourth flat hex a desert, every fourth a
    /// forest, all visible: DTO, a dune, an oasis and a jungle hex.
    fn desert_dto(
        scene: &SessionScene,
    ) -> (
        civ_view_model::MapViewDto,
        civ_view_model::RenderLayersDto,
        [(i32, i32); 3],
    ) {
        use civ_renderer::decor::placement::desert::DesertKind;
        use civ_view_model::{FogState, Nakladka, Terrain};
        let mut map = scene.client.map().expect("map").map().clone();
        let mut dto = scene.last_frame().expect("frame").clone();
        let units: HashSet<_> = dto.units.iter().map(|u| u.hex).collect();
        let cities: HashSet<_> = dto.cities.iter().map(|c| c.hex).collect();
        let states = dto.hex_state.iter_mut().zip(&mut dto.fog.state);
        for (i, (h, (d, f))) in map.hexes.iter_mut().zip(states).enumerate() {
            *f = FogState::Visible;
            if h.teren_bazowy != Terrain::Rownina
                || units.contains(&h.coord)
                || cities.contains(&h.coord)
            {
                continue;
            }
            d.nakladka = Nakladka::Brak;
            match i % 4 {
                0 => h.teren_bazowy = Terrain::Pustynia,
                1 => d.nakladka = Nakladka::Las,
                _ => {}
            }
        }
        let grid = map.hexes.iter().map(|h| {
            let terrain = if h.teren_bazowy == Terrain::Pustynia {
                civ_renderer::pick::terrain::Terrain::Pustynia
            } else {
                civ_renderer::pick::terrain::Terrain::Rownina
            };
            civ_renderer::decor::placement::desert::DesertHexInput {
                coord: HexCoord::new(h.coord.q, h.coord.r),
                terrain,
            }
        });
        let grid: Vec<_> = grid.collect();
        #[allow(clippy::cast_possible_truncation)]
        let placed = civ_renderer::decor::placement::desert::place_desert(map.seed as i32, &grid);
        let of = |kind| {
            let o = placed.overlays.iter().find(|o| o.kind == kind);
            let h = o.expect("desert overlay").hex;
            (h.q, h.r)
        };
        let jungle = map
            .hexes
            .iter()
            .zip(&dto.hex_state)
            .find(|(h, d)| {
                d.nakladka == Nakladka::Las
                    && civ_renderer::decor::style::is_warm_jungle_forest_hex(
                        h.coord.r,
                        f64::from(map.height),
                    )
            })
            .map(|(h, _)| (h.coord.q, h.coord.r))
            .expect("a jungle hex");
        let at = [of(DesertKind::Dune), of(DesertKind::Oasis), jungle];
        (map, dto, at)
    }

    fn placed_wonder(scene: &SessionScene, (q, r): (i32, i32)) -> civ_view_model::PlacedWonderDto {
        civ_view_model::PlacedWonderDto {
            wonder_id: WONDER.to_owned(),
            hex: civ_view_model::HexCoord::new(q, r),
            owner_id: scene.last_frame().expect("frame").viewer.owner_id,
            ruin: false,
        }
    }

    /// Criterion 1 (forest, wonder) and the hides of criterion 2 on the
    /// engine's own frame; the unit range stays the unit part.
    #[test]
    fn window_draws_forest_and_wonders_of_the_session() {
        let (engine, generation, at) = session_with_decor();
        let scene = SessionScene::load(engine, generation).expect("load");
        let zoom = super::initial_zoom_flags();
        let (batches, units) = scene.object_batches_with_units(&zoom).expect("objects");
        for hex in [at.wood, at.cut, at.site] {
            assert_eq!(drawn_on(&batches, &FOREST, hex).len(), 1, "forest {hex:?}");
        }
        assert!(has_wonder(&batches, at.wonder), "wonder in the window list");
        // `hideDecorAtHex` (`main.ts:16211`, `:4312`).
        assert!(drawn_on(&batches, &FOREST, at.wonder).is_empty(), "wonder");
        assert!(drawn_on(&batches, &FOREST, at.city).is_empty(), "city");

        let labels = |b: &[SharedBatch]| b.iter().map(|b| b.label.clone()).collect::<Vec<_>>();
        assert!(!units.is_empty());
        assert_eq!(
            labels(&batches[units]),
            labels(&scene.unit_object_batches().expect("units"))
        );
    }

    /// Criterion 1 (jungle, dunes, oases): decor of the DTO frame, hidden
    /// under a wonder. Criterion 2: the order of the list and of the draw.
    #[test]
    fn window_draws_jungle_dunes_and_oases_of_the_frame() {
        let (engine, generation, _) = session_with_map_objects();
        let mut scene = SessionScene::load(engine, generation).expect("load");
        let (map, mut dto, [dune, oasis, jungle]) = desert_dto(&scene);
        let rules = scene.scene().expect("scene").map_object_rules().cloned();
        dto.wonders.push(placed_wonder(&scene, jungle));
        let map_static = show_dto(&mut scene, &map, &dto);
        let map_scene = scene.client.scene_mut().expect("scene");
        map_scene.set_map_object_rules(rules.expect("rules"));
        let zoom = super::initial_zoom_flags();
        let (batches, units) = scene.object_batches_with_units(&zoom).expect("objects");
        assert!(
            drawn_on(&batches, &["djungla:"], jungle).is_empty(),
            "under a wonder"
        );
        assert!(batches.iter().any(|b| b.label.starts_with("djungla:")));
        assert!(!drawn_on(&batches, &["dune"], dune).is_empty(), "dune");
        assert!(!drawn_on(&batches, &["oasis"], oasis).is_empty(), "oasis");

        // One block per kind, in the order of `session_object_batches`.
        let order = [
            "river:",
            "las:",
            "djungla:",
            "dune",
            "oasis",
            "improvement:",
            "deposit:",
            "village:",
            "wonder:",
            "territory:",
        ];
        let rank = |b: &SharedBatch| order.iter().position(|p| b.label.starts_with(p));
        let ranks: Vec<_> = batches[..units.start]
            .iter()
            .map(|b| rank(b).unwrap_or_else(|| panic!("unknown batch {}", b.label)))
            .collect();
        assert!(ranks.is_sorted(), "{ranks:?}");
        for (i, kind) in order.iter().enumerate() {
            assert!(ranks.contains(&i), "{kind} in the list");
        }
        assert!(batches[units.clone()].iter().all(|b| rank(b).is_none()));
        assert!(batches[units.end..].iter().all(|b| rank(b).is_none()));
        // Drawn before every transparent border band (`renderOrder` 6).
        let camera = world_camera(scene.map_size(), 640, 400);
        let drawn = civ_renderer::gpu::draw::draw_order(
            &batches,
            &civ_renderer::gpu::camera_view_proj_wgpu(&camera, 640, 400),
        );
        let at = |kinds: &[&str]| -> Vec<usize> {
            let hit = |i: &usize| kinds.iter().any(|k| batches[*i].label.starts_with(k));
            (0..drawn.len()).filter(|p| hit(&drawn[*p])).collect()
        };
        let decor = at(&["las:", "djungla:", "dune", "oasis", "wonder:"]);
        assert!(decor.iter().max() < at(&["territory:"]).iter().min());

        // The wonder moved onto the desert: the dune and the oasis go, the
        // jungle stays hidden (`decorHiddenHexKeys` is never cleared).
        dto.wonders = vec![placed_wonder(&scene, dune), placed_wonder(&scene, oasis)];
        apply_dto(&mut scene, &map_static, &dto);
        let batches = scene.object_batches(&zoom).expect("objects");
        assert!(drawn_on(&batches, &DESERT, dune).is_empty());
        assert!(drawn_on(&batches, &DESERT, oasis).is_empty());
        assert!(drawn_on(&batches, &FOREST, jungle).is_empty());
        assert!(!has_wonder(&batches, jungle) && has_wonder(&batches, dune));
    }

    /// Criterion 2: explored decor is dimmed, unknown decor is not drawn, a
    /// wonder is drawn on visible hexes only; zoom levels 2+ drop the decor
    /// (`styledDecor`, `zoomLod.ts:50-110`) and keep the wonders.
    #[test]
    fn window_decor_follows_fog_and_zoom_lod() {
        use civ_renderer::terrain::FOG_EXPLORED_BRIGHTNESS;
        use civ_view_model::FogState;
        let (engine, generation, _) = session_with_decor();
        let mut scene = SessionScene::load(engine, generation).expect("load");
        let (map, mut dto, [dune, oasis, jungle]) = desert_dto(&scene);
        let zoom = super::initial_zoom_flags();
        let wood = map
            .hexes
            .iter()
            .zip(&dto.hex_state)
            .map(|(h, d)| ((h.coord.q, h.coord.r), d.nakladka))
            .find(|(h, n)| {
                *n == civ_view_model::Nakladka::Las
                    && !civ_renderer::decor::style::is_warm_jungle_forest_hex(
                        h.1,
                        f64::from(map.height),
                    )
            })
            .expect("a forest hex")
            .0;
        let free = map
            .hexes
            .iter()
            .map(|h| (h.coord.q, h.coord.r))
            .find(|h| ![dune, oasis, jungle, wood].contains(h))
            .expect("hex");
        dto.wonders = vec![placed_wonder(&scene, free)];
        let map_static = show_dto(&mut scene, &map, &dto);
        let kinds = [
            ("las:", wood),
            ("djungla:", jungle),
            ("dune", dune),
            ("oasis", oasis),
        ];
        let mut with_fog = |scene: &mut SessionScene, state: FogState| {
            for (h, f) in map.hexes.iter().zip(&mut dto.fog.state) {
                let h = (h.coord.q, h.coord.r);
                if h == free || kinds.iter().any(|(_, k)| *k == h) {
                    *f = state;
                }
            }
            apply_dto(scene, &map_static, &dto);
            scene.object_batches(&zoom).expect("objects")
        };
        let visible = with_fog(&mut scene, FogState::Visible);
        let explored = with_fog(&mut scene, FogState::Explored);
        let hidden = with_fog(&mut scene, FogState::Unexplored);
        let again = with_fog(&mut scene, FogState::Visible);
        assert!(visible == again, "the fog leaves nothing behind");
        #[allow(clippy::cast_possible_truncation)]
        let dim = FOG_EXPLORED_BRIGHTNESS as f32;
        for (kind, hex) in kinds {
            let v = drawn_on(&visible, &[kind], hex);
            let e = drawn_on(&explored, &[kind], hex);
            assert!(!v.is_empty(), "{kind} visible");
            assert_eq!(v.len(), e.len(), "{kind} explored");
            for (a, b) in v.iter().zip(&e) {
                assert!((a * dim - b).abs() < 1e-6, "{kind}: {a} -> {b}");
            }
            assert!(drawn_on(&hidden, &[kind], hex).is_empty(), "{kind} unknown");
        }
        assert!(has_wonder(&visible, free));
        assert!(!has_wonder(&explored, free), "visible hexes only");
        assert!(!has_wonder(&hidden, free));

        let is = |b: &SharedBatch, kinds: &[&str]| kinds.iter().any(|k| b.label.starts_with(k));
        let mut levels = HashSet::new();
        for t in [0.0, 0.1, 0.3, 0.5, 0.7, 1.0] {
            let level = resolve_zoom_lod_level(t);
            levels.insert(format!("{level:?}"));
            let (b, units) = scene
                .object_batches_with_units(&zoom_flags_at(t, 0.0, 1.0))
                .expect("objects");
            // Web `styledDecor`: true on levels 0 and 1, false on 2-4.
            let near = matches!(
                level,
                civ_renderer::core::zoom_lod::ZoomLodLevel::L0
                    | civ_renderer::core::zoom_lod::ZoomLodLevel::L1
            );
            assert_eq!(b.iter().any(|b| is(b, &FOREST)), near, "forest, t = {t}");
            assert_eq!(b.iter().any(|b| is(b, &DESERT)), near, "desert, t = {t}");
            assert!(has_wonder(&b, free), "wonder, t = {t}");
            let part = scene.unit_object_batches().expect("units");
            assert!(b[units] == part[..], "unit range, t = {t}");
        }
        assert_eq!(levels.len(), 5, "every zoom level");
    }

    /// Criterion 3: the engine state changes, [`SessionScene::refresh`] shows
    /// it: a cleared forest goes, a finished wonder comes and hides the
    /// forest of its hex.
    #[test]
    fn window_refresh_shows_a_cleared_forest_and_a_built_wonder() {
        let (engine, generation, at) = session_with_decor();
        let mut scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        let zoom = super::initial_zoom_flags();
        let before = scene.object_batches(&zoom).expect("objects");
        assert_eq!(drawn_on(&before, &FOREST, at.cut).len(), 1);
        assert!(!has_wonder(&before, at.site));

        let save = edit_decor(
            &save_of(&engine),
            &[(at.cut, "Plains")],
            &[at.wonder, at.site],
            &owner_json(&engine),
        );
        change_state(&engine, &save);
        scene.refresh().expect("refresh");
        let after = scene.object_batches(&zoom).expect("objects");
        assert!(drawn_on(&after, &FOREST, at.cut).is_empty(), "cleared");
        assert_eq!(drawn_on(&after, &FOREST, at.wood).len(), 1, "kept");
        assert!(has_wonder(&after, at.site) && has_wonder(&after, at.wonder));
        assert!(drawn_on(&after, &FOREST, at.site).is_empty(), "under it");
        // `placements`: a clearing hides the clump, nothing is placed again.
        assert_eq!(scene.scene().expect("scene").decor().placements(), 1);
    }

    /// The save with exactly the improvements `rows` on the session map.
    fn with_improvements(save: &str, rows: &[((i32, i32), &str)]) -> String {
        use serde_json::{json, Value};
        fn walk(v: &mut Value, rows: &[((i32, i32), &str)]) -> usize {
            match v {
                Value::Array(a) => a.iter_mut().map(|x| walk(x, rows)).sum(),
                Value::Object(m) if m.contains_key("tiles") && m.contains_key("features") => {
                    let rows = rows.iter().map(|((q, r), key)| {
                        json!({ "position": { "x": q, "y": r }, "ulepszenia": [key] })
                    });
                    m.insert("improvements".to_owned(), rows.collect());
                    1
                }
                Value::Object(m) => m.values_mut().map(|x| walk(x, rows)).sum(),
                _ => 0,
            }
        }
        let mut json: Value = serde_json::from_str(save).expect("save json");
        assert_eq!(walk(&mut json, rows), 1, "one map in the save");
        json.to_string()
    }

    /// Round 2 (R2-1, R2-3): a farm on a forest hides its clump in the window
    /// list, a sawmill does not. The farm removed in the running session: the
    /// clump stays hidden (`decorHiddenHexKeys` of the pin only grows). A
    /// loaded game is a new session generation, so a new scene: it is back.
    #[test]
    fn window_hides_the_forest_under_a_farm_until_the_session_is_loaded() {
        let (engine, generation, at) = session_with_decor();
        let mut scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        let zoom = super::initial_zoom_flags();
        let clumps = |s: &SessionScene| {
            let b = s.object_batches(&zoom).expect("objects");
            [at.wood, at.cut].map(|h| drawn_on(&b, &FOREST, h).len())
        };
        assert_eq!(clumps(&scene), [1, 1]);
        let bare = with_improvements(&save_of(&engine), &[]);
        let farm = with_improvements(&bare, &[(at.wood, "farma"), (at.cut, "tartak")]);
        change_state(&engine, &farm);
        scene.refresh().expect("refresh");
        assert_eq!(clumps(&scene), [0, 1], "farm, sawmill");
        change_state(&engine, &bare);
        scene.refresh().expect("refresh");
        assert_eq!(clumps(&scene), [0, 1], "farm removed");

        let load = BridgeRequest::new("gpu3d-decor", EngineCommand::LoadGame { save: bare });
        let loaded = engine
            .lock()
            .expect("engine lock")
            .handle(load)
            .expect("load game")
            .response
            .session_generation
            .expect("generation");
        assert_ne!(loaded, generation, "a load is a new session");
        let scene = SessionScene::load(engine, loaded).expect("load");
        assert_eq!(clumps(&scene), [1, 1], "after a load");
    }

    // ---- R-CLAUDE-R3D-D1-HIDE-DECOR-ZRODLO-20261223: one lasting set

    /// Solids and forest clumps the window draws on `hex`.
    fn solid_and_forest(scene: &SessionScene, hex: (i32, i32)) -> [usize; 2] {
        let zoom = super::initial_zoom_flags();
        let objects = scene.object_batches(&zoom).expect("objects");
        let (world, _) = scene.world_batches(&objects).expect("world");
        [&["solid:"][..], &FOREST[..]].map(|kinds| drawn_on(&world, kinds, hex).len())
    }

    fn send(engine: &SharedEngine, command: EngineCommand) -> crate::bridge::BridgeResponse {
        let mut engine = engine.lock().expect("engine lock");
        let request = BridgeRequest::new("gpu3d-decor", command);
        engine.handle(request).expect("command").response
    }

    /// A visible hill the first city can stand on (its frame, its hex).
    fn city_on_a_hill() -> (SharedEngine, u64, SessionScene, (i32, i32)) {
        let (engine, generation) = engine_with_session();
        let mut scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        let map = scene.client.map().expect("map").map().clone();
        let fog = scene.last_frame().expect("frame").fog.state.clone();
        let hills = map.hexes.iter().zip(&fog).filter(|(h, f)| {
            **f == civ_view_model::FogState::Visible
                && h.teren_bazowy == civ_view_model::Terrain::Wzgorza
        });
        for (h, _) in hills {
            let hex = (h.coord.q, h.coord.r);
            let command = EngineCommand::FoundFirstCity {
                position: Some(PositionDto::new(
                    u16::try_from(hex.0).expect("q"),
                    u16::try_from(hex.1).expect("r"),
                )),
            };
            assert_eq!(solid_and_forest(&scene, hex), [1, 0], "before the city");
            let request = BridgeRequest::new("gpu3d-decor", command);
            let founded = engine.lock().expect("engine lock").handle(request);
            if founded.is_err() {
                continue;
            }
            scene.refresh().expect("refresh");
            let city = scene.last_frame().expect("frame").cities[0].hex;
            assert_eq!((city.q, city.r), hex);
            return (engine, generation, scene, hex);
        }
        panic!("no visible hill takes the first city");
    }

    /// Real engine commands: the hill goes with the first city and stays away
    /// over the next turns; a loaded save and a new game start from the state
    /// of their first frame (their scenes equal ones built from scratch).
    #[test]
    fn window_hides_the_hill_under_a_founded_city() {
        let (engine, generation, mut scene, hex) = city_on_a_hill();
        assert_eq!(solid_and_forest(&scene, hex), [0, 0], "founded");
        for _ in 0..2 {
            send(&engine, EngineCommand::AdvanceTurn);
            scene.refresh().expect("refresh");
            assert_eq!(solid_and_forest(&scene, hex), [0, 0], "next turn");
        }
        // An improvement comes and goes on another hill (save edit under the
        // same session: the engine has no command that removes one).
        let bare = with_improvements(&save_of(&engine), &[]);
        let map = scene.client.map().expect("map").map().clone();
        let fog = scene.last_frame().expect("frame").fog.state.clone();
        let mut hills = map.hexes.iter().zip(&fog);
        let hill = hills
            .find(|(h, f)| {
                **f == civ_view_model::FogState::Visible
                    && h.teren_bazowy == civ_view_model::Terrain::Wzgorza
                    && (h.coord.q, h.coord.r) != hex
            })
            .map(|(h, _)| (h.coord.q, h.coord.r))
            .expect("another visible hill");
        assert_eq!(solid_and_forest(&scene, hill), [1, 0]);
        let road = with_improvements(&bare, &[(hill, "droga")]);
        for save in [&road, &bare, &bare] {
            change_state(&engine, save);
            scene.refresh().expect("refresh");
            assert_eq!(solid_and_forest(&scene, hill), [0, 0]);
        }

        let set = |s: &SessionScene| -> HashSet<HexCoord> {
            (**s.scene().expect("scene").decor_hidden()).clone()
        };
        assert!(set(&scene).contains(&HexCoord::new(hill.0, hill.1)));
        let loaded = send(&engine, EngineCommand::LoadGame { save: bare.clone() })
            .session_generation
            .expect("generation");
        assert_ne!(loaded, generation);
        let after = SessionScene::load(Arc::clone(&engine), loaded).expect("load");
        assert_eq!(solid_and_forest(&after, hill), [1, 0], "after a load");
        assert_eq!(solid_and_forest(&after, hex), [0, 0], "the city is there");
        // The same save in an engine that never saw the events.
        let (other, _) = engine_with_session();
        let first = send(&other, EngineCommand::LoadGame { save: bare })
            .session_generation
            .expect("generation");
        let first = SessionScene::load(other, first).expect("load");
        assert_eq!(set(&after), set(&first));
        let (a, b) = (after.scene().expect("scene"), first.scene().expect("scene"));
        assert_eq!(a.terrain(), b.terrain());
        assert_eq!(a.decor().forests(), b.decor().forests());

        let new_game = EngineCommand::CreateSession {
            params: Default::default(),
        };
        let new_game = send(&engine, new_game).session_generation;
        let new_game = new_game.expect("generation");
        let new_game = SessionScene::load(engine, new_game).expect("load");
        assert!(set(&new_game).is_empty(), "no city yet");
    }

    /// The engine has no command that razes a city and clears the forest under
    /// one, so both come from its frame edited as a DTO: hill and forest of one
    /// hex go with the city and do not come back. The cursor meets the same
    /// solids as the eye.
    #[test]
    fn window_keeps_hill_and_forest_hidden_when_the_city_is_gone() {
        let (_, _, mut scene, hex) = city_on_a_hill();
        let map = scene.client.map().expect("map").map().clone();
        let i = map
            .hexes
            .iter()
            .position(|h| (h.coord.q, h.coord.r) == hex)
            .expect("hex");
        let mut city = scene.last_frame().expect("frame").clone();
        city.hex_state[i].nakladka = civ_view_model::Nakladka::Las;
        // A unit on the hex would hide the clump by itself.
        city.units.clear();
        city.stacks.visible_ids.clear();
        let mut bare = city.clone();
        bare.cities.clear();
        let mut cut = city.clone();
        cut.cities.clear();
        cut.hex_state[i].nakladka = civ_view_model::Nakladka::Brak;

        let (w, h) = (1280u32, 800u32);
        let rect = ClientRect {
            left: 0.0,
            top: 0.0,
            width: f64::from(w),
            height: f64::from(h),
        };
        let (x, z) = civ_renderer::pick::hex::axial_to_world(HexCoord::new(hex.0, hex.1), 1.0);
        let camera = PickCamera {
            target_x: x,
            target_z: z,
            dist: 12.0,
            ..world_camera(scene.map_size(), w, h)
        };
        // A grid of points around the hill, against the list of the scene.
        let picks_match = |s: &SessionScene| {
            let list = s.scene().expect("scene").terrain_pick_scene(true);
            let matrices = camera.matrices(rect.width, rect.height);
            for (px, py) in (300..500).step_by(40).flat_map(|y| {
                let row = (540..740).step_by(40);
                row.map(move |x| (f64::from(x), f64::from(y)))
            }) {
                let ray = matrices.ray_from_client(px, py, &rect).expect("ray");
                let top = |h| list.top_y_at(h);
                let want = civ_renderer::pick::ray_to_hex(&ray, &list.meshes, &top);
                assert_eq!(
                    s.pick_hex(&camera, &rect, px, py).expect("pick"),
                    want.map(|p| p.hex).filter(|h| s.hexes.contains(h)),
                    "at {px},{py}"
                );
            }
        };
        for events in [[&city, &bare, &bare], [&cut, &cut, &cut]] {
            let statik = show_dto(&mut scene, &map, &bare);
            scene.pick = Mutex::default();
            assert_eq!(solid_and_forest(&scene, hex), [1, 1], "before");
            picks_match(&scene);
            for f in events {
                apply_dto(&mut scene, &statik, f);
                assert_eq!(solid_and_forest(&scene, hex), [0, 0]);
                picks_match(&scene);
            }
            assert_eq!(scene.pick_index_builds(), 2, "one rebuild for the event");
        }
    }

    /// `syncForestForUnits` (`main.ts:14554-14562`): no clump under a shown
    /// unit; it comes back when the unit leaves.
    #[test]
    fn window_hides_the_forest_under_units() {
        let (engine, generation, at) = session_with_decor();
        let mut scene = SessionScene::load(engine, generation).expect("load");
        let zoom = super::initial_zoom_flags();
        let map = scene.client.map().expect("map").clone();
        let mut dto = scene.last_frame().expect("frame").clone();
        let rebuilds = |s: &SessionScene| {
            s.object_batches(&zoom).expect("objects");
            s.decor_rebuilds()
        };
        let first = rebuilds(&scene);
        let shown = dto.stacks.visible_ids[0];
        let unit = dto.units.iter().position(|u| u.id == shown).expect("unit");
        let home = dto.units[unit].hex;
        dto.units[unit].hex = civ_view_model::HexCoord::new(at.wood.0, at.wood.1);
        apply_dto(&mut scene, &map, &dto);
        let on = scene.object_batches(&zoom).expect("objects");
        assert!(drawn_on(&on, &FOREST, at.wood).is_empty(), "under the unit");
        assert_eq!(drawn_on(&on, &FOREST, at.cut).len(), 1);
        assert_eq!(rebuilds(&scene), (first.0 + 1, first.1), "forest only");
        dto.units[unit].hex = home;
        apply_dto(&mut scene, &map, &dto);
        let back = scene.object_batches(&zoom).expect("objects");
        assert_eq!(drawn_on(&back, &FOREST, at.wood).len(), 1, "back");
    }

    /// Criterion 4: refresh, hover and zoom without a change place no clump
    /// and export no batch again.
    #[test]
    fn window_decor_is_not_rebuilt_without_a_change() {
        let (engine, generation, _) = session_with_decor();
        let mut scene = SessionScene::load(engine, generation).expect("load");
        let zoom = super::initial_zoom_flags();
        let before = scene.object_batches(&zoom).expect("objects");
        let stats = |s: &SessionScene| {
            let d = s.scene().expect("scene").decor();
            (d.placements(), d.forest_revision(), s.decor_rebuilds())
        };
        let first = stats(&scene);
        assert_eq!((first.0, first.2), (1, (2, 1)), "one export per kind");
        for i in 0..5 {
            scene.refresh().expect("refresh");
            scene
                .set_hover_hex(Some(HexCoord::new(i, 1)))
                .expect("hover");
            scene
                .object_batches(&zoom_flags_at(f64::from(i) / 4.0, 0.0, 1.0))
                .expect("objects");
        }
        assert_eq!(stats(&scene), first, "nothing built again");
        scene.set_hover_hex(None).expect("hover");
        assert!(scene.object_batches(&zoom).expect("objects") == before);
    }

    /// Cost on the 168x120 session map, all visible (criterion 4). Run with
    /// `cargo test --release --features gpu3d --lib window_decor_cost --
    /// --ignored --nocapture`.
    #[test]
    #[ignore = "measurement"]
    fn window_decor_cost_168x120() {
        use civ_client::{FrameInputs, MapStatic};
        use civ_view_model::Nakladka;
        let (engine, generation, _) = session_with_decor();
        let mut scene = SessionScene::load(engine, generation).expect("load");
        let (map, mut dto, _) = desert_dto(&scene);
        for i in [50, 5050, 10050] {
            let h = map.hexes[i].coord;
            dto.wonders.push(placed_wonder(&scene, (h.q, h.r)));
        }
        let map_static = MapStatic::from_dto(&map).expect("map");
        let inputs = |dto: &civ_view_model::RenderLayersDto| {
            FrameInputs::from_dto(&map_static, dto, &MapUiState::WEB_INITIAL, false)
                .expect("inputs")
        };
        let woods: Vec<usize> = (0..map.hexes.len())
            .filter(|i| dto.hex_state[*i].nakladka == Nakladka::Las)
            .collect();
        let zoom = super::initial_zoom_flags();
        let bare = ZoomLodFlags {
            styled_decor: false,
            ..zoom
        };
        let mut rows: std::collections::BTreeMap<&str, Vec<f64>> = Default::default();
        for cleared in woods.iter().take(7) {
            show_dto(&mut scene, &map, &dto);
            let first = inputs(&dto);
            let mut time = |name, f: &mut dyn FnMut()| {
                let t = std::time::Instant::now();
                f();
                let row = rows.entry(name).or_default();
                row.push(t.elapsed().as_secs_f64() * 1e3);
            };
            // The decor alone, on a fresh renderer state.
            let decor_of = |f: &FrameInputs| -> Vec<ForestHexInput> {
                let hexes = f.map_objects.hexes.iter();
                let las = civ_renderer::models::improvements::Nakladka::Las;
                hexes
                    .map(|h| ForestHexInput {
                        coord: h.coord,
                        terrain: h.terrain,
                        las: h.nakladka == las,
                    })
                    .collect()
            };
            let hexes = decor_of(&first);
            let hidden = civ_renderer::view::DecorHiddenHexes::default();
            let grid: Vec<_> = hexes.iter().map(|h| (h.coord, h.terrain)).collect();
            let mut decor = None;
            #[allow(clippy::cast_possible_truncation)]
            time("1 decor: first sync", &mut || {
                let mut d = DecorSync::new(map.seed as i32, map.height, grid.iter().copied());
                d.sync(hexes.iter().copied(), &hidden, [], &first.fog);
                decor = Some(d);
            });
            let mut decor = decor.expect("decor");
            time("2 decor: equal frame", &mut || {
                decor.sync(hexes.iter().copied(), &hidden, [], &first.fog);
            });
            let mut changed = dto.clone();
            changed.hex_state[*cleared].nakladka = Nakladka::Brak;
            let cut = inputs(&changed);
            let cut_hexes = decor_of(&cut);
            time("3 decor: one hex cleared", &mut || {
                let mut hidden = hidden.clone();
                let las = |h: &[ForestHexInput]| -> Vec<HexCoord> {
                    h.iter().filter(|h| h.las).map(|h| h.coord).collect()
                };
                hidden.advance(&HashSet::new(), las(&hexes).into_iter());
                hidden.advance(&HashSet::new(), las(&cut_hexes).into_iter());
                decor.sync(cut_hexes.iter().copied(), &hidden, [], &first.fog);
            });
            assert_eq!((decor.placements(), decor.forest_revision()), (1, 2));

            // The window path.
            time("4 list: first export", &mut || {
                scene.object_batches(&zoom).expect("objects");
            });
            time("5 list: equal frame", &mut || {
                scene.object_batches(&zoom).expect("objects");
            });
            time("6 list: equal frame, no forest / desert", &mut || {
                scene.object_batches(&bare).expect("objects");
            });
            let mut apply = |name, f: &FrameInputs, scene: &mut SessionScene| {
                time(name, &mut || {
                    let map_scene = scene.client.scene_mut().expect("scene");
                    map_scene.apply(f).expect("apply");
                });
            };
            apply("7 apply: equal frame", &first, &mut scene);
            apply("8 apply: one hex cleared", &cut, &mut scene);
            time("9 list: one hex cleared", &mut || {
                scene.object_batches(&zoom).expect("objects");
            });
        }
        let list = scene.object_batches(&zoom).expect("objects");
        eprintln!("{} forests, {} batches", woods.len(), list.len());
        for (name, r) in &mut rows {
            r.sort_by(f64::total_cmp);
            eprintln!("{name}: median {:.3} ms", r[r.len() / 2]);
        }
    }

    /// R-CLAUDE-R3D-D2-LOD-OKNO-BRYLY-20261230: while `styledDecor` is off
    /// (levels 2+) the solids are not drawn, so the window pick does not hit
    /// them either (`input/picker.ts:199-212` skips invisible meshes); back
    /// near it hits them again. The pick list is rebuilt only when
    /// `styledDecor` changes.
    #[test]
    fn window_pick_ignores_the_solids_the_zoom_hides() {
        use civ_renderer::pick::hex::{axial_to_world, HEX_R};
        use civ_renderer::pick::three::Vec3;
        use civ_view_model::Terrain;
        let (engine, generation) = engine_with_session();
        engine
            .lock()
            .expect("engine lock")
            .handle(BridgeRequest::new(
                "gpu3d-pick-lod",
                EngineCommand::FoundFirstCity { position: None },
            ))
            .expect("city");
        let mut scene = SessionScene::load(engine, generation).expect("load");
        let (map, dto, painted) = scene.test_relief_and_shore();
        let shown = scene.test_show(&map, &dto);
        let mountain = *painted
            .iter()
            .find(|p| {
                let hex = shown.map().hexes.iter().find(|h| h.coord == **p);
                hex.expect("hex").teren_bazowy == Terrain::Gory
            })
            .expect("a mountain");
        let at = HexCoord::new(mountain.q, mountain.r);
        let (w, h) = (640_u32, 400_u32);
        let rect = ClientRect {
            left: 0.0,
            top: 0.0,
            width: f64::from(w),
            height: f64::from(h),
        };
        let (x, z) = axial_to_world(at, HEX_R);
        let camera = PickCamera {
            target_x: x,
            target_z: z,
            dist: 6.0,
            ..world_camera(scene.map_size(), w, h)
        };
        let [px, py] = civ_renderer::gpu::project_to_pixel(Vec3::new(x, 0.0, z), &camera, w, h)
            .expect("on screen");
        let near = initial_zoom_flags();
        let far = zoom_flags_at(0.5, 0.0, 1.0);
        let pick = |scene: &SessionScene, (x, y): (f64, f64)| {
            scene.pick_hex(&camera, &rect, x, y).expect("pick")
        };
        // Up the screen from the middle of the hex: where the summit covers
        // the ground of the hex behind it.
        let mut found = None;
        for dy in 0..200 {
            let point = (px, py - f64::from(dy));
            scene.set_zoom_flags(&near);
            let with_solid = pick(&scene, point);
            scene.set_zoom_flags(&far);
            if with_solid == Some(at) && pick(&scene, point) != Some(at) {
                found = Some(point);
                break;
            }
        }
        let point = found.expect("a point that only the summit covers");
        scene.set_zoom_flags(&near);
        assert_eq!(pick(&scene, point), Some(at), "near: the mountain");
        let builds = scene.pick_index_builds();
        assert_eq!(pick(&scene, point), Some(at));
        assert_eq!(scene.pick_index_builds(), builds, "same zoom, same list");
        scene.set_zoom_flags(&far);
        assert_ne!(pick(&scene, point), Some(at), "far: the ground behind");
        assert_eq!(scene.pick_index_builds(), builds + 1);
        scene.set_zoom_flags(&zoom_flags_at(1.0, 0.0, 1.0));
        assert_ne!(pick(&scene, point), Some(at), "farthest");
        assert_eq!(scene.pick_index_builds(), builds + 1, "solids still off");
        // A new map detail setting builds the terrain again, the camera stays
        // far: the engine's hills stay out of the list.
        scene
            .set_quality(QualityTier::High, QualityTier::Low)
            .expect("quality");
        let hills = |s: &SessionScene| {
            let (list, _) = s.world_batches(&[]).expect("list");
            list.iter().any(|b| b.label.starts_with("solid:"))
        };
        assert!(!hills(&scene), "rebuilt far out");
        scene.set_zoom_flags(&near);
        assert!(hills(&scene), "rebuilt, near");
    }

    /// Every decor kind changes the pixels of the window frame at its hex.
    #[test]
    fn window_frame_shows_the_decor_and_wonders() {
        use civ_renderer::pick::hex::{axial_to_world, HEX_R};
        use civ_renderer::pick::three::Vec3;
        let (engine, generation, at) = session_with_decor();
        let mut scene = SessionScene::load(engine, generation).expect("load");
        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err @ GpuError::NoAdapter(_)) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d decor", &err);
                return;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        let (w, h) = (640u32, 400u32);
        let check = |scene: &SessionScene, name: &str, label: &str, hex: (i32, i32)| {
            let objects = scene
                .object_batches(&super::initial_zoom_flags())
                .expect("objects");
            let (x, z) = axial_to_world(HexCoord::new(hex.0, hex.1), HEX_R);
            let camera = PickCamera {
                target_x: x,
                target_z: z,
                dist: 10.0,
                ..world_camera(scene.map_size(), w, h)
            };
            let without: Vec<SharedBatch> = objects
                .iter()
                .filter(|b| !b.label.starts_with(label))
                .cloned()
                .collect();
            let with = scene.render(&ctx, w, h, &objects, &camera).expect("render");
            let bare = scene.render(&ctx, w, h, &without, &camera).expect("render");
            if let Ok(dir) = std::env::var("CIV_GPU3D_OBJECTS_DIR") {
                with.save_png(&std::path::Path::new(&dir).join(format!("okno-{name}.png")))
                    .expect("png");
            }
            let px = civ_renderer::gpu::project_to_pixel(Vec3::new(x, 0.0, z), &camera, w, h)
                .expect("on screen");
            let pairs = with
                .data
                .as_chunks::<4>()
                .0
                .iter()
                .zip(bare.data.as_chunks::<4>().0.iter());
            let near = pairs
                .enumerate()
                .filter(|(i, (a, b))| {
                    #[allow(clippy::cast_precision_loss)]
                    let (px_x, px_y) = ((i % w as usize) as f64, (i / w as usize) as f64);
                    a != b && (px_x - px[0]).hypot(px_y - px[1]) < 80.0
                })
                .count();
            eprintln!("{name} {hex:?}: {near} px changed");
            assert!(near > 50, "{name} is drawn: {near} px");
        };
        check(&scene, "las", "las:", at.wood);
        check(&scene, "cud", &wonder_label(at.wonder), at.wonder);
        let (map, dto, [dune, oasis, jungle]) = desert_dto(&scene);
        show_dto(&mut scene, &map, &dto);
        check(&scene, "dzungla", "djungla:", jungle);
        check(&scene, "wydma", "dune", dune);
        check(&scene, "oaza", "oasis", oasis);
    }

    // -------- R-CLAUDE-R3D-D1-OKNO-NAKLADKI-20261224: map overlays

    /// Label prefixes of the five overlays in the draw list of the window.
    const OVERLAYS: [&str; 5] = [
        "culture-range:",
        "religion-range:",
        "trade-route@",
        "worker:",
        "okolica-",
    ];

    /// A session after the first city whose frame gets the overlay data the
    /// engine does not send yet (`render_frame.rs` `overlays_view`:
    /// `cultureRange` / `religionRange` / `okolica` `None`, no `tradeRoutes`,
    /// no `workerFields`). Everything after the DTO is the window path.
    struct OverlayWindow {
        scene: SessionScene,
        map: civ_client::MapStatic,
        dto: civ_view_model::RenderLayersDto,
        cache: civ_renderer::view::TerritoryBorderCache,
        city: (i32, i32),
    }

    impl OverlayWindow {
        fn new() -> Self {
            use civ_view_model as vm;
            let (engine, generation) = engine_with_session();
            engine
                .lock()
                .expect("engine lock")
                .handle(BridgeRequest::new(
                    "gpu3d-test",
                    EngineCommand::FoundFirstCity { position: None },
                ))
                .expect("FoundFirstCity");
            let scene = SessionScene::load(engine, generation).expect("load");
            let map = scene.client.map().expect("map").clone();
            let mut dto = scene.last_frame().expect("frame").clone();
            let me = dto.viewer.owner_id;
            let c = dto.cities.iter().find(|c| c.owner_id == me).expect("city");
            let (id, city) = (c.id, (c.hex.q, c.hex.r));
            // Every hex around the city is known: icons are not fogged out.
            dto.fog.state.fill(vm::FogState::Visible);
            let near = |range: i32| -> Vec<vm::HexCoord> {
                let all = map.map().hexes.iter().map(|h| h.coord);
                all.filter(|h| {
                    let (dq, dr) = (h.q - city.0, h.r - city.1);
                    dq.abs().max(dr.abs()).max((dq + dr).abs()) <= range
                })
                .collect()
            };
            let at = |dq, dr| vm::HexCoord::new(city.0 + dq, city.1 + dr);
            let land: Vec<_> = near(3)
                .into_iter()
                .filter(|h| {
                    let t = map.map().hexes.iter().find(|m| m.coord == *h);
                    let t = t.expect("hex").teren_bazowy;
                    let no = [vm::Terrain::Morze, vm::Terrain::Gory];
                    !no.contains(&t) && (h.q, h.r) != city
                })
                .collect();
            assert!(land.len() >= 3, "land around the city");
            let o = &mut dto.overlays;
            o.culture_range = Some(near(1));
            o.religion_range = Some(near(2));
            o.trade_routes = vec![
                vm::TradeRouteDto {
                    from: at(0, 0),
                    to: at(4, 0),
                    medium: vm::TradeMedium::Lad,
                },
                vm::TradeRouteDto {
                    from: at(0, 0),
                    to: at(-2, 4),
                    medium: vm::TradeMedium::Morze,
                },
            ];
            let field = |hex| vm::WorkerFieldDto { hex, owner_id: me };
            o.worker_fields = land.iter().take(3).copied().map(field).collect();
            let value = vm::TileYieldDto {
                zywnosc: Some(2.0),
                praca: Some(1.0),
                handel: None,
            };
            o.okolica = Some(vm::OkolicaViewDto {
                city_id: id,
                city_hex: at(0, 0),
                range: 2.0,
                worked_hexes: land.iter().take(2).copied().collect(),
                yields: near(2).into_iter().map(|h| (h, value)).collect(),
                show_yields: Some(true),
                owner_id: me,
            });
            Self {
                scene,
                map,
                dto,
                cache: Default::default(),
                city,
            }
        }

        /// The frame of the DTO, as the client applies it.
        fn show(&mut self, panel: bool) {
            use civ_client::HighlightPriority;
            let ui = MapUiState {
                is_city_panel_open: panel,
                ..MapUiState::WEB_INITIAL
            };
            let inputs = civ_client::FrameInputs::from_dto_cached(
                &self.map,
                &self.dto,
                &ui,
                false,
                HighlightPriority::Build,
                &mut self.cache,
            )
            .expect("inputs");
            let scene = self.scene.client.scene_mut().expect("scene");
            scene.apply(&inputs).expect("apply");
        }

        fn camera(&self) -> PickCamera {
            let (x, z) = civ_renderer::pick::hex::axial_to_world(
                HexCoord::new(self.city.0, self.city.1),
                civ_renderer::pick::hex::HEX_R,
            );
            PickCamera {
                target_x: x,
                target_z: z,
                dist: 14.0,
                ..world_camera(self.scene.map_size(), OVERLAY_FRAME.0, OVERLAY_FRAME.1)
            }
        }

        /// The object list and the billboards of one frame, as `World::render`
        /// puts them together.
        fn list(&mut self) -> Vec<SharedBatch> {
            let (camera, (w, h)) = (self.camera(), OVERLAY_FRAME);
            let zoom = super::initial_zoom_flags();
            let mut out = self.scene.object_batches(&zoom).expect("objects");
            out.extend(self.scene.label_batches(&camera, w, h).expect("labels"));
            out
        }

        fn drawn(&mut self) -> Vec<&'static str> {
            let list = self.list();
            let has = |p: &&str| list.iter().any(|b| b.label.starts_with(*p));
            OVERLAYS.into_iter().filter(|p| has(p)).collect()
        }
    }

    const OVERLAY_FRAME: (u32, u32) = (640, 400);

    /// Criterion 2: every overlay of the frame is in the draw list of the
    /// window, an overlay the frame does not have is not; the open city panel
    /// swaps the world overlays for the surroundings (`main.ts:6645`,
    /// `:15382`, `:15434`, `:15629`).
    #[test]
    fn window_draws_each_map_overlay_of_the_frame() {
        let mut w = OverlayWindow::new();
        assert!(w.drawn().is_empty(), "the session frame has no overlay");
        w.show(false);
        assert_eq!(w.drawn(), OVERLAYS[..4], "all world overlays");
        let list = w.list();
        let of = |p: &str| -> Vec<&SharedBatch> {
            list.iter().filter(|b| b.label.starts_with(p)).collect()
        };
        let arcs = of("trade-route@");
        assert_eq!(arcs.len(), 2, "one line per route");
        for a in &arcs {
            assert_eq!(a.topology, civ_renderer::gpu::BatchTopology::Lines);
            assert_eq!(a.indices.len(), 2 * 28, "ARC_SEGMENTS");
            assert_eq!(a.render_order, 7);
            assert!(a.material.transparent && !a.material.depth_write && a.material.depth_test);
        }
        assert_ne!(arcs[0].colors, arcs[1].colors, "land and sea colour");
        assert_eq!(of("worker:").len(), 3, "one icon per field");
        assert!(of("worker:").iter().all(|b| !b.material.depth_test));

        // Outside the part a move glide replaces.
        let zoom = super::initial_zoom_flags();
        let (objects, units) = w.scene.object_batches_with_units(&zoom).expect("objects");
        for (i, b) in objects.iter().enumerate() {
            let overlay = OVERLAYS.iter().any(|p| b.label.starts_with(p));
            assert!(!(overlay && units.contains(&i)), "{} in units", b.label);
        }

        // Each one alone out of the frame.
        let full = w.dto.clone();
        for (i, gone) in OVERLAYS[..4].iter().enumerate() {
            w.dto = full.clone();
            match i {
                0 => w.dto.overlays.culture_range = None,
                1 => w.dto.overlays.religion_range = None,
                2 => w.dto.overlays.trade_routes.clear(),
                _ => w.dto.overlays.worker_fields.clear(),
            }
            w.show(false);
            let left: Vec<_> = OVERLAYS[..4]
                .iter()
                .copied()
                .filter(|p| p != gone)
                .collect();
            assert_eq!(w.drawn(), left, "without {gone}");
        }

        w.dto = full;
        w.show(true);
        assert_eq!(w.drawn(), ["okolica-"], "open city panel");
        let list = w.list();
        for p in ["okolica-range:", "okolica-city-center:", "okolica-worked:"] {
            assert!(list.iter().any(|b| b.label.starts_with(p)), "{p}");
        }
        let yields = list
            .iter()
            .filter(|b| b.label.starts_with("yield:"))
            .count();
        assert!(yields > 5, "yield labels: {yields}");
        w.dto.overlays.okolica = None;
        w.show(true);
        assert!(w.drawn().is_empty(), "foreign city: no surroundings");
        assert!(!w.list().iter().any(|b| b.label.starts_with("yield:")));
        // The next state of the session replaces the frame.
        w.show(false);
        w.scene.refresh().expect("refresh");
        assert!(w.drawn().is_empty(), "session refresh");
    }

    /// Criterion 2: the order of the renderer over the whole list of the
    /// window: opaque objects, range tints and lines, routes, city outlines
    /// and badges, worker icons, yield labels (`renderOrder` 3 / 6 / 7 / 12 /
    /// 18 / 20, `rangeOverlay.ts:69`, `:222`, `:791`,
    /// `tradeRoutesOverlay.ts:71`, `cityMapOutline.ts`, `cityMapStatChip.ts`,
    /// `workerFieldOverlay.ts`, `cityOkolicaOverlay.ts`).
    #[test]
    fn window_map_overlays_keep_the_web_draw_order() {
        use civ_renderer::gpu::{camera_view_proj_wgpu, draw::draw_order};
        let mut w = OverlayWindow::new();
        let check = |w: &mut OverlayWindow, order: &[&str]| {
            let list = w.list();
            let (list, _) = w.scene.world_batches(&list).expect("world");
            let view = camera_view_proj_wgpu(&w.camera(), OVERLAY_FRAME.0, OVERLAY_FRAME.1);
            let drawn: Vec<&SharedBatch> = draw_order(&list, &view)
                .into_iter()
                .map(|i| &list[i])
                .collect();
            let span = |p: &str| {
                let hit = |b: &&SharedBatch| b.label.starts_with(p);
                let first = drawn.iter().position(hit);
                let last = drawn.iter().rposition(hit);
                (
                    first.unwrap_or_else(|| panic!("{p} drawn")),
                    last.unwrap_or_default(),
                )
            };
            for pair in order.windows(2) {
                let (a, b) = (span(pair[0]), span(pair[1]));
                assert!(a.1 < b.0, "{} before {}: {a:?} {b:?}", pair[0], pair[1]);
            }
            let first = span(order[0]).0;
            let opaque = drawn.iter().rposition(|b| !b.material.transparent);
            assert!(opaque < Some(first), "after every opaque object");
        };
        w.show(false);
        check(
            &mut w,
            &["culture-range:", "trade-route@", "outline:", "worker:"],
        );
        check(&mut w, &["religion-range:", "trade-route@", "badge:"]);
        check(&mut w, &["territory:", "trade-route@", "badge:", "worker:"]);
        w.show(true);
        check(&mut w, &["okolica-", "outline:", "yield:"]);
        check(&mut w, &["territory:", "badge:", "yield:"]);
    }

    /// Criterion 3: a new frame without a change (hover), a zoom level and a
    /// camera move build no overlay again; every change of the state does and
    /// is seen in the list.
    #[test]
    fn window_map_overlays_are_rebuilt_only_on_a_change() {
        let mut w = OverlayWindow::new();
        for panel in [false, true] {
            w.show(panel);
            let before = w.list();
            let builds = (w.cache.layer_builds(), w.scene.map_overlay_rebuilds());
            assert!(builds.0 > 0 && builds.1 > 0);
            for i in 0..5 {
                w.show(panel);
                let zoom = zoom_flags_at(f64::from(i) / 4.0, 0.0, 1.0);
                w.scene.object_batches(&zoom).expect("objects");
                let mut camera = w.camera();
                camera.target_x += f64::from(i);
                w.scene.label_batches(&camera, 640, 400).expect("labels");
            }
            let after = (w.cache.layer_builds(), w.scene.map_overlay_rebuilds());
            assert_eq!(after, builds, "panel {panel}: nothing built again");
            assert!(w.list() == before, "panel {panel}: the same list");
        }
        w.show(false);
        let count = |w: &mut OverlayWindow, p: &str| {
            let list = w.list();
            list.iter().filter(|b| b.label.starts_with(p)).count()
        };
        assert_eq!(count(&mut w, "trade-route@"), 2);
        w.dto.overlays.trade_routes.pop();
        let builds = w.cache.layer_builds();
        w.show(false);
        assert_eq!(count(&mut w, "trade-route@"), 1, "a route is gone");
        assert_eq!(w.cache.layer_builds(), builds + 1, "only the routes");
        // The fog of a worked hex alone (`syncWorkerFieldOverlayFog`).
        let hex = w.dto.overlays.worker_fields[0].hex;
        let i = w.map.map().hexes.iter().position(|h| h.coord == hex);
        let i = i.expect("hex");
        let label = format!("worker:{},{}", hex.q, hex.r);
        let opacity = |w: &mut OverlayWindow| {
            let list = w.list();
            let icon = list.iter().find(|b| b.label == label);
            icon.expect("icon").material.opacity
        };
        let clear = opacity(&mut w);
        w.dto.fog.state[i] = civ_view_model::FogState::Explored;
        w.show(false);
        let dim = opacity(&mut w);
        assert!(dim > 0.0 && dim < clear, "explored: {dim} < {clear}");
        w.dto.fog.state[i] = civ_view_model::FogState::Unexplored;
        w.show(false);
        assert_eq!(count(&mut w, "worker:"), 2, "icon under the fog");
    }

    /// Every overlay of the list changes the pixels of the window frame.
    #[test]
    fn window_frame_shows_the_map_overlays() {
        let mut w = OverlayWindow::new();
        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err @ GpuError::NoAdapter(_)) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d overlays", &err);
                return;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        for (panel, labels) in [
            (false, &OVERLAYS[..4]),
            (true, &["okolica-", "yield:"] as &[&str]),
        ] {
            w.show(panel);
            let list = w.list();
            let camera = w.camera();
            let render = |list: &[SharedBatch]| {
                w.scene
                    .render(&ctx, OVERLAY_FRAME.0, OVERLAY_FRAME.1, list, &camera)
                    .expect("render")
            };
            let with = render(&list);
            if let Ok(dir) = std::env::var("CIV_GPU3D_OBJECTS_DIR") {
                let name = format!("okno-nakladki-panel-{panel}.png");
                with.save_png(&std::path::Path::new(&dir).join(name))
                    .expect("png");
            }
            for label in labels {
                let mut without = list.clone();
                without.retain(|b| !b.label.starts_with(label));
                let bare = render(&without);
                let pairs = with
                    .data
                    .as_chunks::<4>()
                    .0
                    .iter()
                    .zip(bare.data.as_chunks::<4>().0.iter());
                let changed = pairs.filter(|(a, b)| a != b).count();
                eprintln!("{label} {changed} px changed");
                assert!(changed > 100, "{label} is drawn: {changed} px");
            }
        }
    }

    /// Cost of the window list on the 168x120 session map with many overlays.
    /// Run with `cargo test --release --features gpu3d --lib
    /// window_overlay_cost -- --ignored --nocapture`.
    #[test]
    #[ignore = "measurement"]
    fn window_overlay_cost_168x120() {
        let mut w = OverlayWindow::new();
        // Late game: 600 hexes of culture / religion, 40 routes, 400 workers.
        let land: Vec<_> = (w.map.map().hexes.iter())
            .filter(|h| h.teren_bazowy == civ_view_model::Terrain::Rownina)
            .map(|h| h.coord)
            .collect();
        let me = w.dto.viewer.owner_id;
        let field = |hex| civ_view_model::WorkerFieldDto { hex, owner_id: me };
        let route = |i: usize| civ_view_model::TradeRouteDto {
            from: land[i],
            to: land[i + 200],
            medium: civ_view_model::TradeMedium::Lad,
        };
        let none = w.dto.clone();
        let mut many = w.dto.clone();
        many.overlays.culture_range = Some(land.iter().take(600).copied().collect());
        many.overlays.religion_range = Some(land.iter().skip(300).take(600).copied().collect());
        many.overlays.trade_routes = (0..40).map(route).collect();
        many.overlays.worker_fields = land.iter().take(400).copied().map(field).collect();
        let mut none = none;
        none.overlays = w.scene.last_frame().expect("frame").overlays.clone();
        let zoom = super::initial_zoom_flags();
        for (name, dto, panel) in [
            ("no overlay", &none, false),
            ("world overlays", &many, false),
            ("city panel", &many, true),
        ] {
            w.dto = dto.clone();
            w.show(panel);
            w.list();
            let camera = w.camera();
            let mut rows = [Vec::new(), Vec::new(), Vec::new()];
            for _ in 0..21 {
                let mut time = |k: usize, f: &mut dyn FnMut()| {
                    let t = std::time::Instant::now();
                    f();
                    rows[k].push(t.elapsed().as_secs_f64() * 1e3);
                };
                time(0, &mut || w.show(panel));
                time(1, &mut || {
                    w.scene.object_batches(&zoom).expect("objects");
                });
                time(2, &mut || {
                    w.scene.label_batches(&camera, 1280, 800).expect("labels");
                });
            }
            let median = rows.map(|mut r| {
                r.sort_by(f64::total_cmp);
                r[r.len() / 2]
            });
            eprintln!(
                "{name}: equal frame {:.3} ms, object list {:.3} ms, labels per frame {:.3} ms",
                median[0], median[1], median[2]
            );
        }
    }

    /// R-CLAUDE-R3D-PICK-TEREN-20261222: the window picks the hex under the
    /// cursor over the drawn terrain meshes (`terrainPickMeshes`,
    /// `picker.ts:195-249`): on a 168x120 session after the first city,
    /// the grid pick equals the brute-force web pick for a grid of window
    /// points, and a cursor aimed at a visible hill / mountain picks it.
    #[test]
    fn window_pick_hex_uses_terrain_meshes() {
        use civ_renderer::pick::hex::axial_to_world;
        let (engine, generation) = engine_with_session();
        engine
            .lock()
            .expect("engine lock")
            .handle(BridgeRequest::new(
                "gpu3d-test",
                EngineCommand::FoundFirstCity { position: None },
            ))
            .expect("FoundFirstCity");
        let mut scene = SessionScene::load(engine, generation).expect("load");
        let (w, h) = (1280u32, 800u32);
        let rect = ClientRect {
            left: 0.0,
            top: 0.0,
            width: f64::from(w),
            height: f64::from(h),
        };
        let map_scene = scene.scene().expect("scene");
        let pick_scene = map_scene.terrain_pick_scene(true);
        let visible = &map_scene.last_fog().expect("fog").0.visible;
        let hill = pick_scene
            .kinds
            .iter()
            .zip(&pick_scene.meshes)
            .filter(|(k, _)| !matches!(k, civ_renderer::pick::terrain::TerrainMeshKind::Prism(_)))
            .flat_map(|(_, m)| m.hexes.iter().flatten().copied())
            .find(|h| visible.contains(h))
            .expect("a visible hill or mountain");
        let (x, z) = axial_to_world(hill, 1.0);
        let camera = PickCamera {
            target_x: x,
            target_z: z,
            dist: 12.0,
            ..world_camera(scene.map_size(), w, h)
        };
        let picked = scene
            .pick_hex(&camera, &rect, rect.width / 2.0, rect.height / 2.0)
            .expect("pick");
        assert_eq!(picked, Some(hill), "cursor on the hill solid");
        let matrices = camera.matrices(rect.width, rect.height);
        let mut n = 0;
        for py in (0..h).step_by(40) {
            for px in (0..w).step_by(40) {
                let (cx, cy) = (f64::from(px) + 0.5, f64::from(py) + 0.5);
                let ray = matrices.ray_from_client(cx, cy, &rect).expect("ray");
                let web = civ_renderer::pick::ray_to_hex(&ray, &pick_scene.meshes, &|h| {
                    pick_scene.top_y_at(h)
                })
                .map(|p| p.hex)
                .filter(|h| scene.hexes.contains(h));
                assert_eq!(scene.pick_hex(&camera, &rect, cx, cy).expect("pick"), web);
                n += 1;
            }
        }
        // R-CLAUDE-R3D-ZAZNACZENIE-B r4: one index build for all the cursor
        // moves; the hover the cursor sets on the hill slope (a new frame,
        // same fog) keeps the index.
        assert_eq!(scene.pick_index_builds(), 1, "index built once");
        scene.set_hover_hex(picked).expect("hover");
        assert_eq!(scene.hover_hex(), Some(hill), "hover on the hill");
        for dx in [-30.0, 0.0, 30.0] {
            let _ = scene
                .pick_hex(&camera, &rect, rect.width / 2.0 + dx, rect.height / 2.0)
                .expect("pick");
        }
        assert_eq!(
            scene.pick_hex(&camera, &rect, rect.width / 2.0, rect.height / 2.0),
            Ok(Some(hill))
        );
        assert_eq!(scene.pick_index_builds(), 1, "0 rebuilds on cursor moves");
        eprintln!("window pick == web pick for {n} points, hill {hill:?}");
    }

    // -------- R-CLAUDE-R3D-D1-JEDNOSTKI-KOLOR-20261224: owners of the units

    /// Player number, colour of its civilisation (`kolorHex` of the pin's
    /// `gra/data/civs.json`, `civColorFn`, `main.ts:4049-4051`), civ, relation
    /// written into the session, whether the web ring is the hostile one
    /// (`unitRingStanceForPlayer`, `main.ts:10337-10342`). Player 17 is a
    /// city-state.
    type OwnerRow = (
        u64,
        u32,
        &'static str,
        Option<&'static str>,
        civ_renderer::map_units::RingStance,
    );
    const UNIT_OWNERS: [OwnerRow; 6] = {
        use civ_renderer::map_units::RingStance::{Hostile, Neutral, Own};
        [
            (1, 0x8b_1a1a, "rzymianie", None, Own),
            (2, 0x1e_5aa8, "grecy", Some("sojusz"), Neutral),
            (9, 0xd4_a017, "inkowie", Some("wojna"), Hostile),
            (16, 0xc4_1e3a, "chinczycy", Some("pokoj"), Neutral),
            (17, 0xc4_1e3a, "chinczycy", Some("neutralni"), Neutral),
            (23, 0xc8_e838, "zulusi", Some("neutralni"), Neutral),
        ]
    };
    /// `WAR_RING_COLOR` (`units.ts:445`).
    const WAR_RED: u32 = 0xff_4444;

    /// `0xRRGGBB` as a batch keeps it.
    #[allow(clippy::cast_possible_truncation)]
    fn batch_color(hex: u32) -> [f32; 3] {
        let c = civ_renderer::scene::Material::basic(hex)
            .color
            .expect("colour");
        [c.r as f32, c.g as f32, c.b as f32]
    }

    /// The save with the relation of player 1 to the owners of `rows` and with
    /// the units of `moves` on other hexes.
    fn edit_owners(save: &str, rows: &[(u64, &str)], moves: &[(u64, (i32, i32))]) -> String {
        use serde_json::json;
        let mut v: serde_json::Value = serde_json::from_str(save).expect("save json");
        for (o, status) in rows {
            let r = &mut v["state"]["war"]["rustDiplomacyState"]["relations"][format!("1_{o}")];
            assert!(r.is_object(), "relation 1_{o}");
            r["status"] = json!(status);
        }
        for (id, (q, r)) in moves {
            for state in ["/state", "/playable/state"] {
                let units = v.pointer_mut(&format!("{state}/units")).expect("units");
                let units = units.as_array_mut().expect("units");
                let u = units.iter_mut().find(|u| u["id"] == *id).expect("unit");
                u["position"] = json!({ "x": q, "y": r });
            }
        }
        v.to_string()
    }

    /// A session after the first city with one unit of every owner of
    /// [`UNIT_OWNERS`] on its own visible hex near the city, and their ids.
    fn session_with_owners() -> (SharedEngine, SessionScene, [u64; 6]) {
        let (engine, generation) = engine_with_session();
        send(&engine, EngineCommand::FoundFirstCity { position: None });
        let scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        let save = save_of(&engine);
        let json: serde_json::Value = serde_json::from_str(&save).expect("save json");
        let units = json["playable"]["state"]["units"]
            .as_array()
            .expect("units");
        let ids = UNIT_OWNERS.map(|(o, ..)| {
            // A warrior: a scout has no field power, so no power box.
            let warrior = |u: &&serde_json::Value| u["ownerId"] == o && u["movementMax"] == 2;
            units.iter().find(warrior).expect("a warrior of the owner")["id"]
                .as_u64()
                .expect("id")
        });
        let frame = scene.last_frame().expect("frame").clone();
        let map = scene.client.map().expect("map").map().clone();
        let free = (map.hexes.iter().zip(&frame.hex_state).zip(&frame.fog.state))
            .filter(|((h, d), f)| {
                **f == civ_view_model::FogState::Visible
                    && h.teren_bazowy == civ_view_model::Terrain::Rownina
                    && d.nakladka == civ_view_model::Nakladka::Brak
                    && frame.cities.iter().all(|c| c.hex != h.coord)
                    && frame.units.iter().all(|u| u.hex != h.coord)
            })
            .map(|((h, _), _)| (h.coord.q, h.coord.r));
        let moves: Vec<_> = ids.into_iter().zip(free).collect();
        assert_eq!(moves.len(), 6, "free visible hexes");
        let rows: Vec<_> = (UNIT_OWNERS.iter())
            .filter_map(|r| r.3.map(|rel| (r.0, rel)))
            .collect();
        change_state(&engine, &edit_owners(&save, &rows, &moves));
        // The window starts on this session.
        let scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        (engine, scene, ids)
    }

    /// Colours of the ring batches of unit `id` in the draw list of the window:
    /// owner ring, then the war ring.
    fn ring_colors(batches: &[SharedBatch], id: u64) -> Vec<[f32; 3]> {
        unit_part(batches, id, true).map(|b| b.colors[0]).collect()
    }

    /// Batches of the token of unit `id`: its rings or its model.
    fn unit_part(
        batches: &[SharedBatch],
        id: u64,
        rings: bool,
    ) -> impl Iterator<Item = &SharedBatch> {
        let label = format!("unit:{id}#");
        (batches.iter()).filter(move |b| {
            let ring = b.material.shading == civ_renderer::gpu::Shading::Unlit;
            b.label.starts_with(&label) && ring == rings
        })
    }

    fn window_list(scene: &SessionScene) -> Vec<SharedBatch> {
        let zoom = super::initial_zoom_flags();
        scene.object_batches(&zoom).expect("objects")
    }

    /// Criterion 1: colour, relation ring and emblem of the unit tokens of a
    /// live session with several states equal the values of the web rules.
    /// Red when any of the three resolvers of `UnitOwners::apply` is left out:
    /// every owner here differs from the fallback colour, every foreign one but
    /// player 9 from the fallback ring, and without the resolver there is no
    /// emblem. The medallion of the emblem is in the list (its picture is in
    /// web_compare `owner_colors`).
    #[test]
    fn window_units_have_the_colour_ring_and_emblem_of_their_owner() {
        use civ_renderer::map_units::{default_owner_color, default_ring_stance, RingStance};
        let (_engine, scene, ids) = session_with_owners();
        let list = window_list(&scene);
        for ((owner, color, civ, _, stance), id) in UNIT_OWNERS.into_iter().zip(ids) {
            let legacy = i64::try_from(owner).expect("owner");
            assert_ne!(color, default_owner_color(legacy), "owner {owner}");
            if !matches!(owner, 9) {
                assert_ne!(stance, default_ring_stance(legacy), "owner {owner}");
            }
            let mut want = vec![batch_color(color)];
            if stance == RingStance::Hostile {
                want.push(batch_color(WAR_RED));
            }
            assert_eq!(ring_colors(&list, id), want, "rings of owner {owner}");
            let tint =
                |c: u32| unit_part(&list, id, false).any(|b| b.colors.contains(&batch_color(c)));
            assert!(tint(color), "model of owner {owner}");
            assert!(!tint(default_owner_color(legacy)), "model of owner {owner}");
            // Power box of the stat plate (`unitStatPlate.ts:640`).
            let plate = format!("plate:{id}/");
            let framed = (list.iter())
                .any(|b| b.label.starts_with(&plate) && b.colors.contains(&batch_color(color)));
            assert!(framed, "power box of owner {owner}");
            let medal = format!("owner:{id}/");
            assert!(
                list.iter().any(|b| b.label.starts_with(&medal)),
                "medallion of owner {owner}"
            );
            let units = scene.units().expect("units");
            let token = units.token(&id.to_string()).expect("token");
            let e = token.overlays.plate_owner.as_ref().expect("emblem");
            // The engine marks the player's own seat (id 1, not the web's 0) as a
            // city-state: `shouldForceCultureIconForOwner` lets out only
            // `ownerId <= 0` (`display-names.ts:114`). A producer defect
            // outside this path; the token must follow the frame.
            let dto = &scene.last_frame().expect("frame").owners;
            let dto = dto.iter().find(|o| o.owner_id.legacy_i64() == legacy);
            let city_state = dto.expect("owner").is_city_state;
            assert!(owner == 1 || city_state == (owner == 17), "owner {owner}");
            assert_eq!(e.civ_id.as_deref(), Some(civ), "owner {owner}");
            assert_eq!((e.is_city_state, e.is_barbarian), (city_state, false));
            let ring = (!city_state).then(|| format!("#{color:06x}"));
            assert_eq!(e.ring_hex, ring, "owner {owner}");
        }
    }

    /// Criterion 3: war and peace between two frames of the session change the
    /// ring in the draw list and the pixels of the token, only that token is
    /// built again, and an equal frame builds none.
    #[test]
    fn window_unit_ring_follows_a_change_of_relation() {
        let (engine, mut scene, ids) = session_with_owners();
        let builds = |s: &SessionScene| s.units().expect("units").token_builds();
        let first = builds(&scene);
        scene.refresh().expect("refresh");
        scene.refresh().expect("refresh");
        assert_eq!(builds(&scene), first, "equal frames build no token");

        let (owner, color, id) = (UNIT_OWNERS[3].0, UNIT_OWNERS[3].1, ids[3]);
        let peace = window_list(&scene);
        assert_eq!(ring_colors(&peace, id), [batch_color(color)]);
        change_state(
            &engine,
            &edit_owners(&save_of(&engine), &[(owner, "wojna")], &[]),
        );
        scene.refresh().expect("refresh");
        assert_eq!(builds(&scene), first + 1, "one token built again");
        let war = window_list(&scene);
        let red = [batch_color(color), batch_color(WAR_RED)];
        assert_eq!(ring_colors(&war, id), red);
        let own = format!("unit:{id}#");
        for b in &war {
            let kept = peace.iter().any(|a| Arc::ptr_eq(a, b));
            assert_ne!(kept, b.label.starts_with(&own), "{}", b.label);
        }

        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => Some(ctx),
            Err(err @ GpuError::NoAdapter(_)) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d unit rings", &err);
                None
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        if let Some(ctx) = ctx {
            let (w, h) = (640, 400);
            let token = scene.units().expect("units").token(&id.to_string());
            let (x, _, z) = token.expect("token").position();
            let camera = PickCamera {
                target_x: x,
                target_z: z,
                dist: 8.0,
                ..world_camera(scene.map_size(), w, h)
            };
            let [a, b] = [&peace, &war].map(|list| {
                let img = scene.render(&ctx, w, h, list, &camera).expect("render");
                img.data
            });
            let diff = (a.as_chunks::<4>().0.iter().zip(b.as_chunks::<4>().0.iter()))
                .filter(|(a, b)| a != b)
                .count();
            eprintln!("pixels changed by the war ring: {diff}");
            assert!(diff > 200, "the war ring is drawn: {diff}");
        }

        change_state(
            &engine,
            &edit_owners(&save_of(&engine), &[(owner, "sojusz")], &[]),
        );
        scene.refresh().expect("refresh");
        assert_eq!(builds(&scene), first + 2);
        assert_eq!(ring_colors(&window_list(&scene), id), [batch_color(color)]);
    }

    /// R2-4 of R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224: relation, colour,
    /// medallion and dimming of units change between two frames. The list of
    /// the window equals the plain exports (no old look from the cache) and
    /// only the batches of the touched units are new. A colour alone reaches
    /// the plate, not the token, as in the web (`units.ts:6120-6151`).
    #[test]
    fn window_owner_changes_make_only_the_batches_of_their_units() {
        use civ_view_model::RelationToViewer;
        fn dim(dto: &mut civ_view_model::RenderLayersDto, id: u64, on: bool) {
            let u = dto.units.iter_mut().find(|u| u.id.get() == id);
            u.expect("unit").dimmed = on;
        }
        type Edit = fn(&mut civ_view_model::RenderLayersDto, usize, u64);
        const NEW: u32 = 0x12_34_56;
        let (_engine, scene, ids) = session_with_owners();
        let mut w = OverlayWindow {
            map: scene.client.map().expect("map").clone(),
            dto: scene.last_frame().expect("frame").clone(),
            scene,
            cache: Default::default(),
            city: (0, 0),
        };
        w.show(false);
        let zoom = super::initial_zoom_flags();
        let mut before = window_list(&w.scene);
        w.show(false);
        let same = window_list(&w.scene);
        assert_eq!(before.len(), same.len());
        assert!(before.iter().zip(&same).all(|(a, b)| Arc::ptr_eq(a, b)));
        // The plates come from the cache lit, as the plain export makes them.
        let lit = (before.iter()).filter(|b| b.label.starts_with("plate:"));
        let lit = lit.filter(|b| b.material.shading == civ_renderer::gpu::Shading::EmissiveMap);
        assert!(lit.clone().count() > 6 && lit.clone().all(|b| !b.normals.is_empty()));
        let events: [(&str, usize, Edit); 5] = [
            ("relation", 3, |dto, o, _| {
                dto.owners[o].relation_to_viewer = RelationToViewer::Wojna;
            }),
            ("colour", 1, |dto, o, _| dto.owners[o].color = NEW),
            ("medallion", 1, |dto, o, _| {
                dto.owners[o].civ_icon_id = "zulusi".to_owned();
                dto.owners[o].ring_hex = Some("#123456".to_owned());
            }),
            ("dimmed", 5, |dto, _, id| dim(dto, id, true)),
            ("not dimmed", 5, |dto, _, id| dim(dto, id, false)),
        ];
        for (event, row, edit) in events {
            let (owner, old_color, ..) = UNIT_OWNERS[row];
            let legacy = i64::try_from(owner).expect("owner");
            let owners = &w.dto.owners;
            let at = owners
                .iter()
                .position(|o| o.owner_id.legacy_i64() == legacy);
            edit(&mut w.dto, at.expect("owner"), ids[row]);
            w.show(false);
            let list = window_list(&w.scene);
            let (exported, _) = w.scene.exported_batches(&zoom);
            assert!(list == exported, "{event}: list == exports");

            let units = w.dto.units.iter();
            let own: Vec<String> = units
                .filter(|u| u.owner_id.legacy_i64() == legacy)
                .flat_map(|u| {
                    let id = u.id;
                    [
                        format!("unit:{id}#"),
                        format!("plate:{id}/"),
                        format!("owner:{id}/"),
                    ]
                })
                .collect();
            let made: Vec<_> = (list.iter())
                .filter(|b| !before.iter().any(|a| Arc::ptr_eq(a, b)))
                .collect();
            assert!(!made.is_empty(), "{event} shows");
            for b in &made {
                let touched = own.iter().any(|l| b.label.starts_with(l));
                assert!(touched, "{event}: {} made again", b.label);
            }
            let id = ids[row];
            let plate = format!("plate:{id}/");
            let plates = |c: u32| {
                let mut own = list.iter().filter(|b| b.label.starts_with(&plate));
                own.any(|b| b.colors.contains(&batch_color(c)))
            };
            let opacity = |l: &[SharedBatch]| -> Vec<f32> {
                unit_part(l, id, false)
                    .map(|b| b.material.opacity)
                    .collect()
            };
            match event {
                "relation" => {
                    let red = [batch_color(old_color), batch_color(WAR_RED)];
                    assert_eq!(ring_colors(&list, id), red);
                    assert!(made.iter().all(|b| b.label.starts_with("unit:")));
                }
                "colour" => {
                    assert!(plates(NEW) && !plates(old_color), "plate colour");
                    assert_eq!(ring_colors(&list, id), [batch_color(old_color)]);
                }
                "medallion" => {
                    let units = w.scene.units().expect("units");
                    let token = units.token(&id.to_string()).expect("token");
                    let e = token.overlays.plate_owner.as_ref().expect("emblem");
                    assert_eq!(e.civ_id.as_deref(), Some("zulusi"));
                }
                _ => assert_ne!(opacity(&list), opacity(&before), "{event}"),
            }
            before = list;
        }
    }

    /// Cost of a frame on the 168x120 session map with 640 visible units of
    /// all owners (criterion 3). Run with `cargo test --release --features gpu3d
    /// --lib window_unit_owner_cost -- --ignored --nocapture`.
    #[test]
    #[ignore = "measurement"]
    fn window_unit_owner_cost_168x120() {
        let mut w = OverlayWindow::new();
        let mut dto = w.scene.last_frame().expect("frame").clone();
        let owners: Vec<_> = dto.owners.iter().map(|o| o.owner_id).collect();
        let base = dto.units[1].clone();
        let hexes = w.map.map().hexes.iter().map(|h| h.coord);
        dto.units = (1..)
            .zip(hexes.step_by(31))
            .take(640)
            .map(|(id, hex)| {
                let mut u = base.clone();
                u.id = civ_view_model::UnitId::try_new(id).expect("id");
                u.owner_id = owners[usize::try_from(id).expect("id") % owners.len()];
                u.hex = hex;
                u
            })
            .collect();
        dto.stacks.visible_ids = dto.units.iter().map(|u| u.id).collect();
        dto.stacks.vitals_by_rep_id.clear();
        dto.fog.state.fill(civ_view_model::FogState::Visible);
        w.dto = dto;
        w.show(false);
        let zoom = super::initial_zoom_flags();
        let mut rows = [Vec::new(), Vec::new()];
        for _ in 0..41 {
            let mut time = |k: usize, f: &mut dyn FnMut()| {
                let t = std::time::Instant::now();
                f();
                rows[k].push(t.elapsed().as_secs_f64() * 1e3);
            };
            time(0, &mut || w.show(false));
            time(1, &mut || {
                w.scene.object_batches(&zoom).expect("objects");
            });
        }
        let median = rows.map(|mut r| {
            r.sort_by(f64::total_cmp);
            r[r.len() / 2]
        });
        eprintln!(
            "640 units: equal frame {:.3} ms, object list {:.3} ms",
            median[0], median[1]
        );
    }
}
