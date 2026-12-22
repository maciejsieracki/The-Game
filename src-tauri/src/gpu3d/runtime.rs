//! The render thread: owns the GPU context, the surface and the scene.
//!
//! Everything GPU lives on this one thread (wgpu objects are created here,
//! except the surface, which must be created on the main thread and is moved
//! in). The thread executes the [`FramePlan`] of [`LoopState`], renders the
//! scene offscreen only when something changed and re-presents the cached frame
//! otherwise. Errors never take the game down: a failing init or reload is
//! logged and the loop stays alive (or ends) without touching the engine.

use std::path::PathBuf;
use std::sync::mpsc::{Receiver, TryRecvError};
use std::sync::{Arc, Mutex};
use std::thread::JoinHandle;
use std::time::Instant;

use civ_renderer::gpu::{msaa_support, wgpu, GpuContext, MeshBatch, RgbaImage};
use serde::Serialize;

use super::battle::{world_input_allowed, BattleOverlay};
use super::camera::{CameraRig, WindowInput};
use super::pacing::{pause_for, FramePlan, LoopCmd, LoopState};
use super::present::{PresentOutcome, PresentPath, Presenter};
use super::scene::{initial_zoom_flags, world_camera, zoom_flags_at, SessionScene, CLEAR_COLOR};
use crate::bridge::{CivEngineAdapter, EngineBridge};
use civ_renderer::core::zoom_lod::ZoomLodFlags;

type SharedEngine = Arc<Mutex<EngineBridge<CivEngineAdapter>>>;

/// Counters shared with the owner (report of the autopilot, diagnostics).
#[derive(Debug, Default, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LoopStats {
    /// Adapter description (empty until the GPU is initialised).
    pub adapter: String,
    /// Surface configuration (empty until configured).
    pub surface: String,
    /// Frames handed to the swap chain.
    pub frames_presented: u64,
    /// Present attempts that were skipped (occluded, outdated, ...).
    pub frames_skipped: u64,
    /// Scene (re)loads from the engine.
    pub reloads: u64,
    /// Offscreen renders of the scene.
    pub renders: u64,
    /// Last offscreen render time in milliseconds.
    pub last_render_ms: f64,
    /// Session generation of the shown scene.
    pub generation: Option<u64>,
    /// Map size in hexes of the shown scene.
    pub map_size: Option<(u32, u32)>,
    /// Draw batches of the objects (units, cities, outlines).
    pub object_batches: usize,
    /// Surface size in physical pixels.
    pub surface_size: (u32, u32),
    /// Last error (reload / render), if any.
    pub last_error: Option<String>,
    /// The loop ended cleanly.
    pub finished: bool,
    /// Inputs of the command `gpu3d_input` handed to the loop (`accept_input`).
    pub inputs_accepted: u64,
    /// Inputs of the command `gpu3d_input` refused (foreign sender, bad payload).
    pub inputs_rejected: u64,
}

/// Self-driving run for one native pass (no human at the keyboard).
#[derive(Debug, Clone)]
pub struct Autopilot {
    /// Presented frames with a loaded scene after which the run ends.
    pub frames: u64,
    /// Directory of `gpu3d-frame.png` and `gpu3d-report.json`.
    pub out_dir: PathBuf,
}

/// Everything the render thread needs.
pub struct ThreadArgs {
    pub instance: wgpu::Instance,
    pub surface: wgpu::Surface<'static>,
    pub size: (u32, u32),
    pub engine: SharedEngine,
    pub rx: Receiver<LoopCmd>,
    pub stats: Arc<Mutex<LoopStats>>,
    pub autopilot: Option<Autopilot>,
    /// Called once when the autopilot finished (the app exits from here).
    pub on_done: Option<Box<dyn FnOnce() + Send>>,
}

/// Starts the render thread.
///
/// # Errors
///
/// When the OS refuses the thread.
pub fn spawn(args: ThreadArgs) -> std::io::Result<JoinHandle<()>> {
    std::thread::Builder::new()
        .name("civ-gpu3d".into())
        .spawn(move || thread_main(args))
}

