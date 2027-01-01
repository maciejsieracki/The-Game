//! Scene export for the web ↔ Rust screenshot comparison (feature `gpu`,
//! R-CLAUDE-R3D-OFFSCREEN-B).
//!
//! Renders a small deterministic map (the session map fixture generator at
//! `MAP_W × MAP_H`, seed `fixture::SEED`) offscreen through the default web
//! world-map camera and writes, into `<CARGO_TARGET_DIR>/web_compare/`:
//! - `rust.png` — the offscreen frame (`FRAME_W × FRAME_H`);
//! - `map.json` — the same map as a web `GameMap` (`types/map.ts`, pin
//!   `07d2fbd72`), the input of `tools/web_compare/` which renders it with the
//!   web `buildScene` in headless Chromium and compares both images.
//!
//! `WEB_COMPARE_SCENE=rivers` (R-CLAUDE-R3D-RZEKI-GPU-20261222) swaps the
//! map for `fixture::river_map` (two main rivers into the sea); both scenes
//! draw the river ribbons (`gpu::river_batches`, fog off);
//! `WEB_COMPARE_NO_RIVERS=1` leaves them out (negative test of `rivers`: the
//! ROIs of the ribbons, [`river_rois`], must fail).
//! `WEB_COMPARE_RIVER_OVERLAY=1` (`rivers` only, diagnostic): unit tokens with
//! plates, selection ring, highlight discs, route and territory borders over
//! the river, on both sides, so the draw order of rivers and transparent
//! objects is compared where they overlap (`drawOrder` of `scene.json`,
//! `checkDrawOrder` of `entry.ts`).
//!
//! Scenes of R-CLAUDE-R3D-WEB-COMPARE-SCENY-20261222 (`WEB_COMPARE_SCENE`):
//! - `fog`: the base map under the fixture fog of war (`q < w/3` visible,
//!   else `r < h/2` explored, else unexplored; web `setFog`, Rust
//!   `apply_fog_of_war` + `fog_of_war_batches`, river fog, hidden backdrop);
//! - `fog_edge` (R-CLAUDE-R3D-MGLA-KRAWEDZ-20261223): the `fog` sets under a
//!   close-up camera on the corner where visible / explored / unknown meet,
//!   one ROI per edge band (pair of hexes across the edge); the web edge is
//!   a hard per-hex step (`setFog`, `scene.ts:3576-3601`).
//!   `WEB_COMPARE_DROP_OBJECT=1` (negative test): the Rust frame draws the
//!   explored hexes undimmed (as visible), so the bands touching explored
//!   hexes must fail;
//! - `cities`: the base map plus 3 cities (own / enemy at war / neutral)
//!   with their stat badges (`syncStatChip`) and hex outlines;
//! - `units`: the base map plus 4 unit tokens with their stat plates (bars);
//! - `large`: the 168 × 120 fixture, start frame of the world-map camera;
//! - `borders` (R-CLAUDE-R3D-GRANICE-STREF-20261222): the base map plus the
//!   territory border bands of two owners (own: civ colour + own relation
//!   colour, neighbour at war: civ colour + `RELATION_BORDER_COLOR_WOJNA`),
//!   web `buildTerritoryBorderGroup` (`rangeOverlay.ts:810-857`), Rust
//!   `build_territory_border_group` → `overlay_group_batches`.
//!
//! Scenes of R-CLAUDE-R3D-WEB-COMPARE-SCENY-2-20261223 (all with ROI):
//! - `improvements` / `resources` / `villages`: map objects of `main.ts`
//!   (`MapObjectsLayer`) on flat hexes, set in `hexState` and `map.json`;
//! - `coast`: close-up on land hexes next to water (ROI = hex prism box,
//!   plus one per `waterPool` instance in the frame, [`coast_layer_rois`]).
//!   `WEB_COMPARE_DROP_COAST=<layer>` (negative test, `CoastLayerKind::web_name`)
//!   leaves one coast layer out of the Rust frame;
//! - `clouds`: start camera, one ROI per sky cloud puff in the frame;
//! - `selection`: ring, highlight discs and route of `units.ts`.
//!
//! Scenes of R-CLAUDE-R3D-SCENY-3-20261223 (all with ROI):
//! - `metals`: `HexExt.zloze` metal deposits at `overlayDepositEra` 2
//!   (`scene.json` `depositEra`; iron hidden, its ROI is the hex box);
//! - `animals`: cattle / sheep / llama deposits (`foodLayerFromAnimalDeposit`
//!   meshes, suppressed overlays, the llama overlay);
//! - `camps`: barbarian camps of `syncCampMeshes` (`scene.json` `camps`;
//!   the Rust groups come from the ported `buildObozBarbarzyncow`, the
//!   renderer has no DTO path for camps);
//! - `hills`: improvements on `Wzgorza` hexes without terraces
//!   (`keepsReliefUnderImprovement`, `preservesHillRelief`).
//!
//! Later scenes, one topic each (all with ROI):
//! - `cities-size` (R-CLAUDE-R3D-MIASTA-ROZMIAR-20261223): six cities of
//!   different population and era ([`CITIES_SIZE`]), one ROI per city model;
//! - `units_era` / `units_era_b` / `units_era_c`
//!   (R-CLAUDE-R3D-JEDNOSTKI-ERA-20261223): four unit types per era;
//! - `clouds_low` / `clouds_medium` (R-CLAUDE-R3D-CHMURY-PRESET-20261223):
//!   `clouds` with the scene's own quality ([`cloud_scene_preset`]);
//! - `shore` (R-CLAUDE-R3D-WYBRZEZE-PIANA-20261223): shallow hexes between
//!   the sea and dry land.
//!
//! Scenes of R-CLAUDE-R3D-CUDA-MODELE-ROI-20261223 (all with ROI):
//! - `wonders` / `wonders_b` / `wonders_c` / `wonders_d`: the 19 world wonders of pin
//!   `wonders.json` plus one ruin (`WONDERS`), 5 per scene on flat hexes 2
//!   apart, closer camera, web `WonderRenderer.sync` (`scene.json` `wonders`), Rust
//!   `WonderRenderer::sync` → `gpu::wonder_batches`.
//!
//! Scenes of R-CLAUDE-R3D-D1-SCENA-CUDA-RUINA-20261230 (all with ROI, code and
//! negative tests in [`ruins`]): `wonder_ruins` / `wonder_ruins_b` /
//! `wonder_ruins_c`, the ruin of every wonder model, `ruin` from the engine.
//!
//! Scene of R-CLAUDE-R3D-D1-CLAY-ROI-20261223 (with ROI):
//! - `small_objects`: clay, copper, sheep and ore on unobstructed hexes, close
//!   camera, one ROI per clump of the projected geometry.
//!   `WEB_COMPARE_DROP_INDEX=<k>` (any map-object scene) leaves out object `k`
//!   alone, `WEB_COMPARE_DROP_OBJECT=1` the first one.
//!
//! Scenes of R-CLAUDE-R3D-D1-SCENY-4-20261223 (all with ROI):
//! - `fog_objects`: map objects on explored hexes under the fixture fog
//!   (`FOG_OBJECTS`: improvements, deposit, village, camp), dimmed by
//!   `applyFogDimToObject3D`, plus one on a visible hex.
//!   `WEB_COMPARE_DROP_OBJECT=1`: the Rust objects are drawn undimmed;
//! - `borders_multi`: four states with touching territories (`STATES`), one
//!   ROI per hex edge between two states; territories and civ colours from
//!   each side's own rules. `WEB_COMPARE_DROP_OBJECT=1`: the border of one
//!   state is missing, `WEB_COMPARE_WRONG_COLOR=1`: it has another civ colour,
//!   `WEB_COMPARE_WRONG_RELATION=1`: another relation colour (inner band);
//! - `unit_moved` / `unit_march`: the last frame of a move ordered and
//!   glided by each side's own rules (arrived / movement used up on the way).
//!   `WEB_COMPARE_DROP_OBJECT=1`: the unit stays on the start hex,
//!   `WEB_COMPARE_WRONG_FACING=1`: it is turned by 90 degrees.
//!
//! The Rust side of the last three takes the engine's results from
//! `tools/web_compare/engine_inputs` (`civ-engine` as a process, B-DEP).
//!
//! Scenes of R-CLAUDE-R3D-SCENA-STREFY-20261223 (all with ROI):
//! - `culture_religion_range`: culture and religion ranges of
//!   `refreshRangeOverlays` (`rangeOverlay.ts:439`, `:447`), one ROI per hex;
//! - `city_okolica`: `buildCityOkolicaOverlayGroup` (`cityOkolicaOverlay.ts:252`,
//!   styles `:19`/`:29`/`:38`, yield labels with the worker badge), one ROI
//!   per hex of the range;
//! - `worker_fields`: `buildWorkerFieldOverlayGroup` (`workerFieldOverlay.ts:130`,
//!   palette `:22`), one ROI per icon.
//!
//! Scene of R-CLAUDE-R3D-D1-OKNO-NAKLADKI-20261224 (with ROI):
//! - `trade_routes`: a land and a sea route of `refreshTradeRoutesOverlay`
//!   (`tradeRoutesOverlay.ts:43-87`) over a territory border ([`trade_scene`]),
//!   seven ROIs along each arc. `WEB_COMPARE_DROP_INDEX=<k>` leaves out route `k` alone,
//!   `WEB_COMPARE_DROP_OBJECT=1` the first one.
//!   The overlay scenes above draw through the conversion of the map window
//!   (`gpu::map_overlay_batches`, `gpu::map_overlay_sprites`).
//!
//! Scenes of R-CLAUDE-R3D-D1-ETYKIETY-SKALA-ZOOM-20261223 (all with ROI, one
//! per label): `labels_min_city` / `labels_min_unit` (game camera at the
//! `minDist` limit over a city badge / a unit plate) and `labels_max` (at the
//! `maxDist` limit, 3 badges + 4 plates, 4K window). See [`label_scene`].
//! The other label sprites ([`LabelMarks`]):
//! `labels_min_icons` (stack badge, skull and coin of one unit),
//! `labels_min_fields` (worker icon, yield label) and `labels_max_icons`
//! (all of them, 4 units and 5 fields).
//!
//! Scenes of R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223 (all with ROI, one per
//! sign and one per edge of a band): `token_signs` (veteran stars, commander
//! star, Barracks / Forge badges at every level, owner medallions),
//! `general_ring` (bands of an own and a foreign general among other units, a
//! hidden general) and `general_ring_far` (the band widened by the zoom, small
//! stars cut by `SmallPartLod`). See [`sign_scene`].
//! `WEB_COMPARE_DROP_LABEL=<prefix>`: a kind of sign is missing,
//! `WEB_COMPARE_WRONG_SIGNS=1`: wrong levels, medallions and band, every
//! transparent object in its place (the draw order is checked in full).
//!
//! Scene of R-CLAUDE-R3D-D1-PODSWIETLENIE-ZASIEGU-HIGH-20261224 (with ROI):
//! - `move_range`: movement range discs of `setHighlight`, the selection ring
//!   and the attack targets of two routes, on flat land and on hills
//!   ([`move_range_scene`]). `WEB_COMPARE_DROP_LABEL=highlight` /
//!   `=target`: the discs / the target marks are missing,
//!   `WEB_COMPARE_WRONG_COLOR=1`: their colours are swapped.
//!
//! Scene of R-CLAUDE-R3D-D1-JEDNOSTKI-KOLOR-20261224 (with ROI):
//! - `owner_colors`: one unit per kind of owner (own, war, alliance, peace,
//!   city-state, no contact, barbarians) from `owners[]` of a frame through
//!   `MapScene::apply` ([`owner_scene`]). `WEB_COMPARE_WRONG_COLOR=1`: the
//!   fallback colours of the unit renderer, `WEB_COMPARE_WRONG_RELATION=1`: war
//!   and no war swapped, `WEB_COMPARE_WRONG_SIGNS=1`: medallions of the next
//!   owner, `WEB_COMPARE_DROP_OBJECT=1`: the first unit is missing.
//!
//! Scene of R-CLAUDE-R3D-D1-ZETON-PRZYGASZONY-20261230 (with ROI):
//! - `deferred_token`: a full unit beside dimmed ones (deferred reveal,
//!   `dimmedUnitIds`), also at war and embarked, through `MapScene::apply`
//!   ([`deferred_scene`]). `WEB_COMPARE_NO_DIM=1`: no token dimmed,
//!   `WEB_COMPARE_DIM_PLATE=1`: plates dimmed too,
//!   `WEB_COMPARE_DROP_OBJECT=1`: the first unit is missing.
//!
//! Scenes of R-CLAUDE-R3D-D1-SCENY-NAKLADKI-20261224 (with ROI), in
//! `web_compare_marks/mod.rs`:
//! - `siege`: disc, ring, ⚔ sprite and camps of two besieged cities;
//! - `build_highlight`: highlighted hexes of the build mode, the mine layer
//!   and the ghosts of an improvement and a city.
//!
//! Scenes of R-CLAUDE-R3D-D1-SCENY-MODELE-20261224 (all with ROI, code and
//! negative tests in [`models`]):
//! - `relief_objects`: city and wonder on a hill and a mountain, the solid,
//!   forest and beach under them hidden (`hideDecorAtHex`);
//! - `galley`: galleys on shallow and deep water;
//! - `herd_oasis`: herds (cow and pig), oases and a dune;
//! - `roads`: a road network with bends, forks and a crossing.
//!
//! Scenes of R-CLAUDE-R3D-D1-WZGORZE-TABLICZKA-20261224 (with ROI, in [`models`]):
//! - `terraces`: hills with terraces next to bare hills
//!   (`WEB_COMPARE_DROP_LABEL`, `WEB_COMPARE_KEEP_DECOR`);
//! - `unit_plates`: stat plates close up (`WEB_COMPARE_UNLIT_PLATES=1`).
//!
//! Scenes of R-CLAUDE-R3D-D1-SCENY-ZLOZA-ULEPSZENIA-20261224 (all with ROI, code
//! and negative tests in [`catalog`]): `map_flat`, `map_flattened`, `map_hills`,
//! `map_mountains` and `map_forest`, the deposit and improvement models no other scene judges.
//!
//! Scenes of R-CLAUDE-R3D-D1-SCENA-JEDNOSTKI-KOMPLET-20261230 (all with ROI, code and
//! negative tests in [`unit_sets`]): `unit_set_a` to `unit_set_e`, the token of every
//! unit of `units.json`; `tests/unit_catalog.rs` keeps the list complete.
//!
//! Scenes of R-CLAUDE-R3D-D1-SCENA-MIASTO-BUNT-20261230 (with ROI, code and negative
//! tests in [`revolt`]): `revolt` and `revolt_far`, the revolt sprite of a city over
//! the city renderer at two camera distances.
//!
//! Scenes of R-CLAUDE-R3D-D1-MGLA-ODSLONIETY-LAD-20261230 (all with ROI, code
//! and negative tests in [`reveal`]): `reveal_land` (all land revealed, the
//! `M` shortcut) and `reveal_rivers` (river reveal keys of the start circle).
//!
//! Scenes of R-CLAUDE-R3D-D1-TERENY-KOMPLET-20261231 (all with ROI, code and
//! negative tests in [`terrain_kinds`]): `terrain_flat`, `terrain_relief` and
//! `terrain_water`, a colour and a height ROI for every terrain kind, the polar
//! one included.
//!
//! `scene.json` `terrainTriangles`: the triangles `buildScene` must have in every
//! scene ([`terrain_triangles`]).
//!
//! Quality `low` (R-CLAUDE-R3D-D1-SCENY-JAKOSC-NISKA-20261230,
//! `WEB_COMPARE_QUALITY=low`): the game bundles one map quality into
//! `renderQuality` and `mapDetailQuality` (`bundledMapQualityPreset`,
//! `newGameMapDefaults.ts:175-179`), so both sides draw low + low
//! ([`run_quality`]). `scene.json` `lowQuality` holds the preset of the port and
//! what the Rust frame really drew; `checkLowQuality` of `entry.ts` compares it
//! with `resolveRenderPreset` and the scene graph of the web, so a web or Rust
//! frame that is not low fails. `WEB_COMPARE_LOW=<defect>` ([`LowDefect`]) =
//! the negative tests.
//!
//! Besides `map.json` the test writes `scene.json` (fog sets, cities, units:
//! the extra input of `tools/web_compare/entry.ts`, `{}` for map-only
//! scenes).
//!
//! ROI gate (R-CLAUDE-R3D-WEB-COMPARE-ROI-20261222): in the `borders` scene
//! `scene.json` carries one `roi` per boundary hex edge (`border_rois`;
//! `WEB_COMPARE_DROP_OBJECT=1` drops the bands from the Rust frame); in the
//! `cities` / `units` scenes `scene.json` also carries `roi` — one pixel rectangle per
//! object, the screen bounding box of that object's batches (every vertex of
//! every instance projected with the scene camera, `project_to_pixel`), padded
//! and clamped to the frame. `tools/web_compare/compare.mjs` measures every
//! ROI with the frame thresholds. `WEB_COMPARE_DROP_OBJECT=1` (negative test)
//! leaves the first object out of the Rust frame only (the web scene and the
//! ROI keep it).
//!
//! Shadow ROIs (R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223): at quality high the
//! `cities` / `units` family also gets one `shadow:*` ROI per object, the
//! model projected along the sun onto the ground of its hex ([`shadow_rois`]),
//! measured on the shadow layer (`rust_lit.png` / `rust_dark.png` next to
//! `rust.png`). `WEB_COMPARE_SHADOW` = their negative tests
//! ([`shadow_negative`]).
//!
//! - `zoom_*` (`zoom.rs`): both sides of the four zoom-out thresholds
//!   (R-CLAUDE-R3D-D1-ZOOM-POZIOMY-SCENA-20261230).
//!
//! Skip policy as in `gpu_offscreen.rs`: no adapter → PASS with an explicit
//! `SKIPPED` line on stderr; any other GPU error fails.
#![cfg(feature = "gpu")]

#[path = "gpu_web_compare/battle.rs"]
mod battle;
#[path = "gpu_web_compare/catalog.rs"]
mod catalog;
#[path = "fixtures/session_map/mod.rs"]
mod fixture;
#[path = "gpu_web_compare/hidpi.rs"]
mod hidpi;
#[path = "fixtures/large_maps/mod.rs"]
mod large_map_fixture;
#[path = "gpu_web_compare/large_maps.rs"]
mod large_maps;
#[path = "web_compare_marks/mod.rs"]
mod marks;
#[path = "gpu_web_compare/models.rs"]
mod models;
#[path = "gpu_web_compare/reveal.rs"]
mod reveal;
#[path = "gpu_web_compare/revolt.rs"]
mod revolt;
#[path = "wonder_ruin_sets/mod.rs"]
mod ruin_sets;
#[path = "gpu_web_compare/ruins.rs"]
mod ruins;
#[path = "gpu_web_compare/session_move.rs"]
mod session_move;
#[path = "unit_catalog/mod.rs"]
mod sets;
#[path = "gpu_web_compare/terrain_kinds.rs"]
mod terrain_kinds;
#[path = "gpu_web_compare/unit_sets.rs"]
mod unit_sets;
#[path = "gpu_web_compare/walls.rs"]
mod walls;
#[path = "gpu_web_compare/zoom.rs"]
mod zoom;

use std::fmt::Write as _;
use std::io::Write as _;
use std::path::PathBuf;

use civ_renderer::camera::{CameraController, NoGate};
use civ_renderer::cities::overlay::badge_assets::BundledBadgeAssets;
use civ_renderer::cities::overlay::okolica::{
    build_city_okolica_overlay, collect_range_keys, CityOkolicaOverlayParams, OkolicaMap, TileYield,
};
use civ_renderer::cities::overlay::worker_field::{
    build_worker_field_overlay, sync_worker_field_overlay,
};
use civ_renderer::cities::sync::CityStatChips;
use civ_renderer::core::zoom_lod::{
    effective_pixel_ratio, zoom_lod_flags, zoom_lod_for_camera, ZoomLodFlags, ZoomLodLevel,
};
use civ_renderer::gpu::draw::{draw_order, sort_view_proj};
use civ_renderer::gpu::effects::web_shadow_flags;
use civ_renderer::gpu::lighting::SceneLights;
use civ_renderer::gpu::{
    apply_fog_of_war, backdrop_scene_fog, city_badge_sprites, city_batches, city_outline_batches,
    fog_hidden_clear_color, fog_of_war_batches, fog_of_war_from_sets, map_object_batches,
    project_to_pixel, receives_fog, receives_shadow, render_batches_with, river_batches,
    session_map_batches, session_sky_batches, unit_batches, unit_overlay_batches,
    unit_plate_batches, DrawCamera, FrameEffects, GpuContext, GpuError, MeshBatch, QualityEffects,
    QualityTier, RiverFog, HIGHLIGHT_LABEL, RIVER_LABEL, ROUTE_LABEL, SELECTION_LABEL,
};
use civ_renderer::gpu::{casts_shadow, BatchTopology, Shading, ShadowSettings};
use civ_renderer::gpu::{
    city_batches_lod, retain_terrain_at_zoom, small_part_cutoff, unit_batches_lod,
};
use civ_renderer::gpu::{
    desert_batches, forest_batches, overlay_group_batches, sky_decor_batches, TERRITORY_LABEL,
};
use civ_renderer::gpu::{
    general_ring_batches, unit_sign_batches, TokenSignTextures, BARRACKS_LABEL, FORGE_LABEL,
    GENERAL_LABEL, STARS_LABEL,
};
use civ_renderer::gpu::{map_overlay_batches, map_overlay_sprites, MapOverlays, TRADE_ROUTE_LABEL};
use civ_renderer::gpu::{
    unit_label_sprites, worker_icon_sprites, yield_label_sprites, SpriteDraw, UnitLabelTextures,
};
use civ_renderer::improvements::sync::TARASY;
use civ_renderer::map_units::consts::WAR_RING_SCALE;
use civ_renderer::map_units::{default_owner_color, PathRouteOptions};
use civ_renderer::models::cities::outline::CityMapOutlineKind;
use civ_renderer::models::cities::renderer::{owner_color, City, CityRenderOptions};
use civ_renderer::models::misc::range::{
    build_range_overlay_group_game, build_territory_border_group, TerritoryBorderParams,
    CULTURE_RANGE_STYLE, RELIGION_RANGE_STYLE, TERRITORY_BORDER_BAND_WIDTH,
    TERRITORY_BORDER_OPACITY,
};
use civ_renderer::models::misc::{HexKeySet, OverlayMap};
use civ_renderer::pick::camera::{far_clip_roblox, PickCamera, FOV_DEG};
use civ_renderer::pick::hex::HexCoord;
use civ_renderer::pick::hex::{axial_to_world, ClientRect, HEX_R};
use civ_renderer::pick::terrain::Terrain;
use civ_renderer::pick::three::{Mat4, Quat, Vec3};
use civ_renderer::rivers::RiverRibbons;
use civ_renderer::session_map::build_session_terrain;
use civ_renderer::session_map::objects::{SessionObjects, SessionObjectsFrame};
use civ_renderer::session_map::rivers::session_river_ribbons;
use civ_renderer::session_map::session_fog_sets;
use civ_renderer::terrain::coast::{coast_geometry, CoastLayerKind};
use civ_renderer::terrain::InstanceLayer;
use civ_renderer::terrain::MapDetailQuality;
use civ_renderer::units::overlay::bundled::BundledTokenAssets;
use civ_renderer::units::overlay::emblem::OwnerEmblemContext;
use civ_renderer::view::overlays::{territory_border_group, RELATION_BORDER_COLOR_WOJNA};
use civ_renderer::view::terrain as view_terrain;
use civ_renderer::view::terrain::okolica_map;
use civ_renderer::view::{
    trade_routes_group, FogSets, FrameInputs, MapScene, MapStatic, MapUiState,
};
use civ_view_model as vm;

/// Map size of the compared scenes (small, so the web build stays fast);
/// the `large` scene uses the 168 × 120 session fixture.
const MAP_W: u32 = 24;
const MAP_H: u32 = 16;
const LARGE_W: u32 = fixture::WIDTH;
const LARGE_H: u32 = fixture::HEIGHT;
/// Frame size (both renderers).
const FRAME_W: u32 = 640;
const FRAME_H: u32 = 400;
/// Clear colour = the web `scene.background` of this scene (`#d4e0e8`, read
/// back by `tools/web_compare/entry.ts`); the ocean backdrop covers the whole
/// frame in both renderers, so it is not expected to be visible.
const BACKGROUND: [u8; 4] = [212, 224, 232, 255];

fn report(line: &str) {
    let mut err = std::io::stderr().lock();
    writeln!(err, "{line}").expect("write report to stderr");
}

fn out_dir() -> PathBuf {
    let dir = std::env::var_os("CARGO_TARGET_DIR")
        .map_or_else(|| PathBuf::from("target"), PathBuf::from)
        .join("web_compare");
    std::fs::create_dir_all(&dir).expect("output dir");
    dir
}

/// The camera of the compared frame: the INITIAL camera of the web
/// `buildScene` (pin `07d2fbd72`, `scene.ts:3088-3090`), which is what
/// `tools/web_compare/entry.ts` renders with (no `CameraController` sync
/// before `renderer.render`):
/// `camDist = max(szerokoscQ, wysokoscR) · R · 1.65` (roblox),
/// `position = (center.x, camDist · 0.9, center.z + camDist · 0.7)`,
/// `lookAt(center.x, 0, center.z)` — elevation `atan(0.9 / 0.7)` ≈ 52.125°,
/// not the 52° of the game camera. Projection (fov 50, near 0.5, far
/// `farClip`) and the map centre are those of [`PickCamera`].
///
/// R-CLAUDE-R3D-TABLICZKI-JEDNOSTEK-20261222: with the 52° game camera the
/// unit stat plates (bars ~0.55 px tall at this zoom) landed up to 0.07 px
/// off the web ones, enough to miss the pixel centres the web bars hit.
#[derive(Clone, Copy)]
struct WebInitialCamera {
    pick: PickCamera,
    cam_dist: f64,
    /// `lookAt` target `(x, z)` (the map centre unless [`OBJECT_ZOOM`]).
    target: (f64, f64),
    /// `true`: the pose of the game `CameraController` (`pick`, 52°) instead
    /// of the initial `buildScene` pose (the `labels_*` scenes).
    game: bool,
}

/// Close-up of the `cities` / `units` scenes (R-CLAUDE-R3D-TABLICZKI-JEDNOSTEK
/// r2): `camDist` scaled by this factor and the camera aimed at the centroid
/// of the object hexes, on both sides (`scene.json` `camera`, applied by
/// `tools/web_compare/entry.ts` before the objects are synced). At the
/// start zoom the unit plate bars are ~0.55 px tall, so the ROI measured the
/// rasteriser (SwiftShader 1/16 px snapping) rather than the plates; at
/// 0.3 they are ~1.8 px.
const OBJECT_ZOOM: f64 = 0.3;

impl WebInitialCamera {
    fn world(&self) -> Mat4 {
        if self.game {
            // `matrixWorld` does not depend on the viewport.
            return self.pick.matrices(1.0, 1.0).world;
        }
        let (tx, tz) = self.target;
        let target = Vec3::new(tx, 0.0, tz);
        let position = Vec3::new(tx, self.cam_dist * 0.9, tz + self.cam_dist * 0.7);
        let rot = Mat4::look_at(position, target, Vec3::new(0.0, 1.0, 0.0));
        Mat4::compose(
            position,
            Quat::from_rotation_matrix(&rot),
            Vec3::new(1.0, 1.0, 1.0),
        )
    }
}

impl DrawCamera for WebInitialCamera {
    fn view_matrices(&self, width: u32, height: u32) -> (Mat4, Mat4) {
        let m = self.pick.matrices(f64::from(width), f64::from(height));
        (self.world(), m.projection)
    }
}

fn camera(w: u32, h: u32) -> WebInitialCamera {
    let rect = ClientRect {
        left: 0.0,
        top: 0.0,
        width: f64::from(FRAME_W),
        height: f64::from(FRAME_H),
    };
    let pick = CameraController::for_world_map(w, h, rect).pick_camera(far_clip_roblox(w, h));
    WebInitialCamera {
        pick,
        cam_dist: f64::from(w.max(h)) * HEX_R * 1.65,
        target: (pick.target_x, pick.target_z),
        game: false,
    }
}

/// [`camera`] zoomed onto `hexes` ([`OBJECT_ZOOM`], centroid target) and the
/// matching `scene.json` `camera` entry for the web side.
fn object_camera(w: u32, h: u32, hexes: &[(i32, i32)]) -> (WebInitialCamera, serde_json::Value) {
    let mut cam = camera(w, h);
    let n = f64::from(u32::try_from(hexes.len()).unwrap());
    let (sx, sz) = hexes.iter().fold((0.0, 0.0), |(ax, az), (q, r)| {
        let (x, z) = axial_to_world(HexCoord::new(*q, *r), HEX_R);
        (ax + x, az + z)
    });
    cam.target = (sx / n, sz / n);
    cam.cam_dist *= OBJECT_ZOOM;
    let json = serde_json::json!({ "target": [cam.target.0, cam.target.1], "dist": cam.cam_dist });
    (cam, json)
}

/// Hexes of the objects of the `cities` / `units` scene.
fn object_hexes(full: &fixture::FullMap, scene: &str) -> Vec<(i32, i32)> {
    if let Some(hexes) = models::focus(scene) {
        return hexes;
    }
    flat_hexes(
        full,
        if scene == "cities" {
            CITIES.len()
        } else if scene == CITIES_SIZE_SCENE {
            CITIES_SIZE.len()
        } else {
            unit_scene_items(scene).map_or(UNITS.len(), <[UnitSpec]>::len)
        },
    )
}

/// `fixture::full_map` with the layer `tarasy` on its terraced hills: the web has
/// no other terraces flag, `terraces` of the DTO is
/// `improvementKeysForHex(hex).includes('tarasy')` (`scene.ts:2469-2470`).
fn scene_map(w: u32, h: u32) -> fixture::FullMap {
    let mut full = fixture::full_map(w, h);
    let terraced = full.hex_state.iter_mut().filter(|d| d.terraces);
    terraced.for_each(build_terraces);
    full
}

/// The layer `tarasy` on a hex (`syncHexUlepszenieFields`).
fn build_terraces(d: &mut vm::HexDynDto) {
    d.terraces = true;
    d.ulepszenia = Some(vec![TARASY.to_owned()]);
    d.improvement_key = Some(TARASY.to_owned());
}

/// `syncImprovementDecorForHex` (`main.ts:16877-16946`): `hideDecorAtHex` on
/// every hex whose improvements hide the decor, in the scenes that draw the map
/// objects.
fn hide_under_improvements(
    terrain: &mut civ_renderer::terrain::TerrainScene,
    full: &fixture::FullMap,
) {
    let compact = fixture::compact(full).compact;
    terrain.set_decor_hidden(&models::relief_state(full, &compact, false).decor_hidden);
}

/// `batches` without the terraces of the hills outside `focus`: no object of
/// the scene, so no part of its ROIs.
fn in_focus(
    batches: &[MeshBatch],
    full: &fixture::FullMap,
    focus: &[(i32, i32)],
) -> Vec<MeshBatch> {
    let hexes = full.view.hexes.iter().zip(&full.hex_state);
    let other: Vec<String> = hexes
        .filter(|(h, d)| d.terraces && !focus.contains(&(h.coord.q, h.coord.r)))
        .map(|(h, _)| format!("improvement:{},{}#", h.coord.q, h.coord.r))
        .collect();
    let own = |b: &&MeshBatch| !other.iter().any(|p| b.label.starts_with(p));
    batches.iter().filter(own).cloned().collect()
}

/// Triangles of everything `buildScene` adds for this map (terrain, sky, rivers,
/// desert, forests), whatever a negative test changes later. `entry.ts` compares it with
/// the scene graph of the web (`terrainTriangles` of `scene.json`).
fn terrain_triangles(full: &fixture::FullMap, detail: MapDetailQuality) -> usize {
    let compact = fixture::compact(full).compact;
    let terrain = build_session_terrain(&compact, detail).expect("compact map");
    let ribbons = session_river_ribbons(&compact).expect("river ribbons");
    let mut all = session_map_batches(&terrain).0;
    all.extend(session_sky_batches(&terrain));
    all.extend(river_batches(&ribbons, &RiverFog::off()));
    let objects = SessionObjects::new(&compact).expect("session objects");
    all.extend(desert_batches(&objects.desert, None));
    let forests = models::relief_state(full, &compact, false).forests;
    all.extend(forest_batches(&forests, None));
    all.iter()
        .filter(|b| b.topology == civ_renderer::gpu::BatchTopology::Triangles)
        .map(|b| b.indices.len() / 3 * b.matrices.len())
        .sum()
}

/// Flat land hexes (meadow / plains) of `full`, at least 2 hexes from the
/// map edge, scanned row by row from the map centre outwards; `n` of them, 3
/// hexes apart (deterministic).
/// `n` hill hexes (`Wzgorza`, no terraces, so no `tarasy` layer path) at
/// least 2 hexes apart, clustered around the hill nearest the map centre
/// (the `hills` scene).
fn hill_hexes(full: &fixture::FullMap, n: usize) -> Vec<(i32, i32)> {
    let (w, h) = (
        i32::try_from(full.view.width).unwrap(),
        i32::try_from(full.view.height).unwrap(),
    );
    let mut cand: Vec<(i32, i32)> = Vec::new();
    for r in 2..h - 2 {
        for q in 2..w - 2 {
            let i = usize::try_from(r * w + q).unwrap();
            if full.terrain[i] == vm::Terrain::Wzgorza && !full.hex_state[i].terraces {
                cand.push((q, r));
            }
        }
    }
    // The hill nearest the map centre, then the hills nearest to it (at
    // least 2 apart), so the close-up camera keeps all of them in frame.
    let (cq, cr) = (w / 2, h / 2);
    cand.sort_by_key(|(q, r)| ((q - cq).abs() + (r - cr).abs(), *r, *q));
    let (fq, fr) = *cand.first().expect("fixture: a hill hex");
    cand.sort_by_key(|(q, r)| ((q - fq).abs() + (r - fr).abs(), *r, *q));
    let mut out: Vec<(i32, i32)> = Vec::new();
    for c in cand {
        if out
            .iter()
            .all(|o| (o.0 - c.0).abs().max((o.1 - c.1).abs()) >= 2)
        {
            out.push(c);
            if out.len() == n {
                break;
            }
        }
    }
    assert_eq!(out.len(), n, "fixture: {n} hill hexes");
    out
}

/// The barbarian camp groups of `syncCampMeshes` (`main.ts:3401-3427`):
/// `buildObozBarbarzyncow()` (default `BARB_FACTION_COLOR`),
/// `collapseToMergedMesh`, centre of the hex at `topYAt(q, r)`, `rotation.y
/// = WIOSKA_OBOZ_LAYOUT.obozBarbarzyncow.budynek.rotY`. The renderer has no
/// DTO path for camps (`improvements::sync` module docs: NIE_ZMIERZONO), so
/// the scene builds the pin groups from the ported model directly.
///
/// `fog`: `syncSettlementMeshFog` (`main.ts:3430-3443`).
fn camp_batches(full: &fixture::FullMap, hexes: &[(i32, i32)], fog: &FogSets) -> Vec<MeshBatch> {
    use civ_renderer::core::merge_decor::collapse_to_merged_mesh;
    use civ_renderer::improvements::sync::apply_hex_fog;
    use civ_renderer::models::misc::wioska::OBOZ_LAYOUT;
    use civ_renderer::models::misc::{build_oboz_barbarzyncow, BARB_FACTION_COLOR};
    let w = i32::try_from(full.view.width).unwrap();
    let mut out = Vec::new();
    for &(q, r) in hexes {
        let t = full.terrain[usize::try_from(r * w + q).unwrap()];
        let mut g = build_oboz_barbarzyncow(BARB_FACTION_COLOR);
        collapse_to_merged_mesh(&mut g);
        let (x, z) = axial_to_world(HexCoord::new(q, r), HEX_R);
        let root = g.root_mut();
        root.set_pos(
            x,
            civ_renderer::models::cities::renderer::terrain_top_y(
                civ_renderer::view::convert::terrain(t),
            ),
            z,
        );
        root.rot_y(OBOZ_LAYOUT.rot_y);
        root.matrix_auto_update = false;
        apply_hex_fog(&mut g, (q, r), fog);
        out.extend(civ_renderer::gpu::scene_batches(
            &g,
            &format!("camp:{q},{r}"),
        ));
    }
    out
}

