//! `gpu` — GPU layer on top of `wgpu` (compiled only with the `gpu` feature):
//! device/queue ownership, surfaces, render passes, offscreen
//! render-to-texture for the 1:1 comparison harness.
//!
//! Topics: **RR-T1** (embedding spike under the Tauri webview), **RR-T2**
//! (first real frame), **RR-T5** (pipelines), **RR-T11** (offscreen harness).
//!
//! Implemented today (R-CLAUDE-R3D-OFFSCREEN-A):
//! - [`context`]: headless instance/adapter/device creation (works on a
//!   software adapter such as Mesa llvmpipe/lavapipe, no window needed);
//! - [`offscreen`]: render-to-texture of a given size, readback to a tightly
//!   packed RGBA buffer and PNG export, plus a minimal WGSL pipeline that draws
//!   a coloured ground quad through the camera of [`crate::pick::camera`];
//! - [`terrain`] (R-CLAUDE-R3D-TEREN-A): the terrain pipeline that draws the
//!   CPU terrain build ([`crate::terrain::build_terrain`]: ocean backdrop,
//!   hex prisms, mountain / hill solids, coast) with web colours, lit like
//!   the web world map ([`lighting`], R-CLAUDE-R3D-TEREN-B), into an sRGB
//!   target;
//! - [`draw`] (R-CLAUDE-R3D-JEDNOSTKI-A): the shared mesh pipeline (lit /
//!   unlit, opaque / transparent, three's draw order), used by the terrain;
//! - [`objects`] (R-CLAUDE-R3D-JEDNOSTKI-A): unit tokens and city models of
//!   the CPU renderers exported and drawn on the terrain;
//! - R-CLAUDE-R3D-JEDNOSTKI-B: three r169 Standard / Phong shading,
//!   `polygonOffset`, colour maps and line loops (city outlines) in
//!   [`draw`] / [`objects`];
//! - [`sprites`] (R-CLAUDE-R3D-ETYKIETY-A): `THREE.Sprite` billboards with
//!   their canvas labels (revolt / siege glyphs, city map badge, yield
//!   labels) drawn through the same mesh pipeline;
//! - [`plates`] (R-CLAUDE-R3D-ETYKIETY-B): unit stat plates (movement / HP
//!   bars) as tilted meshes, lit like in the web;
//! - [`token_signs`] (R-CLAUDE-R3D-D1-ZETON-ZNACZKI-20261223): veteran and
//!   commander stars, Barracks / Forge badges, owner medallion and the 7-hex
//!   band of a general;
//! - [`decor`] (R-CLAUDE-R3D-DEKOR-A): forest / jungle clumps (instanced
//!   like the web `InstancedMesh` layers), improvements, deposit overlays
//!   and villages of the CPU modules, drawn through [`draw`];
//! - [`object_cache`] (R-CLAUDE-R3D-D1-ULEPSZENIA-SESJA-OKNO-20261223): the
//!   improvement / deposit / village batches of the window, kept until the
//!   groups change;
//! - [`list_cache`] (R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224): terrain,
//!   rivers, borders, units, cities and billboards of the window as
//!   [`SharedBatch`]es, kept while their source is the same;
//! - [`effects`] (R-CLAUDE-R3D-CIENIE-MGLA-A): the sun shadow map
//!   (`PCFSoftShadowMap`) and the scene fog of the web, driven by the render
//!   quality tier ([`QualityTier`]), through [`render_batches_with`];
//! - [`wonders`] (R-CLAUDE-R3D-CUDA-A): world wonder models of the CPU
//!   `WonderRenderer` drawn through [`draw`];
//! - [`fog_of_war`] (R-CLAUDE-R3D-MGLA-WOJNY-A): the three fog-of-war states
//!   of the web on prisms, relief solids, coast and backdrop;
//! - [`rivers`] (R-CLAUDE-R3D-RZEKI-GPU-20261222): river ribbons, mouths
//!   and estuary funnels of [`crate::rivers`] with the web river materials
//!   (`fog: false`, no shadows) and the fog-of-war index rebuild;
//! - [`pick`] (R-CLAUDE-R3D-ETYKIETY-B): pixel → unit / city / hex /
//!   background on the GPU frame, through the CPU raycast of [`crate::pick`].
//!
//! The pinned `wgpu` crate is re-exported so that tests and follow-up topics
//! use exactly the version pinned in `Cargo.toml`.