fn log_line(msg: &str) {
    log::info!("gpu3d: {msg}");
    eprintln!("gpu3d: {msg}");
}

fn with_stats(stats: &Arc<Mutex<LoopStats>>, f: impl FnOnce(&mut LoopStats)) {
    if let Ok(mut s) = stats.lock() {
        f(&mut s);
    }
}

/// Adapter + device compatible with `surface` (same limits policy as the
/// headless renderer context, so every offscreen draw works unchanged).
fn init_gpu(
    instance: &wgpu::Instance,
    surface: &wgpu::Surface<'_>,
) -> Result<(GpuContext, wgpu::Adapter), String> {
    let options = wgpu::RequestAdapterOptions {
        power_preference: wgpu::PowerPreference::from_env().unwrap_or_default(),
        compatible_surface: Some(surface),
        ..Default::default()
    };
    let adapter = pollster::block_on(instance.request_adapter(&options))
        .map_err(|e| format!("request_adapter: {e}"))?;
    let descriptor = wgpu::DeviceDescriptor {
        label: Some("civ gpu3d device"),
        required_features: wgpu::Features::empty(),
        required_limits: wgpu::Limits::downlevel_defaults().using_resolution(adapter.limits()),
        ..Default::default()
    };
    let (device, queue) = pollster::block_on(adapter.request_device(&descriptor))
        .map_err(|e| format!("request_device: {e}"))?;
    let mut ctx = GpuContext {
        adapter_info: adapter.get_info(),
        device,
        queue,
        msaa_max: msaa_support(&adapter),
        msaa_samples: 1,
    };
    // MSAA of the map pass (web `antialias`, R-CLAUDE-R3D-ANTYALIASING-20261222).
    // Off until a scene is loaded, like the web default render quality
    // (`medium`, `mapRenderStyle.ts:150`); every scene load / quality refresh
    // then applies `preset.antialias` ([`sync_antialias`]).
    // `CIV_GPU3D_MSAA` overrides it for checks.
    let samples = ctx.set_antialias(msaa_wanted(false, msaa_env_override()));
    log_line(&format!(
        "msaa samples={samples} (adapter max {})",
        ctx.msaa_max
    ));
    Ok((ctx, adapter))
}

/// Diagnostic override `CIV_GPU3D_MSAA`: `1`/`true`/`on` forces MSAA on,
/// `0`/`false`/`off` forces it off, anything else (or unset) follows the
/// quality preset.
fn msaa_env_override() -> Option<bool> {
    std::env::var("CIV_GPU3D_MSAA")
        .ok()
        .and_then(|v| parse_msaa_override(&v))
}

fn parse_msaa_override(v: &str) -> Option<bool> {
    match v.trim() {
        "1" | "true" | "on" => Some(true),
        "0" | "false" | "off" => Some(false),
        _ => None,
    }
}

/// MSAA wanted for a frame: the diagnostic override, else `preset.antialias`.
const fn msaa_wanted(preset_antialias: bool, env_override: Option<bool>) -> bool {
    match env_override {
        Some(on) => on,
        None => preset_antialias,
    }
}

/// Applies `preset.antialias` of the shown scene (R-CLAUDE-R3D-AA-PRESETY-20261222)
/// without restarting the window: the mesh pass reads `ctx.msaa_samples`
/// on every draw. Returns the new sample count when it changed.
fn sync_antialias(ctx: &mut GpuContext, scene: Option<&SessionScene>) -> Option<u32> {
    let preset = scene.is_some_and(|s| s.quality().antialias());
    let before = ctx.msaa_samples;
    let after = ctx.set_antialias(msaa_wanted(preset, msaa_env_override()));
    (after != before).then_some(after)
}