fn flat_hexes(full: &fixture::FullMap, n: usize) -> Vec<(i32, i32)> {
    let (w, h) = (
        i32::try_from(full.view.width).unwrap(),
        i32::try_from(full.view.height).unwrap(),
    );
    let mut cand: Vec<(i32, i32)> = Vec::new();
    for r in 2..h - 2 {
        for q in 2..w - 2 {
            let t = full.terrain[usize::try_from(r * w + q).unwrap()];
            if matches!(t, vm::Terrain::Laka | vm::Terrain::Rownina) && q != 11 {
                cand.push((q, r));
            }
        }
    }
    let (cq, cr) = (w / 2, h / 2);
    cand.sort_by_key(|(q, r)| ((q - cq).abs() + (r - cr).abs(), *r, *q));
    let mut out: Vec<(i32, i32)> = Vec::new();
    for c in cand {
        if out
            .iter()
            .all(|o| (o.0 - c.0).abs().max((o.1 - c.1).abs()) >= 3)
        {
            out.push(c);
            if out.len() == n {
                break;
            }
        }
    }
    assert_eq!(out.len(), n, "fixture: room for {n} objects");
    out
}

/// City of the `cities` scene: `(id, owner, name, population)`.
const CITIES: [(u64, u64, &str, f64); 3] = [
    (7, 0, "Roma", 4.0),
    (12, 1, "Teby", 6.0),
    (15, 2, "Ur", 2.0),
];

/// The `cities-size` scene (R-CLAUDE-R3D-MIASTA-ROZMIAR-20261223).
const CITIES_SIZE_SCENE: &str = "cities-size";

/// City of the `cities-size` scene: `(id, owner, name, population, era of
/// the owner)`. One owner per city, so `getEra(ownerId)` (`cities.ts:517`)
/// gives each city its own era: stone age (era 1, `buildMiastoKamien`)
/// in the three size phases male / srednie / duze (`miasto-kamien.ts:584-589`),
/// bronze age (era 2) Greek (owners 3 Chiny, 5 Zulu → Greek set) and Roman
/// (owner 1 → `rzym`, `cities.ts:258-267`, `miasto-braz.ts:866-873`).
const CITIES_SIZE: [(u64, u64, &str, f64, f64); 6] = [
    (21, 0, "Biskupin", 1.0, 1.0),
    (22, 2, "Sobiejuchy", 5.0, 1.0),
    (23, 4, "Wolin", 9.0, 1.0),
    (24, 1, "Roma", 10.0, 2.0),
    (25, 3, "Ateny", 2.0, 2.0),
    (26, 5, "Sparta", 6.0, 2.0),
];

/// Unit of a unit scene: `(id, owner, ruchLeft, ruchMax, typeId, category)`
/// (`typeId` = `units.json` `Jednostka`, `category` = web `categoryOf`,
/// `units/setup.ts:239`, as recorded in `tests/fixtures/unit_core`).
type UnitSpec = (u64, u64, f64, f64, &'static str, &'static str);

/// Units of the `units` scene.
const UNITS: [UnitSpec; 4] = [
    (101, 0, 2.0, 2.0, "Wojownik", "maczuga"),
    (102, 0, 1.0, 2.0, "Wojownik", "maczuga"),
    (103, 1, 2.0, 2.0, "Wojownik", "maczuga"),
    (104, 2, 0.0, 2.0, "Wojownik", "maczuga"),
];

/// `units_era` scenes (R-CLAUDE-R3D-JEDNOSTKI-ERA-20261223): unit models by
/// type, era and culture. The web map picks the model from
/// `buildUnitModel(cat, ownerColor, typeId)` (`render/units.ts:6139,6157`
/// at pin `07d2fbd72`): by NAME, never by epoch (`units.ts:1101-1106`), the
/// culture from the name (`cultureFromName`, `units.ts:1016-1036`), the owner
/// colour from `ownerId`. One scene per era of `units.json` (`Epoka`), mixed
/// owners and cultures; the first unit of each is the one the negative test
/// drops.
const UNITS_ERA: [UnitSpec; 4] = [
    (201, 0, 2.0, 2.0, "Wojownik", "miecznik"),
    (202, 1, 2.0, 2.0, "\u{141}ucznik egipski", "lucznik"),
    (203, 2, 1.0, 2.0, "Oszczepnik Zulu (Izijula)", "oszczepnik"),
    (204, 0, 2.0, 2.0, "Taran", "obleznicza"),
];
/// Bronze era (`Epoka = Brąz`).
const UNITS_ERA_B: [UnitSpec; 4] = [
    (211, 0, 2.0, 2.0, "W\u{142}\u{f3}cznik", "wlocznik"),
    (212, 1, 2.0, 2.0, "Rydwan egipski", "rydwan"),
    (213, 2, 1.0, 2.0, "Hu Ben Wei (Gwardia Tygrysa)", "super"),
    (214, 0, 2.0, 2.0, "Wojownik myke\u{144}ski", "miecznik"),
];
/// Iron era (`Epoka = Żelazo`).
const UNITS_ERA_C: [UnitSpec; 4] = [
    (221, 0, 2.0, 2.0, "Falanga", "falanga"),
    (222, 1, 2.0, 2.0, "Hastati", "legionista"),
    (223, 2, 1.0, 2.0, "Katapulta", "obleznicza"),
    (224, 0, 2.0, 2.0, "Evocati", "super"),
];

/// Units of a unit scene, `None` for every other scene.
fn unit_scene_items(scene: &str) -> Option<&'static [UnitSpec]> {
    match scene {
        "units" => Some(&UNITS),
        "units_era" => Some(&UNITS_ERA),
        "units_era_b" => Some(&UNITS_ERA_B),
        "units_era_c" => Some(&UNITS_ERA_C),
        models::GALLEY => Some(&models::GALLEYS),
        _ => None,
    }
}

/// `getMapOutlineKind` of both sides: viewer 0 → player, owner 1 → war,
/// others none.
fn outline_kinds() -> std::collections::HashMap<i64, CityMapOutlineKind> {
    std::iter::once((1, CityMapOutlineKind::War)).collect()
}

/// The city DTO of the badge: the web `_buildBadgeInput` with the default
/// `CityRenderOptions` (no production, no growth callback, `civIconId`
/// `'grecy'`, `ownerColor(ownerId)`, era 1, not a capital).
fn city_dto(id: u64, owner: u64, name: &str, pop: f64, q: i32, r: i32) -> vm::CityViewDto {
    city_dto_era(id, owner, name, pop, 1.0, q, r)
}

/// [`city_dto`] with the badge era of the owner (`_buildBadgeInput`,
/// `era: getEra(ownerId)`, `cities.ts:922`).
fn city_dto_era(
    id: u64,
    owner: u64,
    name: &str,
    pop: f64,
    era: f64,
    q: i32,
    r: i32,
) -> vm::CityViewDto {
    let color = owner_color(i32::try_from(owner).unwrap()).expect("owner colour");
    serde_json::from_value(serde_json::json!({
        "id": id, "ownerId": owner, "hex": { "q": q, "r": r }, "name": name,
        "population": pop, "level": pop, "wallKind": "none", "revolt": false,
        "besieged": false, "fogVisible": true, "unitCountOnHex": 0,
        "badge": {
            "cityName": name, "population": pop, "defenseTier": 0, "civIconId": "grecy",
            "ownerColor": color, "prodActive": false, "prodKind": null, "prodId": null,
            "prodItemName": null, "prodCategoryLabel": null, "prodPaused": false,
            "growthPercent": null, "growthStarving": false, "resourceWarning": false,
            "isCityState": false, "era": era, "isCapital": false
        }
    }))
    .expect("city dto")
}

fn unit_dto(u: &UnitSpec, q: i32, r: i32) -> vm::UnitViewDto {
    let &(id, owner, ruch_left, ruch_max, type_id, category) = u;
    vm::UnitViewDto {
        id: vm::UnitId::try_new(id).unwrap(),
        owner_id: vm::OwnerRef::Player(vm::PlayerId::try_new(owner).unwrap()),
        type_id: type_id.to_owned(),
        category: category.to_owned(),
        hex: vm::HexCoord::new(q, r),
        ruch_max,
        ruch_left,
        hp: 10.0,
        hp_max: Some(10.0),
        embarked: false,
        in_garnizon: false,
        is_general: false,
        veteran_stars: 0,
        armor_badge_level: 0,
        soft_badge_level: 0,
        dimmed: false,
    }
}

/// Civ colour of the own owner of the `borders` scene (`owners[].color`).
const BORDER_OWN_COLOR: u32 = 0x2f_6fd0;
/// Civ colour of the neighbour (at war) of the `borders` scene.
const BORDER_ENEMY_COLOR: u32 = 0xc8_8a2a;

/// The `borders` scene: owner 0 holds the first flat hex and its ring,
/// owner 1 (at war) the second one and its ring minus owner 0's hexes; the
/// territory border batches and the `scene.json` `territory` entry (the
/// `hexKeysByOwner` map plus both colour tables for the web side).
fn border_scene(
    full: &fixture::FullMap,
    cam: &WebInitialCamera,
) -> (Vec<MeshBatch>, serde_json::Value) {
    const RING: [(i32, i32); 6] = [(1, 0), (1, -1), (0, -1), (-1, 0), (-1, 1), (0, 1)];
    let map = OverlayMap {
        hexes: full
            .view
            .hexes
            .iter()
            .map(|h| ((h.coord.q, h.coord.r), view_terrain(h.teren_bazowy)))
            .collect(),
        seed: Some(full.view.seed),
    };
    let centres = flat_hexes(full, 2);
    let mut taken: Vec<(i32, i32)> = Vec::new();
    let mut by_owner: Vec<(i64, HexKeySet)> = Vec::new();
    let mut json_owners = Vec::new();
    let mut keys_by_owner: Vec<Vec<(i32, i32)>> = Vec::new();
    for (owner, &(q, r)) in (0_i64..).zip(&centres) {
        let mut keys = vec![(q, r)];
        keys.extend(RING.iter().map(|(dq, dr)| (q + dq, r + dr)));
        keys.retain(|k| map.hexes.contains_key(k) && !taken.contains(k));
        taken.extend(&keys);
        let strs: Vec<String> = keys.iter().map(|(q, r)| format!("{q},{r}")).collect();
        json_owners.push(serde_json::json!({ "ownerId": owner, "hexes": strs }));
        by_owner.push((owner, HexKeySet::new(&keys)));
        keys_by_owner.push(keys);
    }
    let civ = |o: i64| {
        if o == 0 {
            BORDER_OWN_COLOR
        } else {
            BORDER_ENEMY_COLOR
        }
    };
    // `relationColorFn` (`main.ts:4065-4068`): own → civColorFn(ME()), at war → red.
    let relation = |o: i64| {
        if o == 0 {
            BORDER_OWN_COLOR
        } else {
            RELATION_BORDER_COLOR_WOJNA
        }
    };
    let group = build_territory_border_group(
        &map,
        &by_owner,
        &civ,
        TerritoryBorderParams {
            band_width: Some(TERRITORY_BORDER_BAND_WIDTH),
            opacity: Some(TERRITORY_BORDER_OPACITY),
            relation_band_width: None,
        },
        Some(&relation),
    );
    let batches = overlay_group_batches(&group, TERRITORY_LABEL);
    let mut json = serde_json::json!({
        "territory": {
            "byOwner": json_owners,
            "civColor": [BORDER_OWN_COLOR, BORDER_ENEMY_COLOR],
            "relationColor": [BORDER_OWN_COLOR, RELATION_BORDER_COLOR_WOJNA],
        }
    });
    json["roi"] = border_rois(&batches, &keys_by_owner, cam);
    (batches, json)
}

/// Objects of the `cities` / `units` scenes: draw batches (Rust) and the
/// `scene.json` entries (web); `drop` = the objects left out of the batches.
fn object_scene(
    full: &fixture::FullMap,
    compact: &civ_renderer::session_map::CompactSessionMap,
    scene: &str,
    cam: &WebInitialCamera,
    drop: std::ops::Range<usize>,
) -> (Vec<MeshBatch>, serde_json::Value, Vec<(i32, i32)>) {
    let fog = session_fog_sets(compact, false).expect("fog off");
    let mut objects = SessionObjects::new(compact).expect("objects");
    let mut frame = SessionObjectsFrame {
        hex_state: full.hex_state.clone(),
        units: Vec::new(),
        cities: Vec::new(),
        wonders: Vec::new(),
        me: 0,
        outline_kinds: outline_kinds(),
    };
    let mut dtos = Vec::new();
    let mut json = serde_json::Map::new();
    let mut hexes: Vec<(i32, i32)> = Vec::new();
    // `cities-size`: (city id, owner, era, level) of the Rust frame.
    let mut size_variants: Vec<(String, i32, f64, f64)> = Vec::new();
    if scene == "cities" {
        let at = object_hexes(full, scene);
        let mut web = Vec::new();
        hexes.clone_from(&at);
        for (k, ((id, owner, name, pop), (q, r))) in CITIES.iter().zip(at).enumerate() {
            web.push(serde_json::json!({
                "id": id.to_string(), "ownerId": owner, "q": q, "r": r,
                "name": name, "population": pop
            }));
            if drop.contains(&k) {
                continue;
            }
            frame.cities.push(City {
                id: id.to_string(),
                owner_id: i32::try_from(*owner).unwrap(),
                q,
                r,
                population: *pop,
            });
            dtos.push(city_dto(*id, *owner, name, *pop, q, r));
        }
        json.insert("cities".into(), web.into());
    } else if scene == CITIES_SIZE_SCENE {
        let at = object_hexes(full, scene);
        let mut web = Vec::new();
        let mut eras = serde_json::Map::new();
        hexes.clone_from(&at);
        for (k, ((id, owner, name, pop, era), (q, r))) in CITIES_SIZE.iter().zip(at).enumerate() {
            web.push(serde_json::json!({
                "id": id.to_string(), "ownerId": owner, "q": q, "r": r,
                "name": name, "population": pop
            }));
            eras.insert(owner.to_string(), (*era).into());
            // Negative test: the first `drop` cities get the WRONG variant
            // (other era, mirrored level) in the Rust frame only; the badge
            // (population, era) stays, so only the model differs.
            let (r_era, r_level) = if drop.contains(&k) {
                (3.0 - era, 11.0 - pop)
            } else {
                (*era, *pop)
            };
            size_variants.push((
                id.to_string(),
                i32::try_from(*owner).unwrap(),
                r_era,
                r_level,
            ));
            frame.cities.push(City {
                id: id.to_string(),
                owner_id: i32::try_from(*owner).unwrap(),
                q,
                r,
                population: *pop,
            });
            dtos.push(city_dto_era(*id, *owner, name, *pop, *era, q, r));
        }
        json.insert("cities".into(), web.into());
        json.insert("cityEra".into(), eras.into());
    } else {
        let at = object_hexes(full, scene);
        let mut web = Vec::new();
        hexes.clone_from(&at);
        let items = unit_scene_items(scene).expect("unit scene");
        for (k, (u, (q, r))) in items.iter().zip(at).enumerate() {
            let &(id, owner, left, max, type_id, category) = u;
            if !drop.contains(&k) {
                frame.units.push(unit_dto(u, q, r));
            }
            web.push(serde_json::json!({
                "id": id.to_string(), "ownerId": owner, "typeId": type_id,
                "category": category, "q": q, "r": r, "ruch": max, "ruchLeft": left,
                "hp": 10
            }));
        }
        json.insert("units".into(), web.into());
    }
    let ext = civ_renderer::improvements::sync::ExternalInputs {
        show_resource_deposit_overlay: true,
        lama_deposit_visible: true,
        zloze_hidden: std::collections::HashSet::new(),
        deposit_overlay_suppressed: std::collections::HashSet::new(),
        preserves_hill_relief: std::collections::HashSet::new(),
    };
    objects.sync(&frame, &ext, &fog).expect("sync");
    if !size_variants.is_empty() {
        // `_cityRenderOpts` with `getEra(ownerId)` / `getLevel(cityId)`
        // (`main.ts:2949-2959`): SessionObjects syncs with the defaults
        // (era 1), so the scene re-syncs the city renderer with the era of
        // each owner (and the wrong variant of the negative test).
        let era_of = |o: i32| size_variants.iter().find(|v| v.1 == o).map_or(1.0, |v| v.2);
        let level_of = |id: &str| {
            size_variants
                .iter()
                .find(|v| v.0 == id)
                .map_or(1.0, |v| v.3)
        };
        let kinds = outline_kinds();
        let outline_kind = |o: i32| {
            if o == 0 {
                Some(CityMapOutlineKind::Player)
            } else {
                kinds.get(&i64::from(o)).copied()
            }
        };
        let opts = CityRenderOptions {
            get_era: Some(&era_of),
            get_level: Some(&level_of),
            get_map_outline_kind: Some(&outline_kind),
            ..CityRenderOptions::default()
        };
        objects.cities.sync(&frame.cities, &opts);
    }
    // Only the objects of the scene: the web scene has no forest, village
    // or improvement either (`map.json` overlays are `brak`).
    let mut batches = city_batches(&objects.cities);
    batches.extend(city_outline_batches(&objects.cities));
    batches.extend(unit_batches(&objects.units));
    batches.extend(unit_plate_batches(&objects.units));
    if !dtos.is_empty() {
        let mut chips = CityStatChips::new(Some(1.0));
        chips
            .sync_after_city_models(&dtos, &objects.cities, &MapUiState::WEB_INITIAL)
            .expect("badges");
        let mut textures = std::collections::HashMap::new();
        let sprites = city_badge_sprites(
            &chips,
            &objects.cities,
            Some(&BundledBadgeAssets),
            Some(1.0),
            &mut textures,
        )
        .expect("paint");
        assert_eq!(sprites.len(), dtos.len(), "one badge per city");
        batches.extend(
            sprites
                .iter()
                .map(|s| s.batch_for_camera_world(&cam.world())),
        );
    }
    (batches, serde_json::Value::Object(json), hexes)
}

/// Padding of an object ROI (px) and its minimum side (two 8×8 SSIM windows).
const ROI_PAD: f64 = 6.0;
const ROI_MIN: f64 = 16.0;
/// Triangles of one object closer than this on screen (px) form one clump
/// ([`clump_boxes`]): one ROI margin.
const CLUMP_GAP: f64 = ROI_PAD;
/// Longer side (px) from which a clump has its own ROI: one 8×8 SSIM window.
/// The SSIM of a smaller one (the two loose lumps of the clay, 4-5 px) hangs
/// on single edge pixels (0.9254 in medium for one of them); such a clump
/// missing alone is not caught.
const CLUMP_MIN: f64 = 8.0;
/// Height of the hex anchor that assigns instance boxes to objects (only the
/// nearest-anchor choice uses it; objects stand ≥ 3 hexes apart).
const ANCHOR_Y: f64 = 0.5;

/// Screen bounding box `[x0, y0, x1, y1]` of `vertices` under the instance
/// matrix `m`, projected with the scene camera (`None`: nothing in view).
fn screen_box<'a>(
    vertices: impl Iterator<Item = &'a [f32]>,
    m: &[f32; 16],
    cam: &WebInitialCamera,
) -> Option<[f64; 4]> {
    let mut bb = [f64::MAX, f64::MAX, f64::MIN, f64::MIN];
    for v in vertices {
        let (x, y, z) = (f64::from(v[0]), f64::from(v[1]), f64::from(v[2]));
        let w = Vec3::new(
            f64::from(m[0]) * x + f64::from(m[4]) * y + f64::from(m[8]) * z + f64::from(m[12]),
            f64::from(m[1]) * x + f64::from(m[5]) * y + f64::from(m[9]) * z + f64::from(m[13]),
            f64::from(m[2]) * x + f64::from(m[6]) * y + f64::from(m[10]) * z + f64::from(m[14]),
        );
        if let Some([px, py]) = project_to_pixel(w, cam, FRAME_W, FRAME_H) {
            bb = [bb[0].min(px), bb[1].min(py), bb[2].max(px), bb[3].max(py)];
        }
    }
    (bb[0] <= bb[2]).then_some(bb)
}

/// The smallest box around `a` and `b`.
fn union_box(a: [f64; 4], b: [f64; 4]) -> [f64; 4] {
    [
        a[0].min(b[0]),
        a[1].min(b[1]),
        a[2].max(b[2]),
        a[3].max(b[3]),
    ]
}

/// Screen bounding boxes `[x0, y0, x1, y1]` of every instance of `batches`
/// (all vertices projected with the scene camera).
fn instance_boxes(batches: &[MeshBatch], cam: &WebInitialCamera) -> Vec<[f64; 4]> {
    batches
        .iter()
        .flat_map(|b| {
            b.matrices.iter().filter_map(|m| {
                screen_box(
                    b.positions.as_chunks::<3>().0.iter().map(|v| v.as_slice()),
                    m,
                    cam,
                )
            })
        })
        .collect()
}

/// One ROI per object hex: the union of the instance boxes whose centre lies
/// nearest to that hex's projected centre, padded, at least `ROI_MIN` wide
/// and clamped to the frame (`{label, x, y, w, h}`, integer pixels).
fn object_rois(
    batches: &[MeshBatch],
    hexes: &[(i32, i32)],
    cam: &WebInitialCamera,
    kind: &str,
) -> serde_json::Value {
    let anchors: Vec<[f64; 2]> = hexes
        .iter()
        .map(|&(q, r)| {
            let (x, z) = axial_to_world(HexCoord::new(q, r), HEX_R);
            project_to_pixel(Vec3::new(x, ANCHOR_Y, z), cam, FRAME_W, FRAME_H)
                .expect("object hex in frame")
        })
        .collect();
    let mut boxes = vec![[f64::MAX, f64::MAX, f64::MIN, f64::MIN]; hexes.len()];
    for bb in instance_boxes(batches, cam) {
        let c = [(bb[0] + bb[2]) / 2.0, (bb[1] + bb[3]) / 2.0];
        let k = (0..anchors.len())
            .min_by(|&i, &j| {
                let d = |a: [f64; 2]| (a[0] - c[0]).hypot(a[1] - c[1]);
                d(anchors[i]).total_cmp(&d(anchors[j]))
            })
            .expect("objects");
        let o = &mut boxes[k];
        *o = [
            o[0].min(bb[0]),
            o[1].min(bb[1]),
            o[2].max(bb[2]),
            o[3].max(bb[3]),
        ];
    }
    let (fw, fh) = (f64::from(FRAME_W), f64::from(FRAME_H));
    let rois: Vec<serde_json::Value> = boxes
        .iter()
        .zip(hexes)
        .map(|(b, &(q, r))| {
            assert!(b[0] <= b[2], "object {q},{r} drawn");
            let grow = |lo: f64, hi: f64, max: f64| {
                let (mut lo, mut hi) = ((lo - ROI_PAD).floor(), (hi + ROI_PAD).ceil());
                if hi - lo < ROI_MIN {
                    let c = (lo + hi) / 2.0;
                    lo = (c - ROI_MIN / 2.0).floor();
                    hi = lo + ROI_MIN;
                }
                (lo.max(0.0), hi.min(max))
            };
            let (x0, x1) = grow(b[0], b[2], fw);
            let (y0, y1) = grow(b[1], b[3], fh);
            serde_json::json!({
                "label": format!("{kind}@{q},{r}"),
                "x": x0, "y": y0, "w": x1 - x0, "h": y1 - y0
            })
        })
        .collect();
    serde_json::Value::Array(rois)
}

/// Direction towards the sun (`sun.position`, target = origin) of the shadow
/// camera, not normalised.
fn sun_direction() -> [f64; 3] {
    let s = ShadowSettings::web_roblox(1024, MAP_W, MAP_H);
    [0, 1, 2].map(|k| s.light_position[k] - s.target[k])
}

