//! State -> scene: the engine session as the CPU renderer scene and the
//! draw batches of the GPU layer.
//!
//! The scene comes from the production `RenderClient` (the same adapter the
//! 2D/IPC path uses: `GetRenderMap` once per session, `GetRenderFrame` per
//! state change), so the 3D window shows exactly what the engine state says:
//! terrain prisms, unit tokens, city models and city outlines. Rivers, fog
//! tint, decor, labels and plates are follow-up topics (R3D-RZEKI-MGLA,
//! R3D-CUDA, ...): the batches of those exist in the renderer, wiring them in
//! is not part of this topic.

use std::sync::{Arc, Mutex};

use civ_client::{MapDetailQuality, MapScene, RenderClient};
use civ_renderer::camera::CameraController;
use civ_renderer::gpu::draw::{render_batches, render_batches_with_target};
use civ_renderer::gpu::{
    city_batches, city_outline_batches, map_scene_clear_color, map_scene_terrain_batches,
    unit_batches, wgpu, FrameEffects, GpuContext, MeshBatch, RgbaImage, SceneLights,
};
use civ_renderer::pick::camera::{far_clip_roblox, PickCamera};
use civ_renderer::pick::hex::ClientRect;

use crate::bridge::{CivEngineAdapter, EngineBridge};
use crate::EngineBridgeRenderSource;

/// Background colour behind the map (linear RGBA, opaque dark blue).
pub const CLEAR_COLOR: [f64; 4] = [0.035, 0.06, 0.11, 1.0];

type SharedEngine = Arc<Mutex<EngineBridge<CivEngineAdapter>>>;

/// The renderer scene of one engine session.
pub struct SessionScene {
    client: RenderClient<EngineBridgeRenderSource>,
    generation: u64,
    map_size: (u32, u32),
}

impl SessionScene {
    /// Loads the session `generation` from `engine`: map once, then the frame.
    ///
    /// # Errors
    ///
    /// A message when the engine rejects the generation (stale or unknown
    /// session) or the renderer cannot compose the frame.
    pub fn load(engine: SharedEngine, generation: u64) -> Result<Self, String> {
        let source = EngineBridgeRenderSource::new(engine, generation);
        let mut client = RenderClient::new(source, MapDetailQuality::High);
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
        if client.scene().is_none() {
            return Err("RenderClient built no scene".to_owned());
        }
        Ok(Self {
            client,
            generation,
            map_size,
        })
    }

    /// Re-reads the frame of the same session after a state change.
    ///
    /// # Errors
    ///
    /// As [`Self::load`].
    pub fn refresh(&mut self) -> Result<(), String> {
        self.client
            .on_state_changed_for_generation(self.generation)
            .map_err(|e| format!("render frame for session {}: {e}", self.generation))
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

    /// Draw batches of the objects on the terrain (units, cities, outlines),
    /// in the draw order of the web scene: units, cities, outlines.
    ///
    /// # Errors
    ///
    /// When the scene was not built.
    pub fn object_batches(&self) -> Result<Vec<MeshBatch>, String> {
        let scene = self.scene()?;
        let mut batches = unit_batches(scene.units());
        batches.extend(city_batches(scene.cities()));
        batches.extend(city_outline_batches(scene.cities()));
        Ok(batches)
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
    /// `applyTerrainFog`, backdrop only with `showOceanBackdrop`), then
    /// `objects`. Without the fog pass the solids and the ocean backdrop of
    /// unknown hexes were drawn over the zeroed land prisms: hills on a sea
    /// plane where the land should be (R-CLAUDE-R3D-TEREN-NATYWNY).
    ///
    /// # Errors
    ///
    /// When the scene was not built.
    pub fn world_batches(
        &self,
        objects: &[MeshBatch],
    ) -> Result<(Vec<MeshBatch>, [f64; 4]), String> {
        let scene = self.scene()?;
        let mut batches = map_scene_terrain_batches(scene);
        batches.extend_from_slice(objects);
        Ok((batches, map_scene_clear_color(scene, CLEAR_COLOR)))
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
        objects: &[MeshBatch],
        camera: &PickCamera,
    ) -> Result<RgbaImage, String> {
        let (batches, clear) = self.world_batches(objects)?;
        render_batches(
            ctx,
            width,
            height,
            &batches,
            camera,
            &SceneLights::web_roblox(),
            clear,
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
        objects: &[MeshBatch],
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
            &FrameEffects::NONE,
        )
        .map_err(|e| format!("render_world_texture {width}x{height}: {e}"))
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
mod tests {
    use super::*;
    use crate::bridge::{BridgeRequest, EngineCommand};
    use crate::gpu3d::camera::{CameraRig, WindowInput};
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
        let objects = scene.object_batches().expect("objects");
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
                eprintln!("SKIPPED [gpu3d scene render]: no GPU adapter ({err})");
                return;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        let (engine, generation) = engine_with_session();
        let scene = SessionScene::load(engine, generation).expect("load");
        let objects = scene.object_batches().expect("objects");
        let camera = world_camera(scene.map_size(), 320, 200);
        let image = scene
            .render(&ctx, 320, 200, &objects, &camera)
            .expect("render");
        assert_eq!((image.width, image.height), (320, 200));
        let first = image.pixel(0, 0).expect("pixel");
        assert!(
            image.data.chunks_exact(4).any(|px| px != first),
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
                eprintln!("SKIPPED [gpu3d window frame]: no GPU adapter ({err})");
                return;
            }
            Err(other) => panic!("unexpected GPU error: {other}"),
        };
        let objects = scene.object_batches().expect("objects");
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
        let sea = |px: &[u8]| px[0] < 0x50 && (0x60..0x78).contains(&px[1]) && px[2] > 0x78;
        let green = |px: &[u8]| px[1] > px[0] + 10 && px[1] > px[2] + 10;
        let px = image.data.chunks_exact(4);
        let sea_n = px.clone().filter(|p| sea(p)).count();
        let green_n = px.filter(|p| green(p)).count();
        eprintln!("gpu3d window frame: sea-coloured px = {sea_n}, green land px = {green_n}");
        assert_eq!(sea_n, 0, "no ocean backdrop over unknown hexes");
        assert!(green_n > 1000, "the known land is drawn: {green_n}");
    }
}