/// Solid frame in the background colour (shown before a session exists).
#[must_use]
pub fn solid_frame(width: u32, height: u32) -> RgbaImage {
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    let px = CLEAR_COLOR.map(|c| (c * 255.0).round().clamp(0.0, 255.0) as u8);
    let count = usize::try_from(u64::from(width) * u64::from(height)).unwrap_or(0);
    RgbaImage {
        width,
        height,
        data: px.iter().copied().cycle().take(count * 4).collect(),
    }
}

struct World {
    scene: Option<SessionScene>,
    objects: Vec<MeshBatch>,
    /// `zoomFlags` the `objects` were built with (`setZoomLod`).
    zoom: ZoomLodFlags,
    image: Option<RgbaImage>,
    texture: Option<wgpu::Texture>,
    battle: BattleOverlay,
}

impl World {
    /// Loads (or refreshes) the scene for `generation`. A bad battle setup
    /// does not fail the reload (the world map stays usable): it is returned
    /// as `Ok(Some(error))` for the caller to log.
    fn reload(&mut self, engine: &SharedEngine, generation: u64) -> Result<Option<String>, String> {
        match self.scene.as_mut() {
            Some(scene) if scene.generation() == generation => scene.refresh()?,
            _ => self.scene = Some(SessionScene::load(Arc::clone(engine), generation)?),
        }
        let scene = self.scene.as_mut().ok_or("scene vanished")?;
        scene.set_zoom_shadows(self.zoom.shadows);
        self.objects = scene.object_batches(&self.zoom)?;
        Ok(self.battle.sync_or_report(scene.battle()))
    }

    /// `setZoomLod(dist, minDist, maxDist)` after a camera change
    /// (`main.ts:44289`, `scene.ts:3516-3523`): rebuilds the objects only
    /// when the LOD flags changed (`level === currentZoomLod` returns early).
    fn set_zoom_lod(&mut self, rig: &CameraRig) -> Result<(), String> {
        let (Some(focus), Some(controller)) = (rig.focus_state(), rig.controller()) else {
            return Ok(());
        };
        let (min_dist, max_dist) = controller.dist_limits();
        if let Some(scene) = self.scene.as_mut() {
            scene.set_badge_zoom_lod(focus.dist)?;
        }
        let zoom = zoom_flags_at(focus.dist, min_dist, max_dist);
        if zoom == self.zoom {
            return Ok(());
        }
        self.zoom = zoom;
        if let Some(scene) = self.scene.as_mut() {
            scene.set_zoom_shadows(self.zoom.shadows);
            self.objects = scene.object_batches(&self.zoom)?;
        }
        Ok(())
    }

    /// Renders the next frame and hands it to `presenter`: on the GPU-copy
    /// path the offscreen texture stays on the GPU (no readback); on the
    /// readback path (or before a session exists) RGBA bytes are uploaded.
    fn render(
        &mut self,
        ctx: &GpuContext,
        size: (u32, u32),
        presenter: &mut Presenter,
        rig: &CameraRig,
    ) -> Result<(), String> {
        if presenter.path() == PresentPath::GpuCopy {
            if let Some(texture) = self.battle.render_texture(ctx, size.0, size.1) {
                let texture = texture?;
                presenter.set_texture(texture.clone());
                self.texture = Some(texture);
                self.image = None;
                return Ok(());
            }
        } else if let Some(image) = self.battle.render(ctx, size.0, size.1) {
            let image = image?;
            presenter.upload(ctx, &image);
            self.image = Some(image);
            self.texture = None;
            return Ok(());
        }
        self.set_zoom_lod(rig)?;
        let camera = self.scene.as_ref().map(|scene| {
            rig.pick_camera()
                .unwrap_or_else(|| world_camera(scene.map_size(), size.0, size.1))
        });
        // City badges and the revolt / siege icons are billboards of this frame's camera: appended for
        // the frame only, then dropped (the cached objects stay as built).
        let base = self.objects.len();
        if let (Some(scene), Some(camera)) = (self.scene.as_mut(), camera.as_ref()) {
            let labels = scene.label_batches(camera, size.0, size.1)?;
            self.objects.extend(labels);
            let alerts = scene.city_alert_batches(camera, size.0, size.1)?;
            self.objects.extend(alerts);
        }
        let drawn = match (&self.scene, camera) {
            (Some(scene), Some(camera)) if presenter.path() == PresentPath::GpuCopy => scene
                .render_texture(ctx, size.0, size.1, &self.objects, &camera)
                .map(|texture| {
                    presenter.set_texture(texture.clone());
                    self.texture = Some(texture);
                    self.image = None;
                }),
            (Some(scene), Some(camera)) => scene
                .render(ctx, size.0, size.1, &self.objects, &camera)
                .map(|image| {
                    presenter.upload(ctx, &image);
                    self.image = Some(image);
                    self.texture = None;
                }),
            _ => {
                let image = solid_frame(size.0, size.1);
                presenter.upload(ctx, &image);
                self.image = Some(image);
                self.texture = None;
                Ok(())
            }
        };
        self.objects.truncate(base);
        drawn
    }