/// Marks the pixels whose centre lies in the screen triangle `t`.
fn fill_triangle(mask: &mut [bool], t: [[f64; 2]; 3]) {
    let edge = |a: [f64; 2], b: [f64; 2], p: [f64; 2]| {
        (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
    };
    let lo = |k: usize| t.iter().map(|p| p[k]).fold(f64::MAX, f64::min);
    let hi = |k: usize| t.iter().map(|p| p[k]).fold(f64::MIN, f64::max);
    for y in 0..FRAME_H {
        let py = f64::from(y) + 0.5;
        if py < lo(1) || py > hi(1) {
            continue;
        }
        for x in 0..FRAME_W {
            let p = [f64::from(x) + 0.5, py];
            if p[0] < lo(0) || p[0] > hi(0) {
                continue;
            }
            let e = [
                edge(t[0], t[1], p),
                edge(t[1], t[2], p),
                edge(t[2], t[0], p),
            ];
            if e.iter().all(|v| *v >= 0.0) || e.iter().all(|v| *v <= 0.0) {
                mask[(y * FRAME_W + x) as usize] = true;
            }
        }
    }
}

/// Screen triangles of the triangle batches `batches`, every world vertex
/// passed through `map` first.
fn screen_triangles(
    batches: &[&MeshBatch],
    cam: &WebInitialCamera,
    map: impl Fn([f64; 3]) -> [f64; 3],
) -> Vec<[[f64; 2]; 3]> {
    let mut out = Vec::new();
    for b in batches {
        if b.topology != BatchTopology::Triangles {
            continue;
        }
        for m in &b.matrices {
            let px: Vec<Option<[f64; 2]>> = b
                .positions
                .as_chunks::<3>()
                .0
                .iter()
                .map(|v| {
                    let at = |r: usize| {
                        f64::from(m[r]) * f64::from(v[0])
                            + f64::from(m[4 + r]) * f64::from(v[1])
                            + f64::from(m[8 + r]) * f64::from(v[2])
                            + f64::from(m[12 + r])
                    };
                    let [x, y, z] = map([at(0), at(1), at(2)]);
                    project_to_pixel(Vec3::new(x, y, z), cam, FRAME_W, FRAME_H)
                })
                .collect();
            for t in b.indices.as_chunks::<3>().0 {
                if let [Some(p0), Some(p1), Some(p2)] = [t[0], t[1], t[2]].map(|i| px[i as usize]) {
                    out.push([p0, p1, p2]);
                }
            }
        }
    }
    out
}

/// `WEB_COMPARE_SHADOW` (negative tests of the shadow ROIs, Rust frame only):
/// `off` = no shadows at all; `shift:<dx>,<dz>` = the shadows of the city
/// models moved by that many world units on the ground; `units` = the unit
/// models cast (the web ones do not).
///
/// The shift keeps the visible model (no longer casting) and adds a casting
/// copy moved by `(dx, 0, dz)` and 40 units towards the sun: along the light
/// direction the shadow stays put, and the copy is behind the camera.
#[allow(clippy::cast_possible_truncation)]
fn shadow_negative(mode: &str, objs: &mut Vec<MeshBatch>, effects: &mut FrameEffects) {
    report(&format!("WEB COMPARE: negative test, shadow {mode}"));
    let recast = |b: &mut MeshBatch, prefix: &str, tag: &str| {
        let label = b.label.split('~').next().unwrap_or("").to_owned();
        b.label = label.replacen(prefix, "city:", 1) + tag;
    };
    if mode == "off" {
        effects.shadow = None;
    } else if mode == "units" {
        let of_unit = |b: &&mut MeshBatch| b.label.starts_with("unit:");
        for b in objs.iter_mut().filter(of_unit) {
            recast(b, "unit:", "~c-");
        }
    } else {
        let v = mode.strip_prefix("shift:").and_then(|v| v.split_once(','));
        let (dx, dz) = v.expect("WEB_COMPARE_SHADOW: off, units or shift:<dx>,<dz>");
        let (dx, dz): (f64, f64) = (dx.parse().expect("dx"), dz.parse().expect("dz"));
        let sun = sun_direction();
        let k = 40.0 / sun.iter().map(|c| c * c).sum::<f64>().sqrt();
        let mut copies = Vec::new();
        for b in objs
            .iter_mut()
            .filter(|b| b.label.starts_with("city:") && casts_shadow(b))
        {
            let mut c = b.clone();
            for m in &mut c.matrices {
                m[12] += (sun[0] * k + dx) as f32;
                m[13] += (sun[1] * k) as f32;
                m[14] += (sun[2] * k + dz) as f32;
            }
            copies.push(c);
            recast(b, "city:", "~--");
        }
        assert!(!copies.is_empty(), "shift: a casting city model");
        objs.extend(copies);
    }
}

/// ROIs of the ground shadows of the city / unit models at quality high
/// (R-CLAUDE-R3D-D1-CIENIE-HIGH-ROI-20261223), `"shadow:<kind>@q,r"`. They
/// come from geometry only: the triangles of the model are projected along
/// the sun direction onto the top plane of the object's own hex, then with
/// the scene camera; the pixels covered by an object of the scene and those
/// outside the own hex are left out. The ROI is the bounding box of the rest,
/// rounded up to whole 8 x 8 SSIM windows. `layer: "shadow"`: compare.mjs
/// measures it on the shadow layer (frame minus the same frame without
/// shadows), not on the frame. `casts`: the web model has `castShadow` parts
/// (cities); the units of the pin have none, so their ROI must stay without a
/// unit shadow.
/// `ids` are the object ids in the order of `hexes`.
fn shadow_rois(
    full: &fixture::FullMap,
    objs: &[MeshBatch],
    ids: &[String],
    hexes: &[(i32, i32)],
    cam: &WebInitialCamera,
    kind: &str,
) -> Vec<serde_json::Value> {
    let w = i32::try_from(full.view.width).unwrap();
    let sun = sun_direction();
    let size = (FRAME_W * FRAME_H) as usize;
    let all: Vec<&MeshBatch> = objs.iter().collect();
    let mut covered = vec![false; size];
    for t in screen_triangles(&all, cam, |p| p) {
        fill_triangle(&mut covered, t);
    }
    ids.iter()
        .zip(hexes)
        .map(|(id, &(q, r))| {
            let t = full.terrain[usize::try_from(r * w + q).unwrap()];
            let top = civ_renderer::models::cities::renderer::terrain_top_y(
                civ_renderer::view::convert::terrain(t),
            );
            let prefix = format!("{kind}:{id}#");
            let own: Vec<&MeshBatch> = objs
                .iter()
                .filter(|b| b.label.starts_with(&prefix) && !b.material.transparent)
                .collect();
            assert!(!own.is_empty(), "{prefix}: model batches");
            let mut mask = vec![false; size];
            for t in screen_triangles(&own, cam, |p| {
                let k = (p[1] - top).max(0.0) / sun[1];
                [p[0] - sun[0] * k, top, p[2] - sun[2] * k]
            }) {
                fill_triangle(&mut mask, t);
            }
            // The own hex: its top hexagon (pointy-top, `HEX_R`).
            let (cx, cz) = axial_to_world(HexCoord::new(q, r), HEX_R);
            let corner = |i: u32| {
                let a = f64::from(i) * std::f64::consts::FRAC_PI_3;
                let p = Vec3::new(cx + HEX_R * a.sin(), top, cz + HEX_R * a.cos());
                project_to_pixel(p, cam, FRAME_W, FRAME_H).expect("hex corner in frame")
            };
            let mut hex = vec![false; size];
            for i in 1..5 {
                fill_triangle(&mut hex, [corner(0), corner(i), corner(i + 1)]);
            }
            let px: Vec<(u32, u32)> = (0..FRAME_H)
                .flat_map(|y| (0..FRAME_W).map(move |x| (x, y)))
                .filter(|(x, y)| {
                    let i = (y * FRAME_W + x) as usize;
                    mask[i] && hex[i] && !covered[i]
                })
                .collect();
            assert!(!px.is_empty(), "{prefix}: visible ground shadow");
            // Whole 8 x 8 SSIM windows around the box, inside the frame.
            let span = |v: Vec<u32>, max: u32| {
                let (lo, hi) = (*v.iter().min().unwrap(), *v.iter().max().unwrap() + 1);
                let len = (hi - lo).div_ceil(8) * 8;
                (lo.saturating_sub((len - (hi - lo)) / 2).min(max - len), len)
            };
            let (x, w) = span(px.iter().map(|p| p.0).collect(), FRAME_W);
            let (y, h) = span(px.iter().map(|p| p.1).collect(), FRAME_H);
            serde_json::json!({
                "label": format!("shadow:{kind}@{q},{r}"),
                "x": x, "y": y, "w": w, "h": h,
                "layer": "shadow", "groundShadowPx": px.len(),
                "casts": own.iter().any(|b| casts_shadow(b)),
            })
        })
        .collect()
}

/// Screen boxes of the triangles of `batches` merged into clumps: boxes
/// closer than [`CLUMP_GAP`] px on both axes belong together. The deposit
/// overlays are one merged mesh of separate piles, so their overall box is
/// mostly bare ground; the clumps are the piles as seen in the frame.
fn clump_boxes(batches: &[MeshBatch], cam: &WebInitialCamera) -> Vec<[f64; 4]> {
    let near = |a: &[f64; 4], b: &[f64; 4]| {
        (0..2).all(|i| a[i] - b[i + 2] < CLUMP_GAP && b[i] - a[i + 2] < CLUMP_GAP)
    };
    let mut boxes: Vec<[f64; 4]> = Vec::new();
    for b in batches {
        for (tri, m) in b
            .indices
            .as_chunks::<3>()
            .0
            .iter()
            .flat_map(|t| b.matrices.iter().map(move |m| (t, m)))
        {
            let vertices = tri.iter().map(|&i| {
                let i = 3 * usize::try_from(i).unwrap();
                &b.positions[i..i + 3]
            });
            let Some(mut bb) = screen_box(vertices, m, cam) else {
                continue;
            };
            // Absorb every clump near the box, until none is left.
            while let Some(k) = boxes.iter().position(|o| near(&bb, o)) {
                bb = union_box(bb, boxes.swap_remove(k));
            }
            boxes.push(bb);
        }
    }
    boxes.sort_by(|a, b| a[0].total_cmp(&b[0]).then(a[1].total_cmp(&b[1])));
    boxes
}

/// ROIs of named objects, each on its own hex: `<name>@q,r#<i>` around every
/// clump ([`clump_boxes`], left to right) of at least [`CLUMP_MIN`] px. No ROI
/// around the whole object: with the clumps measured it adds no detection (a
/// missing small lump is a few of its 70 windows), only noise.
fn clump_rois(
    batches: &[MeshBatch],
    objects: &[(&str, (i32, i32))],
    cam: &WebInitialCamera,
) -> serde_json::Value {
    let mut rois = Vec::new();
    for &(name, (q, r)) in objects {
        let on_hex = format!(":{q},{r}#");
        let own: Vec<MeshBatch> = batches
            .iter()
            .filter(|b| b.label.contains(&on_hex))
            .cloned()
            .collect();
        let clumps = clump_boxes(&own, cam);
        let label = format!("{name}@{q},{r}");
        for bb in &clumps {
            assert!(
                bb[0] >= 0.0
                    && bb[1] >= 0.0
                    && bb[2] <= f64::from(FRAME_W)
                    && bb[3] <= f64::from(FRAME_H),
                "{label} inside the frame: {bb:?}"
            );
        }
        let large: Vec<&[f64; 4]> = clumps
            .iter()
            .filter(|c| (c[2] - c[0]).max(c[3] - c[1]) >= CLUMP_MIN)
            .collect();
        assert!(!large.is_empty(), "{label}: a clump of {CLUMP_MIN} px");
        for (i, bb) in large.into_iter().enumerate() {
            rois.push(roi_json(&format!("{label}#{i}"), *bb));
        }
    }
    serde_json::Value::Array(rois)
}

/// ROIs of the `borders` scene: one rectangle per boundary hex edge of each
/// owner (the projected edge segment, padded to at least `ROI_MIN`), so a
/// missing band fails locally instead of vanishing in the full-frame mean.
fn border_rois(
    batches: &[MeshBatch],
    keys_by_owner: &[Vec<(i32, i32)>],
    cam: &WebInitialCamera,
) -> serde_json::Value {
    const DIRS: [(i32, i32); 6] = [(1, 0), (1, -1), (0, -1), (-1, 0), (-1, 1), (0, 1)];
    assert!(!batches.is_empty(), "border bands drawn");
    let (fw, fh) = (f64::from(FRAME_W), f64::from(FRAME_H));
    let mut rois = Vec::new();
    for (owner, keys) in keys_by_owner.iter().enumerate() {
        for &(q, r) in keys {
            let (cx, cz) = axial_to_world(HexCoord::new(q, r), HEX_R);
            for (dq, dr) in DIRS {
                if keys.contains(&(q + dq, r + dr)) {
                    continue;
                }
                let (nx, nz) = axial_to_world(HexCoord::new(q + dq, r + dr), HEX_R);
                // Edge midpoint between the two hex centres, on the band side.
                let (mx, mz) = ((cx + nx) / 2.0, (cz + nz) / 2.0);
                let p = |x: f64, z: f64| {
                    project_to_pixel(Vec3::new(x, ANCHOR_Y, z), cam, FRAME_W, FRAME_H)
                };
                let (Some(a), Some(m)) = (p(cx, cz), p(mx, mz)) else {
                    continue;
                };
                // Box from the hex centre side (3/4 of the way) to the edge.
                let inner = [a[0] + (m[0] - a[0]) * 0.75, a[1] + (m[1] - a[1]) * 0.75];
                let grow = |lo: f64, hi: f64, max: f64| {
                    let (mut lo, mut hi) = ((lo - ROI_PAD).floor(), (hi + ROI_PAD).ceil());
                    if hi - lo < ROI_MIN {
                        let c = (lo + hi) / 2.0;
                        lo = (c - ROI_MIN / 2.0).floor();
                        hi = lo + ROI_MIN;
                    }
                    (lo.max(0.0), hi.min(max))
                };
                let (x0, x1) = grow(inner[0].min(m[0]), inner[0].max(m[0]), fw);
                let (y0, y1) = grow(inner[1].min(m[1]), inner[1].max(m[1]), fh);
                if x1 <= x0 || y1 <= y0 {
                    continue;
                }
                rois.push(serde_json::json!({
                    "label": format!("border{owner}@{q},{r}>{},{}", q + dq, r + dr),
                    "x": x0, "y": y0, "w": x1 - x0, "h": y1 - y0
                }));
            }
        }
    }
    assert!(!rois.is_empty(), "border ROIs");
    serde_json::Value::Array(rois)
}

/// Every scene (`WEB_COMPARE_SCENE`, "" = terrain). One line on purpose:
/// `tools/web_compare/run.sh --list-scenes` (and the CI job) reads it.
#[rustfmt::skip]
const SCENES: &[&str] = &["", "rivers", "fog", "cities", "units", "large", "improvements", "resources", "villages", "coast", "clouds", "selection", "borders", "metals", "animals", "camps", "hills", "wonders", "wonders_b", "wonders_c", "wonders_d", "cities-size", "units_era", "units_era_b", "units_era_c", "fog_edge", "clouds_low", "clouds_medium", "labels_min_city", "labels_min_unit", "labels_max", "labels_min_icons", "labels_min_fields", "labels_max_icons", "shore", "culture_religion_range", "city_okolica", "worker_fields", "fog_objects", "borders_multi", "unit_moved", "unit_march", "small_objects", "token_signs", "general_ring", "general_ring_far", "move_range", "trade_routes", "relief_objects", "galley", "herd_oasis", "roads", "siege", "build_highlight", "terraces", "unit_plates", "owner_colors", "battle_field", "battle_desert", "battle_siege", "battle_field_near", "map_flat", "map_flattened", "map_hills", "map_mountains", "map_forest", "zoom_one_near", "zoom_one_far", "zoom_two_near", "zoom_two_far", "zoom_three_near", "zoom_three_far", "zoom_four_near", "zoom_four_far", "lite_medium_at", "lite_medium_above", "lite_large_at", "lite_large_above", "river_fast_below", "river_fast_at", "unit_set_a", "unit_set_b", "unit_set_c", "unit_set_d", "unit_set_e", "revolt", "revolt_far", "wonder_ruins", "wonder_ruins_b", "wonder_ruins_c", "walls_stone_age", "walls_greek", "walls_rome", "battle_units", "battle_units_siege", "battle_units_move", "battle_units_attack", "fog_sight", "stack_moved", "unit_embarked", "city_entered", "reveal_land", "reveal_rivers", "deferred_token", "battle_shots", "battle_shots_siege", "terrain_flat", "terrain_relief", "terrain_water", "battle_breach_wall", "battle_breach_gate", "battle_breach_palisade", "hidpi_quarter", "hidpi_half", "hidpi_double", "battle_orders", "battle_orders_preview", "battle_orders_target", "battle_towers_stone", "battle_towers_palisade", "battle_towers_destroyed", "battle_towers_volley", "battle_machines_strike", "battle_machines_recoil", "battle_deploy", "battle_deploy_hover", "battle_deploy_blocked", "battle_deploy_drag", "battle_deploy_def"];

/// Scenes of R-CLAUDE-R3D-WEB-COMPARE-SCENY-2-20261223 with map objects of
/// `main.ts` (pin `07d2fbd72`): improvement meshes, deposit overlays and
/// neutral villages, set in `hexState` (Rust) and in `map.json` (web).
///
/// Scenes of R-CLAUDE-R3D-SCENY-3-20261223 on the same path: `metals`
/// (`HexExt.zloze` metal deposits behind `visibleZloze(hex, era)`),
/// `animals` (livestock / llama deposits: `foodLayerFromAnimalDeposit`
/// meshes and the suppressed overlays) and `hills` (improvements on
/// `Wzgorza` with `keepsReliefUnderImprovement`).
const MAP_OBJECT_SCENES: [&str; 7] = [
    "improvements",
    "resources",
    "villages",
    "metals",
    "animals",
    "hills",
    SMALL_OBJECTS_SCENE,
];

/// Metal deposits of the `metals` scene (`HexExt.zloze`, no `nakladka`).
/// With [`DEPOSIT_ERA`] 2 tin, copper and gold are shown and iron (min era
/// 3) is hidden (`map/deposit-era.ts:18-28`). Gold comes first: the negative
/// test drops the first object, and of the three shown metals gold breaks the
/// SSIM threshold 0.90 by the widest margin (ROI SSIM medium / high with the
/// metal left out: gold 0.8234 / 0.8291, tin 0.8706 / 0.8637, copper 0.8611 /
/// 0.9006, so copper is caught in medium only here; see
/// [`SMALL_OBJECTS_SCENE`];
/// R-CLAUDE-R3D-D1-REFERENCJA-HIGH-LLVMPIPE-20261223).
const METALS: [&str; 4] = ["zloto", "miedz", "cyna", "zelazo"];

/// `overlayDepositEra` of the `metals` scene (`scene.json` `depositEra`).
const DEPOSIT_ERA: u32 = 2;

/// `metal_deposit_min_era` of pin `gra/data/map-gen-params.json:116-121`
/// over `FALLBACK_METAL_ERA` (`data/map-gen-params-loader.ts:73`, `:238-242`);
/// any other deposit: era 1 (`zlozeMinEraFor`, `deposit-era.ts:11-16`).
fn zloze_min_era(z: &str) -> u32 {
    match z.trim().to_lowercase().as_str() {
        "miedz" | "cyna" => 2,
        "zelazo" => 3,
        "wegiel" => 8,
        _ => 1,
    }
}

/// `isDepositVisible(hex, era)` (`deposit-era.ts:18-23`): the producer side
/// of `ExternalInputs::zloze_hidden` (gap G1).
fn zloze_visible(z: &str, era: u32) -> bool {
    if z.trim().eq_ignore_ascii_case("wegiel") {
        return false;
    }
    era >= zloze_min_era(z)
}

/// Livestock / llama deposits of the `animals` scene (`Hex.nakladka`):
/// cattle and sheep draw the `bydlo` / `owce` improvement mesh with the
/// overlay suppressed (`main.ts:3100-3110`, `:3126-3137`), the llama draws
/// its overlay (`isLamaDepositVisibleForCiv` = true).
const ANIMALS: [vm::Nakladka; 3] = [
    vm::Nakladka::ZlozeBydla,
    vm::Nakladka::ZlozeOwiec,
    vm::Nakladka::ZlozeLamy,
];

/// Improvement layers of the `hills` scene on `Wzgorza` hexes without
/// terraces: three that keep the hill relief (`preservesHillRelief`,
/// `game/relief-preserving-improvements.ts`) and the farm, which does not.
const HILL_IMPROVEMENTS: [&str; 4] = ["kopalnia_miedzi", "kamieniolom", "owce", "farma"];

/// `preservesHillReliefKey(key)` / `preservesHillRelief(layers)`
/// (`relief-preserving-improvements.ts`): the producer side of
/// `ExternalInputs::preserves_hill_relief` (gap G6).
fn preserves_hill_relief(layers: &[String]) -> bool {
    !layers.is_empty()
        && layers.iter().all(|k| {
            matches!(
                k.as_str(),
                "bydlo" | "owce" | "lama" | "kamieniolom" | "tartak" | "oboz_lowiecki" | "kopalnia"
            ) || k.starts_with("kopalnia_")
        })
}

/// `improvementHidesDepositOnHex(key, hex)` (`game/terrain-improvements.ts:405-436`):
/// the producer side of `ExternalInputs::deposit_overlay_suppressed` (gap G2).
/// Tin has no case in the web: its marker stays next to the tin mine.
fn hides_deposit(key: &str, d: &vm::HexDynDto) -> bool {
    let zloze = d.zloze.as_deref().unwrap_or_default();
    match key {
        "glinianka" => d.nakladka == vm::Nakladka::ZlozeGliny || zloze == "glina",
        "kopalnia_miedzi" => d.nakladka == vm::Nakladka::ZlozeRudy || zloze == "miedz",
        "kopalnia_zelaza" => zloze == "zelazo",
        "kopalnia_zlota" => zloze == "zloto",
        "warzelnia_soli" => zloze == "sol",
        "stadnina" => d.nakladka == vm::Nakladka::ZlozeKonia || zloze == "konie",
        "bydlo" => d.nakladka == vm::Nakladka::ZlozeBydla,
        "owce" => d.nakladka == vm::Nakladka::ZlozeOwiec,
        "lama" => d.nakladka == vm::Nakladka::ZlozeLamy,
        _ => false,
    }
}

/// World wonders of the `wonders` / `wonders_b` / `wonders_c` scenes
/// (R-CLAUDE-R3D-CUDA-MODELE-ROI-20261223): `(wonderId, ownerId, ruin)`.
/// Pin `07d2fbd72`: `wonders.json` `cuda` = 19 active wonders, each with a
/// model in `buildWonderModel` (`wonderModels.ts:449-470`, `WONDER_MODEL_IDS`
/// `:487-492`); the `default` arm is only reached by the inactive
/// `parkowane_epoka4plus` ids, which are never placed. `main.ts:4205-4210`
/// (`placedWonderSnapshot`) also places ruins (`wonderIsRuin`), so one ruin
/// (`grey`, `wonderModels.ts:17-26`) is shown. The owner banner colour comes
/// from the default `OWNER_COLORS` (the game passes `civColorFn`; same
/// geometry, only the colour value differs). Split into four scenes of 5 on
/// hexes 2 apart ([`wonder_hexes`]) under a closer camera ([`WONDER_ZOOM`])
/// so every model is large enough for its ROI.
const WONDERS: [(&str, i32, bool); 20] = [
    ("piramidy", 0, false),
    ("wielka_stela", 1, false),
    ("wiszace_ogrody", 2, false),
    ("wyrocznia", 3, false),
    ("roquepertuse", 4, false),
    ("stupa_sanchi", 5, false),
    ("petra", 6, false),
    ("hamonga", 7, false),
    ("kolos", 0, false),
    ("osada_aschaffenburg", 1, false),
    ("ziggurat", 2, false),
    ("mundo_perdido", 3, false),
    ("terakotowa_armia", 4, false),
    ("koloseum", 5, false),
    ("dur_sharrukin", 6, false),
    ("brama_narodow", 7, false),
    ("palac_weiyang", 0, false),
    ("yerkapi", 1, false),
    ("posag_peruna", 2, false),
    ("koloseum", 3, true),
];

/// The wonders of one wonder scene (`None` for any other scene).
fn wonder_scene_items(scene: &str) -> Option<&'static [(&'static str, i32, bool)]> {
    match scene {
        "wonders" => Some(&WONDERS[0..5]),
        "wonders_b" => Some(&WONDERS[5..10]),
        "wonders_c" => Some(&WONDERS[10..15]),
        "wonders_d" => Some(&WONDERS[15..]),
        _ => None,
    }
}

/// Camera distance of the wonder and march scenes relative to [`object_camera`] (whose
/// `OBJECT_ZOOM` frames 3-4 small objects 3 hexes apart).
const WONDER_ZOOM: f64 = 0.7;

/// `n` flat land hexes (meadow / plains) at least 2 apart, nearest the map
/// centre (deterministic), for the wonder scenes.
fn wonder_hexes(full: &fixture::FullMap, n: usize) -> Vec<(i32, i32)> {
    let (w, h) = (
        i32::try_from(full.view.width).unwrap(),
        i32::try_from(full.view.height).unwrap(),
    );
    let mut cand: Vec<(i32, i32)> = Vec::new();
    for r in 2..h - 2 {
        for q in 2..w - 2 {
            let t = full.terrain[usize::try_from(r * w + q).unwrap()];
            if matches!(t, vm::Terrain::Laka | vm::Terrain::Rownina) && q != 11 {
                cand.push((q, r));
            }
        }
    }
    let (cq, cr) = (w / 2, h / 2);
    cand.sort_by_key(|(q, r)| ((q - cq).abs() + (r - cr).abs(), *r, *q));
    let mut out: Vec<(i32, i32)> = Vec::new();
    for c in cand {
        if out
            .iter()
            .all(|o| (o.0 - c.0).abs().max((o.1 - c.1).abs()) >= 2)
        {
            out.push(c);
            if out.len() == n {
                break;
            }
        }
    }
    assert_eq!(out.len(), n, "fixture: {n} flat hexes for wonders");
    out
}

/// Flat land hexes (meadow / plains) at least 2 from the map edge, nearest the
/// map centre first (the candidates of [`flat_hexes`]).
fn flat_candidates(full: &fixture::FullMap) -> Vec<(i32, i32)> {
    let (w, h) = (
        i32::try_from(full.view.width).unwrap(),
        i32::try_from(full.view.height).unwrap(),
    );
    let mut cand: Vec<(i32, i32)> = (2..h - 2)
        .flat_map(|r| (2..w - 2).map(move |q| (q, r)))
        .filter(|&(q, r)| {
            let t = full.terrain[usize::try_from(r * w + q).unwrap()];
            matches!(t, vm::Terrain::Laka | vm::Terrain::Rownina) && q != 11
        })
        .collect();
    let (cq, cr) = (w / 2, h / 2);
    cand.sort_by_key(|(q, r)| ((q - cq).abs() + (r - cr).abs(), *r, *q));
    cand
}

/// `n` hexes of the `small_objects` scene: flat land (meadow / plains),
/// nearest the map centre, whose neighbours are neither hills nor mountains.
/// The camera looks along -z: a tall hex in front (`r + 1`) covers the object,
/// one behind (`r - 1`) swallows the piles that reach over the edge (deposits
/// stand at the -z edge of their hex, `compactDepositAtEdge`).
fn open_hexes(full: &fixture::FullMap, n: usize) -> Vec<(i32, i32)> {
    let w = i32::try_from(full.view.width).unwrap();
    let at = |q: i32, r: i32| full.terrain[usize::try_from(r * w + q).unwrap()];
    let tall = |t: vm::Terrain| matches!(t, vm::Terrain::Gory | vm::Terrain::Wzgorza);
    let mut out: Vec<(i32, i32)> = flat_candidates(full)
        .into_iter()
        .filter(|&(q, r)| NEIGHBOURS.iter().all(|(dq, dr)| !tall(at(q + dq, r + dr))))
        .collect();
    // The one nearest the map centre, then the nearest to it (hex distance),
    // so the close-up camera keeps all of them in the frame.
    let first = *out.first().expect("fixture: an open flat hex");
    out.sort_by_key(|&(q, r)| {
        let (dq, dr) = (q - first.0, r - first.1);
        (dq.abs().max(dr.abs()).max((dq + dr).abs()), r, q)
    });
    out.truncate(n);
    assert_eq!(out.len(), n, "fixture: {n} open flat hexes");
    out
}

/// `WonderRenderer.sync` (`wonderRenderer.ts:71-112`) of `items` on `hexes`
/// (default `ownerColorFn`, all visible) → `wonder_batches`.
fn wonder_scene_batches(
    full: &fixture::FullMap,
    items: &[(&str, i32, bool)],
    hexes: &[(i32, i32)],
) -> Vec<MeshBatch> {
    use civ_renderer::models::wonders::{PlacedWonder, WonderRenderOptions, WonderRenderer};
    let w = i32::try_from(full.view.width).unwrap();
    let grid = (0..full.terrain.len()).map(|i| {
        let i32i = i32::try_from(i).unwrap();
        (
            HexCoord::new(i32i % w, i32i / w),
            civ_renderer::view::convert::terrain(full.terrain[i]),
        )
    });
    let mut r = WonderRenderer::new(grid);
    let placed: Vec<PlacedWonder> = items
        .iter()
        .zip(hexes)
        .map(|(&(id, owner_id, ruin), &(q, r))| PlacedWonder {
            wonder_id: id.to_owned(),
            q,
            r,
            owner_id,
            ruin,
        })
        .collect();
    r.sync(&placed, WonderRenderOptions::default());
    civ_renderer::gpu::wonder_batches(&r)
}

/// Barbarian camps of the `camps` scene (`barbCamps`, `syncCampMeshes`).
const CAMP_COUNT: usize = 2;

/// Improvement layers of the `improvements` scene (`HexExt.ulepszenia`,
/// flat land, so no hill relief / decor hide path is involved; the road is
/// isolated: `computeRoadMask` = 0 on both sides).
const IMPROVEMENTS: [&str; 4] = ["farma", "kamieniolom", "droga", "kopalnia_miedzi"];

/// Deposits of the `resources` scene (`Hex.nakladka`, non-livestock, so the
/// overlay is not suppressed and no implicit livestock layer is added). The
/// horse comes first: the negative test drops the first object, and leaving
/// out the clay alone (a few small piles in one large ROI) stays inside the
/// thresholds (ROI SSIM 0.9018 medium / 0.9195 high, measured in
/// R-CLAUDE-R3D-D1-REFERENCJA-HIGH-LLVMPIPE-20261223); the clay alone is
/// caught by [`SMALL_OBJECTS_SCENE`].
const DEPOSITS: [vm::Nakladka; 3] = [
    vm::Nakladka::ZlozeKonia,
    vm::Nakladka::ZlozeRudy,
    vm::Nakladka::ZlozeGliny,
];

/// The `small_objects` scene (R-CLAUDE-R3D-D1-CLAY-ROI-20261223): deposits
/// whose absence alone the `resources` / `metals` / `animals` scenes do not
/// catch. There the clay clumps fill 3 % of one ROI over the whole deposit
/// (28 of its 36 SSIM windows are bare grass), and the hex of the sheep, the
/// copper and the ore lies behind mountains (0 pixels of the sheep visible).
/// Here: hexes with nothing tall in front ([`open_hexes`]), a closer camera
/// ([`SMALL_ZOOM`]) and one ROI per clump of the projected geometry
/// ([`clump_rois`]).
const SMALL_OBJECTS_SCENE: &str = "small_objects";

/// Objects of the `small_objects` scene; `WEB_COMPARE_DROP_OBJECT=1` leaves
/// out the clay, `WEB_COMPARE_DROP_INDEX=<k>` the k-th one.
const SMALL_OBJECTS: [&str; 4] = ["glina", "miedz", "owce", "ruda"];

/// Camera distance of the `small_objects` scene relative to
/// [`object_camera`]: all four objects are still in the frame (asserted by
/// [`clump_rois`]; at 0.3 they are not).
const SMALL_ZOOM: f64 = 0.4;

/// Number of objects (hexes) of a map-object scene.
fn map_object_count(scene: &str) -> usize {
    match scene {
        "improvements" => IMPROVEMENTS.len(),
        "resources" => DEPOSITS.len(),
        "metals" => METALS.len(),
        "animals" => ANIMALS.len(),
        "hills" => HILL_IMPROVEMENTS.len(),
        SMALL_OBJECTS_SCENE => SMALL_OBJECTS.len(),
        _ => 3,
    }
}

/// Puts the objects of `scene` on `hexes` of `full.hex_state`, leaving out
/// the one with index `drop`.
fn place_map_objects(
    full: &mut fixture::FullMap,
    scene: &str,
    hexes: &[(i32, i32)],
    drop: Option<usize>,
) {
    let w = i32::try_from(full.view.width).unwrap();
    for (k, &(q, r)) in hexes.iter().enumerate() {
        if drop == Some(k) {
            continue;
        }
        let d = &mut full.hex_state[usize::try_from(r * w + q).unwrap()];
        match scene {
            "improvements" => {
                let key = IMPROVEMENTS[k];
                d.ulepszenia = Some(vec![key.to_owned()]);
                d.improvement_key = Some(key.to_owned());
                if key == "droga" {
                    d.ulepszenie = vm::Ulepszenie::Droga;
                } else if key == "farma" {
                    d.ulepszenie = vm::Ulepszenie::Farma;
                }
            }
            "resources" => d.nakladka = DEPOSITS[k],
            "metals" => d.zloze = Some(METALS[k].to_owned()),
            "animals" => d.nakladka = ANIMALS[k],
            "hills" => {
                let key = HILL_IMPROVEMENTS[k];
                d.ulepszenia = Some(vec![key.to_owned()]);
                d.improvement_key = Some(key.to_owned());
                if key == "farma" {
                    d.ulepszenie = vm::Ulepszenie::Farma;
                }
            }
            SMALL_OBJECTS_SCENE => match SMALL_OBJECTS[k] {
                "glina" => d.nakladka = vm::Nakladka::ZlozeGliny,
                "owce" => d.nakladka = vm::Nakladka::ZlozeOwiec,
                "ruda" => d.nakladka = vm::Nakladka::ZlozeRudy,
                metal => d.zloze = Some(metal.to_owned()),
            },
            _ => d.village_present = true,
        }
    }
}

/// Draw batches of the map objects of `full` (`MapObjectsLayer` synced from
/// the full `hexState` under `fog`; all deposits visible, as the web scene with
/// `overlayDepositEra` 1 and non-metal deposits).
fn map_object_scene_batches(
    full: &fixture::FullMap,
    compact: &civ_renderer::session_map::CompactSessionMap,
    fog: &FogSets,
) -> Vec<MeshBatch> {
    map_object_batches_at_era(full, compact, fog, DEPOSIT_ERA)
}

/// [`map_object_scene_batches`] with `overlayDepositEra` = `era`.
fn map_object_batches_at_era(
    full: &fixture::FullMap,
    compact: &civ_renderer::session_map::CompactSessionMap,
    fog: &FogSets,
    era: u32,
) -> Vec<MeshBatch> {
    let mut objects = SessionObjects::new(compact).expect("objects");
    let frame = SessionObjectsFrame {
        hex_state: full.hex_state.clone(),
        units: Vec::new(),
        cities: Vec::new(),
        wonders: Vec::new(),
        me: 0,
        outline_kinds: outline_kinds(),
    };
    // Producer-side inputs (the test plays the producer, D-DTO-1 = A):
    // `visibleZloze(hex, DEPOSIT_ERA)` and `preservesHillRelief(layers)` of
    // the merged layers (`ulepszenia` + `foodLayerFromAnimalDeposit`).
    let w = i32::try_from(full.view.width).unwrap();
    let mut zloze_hidden = std::collections::HashSet::new();
    let mut preserves = std::collections::HashSet::new();
    let mut suppressed = std::collections::HashSet::new();
    for (i, d) in full.hex_state.iter().enumerate() {
        let i = i32::try_from(i).unwrap();
        let key = (i % w, i / w);
        if let Some(z) = d.zloze.as_deref() {
            if !z.is_empty() && !zloze_visible(z, era) {
                zloze_hidden.insert(key);
            }
        }
        let mut layers: Vec<String> = d.ulepszenia.clone().unwrap_or_default();
        let food = match d.nakladka {
            vm::Nakladka::ZlozeBydla => Some("bydlo"),
            vm::Nakladka::ZlozeOwiec => Some("owce"),
            _ => None,
        };
        if let Some(f) = food {
            if !layers.iter().any(|k| k == f) {
                layers.push(f.to_owned());
            }
        }
        if preserves_hill_relief(&layers) {
            preserves.insert(key);
        }
        if layers.iter().any(|k| hides_deposit(k, d)) {
            suppressed.insert(key);
        }
    }
    let ext = civ_renderer::improvements::sync::ExternalInputs {
        show_resource_deposit_overlay: true,
        lama_deposit_visible: true,
        zloze_hidden,
        deposit_overlay_suppressed: suppressed,
        preserves_hill_relief: preserves,
    };
    objects.sync(&frame, &ext, fog).expect("sync");
    map_object_batches(&objects.map_objects)
}

/// Axial neighbours (web `HEX_DIRS` order is irrelevant here: a set).
const NEIGHBOURS: [(i32, i32); 6] = [(1, 0), (1, -1), (0, -1), (-1, 0), (-1, 1), (0, 1)];

/// The `selection` scene: `syncPlayerUnitSelectionOnMap` order (ring,
/// highlight, route; `main.ts:7119-7132`) of `units.ts` (`setSelectionHex`,
/// `setHighlight` = the hex and its 6 neighbours, `setPathRoute` 3 steps
/// east, no turn labels). `drop` leaves the ring out (negative test).
fn selection_scene(
    compact: &civ_renderer::session_map::CompactSessionMap,
    at: (i32, i32),
    drop: bool,
) -> (Vec<MeshBatch>, serde_json::Value) {
    let (q, r) = at;
    let mut objects = SessionObjects::new(compact).expect("objects");
    let highlight: Vec<HexCoord> = std::iter::once((0, 0))
        .chain(NEIGHBOURS)
        .map(|(dq, dr)| HexCoord::new(q + dq, r + dr))
        .collect();
    let route: Vec<HexCoord> = (0..4).map(|k| HexCoord::new(q + k, r)).collect();
    let units = &mut objects.units;
    if !drop {
        units.set_selection_hex(HexCoord::new(q, r), 0);
    }
    units.set_highlight_default(&highlight);
    units.set_path_route(
        &route,
        &PathRouteOptions {
            turn_label: None,
            turn_stops: Vec::new(),
        },
    );
    let json = serde_json::json!({
        "selection": {
            "hex": [q, r],
            "owner": 0,
            "highlight": highlight.iter().map(|h| format!("{},{}", h.q, h.r)).collect::<Vec<_>>(),
            "route": route.iter().map(|h| serde_json::json!({ "q": h.q, "r": h.r })).collect::<Vec<_>>(),
        }
    });
    (unit_overlay_batches(&objects.units), json)
}

/// The `move_range` scene.
const MOVE_RANGE_SCENE: &str = "move_range";
/// Camera distance of `move_range` relative to [`object_camera`].
const MOVE_RANGE_ZOOM: f64 = 0.6;
/// Hex of the selected unit (flat land).
const MOVE_RANGE_START: (i32, i32) = (15, 10);
/// Reachable hexes: flat land, then hills.
const MOVE_RANGE_FLAT: [(i32, i32); 5] = [(14, 10), (16, 10), (13, 11), (14, 11), (15, 11)];
const MOVE_RANGE_HILL: [(i32, i32); 4] = [(15, 8), (16, 8), (15, 9), (16, 9)];
/// Routes from the start to a hex taken by an enemy: on flat land, on a hill.
/// The first runs along one row, where the view depths of the ring and of the
/// route differ by less than the `f32` precision.
const MOVE_RANGE_ROUTES: [[(i32, i32); 3]; 2] = [
    [MOVE_RANGE_START, (16, 10), (17, 10)],
    [MOVE_RANGE_START, (16, 9), (17, 8)],
];

fn move_range_hexes() -> Vec<(i32, i32)> {
    (MOVE_RANGE_FLAT.iter().chain(&MOVE_RANGE_HILL).copied())
        .chain(MOVE_RANGE_ROUTES.map(|r| r[2]))
        .collect()
}

/// The `move_range` scene (R-CLAUDE-R3D-D1-PODSWIETLENIE-ZASIEGU-HIGH-20261224):
/// selection ring, range discs and routes of `units.ts` (`:6524-6684`). The
/// web map has no disc for an attack target: `reachable` leaves enemy hexes
/// out (`units/setup.ts:940`), and an attack order is shown by the route to
/// the enemy hex (`main.ts:31146-31210`), whose destination torus
/// (`DEST_COLOR`) marks the target. Each side draws the second route with a
/// second unit renderer, so both targets are in one frame. One ROI per disc
/// (`reach@q,r`) and per torus (`target@q,r`), from their geometry. On a hill
/// the relief hides the torus completely in the web, so `target@17,8` only
/// checks that the port does not draw it over the relief. Returns the
/// batches of the Rust frame (changed by the negative tests) and `scene.json`.
fn move_range_scene(
    full: &fixture::FullMap,
    compact: &civ_renderer::session_map::CompactSessionMap,
    cam: &WebInitialCamera,
) -> (Vec<MeshBatch>, serde_json::Value) {
    let terrain = |&(q, r): &(i32, i32)| {
        let w = i32::try_from(full.view.width).unwrap();
        full.terrain[usize::try_from(r * w + q).unwrap()]
    };
    let flat = |h| matches!(terrain(h), vm::Terrain::Laka | vm::Terrain::Rownina);
    let hill = |h| terrain(h) == vm::Terrain::Wzgorza;
    assert!(MOVE_RANGE_FLAT.iter().all(flat) && MOVE_RANGE_HILL.iter().all(hill));
    assert!(flat(&MOVE_RANGE_ROUTES[0][2]) && hill(&MOVE_RANGE_ROUTES[1][2]));

    let coord = |&(q, r): &(i32, i32)| HexCoord::new(q, r);
    let reach: Vec<(i32, i32)> =
        (MOVE_RANGE_FLAT.iter().chain(&MOVE_RANGE_HILL).copied()).collect();
    let mut ground = Vec::new();
    let mut routes = Vec::new();
    let mut targets = Vec::new();
    let mut rois = Vec::new();
    for (k, route) in MOVE_RANGE_ROUTES.iter().enumerate() {
        let mut objects = SessionObjects::new(compact).expect("objects");
        let units = &mut objects.units;
        if k == 0 {
            units.set_selection_hex(coord(&MOVE_RANGE_START), 0);
            units.set_highlight_default(&reach.iter().map(coord).collect::<Vec<_>>());
        }
        units.set_path_route(
            &route.iter().map(coord).collect::<Vec<_>>(),
            &PathRouteOptions::default(),
        );
        let mut all = unit_overlay_batches(&objects.units);
        // `setPathRoute` adds the torus last.
        let target = all.pop().expect("route");
        assert!(target.label.starts_with(ROUTE_LABEL));
        for b in all {
            if b.label.starts_with(ROUTE_LABEL) {
                routes.push(b);
            } else {
                ground.push(b);
            }
        }
        targets.push(target);
    }
    let one_box = |b: &MeshBatch| instance_boxes(std::slice::from_ref(b), cam)[0];
    let discs: Vec<&MeshBatch> = (ground.iter())
        .filter(|b| b.label.starts_with(HIGHLIGHT_LABEL))
        .collect();
    assert_eq!(discs.len(), reach.len(), "one disc per hex, in order");
    for ((q, r), b) in reach.iter().zip(discs) {
        rois.push(roi_json(&format!("reach@{q},{r}"), one_box(b)));
    }
    for (route, b) in MOVE_RANGE_ROUTES.iter().zip(&targets) {
        let (q, r) = route[2];
        rois.push(roi_json(&format!("target@{q},{r}"), one_box(b)));
    }
    let json = serde_json::json!({
        "moveRange": {
            "hex": [MOVE_RANGE_START.0, MOVE_RANGE_START.1],
            "owner": 0,
            "highlight": hex_strings(&reach),
            "routes": MOVE_RANGE_ROUTES
                .map(|r| r.map(|(q, r)| serde_json::json!({ "q": q, "r": r }))),
        },
        "roi": rois,
    });

    match std::env::var("WEB_COMPARE_DROP_LABEL").as_deref() {
        Ok(HIGHLIGHT_LABEL) => ground.retain(|b| !b.label.starts_with(HIGHLIGHT_LABEL)),
        Ok("target") => targets.clear(),
        Ok(other) => panic!("WEB_COMPARE_DROP_LABEL={other}: highlight or target here"),
        Err(_) => {}
    }
    if std::env::var_os("WEB_COMPARE_WRONG_COLOR").is_some() {
        let mut disc: Vec<_> = (ground.iter_mut())
            .filter(|b| b.label.starts_with(HIGHLIGHT_LABEL))
            .collect();
        let (blue, orange) = (disc[0].colors.clone(), targets[0].colors.clone());
        assert_ne!(blue, orange);
        for b in &mut disc {
            b.colors.clone_from(&orange);
        }
        for b in &mut targets {
            b.colors.clone_from(&blue);
        }
    }
    // The order the web adds them: ring, discs, then tube, dots, torus of each
    // route.
    let mut out = ground;
    let per_route = routes.len() / MOVE_RANGE_ROUTES.len();
    let mut targets = targets.into_iter();
    for (k, b) in routes.into_iter().enumerate() {
        out.push(b);
        if (k + 1) % per_route == 0 {
            out.extend(targets.next());
        }
    }
    (out, json)
}

/// Hexes the `rivers` camera aims at: the lower course of the first river of
/// `fixture::river_map` (column `w / 3`) down to the last land row, so that the
/// frame holds the land ribbon and the mouth. From the start camera a land
/// ribbon is < 1 px wide and its `polygonOffset 2/2` sinks it into the hex
/// tops: there the web shows only the mouths (117 px in high).
fn river_hexes(w: u32, h: u32) -> Vec<(i32, i32)> {
    let (q, h) = (i32::try_from(w / 3).unwrap(), i32::try_from(h).unwrap());
    (h - 7..h - 2).map(|r| (q, r)).collect()
}