pub mod battle;
pub mod context;
pub mod decor;
pub mod draw;
pub mod effects;
pub mod error;
pub mod fog_of_war;
pub mod image;
pub mod label_sprites;
pub mod lighting;
pub mod list_cache;
pub mod object_cache;
pub mod objects;
pub mod offscreen;
pub mod part_lod;
pub mod pick;
pub mod plates;
pub mod quality;
pub mod rivers;
pub mod session_map;
pub mod siege_cache;
pub mod sky;
pub mod sprites;
pub mod terrain;
pub mod territory;
pub mod token_signs;
pub mod wonders;

pub mod map_overlays;

pub use battle::{
    battle_batches, battle_clear_color, battle_effects, battle_instanced_batches, battle_lights,
    battle_line_batches, battle_overview_camera, battle_shadow, render_battle_field,
    render_battle_field_texture, ACES_FILMIC_TONE_MAPPING,
};
pub use context::{msaa_support, GpuContext, MSAA_SAMPLES};
pub use decor::{
    decor_batches, desert_batches, forest_batches, forest_layer_label, map_object_batches,
};
pub use draw::{
    geometry_bounds_center, render_batches, render_batches_cached,
    render_batches_persistent_target, render_batches_with, BatchMaterial, BatchTexture,
    BatchTopology, DrawCamera, FaceSide, FrameCacheStats, FrameCpuTimes, GpuFrameCache, MeshBatch,
    Shading, SharedBatch,
};
pub use effects::{
    casts_shadow, pcf_soft, receives_fog, receives_shadow, shadow_scene_key, FrameEffects,
    QualityTier, RenderPreset, SceneFog, ShadowMapCache, ShadowSettings,
};
pub use error::GpuError;
pub use fog_of_war::{
    apply_fog_of_war, backdrop_scene_fog, deep_ocean_clear_color, drawn_instances,
    fog_hidden_clear_color, fog_of_war_batches, map_scene_background, map_scene_clear_color,
    map_scene_terrain_batches, FogOfWar,
};
pub use image::RgbaImage;
pub use label_sprites::{
    unit_label_sprites, worker_icon_sprites, yield_label_sprites, UnitLabelTextures,
};
pub use lighting::{DirLight, SceneLights};
pub use list_cache::{share, BillboardCache, MapListCache};
pub use object_cache::{DecorBatchCache, MapObjectBatchCache, WonderBatchCache};
pub use objects::{
    city_batches, city_outline_batches, ghost_batches, render_world, scene_batches, unit_batches,
    unit_overlay_batches, GHOST_LABEL, HIGHLIGHT_LABEL, ROUTE_LABEL, SELECTION_LABEL,
};
pub use offscreen::{
    camera_view_proj_wgpu, read_texture_rgba8, render_ground_quad, GroundQuadScene,
};
pub use part_lod::{city_batches_lod, small_part_cutoff, unit_batches_lod};
pub use pick::{pick, project_to_pixel, GpuPick, PickTargets};
pub use plates::{
    cached_plate_textures, overlay_batches, overlay_world_matrices, plate_texture,
    unit_plate_batches,
};
pub use quality::QualityEffects;
pub use rivers::{map_scene_river_batches, river_batches, river_label, RiverFog, RIVER_LABEL};
pub use session_map::{
    fog_of_war_from_sets, render_session_map, render_session_map_fogged,
    render_session_world_cached, render_session_world_fogged, retain_terrain_at_zoom,
    session_map_batches, session_object_batches, session_object_batches_with, session_sky_batches,
    session_world_batches, SessionDraw, SessionMapStats,
};
pub use siege_cache::SiegeBatchCache;
pub use sky::{sky_decor_batches, sky_map_span, SKY_LABEL};
pub use sprites::{
    canvas_texture, city_badge_sprites, export_sprite_batches, glyph_texture, SpriteDraw,
};
pub use terrain::{render_terrain, render_terrain_lit, terrain_batches, TerrainBatch};
pub use territory::{map_scene_territory_batches, overlay_group_batches, TERRITORY_LABEL};
pub use token_signs::{
    general_ring_batches, unit_sign_batches, TokenSignAssets, TokenSignTextures, BARRACKS_LABEL,
    COMMANDER_LABEL, FORGE_LABEL, GENERAL_LABEL, OWNER_LABEL, STARS_LABEL,
};
pub use wgpu;
pub use wonders::{placed_wonder_scene, wonder_batches};

pub use map_overlays::{
    map_overlay_batches, map_overlay_sprites, MapOverlayCache, MapOverlays, CULTURE_RANGE_LABEL,
    OKOLICA_LABEL, RELIGION_RANGE_LABEL, TRADE_ROUTE_LABEL,
};