    /// The last frame as RGBA bytes (reads the GPU texture back when the
    /// GPU-copy path rendered it; only the autopilot report needs this).
    fn last_image(&self, ctx: &GpuContext) -> Option<RgbaImage> {
        if let Some(texture) = &self.texture {
            return civ_renderer::gpu::read_texture_rgba8(
                ctx,
                texture,
                texture.width(),
                texture.height(),
            )
            .ok();
        }
        self.image.clone()
    }
}

/// Routes one command: window inputs (and resizes) go to the camera rig,
/// everything goes to the loop state; a camera move marks a redraw. With a
/// battle open (`battle_open`, web `main.ts:6742`) world-camera inputs are
/// dropped ([`world_input_allowed`]).
pub fn route_cmd(state: &mut LoopState, rig: &mut CameraRig, cmd: LoopCmd, battle_open: bool) {
    let moved = match &cmd {
        LoopCmd::Input(input) if !world_input_allowed(input, battle_open) => false,
        LoopCmd::Input(input) => rig.apply(input),
        LoopCmd::Resize { width, height } => rig.apply(&WindowInput::Resize {
            width: *width,
            height: *height,
        }),
        LoopCmd::SessionChanged { .. } | LoopCmd::Shutdown => false,
    };
    if moved {
        state.camera_changed();
    }
    state.apply(cmd);
}

/// One window frame of the battle playback: advances the battle clock with
/// the wall time (`_advanceVClock`, `battleScene.ts:9500`) and asks for a
/// redraw while the battle scene changes. A playback error is reported, the
/// loop goes on. The wall clock starts at 1 ms so the first frame stores the
/// reference (`vLastWall === 0` is the "not started" mark of the web).
pub fn tick_battle(
    state: &mut LoopState,
    battle: &mut BattleOverlay,
    wall_ms: f64,
    report: impl FnOnce(String),
) {
    match battle.tick(wall_ms + 1.0) {
        Ok(true) => state.camera_changed(),
        Ok(false) => {}
        Err(e) => {
            state.camera_changed();
            report(e);
        }
    }
}

/// One frame of continuous camera pan (held keys) lasting `dt` seconds;
/// a move marks a redraw. Web `main.ts:44285`
/// `if (!isBattleSceneOpen()) camCtrl.update();`: nothing while a battle is
/// open (`update_allowed = false`).
pub fn tick_camera(state: &mut LoopState, rig: &mut CameraRig, dt: f64, update_allowed: bool) {
    if update_allowed && rig.tick(dt) {
        state.camera_changed();
    }
}