/// ROIs of the `rivers` scene from the projected ribbon geometry: one per
/// river hex of a land ribbon (the quads whose points belong to that hex,
/// `pointHex`) and one per river mouth (every coastal mesh with the same
/// `hexKeys`: funnel, water, delta). Every box that lies wholly in the frame
/// is measured; none is picked by hand.
fn river_rois(
    ribbons: &RiverRibbons,
    rivers: &[MeshBatch],
    cam: &WebInitialCamera,
) -> serde_json::Value {
    assert_eq!(ribbons.entries.len(), rivers.len(), "fog off: all ribbons");
    let mut parts: Vec<(String, Vec<[f32; 3]>)> = Vec::new();
    let mut add = |label: String, v: &mut dyn Iterator<Item = [f32; 3]>| {
        if let Some(p) = parts.iter_mut().find(|p| p.0 == label) {
            p.1.extend(v);
        } else {
            parts.push((label, v.collect()));
        }
    };
    for (e, b) in ribbons.entries.iter().zip(rivers) {
        let verts: Vec<[f32; 3]> = b
            .positions
            .as_chunks::<3>()
            .0
            .iter()
            .map(|p| [p[0], p[1], p[2]])
            .collect();
        if let Some(points) = &e.point_hex {
            // Two vertices per ribbon point; quad `k` joins points k and k+1.
            assert_eq!(verts.len(), 2 * points.len(), "ribbon points");
            for (k, hex) in points.iter().enumerate().take(points.len() - 1) {
                add(
                    format!("river@{hex}"),
                    &mut verts[2 * k..2 * k + 4].iter().copied(),
                );
            }
        } else {
            let hex = e.hex_keys.iter().next().expect("mouth hex");
            add(format!("mouth@{hex}"), &mut verts.iter().copied());
        }
    }
    let (fw, fh) = (f64::from(FRAME_W), f64::from(FRAME_H));
    let mut rois = Vec::new();
    for (label, verts) in &parts {
        let mut bb = [f64::MAX, f64::MAX, f64::MIN, f64::MIN];
        let mut inside = true;
        for v in verts {
            let p = Vec3::new(v[0].into(), v[1].into(), v[2].into());
            match project_to_pixel(p, cam, FRAME_W, FRAME_H) {
                Some([x, y]) if (0.0..=fw).contains(&x) && (0.0..=fh).contains(&y) => {
                    bb = [bb[0].min(x), bb[1].min(y), bb[2].max(x), bb[3].max(y)];
                }
                _ => inside = false,
            }
        }
        if inside {
            rois.push(roi_json(label, bb));
        }
    }
    let kinds = |k: &str| {
        rois.iter()
            .filter(|r| r["label"].as_str().is_some_and(|l| l.starts_with(k)))
            .count()
    };
    assert!(kinds("river@") >= 5 && kinds("mouth@") >= 1, "{rois:?}");
    serde_json::Value::Array(rois)
}

/// Transparent objects over the river (`WEB_COMPARE_RIVER_OVERLAY=1`): the
/// ring, highlight and route of `selection` on a river hex, units with stat plates on the river
/// hexes and the territory borders; the batches and the `scene.json` entries.
fn river_overlay(
    full: &fixture::FullMap,
    compact: &civ_renderer::session_map::CompactSessionMap,
    cam: &WebInitialCamera,
) -> (Vec<MeshBatch>, serde_json::Map<String, serde_json::Value>) {
    let at = river_hexes(full.view.width, full.view.height);
    let (mut batches, selection) = selection_scene(compact, at[2], false);
    let (borders, territory) = border_scene(full, cam);
    batches.extend(borders);
    let mut frame = SessionObjectsFrame {
        hex_state: full.hex_state.clone(),
        units: Vec::new(),
        cities: Vec::new(),
        wonders: Vec::new(),
        me: 0,
        outline_kinds: outline_kinds(),
    };
    let mut web = Vec::new();
    for (u, &(q, r)) in UNITS.iter().zip(&at) {
        let &(id, owner, left, max, type_id, category) = u;
        frame.units.push(unit_dto(u, q, r));
        web.push(serde_json::json!({
            "id": id.to_string(), "ownerId": owner, "typeId": type_id,
            "category": category, "q": q, "r": r, "ruch": max, "ruchLeft": left, "hp": 10
        }));
    }
    let ext = civ_renderer::improvements::sync::ExternalInputs {
        show_resource_deposit_overlay: true,
        lama_deposit_visible: true,
        zloze_hidden: std::collections::HashSet::new(),
        deposit_overlay_suppressed: std::collections::HashSet::new(),
        preserves_hill_relief: std::collections::HashSet::new(),
    };
    let fog = session_fog_sets(compact, false).expect("fog off");
    let mut objects = SessionObjects::new(compact).expect("objects");
    objects.sync(&frame, &ext, &fog).expect("sync");
    batches.extend(unit_batches(&objects.units));
    batches.extend(unit_plate_batches(&objects.units));
    let mut json = serde_json::Map::new();
    json.insert("units".into(), web.into());
    json.insert("selection".into(), selection["selection"].clone());
    json.insert("territory".into(), territory["territory"].clone());
    (batches, json)
}

/// Negative tests that leave out, move or replace objects of the Rust frame
/// only. They set `webOnlyAllowed` in `scene.json`: `checkDrawOrder` of
/// `entry.ts` then does not fail on a web object without a Rust counterpart, so
/// that the ROIs decide. In any other run such an object is an error.
/// `WEB_COMPARE_WRONG_COLOR`, `_WRONG_RELATION`, `_WRONG_FACING` and
/// `_WRONG_SIGNS` are not listed: they keep the renderOrder and sort point of
/// every object, so the order is checked there in full. Nor is
/// `WEB_COMPARE_DROP_INDEX`: map objects are opaque, so none of them is in
/// `drawOrder` (`webOnly` 0 for every index of every map-object scene).
const CHANGED_OBJECTS_ENV: [&str; 9] = [
    "WEB_COMPARE_NO_RIVERS",
    "WEB_COMPARE_DROP_OBJECT",
    "WEB_COMPARE_DROP_LABEL",
    "WEB_COMPARE_LABEL_SCALE",
    "WEB_COMPARE_WRONG_CLOUDS",
    "WEB_COMPARE_REVOLT",
    terrain_kinds::ENV,
    "WEB_COMPARE_REVEAL",
    "WEB_COMPARE_NO_DIM",
];

/// `drawOrder` of `scene.json`: the river meshes and every transparent object
/// of the Rust frame in the order the renderer draws them
/// (`gpu::draw::draw_order`), as `[renderOrder, x, y, z, label]` with the world
/// sort point of three r169 (`projectObject`: bounding sphere centre, sprite:
/// origin); one entry per instance. `checkDrawOrder` of `entry.ts` compares it
/// with the render lists of the web renderer.
fn draw_order_json(
    batches: &[MeshBatch],
    cam: &impl DrawCamera,
    (w, h): (u32, u32),
) -> serde_json::Value {
    let (world, projection) = cam.view_matrices(w, h);
    let mut out = Vec::new();
    for i in draw_order(batches, &sort_view_proj(&world, &projection)) {
        let b = &batches[i];
        if !b.material.transparent && !b.label.starts_with(RIVER_LABEL) {
            continue;
        }
        let c = b.sort_center.unwrap_or([0.0; 3]);
        for m in &b.matrices {
            let at = |r: usize| {
                f64::from(m[r]) * c[0]
                    + f64::from(m[4 + r]) * c[1]
                    + f64::from(m[8 + r]) * c[2]
                    + f64::from(m[12 + r])
            };
            out.push(serde_json::json!([
                b.render_order,
                at(0),
                at(1),
                at(2),
                b.label
            ]));
        }
    }
    serde_json::Value::Array(out)
}

/// The scene map of the overlay scenes (`map.hexes[*].terenBazowy` + seed).
fn scene_overlay_map(full: &fixture::FullMap) -> OverlayMap {
    OverlayMap {
        hexes: full
            .view
            .hexes
            .iter()
            .map(|h| ((h.coord.q, h.coord.r), view_terrain(h.teren_bazowy)))
            .collect(),
        seed: Some(full.view.seed),
    }
}

/// The draw list of the map window for `overlays`: `map_overlay_batches`, then
/// the billboards of `map_overlay_sprites` for the scene camera.
fn overlay_batches(overlays: &MapOverlays<'_>, cam: &WebInitialCamera) -> Vec<MeshBatch> {
    let mut out = map_overlay_batches(overlays);
    let sprites = map_overlay_sprites(overlays, &mut std::collections::HashMap::new())
        .expect("overlay canvases");
    out.extend(
        sprites
            .iter()
            .map(|s| s.batch_for_camera_world(&cam.world())),
    );
    out
}

/// A hex and its 6 neighbours that lie on `map`.
fn hex_with_ring(map: &OverlayMap, (q, r): (i32, i32)) -> Vec<(i32, i32)> {
    std::iter::once((0, 0))
        .chain(NEIGHBOURS)
        .map(|(dq, dr)| (q + dq, r + dr))
        .filter(|k| map.hexes.contains_key(k))
        .collect()
}

fn hex_strings(keys: &[(i32, i32)]) -> Vec<String> {
    keys.iter().map(|(q, r)| format!("{q},{r}")).collect()
}

/// The `culture_religion_range` scene (R-CLAUDE-R3D-SCENA-STREFY-20261223):
/// `refreshRangeOverlays` (`main.ts:15625-15647`) with a culture range
/// around the first focus hex (`CULTURE_RANGE_STYLE`, `rangeOverlay.ts:438`)
/// and a religion range around the second (`RELIGION_RANGE_STYLE`, `:446`),
/// each the hex and its ring. One ROI per hex (prism box). `drop` leaves
/// the culture group out (negative test).
fn culture_religion_scene(
    full: &fixture::FullMap,
    centres: &[(i32, i32)],
    cam: &WebInitialCamera,
    drop: bool,
) -> (Vec<MeshBatch>, serde_json::Value) {
    let map = scene_overlay_map(full);
    let culture = hex_with_ring(&map, centres[0]);
    let religion: Vec<(i32, i32)> = hex_with_ring(&map, centres[1])
        .into_iter()
        .filter(|k| !culture.contains(k))
        .collect();
    let c = build_range_overlay_group_game(&map, &HexKeySet::new(&culture), &CULTURE_RANGE_STYLE);
    let r = build_range_overlay_group_game(&map, &HexKeySet::new(&religion), &RELIGION_RANGE_STYLE);
    let batches = map_overlay_batches(&MapOverlays {
        culture_range: (!drop).then_some(&c),
        religion_range: Some(&r),
        ..MapOverlays::default()
    });
    let mut rois: Vec<serde_json::Value> = culture
        .iter()
        .map(|&(q, r)| roi_json(&format!("culture@{q},{r}"), hex_box((q, r), cam)))
        .collect();
    rois.extend(
        religion
            .iter()
            .map(|&(q, r)| roi_json(&format!("religion@{q},{r}"), hex_box((q, r), cam))),
    );
    let json = serde_json::json!({
        "ranges": { "culture": hex_strings(&culture), "religion": hex_strings(&religion) },
        "roi": rois,
    });
    (batches, json)
}

/// City range of the `city_okolica` scene (`params.range`).
const OKOLICA_RANGE: i32 = 2;

/// Yields of the `city_okolica` scene (`yieldOf`): food 2, production 1 on
/// even `q`, trade 1 on even `r` (1–3 label rows; also in `scene.json`).
fn okolica_yield(q: i32, r: i32) -> TileYield {
    TileYield {
        zywnosc: Some(2.0),
        praca: Some(if q.rem_euclid(2) == 0 { 1.0 } else { 0.0 }),
        handel: Some(if r.rem_euclid(2) == 0 { 1.0 } else { 0.0 }),
    }
}

/// The worked hexes (`workedKeys`) of the `city_okolica` scene: two
/// neighbours of the city.
fn okolica_worked((q, r): (i32, i32)) -> Vec<(i32, i32)> {
    vec![(q + 1, r), (q - 1, r + 1)]
}

/// The `city_okolica` scene: `buildCityOkolicaOverlayGroup`
/// (`cityOkolicaOverlay.ts:252-307`) for a player city at `city` (range,
/// centre and worked tints, yield labels with the 👤 badge). One ROI per
/// hex of the range (prism box; the labels sit on their hexes). `drop`
/// leaves the whole overlay out (negative test).
fn okolica_scene(
    full: &fixture::FullMap,
    city: (i32, i32),
    cam: &WebInitialCamera,
    drop: bool,
) -> (Vec<MeshBatch>, serde_json::Value) {
    let omap = OkolicaMap {
        map: scene_overlay_map(full),
        covering_improvement: std::collections::HashSet::new(),
    };
    let worked = okolica_worked(city);
    let worked_set = HexKeySet::new(&worked);
    let params = CityOkolicaOverlayParams {
        city_q: city.0,
        city_r: city.1,
        range: f64::from(OKOLICA_RANGE),
        worked_keys: &worked_set,
        yield_of: &okolica_yield,
        show_yields: None,
        owner_id: Some(0.0),
    };
    let overlay = build_city_okolica_overlay(&omap, &params).expect("okolica overlay");
    let range_keys: Vec<(i32, i32)> =
        collect_range_keys(&omap.map, city.0, city.1, f64::from(OKOLICA_RANGE))
            .iter()
            .collect();
    let mut batches = Vec::new();
    if !drop {
        batches = overlay_batches(
            &MapOverlays {
                okolica: Some(&overlay),
                ..MapOverlays::default()
            },
            cam,
        );
    }
    let yields: serde_json::Map<String, serde_json::Value> = range_keys
        .iter()
        .map(|&(q, r)| {
            let y = okolica_yield(q, r);
            (
                format!("{q},{r}"),
                serde_json::json!([y.zywnosc, y.praca, y.handel]),
            )
        })
        .collect();
    let rois: Vec<serde_json::Value> = range_keys
        .iter()
        .map(|&(q, r)| roi_json(&format!("okolica@{q},{r}"), hex_box((q, r), cam)))
        .collect();
    let json = serde_json::json!({
        "okolica": {
            "city": [city.0, city.1],
            "range": OKOLICA_RANGE,
            "worked": hex_strings(&worked),
            "yields": yields,
            "ownerId": 0,
        },
        "roi": rois,
    });
    (batches, json)
}

/// Worked fields of the `worker_fields` scene: `(hex offset, ownerId)`,
/// the player (0, extra ring) first, then two rivals.
const WORKER_FIELDS: [((i32, i32), u32); 4] = [((0, 0), 0), ((1, 0), 0), ((0, 1), 1), ((-1, 1), 2)];

/// The `worker_fields` scene: `buildWorkerFieldOverlayGroup`
/// (`workerFieldOverlay.ts:130-156`, palette `:22-31`) for
/// [`WORKER_FIELDS`] around `at`, `playerOwnerId` 0. One ROI per icon (its
/// sprite box). `drop` leaves the first icon out (negative test).
fn worker_scene(
    full: &fixture::FullMap,
    at: (i32, i32),
    cam: &WebInitialCamera,
    drop: bool,
) -> (Vec<MeshBatch>, serde_json::Value) {
    let map = scene_overlay_map(full);
    let worked: Vec<((i32, i32), f64)> = WORKER_FIELDS
        .iter()
        .map(|&((dq, dr), o)| ((at.0 + dq, at.1 + dr), f64::from(o)))
        .collect();
    let overlay = build_worker_field_overlay(&map, &worked, 0.0);
    assert_eq!(overlay.sprites.len(), worked.len(), "one icon per field");
    let mut all = overlay_batches(
        &MapOverlays {
            worker_fields: Some(&overlay),
            ..MapOverlays::default()
        },
        cam,
    );
    assert_eq!(all.len(), worked.len(), "one sprite per icon");
    let boxes: Vec<(String, [f64; 4])> = worked
        .iter()
        .zip(&all)
        .map(|(&((q, r), _), b)| {
            assert_eq!(b.label, format!("worker:{q},{r}"));
            let bb = instance_boxes(std::slice::from_ref(b), cam);
            (format!("worker@{q},{r}"), bb[0])
        })
        .collect();
    let batches = if drop { all.split_off(1) } else { all };
    let json = serde_json::json!({
        "workers": worked.iter().map(|&(k, o)| serde_json::json!({ "hex": format!("{},{}", k.0, k.1), "ownerId": o })).collect::<Vec<_>>(),
        "roi": boxes.iter().map(|(l, b)| roi_json(l, *b)).collect::<Vec<_>>(),
    });
    (batches, json)
}

/// `(from, to, medium)`.
type TradeRoute = ((i32, i32), (i32, i32), vm::TradeMedium);

/// Routes of the `trade_routes` scene (`{from, to, medium}`): a land route over
/// the plains and a sea route between two coast hexes across the sea.
const TRADE_ROUTES: [TradeRoute; 2] = [
    ((9, 10), (13, 10), vm::TradeMedium::Lad),
    ((5, 7), (8, 11), vm::TradeMedium::Morze),
];
/// ROIs per route: the arc is a 1 px line, so its whole box would be mostly
/// bare ground; 28 segments in boxes of 4.
const TRADE_ROI_SEGMENTS: usize = 4;
/// Territory (one owner) under the ends of both routes: the border bands
/// (`renderOrder` 6) cross the arcs (7), so the draw order is compared there.
const TRADE_TERRITORY: [(i32, i32); 4] = [(8, 10), (9, 10), (8, 11), (9, 11)];

/// The `trade_routes` scene (R-CLAUDE-R3D-D1-OKNO-NAKLADKI-20261224):
/// `refreshTradeRoutesOverlay` (`main.ts:15379-15397`, `tradeRoutesOverlay.ts`)
/// from the DTO routes, over a territory border. [`TRADE_ROI_SEGMENTS`] ROIs along
/// every arc. `drop` leaves that route alone out (negative test).
fn trade_scene(
    full: &fixture::FullMap,
    cam: &WebInitialCamera,
    drop: Option<usize>,
) -> (Vec<MeshBatch>, serde_json::Value) {
    let map = scene_overlay_map(full);
    let hex = |(q, r): (i32, i32)| vm::HexCoord::new(q, r);
    let world = |(q, r)| axial_to_world(HexCoord::new(q, r), HEX_R);
    for (from, to, medium) in TRADE_ROUTES {
        let (a, b) = (world(from), world(to));
        for k in 0..=20 {
            let t = f64::from(k) / 20.0;
            let p = (a.0 + (b.0 - a.0) * t, a.1 + (b.1 - a.1) * t);
            let dist = |h: (i32, i32)| (world(h).0 - p.0).hypot(world(h).1 - p.1);
            let (&at, &terrain) = map
                .hexes
                .iter()
                .min_by(|x, y| dist(*x.0).total_cmp(&dist(*y.0)))
                .expect("map hex");
            let sea = matches!(terrain, Terrain::Morze | Terrain::PlytkieMorze);
            // The first and last hex step may still cross coast hexes.
            let open = (0.3..=0.7).contains(&t);
            let want = medium == vm::TradeMedium::Morze;
            assert!(
                sea == want || (want && !open),
                "fixture: {medium:?} route over {at:?}"
            );
        }
    }
    let routes = TRADE_ROUTES.map(|(from, to, medium)| vm::TradeRouteDto {
        from: hex(from),
        to: hex(to),
        medium,
    });
    let group = trade_routes_group(&map, &routes, &MapUiState::WEB_INITIAL).expect("routes");
    let mut arcs = map_overlay_batches(&MapOverlays {
        trade_routes: Some(&group),
        ..MapOverlays::default()
    });
    assert_eq!(arcs.len(), routes.len(), "one line per route");
    let rois: Vec<serde_json::Value> = arcs
        .iter()
        .zip(&routes)
        .enumerate()
        .flat_map(|(i, (b, r))| {
            assert_eq!(b.label, format!("{TRADE_ROUTE_LABEL}@{i}"));
            assert_eq!(b.positions.len(), 29 * 3, "ARC_SEGMENTS + 1 points");
            (0..28).step_by(TRADE_ROI_SEGMENTS).map(move |k| {
                let part = MeshBatch {
                    positions: b.positions[k * 3..(k + TRADE_ROI_SEGMENTS + 1) * 3].to_vec(),
                    ..b.clone()
                };
                let bb = instance_boxes(std::slice::from_ref(&part), cam);
                let name = medium_str(r.medium);
                roi_json(&format!("route_{name}#{}", k / TRADE_ROI_SEGMENTS), bb[0])
            })
        })
        .collect();
    let civ = |_| BORDER_OWN_COLOR;
    let border = build_territory_border_group(
        &map,
        &[(0, HexKeySet::new(&TRADE_TERRITORY))],
        &civ,
        TerritoryBorderParams {
            band_width: Some(TERRITORY_BORDER_BAND_WIDTH),
            opacity: Some(TERRITORY_BORDER_OPACITY),
            relation_band_width: None,
        },
        Some(&civ),
    );
    let mut batches = overlay_group_batches(&border, TERRITORY_LABEL);
    if let Some(k) = drop {
        arcs.remove(k);
    }
    batches.extend(arcs);
    let json = serde_json::json!({
        "tradeRoutes": TRADE_ROUTES.iter().map(|(from, to, medium)| serde_json::json!({
            "fromQ": from.0, "fromR": from.1, "toQ": to.0, "toR": to.1,
            "medium": medium_str(*medium),
        })).collect::<Vec<_>>(),
        "territory": {
            "byOwner": [{ "ownerId": 0, "hexes": hex_strings(&TRADE_TERRITORY) }],
            "civColor": [BORDER_OWN_COLOR],
            "relationColor": [BORDER_OWN_COLOR],
        },
        "roi": rois,
    });
    (batches, json)
}

/// `TradeRouteOverlayInput.medium`.
const fn medium_str(m: vm::TradeMedium) -> &'static str {
    match m {
        vm::TradeMedium::Lad => "lad",
        vm::TradeMedium::Morze => "morze",
    }
}

/// Land hexes next to water (coast), scanned from the map centre outwards,
/// `n` of them 3 hexes apart (the `coast` scene).
fn coast_hexes(full: &fixture::FullMap, n: usize) -> Vec<(i32, i32)> {
    let (w, h) = (
        i32::try_from(full.view.width).unwrap(),
        i32::try_from(full.view.height).unwrap(),
    );
    let at = |q: i32, r: i32| full.terrain[usize::try_from(r * w + q).unwrap()];
    let water = |t: vm::Terrain| matches!(t, vm::Terrain::Morze | vm::Terrain::PlytkieMorze);
    let mut cand: Vec<(i32, i32)> = Vec::new();
    for r in 2..h - 2 {
        for q in 2..w - 2 {
            if !water(at(q, r)) && NEIGHBOURS.iter().any(|(dq, dr)| water(at(q + dq, r + dr))) {
                cand.push((q, r));
            }
        }
    }
    let (cq, cr) = (w / 2, h / 2);
    cand.sort_by_key(|(q, r)| ((q - cq).abs() + (r - cr).abs(), *r, *q));
    let mut out: Vec<(i32, i32)> = Vec::new();
    for c in cand {
        if out
            .iter()
            .all(|o| (o.0 - c.0).abs().max((o.1 - c.1).abs()) >= 3)
        {
            out.push(c);
            if out.len() == n {
                break;
            }
        }
    }
    assert_eq!(out.len(), n, "fixture: {n} coast hexes");
    out
}

/// Shallow-water (`PlytkieMorze`) hexes with both a deep-sea (`Morze`) and
/// a dry-land neighbour, scanned from the map centre outwards, `n` of them 3
/// hexes apart (the `shore` scene, R-CLAUDE-R3D-WYBRZEZE-PIANA-20261223:
/// pool + sea-edge strips of `collectRobloxCoastWaterInst` and the land sand
/// strip of `collectRobloxLandCoastSandInst`, `mapRenderStyle.ts:1524-1654`),
/// picked around the one nearest to the centre.
fn shore_hexes(full: &fixture::FullMap, n: usize) -> Vec<(i32, i32)> {
    let (w, h) = (
        i32::try_from(full.view.width).unwrap(),
        i32::try_from(full.view.height).unwrap(),
    );
    let at = |q: i32, r: i32| full.terrain[usize::try_from(r * w + q).unwrap()];
    let land = |t: vm::Terrain| !matches!(t, vm::Terrain::Morze | vm::Terrain::PlytkieMorze);
    let mut cand: Vec<(i32, i32)> = Vec::new();
    for r in 1..h - 1 {
        for q in 1..w - 1 {
            let nb = |f: &dyn Fn(vm::Terrain) -> bool| {
                NEIGHBOURS.iter().any(|(dq, dr)| f(at(q + dq, r + dr)))
            };
            if at(q, r) == vm::Terrain::PlytkieMorze
                && nb(&|t| t == vm::Terrain::Morze)
                && nb(&land)
            {
                cand.push((q, r));
            }
        }
    }
    let (cq, cr) = (w / 2, h / 2);
    cand.sort_by_key(|(q, r)| ((q - cq).abs() + (r - cr).abs(), *r, *q));
    // Keep the picks together (one close-up camera): nearest to the first.
    let (aq, ar) = *cand.first().expect("fixture: a shore hex");
    cand.sort_by_key(|(q, r)| ((q - aq).abs() + (r - ar).abs(), *r, *q));
    let mut out: Vec<(i32, i32)> = Vec::new();
    for c in cand {
        if out
            .iter()
            .all(|o| (o.0 - c.0).abs().max((o.1 - c.1).abs()) >= 3)
        {
            out.push(c);
            if out.len() == n {
                break;
            }
        }
    }
    assert_eq!(out.len(), n, "fixture: {n} shore hexes");
    out
}

/// `full` with the hex `(q, r)` turned into deep sea (negative test of the
/// `coast` scene: the Rust frame only).
fn flood_hex(full: &fixture::FullMap, (q, r): (i32, i32)) -> fixture::FullMap {
    let mut out = fixture::full_map(full.view.width, full.view.height);
    let i = usize::try_from(r * i32::try_from(full.view.width).unwrap() + q).unwrap();
    out.terrain[i] = vm::Terrain::Morze;
    out.view.hexes[i].teren_bazowy = vm::Terrain::Morze;
    out.view.hexes[i].rzeka_krawedzie.clear();
    out.hex_state[i].terraces = false;
    out
}

/// One ROI per instance of the coast layer `kind` whose screen box has its
/// centre in the frame (`<layer>@q,r`): the projected instance geometry,
/// padded and clamped as every other ROI. `map` is the scene map, never the
/// mutated Rust one.
fn coast_layer_rois(
    map: &civ_renderer::session_map::CompactSessionMap,
    kind: CoastLayerKind,
    cam: &WebInitialCamera,
) -> Vec<serde_json::Value> {
    let terrain = build_session_terrain(map, MapDetailQuality::High).expect("compact map");
    let name = kind.web_name();
    let batch = session_map_batches(&terrain)
        .0
        .into_iter()
        .find(|b| b.label == format!("coast:{name}"))
        .expect("coast layer drawn");
    let layer = terrain.scene.coast.iter().find(|(k, _)| *k == kind);
    let hexes = &layer.expect("coast layer").1.hexes;
    assert_eq!(hexes.len(), batch.matrices.len());
    let (fw, fh) = (f64::from(FRAME_W), f64::from(FRAME_H));
    let mut out = Vec::new();
    for (h, m) in hexes.iter().zip(&batch.matrices) {
        let one = MeshBatch {
            matrices: vec![*m],
            ..batch.clone()
        };
        if let Some(b) = instance_boxes(&[one], cam).first() {
            let (cx, cy) = (f64::midpoint(b[0], b[2]), f64::midpoint(b[1], b[3]));
            if (0.0..fw).contains(&cx) && (0.0..fh).contains(&cy) {
                out.push(roi_json(&format!("{name}@{},{}", h.q, h.r), *b));
            }
        }
    }
    assert!(!out.is_empty(), "{name}: an instance in the frame");
    out
}

/// Leaves the coast layer `name` (`CoastLayerKind::web_name`) out of the
/// Rust frame (`WEB_COMPARE_DROP_COAST`). An unknown or absent layer is an
/// error, so the negative test never measures an unchanged frame.
fn drop_coast_layer(coast: &mut Vec<(CoastLayerKind, InstanceLayer)>, name: &str) {
    let at = coast
        .iter()
        .position(|(k, _)| k.web_name() == name)
        .unwrap_or_else(|| panic!("WEB_COMPARE_DROP_COAST={name}: no such coast layer here"));
    let (_, layer) = coast.remove(at);
    report(&format!(
        "WEB COMPARE: negative test, coast layer {name} ({} instances) left out of the Rust frame",
        layer.hexes.len()
    ));
}

/// Box `[x0, y0, x1, y1]` of a hex prism (6 corners at the floor and at
/// `HEX_ROI_TOP`) plus its rim (`HEX_ROI_SCALE` × `HEX_R`).
const HEX_ROI_SCALE: f64 = 1.25;
const HEX_ROI_TOP: f64 = 0.6;
fn hex_box((q, r): (i32, i32), cam: &WebInitialCamera) -> [f64; 4] {
    let (cx, cz) = axial_to_world(HexCoord::new(q, r), HEX_R);
    let mut bb = [f64::MAX, f64::MAX, f64::MIN, f64::MIN];
    for k in 0..6 {
        let a = std::f64::consts::FRAC_PI_3 * f64::from(k);
        for y in [0.0, HEX_ROI_TOP] {
            let p = Vec3::new(
                cx + a.cos() * HEX_R * HEX_ROI_SCALE,
                y,
                cz + a.sin() * HEX_R * HEX_ROI_SCALE,
            );
            let [px, py] = project_to_pixel(p, cam, FRAME_W, FRAME_H).expect("hex in frame");
            bb = [bb[0].min(px), bb[1].min(py), bb[2].max(px), bb[3].max(py)];
        }
    }
    bb
}

/// Hexes of the `fog_edge` scene around the corner `(w/3, h/2)` where the
/// fixture fog (`q < w/3` visible, else `r < h/2` explored, else unknown)
/// puts the three states together: pairs across the visible | explored,
/// explored | unknown and visible | unknown edges.
fn fog_edge_hexes(w: u32, h: u32) -> Vec<(i32, i32)> {
    let (q, r) = (i32::try_from(w / 3).unwrap(), i32::try_from(h / 2).unwrap());
    vec![
        (q - 1, r - 2),
        (q, r - 2),
        (q + 1, r - 1),
        (q + 1, r),
        (q - 1, r + 1),
        (q, r + 1),
    ]
}

/// One ROI per edge band of [`fog_edge_hexes`]: the union of the prism
/// boxes of the two hexes across the edge.
fn fog_edge_rois(hexes: &[(i32, i32)], cam: &WebInitialCamera) -> serde_json::Value {
    let labels = [
        "edge_visible_explored",
        "edge_explored_unknown",
        "edge_visible_unknown",
    ];
    serde_json::Value::Array(
        hexes
            .as_chunks::<2>()
            .0
            .iter()
            .zip(labels)
            .map(|(pair, label)| {
                let a = hex_box(pair[0], cam);
                let b = hex_box(pair[1], cam);
                roi_json(
                    label,
                    [
                        a[0].min(b[0]),
                        a[1].min(b[1]),
                        a[2].max(b[2]),
                        a[3].max(b[3]),
                    ],
                )
            })
            .collect(),
    )
}

/// A ROI rectangle from a screen box: padded by `ROI_PAD`, at least
/// `ROI_MIN` wide, clamped to the frame (as [`object_rois`]).
fn roi_json(label: &str, b: [f64; 4]) -> serde_json::Value {
    let (fw, fh) = (f64::from(FRAME_W), f64::from(FRAME_H));
    let grow = |lo: f64, hi: f64, max: f64| {
        let (mut lo, mut hi) = ((lo - ROI_PAD).floor(), (hi + ROI_PAD).ceil());
        if hi - lo < ROI_MIN {
            let c = (lo + hi) / 2.0;
            lo = (c - ROI_MIN / 2.0).floor();
            hi = lo + ROI_MIN;
        }
        (lo.max(0.0), hi.min(max))
    };
    let (x0, x1) = grow(b[0], b[2], fw);
    let (y0, y1) = grow(b[1], b[3], fh);
    serde_json::json!({ "label": label, "x": x0, "y": y0, "w": x1 - x0, "h": y1 - y0 })
}

/// Union of the instance boxes of the batches of `label` (`scene_batches`
/// names them `<label>#<node>`).
fn label_box(batches: &[MeshBatch], label: &str, cam: &WebInitialCamera) -> [f64; 4] {
    let prefix = format!("{label}#");
    let own: Vec<MeshBatch> = batches
        .iter()
        .filter(|b| b.label.starts_with(&prefix))
        .cloned()
        .collect();
    let bb = instance_boxes(&own, cam).into_iter().fold(
        [f64::MAX, f64::MAX, f64::MIN, f64::MIN],
        |o, b| {
            [
                o[0].min(b[0]),
                o[1].min(b[1]),
                o[2].max(b[2]),
                o[3].max(b[3]),
            ]
        },
    );
    assert!(bb[0] <= bb[2], "{label} drawn");
    bb
}

/// Quality preset `(renderQuality, mapDetailQuality)` of the cloud scenes
/// per preset (`clouds_low`, `clouds_medium`; `clouds` keeps the default
/// `mapDetailQuality: 'high'` and `WEB_COMPARE_QUALITY`).
fn cloud_scene_preset(scene: &str) -> Option<(QualityTier, MapDetailQuality)> {
    match scene {
        "clouds_low" => Some((QualityTier::Low, MapDetailQuality::Low)),
        "clouds_medium" => Some((QualityTier::Medium, MapDetailQuality::Medium)),
        _ => None,
    }
}

/// `(renderQuality, mapDetailQuality)` of `scene` in a run of
/// `WEB_COMPARE_QUALITY=<run>`: the scene's own preset ([`cloud_scene_preset`]),
/// else `high`, `low` + `low` (the game bundle, `newGameMapDefaults.ts:175-179`)
/// or `medium`; `medium` and `high` keep `mapDetailQuality: 'high'`, the default
/// of `normalizeMapRenderOptions` (`mapRenderStyle.ts:107`).
fn run_quality(run: &str, scene: &str) -> (QualityTier, MapDetailQuality) {
    cloud_scene_preset(scene).unwrap_or(match run {
        "high" => (QualityTier::High, MapDetailQuality::High),
        "low" => (QualityTier::Low, MapDetailQuality::Low),
        _ => (QualityTier::Medium, MapDetailQuality::High),
    })
}

/// `WEB_COMPARE_LOW=<defect>`: negative tests of a low run, the Rust frame only.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum LowDefect {
    /// The frame of the medium run (`renderQuality` medium, detail high).
    Medium,
    /// The full-detail coast: the coast simplification of low left out.
    FullCoast,
    /// 36 clouds: the cloud simplification of low left out.
    FullClouds,
    /// The sun shadows of quality high.
    Shadows,
    /// MSAA 4x of quality high.
    Msaa,
}

fn low_defect(run: &str, tier: QualityTier) -> Option<LowDefect> {
    let name = std::env::var("WEB_COMPARE_LOW").ok()?;
    assert!(
        run == "low" && tier == QualityTier::Low,
        "WEB_COMPARE_LOW: a scene drawn at quality low in a WEB_COMPARE_QUALITY=low run"
    );
    let defect = match name.as_str() {
        "medium" => LowDefect::Medium,
        "full-coast" => LowDefect::FullCoast,
        "full-clouds" => LowDefect::FullClouds,
        "shadows" => LowDefect::Shadows,
        "msaa" => LowDefect::Msaa,
        _ => panic!("WEB_COMPARE_LOW: unknown defect {name:?}"),
    };
    report(&format!(
        "WEB COMPARE: negative test, low run with {name:?} in the Rust frame"
    ));
    Some(defect)
}

/// The settings of the port for `(renderQuality, mapDetailQuality)` on a
/// `cols x rows` map.
fn quality_effects(
    tier: QualityTier,
    detail: MapDetailQuality,
    (cols, rows): (u32, u32),
) -> QualityEffects {
    let render = match tier {
        QualityTier::Low => MapDetailQuality::Low,
        QualityTier::Medium => MapDetailQuality::Medium,
        QualityTier::High => MapDetailQuality::High,
    };
    QualityEffects::new(render, detail, cols, rows)
}

/// Coast instances drawn with the lite (`low`) and the full strip geometry.
fn coast_counts(coast: &[(CoastLayerKind, InstanceLayer)]) -> (usize, usize) {
    let mut counts = (0, 0);
    for (kind, layer) in coast {
        if layer.geometry == coast_geometry(*kind, true) {
            counts.0 += layer.matrices.len();
        } else {
            assert!(layer.geometry == coast_geometry(*kind, false), "coast");
            counts.1 += layer.matrices.len();
        }
    }
    counts
}

/// `scene.json` `lowQuality`: the preset of the port for low and what the Rust
/// frame drew (`checkLowQuality` of `entry.ts`).
fn low_quality_json(
    preset: &QualityEffects,
    shadows: bool,
    antialias: bool,
    clouds: usize,
    coast: (usize, usize),
) -> serde_json::Value {
    let p = preset.preset;
    serde_json::json!({
        "preset": {
            "robloxLite": p.roblox_lite,
            "antialias": p.antialias,
            "pixelRatioMax": p.pixel_ratio_max,
            "shadowsEnabled": p.shadows_enabled,
            "shadowMapSize": p.shadow_map_size,
            "fogFarMul": p.fog_far_mul,
        },
        "drawn": {
            "shadows": shadows,
            "antialias": antialias,
            "clouds": clouds,
            "coastLite": coast.0,
            "coastFull": coast.1,
        },
    })
}