#[allow(clippy::too_many_lines)]
fn thread_main(args: ThreadArgs) {
    let ThreadArgs {
        instance,
        surface,
        size,
        engine,
        rx,
        stats,
        autopilot,
        on_done,
    } = args;
    let (mut ctx, adapter) = match init_gpu(&instance, &surface) {
        Ok(v) => v,
        Err(e) => {
            log_line(&format!("GPU init failed, 3D window stays blank: {e}"));
            with_stats(&stats, |s| {
                s.last_error = Some(e);
                s.finished = true;
            });
            return;
        }
    };
    log_line(&format!("adapter: {}", ctx.describe()));
    let mut presenter = match Presenter::new(&ctx, &adapter, surface, size.0, size.1) {
        Ok(p) => p,
        Err(e) => {
            log_line(&format!("surface setup failed: {e}"));
            with_stats(&stats, |s| {
                s.last_error = Some(e);
                s.finished = true;
            });
            return;
        }
    };
    log_line(&format!("surface: {}", presenter.describe()));
    with_stats(&stats, |s| {
        s.adapter = ctx.describe();
        s.surface = presenter.describe();
        s.surface_size = presenter.size();
    });

    let mut state = LoopState::new(size.0, size.1);
    let mut world = World {
        scene: None,
        objects: Vec::new(),
        zoom: initial_zoom_flags(),
        image: None,
        texture: None,
        battle: BattleOverlay::new(),
    };
    let mut rig = CameraRig::new(size.0, size.1);
    let mut autopilot_frames: u64 = 0;
    let started = Instant::now();
    let mut last_tick = Instant::now();
    'frames: loop {
        loop {
            match rx.try_recv() {
                Ok(cmd) => route_cmd(&mut state, &mut rig, cmd, world.battle.is_open()),
                Err(TryRecvError::Empty) => break,
                Err(TryRecvError::Disconnected) => {
                    state.apply(LoopCmd::Shutdown);
                    break;
                }
            }
        }
        let now = Instant::now();
        tick_camera(
            &mut state,
            &mut rig,
            now.duration_since(last_tick).as_secs_f64(),
            world.battle.world_camera_update_allowed(),
        );
        last_tick = now;
        tick_battle(
            &mut state,
            &mut world.battle,
            now.duration_since(started).as_secs_f64() * 1000.0,
            |e| {
                log_line(&e);
                with_stats(&stats, |s| s.last_error = Some(e.clone()));
            },
        );
        let plan = state.plan();
        match plan {
            FramePlan::Exit => break 'frames,
            FramePlan::Idle | FramePlan::Present => {}
            FramePlan::Reload { generation } => match world.reload(&engine, generation) {
                Ok(battle_error) => with_stats(&stats, |s| {
                    if let Some(samples) = sync_antialias(&mut ctx, world.scene.as_ref()) {
                        log_line(&format!("msaa samples={samples} (quality preset)"));
                    }
                    if let Some(e) = battle_error {
                        log_line(&format!("battle of session {generation} not shown: {e}"));
                        s.last_error = Some(e);
                    }
                    if let Some((w, h)) = world.scene.as_ref().map(SessionScene::map_size) {
                        rig.set_map(w, h, generation);
                    }
                    s.reloads += 1;
                    s.generation = Some(generation);
                    s.map_size = world.scene.as_ref().map(SessionScene::map_size);
                    s.object_batches = world.objects.len();
                }),
                Err(e) => {
                    log_line(&format!("reload of session {generation} failed: {e}"));
                    with_stats(&stats, |s| s.last_error = Some(e));
                    state.reload_failed();
                }
            },
            FramePlan::Redraw => {}
        }
        if matches!(plan, FramePlan::Reload { .. } | FramePlan::Redraw) {
            let target = state.size();
            if presenter.size() != target {
                presenter.resize(&ctx, target.0, target.1);
            }
            let t0 = Instant::now();
            match world.render(&ctx, target, &mut presenter, &rig) {
                Ok(()) => {
                    state.frame_ready();
                    with_stats(&stats, |s| {
                        s.renders += 1;
                        s.last_render_ms = t0.elapsed().as_secs_f64() * 1000.0;
                        s.surface_size = presenter.size();
                    });
                }
                Err(e) => {
                    log_line(&format!("render failed: {e}"));
                    with_stats(&stats, |s| s.last_error = Some(e));
                    state.render_failed();
                }
            }
        }
        if plan != FramePlan::Idle {
            match presenter.present(&ctx) {
                PresentOutcome::Presented => {
                    with_stats(&stats, |s| s.frames_presented += 1);
                    if world.scene.is_some() {
                        autopilot_frames += 1;
                    }
                }
                PresentOutcome::Skipped(why) => {
                    with_stats(&stats, |s| {
                        s.frames_skipped += 1;
                        if s.frames_skipped <= 5 {
                            log_line(&format!("present skipped: {why}"));
                        }
                    });
                }
            }
        }
        if let Some(pilot) = &autopilot {
            if autopilot_frames >= pilot.frames {
                finish_autopilot(pilot, world.last_image(&ctx), &stats, started);
                break 'frames;
            }
        }
        let pause = pause_for(plan);
        if !pause.is_zero() {
            std::thread::sleep(pause);
        }
    }
    with_stats(&stats, |s| s.finished = true);
    log_line("render loop ended, GPU resources released");
    drop(presenter);
    drop(ctx);
    if autopilot.is_some() {
        if let Some(done) = on_done {
            done();
        }
    }
}