/// Sky clouds of the batches (`addRobloxSkyDecor`: 5 puffs per cloud).
fn cloud_count(sky: &[MeshBatch]) -> usize {
    let puffs: usize = sky.iter().map(|b| b.matrices.len()).sum();
    puffs / 5
}

/// R-CLAUDE-R3D-D1-SCENY-JAKOSC-NISKA-20261230: what quality low changes against
/// medium in the port, data only (no adapter): the lite coast, 14 clouds, pixel
/// ratio 1; shadows and antialiasing stay off (`resolveRenderPreset`,
/// `mapRenderStyle.ts:114-160`).
#[test]
fn quality_low_of_the_scene_map_is_low() {
    let full = scene_map(MAP_W, MAP_H);
    let compact = fixture::compact(&full).compact;
    let (tier, detail) = run_quality("low", "");
    assert_eq!((tier, detail), (QualityTier::Low, MapDetailQuality::Low));
    let medium = run_quality("medium", "");
    assert_eq!(medium, (QualityTier::Medium, MapDetailQuality::High));
    let low = quality_effects(tier, detail, (MAP_W, MAP_H));
    // The `medium` bundle of the game (detail medium) is not lite on this map.
    let mid = quality_effects(
        QualityTier::Medium,
        MapDetailQuality::Medium,
        (MAP_W, MAP_H),
    );
    for q in [&low, &mid] {
        assert!(!q.preset.shadows_enabled && !q.antialias());
        assert!(q.frame_effects(true, true).shadow.is_none());
    }
    assert!(low.roblox_lite() && !mid.roblox_lite());
    assert!((low.pixel_ratio(2.0) - 1.0).abs() < 1e-12);
    assert!((mid.pixel_ratio(2.0) - 2.0).abs() < 1e-12);

    let terrain_of = |d| build_session_terrain(&compact, d).expect("compact map");
    let (lite, mid_terrain) = (terrain_of(detail), terrain_of(MapDetailQuality::Medium));
    assert!(lite.scene.roblox_lite && !mid_terrain.scene.roblox_lite);
    assert_eq!(cloud_count(&session_sky_batches(&lite)), 14);
    assert_eq!(cloud_count(&session_sky_batches(&mid_terrain)), 36);
    let (low_coast, mid_coast) = (
        coast_counts(&lite.scene.coast),
        coast_counts(&mid_terrain.scene.coast),
    );
    assert!(low_coast.0 > 0 && low_coast.1 == 0, "{low_coast:?}");
    assert!(mid_coast.0 == 0 && mid_coast.1 > 0, "{mid_coast:?}");
    // Lite leaves the edge strips out.
    let edges = |t: &[(CoastLayerKind, InstanceLayer)]| {
        t.iter()
            .filter(|(k, _)| *k == CoastLayerKind::WaterEdge)
            .map(|(_, l)| l.matrices.len())
            .sum::<usize>()
    };
    assert_eq!(edges(&lite.scene.coast), 0);
    assert!(edges(&mid_terrain.scene.coast) > 0);
    assert!(terrain_triangles(&full, detail) < terrain_triangles(&full, MapDetailQuality::Medium));
}

const fn web_tier(t: QualityTier) -> &'static str {
    match t {
        QualityTier::Low => "low",
        QualityTier::Medium => "medium",
        QualityTier::High => "high",
    }
}

const fn web_detail(d: MapDetailQuality) -> &'static str {
    match d {
        MapDetailQuality::Low => "low",
        MapDetailQuality::Medium => "medium",
        MapDetailQuality::High => "high",
    }
}

/// Cloud instances of `sky` whose screen box overlaps the frame by at least
/// `ROI_MIN` px on both axes: `(batch, instance, box)`.
fn visible_clouds(sky: &[MeshBatch], cam: &WebInitialCamera) -> Vec<(usize, usize, [f64; 4])> {
    let (fw, fh) = (f64::from(FRAME_W), f64::from(FRAME_H));
    let mut out = Vec::new();
    for (bi, b) in sky.iter().enumerate() {
        for mi in 0..b.matrices.len() {
            let one = MeshBatch {
                matrices: vec![b.matrices[mi]],
                ..b.clone()
            };
            if let Some(bb) = instance_boxes(&[one], cam).first() {
                let ox = bb[2].min(fw) - bb[0].max(0.0);
                let oy = bb[3].min(fh) - bb[1].max(0.0);
                if ox >= ROI_MIN && oy >= ROI_MIN {
                    out.push((bi, mi, *bb));
                }
            }
        }
    }
    out
}

// ---------------------------------------------------------------------------
// Scenes of R-CLAUDE-R3D-D1-SCENY-4-20261223.
// ---------------------------------------------------------------------------

/// A map object of the `fog_objects` scene.
#[derive(Clone, Copy)]
enum FogObject {
    Improvement(&'static str),
    Deposit(vm::Nakladka),
    Village,
    Camp,
}

/// Objects of the `fog_objects` scene: five on explored hexes (`q >= 8`, `r <
/// 8` of the fixture fog) and, last, the horse deposit once more on a visible
/// hex, so a dim leaking through a shared material would show.
const FOG_OBJECTS: [(FogObject, (i32, i32)); 6] = [
    (FogObject::Improvement("farma"), (9, 4)),
    (FogObject::Deposit(vm::Nakladka::ZlozeKonia), (12, 2)),
    (FogObject::Improvement("kamieniolom"), (12, 4)),
    (FogObject::Village, (14, 3)),
    (FogObject::Camp, (14, 5)),
    (FogObject::Deposit(vm::Nakladka::ZlozeKonia), (7, 4)),
];

/// Puts [`FOG_OBJECTS`] into `full.hex_state` (camps are not map state).
fn place_fog_objects(full: &mut fixture::FullMap) {
    let w = i32::try_from(full.view.width).unwrap();
    for (object, (q, r)) in FOG_OBJECTS {
        let d = &mut full.hex_state[usize::try_from(r * w + q).unwrap()];
        match object {
            FogObject::Improvement(key) => {
                d.ulepszenia = Some(vec![key.to_owned()]);
                d.improvement_key = Some(key.to_owned());
                if key == "farma" {
                    d.ulepszenie = vm::Ulepszenie::Farma;
                }
            }
            FogObject::Deposit(n) => d.nakladka = n,
            FogObject::Village => d.village_present = true,
            FogObject::Camp => {}
        }
    }
}

fn fog_camp_hexes() -> Vec<(i32, i32)> {
    FOG_OBJECTS
        .iter()
        .filter(|(o, _)| matches!(o, FogObject::Camp))
        .map(|(_, h)| *h)
        .collect()
}

/// Runs the port's movement / territory rules (`civ-engine`) on `request`:
/// the renderer does not depend on the engine (B-DEP), so the small crate
/// `tools/web_compare/engine_inputs` is built and run as a process.
fn engine_inputs(request: &serde_json::Value) -> serde_json::Value {
    let root = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    let file = out_dir().join("engine-request.json");
    std::fs::write(&file, request.to_string()).expect("engine request");
    let target =
        std::env::var_os("CARGO_TARGET_DIR").map_or_else(|| root.join("target"), Into::into);
    let out =
        std::process::Command::new(std::env::var_os("CARGO").unwrap_or_else(|| "cargo".into()))
            .args(["run", "--quiet", "--locked", "--manifest-path"])
            .arg(root.join("tools/web_compare/engine_inputs/Cargo.toml"))
            .arg("--target-dir")
            .arg(target)
            .arg("--")
            .arg(std::path::absolute(&file).expect("request path"))
            .stderr(std::process::Stdio::inherit())
            .output()
            .expect("run engine_inputs");
    assert!(out.status.success(), "engine_inputs: {}", out.status);
    serde_json::from_slice(&out.stdout).expect("engine_inputs JSON")
}

/// `{q, r}` list of [`engine_inputs`].
fn hex_list(v: &serde_json::Value) -> Vec<HexCoord> {
    let int = |v: &serde_json::Value| i32::try_from(v.as_i64().expect("hex")).expect("i32");
    v.as_array()
        .expect("hex list")
        .iter()
        .map(|h| HexCoord::new(int(&h["q"]), int(&h["r"])))
        .collect()
}

/// State of the `borders_multi` scene: `(ownerId, ikonaId, relation to the
/// viewer, city hex, population)`. Owner 0 is the viewer; the other three
/// cover the three relation colours. The cities stand 4 hexes apart with a
/// radius of at least 5 (`cityTerritoryRadius`), so all neighbours touch.
type StateSpec = (u64, &'static str, &'static str, (i32, i32), f64);
const STATES: [StateSpec; 4] = [
    (0, "grecy", "self", (10, 6), 4.0),
    (1, "rzymianie", "wojna", (14, 6), 6.0),
    (2, "egipt", "sojusz", (10, 10), 5.0),
    (3, "hetyci", "neutralni", (14, 10), 3.0),
];
/// The state whose border the negative tests of `borders_multi` break.
const BROKEN_STATE: u64 = 2;

/// The defect of the Rust frame in a negative test of `borders_multi`.
#[derive(Clone, Copy, PartialEq)]
enum BorderDefect {
    None,
    /// The border of [`BROKEN_STATE`] is missing.
    Missing,
    /// The border of [`BROKEN_STATE`] has the civ colour of owner 1.
    WrongColor,
    /// The border of [`BROKEN_STATE`] has the relation colour of owner 1.
    WrongRelation,
}

/// The `borders_multi` scene: territories and civ colours from the engine
/// rules, the border group through the session path
/// (`view::overlays::territory_border_group`).
fn states_scene(
    full: &fixture::FullMap,
    engine: &serde_json::Value,
    defect: BorderDefect,
) -> Vec<MeshBatch> {
    let map = OverlayMap {
        hexes: full
            .view
            .hexes
            .iter()
            .map(|h| ((h.coord.q, h.coord.r), view_terrain(h.teren_bazowy)))
            .collect(),
        seed: Some(full.view.seed),
    };
    let mut territory: vm::TerritoryViewDto =
        serde_json::from_value(serde_json::json!({ "byOwner": engine["byOwner"] }))
            .expect("territory dto");
    let color = |id: u64| {
        engine["colors"]
            .as_array()
            .expect("colors")
            .iter()
            .find(|c| c["ownerId"] == id)
            .and_then(|c| c["color"].as_u64())
            .expect("civ colour")
    };
    let owners: Vec<vm::OwnerViewDto> = STATES
        .iter()
        .map(|&(id, civ, relation, _, _)| {
            let c = if defect == BorderDefect::WrongColor && id == BROKEN_STATE {
                color(1)
            } else {
                color(id)
            };
            let relation = if defect == BorderDefect::WrongRelation && id == BROKEN_STATE {
                STATES[1].2
            } else {
                relation
            };
            serde_json::from_value(serde_json::json!({
                "ownerId": id, "color": c, "civIconId": civ, "bronzeCiv": civ, "era": 1.0,
                "isCityState": false, "isBarbarian": false, "ringHex": null,
                "displayName": null, "mapOutlineKind": null, "capitalCityId": null,
                "relationToViewer": relation,
            }))
            .expect("owner dto")
        })
        .collect();
    let broken = vm::OwnerRef::Player(vm::PlayerId::try_new(BROKEN_STATE).unwrap());
    if defect == BorderDefect::Missing {
        territory.by_owner.retain(|o| o.owner_id != broken);
    }
    let viewer = vm::ViewerDto {
        owner_id: vm::OwnerRef::Player(vm::PlayerId::try_new(0).unwrap()),
        fog_active: false,
    };
    let group =
        territory_border_group(&map, &territory, &owners, &viewer, &MapUiState::WEB_INITIAL)
            .expect("territory group")
            .expect("borders drawn");
    overlay_group_batches(&group, TERRITORY_LABEL)
}

/// One ROI per hex edge between two states whose box (the bands on both
/// sides of the edge) lies inside the frame. Asserts at least four pairs of
/// states in contact, so the scene cannot degrade to separate borders.
fn contact_rois(engine: &serde_json::Value, cam: &WebInitialCamera) -> serde_json::Value {
    let mut owner_of = std::collections::BTreeMap::new();
    for o in engine["byOwner"].as_array().expect("byOwner") {
        for h in hex_list(&o["hexes"]) {
            owner_of.insert((h.q, h.r), o["ownerId"].as_u64().expect("ownerId"));
        }
    }
    let (fw, fh) = (f64::from(FRAME_W), f64::from(FRAME_H));
    let mut rois = Vec::new();
    let mut pairs = std::collections::BTreeSet::new();
    for (&(q, r), &a) in &owner_of {
        for (dq, dr) in [(1, 0), (0, 1), (1, -1)] {
            let Some(&b) = owner_of.get(&(q + dq, r + dr)) else {
                continue;
            };
            if a == b {
                continue;
            }
            let p = |h: (i32, i32)| {
                let (x, z) = axial_to_world(HexCoord::new(h.0, h.1), HEX_R);
                project_to_pixel(Vec3::new(x, ANCHOR_Y, z), cam, FRAME_W, FRAME_H)
            };
            let (Some(c), Some(d)) = (p((q, r)), p((q + dq, r + dr))) else {
                continue;
            };
            // Both bands on both sides of the edge: identity 0..0.45 and
            // relation 0.45..0.675 from the edge (`rangeOverlay.ts`), which is
            // 0.866 from the centre, so from (0.866 - 0.675) / 1.732 = 0.11
            // of the way between the centres.
            let at = |t: f64| [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t];
            let (s, e) = (at(0.11), at(0.89));
            let bb = [
                s[0].min(e[0]),
                s[1].min(e[1]),
                s[0].max(e[0]),
                s[1].max(e[1]),
            ];
            if bb[0] < ROI_MIN || bb[1] < ROI_MIN || bb[2] > fw - ROI_MIN || bb[3] > fh - ROI_MIN {
                continue;
            }
            let (lo, hi) = (a.min(b), a.max(b));
            pairs.insert((lo, hi));
            rois.push(roi_json(
                &format!("contact{lo}-{hi}@{q},{r}|{},{}", q + dq, r + dr),
                bb,
            ));
        }
    }
    assert!(
        pairs.len() >= 4,
        "states in contact in the frame: {pairs:?}"
    );
    serde_json::Value::Array(rois)
}

/// March of a `unit_moved` / `unit_march` scene.
struct MarchSpec {
    /// `[mover, others]`: unit, movement points, hex.
    units: [(UnitSpec, (i32, i32)); 3],
    /// Ordered destination.
    dest: (i32, i32),
}

/// `unit_moved`: the unit arrives with movement left (ring and reach on the
/// new hex, no route). `unit_march`: the movement ends on the way (ring, the
/// rest of the route with turn stops from the new hex, no reach). An enemy
/// stands on the straight line, an own unit next to it.
fn march_spec(scene: &str) -> Option<MarchSpec> {
    let mover = |ruch: f64| (301, 0, ruch, ruch, "Wojownik", "maczuga");
    let enemy = (302, 1, 2.0, 2.0, "Wojownik", "maczuga");
    let own = (303, 0, 2.0, 2.0, "Wojownik", "maczuga");
    match scene {
        "unit_moved" => Some(MarchSpec {
            units: [(mover(8.0), (10, 12)), (enemy, (10, 11)), (own, (12, 10))],
            dest: (10, 9),
        }),
        "unit_march" => Some(MarchSpec {
            units: [(mover(3.0), (10, 12)), (enemy, (11, 11)), (own, (12, 11))],
            dest: (14, 10),
        }),
        _ => None,
    }
}

/// The defect of the Rust frame in a negative test of the march scenes.
#[derive(Clone, Copy, PartialEq)]
enum MarchDefect {
    None,
    /// The unit stays on the start hex.
    AtStart,
    /// The unit is turned by 90 degrees about its vertical axis.
    WrongFacing,
}

/// The frame after the march of `spec`: the port's glide
/// (`map_units::move_anim`) over the engine's `movePath`, then the end-of-
/// move sync (web `main.ts:31213-31544`, `:44084-44194`). Returns the token /
/// plate batches of the mover, of the other units, and the overlays.
fn march_scene(
    compact: &civ_renderer::session_map::CompactSessionMap,
    spec: &MarchSpec,
    engine: &serde_json::Value,
    cam: &WebInitialCamera,
    defect: MarchDefect,
) -> [Vec<MeshBatch>; 3] {
    use civ_renderer::map_units::move_anim::{frame_dt, MoveAnimation};
    use civ_renderer::map_units::TurnStop;
    let (mover, start) = spec.units[0];
    let id = mover.0.to_string();
    let start = HexCoord::new(start.0, start.1);
    let mut objects = SessionObjects::new(compact).expect("objects");
    let units = &mut objects.units;
    let mut dtos: Vec<vm::UnitViewDto> = spec
        .units
        .iter()
        .map(|(u, (q, r))| unit_dto(u, *q, *r))
        .collect();
    let route = |from: HexCoord, plan: &serde_json::Value| {
        let hexes: Vec<HexCoord> = std::iter::once(from)
            .chain(hex_list(&plan["path"]))
            .collect();
        let turn_stops = hex_list(&plan["turnStops"])
            .into_iter()
            .zip(plan["turnStops"].as_array().expect("turnStops"))
            .map(|(hex, s)| TurnStop {
                hex,
                turn: u32::try_from(s["turn"].as_u64().expect("turn")).unwrap(),
            })
            .collect();
        (
            hexes,
            PathRouteOptions {
                turn_label: None,
                turn_stops,
            },
        )
    };
    // The order: tokens, ring, planned route.
    units.sync(&dtos, None).expect("sync");
    units.set_selection_hex(start, 0);
    let (hexes, opts) = route(start, &engine["planned"]);
    units.set_path_route(&hexes, &opts);
    assert!(units.path_route().is_some(), "planned route drawn");
    // `startAnimatedMove`.
    let path = hex_list(&engine["movePath"]);
    let last = *path.last().expect("move path");
    assert_ne!((last.q, last.r), (start.q, start.r), "the unit moves");
    let mut anim = MoveAnimation::from_path(units, id.clone(), vec![id.clone()], start, &path);
    units.set_selection_hex(last, 0);
    units.sync(&dtos, None).expect("sync");
    units.clear_path_route();
    units.clear_highlight();
    // `renderLoop`, 60 frames per second, until the glide ends.
    let mut frames = 1;
    while !anim.advance_and_apply(units, frame_dt(0.0, 1.0 / 60.0)) {
        frames += 1;
        assert!(frames < 10_000, "the glide ends");
    }
    // End of the glide: state from the engine, `refreshFog` token sync, ring,
    // reach, the rest of the route.
    if defect != MarchDefect::AtStart {
        dtos[0].hex = vm::HexCoord::new(last.q, last.r);
    }
    dtos[0].ruch_left = engine["ruchLeft"].as_f64().expect("ruchLeft");
    units.sync(&dtos, None).expect("sync");
    units.set_selection_hex(last, 0);
    let reachable = hex_list(&engine["reachable"]);
    if reachable.is_empty() {
        units.clear_highlight();
    } else {
        units.set_highlight_default(&reachable);
    }
    if !engine["route"].is_null() {
        let (hexes, opts) = route(last, &engine["route"]);
        units.set_path_route(&hexes, &opts);
    }
    report(&format!(
        "WEB COMPARE march: {start:?} -> {last:?} in {frames} frames, engine {engine}"
    ));
    let mut tokens = unit_batches(units);
    let (tx, _, tz) = units.token(&id).expect("mover token").position();
    let token_labels = format!("unit:{id}#");
    if defect == MarchDefect::WrongFacing {
        // Rotation by +90 degrees about the vertical axis through the token:
        // `(x, z) → (z, -x)` in every column of the world matrices.
        for b in tokens
            .iter_mut()
            .filter(|b| b.label.starts_with(&token_labels))
        {
            for m in &mut b.matrices {
                #[allow(clippy::cast_possible_truncation)]
                let (cx, cz) = (tx as f32, tz as f32);
                m[12] -= cx;
                m[14] -= cz;
                for c in 0..4 {
                    let (x, z) = (m[c * 4], m[c * 4 + 2]);
                    m[c * 4] = z;
                    m[c * 4 + 2] = -x;
                }
                m[12] += cx;
                m[14] += cz;
            }
        }
    }
    let (own, others): (Vec<_>, Vec<_>) = tokens
        .into_iter()
        .partition(|b| b.label.starts_with(&token_labels));
    let mut overlays = unit_overlay_batches(units);
    overlays.extend(unit_plate_batches(units));
    if let Some(r) = units.path_route() {
        overlays.extend(
            civ_renderer::gpu::sprites::route_label_sprites(r)
                .expect("turn labels")
                .iter()
                .map(|s| s.batch_for_camera_world(&cam.world())),
        );
    }
    [own, others, overlays]
}

/// The batches of the token figure alone: without the flat owner ring, whose
/// box is several times larger than the figure.
fn figure_batches(token: &[MeshBatch]) -> Vec<MeshBatch> {
    const FLAT: f32 = 0.02;
    let height = |b: &MeshBatch| {
        let m = &b.matrices[0];
        let (lo, hi) = b
            .positions
            .as_chunks::<3>()
            .0
            .iter()
            .map(|v| m[1] * v[0] + m[5] * v[1] + m[9] * v[2])
            .fold((f32::MAX, f32::MIN), |(lo, hi), y| (lo.min(y), hi.max(y)));
        hi - lo
    };
    token.iter().filter(|b| height(b) > FLAT).cloned().collect()
}

/// Union of the instance boxes of `batches`.
fn batches_box(batches: &[MeshBatch], cam: &WebInitialCamera) -> Option<[f64; 4]> {
    instance_boxes(batches, cam).into_iter().reduce(|o, b| {
        [
            o[0].min(b[0]),
            o[1].min(b[1]),
            o[2].max(b[2]),
            o[3].max(b[3]),
        ]
    })
}

fn terrain_str(t: vm::Terrain) -> String {
    serde_json::to_value(t)
        .expect("terrain json")
        .as_str()
        .expect("terrain string")
        .to_owned()
}

/// The fixture map as a web `GameMap` JSON (all hexes visible). The terraces
/// reach the web as the layer `tarasy` of `ulepszenia` ([`scene_map`]).
fn game_map_json(full: &fixture::FullMap) -> String {
    let mut hexes = String::new();
    for (i, h) in full.view.hexes.iter().enumerate() {
        let (q, r) = (h.coord.q, h.coord.r);
        let d = &full.hex_state[i];
        let edges: Vec<String> = h.rzeka_krawedzie.iter().map(u8::to_string).collect();
        if i > 0 {
            hexes.push(',');
        }
        write!(
            hexes,
            "\"{q},{r}\":{{\"coords\":{{\"q\":{q},\"r\":{r}}},\"terenBazowy\":\"{}\",\
             \"nakladka\":{},\"ulepszenie\":{},{}{}\"wlasciciel\":null,\
             \"wioska\":{{\"istnieje\":{},\"ludnosc\":{}}},\"widocznosc\":{{}},\
             \"rzeka\":{{\"obecna\":{},\"krawedzie\":[{}]}}}}",
            terrain_str(h.teren_bazowy),
            serde_json::to_string(&d.nakladka).expect("nakladka json"),
            serde_json::to_string(&d.ulepszenie).expect("ulepszenie json"),
            d.ulepszenia.as_ref().map_or_else(String::new, |u| format!(
                "\"ulepszenia\":{},",
                serde_json::to_string(u).expect("ulepszenia json")
            )),
            d.zloze.as_ref().map_or_else(String::new, |z| format!(
                "\"zloze\":{},",
                serde_json::to_string(z).expect("zloze json")
            )),
            d.village_present,
            u8::from(d.village_present),
            !edges.is_empty(),
            edges.join(",")
        )
        .expect("write");
    }
    let paths: Vec<String> = full
        .view
        .rivers
        .iter()
        .map(|p| {
            let pts: Vec<String> = p
                .hexes
                .iter()
                .map(|c| format!("{{\"q\":{},\"r\":{}}}", c.q, c.r))
                .collect();
            format!("[{}]", pts.join(","))
        })
        .collect();
    let kinds: Vec<String> = full
        .view
        .rivers
        .iter()
        .map(|p| serde_json::to_string(&p.kind.unwrap_or(vm::RiverKind::Main)).expect("kind json"))
        .collect();
    format!(
        "{{\"szerokoscQ\":{},\"wysokoscR\":{},\"seed\":{},\"hexes\":{{{hexes}}},\
         \"riverPaths\":[{}],\"riverPathKinds\":[{}]}}",
        full.view.width,
        full.view.height,
        full.view.seed,
        paths.join(","),
        kinds.join(",")
    )
}

#[test]
fn web_compare_scene_exports_rust_frame_and_map() {
    let mut ctx = match GpuContext::new_headless() {
        Ok(ctx) => ctx,
        Err(err @ GpuError::NoAdapter(_)) => {
            report(&format!("SKIPPED [web_compare]: no GPU adapter ({err})"));
            return;
        }
        Err(other) => panic!("WEB COMPARE: unexpected error (not a skip): {other}"),
    };
    report(&format!("WEB COMPARE: adapter {}", ctx.describe()));
    let scene = std::env::var("WEB_COMPARE_SCENE").unwrap_or_default();
    assert!(
        SCENES.contains(&scene.as_str()),
        "unknown WEB_COMPARE_SCENE {scene:?}"
    );
    if scene.starts_with(battle::PREFIX) {
        // The battle replaces the map: its own camera, lights and effects.
        battle::run(&ctx, &scene);
        return;
    }
    if reveal::draws(&scene) {
        // Fog reveal options through the window path, own frame.
        reveal::run(&mut ctx, &scene);
        return;
    }
    if session_move::draws(&scene) {
        // A game state through `MapScene`, its own draw list.
        session_move::run(&ctx, &scene);
        return;
    }
    let large = large_maps::find(&scene);
    if scene.starts_with(zoom::PREFIX) {
        // Its own map, camera distances and window (`zoom.rs`).
        zoom::run(&mut ctx, &scene);
        return;
    }
    let (map_w, map_h) = if scene == "large" {
        (LARGE_W, LARGE_H)
    } else {
        large.map_or((MAP_W, MAP_H), |s| (s.width, s.height))
    };
    let mut full = if scene == "rivers" {
        fixture::river_map(map_w, map_h)
    } else if large.is_some() {
        large_map_fixture::large_map(
            map_w,
            map_h,
            // Not drawn at river stage 2 (`fixtures/large_maps/mod.rs`).
            [vm::RiverKind::Tributary, vm::RiverKind::Short],
        )
    } else {
        scene_map(map_w, map_h)
    };
    let drop_object = std::env::var_os("WEB_COMPARE_DROP_OBJECT").is_some();
    if drop_object {
        report("WEB COMPARE: negative test, first object left out of the Rust frame");
    }
    // `WEB_COMPARE_DROP_INDEX=<k>`: the same negative test with object `k`
    // (order of the scene list) left out ALONE; map-object scenes only.
    let drop_index = match std::env::var("WEB_COMPARE_DROP_INDEX") {
        Ok(k) => {
            assert!(
                (MAP_OBJECT_SCENES.contains(&scene.as_str()) || scene == "trade_routes")
                    && !drop_object,
                "WEB_COMPARE_DROP_INDEX: map-object scenes and trade_routes, without \
                 WEB_COMPARE_DROP_OBJECT"
            );
            let k: usize = k.parse().expect("WEB_COMPARE_DROP_INDEX: object index");
            let count = if scene == "trade_routes" {
                TRADE_ROUTES.len()
            } else {
                map_object_count(&scene)
            };
            assert!(k < count, "WEB_COMPARE_DROP_INDEX {k}");
            report(&format!(
                "WEB COMPARE: negative test, object {k} left out of the Rust frame"
            ));
            Some(k)
        }
        Err(_) => drop_object.then_some(0),
    };
    let labels = LABEL_SCENES.contains(&scene.as_str());
    let hidpi_scale = hidpi::scale_of(&scene);
    let (frame_w, frame_h) = hidpi_scale.map_or_else(|| label_frame(&scene), hidpi::frame_px);
    let objects =
        scene == "cities" || scene == CITIES_SIZE_SCENE || unit_scene_items(&scene).is_some();
    let map_objects = MAP_OBJECT_SCENES.contains(&scene.as_str());
    let march = march_spec(&scene);
    // Hexes the close-up camera aims at (SCENY-2: map objects, coast,
    // selection; the clouds are measured from the start camera).
    let focus: Vec<(i32, i32)> = if objects {
        object_hexes(&full, &scene)
    } else if let Some(hexes) = models::focus(&scene) {
        hexes
    } else if let Some(hexes) = catalog::focus(&scene) {
        hexes
    } else if let Some(hexes) = unit_sets::focus(&scene) {
        hexes
    } else if let Some(hexes) = walls::focus(&scene) {
        hexes
    } else if let Some(hexes) = ruins::focus(&scene) {
        hexes
    } else if let Some(hexes) = revolt::focus(&scene) {
        hexes
    } else if let Some(s) = large {
        large_maps::focus(s)
    } else if let Some(hexes) = terrain_kinds::focus(&scene) {
        hexes
    } else if scene == "hills" {
        hill_hexes(&full, map_object_count(&scene))
    } else if scene == SMALL_OBJECTS_SCENE {
        open_hexes(&full, SMALL_OBJECTS.len())
    } else if map_objects {
        flat_hexes(&full, map_object_count(&scene))
    } else if scene == "camps" {
        flat_hexes(&full, CAMP_COUNT)
    } else if let Some(items) = wonder_scene_items(&scene) {
        wonder_hexes(&full, items.len())
    } else if scene == "coast" {
        coast_hexes(&full, 3)
    } else if scene == "shore" {
        shore_hexes(&full, 3)
    } else if scene == "selection" {
        let s = flat_hexes(&full, 1)[0];
        vec![s, (s.0 + 3, s.1)]
    } else if scene == MOVE_RANGE_SCENE {
        move_range_hexes()
    } else if scene == marks::BUILD_SCENE {
        marks::build_hexes()
    } else if scene == "borders" || scene == "culture_religion_range" {
        flat_hexes(&full, 2)
    } else if scene == "city_okolica" {
        let c = flat_hexes(&full, 1)[0];
        vec![c, (c.0 - 1, c.1), (c.0 + 1, c.1)]
    } else if scene == "worker_fields" {
        let c = flat_hexes(&full, 1)[0];
        vec![c, (c.0 + 1, c.1), (c.0, c.1 + 1)]
    } else if scene == "fog_edge" {
        fog_edge_hexes(map_w, map_h)
    } else if scene == "fog_objects" {
        FOG_OBJECTS.iter().map(|(_, h)| *h).collect()
    } else if scene == "borders_multi" {
        STATES.iter().map(|s| s.3).collect()
    } else if let Some(m) = &march {
        vec![m.units[0].1, m.dest]
    } else if scene == "rivers" {
        river_hexes(map_w, map_h)
    } else if scene == "trade_routes" {
        TRADE_ROUTES.iter().flat_map(|r| [r.0, r.1]).collect()
    } else {
        Vec::new()
    };
    // The Rust frame of a map-object scene: the objects minus the first one
    // in the negative test (map.json keeps them all).
    let mut rust_full = None;
    if map_objects {
        let mut dropped = scene_map(map_w, map_h);
        place_map_objects(&mut dropped, &scene, &focus, drop_index);
        place_map_objects(&mut full, &scene, &focus, None);
        rust_full = Some(dropped);
    }
    if scene == "fog_objects" {
        place_fog_objects(&mut full);
    }
    models::prepare(&mut full, &scene);
    catalog::prepare(&mut full, &scene);
    unit_sets::prepare(&mut full, &scene);
    walls::prepare(&mut full, &scene);
    ruins::prepare(&mut full, &scene);
    revolt::prepare(&mut full, &scene);
    terrain_kinds::prepare(&mut full, &scene);
    let compact = fixture::compact(&full);
    // Negative test of `coast`: the first coast hex flooded (Rust only).
    let mut terrain_compact = if scene == "coast" && drop_object {
        fixture::compact(&flood_hex(&full, focus[0]))
    } else {
        fixture::compact(&full)
    };
    // Cloud scenes per quality preset (R-CLAUDE-R3D-CHMURY-PRESET-20261223):
    // the web `robloxLite` comes from `mapDetailQuality` only
    // (`mapRenderStyle.ts:113-127`; low → lite, medium → lite above 3000
    // hexes, high → full) and gives 14 or 36 clouds (`robloxCity.ts:278`).
    let cloud_preset = cloud_scene_preset(&scene);
    // `WEB_COMPARE_QUALITY` = the quality of the run (R-CLAUDE-R3D-ANTYALIASING-
    // 20261222 high, R-CLAUDE-R3D-D1-SCENY-JAKOSC-NISKA-20261230 low).
    let run = std::env::var("WEB_COMPARE_QUALITY").unwrap_or_default();
    let (tier, detail) = run_quality(&run, &scene);
    // A large map scene (tests/gpu_web_compare/large_maps.rs) fixes its own detail.
    let detail = large.map_or(detail, |s| s.detail);
    let defect = low_defect(&run, tier);
    // What the Rust frame draws: `tier` / `detail` but for the negative tests.
    let (drawn_tier, drawn_detail) = match defect {
        Some(LowDefect::Medium) => run_quality("medium", ""),
        Some(LowDefect::FullCoast) => (tier, MapDetailQuality::High),
        _ => (tier, detail),
    };
    let mut terrain =
        build_session_terrain(&terrain_compact.compact, drawn_detail).expect("compact map");
    match defect {
        Some(LowDefect::FullCoast) => terrain.scene.roblox_lite = true,
        Some(LowDefect::FullClouds) => terrain.scene.roblox_lite = false,
        _ => {}
    }
    if terrain_kinds::draws(&scene) {
        // `WEB_COMPARE_TERRAIN`: the negative tests of the terrain scenes.
        (terrain, terrain_compact) =
            terrain_kinds::rust_terrain(&full, &scene, terrain, drawn_detail);
    }
    // Counted before the negative tests that drop or recolour coast layers.
    let drawn_coast = coast_counts(&terrain.scene.coast);
    if scene == "shore" && drop_object {
        // Negative test of `shore`: the shallow-water pool / edge strips in
        // the deep-sea colour (wrong shallow colour, Rust frame only).
        report("WEB COMPARE: negative test, shallow coast water in the deep-sea colour");
        let sea = terrain
            .scene
            .prisms
            .iter()
            .find(|(t, _)| *t == Terrain::Morze)
            .map(|(_, l)| l.material_color)
            .expect("Morze prisms");
        for (kind, layer) in &mut terrain.scene.coast {
            if *kind != CoastLayerKind::LandSand {
                layer.material_color = sea;
            }
        }
    }
    // `WEB_COMPARE_DROP_COAST=<layer>` (negative test): one coast layer left
    // out of the Rust frame, nothing else.
    if let Ok(name) = std::env::var("WEB_COMPARE_DROP_COAST") {
        drop_coast_layer(&mut terrain.scene.coast, &name);
    }
    let zoom = match hidpi_scale {
        Some(s) => Some(hidpi::zoom(&full, s)),
        None => labels.then(|| label_zoom(&full, &scene)),
    };
    let signs = SIGN_SCENES
        .contains(&scene.as_str())
        .then(|| sign_setup(&full, &scene));
    let (cam, cam_json) = if let Some(z) = &zoom {
        (z.cam, None)
    } else if scene == OWNER_SCENE {
        let (c, j) = owner_scene_camera(&full);
        (c, Some(j))
    } else if scene == DEFERRED_SCENE {
        let (c, j) = deferred_scene_camera(&full);
        (c, Some(j))
    } else if let Some(s) = &signs {
        (s.cam, None)
    } else if scene == marks::SIEGE_SCENE {
        (marks::siege_camera(&full), None)
    } else if scene == revolt::FAR {
        (revolt::far_camera(&full), None)
    } else if focus.is_empty() {
        (camera(map_w, map_h), None)
    } else {
        let (mut c, mut j) = object_camera(map_w, map_h, &focus);
        if wonder_scene_items(&scene).is_some() || march.is_some() {
            c.cam_dist *= WONDER_ZOOM;
            j["dist"] = serde_json::json!(c.cam_dist);
        }
        if scene == MOVE_RANGE_SCENE {
            c.cam_dist *= MOVE_RANGE_ZOOM;
            j["dist"] = serde_json::json!(c.cam_dist);
        }
        if scene == marks::BUILD_SCENE {
            c.cam_dist *= marks::BUILD_ZOOM;
            j["dist"] = serde_json::json!(c.cam_dist);
        }
        if models::focus(&scene).is_some() {
            c.cam_dist *= models::zoom(&scene);
            j["dist"] = serde_json::json!(c.cam_dist);
        }
        if catalog::draws(&scene) {
            c.cam_dist *= catalog::ZOOM;
            j["dist"] = serde_json::json!(c.cam_dist);
        }
        if unit_sets::draws(&scene) {
            c.cam_dist *= unit_sets::ZOOM;
            j["dist"] = serde_json::json!(c.cam_dist);
        }
        if walls::draws(&scene) {
            c.cam_dist *= walls::ZOOM;
            j["dist"] = serde_json::json!(c.cam_dist);
        }
        if ruins::draws(&scene) {
            c.cam_dist *= ruins::ZOOM;
            j["dist"] = serde_json::json!(c.cam_dist);
        }
        if terrain_kinds::draws(&scene) {
            c.cam_dist *= terrain_kinds::ZOOM;
            j["dist"] = serde_json::json!(c.cam_dist);
        }
        if scene == SMALL_OBJECTS_SCENE {
            c.cam_dist *= SMALL_ZOOM;
            j["dist"] = serde_json::json!(c.cam_dist);
        }
        if large.is_some() {
            c.cam_dist = large_maps::CAM_DIST;
            j["dist"] = serde_json::json!(c.cam_dist);
        }
        (c, Some(j))
    };
    let ground_triangles = terrain_triangles(&full, detail);
    if scene == models::TERRACES {
        models::terraces_ground(&mut terrain, &full, detail);
    } else if map_objects
        || scene == "fog_objects"
        || models::draws_map_objects(&scene)
        || catalog::draws(&scene)
    {
        hide_under_improvements(&mut terrain.scene, &full);
    }
    let relief = (scene == models::RELIEF)
        .then(|| models::hide_relief(&mut terrain.scene, &full, &compact.compact, &cam));
    let mut clear = BACKGROUND.map(|v| f64::from(v) / 255.0);
    let lights = SceneLights::web_roblox();
    // Scene fog + (no) shadows of the web world map at `renderQuality:
    // 'medium'` (`scene.ts:3072-3074`, R-CLAUDE-R3D-MGLA-SCENY).
    // `WEB_COMPARE_QUALITY=high` (R-CLAUDE-R3D-ANTYALIASING-20261222): web
    // `renderQuality: 'high'` (shadows, `antialias: true`,
    // `mapRenderStyle.ts:139-146`) ↔ `QualityTier::High` + MSAA 4×;
    // `WEB_COMPARE_MSAA=0` keeps the Rust frame single-sampled (the
    // measurement before MSAA).
    let high = tier == QualityTier::High;
    let drawn = quality_effects(drawn_tier, drawn_detail, (map_w, map_h));
    let mut effects = FrameEffects::web_roblox(drawn_tier, map_w, map_h);
    assert_eq!(effects.shadow.is_some(), high);
    assert_eq!(
        effects.shadow,
        drawn.frame_effects(true, true).shadow,
        "shadows of the preset"
    );
    if defect == Some(LowDefect::Shadows) {
        effects.shadow = FrameEffects::web_roblox(QualityTier::High, map_w, map_h).shadow;
    }
    // `sun.castShadow = zoomFlags.shadows` (`scene.ts:3241-3250`).
    if zoom.as_ref().is_some_and(|z| !z.flags.shadows) {
        effects.shadow = None;
    }
    assert!(effects.fog.is_some());
    let msaa_off = std::env::var("WEB_COMPARE_MSAA").is_ok_and(|v| v == "0");
    let antialias = drawn.antialias() || defect == Some(LowDefect::Msaa);
    let samples = ctx.set_antialias(antialias && !msaa_off);
    report(&format!(
        "WEB COMPARE quality={tier:?} msaa samples={samples}"
    ));
    let mut scene_json = serde_json::json!({});
    // Terrain (fog of war only in the `fog` scene).
    let fog_scene = matches!(scene.as_str(), "fog" | "fog_edge" | "fog_objects");
    let fog_sets = session_fog_sets(&compact.compact, fog_scene).expect("fog sets");
    let (mut batches, stats) = if fog_scene {
        let mut fow = fog_of_war_from_sets(&fog_sets, false);
        if scene == "fog_edge" && drop_object {
            // Negative test: explored hexes drawn like visible ones (no dim).
            report("WEB COMPARE: negative test, explored hexes undimmed in the Rust frame");
            fow.visible = fow.explored.clone();
        }
        let show = apply_fog_of_war(&mut terrain.scene, &fow);
        assert!(!show, "fog scene hides the ocean backdrop");
        // `scene.background = FOG_HIDDEN_COLOR`, `scene.fog = null`
        // (`scene.ts:3642-3652`).
        clear = fog_hidden_clear_color();
        effects = backdrop_scene_fog(&effects, show);
        let key = |h: &HexCoord| format!("{},{}", h.q, h.r);
        let mut visible: Vec<String> = fog_sets.visible.iter().map(key).collect();
        let mut explored: Vec<String> = fog_sets.explored.iter().map(key).collect();
        visible.sort();
        explored.sort();
        scene_json = serde_json::json!({ "fog": { "visible": visible, "explored": explored } });
        if scene == "fog_edge" {
            scene_json["roi"] = fog_edge_rois(&focus, &cam);
            scene_json["camera"] = cam_json.clone().expect("fog_edge camera");
        }
        let b = fog_of_war_batches(&terrain.scene, &fow, show);
        let (_, stats) = session_map_batches(&terrain);
        (b, stats)
    } else {
        session_map_batches(&terrain)
    };
    if let Some(z) = &zoom {
        retain_terrain_at_zoom(&mut batches, z.flags.styled_decor);
    }
    // The web sky clouds (`addRobloxSkyDecor`, R-CLAUDE-R3D-CHMURY).
    let mut sky = session_sky_batches(&terrain);
    let drawn_clouds = cloud_count(&sky);
    if scene == "clouds" || cloud_preset.is_some() {
        // One ROI per cloud instance in the frame; the negative test drops
        // the first of them from the Rust frame. `WEB_COMPARE_WRONG_CLOUDS=1`
        // (negative): the Rust frame draws the clouds of the other
        // `robloxLite` (wrong preset) and the ROIs cover both cloud sets,
        // so the extra or missing clouds must fail.
        let wrong = std::env::var_os("WEB_COMPARE_WRONG_CLOUDS").is_some();
        let mut clouds = visible_clouds(&sky, &cam);
        assert!(!clouds.is_empty(), "clouds scene: a cloud in the frame");
        if wrong {
            report("WEB COMPARE: negative test, clouds of the other robloxLite in the Rust frame");
            sky = sky_decor_batches(map_w, map_h, !terrain.scene.roblox_lite);
            for c in visible_clouds(&sky, &cam) {
                if !clouds.iter().any(|o| o.0 == c.0 && o.1 == c.1) {
                    clouds.push(c);
                }
            }
        }
        let rois: Vec<serde_json::Value> = clouds
            .iter()
            .map(|(bi, mi, bb)| roi_json(&format!("cloud@{bi}#{mi}"), *bb))
            .collect();
        scene_json = serde_json::json!({ "roi": rois });
        if drop_object && !wrong {
            let (bi, mi, _) = clouds[0];
            if sky[bi].colors.len() == sky[bi].matrices.len() {
                sky[bi].colors.remove(mi);
            }
            sky[bi].matrices.remove(mi);
        }
    }
    if terrain_kinds::draws(&scene) {
        terrain_kinds::break_solids(&scene, &terrain.scene, &mut batches);
        scene_json = terrain_kinds::scene(&scene, &terrain.scene, &batches, &sky, &cam);
        scene_json["camera"] = cam_json.clone().expect("terrain camera");
    }
    batches.extend(sky);
    // River ribbons of `buildScene` (R-CLAUDE-R3D-RZEKI-GPU): `fog: false`,
    // no shadows; under the fog of war hidden on unknown hexes
    // (`isHidden`, `scene.ts:3256`).
    let ribbons = session_river_ribbons(&compact.compact).expect("river ribbons");
    let river_fog = if fog_scene {
        RiverFog::from_sets(
            &fog_sets,
            full.view
                .hexes
                .iter()
                .map(|h| HexCoord::new(h.coord.q, h.coord.r)),
            false,
            None,
        )
    } else {
        RiverFog::off()
    };
    let rivers = river_batches(&ribbons, &river_fog);
    assert!(rivers
        .iter()
        .all(|b| !receives_fog(b) && !receives_shadow(b)));
    let river_count = rivers.len();
    if scene == "rivers" {
        assert!(river_count >= 2, "river scene draws ribbons");
        // ROIs from the full ribbons, also in the negative test below.
        scene_json = serde_json::json!({
            "roi": river_rois(&ribbons, &rivers, &cam),
            "camera": cam_json.clone().expect("rivers camera"),
        });
    }
    // `WEB_COMPARE_NO_RIVERS=1`: the frame without rivers (negative test of
    // the `rivers` ROIs).
    let zoom_rivers = zoom.as_ref().is_none_or(|z| z.flags.rivers);
    if zoom_rivers && std::env::var_os("WEB_COMPARE_NO_RIVERS").is_none() {
        batches.extend(rivers);
    }
    // Desert dunes / oases (`scene.ts:2568-2607`, styled overlays of the
    // web `buildScene`; R-CLAUDE-R3D-DEKOR-PARYTET-20261223). The web calls
    // `setFog` only in the fog scene (`entry.ts:248-251`).
    // `WEB_COMPARE_NO_DESERT=1`: the frame without them (measurement before).
    let zoom_decor = zoom.as_ref().is_none_or(|z| z.flags.styled_decor);
    if zoom_decor && std::env::var_os("WEB_COMPARE_NO_DESERT").is_none() {
        let desert = SessionObjects::new(&terrain_compact.compact)
            .expect("session objects")
            .desert;
        let fog = fog_scene.then_some(&fog_sets);
        batches.extend(desert_batches(&desert, fog));
    }
    // Ocean plane + frame bars are `fog: false` in the web (`scene.ts:3029`, `:3043`).
    let backdrop: Vec<_> = batches
        .iter()
        .filter(|b| b.label.starts_with("backdrop:"))
        .collect();
    let want_backdrop = if fog_scene { 0 } else { 5 };
    assert_eq!(backdrop.len(), want_backdrop, "ocean + 4 frame bars");
    assert!(backdrop.iter().all(|b| !receives_fog(b)));
    assert!(batches
        .iter()
        .filter(|b| b.label.starts_with("prism:"))
        .all(receives_fog));
    let mut object_batches = 0;
    if objects {
        // ROI from the full object set; the negative test then drops the
        // first object from the Rust frame only.
        let (objs, mut json, hexes) = object_scene(&full, &compact.compact, &scene, &cam, 0..0);
        let kind = if unit_scene_items(&scene).is_some() {
            "unit"
        } else {
            "city"
        };
        // `cities-size`: the ROI covers the city MODEL only (`city:`
        // batches, no badge / outline), so a wrong model variant is not
        // diluted by the identical stat badge above it.
        json["roi"] = if scene == CITIES_SIZE_SCENE {
            let models: Vec<MeshBatch> = objs
                .iter()
                .filter(|b| b.label.starts_with("city:"))
                .cloned()
                .collect();
            object_rois(&models, &hexes, &cam, kind)
        } else {
            object_rois(&objs, &hexes, &cam, kind)
        };
        if high {
            let ids: Vec<String> = json[if kind == "unit" { "units" } else { "cities" }]
                .as_array()
                .expect("objects")
                .iter()
                .map(|o| o["id"].as_str().expect("id").to_owned())
                .collect();
            let rois = shadow_rois(&full, &objs, &ids, &hexes, &cam, kind);
            json["roi"].as_array_mut().expect("roi").extend(rois);
        }
        let mut objs = objs;
        let mut drop = 0..usize::from(drop_object);
        if scene == models::GALLEY {
            let (rois, dropped) = models::galley_hulls(&mut objs, &cam);
            json["roi"].as_array_mut().expect("roi").extend(rois);
            if !dropped.is_empty() {
                drop = dropped;
            }
        }
        if !drop.is_empty() {
            objs = object_scene(&full, &compact.compact, &scene, &cam, drop).0;
        }
        if let (true, Ok(mode)) = (high, std::env::var("WEB_COMPARE_SHADOW")) {
            shadow_negative(&mode, &mut objs, &mut effects);
        }
        object_batches = objs.len();
        assert!(object_batches > 0, "objects drawn");
        batches.extend(objs);
        json["camera"] = cam_json.clone().expect("object camera");
        scene_json = json;
    }
    if scene == "borders" {
        let (borders, mut json) = border_scene(&full, &cam);
        // `WEB_COMPARE_DROP_OBJECT=1` (negative test): the border bands are
        // left out of the Rust frame only (web scene and ROI keep them).
        let borders = if std::env::var_os("WEB_COMPARE_DROP_OBJECT").is_some() {
            report("WEB COMPARE: negative test, border bands left out of the Rust frame");
            assert_eq!(borders.len(), 4, "identity + relation band of 2 owners");
            Vec::new()
        } else {
            borders
        };
        object_batches = borders.len();
        assert!(
            object_batches == 4 || std::env::var_os("WEB_COMPARE_DROP_OBJECT").is_some(),
            "identity + relation band of 2 owners"
        );
        batches.extend(borders);
        json["camera"] = cam_json.clone().expect("borders camera");
        scene_json = json;
    }
    let fog_off = session_fog_sets(&compact.compact, false).expect("fog off");
    if scene == "fog_objects" {
        let camps = fog_camp_hexes();
        let draw = |fog: &FogSets| {
            let mut b = map_object_scene_batches(&full, &compact.compact, fog);
            b.extend(camp_batches(&full, &camps, fog));
            b
        };
        let all = draw(&fog_sets);
        for (k, (q, r)) in focus.iter().enumerate() {
            let h = HexCoord::new(*q, *r);
            let dimmed = !fog_sets.visible.contains(&h) && fog_sets.explored.contains(&h);
            assert_eq!(dimmed, k + 1 < focus.len(), "fog of {q},{r}");
        }
        scene_json["mapObjects"] = true.into();
        scene_json["depositEra"] = 1.into();
        scene_json["camps"] = camps
            .iter()
            .map(|(q, r)| serde_json::json!({ "q": q, "r": r }))
            .collect();
        scene_json["roi"] = object_rois(&in_focus(&all, &full, &focus), &focus, &cam, "fog_object");
        scene_json["camera"] = cam_json.clone().expect("fog_objects camera");
        let objs = if drop_object {
            report("WEB COMPARE: negative test, objects undimmed in the Rust frame");
            draw(&fog_off)
        } else {
            all
        };
        object_batches = objs.len();
        batches.extend(objs);
    }
    if scene == "borders_multi" {
        let map: serde_json::Value = serde_json::from_str(&game_map_json(&full)).expect("map");
        let cities: serde_json::Value = STATES
            .iter()
            .map(|s| serde_json::json!({ "ownerId": s.0, "q": s.3 .0, "r": s.3 .1, "population": s.4 }))
            .collect();
        let owners: serde_json::Value = STATES
            .iter()
            .map(|s| serde_json::json!({ "ownerId": s.0, "civ": s.1, "relation": s.2 }))
            .collect();
        let engine = engine_inputs(&serde_json::json!({
            "kind": "territory", "map": map, "cities": cities, "owners": owners,
        }));
        let defect = if drop_object {
            BorderDefect::Missing
        } else if std::env::var_os("WEB_COMPARE_WRONG_COLOR").is_some() {
            BorderDefect::WrongColor
        } else if std::env::var_os("WEB_COMPARE_WRONG_RELATION").is_some() {
            BorderDefect::WrongRelation
        } else {
            BorderDefect::None
        };
        let borders = states_scene(&full, &engine, defect);
        let want = 2 * (STATES.len() - usize::from(defect == BorderDefect::Missing));
        assert_eq!(borders.len(), want, "identity + relation band per state");
        object_batches = borders.len();
        batches.extend(borders);
        report(&format!("WEB COMPARE states: colours {}", engine["colors"]));
        scene_json = serde_json::json!({
            "states": { "me": 0, "cities": cities, "owners": owners },
            "roi": contact_rois(&engine, &cam),
            "camera": cam_json.clone().expect("borders_multi camera"),
        });
    }
    if let Some(spec) = &march {
        let map: serde_json::Value = serde_json::from_str(&game_map_json(&full)).expect("map");
        let units: serde_json::Value = spec
            .units
            .iter()
            .map(|((id, owner, left, max, type_id, category), (q, r))| {
                serde_json::json!({
                    "id": id.to_string(), "ownerId": owner, "typeId": type_id,
                    "category": category, "q": q, "r": r, "ruch": max, "ruchLeft": left,
                    "hp": 10
                })
            })
            .collect();
        let order = serde_json::json!({
            "units": units,
            "unitId": spec.units[0].0 .0.to_string(),
            "dest": { "q": spec.dest.0, "r": spec.dest.1 },
        });
        let mut request = order.clone();
        request["kind"] = "march".into();
        request["map"] = map;
        let engine = engine_inputs(&request);
        assert_eq!(engine["arrived"], scene == "unit_moved", "{engine}");
        assert_eq!(engine["route"].is_null(), scene == "unit_moved", "{engine}");
        let [own, others, overlays] =
            march_scene(&compact.compact, spec, &engine, &cam, MarchDefect::None);
        let plate = format!("plate:{}", spec.units[0].0 .0);
        let mut token: Vec<MeshBatch> = own.clone();
        token.extend(
            overlays
                .iter()
                .filter(|b| b.label.starts_with(&plate))
                .cloned(),
        );
        let (sq, sr) = spec.units[0].1;
        let mut rois = vec![
            roi_json(
                "unit_figure",
                batches_box(&figure_batches(&own), &cam).expect("figure drawn"),
            ),
            roi_json(
                "unit_token",
                batches_box(&token, &cam).expect("token drawn"),
            ),
            roi_json(&format!("left_hex@{sq},{sr}"), hex_box((sq, sr), &cam)),
            roi_json(SELECTION_LABEL, label_box(&overlays, SELECTION_LABEL, &cam)),
        ];
        if scene == "unit_march" {
            rois.push(roi_json(
                ROUTE_LABEL,
                label_box(&overlays, ROUTE_LABEL, &cam),
            ));
        } else {
            // One ROI per reach disc: a single missing or extra disc stays
            // inside the thresholds of the box of the whole reach.
            for h in hex_list(&engine["reachable"]) {
                let (x, z) = axial_to_world(h, HEX_R);
                let centre = Vec3::new(x, ANCHOR_Y, z);
                let inside = project_to_pixel(centre, &cam, FRAME_W, FRAME_H).is_some_and(|p| {
                    (ROI_MIN..f64::from(FRAME_W) - ROI_MIN).contains(&p[0])
                        && (ROI_MIN..f64::from(FRAME_H) - ROI_MIN).contains(&p[1])
                });
                if inside {
                    let label = format!("{HIGHLIGHT_LABEL}@{},{}", h.q, h.r);
                    rois.push(roi_json(&label, hex_box((h.q, h.r), &cam)));
                }
            }
            assert!(rois.len() > 14, "reach discs in the frame");
        }
        scene_json = serde_json::json!({
            "march": order,
            "roi": rois,
            "camera": cam_json.clone().expect("march camera"),
        });
        let defect = if drop_object {
            MarchDefect::AtStart
        } else if std::env::var_os("WEB_COMPARE_WRONG_FACING").is_some() {
            MarchDefect::WrongFacing
        } else {
            MarchDefect::None
        };
        let drawn = if defect == MarchDefect::None {
            [own, others, overlays]
        } else {
            march_scene(&compact.compact, spec, &engine, &cam, defect)
        };
        let drawn: Vec<MeshBatch> = drawn.into_iter().flatten().collect();
        object_batches = drawn.len();
        batches.extend(drawn);
    }
    if map_objects {
        let all = map_object_scene_batches(&full, &compact.compact, &fog_off);
        let kind = scene.trim_end_matches('s');
        // `metals`: ROI per shown deposit; a hidden one (iron at era 2)
        // draws nothing in both renderers, its ROI is the hex prism box.
        type Indexed = Vec<(usize, (i32, i32))>;
        let (shown, hidden): (Indexed, Indexed) = focus
            .iter()
            .copied()
            .enumerate()
            .partition(|(k, _)| scene != "metals" || zloze_visible(METALS[*k], DEPOSIT_ERA));
        let shown: Vec<(i32, i32)> = shown.into_iter().map(|(_, h)| h).collect();
        let all = in_focus(&all, &full, &focus);
        let mut rois = if scene == SMALL_OBJECTS_SCENE {
            let named: Vec<_> = SMALL_OBJECTS.into_iter().zip(focus.clone()).collect();
            clump_rois(&all, &named, &cam)
        } else {
            object_rois(&all, &shown, &cam, kind)
        };
        for (_, (q, r)) in &hidden {
            rois.as_array_mut().expect("roi array").push(roi_json(
                &format!("hidden_metal@{q},{r}"),
                hex_box((*q, *r), &cam),
            ));
        }
        scene_json = serde_json::json!({
            "mapObjects": true,
            "depositEra": DEPOSIT_ERA,
            "roi": rois,
            "camera": cam_json.clone().expect("object camera"),
        });
        let rust = rust_full.as_ref().expect("rust objects");
        let objs = map_object_scene_batches(rust, &fixture::compact(rust).compact, &fog_off);
        object_batches = objs.len();
        assert!(object_batches > 0, "map objects drawn");
        batches.extend(objs);
    }
    let models_scene = match (relief, scene.as_str()) {
        (Some(hidden), _) => Some(models::relief_scene(&full, &compact.compact, &cam, hidden)),
        (None, models::PLATES) => Some(models::plates_scene(&compact.compact, &cam)),
        (None, models::TERRACES) => Some(models::terraces_scene(
            &full,
            &terrain.scene,
            &cam,
            &mut batches,
        )),
        (None, s) if models::draws_map_objects(s) => {
            Some(models::map_scene(&full, &scene, &cam, &mut batches))
        }
        (None, s) if catalog::draws(s) => Some(catalog::scene(&full, s, &cam)),
        (None, s) if unit_sets::draws(s) => Some(unit_sets::scene(&compact.compact, s, &cam)),
        (None, s) if walls::draws(s) => Some(walls::scene(&full, s, &cam, high)),
        (None, s) if ruins::draws(s) => Some(ruins::scene(&full, s, &cam)),
        _ => None,
    };
    if let Some((objs, mut json)) = models_scene {
        json["camera"] = cam_json.clone().expect("models camera");
        scene_json = json;
        object_batches = objs.len();
        batches.extend(objs);
    }
    if revolt::draws(&scene) {
        let (objs, mut json) = revolt::scene(&full, &scene, &cam, drop_object);
        if let Some(cam) = &cam_json {
            json["camera"] = cam.clone();
        }
        scene_json = json;
        object_batches = objs.len();
        batches.extend(objs);
    }
    if scene == "camps" {
        let all = camp_batches(&full, &focus, &fog_off);
        scene_json = serde_json::json!({
            "camps": focus.iter().map(|&(q, r)| serde_json::json!({ "q": q, "r": r })).collect::<Vec<_>>(),
            "roi": object_rois(&all, &focus, &cam, "camp"),
            "camera": cam_json.clone().expect("camps camera"),
        });
        let objs = if drop_object {
            camp_batches(&full, &focus[1..], &fog_off)
        } else {
            all
        };
        object_batches = objs.len();
        assert!(object_batches > 0 || drop_object, "camps drawn");
        batches.extend(objs);
    }
    if let Some(items) = wonder_scene_items(&scene) {
        let all = wonder_scene_batches(&full, items, &focus);
        scene_json = serde_json::json!({
            "wonders": items.iter().zip(&focus).map(|(&(id, owner, ruin), &(q, r))| serde_json::json!({
                "wonderId": id, "q": q, "r": r, "ownerId": owner, "ruin": ruin
            })).collect::<Vec<_>>(),
            "roi": object_rois(&all, &focus, &cam, "wonder"),
            "camera": cam_json.clone().expect("wonders camera"),
        });
        let objs = if drop_object {
            wonder_scene_batches(&full, &items[1..], &focus[1..])
        } else {
            all
        };
        object_batches = objs.len();
        assert!(object_batches > 0, "wonders drawn");
        batches.extend(objs);
    }
    if scene == "coast" {
        let mut rois: Vec<serde_json::Value> = focus
            .iter()
            .map(|&(q, r)| roi_json(&format!("coast@{q},{r}"), hex_box((q, r), &cam)))
            .collect();
        rois.extend(coast_layer_rois(
            &compact.compact,
            CoastLayerKind::WaterPool,
            &cam,
        ));
        scene_json = serde_json::json!({
            "roi": rois,
            "camera": cam_json.clone().expect("coast camera"),
        });
    }
    if scene == "shore" {
        let mut rois: Vec<serde_json::Value> = focus
            .iter()
            .map(|&(q, r)| roi_json(&format!("shore@{q},{r}"), hex_box((q, r), &cam)))
            .collect();
        rois.extend(coast_layer_rois(
            &compact.compact,
            CoastLayerKind::WaterTongue,
            &cam,
        ));
        scene_json = serde_json::json!({
            "roi": rois,
            "camera": cam_json.clone().expect("shore camera"),
        });
    }
    if let Some(s) = large {
        scene_json = serde_json::json!({
            "roi": large_maps::rois(s, &cam),
            "camera": cam_json.clone().expect("large map camera"),
            "opts": { "mapDetailQuality": web_detail(s.detail) },
        });
    }
    if scene == "selection" {
        let (all, mut json) = selection_scene(&compact.compact, focus[0], false);
        json["roi"] = serde_json::Value::Array(
            [SELECTION_LABEL, HIGHLIGHT_LABEL, ROUTE_LABEL]
                .iter()
                .map(|l| roi_json(l, label_box(&all, l, &cam)))
                .collect(),
        );
        json["camera"] = cam_json.clone().expect("selection camera");
        scene_json = json;
        let objs = if drop_object {
            selection_scene(&compact.compact, focus[0], true).0
        } else {
            all
        };
        object_batches = objs.len();
        batches.extend(objs);
    }
    if scene == MOVE_RANGE_SCENE {
        assert!(!drop_object, "move_range: WEB_COMPARE_DROP_LABEL instead");
        let (objs, mut json) = move_range_scene(&full, &compact.compact, &cam);
        json["camera"] = cam_json.clone().expect("move_range camera");
        scene_json = json;
        object_batches = objs.len();
        batches.extend(objs);
    }
    if scene == marks::SIEGE_SCENE || scene == marks::BUILD_SCENE {
        assert!(!drop_object, "{scene}: WEB_COMPARE_DROP_LABEL instead");
        let (objs, json) = if scene == marks::SIEGE_SCENE {
            marks::siege_scene(&full, &compact.compact, &cam, high, &mut effects)
        } else {
            let (objs, mut json) = marks::build_scene(&full, &compact.compact, &cam);
            json["camera"] = cam_json.clone().expect("build camera");
            (objs, json)
        };
        scene_json = json;
        object_batches = objs.len();
        batches.extend(objs);
    }
    if scene == "culture_religion_range" || scene == "city_okolica" || scene == "worker_fields" {
        let cam_entry = cam_json.clone().expect("overlay camera");
        let (objs, mut json) = match scene.as_str() {
            "culture_religion_range" => {
                let json = culture_religion_scene(&full, &focus, &cam, false).1;
                (
                    culture_religion_scene(&full, &focus, &cam, drop_object).0,
                    json,
                )
            }
            "city_okolica" => {
                let json = okolica_scene(&full, focus[0], &cam, false).1;
                (okolica_scene(&full, focus[0], &cam, drop_object).0, json)
            }
            _ => worker_scene(&full, focus[0], &cam, drop_object),
        };
        if drop_object {
            report("WEB COMPARE: negative test, first overlay left out of the Rust frame");
        }
        object_batches = objs.len();
        batches.extend(objs);
        json["camera"] = cam_entry;
        scene_json = json;
    }
    if scene == "trade_routes" {
        let (objs, mut json) = trade_scene(&full, &cam, drop_index);
        object_batches = objs.len();
        batches.extend(objs);
        json["camera"] = cam_json.clone().expect("trade camera");
        scene_json = json;
    }
    // The `frame` negative test of the `hidpi_*` scenes draws at CSS size.
    let drawn = match (hidpi_scale, hidpi::negative()) {
        (Some(_), hidpi::Negative::Frame) => (FRAME_W, FRAME_H),
        _ => (frame_w, frame_h),
    };
    if let Some(z) = &zoom {
        let (objs, mut json) =
            label_scene(&full, &compact.compact, z, (frame_w, frame_h), drop_object);
        if let Some(s) = hidpi_scale {
            hidpi::finish(&objs, &mut json, &full, &compact.compact, z, s, drawn);
        }
        object_batches = objs.len();
        batches.extend(objs);
        scene_json = json;
    }
    if let Some(s) = &signs {
        let (objs, json) = sign_scene(&compact.compact, s, drop_object);
        object_batches = objs.len();
        batches.extend(objs);
        scene_json = json;
    }
    if scene == OWNER_SCENE {
        let (objs, mut json) = owner_scene(&full, &cam, drop_object);
        object_batches = objs.len();
        batches.extend(objs);
        json["camera"] = cam_json.clone().expect("owner camera");
        scene_json = json;
    }
    if scene == DEFERRED_SCENE {
        let (objs, mut json) = deferred_scene(&full, &cam, drop_object);
        object_batches = objs.len();
        batches.extend(objs);
        json["camera"] = cam_json.clone().expect("deferred token camera");
        scene_json = json;
    }
    if scene == "rivers" && std::env::var_os("WEB_COMPARE_RIVER_OVERLAY").is_some() {
        let (objs, json) = river_overlay(&full, &compact.compact, &cam);
        object_batches = objs.len();
        batches.extend(objs);
        for (k, v) in json {
            scene_json[k] = v;
        }
    }
    // A batch outside `WEB_SHADOW_FLAGS` casts and receives by the fallback rule
    // alone, whatever the web mesh says: every family of a scene that can do
    // either needs a row with what the web draws. `camp:` has one too, although
    // only this file draws a camp: the web merges it (`main.ts:3410`), so it
    // casts but shows no shadow, like the improvements.
    let unlisted: Vec<&str> = batches
        .iter()
        .filter(|b| casts_shadow(b) || receives_shadow(b))
        .filter(|b| web_shadow_flags(&b.label).is_none())
        .map(|b| b.label.as_str())
        .collect();
    assert!(unlisted.is_empty(), "no web shadow flags for {unlisted:?}");
    if let (Some(_), Some(z)) = (hidpi_scale, &zoom) {
        hidpi::lines(&mut batches, &mut scene_json, z, (frame_w, frame_h), |b| {
            render_batches_with(&ctx, frame_w, frame_h, b, &cam, &lights, clear, &effects)
                .expect("render")
        });
    }
    scene_json["terrainTriangles"] = ground_triangles.into();
    // `buildScene` options: the own preset of a cloud scene, or low + low.
    if cloud_preset.is_some() || tier == QualityTier::Low {
        scene_json["opts"] = serde_json::json!({
            "renderQuality": web_tier(tier),
            "mapDetailQuality": web_detail(detail),
        });
    }
    if tier == QualityTier::Low {
        scene_json["lowQuality"] = low_quality_json(
            &quality_effects(tier, detail, (map_w, map_h)),
            effects.shadow.is_some(),
            samples > 1,
            drawn_clouds,
            drawn_coast,
        );
    }
    if large.is_some() {
        let counts = large_maps::draw_counts(&batches);
        report(&format!("WEB COMPARE: scene {scene:?} simplify {counts}"));
        scene_json["simplify"] = counts;
    }
    scene_json["drawOrder"] = draw_order_json(&batches, &cam, (frame_w, frame_h));
    if let Some(name) = CHANGED_OBJECTS_ENV
        .iter()
        .find(|name| std::env::var_os(name).is_some())
    {
        scene_json["webOnlyAllowed"] = serde_json::json!(name);
    }
    if scene == "trade_routes" && drop_index.is_some() {
        // The dropped arc is transparent, unlike the map objects.
        scene_json["webOnlyAllowed"] = serde_json::json!("WEB_COMPARE_DROP_INDEX");
    }
    if scene == OWNER_SCENE && std::env::var_os("WEB_COMPARE_WRONG_RELATION").is_some() {
        // The war ring of the enemy, a transparent object, is gone.
        scene_json["webOnlyAllowed"] = serde_json::json!("WEB_COMPARE_WRONG_RELATION");
    }
    let draw = |effects: &FrameEffects, lights: &SceneLights| {
        let img = render_batches_with(
            &ctx, drawn.0, drawn.1, &batches, &cam, lights, clear, effects,
        )?;
        Ok::<_, GpuError>(if drawn == (frame_w, frame_h) {
            img
        } else {
            hidpi::stretch(&img, (frame_w, frame_h))
        })
    };
    if unit_sets::draws(&scene) {
        let alone = |b: &[MeshBatch]| {
            render_batches_with(&ctx, frame_w, frame_h, b, &cam, &lights, clear, &effects)
                .expect("token frame")
                .data
        };
        let roi = scene_json["roi"].as_array_mut().expect("roi");
        let details = unit_sets::detail_rois(&compact.compact, &scene, roi, alone);
        roi.extend(details);
    }
    let img = draw(&effects, &lights).expect("render");
    let again = draw(&effects, &lights).expect("render 2");
    assert_eq!(img.data, again.data, "deterministic frame");
    assert_eq!(stats.hexes, (map_w * map_h) as usize);
    let dir = out_dir();
    img.save_png(&dir.join("rust.png")).expect("png");
    // The same frame fully lit (no shadows) and fully shadowed (sun light 0):
    // the two ends of the shadow layer of compare.mjs.
    let has_layer = |r: &serde_json::Value| r.get("layer").is_some();
    let rois = scene_json["roi"].as_array();
    if rois.is_some_and(|r| r.iter().any(has_layer)) {
        let open = FrameEffects {
            shadow: None,
            ..effects
        };
        let mut no_sun = lights;
        no_sun.directional[0].color = [0.0; 3];
        for (name, l) in [("rust_lit.png", &lights), ("rust_dark.png", &no_sun)] {
            let img = draw(&open, l).expect("shadow layer frame");
            img.save_png(&dir.join(name)).expect("png");
        }
    }
    let json = game_map_json(&full);
    std::fs::write(dir.join("map.json"), &json).expect("map.json");
    std::fs::write(dir.join("scene.json"), scene_json.to_string()).expect("scene.json");
    let background = img
        .data
        .as_chunks::<4>()
        .0
        .iter()
        .filter(|p| **p == BACKGROUND)
        .count();
    report(&format!(
        "WEB COMPARE: scene {scene:?} map {map_w}x{map_h} frame {frame_w}x{frame_h}, river batches \
         {river_count}, object batches {object_batches}, background px {background}, written {}",
        dir.display()
    ));
    assert!(background < (frame_w * frame_h) as usize, "map visible");
}

// ---------------------------------------------------------------------------
// Labels at the camera zoom limits (R-CLAUDE-R3D-D1-ETYKIETY-SKALA-ZOOM).
// ---------------------------------------------------------------------------

/// The `labels_*` scenes.
const LABEL_SCENES: [&str; 6] = [
    "labels_min_city",
    "labels_min_unit",
    "labels_max",
    "labels_min_icons",
    "labels_min_fields",
    "labels_max_icons",
];

/// Whether a label scene is at `maxDist` (else at `minDist`).
fn label_zoom_out(scene: &str) -> bool {
    scene.starts_with("labels_max")
}

/// Window of `labels_max` in CSS px (4K): at `maxDist` = 320 a city badge is
/// 0.7176 world units tall, i.e. below one pixel in a 640 x 400 window; such
/// a frame would say nothing about its size.
const LABEL_MAX_CSS: (u32, u32) = (3840, 2160);

/// Window of `labels_max_icons` in CSS px (8K): the smallest label, the stack
/// badge (0.38 world units), is 2 px at 4K, and leaving it out moved no ROI
/// over the thresholds there.
const LABEL_MAX_ICONS_CSS: (u32, u32) = (7680, 4320);

/// CSS size of the window of a scene (`scene.json` `frame`, read by run.sh).
fn label_css(scene: &str) -> (u32, u32) {
    if scene == "labels_max_icons" {
        LABEL_MAX_ICONS_CSS
    } else if label_zoom_out(scene) {
        LABEL_MAX_CSS
    } else if scene == OWNER_SCENE || scene == DEFERRED_SCENE {
        OWNER_CSS
    } else {
        (FRAME_W, FRAME_H)
    }
}

/// Drawing buffer of a scene: CSS size x pixel ratio, as three.js
/// `setPixelRatio` / `setSize` (`Math.floor`). The label scenes apply the
/// zoom ladder `effectivePixelRatio(2.0, pixelRatioMul)` (`scene.ts:3243`,
/// `devicePixelRatio` 1, `pixelRatioMax` 2 in medium and high).
fn label_frame(scene: &str) -> (u32, u32) {
    let (w, h) = label_css(scene);
    if !LABEL_SCENES.contains(&scene) {
        return (w, h);
    }
    let level = if label_zoom_out(scene) {
        ZoomLodLevel::L4
    } else {
        ZoomLodLevel::L0
    };
    let ratio = effective_pixel_ratio(2.0, zoom_lod_flags(level, true).pixel_ratio_mul, Some(1.0));
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    let px = |v: u32| (f64::from(v) * ratio).floor() as u32;
    (px(w), px(h))
}

/// Camera, zoom level and labelled objects of a `labels_*` scene.
struct LabelZoom {
    cam: WebInitialCamera,
    dist: f64,
    zoom_out: bool,
    level: ZoomLodLevel,
    flags: ZoomLodFlags,
    css: (u32, u32),
    cities: Vec<(i32, i32)>,
    units: Vec<(i32, i32)>,
    marks: LabelMarks,
    /// `labels_max_icons`: the meshes of the tokens (model, ring, stat plate)
    /// are left out on both sides (`scene.json` `hideTokens`). At `maxDist`
    /// their parts are 1-2 px large and share the ROI of the icons, so the
    /// ROI would measure the mesh rasterisation, not the icons; the meshes
    /// and plates are measured by `labels_max`.
    hide_tokens: bool,
    /// Device scale the badge canvases are painted at (`devicePixelRatio`).
    badge_dpr: f64,
}

/// Yields of one hex: `(hex, [zywnosc, praca, handel], worked)`.
type YieldTile = ((i32, i32), [f64; 3], bool);

/// The label sprites besides badges and plates: stack display of the units
/// (`StackDisplayInfo`) and the field labels.
#[derive(Default)]
struct LabelMarks {
    /// `badgeByRepId`: unit id, count.
    stack: Vec<(u64, u32)>,
    /// `starvingRepIds`.
    starving: Vec<u64>,
    /// `goldDeficitRepIds`.
    gold: Vec<u64>,
    /// `workedByOwner`: hex, owner (the player is 0).
    workers: Vec<((i32, i32), i32)>,
    /// Yields of the city surroundings; the first hex is the city hex.
    yields: Vec<YieldTile>,
}

impl LabelMarks {
    fn len(&self) -> usize {
        self.stack.len()
            + self.starving.len()
            + self.gold.len()
            + self.workers.len()
            + self.yields.len()
    }
}

/// The first neighbour of `(q, r)` that shows field labels (not `Morze` /
/// `Gory`).
fn field_neighbour(full: &fixture::FullMap, (q, r): (i32, i32)) -> (i32, i32) {
    let w = i32::try_from(full.view.width).unwrap();
    [(q + 1, r), (q - 1, r)]
        .into_iter()
        .find(|&(q, r)| {
            let t = full.terrain[usize::try_from(r * w + q).unwrap()];
            !matches!(t, vm::Terrain::Morze | vm::Terrain::Gory)
        })
        .expect("fixture: a land neighbour")
}

/// Camera distances of the `hiddenParts` comparison (both limits included).
const PART_LOD_DISTS: [f64; 7] = [8.0 / 3.0, 11.0, 22.0, 45.0, 90.0, 180.0, 320.0];

/// Height of a label centre above the hex floor and its vertical NDC in the
/// `labels_min_*` scenes. At `minDist` the camera is 2.10 above the floor
/// and the badge centre 1.75, so the whole badge never fits in the frame;
/// the camera target puts its middle in the upper part of the frame.
const BADGE_VIEW: (f64, f64) = (1.75, 0.35);
const PLATE_VIEW: (f64, f64) = (1.36, 0.0);
/// Worker icon and yield label (`labels_min_fields`): just above the floor.
const FIELD_VIEW: (f64, f64) = (0.75, 0.0);

/// The game camera wheeled to a zoom limit: `CameraController` of the map,
/// `wheel` events until the clamp (`camera.ts:154-161`, `:215-220`), then a
/// pan (`focusAt`) to the labels.
fn label_zoom(full: &fixture::FullMap, scene: &str) -> LabelZoom {
    let (w, h) = (full.view.width, full.view.height);
    let css = label_css(scene);
    let zoom_out = label_zoom_out(scene);
    let mut marks = LabelMarks::default();
    let (cities, units): (Vec<_>, Vec<_>) = match scene {
        "labels_min_icons" => {
            // Both causes on one unit: the paired icons (0.58, x -0.30 / +0.30).
            marks.stack = vec![(101, 3)];
            marks.starving = vec![101];
            marks.gold = vec![101];
            (Vec::new(), flat_hexes(full, 1))
        }
        "labels_min_fields" => {
            let a = flat_hexes(full, 1)[0];
            marks.workers = vec![(a, 0)];
            marks.yields = vec![(field_neighbour(full, a), [2.0, 1.0, 3.0], true)];
            (Vec::new(), Vec::new())
        }
        "labels_max_icons" => {
            // One cause (0.85): 102 skull, 103 coin; both: 104.
            let at = flat_hexes(full, UNITS.len() + 5);
            let f = &at[UNITS.len()..];
            marks.stack = vec![(101, 3), (104, 12)];
            marks.starving = vec![102, 104];
            marks.gold = vec![103, 104];
            marks.workers = vec![(f[0], 0), (f[1], 1), (f[2], 2)];
            marks.yields = vec![
                (f[3], [2.0, 1.0, 3.0], true),
                (f[4], [1.0, 2.0, 0.0], false),
            ];
            (Vec::new(), at[..UNITS.len()].to_vec())
        }
        "labels_min_city" => (flat_hexes(full, 1), Vec::new()),
        "labels_min_unit" => (Vec::new(), flat_hexes(full, 1)),
        _ => {
            let at = flat_hexes(full, CITIES.len() + UNITS.len());
            (at[..CITIES.len()].to_vec(), at[CITIES.len()..].to_vec())
        }
    };
    let rect = ClientRect {
        left: 0.0,
        top: 0.0,
        width: f64::from(css.0),
        height: f64::from(css.1),
    };
    let mut ctl = CameraController::for_world_map(w, h, rect);
    let delta = if zoom_out { 100.0 } else { -100.0 };
    for _ in 0..200 {
        ctl.wheel(rect.width / 2.0, rect.height / 2.0, delta, &NoGate);
    }
    let dist = ctl.focus_state().dist;
    let (lo, hi) = ctl.dist_limits();
    // `minDist = 8 / 3`, `maxDist = max(320, 24 * 1.85 * 1.2)` (main.ts:2194-2199).
    assert_eq!((lo, hi), (8.0 / 3.0, 320.0));
    assert_eq!(dist, if zoom_out { hi } else { lo });
    let (x, z) = {
        let fields: Vec<(i32, i32)> = (marks.workers.iter().map(|w| w.0))
            .chain(marks.yields.iter().map(|y| y.0))
            .collect();
        let at = cities.first().or(units.first()).or(fields.first());
        let at = at.expect("a label");
        let (x, z) = axial_to_world(HexCoord::new(at.0, at.1), HEX_R);
        if cities.is_empty() && units.is_empty() {
            // Between the worker icon and the yield label of the next hex.
            let to = axial_to_world(HexCoord::new(fields[1].0, fields[1].1), HEX_R);
            (f64::midpoint(x, to.0), f64::midpoint(z, to.1))
        } else {
            (x, z)
        }
    };
    if !zoom_out {
        // Target z that shows a point of height `y` over the hex centre at
        // vertical NDC `k`.
        let (y, k) = if !units.is_empty() {
            PLATE_VIEW
        } else if cities.is_empty() {
            FIELD_VIEW
        } else {
            BADGE_VIEW
        };
        let el = 52.0_f64.to_radians();
        let down = dist * el.sin() - y;
        let kt = k * 25.0_f64.to_radians().tan();
        let ahead = down * (el.cos() + kt * el.sin()) / (el.sin() - kt * el.cos());
        ctl.focus_at(x, z + ahead - dist * el.cos(), None);
    }
    let pick = ctl.pick_camera(far_clip_roblox(w, h));
    let lod = zoom_lod_for_camera(dist, lo, hi, true);
    LabelZoom {
        cam: WebInitialCamera {
            pick,
            cam_dist: dist,
            target: (pick.target_x, pick.target_z),
            game: true,
        },
        dist,
        zoom_out,
        level: lod.level,
        flags: lod.flags,
        css,
        cities,
        units,
        marks,
        hide_tokens: scene == "labels_max_icons",
        badge_dpr: 1.0,
    }
}

/// Screen box (drawing buffer px) of every vertex of `batches`; unlike
/// [`instance_boxes`] not limited to the frame constants, and a point outside
/// the depth range is an error (the label must be in front of the camera).
fn label_px_box(batches: &[MeshBatch], cam: &WebInitialCamera, (w, h): (u32, u32)) -> [f64; 4] {
    let mut bb = [f64::MAX, f64::MAX, f64::MIN, f64::MIN];
    for b in batches {
        for m in &b.matrices {
            for v in b.positions.as_chunks::<3>().0 {
                let at = |r: usize| {
                    f64::from(m[r]) * f64::from(v[0])
                        + f64::from(m[4 + r]) * f64::from(v[1])
                        + f64::from(m[8 + r]) * f64::from(v[2])
                        + f64::from(m[12 + r])
                };
                let [x, y] = project_to_pixel(Vec3::new(at(0), at(1), at(2)), cam, w, h)
                    .expect("label vertex in the depth range");
                bb = [bb[0].min(x), bb[1].min(y), bb[2].max(x), bb[3].max(y)];
            }
        }
    }
    assert!(bb[0] < bb[2], "label drawn");
    bb
}

/// `batches` of one label scaled by `s` about the label origin.
#[allow(clippy::cast_possible_truncation)]
fn scale_label(batches: &mut [MeshBatch], s: f64) {
    let c = batches[0].matrices[0];
    let s = s as f32;
    for m in batches.iter_mut().flat_map(|b| &mut b.matrices) {
        for k in 0..3 {
            for col in 0..3 {
                m[col * 4 + k] *= s;
            }
            m[12 + k] = c[12 + k] + (m[12 + k] - c[12 + k]) * s;
        }
    }
}

/// Unit ids as the web strings.
fn ids(v: &[u64]) -> Vec<String> {
    v.iter().map(ToString::to_string).collect()
}

/// `[id, count]` entries of a web `Map`.
fn pairs(v: &[(u64, u32)]) -> Vec<(String, u32)> {
    v.iter().map(|(id, n)| (id.to_string(), *n)).collect()
}

/// The sprites of [`LabelMarks`] through the production path (the token
/// overlays of `MapUnitRenderer::sync`, `sync_worker_field_overlay`,
/// `build_city_okolica_overlay` → `gpu::label_sprites`) and the `fields`
/// entry of `scene.json`. The range tints of the surroundings overlay are
/// not labels; both sides leave them out.
fn mark_sprites(
    full: &fixture::FullMap,
    objects: &SessionObjects,
    marks: &LabelMarks,
) -> (Vec<SpriteDraw>, serde_json::Value) {
    let map = okolica_map(&full.view, &full.hex_state).expect("okolica map");
    let mut out = unit_label_sprites(&objects.units, &mut UnitLabelTextures::default())
        .expect("unit label canvases");
    let worked: Vec<_> = marks
        .workers
        .iter()
        .map(|&(hex, owner)| (hex, f64::from(owner)))
        .collect();
    if let Some(overlay) = sync_worker_field_overlay(&map.map, &worked, Some(0.0)) {
        let icons = worker_icon_sprites(&overlay, &mut std::collections::HashMap::new());
        out.extend(icons.expect("worker canvases"));
    }
    let mut json = serde_json::json!({
        "workers": marks.workers.iter().map(|((q, r), o)| (format!("{q},{r}"), o)).collect::<Vec<_>>(),
    });
    if let Some(&((cq, cr), ..)) = marks.yields.first() {
        let range = marks
            .yields
            .iter()
            .map(|((q, r), ..)| {
                let (dq, dr) = (q - cq, r - cr);
                dq.abs().max(dr.abs()).max((dq + dr).abs())
            })
            .max()
            .unwrap_or(0);
        let worked: Vec<(i32, i32)> = (marks.yields.iter().filter(|y| y.2).map(|y| y.0)).collect();
        let yield_of = |q: i32, r: i32| {
            let v = marks.yields.iter().find(|y| y.0 == (q, r)).map(|y| y.1);
            TileYield {
                zywnosc: v.map(|v| v[0]),
                praca: v.map(|v| v[1]),
                handel: v.map(|v| v[2]),
            }
        };
        let overlay = build_city_okolica_overlay(
            &map,
            &CityOkolicaOverlayParams {
                city_q: cq,
                city_r: cr,
                range: f64::from(range),
                worked_keys: &HexKeySet::new(&worked),
                yield_of: &yield_of,
                show_yields: Some(true),
                owner_id: Some(0.0),
            },
        )
        .expect("yield label canvases");
        out.extend(yield_label_sprites(&overlay));
        json["okolica"] = serde_json::json!({
            "cityQ": cq, "cityR": cr, "range": range,
            "workedKeys": worked.iter().map(|(q, r)| format!("{q},{r}")).collect::<Vec<_>>(),
            "yields": marks.yields.iter().map(|((q, r), v, _)| (
                format!("{q},{r}"),
                serde_json::json!({ "zywnosc": v[0], "praca": v[1], "handel": v[2] }),
            )).collect::<Vec<_>>(),
        });
    }
    (out, json)
}

/// The `labels_*` scene: cities with their badges and units with their stat
/// plates under the zoom rules of the web frame loop (`main.ts:44286-44304`),
/// through the production path (`CityStatChips::set_badge_zoom_lod` →
/// `sync_stat_chips` → `city_badge_sprites`; `unit_plate_batches`). Returns
/// the Rust batches and `scene.json`: the objects, the camera limit, one ROI
/// per label and `labelBoxes`, the exact screen boxes `entry.ts` compares
/// with the projected web labels.
///
/// Negative tests (Rust frame only, the ROI and boxes keep the labels):
/// `drop` leaves the first label of every kind out (badge, plate, stack, …);
/// `WEB_COMPARE_DROP_LABEL=<prefix>` leaves the labels starting with
/// `prefix` out; `WEB_COMPARE_LABEL_SCALE=<s>` scales every label by `s`.
fn label_scene(
    full: &fixture::FullMap,
    compact: &civ_renderer::session_map::CompactSessionMap,
    zoom: &LabelZoom,
    frame_px: (u32, u32),
    drop: bool,
) -> (Vec<MeshBatch>, serde_json::Value) {
    let cam = &zoom.cam;
    let mut frame = SessionObjectsFrame {
        hex_state: full.hex_state.clone(),
        units: Vec::new(),
        cities: Vec::new(),
        wonders: Vec::new(),
        me: 0,
        outline_kinds: outline_kinds(),
    };
    let (mut dtos, mut web_cities, mut web_units) = (Vec::new(), Vec::new(), Vec::new());
    for ((id, owner, name, pop), &(q, r)) in CITIES.iter().zip(&zoom.cities) {
        web_cities.push(serde_json::json!({
            "id": id.to_string(), "ownerId": owner, "q": q, "r": r,
            "name": name, "population": pop
        }));
        frame.cities.push(City {
            id: id.to_string(),
            owner_id: i32::try_from(*owner).unwrap(),
            q,
            r,
            population: *pop,
        });
        dtos.push(city_dto(*id, *owner, name, *pop, q, r));
    }
    for (u, &(q, r)) in UNITS.iter().zip(&zoom.units) {
        let &(id, owner, left, max, type_id, category) = u;
        frame.units.push(unit_dto(u, q, r));
        web_units.push(serde_json::json!({
            "id": id.to_string(), "ownerId": owner, "typeId": type_id,
            "category": category, "q": q, "r": r, "ruch": max, "ruchLeft": left, "hp": 10
        }));
    }
    let fog = session_fog_sets(compact, false).expect("fog off");
    let mut objects = SessionObjects::new(compact).expect("objects");
    let ext = civ_renderer::improvements::sync::ExternalInputs {
        show_resource_deposit_overlay: true,
        lama_deposit_visible: true,
        zloze_hidden: std::collections::HashSet::new(),
        deposit_overlay_suppressed: std::collections::HashSet::new(),
        preserves_hill_relief: std::collections::HashSet::new(),
    };
    objects.sync(&frame, &ext, &fog).expect("sync");
    let marks = &zoom.marks;
    let unit_id = |id: &u64| vm::UnitId::try_new(*id).unwrap();
    let stack = vm::StackViewDto {
        visible_ids: frame.units.iter().map(|u| u.id).collect(),
        badge_by_rep_id: marks.stack.iter().map(|(u, n)| (unit_id(u), *n)).collect(),
        starving_rep_ids: marks.starving.iter().map(unit_id).collect(),
        gold_deficit_rep_ids: marks.gold.iter().map(unit_id).collect(),
        vitals_by_rep_id: Vec::new(),
    };
    if marks.len() > 0 {
        objects
            .units
            .sync(&frame.units, Some(&stack))
            .expect("stack display");
    }
    // `applySmallPartLod(dist, fov, canvas.clientHeight)` (main.ts:44291, :44294).
    let cutoff = small_part_cutoff(zoom.dist, FOV_DEG, f64::from(zoom.css.1));
    let mut batches = city_batches_lod(&objects.cities, cutoff);
    batches.extend(city_outline_batches(&objects.cities));
    if !zoom.hide_tokens {
        batches.extend(unit_batches_lod(&objects.units, cutoff));
    }

    // `syncStatChip` of the city sync, then `setBadgeZoomLod(dist)` with
    // `syncStatChips` on a level change (main.ts:44302-44303).
    let ui = MapUiState::WEB_INITIAL;
    let mut chips = CityStatChips::new(Some(zoom.badge_dpr));
    chips
        .sync_after_city_models(&dtos, &objects.cities, &ui)
        .expect("badges");
    if chips.set_badge_zoom_lod(zoom.dist) {
        chips
            .sync_stat_chips(&dtos, &objects.cities, &ui)
            .expect("badge lod");
    }
    let sprites = city_badge_sprites(
        &chips,
        &objects.cities,
        Some(&BundledBadgeAssets),
        Some(zoom.badge_dpr),
        &mut std::collections::HashMap::new(),
    )
    .expect("paint");
    let mut labels: Vec<(String, Vec<MeshBatch>)> = sprites
        .iter()
        .map(|s| {
            (
                s.label.clone(),
                vec![s.batch_for_camera_world(&cam.world())],
            )
        })
        .collect();
    let plates = unit_plate_batches(&objects.units);
    let shown_plates = if zoom.hide_tokens { 0 } else { web_units.len() };
    for u in &web_units[..shown_plates] {
        let label = format!("plate:{}", u["id"].as_str().expect("id"));
        let own: Vec<MeshBatch> = plates
            .iter()
            .filter(|b| b.label.starts_with(&format!("{label}/")))
            .cloned()
            .collect();
        labels.push((label, own));
    }
    let (mark_sprites, mark_json) = mark_sprites(full, &objects, marks);
    labels.extend(mark_sprites.iter().map(|s| {
        (
            s.label.clone(),
            vec![s.batch_for_camera_world(&cam.world())],
        )
    }));
    assert_eq!(labels.len(), web_cities.len() + shown_plates + marks.len());

    let (fw, fh) = (f64::from(frame_px.0), f64::from(frame_px.1));
    let (mut rois, mut boxes) = (Vec::new(), serde_json::Map::new());
    for (label, own) in &labels {
        let b = label_px_box(own, cam, frame_px);
        // The label must be in the frame: a hidden one proves nothing.
        let (ox, oy) = (b[2].min(fw) - b[0].max(0.0), b[3].min(fh) - b[1].max(0.0));
        assert!(ox > 1.0 && oy > 1.0, "{label} in the frame: {b:?}");
        report(&format!(
            "WEB COMPARE label {label}: dist {} box {:.2},{:.2} .. {:.2},{:.2} ({:.2} x {:.2} px, visible {ox:.2} x {oy:.2})",
            zoom.dist, b[0], b[1], b[2], b[3], b[2] - b[0], b[3] - b[1],
        ));
        boxes.insert(label.clone(), serde_json::json!(b));
        let grow = |lo: f64, hi: f64, max: f64| {
            let (mut lo, mut hi) = ((lo - ROI_PAD).floor(), (hi + ROI_PAD).ceil());
            if hi - lo < ROI_MIN {
                let c = (lo + hi) / 2.0;
                lo = (c - ROI_MIN / 2.0).floor();
                hi = lo + ROI_MIN;
            }
            (lo.max(0.0), hi.min(max))
        };
        let ((x0, x1), (y0, y1)) = (grow(b[0], b[2], fw), grow(b[1], b[3], fh));
        rois.push(serde_json::json!({
            "label": label, "x": x0, "y": y0, "w": x1 - x0, "h": y1 - y0
        }));
    }
    // Parts hidden by `SmallPartLod` over the zoom range, compared by
    // `entry.ts` with the web `hiddenPartCount`.
    let meshes = |b: &[MeshBatch]| {
        b.iter()
            .map(|b| b.label.split('/').next().unwrap_or("").to_owned())
            .collect::<std::collections::HashSet<_>>()
            .len()
    };
    let (all_units, all_cities) = (
        meshes(&unit_batches(&objects.units)),
        meshes(&city_batches(&objects.cities)),
    );
    let parts: Vec<serde_json::Value> = PART_LOD_DISTS
        .iter()
        .map(|&d| {
            let c = small_part_cutoff(d, FOV_DEG, f64::from(zoom.css.1));
            serde_json::json!({
                "dist": d,
                "units": all_units - meshes(&unit_batches_lod(&objects.units, c)),
                "cities": all_cities - meshes(&city_batches_lod(&objects.cities, c)),
            })
        })
        .collect();
    report(&format!(
        "WEB COMPARE hidden parts of {all_units} unit / {all_cities} city meshes: {}",
        serde_json::Value::from(parts.clone())
    ));
    let mut json = serde_json::json!({
        "cities": web_cities,
        "units": web_units,
        "hiddenParts": parts,
        "frame": [zoom.css.0, zoom.css.1],
        "zoomLimit": {
            "out": zoom.zoom_out,
            "target": [cam.target.0, cam.target.1],
            "dist": zoom.dist,
            "zoomLod": zoom.level.as_u8(),
            "badgeLod": chips.lod_level().as_u8(),
        },
        "labelBoxes": boxes,
        "roi": rois,
    });
    if marks.len() > 0 {
        json["stack"] = serde_json::json!({
            "visibleIds": web_units.iter().map(|u| u["id"].clone()).collect::<Vec<_>>(),
            "badgeByRepId": pairs(&marks.stack),
            "starvingRepIds": ids(&marks.starving),
            "goldDeficitRepIds": ids(&marks.gold),
        });
        json["fields"] = mark_json;
        json["hideTokens"] = zoom.hide_tokens.into();
    }
    report(&format!(
        "WEB COMPARE zoom: dist {} zoomLod {:?} badgeLod {:?} buffer {}x{}",
        zoom.dist,
        zoom.level,
        chips.lod_level(),
        frame_px.0,
        frame_px.1
    ));

    if drop {
        let mut kinds = std::collections::HashSet::new();
        for (label, own) in &mut labels {
            let kind = label.split(':').next().unwrap_or("").to_owned();
            if kinds.insert(kind) {
                report(&format!("WEB COMPARE: negative test, {label} left out"));
                own.clear();
            }
        }
    }
    if let Ok(prefix) = std::env::var("WEB_COMPARE_DROP_LABEL") {
        let mut dropped = 0;
        for (label, own) in labels.iter_mut().filter(|(l, _)| l.starts_with(&prefix)) {
            report(&format!("WEB COMPARE: negative test, {label} left out"));
            own.clear();
            dropped += 1;
        }
        assert!(dropped > 0, "WEB_COMPARE_DROP_LABEL={prefix}: no label");
    }
    if let Ok(s) = std::env::var("WEB_COMPARE_LABEL_SCALE") {
        let s: f64 = s.parse().expect("WEB_COMPARE_LABEL_SCALE");
        report(&format!("WEB COMPARE: negative test, labels scaled by {s}"));
        for (_, own) in labels.iter_mut().filter(|(_, own)| !own.is_empty()) {
            scale_label(own, s);
        }
    }
    batches.extend(labels.into_iter().flat_map(|(_, own)| own));
    (batches, json)
}

// ---------------------------------------------------------------------------
// Signs of the unit tokens and the general's band
// (R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223).
// ---------------------------------------------------------------------------

/// The sign scenes.
const SIGN_SCENES: [&str; 3] = ["token_signs", "general_ring", "general_ring_far"];

/// A unit of a sign scene, levels as the port gets them in the DTO; the web
/// side gets the raw fields (`battlesSurvived`, `pancerzBonusProc`,
/// `parametryBonusProc`, `isGeneral`) and derives the levels with its own code.
#[derive(Clone, Copy)]
struct SignUnit {
    id: u64,
    owner: u64,
    /// Axial offset from the scene anchor.
    at: (i32, i32),
    stars: u8,
    armor: u8,
    soft: u8,
    general: bool,
    /// The levels come from `vitalsByRepId` (the unit itself has none).
    vitals: bool,
    /// Not in `visibleIds` (fog of war, a stack member under its leader).
    hidden: bool,
}

const fn sign_unit(id: u64, owner: u64, at: (i32, i32), levels: [u8; 3]) -> SignUnit {
    SignUnit {
        id,
        owner,
        at,
        stars: levels[0],
        armor: levels[1],
        soft: levels[2],
        general: false,
        vitals: false,
        hidden: false,
    }
}

/// `token_signs`: every star count 0-3 and every badge level 0-3 of both paths,
/// own, city-state, barbarian and foreign medallion; 304 has no level at all,
/// 305 takes everything from the stack vitals.
const TOKEN_SIGNS: [SignUnit; 6] = [
    sign_unit(301, 0, (0, 0), [3, 3, 1]),
    sign_unit(302, 1, (1, 0), [1, 1, 2]),
    sign_unit(303, 2, (2, 0), [2, 2, 3]),
    sign_unit(304, 0, (0, 1), [0, 0, 0]),
    SignUnit {
        general: true,
        vitals: true,
        ..sign_unit(305, 3, (1, 1), [3, 3, 0])
    },
    sign_unit(306, 3, (2, 1), [0, 0, 1]),
];

/// `general_ring`, `general_ring_far`: an own general with an own and a foreign
/// neighbour, a foreign stack with a commander, and a hidden general whose
/// band and signs must not show.
const GENERALS: [SignUnit; 5] = [
    SignUnit {
        general: true,
        ..sign_unit(311, 0, (0, 0), [3, 0, 0])
    },
    sign_unit(312, 0, (0, -1), [0, 0, 0]),
    sign_unit(313, 1, (-1, 1), [1, 0, 0]),
    SignUnit {
        general: true,
        vitals: true,
        ..sign_unit(314, 1, (3, 0), [2, 0, 0])
    },
    SignUnit {
        general: true,
        hidden: true,
        ..sign_unit(315, 2, (1, 0), [3, 3, 3])
    },
];

/// A sign scene on the fixture map.
struct SignScene {
    units: Vec<SignUnit>,
    /// Hex of the scene anchor.
    anchor: (i32, i32),
    cam: WebInitialCamera,
    cam_json: serde_json::Value,
    /// Distance camera - target (`getFocusState().dist` of the frame loop).
    dist: f64,
    /// `token_signs`: the signs are large, the band leaves the frame.
    close_up: bool,
    /// `general_ring_far`: the band is wider than its base width.
    far: bool,
}

impl SignScene {
    fn hex(&self, u: &SignUnit) -> (i32, i32) {
        (self.anchor.0 + u.at.0, self.anchor.1 + u.at.1)
    }
}

/// The anchors with every unit on flat land, nearest to the map centre first.
fn sign_anchors(full: &fixture::FullMap, units: &[SignUnit]) -> Vec<(i32, i32)> {
    let (w, h) = (
        i32::try_from(full.view.width).unwrap(),
        i32::try_from(full.view.height).unwrap(),
    );
    let flat = |q: i32, r: i32| {
        (3..w - 3).contains(&q)
            && (3..h - 3).contains(&r)
            && matches!(
                full.terrain[usize::try_from(r * w + q).unwrap()],
                vm::Terrain::Laka | vm::Terrain::Rownina
            )
    };
    let mut out: Vec<_> = (0..h)
        .flat_map(|r| (0..w).map(move |q| (q, r)))
        .filter(|&(q, r)| units.iter().all(|u| flat(q + u.at.0, r + u.at.1)))
        .collect();
    out.sort_by_key(|&(q, r)| ((q - w / 2).abs() + (r - h / 2).abs(), r, q));
    out
}

/// Whether a cloud or the frame edge hides a part of the 7 hexes around a
/// general of `s`.
fn band_hidden(full: &fixture::FullMap, s: &SignScene) -> bool {
    let sky = sky_decor_batches(full.view.width, full.view.height, false);
    let clouds = instance_boxes(&sky, &s.cam);
    let (fw, fh) = (f64::from(FRAME_W), f64::from(FRAME_H));
    s.units.iter().filter(|u| u.general && !u.hidden).any(|u| {
        let (q, r) = s.hex(u);
        let (x, z) = axial_to_world(HexCoord::new(q, r), HEX_R);
        // The band reaches 2.60 + 0.05 + width from the centre.
        (0..24).any(|i| {
            let a = f64::from(i) * std::f64::consts::TAU / 24.0;
            let p = Vec3::new(x + 3.0 * a.cos(), ANCHOR_Y, z + 3.0 * a.sin());
            project_to_pixel(p, &s.cam, FRAME_W, FRAME_H).is_none_or(|[px, py]| {
                !(0.0..fw).contains(&px)
                    || !(0.0..fh).contains(&py)
                    || clouds
                        .iter()
                        .any(|b| (b[0]..b[2]).contains(&px) && (b[1]..b[3]).contains(&py))
            })
        })
    })
}

fn sign_setup(full: &fixture::FullMap, scene: &str) -> SignScene {
    // Above the clouds (`general_ring_far`): the first anchor and camera shift
    // that leaves both bands free.
    let units: &[SignUnit] = if scene == "token_signs" {
        &TOKEN_SIGNS
    } else {
        &GENERALS
    };
    sign_anchors(full, units)
        .into_iter()
        .flat_map(|a| SHIFTS.map(|d| sign_setup_at(full, scene, units, a, d)))
        .find(|s| !s.far || !band_hidden(full, s))
        .expect("fixture: room for the sign scene")
}

/// Shifts of the camera target tried by [`sign_setup`], smallest first.
const SHIFTS: [(f64, f64); 13] = [
    (0.0, 0.0),
    (0.0, 3.0),
    (0.0, -3.0),
    (4.0, 0.0),
    (-4.0, 0.0),
    (4.0, 3.0),
    (-4.0, 3.0),
    (4.0, -3.0),
    (-4.0, -3.0),
    (0.0, 6.0),
    (0.0, -6.0),
    (8.0, 0.0),
    (-8.0, 0.0),
];

fn sign_setup_at(
    full: &fixture::FullMap,
    scene: &str,
    units: &[SignUnit],
    anchor: (i32, i32),
    shift: (f64, f64),
) -> SignScene {
    // `camDist` of the start pose: about 66, 37 and 17 px per world unit.
    let cam_dist: f64 = match scene {
        "token_signs" => 5.0,
        "general_ring" => 9.0,
        _ => 20.0,
    };
    let shown: Vec<_> = units.iter().filter(|u| !u.hidden).collect();
    let mid = |f: &dyn Fn((f64, f64)) -> f64| {
        let v: Vec<f64> = shown
            .iter()
            .map(|u| {
                f(axial_to_world(
                    HexCoord::new(anchor.0 + u.at.0, anchor.1 + u.at.1),
                    HEX_R,
                ))
            })
            .collect();
        f64::midpoint(
            v.iter().copied().fold(f64::MAX, f64::min),
            v.iter().copied().fold(f64::MIN, f64::max),
        )
    };
    let mut cam = camera(full.view.width, full.view.height);
    // The signs stand above the hexes: aim a little behind them.
    let lift = if scene == "token_signs" { 0.9 } else { 0.3 };
    cam.target = (
        mid(&|p| p.0) - 0.2 + shift.0,
        mid(&|p| p.1) - lift + shift.1,
    );
    cam.cam_dist = cam_dist;
    SignScene {
        units: units.to_vec(),
        anchor,
        cam,
        cam_json: serde_json::json!({
            "target": [cam.target.0, cam.target.1], "dist": cam_dist
        }),
        dist: cam_dist * 0.9_f64.hypot(0.7),
        close_up: scene == "token_signs",
        far: scene == "general_ring_far",
    }
}

/// `ownerEmblemResolver` of the scenes: own civilisation with its border
/// colour, city-state, barbarians, a civilisation of era 2 without a ring
/// colour (brass).
fn sign_emblem(owner: i64) -> OwnerEmblemContext {
    OwnerEmblemContext {
        civ_id: (owner != 2).then(|| "grecy".to_owned()),
        era: if owner == 3 { 2.0 } else { 1.0 },
        is_city_state: owner == 1,
        is_barbarian: owner == 2,
        ring_hex: (owner == 0).then(|| "#2f6fd0".to_owned()),
    }
}

/// The signs `(label, batches)`, the token models with their plates, and the
/// number of parts `SmallPartLod` hides.
type SignBatches = (Vec<(String, Vec<MeshBatch>)>, Vec<MeshBatch>, usize);

/// Every drawn sign and the tokens under them.
/// `wrong` (negative test): every level one step further (0 → 1), the
/// medallion of the next owner, the bands without `applyGeneralRingLod` (far)
/// or with red and blue swapped.
fn sign_batches(
    compact: &civ_renderer::session_map::CompactSessionMap,
    s: &SignScene,
    wrong: bool,
) -> SignBatches {
    let level = |l: u8| if wrong { l % 3 + 1 } else { l };
    let mut dtos = Vec::new();
    let mut vitals = Vec::new();
    for u in &s.units {
        let (q, r) = s.hex(u);
        let mut d = unit_dto(&(u.id, u.owner, 2.0, 2.0, "Wojownik", "maczuga"), q, r);
        if u.vitals {
            vitals.push((d.id, sign_vitals(u, level)));
        } else {
            d.is_general = u.general;
            d.veteran_stars = level(u.stars);
            d.armor_badge_level = level(u.armor);
            d.soft_badge_level = level(u.soft);
        }
        dtos.push(d);
    }
    let stack = vm::StackViewDto {
        visible_ids: (s.units.iter().zip(&dtos))
            .filter(|(u, _)| !u.hidden)
            .map(|(_, d)| d.id)
            .collect(),
        badge_by_rep_id: Vec::new(),
        starving_rep_ids: Vec::new(),
        gold_deficit_rep_ids: Vec::new(),
        vitals_by_rep_id: vitals,
    };
    let mut units = SessionObjects::new(compact).expect("objects").units;
    units.set_owner_emblem_resolver(Some(Box::new(move |o| {
        Some(sign_emblem(if wrong { (o + 1) % 4 } else { o }))
    })));
    units.sync(&dtos, Some(&stack)).expect("sync");
    if !(wrong && s.far) {
        units.apply_general_ring_lod(s.dist, FOV_DEG, f64::from(FRAME_H));
    }
    let cutoff = small_part_cutoff(s.dist, FOV_DEG, f64::from(FRAME_H));
    let mut textures = TokenSignTextures::default();
    let signs = |lod, textures: &mut TokenSignTextures| {
        unit_sign_batches(&units, &BundledTokenAssets, textures, lod)
    };
    let all = signs(None, &mut textures);
    let mut drawn = signs(Some(cutoff), &mut textures);
    let models = unit_batches_lod(&units, cutoff);
    let hidden = all.len() - drawn.len() + unit_batches(&units).len() - models.len();
    let mut rings = general_ring_batches(&units);
    if wrong && !s.far {
        for c in rings.iter_mut().flat_map(|b| &mut b.colors) {
            c.reverse();
        }
    }
    drawn.extend(rings);
    let mut out: Vec<(String, Vec<MeshBatch>)> = Vec::new();
    for b in drawn {
        let label = b.label.split(['/', '#']).next().unwrap().to_owned();
        match out.last_mut() {
            Some((l, v)) if *l == label => v.push(b),
            _ => out.push((label, vec![b])),
        }
    }
    let mut rest = models;
    rest.extend(unit_plate_batches(&units));
    (out, rest, hidden)
}

fn sign_vitals(u: &SignUnit, level: impl Fn(u8) -> u8) -> vm::StackVitalsDto {
    vm::StackVitalsDto {
        ruch_left: 2.0,
        ruch_max: 2.0,
        hp: 20.0,
        hp_max: 20.0,
        field_power_m: 0.0,
        count: 2,
        armor_badge_level: level(u.armor),
        soft_badge_level: level(u.soft),
        veteran_level: 1,
        veteran_stars: level(u.stars),
        has_commander: u.general,
    }
}

/// The batches of the Rust frame and `scene.json` of a sign scene: one ROI per
/// sign (veteran stars only in `token_signs`), one per edge of a band (18), in `token_signs` one
/// where a unit without levels would carry its stars; `signs.boxes` are the exact screen boxes `entry.ts`
/// compares with the projected web meshes.
///
/// Negative tests (Rust frame only): `drop` leaves the first sign of every kind
/// out, `WEB_COMPARE_DROP_LABEL=<prefix>` the signs starting with `prefix`,
/// `WEB_COMPARE_WRONG_SIGNS=1` draws wrong levels (see [`sign_batches`]) with
/// every transparent object in its place.
fn sign_scene(
    compact: &civ_renderer::session_map::CompactSessionMap,
    s: &SignScene,
    drop: bool,
) -> (Vec<MeshBatch>, serde_json::Value) {
    let (mut signs, mut rest, hidden) = sign_batches(compact, s, false);
    let cam = &s.cam;
    let (mut rois, mut boxes) = (Vec::new(), serde_json::Map::new());
    let in_frame = |b: [f64; 4]| {
        b[0] >= 0.0 && b[1] >= 0.0 && b[2] <= f64::from(FRAME_W) && b[3] <= f64::from(FRAME_H)
    };
    let mut push_roi = |label: &str, b: [f64; 4]| {
        assert!(in_frame(b), "{label} in the frame: {b:?}");
        report(&format!(
            "WEB COMPARE sign {label}: {:.1} x {:.1} px at {:.1},{:.1}",
            b[2] - b[0],
            b[3] - b[1],
            b[0],
            b[1]
        ));
        rois.push(roi_json(label, b));
    };
    for (label, own) in &signs {
        let b = label_px_box(own, cam, (FRAME_W, FRAME_H));
        boxes.insert(label.clone(), serde_json::json!(b));
        if !label.starts_with(GENERAL_LABEL) {
            // The veteran stars of `general_ring*` are at most 9 px: `entry.ts`
            // compares their boxes and the hidden parts, but a ROI measures
            // the rasteriser (SSIM 0.905 in high with the right stars). Their
            // picture is measured in `token_signs`.
            if s.close_up || !label.starts_with(STARS_LABEL) {
                push_roi(label, b);
            }
            continue;
        }
        // Two triangles per outline edge.
        for (i, edge) in own[0].positions.as_chunks::<18>().0.iter().enumerate() {
            let one = MeshBatch {
                positions: edge.to_vec(),
                ..own[0].clone()
            };
            let b = label_px_box(&[one], cam, (FRAME_W, FRAME_H));
            // The band of `token_signs` is only partly in the frame.
            if s.close_up && !in_frame(b) {
                continue;
            }
            push_roi(&format!("{label}#{i}"), b);
        }
    }
    let bare = |u: &&SignUnit| s.close_up && u.stars + u.armor + u.soft == 0;
    for u in s.units.iter().filter(bare) {
        let (q, r) = s.hex(u);
        let (x, z) = axial_to_world(HexCoord::new(q, r), HEX_R);
        // Middle of the badge row (`BADGE_ROW_Y` over the token).
        let Some([px, py]) = project_to_pixel(Vec3::new(x, 1.27 + 0.31, z), cam, FRAME_W, FRAME_H)
        else {
            panic!("row of {} in front of the camera", u.id)
        };
        push_roi(
            &format!("none:{}", u.id),
            [px - 6.0, py - 4.0, px + 6.0, py + 4.0],
        );
    }
    let web_units: Vec<serde_json::Value> = s
        .units
        .iter()
        .map(|u| {
            let (q, r) = s.hex(u);
            let own = |v: u32| if u.vitals { 0 } else { v };
            // Upper bounds of the level bands (`unit-building-bonuses.ts:300-317`).
            let pp = |l: u8, b: [u32; 4]| own(b[usize::from(l)]);
            serde_json::json!({
                "id": u.id.to_string(), "ownerId": u.owner, "typeId": "Wojownik",
                "category": "maczuga", "q": q, "r": r, "ruch": 2, "ruchLeft": 2, "hp": 10,
                "isGeneral": u.general && !u.vitals,
                "battlesSurvived": own(u.stars.into()),
                "pancerzBonusProc": pp(u.armor, [0, 15, 30, 45]),
                "parametryBonusProc": pp(u.soft, [0, 16, 33, 50]),
            })
        })
        .collect();
    let emblems: serde_json::Map<String, serde_json::Value> = (0..4)
        .map(|o| {
            let e = sign_emblem(o);
            (
                o.to_string(),
                serde_json::json!({
                    "civId": e.civ_id, "era": e.era, "isCityState": e.is_city_state,
                    "isBarbarian": e.is_barbarian, "ringHex": e.ring_hex,
                }),
            )
        })
        .collect();
    let json = serde_json::json!({
        "units": web_units,
        "stack": {
            "visibleIds": s.units.iter().filter(|u| !u.hidden).map(|u| u.id.to_string()).collect::<Vec<_>>(),
            "badgeByRepId": [], "starvingRepIds": [], "goldDeficitRepIds": [],
            "vitalsByRepId": s.units.iter().filter(|u| u.vitals)
                .map(|u| (u.id.to_string(), sign_vitals(u, |l| l))).collect::<Vec<_>>(),
        },
        "signs": { "dist": s.dist, "emblems": emblems, "boxes": boxes, "hiddenParts": hidden },
        "camera": s.cam_json,
        "roi": rois,
    });

    if std::env::var_os("WEB_COMPARE_WRONG_SIGNS").is_some() {
        report("WEB COMPARE: negative test, wrong levels, medallions and band");
        let right = signs;
        (signs, rest, _) = sign_batches(compact, s, true);
        // The badge row moves with the star count. The wrong badges stay where
        // the right ones are, so every sort point is kept, `checkDrawOrder` runs
        // in full and the ROIs see the wrong level, not a shift.
        for (label, own) in &mut signs {
            if !label.starts_with(BARRACKS_LABEL) && !label.starts_with(FORGE_LABEL) {
                continue;
            }
            let Some((_, same)) = right.iter().find(|(l, _)| l == label) else {
                continue;
            };
            for (b, r) in own.iter_mut().zip(same) {
                b.matrices.clone_from(&r.matrices);
            }
        }
    }
    let mut kinds = std::collections::HashSet::new();
    let prefix = std::env::var("WEB_COMPARE_DROP_LABEL").ok();
    let before = signs.len();
    signs.retain(|(label, _)| {
        let first = drop && kinds.insert(label.split(':').next().unwrap_or("").to_owned());
        let named = prefix.as_ref().is_some_and(|p| label.starts_with(p));
        if first || named {
            report(&format!("WEB COMPARE: negative test, {label} left out"));
        }
        !(first || named)
    });
    assert!(prefix.is_none() || signs.len() < before, "no such sign");
    rest.extend(signs.into_iter().flat_map(|(_, own)| own));
    (rest, json)
}

// ---------------------------------------------------------------------------
// Owners of the unit tokens (R-CLAUDE-R3D-D1-JEDNOSTKI-KOLOR-20261224).
// ---------------------------------------------------------------------------

/// The scene of the unit owners.
const OWNER_SCENE: &str = "owner_colors";
/// Window in CSS px. In 640 x 400 both rings, the figures and the digits are
/// 1-3 px, and without anti-aliasing (medium) one row more or less moved a ROI
/// over the thresholds: the picture would say more about the rasteriser than
/// about the owner.
const OWNER_CSS: (u32, u32) = (1280, 800);
/// Camera distance (about 84 px per world unit).
const OWNER_CAM_DIST: f64 = 8.0;

/// Node of the frame of the power box in the tree of a stat plate with a
/// medallion (`build_stat_plate`); its digits follow.
const POWER_NODE: usize = 7;

/// `(ownerId, ikonaId, relation to the viewer, city-state, hex)`: one unit per
/// owner on open ground, at least two hexes apart. Owner 0 is the viewer. Every civ colour differs
/// from the fallback colour of the same id ([`default_owner_color`]).
type OwnerSpec = (i64, &'static str, &'static str, bool, (i32, i32));
const UNIT_OWNERS: [OwnerSpec; 7] = [
    (0, "grecy", "self", false, (10, 9)),
    (1, "rzymianie", "wojna", false, (12, 10)),
    (2, "egipt", "sojusz", false, (14, 10)),
    (3, "sumer", "pokoj", false, (8, 13)),
    (4, "celtowie", "neutralni", true, (8, 10)),
    (5, "zulusi", "neutralni", false, (10, 11)),
    // `civTypeForOwner(-1)` falls back to 'grecy' (`main.ts:4031-4047`).
    (-1, "grecy", "wojna", false, (10, 13)),
];

/// The camera over the units of [`UNIT_OWNERS`].
fn owner_scene_camera(full: &fixture::FullMap) -> (WebInitialCamera, serde_json::Value) {
    let hexes = UNIT_OWNERS.map(|o| o.4);
    let terrain = |(q, r): (i32, i32)| {
        let i = full
            .view
            .hexes
            .iter()
            .position(|h| h.coord == vm::HexCoord::new(q, r));
        full.terrain[i.expect("hex on the map")]
    };
    for (q, r) in hexes {
        // Nothing high in front of the unit hides the rings.
        for h in [(q, r), (q, r + 1), (q - 1, r + 1)] {
            let high = matches!(terrain(h), vm::Terrain::Wzgorza | vm::Terrain::Gory);
            assert!(!high, "open ground in front of {q},{r}");
        }
    }
    let at = hexes.map(|(q, r)| axial_to_world(HexCoord::new(q, r), HEX_R));
    let mid = |v: [f64; 7]| {
        let (lo, hi) =
            (v.into_iter()).fold((f64::MAX, f64::MIN), |(lo, hi), x| (lo.min(x), hi.max(x)));
        f64::midpoint(lo, hi)
    };
    let mut cam = camera(MAP_W, MAP_H);
    // The medallions stand left of their hexes; the front rings need room.
    cam.target = (mid(at.map(|p| p.0)) - 0.3, mid(at.map(|p| p.1)) + 0.4);
    cam.cam_dist = OWNER_CAM_DIST;
    let json = serde_json::json!({
        "target": [cam.target.0, cam.target.1], "dist": cam.cam_dist
    });
    (cam, json)
}

/// `owners[]` of the frame: the civ colours of the engine
/// (`civ_color_for_owner`), the rest from [`UNIT_OWNERS`]. The negative tests
/// change this table and nothing else.
fn owner_dtos(full: &fixture::FullMap) -> Vec<vm::OwnerViewDto> {
    let on = |name: &str| std::env::var_os(name).is_some();
    let (wrong_color, wrong_relation, wrong_signs) = (
        on("WEB_COMPARE_WRONG_COLOR"),
        on("WEB_COMPARE_WRONG_RELATION"),
        on("WEB_COMPARE_WRONG_SIGNS"),
    );
    let map: serde_json::Value = serde_json::from_str(&game_map_json(full)).expect("map");
    // The colour depends on the civ alone; the rules take ids >= 0 only.
    let request: serde_json::Value = (0..)
        .zip(&UNIT_OWNERS)
        .map(|(k, o): (u64, _)| serde_json::json!({ "ownerId": k, "civ": o.1 }))
        .collect();
    let engine = engine_inputs(&serde_json::json!({
        "kind": "territory", "map": map, "cities": [], "owners": request,
    }));
    let n = UNIT_OWNERS.len();
    let mut out: Vec<vm::OwnerViewDto> = UNIT_OWNERS
        .iter()
        .enumerate()
        .map(|(k, &(id, civ, relation, city_state, _))| {
            let color = engine["colors"][k]["color"].as_u64().expect("civ colour");
            assert_ne!(color, u64::from(default_owner_color(id)), "owner {id}");
            let barbarian = id == -1;
            let relation = match relation {
                "wojna" if wrong_relation => "pokoj",
                "self" => "self",
                _ if wrong_relation => "wojna",
                r => r,
            };
            serde_json::from_value(serde_json::json!({
                "ownerId": id, "color": color, "civIconId": civ, "bronzeCiv": "grecja",
                "era": 1.0, "isCityState": city_state, "isBarbarian": barbarian,
                "ringHex": (!barbarian && !city_state).then(|| format!("#{color:06x}")),
                "displayName": null, "mapOutlineKind": null, "capitalCityId": null,
                "relationToViewer": relation,
            }))
            .expect("owner dto")
        })
        .collect();
    if wrong_color {
        report("WEB COMPARE: negative test, fallback owner colours in the Rust frame");
        for o in &mut out {
            o.color = default_owner_color(o.owner_id.legacy_i64());
        }
    }
    if wrong_relation {
        report("WEB COMPARE: negative test, war and no war swapped in the Rust frame");
    }
    if wrong_signs {
        report("WEB COMPARE: negative test, medallions of the next owner in the Rust frame");
        let right = out.clone();
        // Barbarians keep theirs: the flag also decides the ring.
        for k in 0..n - 1 {
            let next = &right[(k + 1) % (n - 1)];
            out[k].civ_icon_id.clone_from(&next.civ_icon_id);
            out[k].is_city_state = next.is_city_state;
            out[k].ring_hex.clone_from(&next.ring_hex);
        }
    }
    out
}

/// The `owner_colors` scene: a frame DTO through [`FrameInputs::from_dto`] and
/// [`MapScene::apply`], as in the window, then the batches of the window
/// (`SessionScene::unit_object_batches`: tokens, plates) and the owner
/// medallions. ROI per unit: `model@<id>`, `frame@<id>` (right edge of the
/// power box of the plate, framed in the owner colour), `emblem@<id>` and
/// `ring@<id>#left` / `#right` ([`ring_edges`]). The bars of the plate carry no
/// owner and have their ROIs in the `units` scenes; the digits of the power box
/// are left out too, the font of the web differs here (README, "Fonts").
fn owner_scene(
    full: &fixture::FullMap,
    cam: &WebInitialCamera,
    drop: bool,
) -> (Vec<MeshBatch>, serde_json::Value) {
    let owners = owner_dtos(full);
    let units: Vec<vm::UnitViewDto> = (401..)
        .zip(&owners)
        .enumerate()
        .map(|(k, (id, o))| {
            let (q, r) = UNIT_OWNERS[k].4;
            let spec = (id, 0, 2.0, 2.0, "Wojownik", "maczuga");
            vm::UnitViewDto {
                owner_id: o.owner_id,
                ..unit_dto(&spec, q, r)
            }
        })
        .collect();
    // The power box of the plate is framed in the owner colour.
    let vitals: Vec<(vm::UnitId, vm::StackVitalsDto)> = units
        .iter()
        .map(|u| {
            let v = sign_vitals(&sign_unit(0, 0, (0, 0), [0; 3]), |l| l);
            (
                u.id,
                vm::StackVitalsDto {
                    field_power_m: 27.0,
                    count: 1,
                    ..v
                },
            )
        })
        .collect();
    let web_units: serde_json::Value = units
        .iter()
        .map(|u| {
            serde_json::json!({
                "id": u.id.to_string(), "ownerId": u.owner_id, "typeId": u.type_id,
                "category": u.category, "q": u.hex.q, "r": u.hex.r, "ruch": 2, "ruchLeft": 2,
                "hp": 10,
            })
        })
        .collect();
    let web_vitals: Vec<_> = vitals.iter().map(|(id, v)| (id.to_string(), v)).collect();
    let ids: Vec<String> = units.iter().map(|u| u.id.to_string()).collect();
    let mut json = serde_json::json!({
        "frame": [OWNER_CSS.0, OWNER_CSS.1],
        "units": web_units,
        "stack": {
            "visibleIds": ids, "badgeByRepId": [], "starvingRepIds": [],
            "goldDeficitRepIds": [], "vitalsByRepId": web_vitals,
        },
        "unitOwners": {
            "me": 0,
            "owners": UNIT_OWNERS.iter().map(|&(id, civ, relation, city_state, _)| serde_json::json!({
                "ownerId": id, "civ": civ, "relation": relation, "cityState": city_state,
            })).collect::<Vec<_>>(),
        },
    });

    let draw = |units: &[vm::UnitViewDto]| {
        let n = full.view.hexes.len();
        let layers = vm::RenderLayersDto {
            contract_version: vm::CONTRACT_VERSION,
            viewer: vm::ViewerDto {
                owner_id: owners[0].owner_id,
                fog_active: false,
            },
            turn: 1,
            hex_state: full.hex_state.clone(),
            fog: vm::FogViewDto {
                state: vec![vm::FogState::Visible; n],
            },
            owners: owners.clone(),
            cities: Vec::new(),
            units: units.to_vec(),
            stacks: vm::StackViewDto {
                visible_ids: units.iter().map(|u| u.id).collect(),
                badge_by_rep_id: Vec::new(),
                starving_rep_ids: Vec::new(),
                gold_deficit_rep_ids: Vec::new(),
                vitals_by_rep_id: vitals.clone(),
            },
            sieges: Vec::new(),
            wonders: Vec::new(),
            territory: vm::TerritoryViewDto {
                by_owner: Vec::new(),
            },
            overlays: vm::OverlaysViewDto {
                culture_range: None,
                religion_range: None,
                trade_routes: Vec::new(),
                okolica: None,
                worker_fields: Vec::new(),
                reachable: Vec::new(),
                build_highlight: vm::BuildHighlightDto {
                    kind: vm::BuildHighlightKind::Improvement,
                    hexes: Vec::new(),
                },
                selection: None,
                path_route: None,
            },
            battle: None,
            reveal: None,
        };
        let map = MapStatic::from_dto(&full.view).expect("map");
        let frame = FrameInputs::from_dto(&map, &layers, &MapUiState::WEB_INITIAL, false)
            .expect("frame inputs");
        let mut scene = MapScene::new(&map, &frame, MapDetailQuality::High);
        scene.apply(&frame).expect("apply");
        let mut out = unit_batches(scene.units());
        out.extend(unit_plate_batches(scene.units()));
        let mut textures = TokenSignTextures::default();
        out.extend(unit_sign_batches(
            scene.units(),
            &BundledTokenAssets,
            &mut textures,
            None,
        ));
        out
    };
    let all = draw(&units);
    let mut rois = Vec::new();
    for (k, id) in ids.iter().enumerate() {
        // Without the rings of the unit, its only unlit parts.
        let part = |prefix: &str| -> Vec<MeshBatch> {
            (all.iter())
                .filter(|b| b.label.starts_with(&format!("{prefix}:{id}")))
                .filter(|b| b.material.shading != Shading::Unlit)
                .cloned()
                .collect()
        };
        // The power box of the plate (`push_power_group`): its last nodes.
        let node = |b: &MeshBatch| b.label.rsplit('/').next().and_then(|n| n.parse().ok());
        let power: Vec<MeshBatch> = (part("plate").into_iter())
            .filter(|b| node(b).is_some_and(|n: usize| n >= POWER_NODE))
            .collect();
        let boxed = |b: &[MeshBatch]| label_px_box(b, cam, OWNER_CSS);
        let owner = UNIT_OWNERS[k].0;
        let (plate, power) = (boxed(&part("plate")), boxed(&power));
        let mut model = boxed(&part("unit"));
        // Below the plate, which hides the head.
        model[1] = model[1].max(plate[3] + ROI_PAD);
        rois.push(owner_roi(&format!("model@{owner}"), model));
        rois.push(owner_roi(
            &format!("frame@{owner}"),
            [power[2] + 2.0, power[1], power[2] + 6.0, power[3]],
        ));
        for (side, edge) in
            ["left", "right"]
                .into_iter()
                .zip(ring_edges(UNIT_OWNERS[k].4, &all, id, cam))
        {
            rois.push(owner_roi(&format!("ring@{owner}#{side}"), edge));
        }
        rois.push(owner_roi(&format!("emblem@{owner}"), boxed(&part("owner"))));
    }
    json["roi"] = rois.into();
    let objs = if drop {
        report("WEB COMPARE: negative test, first unit left out of the Rust frame");
        draw(&units[1..])
    } else {
        all
    };
    (objs, json)
}

/// A ROI of the [`OWNER_CSS`] window: `b` padded by `ROI_PAD`.
fn owner_roi(label: &str, b: [f64; 4]) -> serde_json::Value {
    let (x0, y0) = ((b[0] - ROI_PAD).floor(), (b[1] - ROI_PAD).floor());
    let (x1, y1) = ((b[2] + ROI_PAD).ceil(), (b[3] + ROI_PAD).ceil());
    let (w, h) = (f64::from(OWNER_CSS.0), f64::from(OWNER_CSS.1));
    assert!(
        x0 >= 0.0 && y0 >= 0.0 && x1 <= w && y1 <= h,
        "{label} in the frame"
    );
    serde_json::json!({ "label": label, "x": x0, "y": y0, "w": x1 - x0, "h": y1 - y0 })
}

/// The middles of the two front edges (left, right) of the rings of unit `id`
/// on the screen, halfway between the owner ring and the war ring
/// (`WAR_RING_SCALE`). The point is the same whether the war ring is there or
/// not, and the figure hides none of it. Both rings are thin lines: a box
/// around a whole edge would be mostly ground.
fn ring_edges(
    (q, r): (i32, i32),
    batches: &[MeshBatch],
    id: &str,
    cam: &WebInitialCamera,
) -> [[f64; 4]; 2] {
    let ring = (batches.iter())
        .find(|b| {
            b.label.starts_with(&format!("unit:{id}#")) && b.material.shading == Shading::Unlit
        })
        .expect("owner ring");
    let (cx, cz) = axial_to_world(HexCoord::new(q, r), HEX_R);
    let outer = (ring.positions.as_chunks::<3>().0.iter())
        .map(|p| f64::from(p[0]).hypot(f64::from(p[1])))
        .fold(0.0, f64::max);
    let radius = outer * f64::midpoint(1.0, WAR_RING_SCALE);
    let y = f64::from(ring.matrices[0][13]);
    // Pointy hexagon: front vertex (0, radius), next ones (±√3/2, 1/2) radius.
    [-1.0, 1.0].map(|side| {
        let at = Vec3::new(
            cx + side * radius * 3.0_f64.sqrt() / 4.0,
            y,
            cz + radius * 0.75,
        );
        let [x, y] =
            project_to_pixel(at, cam, OWNER_CSS.0, OWNER_CSS.1).expect("ring in the frame");
        [x - 6.0, y - 6.0, x + 6.0, y + 6.0]
    })
}

// ---------------------------------------------------------------------------
// Dimmed tokens of a deferred reveal
// (R-CLAUDE-R3D-D1-ZETON-PRZYGASZONY-20261230).
// ---------------------------------------------------------------------------

/// The scene of the dimmed unit tokens (`dimmedUnitIds`,
/// `units.ts:6060-6086` at pin `07d2fbd72`).
const DEFERRED_SCENE: &str = "deferred_token";

/// `(unit id, index into [`UNIT_OWNERS`], hex, embarked, dimmed)`.
type DeferredSpec = (u64, usize, (i32, i32), bool, bool);
const DEFERRED_UNITS: [DeferredSpec; 4] = [
    // The same unit side by side: full and dimmed.
    (601, 0, (10, 10), false, false),
    (602, 0, (12, 10), false, true),
    // At war: owner ring (0.42) and war ring (0.38) are below the ceiling.
    (603, 1, (9, 12), false, true),
    // Embarked: the boat materials of `attachEmbarkBoat` are dimmed too.
    (604, 0, (11, 12), true, true),
];

/// The camera over [`DEFERRED_UNITS`], on open ground.
fn deferred_scene_camera(full: &fixture::FullMap) -> (WebInitialCamera, serde_json::Value) {
    for (_, _, (q, r), _, _) in DEFERRED_UNITS {
        for h in [(q, r), (q, r + 1), (q - 1, r + 1)] {
            let i = full
                .view
                .hexes
                .iter()
                .position(|x| x.coord == vm::HexCoord::new(h.0, h.1));
            let t = full.terrain[i.expect("hex on the map")];
            let high = matches!(t, vm::Terrain::Wzgorza | vm::Terrain::Gory);
            assert!(!high, "open ground in front of {q},{r}");
        }
    }
    let at = DEFERRED_UNITS.map(|u| axial_to_world(HexCoord::new(u.2 .0, u.2 .1), HEX_R));
    let mid = |v: [f64; 4]| {
        let (lo, hi) =
            (v.into_iter()).fold((f64::MAX, f64::MIN), |(lo, hi), x| (lo.min(x), hi.max(x)));
        f64::midpoint(lo, hi)
    };
    let mut cam = camera(MAP_W, MAP_H);
    cam.target = (mid(at.map(|p| p.0)) - 0.3, mid(at.map(|p| p.1)));
    cam.cam_dist = OWNER_CAM_DIST;
    let json = serde_json::json!({
        "target": [cam.target.0, cam.target.1], "dist": cam.cam_dist
    });
    (cam, json)
}

/// The `deferred_token` scene: a frame DTO with `units[].dimmed` through
/// [`FrameInputs::from_dto`] and [`MapScene::apply`], as in the window, the
/// web side `UnitRenderer.sync(units, stack, dimmedUnitIds)`. ROI per unit:
/// `model@<id>` (the figure below the plate, without the rings) and
/// `plate@<id>`. The rings stay under the ceiling and are checked by
/// [`assert_dim_only_models`]. Negative tests of the Rust frame only:
/// `WEB_COMPARE_NO_DIM=1` draws every token full (the `model@` ROIs of the
/// dimmed units must fail), `WEB_COMPARE_DIM_PLATE=1` dims the plates and
/// signs of the dimmed units too (their `plate@` ROIs must fail),
/// `WEB_COMPARE_DROP_OBJECT=1` leaves the first unit out.
fn deferred_scene(
    full: &fixture::FullMap,
    cam: &WebInitialCamera,
    drop: bool,
) -> (Vec<MeshBatch>, serde_json::Value) {
    let on = |name: &str| std::env::var_os(name).is_some();
    let owners = owner_dtos(full);
    let units: Vec<vm::UnitViewDto> = DEFERRED_UNITS
        .iter()
        .map(|&(id, o, (q, r), embarked, dimmed)| {
            let spec = (id, 0, 2.0, 2.0, "Wojownik", "maczuga");
            vm::UnitViewDto {
                owner_id: owners[o].owner_id,
                embarked,
                dimmed,
                ..unit_dto(&spec, q, r)
            }
        })
        .collect();
    // Stars and badges on every plate: they stay full on the dimmed tokens.
    let vitals: Vec<(vm::UnitId, vm::StackVitalsDto)> = units
        .iter()
        .map(|u| {
            let v = sign_vitals(&sign_unit(0, 0, (0, 0), [2, 1, 2]), |l| l);
            (
                u.id,
                vm::StackVitalsDto {
                    field_power_m: 27.0,
                    count: 1,
                    ..v
                },
            )
        })
        .collect();
    let web_units: serde_json::Value = units
        .iter()
        .map(|u| {
            serde_json::json!({
                "id": u.id.to_string(), "ownerId": u.owner_id, "typeId": u.type_id,
                "category": u.category, "q": u.hex.q, "r": u.hex.r, "ruch": 2, "ruchLeft": 2,
                "hp": 10, "embarked": u.embarked,
            })
        })
        .collect();
    let web_vitals: Vec<_> = vitals.iter().map(|(id, v)| (id.to_string(), v)).collect();
    let ids: Vec<String> = units.iter().map(|u| u.id.to_string()).collect();
    let dimmed_ids: Vec<String> = (units.iter())
        .filter(|u| u.dimmed)
        .map(|u| u.id.to_string())
        .collect();
    let mut json = serde_json::json!({
        "frame": [OWNER_CSS.0, OWNER_CSS.1],
        "units": web_units,
        "dimmed": dimmed_ids,
        "stack": {
            "visibleIds": ids, "badgeByRepId": [], "starvingRepIds": [],
            "goldDeficitRepIds": [], "vitalsByRepId": web_vitals,
        },
        "unitOwners": {
            "me": 0,
            "owners": UNIT_OWNERS.iter().map(|&(id, civ, relation, city_state, _)| serde_json::json!({
                "ownerId": id, "civ": civ, "relation": relation, "cityState": city_state,
            })).collect::<Vec<_>>(),
        },
    });

    let draw = |units: &[vm::UnitViewDto]| {
        let n = full.view.hexes.len();
        let layers = vm::RenderLayersDto {
            contract_version: vm::CONTRACT_VERSION,
            viewer: vm::ViewerDto {
                owner_id: owners[0].owner_id,
                fog_active: false,
            },
            turn: 1,
            hex_state: full.hex_state.clone(),
            fog: vm::FogViewDto {
                state: vec![vm::FogState::Visible; n],
            },
            owners: owners.clone(),
            cities: Vec::new(),
            units: units.to_vec(),
            stacks: vm::StackViewDto {
                visible_ids: units.iter().map(|u| u.id).collect(),
                badge_by_rep_id: Vec::new(),
                starving_rep_ids: Vec::new(),
                gold_deficit_rep_ids: Vec::new(),
                vitals_by_rep_id: vitals.clone(),
            },
            sieges: Vec::new(),
            wonders: Vec::new(),
            territory: vm::TerritoryViewDto {
                by_owner: Vec::new(),
            },
            overlays: vm::OverlaysViewDto {
                culture_range: None,
                religion_range: None,
                trade_routes: Vec::new(),
                okolica: None,
                worker_fields: Vec::new(),
                reachable: Vec::new(),
                build_highlight: vm::BuildHighlightDto {
                    kind: vm::BuildHighlightKind::Improvement,
                    hexes: Vec::new(),
                },
                selection: None,
                path_route: None,
            },
            battle: None,
            reveal: None,
        };
        let map = MapStatic::from_dto(&full.view).expect("map");
        let frame = FrameInputs::from_dto(&map, &layers, &MapUiState::WEB_INITIAL, false)
            .expect("frame inputs");
        let mut scene = MapScene::new(&map, &frame, MapDetailQuality::High);
        scene.apply(&frame).expect("apply");
        let mut out = unit_batches(scene.units());
        out.extend(unit_plate_batches(scene.units()));
        let mut textures = TokenSignTextures::default();
        out.extend(unit_sign_batches(
            scene.units(),
            &BundledTokenAssets,
            &mut textures,
            None,
        ));
        out
    };
    let all = draw(&units);
    let undimmed: Vec<vm::UnitViewDto> = (units.iter().cloned())
        .map(|u| vm::UnitViewDto { dimmed: false, ..u })
        .collect();
    assert_dim_only_models(&undimmed, &draw(&undimmed), &all, &dimmed_ids);

    let mut rois = Vec::new();
    for id in &ids {
        let part = |prefix: &str| -> Vec<MeshBatch> {
            (all.iter())
                .filter(|b| b.label.starts_with(&format!("{prefix}:{id}")))
                .filter(|b| prefix != "unit" || b.material.shading != Shading::Unlit)
                .cloned()
                .collect()
        };
        let boxed = |b: &[MeshBatch]| label_px_box(b, cam, OWNER_CSS);
        let plate = boxed(&part("plate"));
        let mut model = boxed(&part("unit"));
        // Below the plate, which hides the head.
        model[1] = model[1].max(plate[3] + ROI_PAD);
        rois.push(owner_roi(&format!("model@{id}"), model));
        rois.push(owner_roi(&format!("plate@{id}"), plate));
    }
    json["roi"] = rois.into();

    let mut objs = if drop {
        report("WEB COMPARE: negative test, first unit left out of the Rust frame");
        draw(&units[1..])
    } else if on("WEB_COMPARE_NO_DIM") {
        report("WEB COMPARE: negative test, no token dimmed in the Rust frame");
        draw(&undimmed)
    } else {
        all
    };
    if on("WEB_COMPARE_DIM_PLATE") {
        report("WEB COMPARE: negative test, plates of the dimmed tokens dimmed in the Rust frame");
        for b in &mut objs {
            let sign = (dimmed_ids.iter())
                .any(|id| !b.label.starts_with("unit:") && batch_of(&b.label, id));
            if sign {
                b.material.transparent = true;
                b.material.opacity = b.material.opacity.min(0.45);
            }
        }
    }
    (objs, json)
}

/// Whether the batch `label` (`<kind>:<unit id>` + `#…` / `/…`) is of unit `id`.
fn batch_of(label: &str, id: &str) -> bool {
    label.split_once(':').is_some_and(|(_, rest)| {
        rest.strip_prefix(id)
            .is_some_and(|t| !t.starts_with(|c: char| c.is_ascii_digit()))
    })
}

/// Dimming changes only the materials of the dimmed tokens (ceiling 0.45, not
/// a factor): every other batch (full tokens, plates, signs) is the same as
/// without it.
fn assert_dim_only_models(
    units: &[vm::UnitViewDto],
    undimmed: &[MeshBatch],
    dimmed: &[MeshBatch],
    dimmed_ids: &[String],
) {
    assert_eq!(undimmed.len(), dimmed.len());
    let mut changed = std::collections::BTreeSet::new();
    for (a, b) in undimmed.iter().zip(dimmed) {
        assert_eq!(a.label, b.label);
        let target =
            (dimmed_ids.iter()).find(|id| b.label.starts_with("unit:") && batch_of(&b.label, id));
        let Some(id) = target else {
            assert!(a == b, "{} unchanged by dimming", a.label);
            continue;
        };
        assert!(b.material.transparent, "{} transparent", b.label);
        let base = if a.material.transparent {
            a.material.opacity
        } else {
            1.0
        };
        assert_eq!(b.material.opacity, base.min(0.45), "{} opacity", b.label);
        if a != b {
            changed.insert(id.clone());
        }
    }
    assert_eq!(
        changed.len(),
        dimmed_ids.len(),
        "every dimmed token changed"
    );
    assert!(dimmed_ids.len() < units.len(), "a full token beside them");
}