/// Writes the last offscreen frame and the stats of an autopilot run.
fn finish_autopilot(
    pilot: &Autopilot,
    image: Option<RgbaImage>,
    stats: &Arc<Mutex<LoopStats>>,
    started: Instant,
) {
    if let Err(e) = std::fs::create_dir_all(&pilot.out_dir) {
        log_line(&format!(
            "autopilot: cannot create {}: {e}",
            pilot.out_dir.display()
        ));
    }
    let png = pilot.out_dir.join("gpu3d-frame.png");
    match &image {
        Some(image) => match image.save_png(&png) {
            Ok(()) => log_line(&format!("autopilot: frame saved to {}", png.display())),
            Err(e) => log_line(&format!("autopilot: PNG failed: {e}")),
        },
        None => log_line("autopilot: no frame to save"),
    }
    let snapshot = stats.lock().map(|s| s.clone()).unwrap_or_default();
    let report = serde_json::json!({
        "elapsedMs": started.elapsed().as_secs_f64() * 1000.0,
        "framesRequested": pilot.frames,
        "stats": snapshot,
    });
    let path = pilot.out_dir.join("gpu3d-report.json");
    match serde_json::to_string_pretty(&report) {
        Ok(text) => match std::fs::write(&path, text) {
            Ok(()) => log_line(&format!("autopilot: report saved to {}", path.display())),
            Err(e) => log_line(&format!("autopilot: report write failed: {e}")),
        },
        Err(e) => log_line(&format!("autopilot: report serialise failed: {e}")),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// R-CLAUDE-R3D-AA-PRESETY-20261222: the window MSAA follows
    /// `preset.antialias`; `CIV_GPU3D_MSAA` stays a diagnostic override.
    #[test]
    fn msaa_follows_preset_unless_overridden() {
        assert!(msaa_wanted(true, None));
        assert!(!msaa_wanted(false, None));
        assert!(msaa_wanted(false, Some(true)));
        assert!(!msaa_wanted(true, Some(false)));
        assert_eq!(parse_msaa_override(" on "), Some(true));
        assert_eq!(parse_msaa_override("1"), Some(true));
        assert_eq!(parse_msaa_override("off"), Some(false));
        assert_eq!(parse_msaa_override("0"), Some(false));
        assert_eq!(parse_msaa_override(""), None);
        assert_eq!(parse_msaa_override("auto"), None);
    }

    #[test]
    fn solid_frame_is_the_clear_colour_and_tightly_packed() {
        let img = solid_frame(3, 2);
        assert_eq!((img.width, img.height), (3, 2));
        assert_eq!(img.data.len(), 3 * 2 * 4);
        let expected = CLEAR_COLOR.map(|c| (c * 255.0).round() as u8);
        assert_eq!(img.pixel(2, 1), Some(expected));
        assert_eq!(expected[3], 255);
    }

    #[test]
    fn camera_inputs_through_the_loop_redraw_with_the_new_view() {
        let mut state = LoopState::new(640, 400);
        let mut rig = CameraRig::new(640, 400);
        rig.set_map(20, 14, 1);
        let start = rig.view_proj();
        assert_eq!(state.plan(), FramePlan::Redraw);
        state.frame_ready();
        // A mouse move without a press changes nothing.
        route_cmd(
            &mut state,
            &mut rig,
            LoopCmd::Input(WindowInput::MouseMove { x: 10.0, y: 10.0 }),
            false,
        );
        assert_eq!(state.plan(), FramePlan::Present);
        // Drag pans (web: the first move past 6 px only arms the drag, the
        // next one pans): one redraw.
        for input in [
            WindowInput::MouseDown {
                button: 0,
                x: 100.0,
                y: 100.0,
            },
            WindowInput::MouseMove { x: 120.0, y: 110.0 },
            WindowInput::MouseMove { x: 180.0, y: 140.0 },
            WindowInput::MouseUp,
        ] {
            route_cmd(&mut state, &mut rig, LoopCmd::Input(input), false);
        }
        assert_eq!(state.plan(), FramePlan::Redraw);
        state.frame_ready();
        assert_ne!(rig.view_proj(), start, "view_proj follows the drag");
        // A held key pans on every tick.
        route_cmd(
            &mut state,
            &mut rig,
            LoopCmd::Input(WindowInput::KeyDown {
                key: "ArrowLeft".into(),
            }),
            false,
        );
        let before = rig.view_proj();
        tick_camera(&mut state, &mut rig, 1.0 / 60.0, true);
        assert_eq!(state.plan(), FramePlan::Redraw);
        state.frame_ready();
        assert_ne!(rig.view_proj(), before);
        // Resize reaches both the loop and the camera aspect.
        route_cmd(
            &mut state,
            &mut rig,
            LoopCmd::Resize {
                width: 800,
                height: 400,
            },
            false,
        );
        assert_eq!(state.size(), (800, 400));
        assert_eq!(state.plan(), FramePlan::Redraw);
    }

    #[test]
    fn open_battle_freezes_the_world_camera() {
        // main.ts:44285 `if (!isBattleSceneOpen()) camCtrl.update();` and
        // :6742 (map not interactive under the battle overlay).
        let mut state = LoopState::new(640, 400);
        let mut rig = CameraRig::new(640, 400);
        rig.set_map(20, 14, 1);
        state.frame_ready();
        let start = rig.view_proj();
        let key = |k: &str| WindowInput::KeyDown { key: k.into() };
        route_cmd(&mut state, &mut rig, LoopCmd::Input(key("ArrowLeft")), true);
        tick_camera(&mut state, &mut rig, 1.0 / 60.0, false);
        route_cmd(
            &mut state,
            &mut rig,
            LoopCmd::Input(WindowInput::Wheel {
                x: 320.0,
                y: 200.0,
                delta_y: 120.0,
            }),
            true,
        );
        assert_eq!(rig.view_proj(), start, "world camera moved under a battle");
        assert_eq!(state.plan(), FramePlan::Present);
        // Held before the battle, released during it: no pan afterwards.
        route_cmd(
            &mut state,
            &mut rig,
            LoopCmd::Input(key("ArrowRight")),
            false,
        );
        route_cmd(
            &mut state,
            &mut rig,
            LoopCmd::Input(WindowInput::KeyUp {
                key: "ArrowRight".into(),
            }),
            true,
        );
        tick_camera(&mut state, &mut rig, 1.0 / 60.0, true);
        assert_eq!(rig.view_proj(), start, "released key still pans");
    }
}
