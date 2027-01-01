//! The render thread: owns the GPU context, the surface and the scene.
//!
//! Everything GPU lives on this one thread (wgpu objects are created here,
//! except the surface, which must be created on the main thread and is moved
//! in). The thread executes the [`FramePlan`] of [`LoopState`], renders the
//! scene offscreen only when something changed and re-presents the cached frame
//! otherwise. Errors never take the game down: a failing init or reload is
//! logged and the loop stays alive (or ends) without touching the engine.

use std::collections::VecDeque;
use std::panic::{catch_unwind, AssertUnwindSafe};
use std::path::PathBuf;
use std::sync::mpsc::{Receiver, TryRecvError};
use std::sync::{Arc, Mutex};
use std::thread::JoinHandle;
use std::time::Instant;

use civ_renderer::gpu::{
    msaa_support, render_batches_persistent_target, wgpu, GpuContext, GpuFrameCache, RgbaImage,
    SceneLights, SharedBatch, SKY_LABEL,
};
use serde::Serialize;

use super::arrival::Arrival;
use super::battle::{world_input_allowed, BattleOverlay};
use super::battle_audio::{self, BattleAudioEvent};
use super::battle_camera::{canvas_of, tick_battle_camera};
use super::camera::{CameraRig, WindowInput};
use super::city_pick::{CityPickGate, ToMain};
use super::hint::{Hint, VeteranTip};
use super::map_click::{
    hex_visible, map_cursor_at, run_click, ClickEffect, ClickTracker, MapCursor, MapMouse,
};
use super::map_ui::MapUi;
use super::march_audio::{MarchAudioEvent, UnitsSeen};
use super::move_anim::{capture, detect, marching_unit, ActiveMove};
use super::pacing::{pause_for, FramePlan, LoopCmd, LoopState};
use super::plate_pick::{hover_badge, map_target, veteran_stars_unit_at};
use super::present::{read_back, PresentOutcome, Presenter, WindowFrame};
use super::recovery::{self, Attempts, Clock, DeviceWatch, Gpu, Recovered};
use super::scene::{initial_zoom_flags, world_camera, zoom_flags_at, SessionScene, CLEAR_COLOR};
use super::siege_end::SiegeEndDesk;
use super::siege_labels;
use super::siege_lead::{BattleKey, SiegeInbox, SiegeLead};
use super::sign_list::{replace_signs, shows_signs, SignList};
use super::state_event::{MainEvent, UnitArrived};
use super::window_keys::BattleSignal;
use crate::bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand};
use civ_renderer::core::zoom_lod::ZoomLodFlags;
use civ_renderer::pick::hex::HexCoord;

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
    /// Size of the offscreen frame (drawing buffer): CSS size x pixel ratio
    /// of the map or the battle (`renderer.setPixelRatio` + `setSize`),
    /// R-CLAUDE-R3D-RESIZE-OKNA.
    pub render_size: (u32, u32),
    /// Last error (reload / render), if any.
    pub last_error: Option<String>,
    /// The loop ended cleanly.
    pub finished: bool,
    /// A battle covers the map (web `isBattleSceneOpen()`).
    pub battle_open: bool,
    /// A move glide is in flight (web `isAnimating`).
    pub gliding: bool,
    /// The city panel is open in `main` (web `isCityPanelOpen()`).
    pub city_panel_open: bool,
    /// Inputs of the command `gpu3d_input` handed to the loop (`accept_input`).
    pub inputs_accepted: u64,
    /// Inputs of the command `gpu3d_input` refused (foreign sender, bad payload).
    pub inputs_rejected: u64,
    /// `isCityUnitPickOpen()`; the copies made by `clone` share it.
    #[serde(skip)]
    pub city_pick: CityPickGate,
    /// The end screen of a battle in `main`; shared like `city_pick`.
    #[serde(skip)]
    pub siege_end: SiegeEndDesk,
}

/// Self-driving run for one native pass (no human at the keyboard).
#[derive(Debug, Clone)]
pub struct Autopilot {
    /// Presented frames with a loaded scene after which the run ends.
    pub frames: u64,
    /// Directory of `gpu3d-frame.png` and `gpu3d-report.json`.
    pub out_dir: PathBuf,
}

/// Makes a new instance and surface of the window (on the main thread).
pub type Renew = Box<dyn Fn() -> Result<(wgpu::Instance, wgpu::Surface<'static>), String> + Send>;

/// Everything the render thread needs.
pub struct ThreadArgs {
    pub instance: wgpu::Instance,
    pub surface: wgpu::Surface<'static>,
    pub size: (u32, u32),
    pub engine: SharedEngine,
    /// Answers of the siege commands sent by the UI.
    pub siege: SiegeInbox,
    pub rx: Receiver<LoopCmd>,
    pub stats: Arc<Mutex<LoopStats>>,
    pub autopilot: Option<Autopilot>,
    /// Sends an event of the map to `main`; `false` = not sent.
    pub to_main: Box<dyn Fn(MainEvent) -> bool + Send>,
    /// Tells `main` that a battle has covered or left the map.
    pub battle_to_main: Box<dyn Fn(bool) + Send>,
    /// Sets the cursor of the map window to a [`MapCursor`] (`applyMapCanvasCursor`).
    pub cursor_to_window: Box<dyn Fn(MapCursor) + Send>,
    /// Shows the message of a click over the map.
    pub show_hint: Box<dyn Fn(Hint) + Send>,
    /// A new surface after the graphics card was lost.
    pub renew: Renew,
    /// Called once when the 3D view cannot go on, with the reason.
    pub on_failed: Box<dyn FnOnce(String) + Send>,
    /// Called once when the autopilot finished (the app exits from here).
    pub on_done: Option<Box<dyn FnOnce() + Send>>,
    /// Called at the first presented frame of every session (not the solid
    /// frame shown before one) with the generation of that session: `main`
    /// takes the loading board of that session down then.
    /// `None` = nothing to tell.
    pub on_first_frame: Option<FirstFrameHook>,
}

/// Hook of the first presented frame; the argument is the session generation.
pub type FirstFrameHook = Arc<dyn Fn(u64) + Send + Sync>;

/// Runs after each present attempt of the render loop. The first-frame hook
/// fires only for a frame that was really presented while a session scene
/// exists, and once per scene generation: a new or loaded session gets its own
/// first frame. `announced` holds the generation announced last. Returns
/// whether the hook fired.
pub(crate) fn after_present(
    outcome: &PresentOutcome,
    scene_generation: Option<u64>,
    announced: &mut Option<u64>,
    hook: Option<&(dyn Fn(u64) + Send + Sync)>,
) -> bool {
    let Some(generation) = scene_generation else {
        return false;
    };
    if !matches!(outcome, PresentOutcome::Presented) || *announced == Some(generation) {
        return false;
    }
    *announced = Some(generation);
    if let Some(hook) = hook {
        hook(generation);
    }
    true
}

/// Starts the render thread.
///
/// # Errors
///
/// When the OS refuses the thread.
pub fn spawn(mut args: ThreadArgs) -> std::io::Result<JoinHandle<()>> {
    let on_failed = std::mem::replace(&mut args.on_failed, Box::new(drop));
    let stats = Arc::clone(&args.stats);
    std::thread::Builder::new()
        .name("civ-gpu3d".into())
        .spawn(move || run_guarded(&stats, on_failed, || thread_main(args)))
}

/// Runs the loop; an error or a panic of it ends the 3D view, never the game.
fn run_guarded(
    stats: &Arc<Mutex<LoopStats>>,
    on_failed: impl FnOnce(String),
    run: impl FnOnce() -> Result<(), String>,
) {
    let ended = catch_unwind(AssertUnwindSafe(run))
        .unwrap_or_else(|panic| Err(recovery::panic_text(panic.as_ref())));
    with_stats(stats, |s| {
        s.finished = true;
        if let Err(e) = &ended {
            s.last_error = Some(e.clone());
        }
    });
    if let Err(why) = ended {
        on_failed(why);
    }
}

pub(super) fn log_line(msg: &str) {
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
    ctx.set_antialias(msaa_wanted(false, msaa_env_override()));
    Ok((ctx, adapter))
}

/// The device of `surface` and its swap chain.
fn open_gpu(
    instance: &wgpu::Instance,
    surface: wgpu::Surface<'static>,
    size: (u32, u32),
) -> Result<Gpu<Presenter>, String> {
    let (ctx, adapter) = init_gpu(instance, &surface)?;
    let watch = DeviceWatch::new(&ctx.device);
    let out = Presenter::new(&ctx, &adapter, surface, size.0, size.1)?;
    match watch.lost(&ctx.device) {
        Some(e) => Err(format!("surface setup: {e}")),
        None => Ok(Gpu { out, ctx, watch }),
    }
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

/// Pixel ratio of a frame of the map (`renderer.setPixelRatio(Math.min(devicePixelRatio,
/// preset.pixelRatioMax))`, `scene.ts:1630`, and after a zoom LOD change
/// `effectivePixelRatio(preset.pixelRatioMax, zoomFlags.pixelRatioMul)`,
/// `scene.ts:3243` @ `07d2fbd72`): see [`SessionScene::pixel_ratio`];
/// before a scene exists the device ratio itself (the drawing buffer
/// equals the physical window). A battle has its own:
/// [`BattleOverlay::pixel_ratio`].
fn frame_pixel_ratio(scene: Option<&SessionScene>, device_pixel_ratio: f64) -> f64 {
    match scene {
        Some(scene) => scene.pixel_ratio(device_pixel_ratio),
        None if device_pixel_ratio.is_finite() && device_pixel_ratio > 0.0 => device_pixel_ratio,
        None => 1.0,
    }
}

/// Drawing-buffer size of a window of `physical` pixels at DPI `scale`
/// drawn with `pixel_ratio` (three.js `setSize(cssW, cssH)` after
/// `setPixelRatio`: `canvas.width = Math.floor(cssW * pixelRatio)`).
/// A zero-area window (minimised) gives `(0, 0)` (nothing is drawn); any
/// other window at least 1x1.
#[must_use]
pub fn render_target_size(physical: (u32, u32), scale: f64, pixel_ratio: f64) -> (u32, u32) {
    if physical.0 == 0 || physical.1 == 0 {
        return (0, 0);
    }
    let scale = if scale.is_finite() && scale > 0.0 {
        scale
    } else {
        1.0
    };
    let ratio = if pixel_ratio.is_finite() && pixel_ratio > 0.0 {
        pixel_ratio
    } else {
        1.0
    };
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    let side = |px: u32| {
        let css = f64::from(px) / scale;
        // Tiny epsilon: 1280 / 1.5 * 1.5 must stay 1280, not 1279.
        ((css * ratio + 1e-6).floor() as u32).max(1)
    };
    (side(physical.0), side(physical.1))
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

pub(crate) struct World {
    scene: Option<SessionScene>,
    objects: Vec<SharedBatch>,
    /// `zoomFlags` the `objects` were built with (`setZoomLod`).
    zoom: ZoomLodFlags,
    image: Option<RgbaImage>,
    texture: Option<wgpu::Texture>,
    battle: BattleOverlay,
    /// Runs the siege battle of the engine (`None`: tests without one).
    siege: Option<SiegeLead>,
    /// The world draw list of the current scene / objects (terrain under the
    /// fog of war, `objects`, sky), built on a scene or LOD change instead of
    /// every frame (R-CLAUDE-R3D-WYDAJNOSC-DUZA-MAPA-20261222).
    draw: WorldDrawList,
    /// GPU buffers / pipelines / shadow map kept between frames (three.js
    /// keeps them between `renderer.render` calls).
    gpu_cache: GpuFrameCache,
    /// The player move glide in flight (`anim`, `isAnimating`,
    /// R-CLAUDE-R3D-ANIMACJA-RUCHU-OKNO-20261223).
    move_anim: Option<ActiveMove>,
    /// Index range of the unit part of `objects` while a glide is in flight
    /// (`None` = unknown: the next glide frame rebuilds all objects once).
    move_units: Option<std::ops::Range<usize>>,
    /// `seq` of the engine move record the last reload saw (a newer one at
    /// the next reload is a new move order).
    seen_move_seq: Option<u64>,
    /// `main` was told that a march is on ([`MarchAudioEvent::Start`]) and not yet that it is over.
    march_sound: bool,
    /// The units at the last reload, to see what the end of a turn moved.
    units_seen: Option<UnitsSeen>,
    /// Full `objects` rebuilds of the move glide path (diagnostics / tests).
    object_builds: u64,
    /// Glide frames that rebuilt only the unit part (diagnostics / tests).
    unit_builds: u64,
    /// The mouse press on the map (`mouseDownX` / `mouseDownY`).
    press: ClickTracker,
    /// A click moved a unit, its glide starts with the next reload.
    march_sent: bool,
    /// Whether `main` shows the choice "city or unit?" of a click.
    city_pick: CityPickGate,
    /// Number of the last click that opened it.
    city_pick_seq: u64,
    /// Events for `main`, sent by the loop ([`send_to_main`]).
    to_main: Vec<MainEvent>,
    /// Events of a march, which wait for its end.
    arrival: Arrival,
    /// The last interface state sent by `main`; its session may come later.
    map_ui: Option<MapUi>,
    /// The message of the last click, shown by the loop ([`send_to_main`]).
    hint: Option<Hint>,
    show_hint: Box<dyn Fn(Hint) + Send>,
    /// The veteran tooltip last sent to the window over the map.
    veteran_tip: Option<VeteranTip>,
    /// The signs the veteran stars are picked from: without the camera LOD.
    hover_signs: SignList,
    /// The cursor last sent to the map window (`None` = none sent yet).
    cursor: Option<MapCursor>,
    /// The cursor over the last hovered hex, kept until the engine state changes
    /// (cleared by [`World::reload`] and by a map input other than a move).
    cursor_at: Option<(HexCoord, MapCursor)>,
    cursor_to_window: Box<dyn Fn(MapCursor) + Send>,
}

/// [`SessionScene::world_batches`] kept between frames, with the slot of the
/// per-frame billboards (they went at the end of the objects, before the sky).
#[derive(Default)]
struct WorldDrawList {
    batches: Vec<SharedBatch>,
    clear: [f64; 4],
    /// Index of the first sky batch (= end of the objects).
    frame_slot: usize,
    /// Index of the first object batch (= end of the terrain).
    objects_at: usize,
}

#[cfg(test)]
thread_local! {
    /// Draw lists built on this thread.
    static LIST_BUILDS: std::cell::Cell<u64> = const { std::cell::Cell::new(0) };
}

impl WorldDrawList {
    fn build(scene: &SessionScene, objects: &[SharedBatch]) -> Result<Self, String> {
        #[cfg(test)]
        LIST_BUILDS.with(|n| n.set(n.get() + 1));
        let (batches, clear) = scene.world_batches(objects)?;
        let sky = batches
            .iter()
            .rev()
            .take_while(|b| b.label.starts_with(SKY_LABEL))
            .count();
        let frame_slot = batches.len() - sky;
        Ok(Self {
            batches,
            clear,
            frame_slot,
            objects_at: frame_slot - objects.len(),
        })
    }

    /// Replaces the object batches `range` (indices into the objects) with
    /// `with` (a move glide frame: only the unit part changes).
    fn splice_objects(&mut self, range: std::ops::Range<usize>, with: &[SharedBatch]) {
        let at = self.objects_at;
        let removed = range.len();
        self.batches
            .splice(at + range.start..at + range.end, with.iter().cloned());
        self.frame_slot = self.frame_slot + with.len() - removed;
    }

    /// Puts `signs` in place of the signs at the end of the objects (a camera
    /// step or a glide frame changes only the tail of the list).
    fn set_signs(&mut self, signs: &[SharedBatch]) {
        self.frame_slot = replace_signs(&mut self.batches, self.objects_at, self.frame_slot, signs);
    }

    /// Runs `draw` on the list with `extra` (this frame's billboards) in
    /// the frame slot, then takes them out again.
    fn with_frame<T>(
        &mut self,
        extra: Vec<SharedBatch>,
        draw: impl FnOnce(&[SharedBatch]) -> T,
    ) -> T {
        let n = extra.len();
        let at = self.frame_slot;
        self.batches.splice(at..at, extra);
        let out = draw(&self.batches);
        self.batches.drain(at..at + n);
        out
    }
}

impl World {
    /// Forgets everything that belongs to a lost device; the next
    /// [`Self::render`] uploads it to the new one from the CPU side.
    pub(super) fn drop_gpu(&mut self) {
        self.gpu_cache = GpuFrameCache::new();
        self.texture = None;
        self.image = None;
    }

    /// [`sync_antialias`] of a new device.
    pub(super) fn sync_antialias(&self, ctx: &mut GpuContext) {
        sync_antialias(ctx, self.scene.as_ref());
    }

    /// The loop has failed: the end screen and the panels go away, a siege
    /// battle ends in the engine and `main` hears of it.
    fn end_failed_battle(&mut self, engine: &SharedEngine) {
        // `end_siege` changes the engine without a reload.
        self.cursor_at = None;
        let Some(siege) = self.siege.as_mut() else {
            return;
        };
        // No session is newer: whatever battle is shown is over.
        siege.session_changed(u64::MAX, &mut self.battle);
        let screen = siege.take_events().into_iter().map(MainEvent::SiegeEnd);
        self.to_main.extend(screen);
        let changed = recovery::end_siege(engine).map(MainEvent::state_changed);
        self.to_main.extend(changed);
    }

    /// Loads (or refreshes) the scene for `generation`. A bad battle setup
    /// does not fail the reload (the world map stays usable): it is returned
    /// as `Ok(Some(error))` for the caller to log.
    ///
    /// A refresh that shows the selected unit on a new hex starts the move
    /// glide at `now` (seconds of the loop clock, `startAnimatedMove`); any
    /// reload drops a glide in flight (the refreshed tokens are synced).
    fn reload(
        &mut self,
        engine: &SharedEngine,
        generation: u64,
        now: f64,
    ) -> Result<Option<String>, String> {
        self.move_anim = None;
        self.move_units = None;
        self.march_sent = false;
        self.cursor_at = None;
        let mut origin = None;
        match self.scene.as_mut() {
            Some(scene) if scene.generation() == generation => {
                origin = scene
                    .last_frame()
                    .and_then(|f| capture(f, scene.selected_unit(), self.seen_move_seq));
                scene.refresh()?;
            }
            _ => self.scene = Some(SessionScene::load(Arc::clone(engine), generation)?),
        }
        let scene = self.scene.as_mut().ok_or("scene vanished")?;
        if let Some(ui) = self.map_ui.as_ref().filter(|ui| ui.is_for(scene)) {
            scene.set_map_ui(ui)?;
        }
        scene.set_pulse_time(now);
        scene.set_gliding(false);
        let record = scene.last_player_move()?;
        self.seen_move_seq = record.as_ref().map(|m| m.seq);
        let moved = match (&origin, scene.last_frame()) {
            (Some(o), Some(f)) if f.battle.is_none() => detect(o, f, record.as_ref()),
            _ => None,
        };
        if let (Some(mv), Some(units)) = (moved, scene.units_mut()) {
            self.move_anim = Some(ActiveMove::start(units, &mv, now));
            scene.set_gliding(true);
        }
        scene.set_zoom_flags(&self.zoom);
        let (objects, units) = scene.shown_batches_with_units(&self.zoom)?;
        self.objects = objects;
        if self.move_anim.is_some() {
            self.move_units = Some(units);
        }
        self.draw = WorldDrawList::build(scene, &self.objects)?;
        let now_seen = scene.units_seen()?;
        let moved_to = self
            .units_seen
            .as_ref()
            .map_or_else(Vec::new, |before| before.marched_to(&now_seen));
        self.units_seen = Some(now_seen);
        // The marches of the other owners the player sees (web `aiVisNow`, `main.ts:42544`).
        let accents = moved_to
            .into_iter()
            .filter(|&(q, r)| hex_visible(scene, HexCoord::new(q, r)))
            .count();
        let shown = self.battle.sync_or_report(scene.battle());
        self.march_sound_of_reload(accents);
        Ok(shown)
    }

    /// Tells `main` of the march after a reload: a glide that started is a march
    /// (`startMarch(stack.length)`), one that the reload dropped is over; then
    /// `accents` single marches of other owners.
    fn march_sound_of_reload(&mut self, accents: usize) {
        let voices = self
            .move_anim
            .as_ref()
            .map(|mv| mv.animation().moving_stack_ids().len());
        match voices {
            Some(voices) => {
                self.march_sound = true;
                self.tell_march(MarchAudioEvent::Start { voices });
            }
            None => self.silence_march(),
        }
        for _ in 0..accents {
            self.tell_march(MarchAudioEvent::Accent { voices: 1 });
        }
    }

    fn tell_march(&mut self, event: MarchAudioEvent) {
        self.to_main.push(MainEvent::MarchAudio(event));
    }

    /// `stopMarch()` of `main`, once for a march that was told.
    fn silence_march(&mut self) {
        if std::mem::take(&mut self.march_sound) {
            self.tell_march(MarchAudioEvent::Stop);
        }
    }

    /// Takes the interface state of `main` and shows it. A state of an older
    /// session is dropped, one of a session that is not loaded yet waits for
    /// it. Returns `true` when the frame changed and must be redrawn.
    fn set_map_ui(&mut self, ui: &MapUi) -> Result<bool, String> {
        let shown = self.scene.as_ref().map(SessionScene::generation);
        let known = self.map_ui.as_ref().map(|known| known.session_generation);
        if shown.max(known) > Some(ui.session_generation) {
            return Ok(false);
        }
        self.map_ui = Some(ui.clone());
        let Some(scene) = self.scene.as_mut().filter(|scene| ui.is_for(scene)) else {
            return Ok(false);
        };
        if !scene.set_map_ui(ui)? {
            return Ok(false);
        }
        self.objects = scene.object_batches(&self.zoom)?;
        self.draw = WorldDrawList::build(scene, &self.objects)?;
        self.move_units = None;
        Ok(true)
    }

    /// One frame of the move glide at `now` (seconds): moves the stack
    /// tokens and rebuilds only the unit part of the objects (rivers,
    /// borders and cities do not move; the draw list stays equal to a full
    /// rebuild). Returns `true` when the frame changed (a glide was in
    /// flight); the last call puts the stack on the destination and ends the
    /// glide.
    fn tick_move(&mut self, now: f64) -> Result<bool, String> {
        let Some(mv) = self.move_anim.as_mut() else {
            return Ok(false);
        };
        let Some(scene) = self.scene.as_mut() else {
            self.move_anim = None;
            return Ok(false);
        };
        let Some(units) = scene.units_mut() else {
            self.move_anim = None;
            return Ok(false);
        };
        if !mv.tick(units, now) {
            self.move_anim = None;
            scene.set_gliding(false);
        }
        match self.move_units.clone() {
            Some(range) if range.end <= self.objects.len() => {
                let units = scene.unit_object_batches()?;
                self.draw.splice_objects(range.clone(), &units);
                let new_range = range.start..range.start + units.len();
                self.objects.splice(range, units);
                self.move_units = Some(new_range);
                self.unit_builds += 1;
            }
            _ => {
                let (objects, range) = scene.shown_batches_with_units(&self.zoom)?;
                self.objects = objects;
                self.draw = WorldDrawList::build(scene, &self.objects)?;
                self.move_units = Some(range);
                self.object_builds += 1;
            }
        }
        if self.move_anim.is_none() {
            self.move_units = None;
        }
        self.sync_signs()?;
        Ok(true)
    }

    /// Puts the current signs of the scene at the end of the objects and of
    /// the cached draw list; nothing when they are already there.
    fn sync_signs(&mut self) -> Result<(), String> {
        let Some(scene) = self.scene.as_ref() else {
            return Ok(());
        };
        let signs = scene.sign_batches()?;
        if shows_signs(&self.objects, &signs) {
            return Ok(());
        }
        let end = self.objects.len();
        replace_signs(&mut self.objects, 0, end, &signs);
        self.draw.set_signs(&signs);
        Ok(())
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
            // `applyGeneralRingLod` / `applySmallPartLod` of the stars run in
            // every web frame, not only on a zoom level change.
            scene.set_sign_lod(focus.dist, rig.client_rect().height);
        }
        let zoom = zoom_flags_at(focus.dist, min_dist, max_dist);
        if zoom == self.zoom {
            return self.sync_signs();
        }
        self.zoom = zoom;
        if let Some(scene) = self.scene.as_mut() {
            scene.set_zoom_flags(&self.zoom);
            self.objects = scene.object_batches(&self.zoom)?;
            self.draw = WorldDrawList::build(scene, &self.objects)?;
            self.move_units = None;
        }
        Ok(())
    }

    /// Drawing-buffer size of the next frame in a window of `window` physical
    /// pixels. The map takes the zoom of its camera now, as in the web, where
    /// `setZoomLod` runs before the frame is drawn (`main.ts:44285-44289`):
    /// the camera may have moved under a battle.
    fn frame_size(&mut self, window: (u32, u32), rig: &CameraRig) -> (u32, u32) {
        let scale = rig.scale();
        let ratio = self.battle.pixel_ratio(scale).unwrap_or_else(|| {
            if let (Some(scene), Some(focus), Some(controller)) =
                (self.scene.as_mut(), rig.focus_state(), rig.controller())
            {
                let (near, far) = controller.dist_limits();
                scene.set_zoom_flags(&zoom_flags_at(focus.dist, near, far));
            }
            frame_pixel_ratio(self.scene.as_ref(), scale)
        });
        render_target_size(window, scale, ratio)
    }

    /// One redraw of the window: [`Self::render`] at [`Self::frame_size`],
    /// which it returns.
    fn draw_window(
        &mut self,
        ctx: &GpuContext,
        window: (u32, u32),
        out: &mut WindowFrame,
        rig: &CameraRig,
    ) -> Result<(u32, u32), String> {
        let size = self.frame_size(window, rig);
        self.render(ctx, size, out, rig)?;
        Ok(size)
    }

    /// Renders the next frame and hands it to `out`. The rendered texture
    /// stays on the GPU for every surface format and drawing-buffer size
    /// ([`WindowFrame::draw`] copies, converts or stretches it); only the
    /// solid frame shown before a session exists is uploaded from RAM.
    fn render(
        &mut self,
        ctx: &GpuContext,
        size: (u32, u32),
        out: &mut WindowFrame,
        rig: &CameraRig,
    ) -> Result<(), String> {
        if let Some(texture) = self.battle.render_texture(ctx, size.0, size.1) {
            let texture = texture?;
            out.set_texture(texture.clone());
            self.texture = Some(texture);
            self.image = None;
            return Ok(());
        }
        self.set_zoom_lod(rig)?;
        let camera = self.scene.as_ref().map(|scene| {
            rig.pick_camera()
                .unwrap_or_else(|| world_camera(scene.map_size(), size.0, size.1))
        });
        // City badges and the revolt / siege icons are billboards of this frame's camera: put into
        // the cached draw list for the frame only, then taken out (the cached objects stay as built).
        let drawn = match (self.scene.as_mut(), camera) {
            (Some(scene), Some(camera)) => {
                let extra = frame_billboards(scene, rig, &camera, size)?;
                let effects = scene.frame_effects()?;
                let clear = self.draw.clear;
                let cache = &mut self.gpu_cache;
                Some(
                    self.draw
                        .with_frame(extra, |batches| {
                            render_batches_persistent_target(
                                ctx,
                                size.0,
                                size.1,
                                batches,
                                &camera,
                                &SceneLights::web_roblox(),
                                clear,
                                &effects,
                                cache,
                            )
                        })
                        .map_err(|e| format!("render_world {}x{}: {e}", size.0, size.1)),
                )
            }
            _ => None,
        };
        match drawn {
            Some(Ok(texture)) => {
                out.set_texture(texture.clone());
                self.texture = Some(texture);
                self.image = None;
                Ok(())
            }
            Some(Err(e)) => Err(e),
            None => {
                let image = solid_frame(size.0, size.1);
                out.upload(ctx, &image);
                self.image = Some(image);
                self.texture = None;
                Ok(())
            }
        }
    }

    /// Hover route preview (`canvas` `mousemove`, `main.ts:32239-32340` @
    /// `07d2fbd72`): the hex under the cursor (`pickMapTarget`) becomes the
    /// frame hover when it changed (`hoverKey` guard); with nothing selected
    /// or a move glide in flight (`isAnimating || !selectedId`, `:32296`) or
    /// the cursor off the map the hover is cleared. Returns `true` when
    /// the frame changed and must be redrawn.
    fn hover_at(&mut self, rig: &CameraRig, x: f64, y: f64) -> Result<bool, String> {
        let Some(scene) = self.scene.as_mut() else {
            return Ok(false);
        };
        let Some(camera) = rig.pick_camera() else {
            return Ok(false);
        };
        let (cx, cy) = rig.css_point(x, y);
        if scene.build_view().mode().places() {
            // `handleBuildModeHover`, then `hoverKey = null` (`:32273-32278`).
            let hex = scene.pick_hex(&camera, &rig.client_rect(), cx, cy)?;
            let ghost = scene.build_hover(hex)?;
            let hex = scene.hover_after_cancel(None);
            let route = set_hover(scene, &mut self.objects, &mut self.draw, &self.zoom, hex)?;
            if route {
                self.move_units = None;
            }
            return Ok(ghost || route);
        }
        // Under the city panel the route preview goes (`!isWorldMapUnitMode()`,
        // `main.ts:32288-32292`).
        let selected = scene.selected_unit().is_some() && !rig.city_panel_open();
        let hex = if selected && self.move_anim.is_none() {
            map_target(scene, &camera, &rig.client_rect(), cx, cy)?
        } else {
            None
        };
        let hex = scene.hover_after_cancel(hex);
        let changed = set_hover(scene, &mut self.objects, &mut self.draw, &self.zoom, hex)?;
        if changed {
            self.move_units = None;
        }
        Ok(changed)
    }

    /// Sends the cursor over the map to its window when it changed (web
    /// `applyMapCanvasCursor`, `main.ts:14733`). A unit cursor needs a pointer
    /// move over the map with a selected unit; a battle, the choice "city or
    /// unit?", the city panel, a glide, the build mode, a pointer that left and
    /// a nothing-selected map give the default cursor.
    fn send_cursor(
        &mut self,
        engine: &SharedEngine,
        rig: &CameraRig,
        moved: bool,
    ) -> Result<(), String> {
        let idle = !moved
            || self.battle.is_open()
            || self.city_pick.is_open()
            || rig.city_panel_open()
            || self.move_anim.is_some();
        let hover = match self.scene.as_ref() {
            Some(scene) if !idle => scene.hover_hex(),
            _ => None,
        };
        // The cursor depends on the hex under the pointer and on the state of
        // the engine only; the last result is kept per hex (web `hoverKey`,
        // `main.ts:32318`) until a state change clears it.
        let kind = match (self.scene.as_ref(), hover) {
            (Some(scene), Some(hex)) => match self.cursor_at {
                Some((at, kind)) if at == hex => kind,
                _ => {
                    let kind = map_cursor_at(scene, engine, hex)?;
                    self.cursor_at = Some((hex, kind));
                    kind
                }
            },
            _ => MapCursor::Default,
        };
        if self.cursor != Some(kind) {
            self.cursor = Some(kind);
            (self.cursor_to_window)(kind);
        }
        Ok(())
    }

    /// A left click on the map (canvas `mouseup`, [`run_click`]), ignored
    /// while a unit moves (`if (isAnimating) return;`, `main.ts:32373`). With
    /// the choice "city or unit?" open it lands on the backdrop of the web
    /// window and only cancels (`cityUnitPick.ts:162-167`). A press only tells
    /// `main` to close its side lists, whatever the release will do.
    fn click(
        &mut self,
        engine: &SharedEngine,
        rig: &CameraRig,
        mouse: MapMouse,
    ) -> Result<ClickEffect, String> {
        if mouse == MapMouse::Dismiss {
            // The right button drops the selection as Escape does (`clear_selection`); the city pick stays open,
            // as in the web `mouseup` of button 2.
            return Ok(if self.clear_selection(engine)? {
                ClickEffect::Changed { moved: false }
            } else {
                ClickEffect::None
            });
        }
        let MapMouse::Release(click) = mouse else {
            let shown = self.scene.as_ref().map(SessionScene::generation);
            self.to_main.extend(shown.map(MainEvent::map_pressed));
            return Ok(ClickEffect::None);
        };
        if self.cancel_city_pick() {
            return Ok(ClickEffect::None);
        }
        let Some(scene) = self.scene.as_ref() else {
            return Ok(ClickEffect::None);
        };
        if self.move_anim.is_some() || self.march_sent {
            return Ok(ClickEffect::None);
        }
        let id = self.city_pick_seq + 1;
        let effect = run_click(scene, engine, rig, click, id, &mut self.hint)?;
        self.march_sent = effect == ClickEffect::Changed { moved: true };
        if let ClickEffect::Changed { moved } = effect {
            // `run_click` gives orders to this session only.
            self.arrival
                .order(scene.generation(), moved, &mut self.to_main);
            if moved {
                self.arrival.set_marching(marching(scene));
            }
        }
        if let ClickEffect::CityPick(pick) = &effect {
            self.city_pick_seq = id;
            self.city_pick.open(id);
            let pick = pick.clone();
            self.to_main
                .push(MainEvent::CityPick(ToMain::Open { pick }));
        }
        if let ClickEffect::CityAttack(attack) = &effect {
            self.to_main.push(MainEvent::CityAttack(attack.clone()));
        }
        if let ClickEffect::CityPanel(click) = &effect {
            self.to_main.push(MainEvent::CityPanel(*click));
        }
        Ok(effect)
    }

    /// The veteran stars part of the canvas `mousemove` / `mouseleave`
    /// (`main.ts:32242-32260`, `:32345` @07d2fbd72): a star under the cursor
    /// gives the tooltip of its unit, anything else takes it away. Own and
    /// foreign units alike, none in the fog; stars hidden by the small-part
    /// LOD stay targets, as the web raycaster ignores `visible`. Not `isWorldMapUnitMode()` (battle, choice, city panel) = none.
    fn hover_veteran(&mut self, rig: &CameraRig, point: Option<(f64, f64)>) {
        let covered = self.battle.is_open() || self.city_pick.is_open() || rig.city_panel_open();
        let tip = point
            .filter(|_| !covered)
            .and_then(|(x, y)| self.veteran_tip_at(rig, rig.css_point(x, y)));
        if tip != self.veteran_tip {
            self.veteran_tip.clone_from(&tip);
            self.to_main.push(MainEvent::VeteranTip(tip));
        }
    }

    fn veteran_tip_at(&mut self, rig: &CameraRig, css: (f64, f64)) -> Option<VeteranTip> {
        let scene = self.scene.as_ref()?;
        let camera = rig.pick_camera()?;
        // Hidden tokens are left out; no cut-off, unlike the drawn list.
        let mut signs = Vec::new();
        self.hover_signs.extend(scene.units()?, None, &mut signs);
        let id = veteran_stars_unit_at(&signs, &camera, &rig.client_rect(), css)?;
        let units = &scene.last_frame()?.units;
        let unit = units.iter().find(|u| u.id.get() == id)?;
        VeteranTip::new(unit.veteran_stars, css)
    }

    /// Closes the choice "city or unit?" here and in `main`; `false` = none
    /// was open.
    fn cancel_city_pick(&mut self) -> bool {
        let id = self.city_pick.take();
        let close = id.map(|id| MainEvent::CityPick(ToMain::Close { id }));
        self.to_main.extend(close);
        id.is_some()
    }

    /// Escape (`dismissPlayerUnitSelectionIfAny`, `main.ts:43910-43927`): the
    /// engine drops `selectedId` (`EngineCommand::ClearSelection`), so the
    /// next refresh keeps the overlays cleared. Returns `true` when a
    /// selection was cleared.
    fn clear_selection(&mut self, engine: &SharedEngine) -> Result<bool, String> {
        let Some(scene) = self.scene.as_mut() else {
            return Ok(false);
        };
        let answer = {
            let mut engine = engine
                .lock()
                .map_err(|_| "engine lock poisoned".to_owned())?;
            // Not the shown frame: a unit selected just before Escape (Space
            // in quick succession) shows only after the next reload.
            if engine.adapter().state().selected_unit_id.is_none() {
                return Ok(false);
            }
            engine
                .handle(BridgeRequest::new(
                    "gpu3d-clear-selection",
                    EngineCommand::ClearSelection,
                ))
                .map_err(|e| format!("clear_selection: {}", e.message))?
                .response
        };
        // Before the refresh: when it fails, the engine has changed anyway.
        if let Some(generation) = answer.session_generation {
            self.arrival.order(generation, false, &mut self.to_main);
        }
        scene.refresh()?;
        scene.set_hover_hex(None)?;
        self.objects = scene.object_batches(&self.zoom)?;
        self.draw = WorldDrawList::build(scene, &self.objects)?;
        self.move_units = None;
        Ok(true)
    }

    /// What stops the game keys of the window ([`super::window_keys`]).
    pub(super) fn publish_key_guards(&self, stats: &mut LoopStats) {
        stats.battle_open = self.battle.is_open();
        stats.gliding = self.move_anim.is_some();
    }

    /// The last frame as RGBA bytes (reads the GPU texture back; only the
    /// autopilot report needs this).
    fn last_image(&self, ctx: &GpuContext) -> Option<RgbaImage> {
        if let Some(texture) = &self.texture {
            return read_back(ctx, texture).ok();
        }
        self.image.clone()
    }
}

/// All that [`super::window_keys::MapKey::route`] asks about.
pub(super) fn publish_guards(world: &World, rig: &CameraRig, stats: &mut LoopStats) {
    world.publish_key_guards(stats);
    stats.city_panel_open = rig.city_panel_open();
}

/// The quads of one frame of `camera` at `size` pixels, the ones
/// [`World::render`] draws over the cached list: city badges, revolt and siege
/// icons, turn numbers of the route, the build mode and the siege labels.
pub(super) fn frame_billboards(
    scene: &mut SessionScene,
    rig: &CameraRig,
    camera: &civ_renderer::pick::camera::PickCamera,
    size: (u32, u32),
) -> Result<Vec<SharedBatch>, String> {
    let mut extra = scene.label_batches(camera, size.0, size.1)?;
    extra.extend(scene.city_alert_batches(camera, size.0, size.1)?);
    // R-CLAUDE-R3D-ZAZNACZENIE-B: turn numbers over the route preview (per frame).
    extra.extend(scene.route_label_batches(camera, size.0, size.1)?);
    extra.extend(scene.build_mode_batches());
    // Over everything: the web element is above the canvas (`main.ts:17583`).
    let css = rig.client_rect();
    let css = (css.width, css.height);
    extra.extend(scene.siege_label_batches(camera, css, size, &siege_labels::title())?);
    Ok(extra)
}

/// Sets the frame hover of `scene` to `hex` when it differs from the
/// current one and rebuilds `objects` and the cached draw list `draw`;
/// `true` when anything changed.
fn set_hover(
    scene: &mut SessionScene,
    objects: &mut Vec<SharedBatch>,
    draw: &mut WorldDrawList,
    zoom: &ZoomLodFlags,
    hex: Option<HexCoord>,
) -> Result<bool, String> {
    if scene.hover_hex() == hex {
        return Ok(false);
    }
    scene.set_hover_hex(hex)?;
    *objects = scene.object_batches(zoom)?;
    *draw = WorldDrawList::build(scene, objects)?;
    Ok(true)
}

/// The map actions of a window input (R-CLAUDE-R3D-ZAZNACZENIE-B): a cursor
/// move updates the hovered city badge and the route preview, the cursor
/// leaving the window drops the badge hover, Escape (web `keydown`,
/// `main.ts:43910`; sent by `main`, [`super::window_keys`]) clears the
/// selection, a left click selects or orders a unit ([`World::click`]; its
/// state change comes back as a reload, like a command of the UI). While a
/// battle covers the map (`main.ts:6742`) the cursor only drops the badge
/// hover, a click does nothing and the input goes to the battle
/// ([`battle_key`]) and its camera instead, unless the city panel takes it
/// ([`CameraRig::city_panel_takes`]). The interface state of `main` changes
/// the map at any time ([`World::set_map_ui`]). Errors are reported, the loop
/// goes on.
fn map_input(
    world: &mut World,
    engine: &SharedEngine,
    rig: &CameraRig,
    state: &mut LoopState,
    input: &WindowInput,
    report: impl FnOnce(String),
) {
    // Anything but a pointer move may change the engine state (a click, Escape,
    // the interface of `main`): the cursor kept per hex is then stale.
    if !matches!(
        input,
        WindowInput::MouseMove { .. } | WindowInput::CursorLeft
    ) {
        world.cursor_at = None;
    }
    if let WindowInput::MapUi(ui) = input {
        match world.set_map_ui(ui) {
            Ok(true) => state.camera_changed(),
            Ok(false) => {}
            Err(e) => report(e),
        }
        return;
    }
    match input {
        WindowInput::MouseMove { x, y } => world.hover_veteran(rig, Some((*x, *y))),
        WindowInput::CursorLeft => world.hover_veteran(rig, None),
        _ => {}
    }
    let click = world.press.on_input(input, rig, world.battle.is_open());
    if let Some(click) = click {
        match world.click(engine, rig, click) {
            Ok(
                ClickEffect::None
                | ClickEffect::CityPick(_)
                | ClickEffect::CityAttack(_)
                | ClickEffect::CityPanel(_),
            ) => {}
            Ok(ClickEffect::Changed { .. }) => {
                if let Some(scene) = world.scene.as_ref() {
                    let generation = scene.generation();
                    state.apply(LoopCmd::SessionChanged { generation });
                    // A drag may start before the reload.
                    match scene.awaiting_first_city() {
                        Ok(founding) => rig.set_founding(founding),
                        Err(e) => report(e),
                    }
                }
            }
            Err(e) => report(e),
        }
        return;
    }
    let badge = match input {
        // Not `isWorldMapUnitMode()`: no badge stays hovered under a battle,
        // the choice "city or unit?" or the city panel (`main.ts:6734`,
        // `:6742`, `:6748`).
        WindowInput::MouseMove { .. } | WindowInput::CursorLeft
            if world.battle.is_open() || world.city_pick.is_open() || rig.city_panel_open() =>
        {
            hover_badge(world.scene.as_mut(), rig, None)
        }
        WindowInput::MouseMove { x, y } => hover_badge(world.scene.as_mut(), rig, Some((*x, *y))),
        WindowInput::CursorLeft => hover_badge(world.scene.as_mut(), rig, None),
        _ => Ok(false),
    };
    if world.battle.is_open() {
        let cursor = if matches!(
            input,
            WindowInput::MouseMove { .. } | WindowInput::CursorLeft
        ) {
            world.send_cursor(engine, rig, false).err()
        } else {
            None
        };
        if let Some(e) = badge.err().or(cursor) {
            report(e);
        }
        // Before the M key, like the capture listener of the web (`battleScene.ts:3523-3524`).
        if battle_audio::is_gesture(input) {
            world
                .to_main
                .push(MainEvent::BattleAudio(BattleAudioEvent::Gesture));
        }
        if !rig.city_panel_takes(input) {
            battle_key(world, state, input);
            // The M key mutes the battle in `main`, which owns the sounds (`battle_audio`).
            if battle_audio::is_mute_key(input) {
                world
                    .to_main
                    .push(MainEvent::BattleAudio(BattleAudioEvent::Mute));
            }
            world.battle.camera_input(input, rig);
        }
        return;
    }
    let changed = match input {
        WindowInput::MouseMove { .. } if world.city_pick.is_open() => badge,
        WindowInput::MouseMove { x, y } => {
            badge.and_then(|b| world.hover_at(rig, *x, *y).map(|h| h || b))
        }
        WindowInput::CursorLeft => badge,
        WindowInput::KeyDown { key } if key == "Escape" => world.clear_selection(engine),
        _ => Ok(false),
    };
    // The cursor follows the hover that `hover_at` has just set.
    let changed = match input {
        WindowInput::MouseMove { .. } => {
            changed.and_then(|c| world.send_cursor(engine, rig, true).map(|()| c))
        }
        WindowInput::CursorLeft => {
            changed.and_then(|c| world.send_cursor(engine, rig, false).map(|()| c))
        }
        _ => changed,
    };
    match changed {
        Ok(true) => state.camera_changed(),
        Ok(false) => {}
        Err(e) => report(e),
    }
}

/// The keys V, H and P of the shown battle ([`BattleKey`]).
fn battle_key(world: &mut World, state: &mut LoopState, input: &WindowInput) {
    for key in BattleKey::of(input) {
        match key {
            BattleKey::Speed => {
                if let Some(siege) = world.siege.as_mut() {
                    siege.next_speed();
                }
            }
            BattleKey::Bars => {
                world.battle.toggle_bars();
                state.camera_changed();
            }
            BattleKey::Pause => world.battle.toggle_pause(),
        }
    }
}

/// A world holding `scene` (tests of the map inputs).
#[cfg(test)]
pub(crate) fn test_world(scene: SessionScene) -> World {
    let zoom = initial_zoom_flags();
    let objects = scene.object_batches(&zoom).unwrap_or_default();
    let draw = WorldDrawList::build(&scene, &objects).unwrap_or_default();
    let seen_move_seq = scene.last_player_move().ok().flatten().map(|m| m.seq);
    let units_seen = scene.units_seen().ok();
    World {
        objects,
        draw,
        gpu_cache: GpuFrameCache::new(),
        scene: Some(scene),
        zoom,
        image: None,
        texture: None,
        battle: BattleOverlay::new(),
        siege: None,
        move_anim: None,
        move_units: None,
        seen_move_seq,
        march_sound: false,
        units_seen,
        object_builds: 0,
        unit_builds: 0,
        press: ClickTracker::default(),
        march_sent: false,
        city_pick: CityPickGate::default(),
        city_pick_seq: 0,
        to_main: Vec::new(),
        arrival: Arrival::default(),
        map_ui: None,
        hint: None,
        show_hint: Box::new(drop),
        veteran_tip: None,
        hover_signs: SignList::default(),
        cursor: None,
        cursor_at: None,
        cursor_to_window: Box::new(drop),
    }
}

/// The events of a test world for `main`; its choice "city or unit?" shares
/// `gate` from now on. Two kinds are left out, each with tests of its own: the
/// view of the camera for the minimap (it follows any camera move,
/// `minimap_view_tests`) and the march sounds (they follow any glide,
/// `march_audio_tests`).
#[cfg(test)]
pub(crate) fn test_to_main(world: &mut World, gate: &CityPickGate) -> Vec<MainEvent> {
    world.city_pick = gate.clone();
    let sent = std::cell::RefCell::new(Vec::new());
    send_to_main(world, &|event| {
        if !matches!(event, MainEvent::Minimap(_) | MainEvent::MarchAudio(_)) {
            sent.borrow_mut().push(event);
        }
        true
    });
    sent.into_inner()
}

/// Where a test world shows the messages of its clicks.
#[cfg(test)]
pub(crate) fn test_show_hint(world: &mut World, show: Box<dyn Fn(Hint) + Send>) {
    world.show_hint = show;
}

/// [`map_input`] for tests (errors panic).
#[cfg(test)]
pub(crate) fn test_map_input(
    world: &mut World,
    engine: &SharedEngine,
    rig: &CameraRig,
    state: &mut LoopState,
    input: &WindowInput,
) {
    map_input(world, engine, rig, state, input, |e| panic!("{e}"));
}

/// The battle overlay of a test world.
#[cfg(test)]
pub(crate) const fn test_battle(world: &mut World) -> &mut BattleOverlay {
    &mut world.battle
}

/// Keeps `kind` as the cursor of `hex`, as a pointer move over it does.
#[cfg(test)]
pub(crate) fn test_keep_cursor(world: &mut World, hex: HexCoord, kind: MapCursor) {
    world.cursor_at = Some((hex, kind));
}

/// The cursor kept per hex, if any.
#[cfg(test)]
pub(crate) fn test_kept_cursor(world: &World) -> Option<(HexCoord, MapCursor)> {
    world.cursor_at
}

/// Lets a test world run the siege battle of `engine`, like `thread_main`.
#[cfg(test)]
pub(crate) fn test_siege(
    world: &mut World,
    engine: &SharedEngine,
    inbox: &SiegeInbox,
    desk: &SiegeEndDesk,
) {
    world.siege = Some(SiegeLead::new(
        Arc::clone(engine),
        inbox.clone(),
        desk.clone(),
    ));
}

/// [`World::render`] of a test world, read back.
#[cfg(test)]
pub(crate) fn test_render(
    world: &mut World,
    ctx: &GpuContext,
    size: (u32, u32),
    out: &mut WindowFrame,
    rig: &CameraRig,
) -> RgbaImage {
    world.render(ctx, size, out, rig).expect("render");
    world.last_image(ctx).expect("image")
}

/// The cached draw list of a test world.
#[cfg(test)]
pub(super) fn test_draw_list(world: &World) -> &[SharedBatch] {
    &world.draw.batches
}

/// The scene of a test world.
#[cfg(test)]
pub(crate) fn test_scene(world: &World) -> &SessionScene {
    world.scene.as_ref().expect("scene")
}

/// The mutable scene of a test world.
#[cfg(test)]
pub(crate) fn test_scene_mut(world: &mut World) -> &mut SessionScene {
    world.scene.as_mut().expect("scene")
}

/// Opens `battle` over the map of a test world.
#[cfg(test)]
pub(crate) fn test_open_battle(world: &mut World, battle: &civ_view_model::BattleViewDto) {
    assert_eq!(world.battle.sync(Some(battle)), Ok(true));
}

/// Routes one command to the camera of the map and the loop state: window
/// inputs and resizes go to the camera rig, every command to the loop state; a
/// camera move or a new DPI marks a redraw. With a battle or the choice "city
/// or unit?" over the map (`covered`, web `main.ts:6742`, `:6748`) the rig gets
/// no press and no wheel, a drag begun before goes on until its release and a
/// key only marks itself held ([`world_input_allowed`]): a battle stops
/// [`tick_camera`] too, under the choice the held keys pan (`main.ts:44285`).
/// What a battle or a click does with the input is not decided here but in
/// [`map_input`], which [`handle_cmd`] calls next.
pub fn route_cmd(state: &mut LoopState, rig: &mut CameraRig, cmd: LoopCmd, covered: bool) {
    let scale_before = rig.scale();
    let moved = match &cmd {
        // A new DPI changes the drawing buffer even when the camera stays:
        // redraw. The map gets a new pixel ratio, a battle only a new CSS size
        // ([`World::frame_size`]).
        LoopCmd::Input(input @ WindowInput::ScaleFactor { .. }) => {
            rig.apply(input);
            rig.scale() != scale_before
        }
        LoopCmd::Input(input) if !world_input_allowed(input, covered) && !input.ends_map_drag() => {
            false
        }
        LoopCmd::Input(input) => rig.apply(input),
        LoopCmd::Resize { width, height } => rig.apply(&WindowInput::Resize {
            width: *width,
            height: *height,
        }),
        LoopCmd::SessionChanged { .. } | LoopCmd::Gesture | LoopCmd::Shutdown => false,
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
    // The web playback runs in `requestAnimationFrame` (`battleScene.ts:9247`,
    // `:9293`), which stands still in a hidden window: a minimised window
    // advances no time of this plain battle clock. The siege battle is held
    // back the same way in `tick_frame`. The first frame back counts at most
    // 100 ms (`BattleClock`, `_scaledWallDelta`).
    if !state.drawable() {
        return;
    }
    match battle.tick(wall_ms + 1.0) {
        Ok(true) => state.camera_changed(),
        Ok(false) => {}
        Err(e) => {
            state.camera_changed();
            report(e);
        }
    }
}

/// One window frame of the move glide at `now` (seconds of the loop clock,
/// web `renderLoop` `:44073-44225`): asks for a redraw while a glide is in
/// flight. Nothing moves while a battle covers the map. Errors are reported,
/// the loop goes on.
pub(crate) fn tick_move(
    state: &mut LoopState,
    world: &mut World,
    now: f64,
    report: impl FnOnce(String),
) {
    if world.battle.is_open() {
        return;
    }
    match world.tick_move(now) {
        Ok(true) => state.camera_changed(),
        Ok(false) => {}
        Err(e) => report(e),
    }
}

/// The plan of a window frame with the siege marker pulse: a frame in which
/// nothing changed is drawn too while a city is besieged and no battle covers
/// the map.
pub(super) fn pulse_plan(plan: FramePlan, world: &World) -> FramePlan {
    let besieged = world.scene.as_ref().is_some_and(SessionScene::besieged);
    match plan {
        FramePlan::Present if besieged && !world.battle.is_open() => FramePlan::Redraw,
        plan => plan,
    }
}

/// The unit of the march the engine has just run; `scene` still shows the
/// frame before it.
fn marching(scene: &SessionScene) -> Option<UnitArrived> {
    let record = scene.last_player_move().ok().flatten()?;
    let (unit_id, turn) = marching_unit(scene.last_frame()?, &record)?;
    Some(UnitArrived {
        session_generation: scene.generation(),
        turn,
        unit_id,
    })
}

/// [`World::reload`] plus the camera of the window: a new session gets its
/// start view and a player without a city cannot drag the map
/// ([`CameraRig::set_founding`]), any other refresh keeps the camera.
///
/// A march order of the player focuses the hex the unit leaves, distance kept
/// (`focusCameraOnUnit` before `startAnimatedMove`, `main.ts:31541-31542`
/// @07d2fbd72). An order is a new number of the engine record
/// (`PlayerMoveRecord::seq`) in the shown session: marches of the end of the
/// turn (`applyMarchSegmentInstant`), a unit that enters a stormed city, a
/// loaded game and a selection have none.
fn reload_world(
    world: &mut World,
    rig: &mut CameraRig,
    engine: &SharedEngine,
    generation: u64,
    now: f64,
) -> Result<Option<String>, String> {
    let shown = world.scene.as_ref().map(SessionScene::generation);
    let seen = world.seen_move_seq;
    let battle_error = world.reload(engine, generation, now)?;
    if let Some(scene) = world.scene.as_ref() {
        let (w, h) = scene.map_size();
        rig.set_map_focus(w, h, generation, scene.start_focus());
        rig.set_founding(scene.awaiting_first_city()?);
        if shown == Some(generation) && world.seen_move_seq != seen {
            if let Some(from) = scene.last_player_move()?.map(|march| march.from) {
                rig.focus_hex(from.x().into(), from.y().into(), None);
            }
        }
    }
    Ok(battle_error)
}

/// Reload of a test world (same generation = refresh) at `now`.
#[cfg(test)]
pub(crate) fn test_reload(
    world: &mut World,
    engine: &SharedEngine,
    generation: u64,
    now: f64,
) -> Result<(), String> {
    world.reload(engine, generation, now).map(|_| ())
}

/// [`reload_world`] of a test world.
#[cfg(test)]
pub(crate) fn test_reload_world(
    world: &mut World,
    rig: &mut CameraRig,
    engine: &SharedEngine,
    generation: u64,
    now: f64,
) {
    assert_eq!(reload_world(world, rig, engine, generation, now), Ok(None));
}

/// `(full object rebuilds, unit-only rebuilds)` of the glide frames of a
/// test world.
#[cfg(test)]
pub(crate) const fn test_glide_builds(world: &World) -> (u64, u64) {
    (world.object_builds, world.unit_builds)
}

/// The cached draw list of a test world equals a full rebuild from the scene.
#[cfg(test)]
pub(crate) fn test_draw_is_fresh(world: &World) -> bool {
    let Some(scene) = world.scene.as_ref() else {
        return false;
    };
    // Not `object_batches`: it answers from the caches under test.
    let (objects, batches) = scene.exported_batches(&world.zoom);
    let objects_at = scene.terrain_batch_count();
    objects == world.objects
        && batches == world.draw.batches
        && world.draw.frame_slot == objects_at + objects.len()
        && world.draw.objects_at == objects_at
}

/// The glide in flight of a test world.
#[cfg(test)]
pub(crate) const fn test_move_anim(world: &World) -> Option<&ActiveMove> {
    world.move_anim.as_ref()
}

/// Takes the scene away: [`World::render`] then uploads the solid frame that
/// the window shows before a session.
#[cfg(test)]
pub(super) fn test_close_scene(world: &mut World) {
    world.scene = None;
}

/// The drawing part of one redraw of `thread_main` ([`World::draw_window`])
/// for a window without a surface; returns the size.
#[cfg(test)]
pub(super) fn test_render_window(
    world: &mut World,
    ctx: &GpuContext,
    (window, out): ((u32, u32), &mut WindowFrame),
    rig: &CameraRig,
) -> Result<(u32, u32), String> {
    world.draw_window(ctx, window, out, rig)
}

/// One frame of continuous camera pan (held keys) lasting `dt` seconds;
/// a move marks a redraw. Web `main.ts:44285`
/// `if (!isBattleSceneOpen()) camCtrl.update();`: nothing while a battle is
/// open (`update_allowed = false`). The web runs this inside its
/// `requestAnimationFrame` loop (`main.ts:44052`), which stops in a hidden
/// window: a minimised window (no area) does not pan either, so the first
/// frame after it is back starts from the same camera (`dt` is capped in the
/// controller, as the web caps its `dt` at 0.1 s).
pub fn tick_camera(state: &mut LoopState, rig: &mut CameraRig, dt: f64, update_allowed: bool) {
    if update_allowed && state.drawable() && rig.tick(dt) {
        state.camera_changed();
    }
}

/// One command of the render thread: [`route_cmd`], then [`map_input`].
pub(super) fn handle_cmd(
    state: &mut LoopState,
    world: &mut World,
    rig: &mut CameraRig,
    engine: &SharedEngine,
    cmd: LoopCmd,
    report: impl FnOnce(String),
) {
    let input = match &cmd {
        LoopCmd::Input(input) => Some(input.clone()),
        _ => None,
    };
    if let (LoopCmd::SessionChanged { generation }, Some(siege)) = (&cmd, world.siege.as_mut()) {
        siege.session_changed(*generation, &mut world.battle);
    }
    let covered = world.battle.is_open() || world.city_pick.is_open();
    if matches!(cmd, LoopCmd::Gesture) && world.battle.is_open() {
        world
            .to_main
            .push(MainEvent::BattleAudio(BattleAudioEvent::Gesture));
    }
    set_camera_gate(world, rig);
    route_cmd(state, rig, cmd, covered);
    if let Some(input) = input {
        map_input(world, engine, rig, state, &input, report);
    }
}

/// What the camera of the map may do besides its own inputs
/// ([`CameraRig::set_gate`]).
fn set_camera_gate(world: &World, rig: &CameraRig) {
    let placing = |scene: &SessionScene| scene.build_view().mode().places();
    let placing = world.scene.as_ref().is_some_and(placing);
    rig.set_gate(world.city_pick.is_open(), placing);
}

/// Sends the waiting events to `main`; `to_main` gives `false` when the event
/// was not sent. A waiting message of the map is shown with them.
pub(super) fn send_to_main(world: &mut World, to_main: &dyn Fn(MainEvent) -> bool) {
    if let Some(hint) = world.hint.take() {
        (world.show_hint)(hint);
    }
    for event in world.to_main.drain(..) {
        let asks = matches!(event, MainEvent::CityPick(_));
        let ends = matches!(event, MainEvent::SiegeEnd(_));
        if to_main(event) {
            continue;
        }
        if asks {
            // Nobody shows the choice: the map stays free.
            world.city_pick.take();
        }
        if let Some(siege) = world.siege.as_ref().filter(|_| ends) {
            siege.main_is_gone();
        }
    }
}

/// Tells `main` which unit has arrived, after the state event of its march
/// ([`send_to_main`]).
pub(super) fn send_arrived(world: &mut World, to_main: &dyn Fn(MainEvent) -> bool) {
    if let Some(unit) = world.arrival.take_arrived() {
        to_main(MainEvent::Arrived(unit));
    }
}

/// The world while the loop runs. When it is dropped (the loop has ended or a
/// panic unwinds its thread), the events that still wait go to `main`: nobody
/// else would send them. After a failure nobody runs its battle either.
pub(super) struct LastEvents<'a> {
    world: &'a mut World,
    /// The engine with the battle the loop runs.
    engine: Option<SharedEngine>,
    failed: bool,
    to_main: &'a dyn Fn(MainEvent) -> bool,
}

impl<'a> LastEvents<'a> {
    pub(super) fn new(world: &'a mut World, to_main: &'a dyn Fn(MainEvent) -> bool) -> Self {
        Self {
            world,
            engine: None,
            failed: false,
            to_main,
        }
    }

    /// The world of the loop that also runs the siege battles of `engine`.
    pub(super) fn of_loop(
        world: &'a mut World,
        engine: &SharedEngine,
        to_main: &'a dyn Fn(MainEvent) -> bool,
    ) -> Self {
        let mut last = Self::new(world, to_main);
        last.engine = Some(Arc::clone(engine));
        last
    }

    /// The 3D view cannot go on (`why`): its open battle ends in the engine.
    pub(super) fn give_up(mut self, why: String) -> Result<(), String> {
        self.failed = true;
        Err(why)
    }
}

impl std::ops::Deref for LastEvents<'_> {
    type Target = World;

    fn deref(&self) -> &World {
        self.world
    }
}

impl std::ops::DerefMut for LastEvents<'_> {
    fn deref_mut(&mut self) -> &mut World {
        self.world
    }
}

impl Drop for LastEvents<'_> {
    fn drop(&mut self) {
        let world = &mut *self.world;
        world.silence_march();
        world.arrival.end(&mut world.to_main);
        if self.failed || std::thread::panicking() {
            if let Some(engine) = &self.engine {
                world.end_failed_battle(engine);
            }
        }
        if world.siege.as_mut().is_some_and(SiegeLead::close_panels) {
            world.to_main.push(MainEvent::BattlePanels(None));
        }
        send_to_main(world, self.to_main);
    }
}

/// Everything that moves in one window frame, `dt` seconds after the last
/// one, at `now` (seconds of the loop clock): world camera, battle playback,
/// siege battle of the engine, battle camera, move glide. `shown` = the last
/// frame reached the screen. `main` hears of a battle result the window has
/// applied and of a march that is over. An open battle ends the choice "city
/// or unit?": in the web its backdrop keeps the player from starting one.
pub(super) fn tick_frame(
    state: &mut LoopState,
    world: &mut World,
    rig: &mut CameraRig,
    (dt, now): (f64, f64),
    shown: bool,
    report: &mut impl FnMut(String),
) {
    set_camera_gate(world, rig);
    tick_camera(state, rig, dt, world.battle.world_camera_update_allowed());
    tick_battle(state, &mut world.battle, now * 1000.0, &mut *report);
    // The sounds the playback has made in this frame, for `main` (`battle_audio`).
    let sounds = world.battle.take_audio();
    world
        .to_main
        .extend(sounds.into_iter().map(MainEvent::BattleAudio));
    if let Some(siege) = world.siege.as_mut() {
        // The siege battle plays on the window frames like the plain battle
        // (`tick_battle`): a window without an area advances no battle time.
        let wall_ms = if state.drawable() { dt * 1000.0 } else { 0.0 };
        siege.frame(state, &mut world.battle, wall_ms, report);
        // A siege command changes the engine without a reload (a step, or the
        // end of the battle applied here): the cursor kept per hex is stale.
        if siege.take_engine_touched() {
            world.cursor_at = None;
        }
        if siege.take_gesture() {
            world
                .to_main
                .push(MainEvent::BattleAudio(BattleAudioEvent::Gesture));
        }
        let saved = siege.take_saved().map(MainEvent::state_changed);
        world.to_main.extend(saved);
        let end = siege.take_events().into_iter().map(MainEvent::SiegeEnd);
        world.to_main.extend(end);
    }
    if world.battle.is_open() {
        world.cancel_city_pick();
        // A battle that opens in a minimised window is drawn only later.
        world.battle.pixel_ratio(rig.scale());
        world.arrival.set_marching(None);
        // The battle took the tooltip off the screen (`hint::Overlay::panels`).
        world.veteran_tip = None;
    }
    tick_battle_camera(state, &mut world.battle, rig, shown);
    // After the camera, like the minimap of the web (`battleScene.ts:9281`, `:9287`).
    if let Some(siege) = world.siege.as_mut() {
        let panels = siege.take_panels(&world.battle, &canvas_of(&rig.client_rect()));
        let panels = panels.map(|panels| MainEvent::BattlePanels(panels.map(Box::new)));
        world.to_main.extend(panels);
    }
    if let Some(scene) = world.scene.as_mut() {
        scene.set_pulse_time(now);
    }
    tick_move(state, world, now, report);
    // The march is over when no glide is in flight (finished, dropped by a failed reload or an error).
    if world.move_anim.is_none() {
        world.silence_march();
    }
    // A battle stops the glide; a window without an area loads nothing.
    let glide = world.move_anim.as_ref().filter(|_| !world.battle.is_open());
    let glide = glide.map(|mv| mv.animation().points().len().saturating_sub(1));
    let loading = world.march_sent && state.drawable();
    world
        .arrival
        .release(glide, loading, now, &mut world.to_main);
    // Web `renderLoop`: the frame of the minimap follows the camera (`main.ts:44324`).
    world
        .to_main
        .extend(rig.take_minimap_view().map(MainEvent::Minimap));
}

/// Puts the open GPU into the stats.
fn note_gpu(stats: &Arc<Mutex<LoopStats>>, gpu: &Gpu<Presenter>) {
    with_stats(stats, |s| {
        s.adapter = gpu.ctx.describe();
        s.surface = gpu.out.describe();
        s.surface_size = gpu.out.size();
    });
}

#[allow(clippy::too_many_lines)]
fn thread_main(args: ThreadArgs) -> Result<(), String> {
    let ThreadArgs {
        instance,
        surface,
        size,
        engine,
        siege,
        rx,
        stats,
        autopilot,
        to_main,
        battle_to_main,
        cursor_to_window,
        show_hint,
        renew,
        on_failed: _,
        on_done,
        on_first_frame: first_frame,
    } = args;
    let mut state = LoopState::new(size.0, size.1);
    let mut world = World {
        scene: None,
        objects: Vec::new(),
        zoom: initial_zoom_flags(),
        image: None,
        texture: None,
        battle: BattleOverlay::new(),
        siege: Some(SiegeLead::new(
            Arc::clone(&engine),
            siege,
            stats
                .lock()
                .map(|s| s.siege_end.clone())
                .unwrap_or_default(),
        )),
        draw: WorldDrawList::default(),
        gpu_cache: GpuFrameCache::new(),
        move_anim: None,
        move_units: None,
        seen_move_seq: None,
        march_sound: false,
        units_seen: None,
        object_builds: 0,
        unit_builds: 0,
        press: ClickTracker::default(),
        march_sent: false,
        city_pick: stats
            .lock()
            .map(|s| s.city_pick.clone())
            .unwrap_or_default(),
        city_pick_seq: 0,
        to_main: Vec::new(),
        arrival: Arrival::default(),
        map_ui: None,
        hint: None,
        show_hint,
        veteran_tip: None,
        hover_signs: SignList::default(),
        cursor: None,
        cursor_at: None,
        cursor_to_window,
    };
    let mut world = LastEvents::of_loop(&mut world, &engine, &to_main);
    let mut battle_signal = BattleSignal::new(battle_to_main);
    let mut rig = CameraRig::new(size.0, size.1);
    let mut autopilot_frames: u64 = 0;
    let mut announced_generation: Option<u64> = None;
    let mut clock = Clock::new(Instant::now());
    let mut shown = true;
    let mut attempts = Attempts::default();
    let mut backlog = VecDeque::new();
    let (mut gpu, mut failure) = match open_gpu(&instance, surface, size) {
        Ok(gpu) => {
            log_line(&format!("adapter: {}", gpu.ctx.describe()));
            log_line(&format!("msaa: adapter max {}", gpu.ctx.msaa_max));
            log_line(&format!("surface: {}", gpu.out.describe()));
            note_gpu(&stats, &gpu);
            (Some(gpu), None)
        }
        Err(why) => (None, Some(why)),
    };
    drop(instance);
    'frames: loop {
        if let Some(why) = failure.take() {
            // The window has one swap chain at a time: the old one goes first.
            drop(gpu.take());
            let recovered = recovery::recover(
                &why,
                (&mut world, &mut state, &mut clock),
                &mut attempts,
                (&rx, &mut backlog),
                |size| {
                    let (instance, surface) = renew()?;
                    open_gpu(&instance, surface, size)
                },
            );
            match recovered {
                Recovered::Ready(new) => {
                    note_gpu(&stats, &new);
                    gpu = Some(*new);
                }
                Recovered::Closed => break 'frames,
                Recovered::GaveUp(why) => return world.give_up(why),
            }
        }
        let Some(Gpu {
            out: presenter,
            ctx,
            watch,
        }) = gpu.as_mut()
        else {
            return Err("no GPU".to_owned());
        };
        loop {
            match backlog.pop_front().map_or_else(|| rx.try_recv(), Ok) {
                Ok(cmd) => {
                    handle_cmd(&mut state, &mut world, &mut rig, &engine, cmd, |e| {
                        log_line(&e);
                        with_stats(&stats, |s| s.last_error = Some(e.clone()));
                    });
                    send_to_main(&mut world, &to_main);
                }
                Err(TryRecvError::Empty) => break,
                Err(TryRecvError::Disconnected) => {
                    state.apply(LoopCmd::Shutdown);
                    break;
                }
            }
        }
        let now = Instant::now();
        tick_frame(
            &mut state,
            &mut world,
            &mut rig,
            (
                now.duration_since(clock.last_tick).as_secs_f64(),
                now.duration_since(clock.started).as_secs_f64(),
            ),
            shown,
            &mut |e| {
                log_line(&e);
                with_stats(&stats, |s| s.last_error = Some(e.clone()));
            },
        );
        send_to_main(&mut world, &to_main);
        send_arrived(&mut world, &to_main);
        clock.last_tick = now;
        let plan = pulse_plan(state.plan(), &world);
        match plan {
            FramePlan::Exit => break 'frames,
            FramePlan::Idle | FramePlan::Present => {}
            FramePlan::Reload { generation } => match reload_world(
                &mut world,
                &mut rig,
                &engine,
                generation,
                now.duration_since(clock.started).as_secs_f64(),
            ) {
                Ok(battle_error) => with_stats(&stats, |s| {
                    if let Some(samples) = sync_antialias(ctx, world.scene.as_ref()) {
                        log_line(&format!("msaa samples={samples} (quality preset)"));
                    }
                    if let Some(e) = battle_error {
                        log_line(&format!("battle of session {generation} not shown: {e}"));
                        s.last_error = Some(e);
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
        with_stats(&stats, |s| publish_guards(&world, &rig, s));
        battle_signal.tell(world.battle.is_open());
        if matches!(plan, FramePlan::Reload { .. } | FramePlan::Redraw) {
            let window = state.size();
            if presenter.size() != window {
                presenter.resize(ctx, window.0, window.1);
            }
            let t0 = Instant::now();
            match world.draw_window(ctx, window, presenter.frame_mut(), &rig) {
                Ok(target) => {
                    state.frame_ready();
                    with_stats(&stats, |s| {
                        s.renders += 1;
                        s.last_render_ms = t0.elapsed().as_secs_f64() * 1000.0;
                        s.surface_size = presenter.size();
                        s.render_size = target;
                    });
                }
                // A lost device is reported once, below.
                Err(_) if watch.lost(&ctx.device).is_some() => {}
                Err(e) => {
                    log_line(&format!("render failed: {e}"));
                    with_stats(&stats, |s| s.last_error = Some(e));
                    state.render_failed();
                }
            }
        }
        if plan != FramePlan::Idle {
            let outcome = presenter.present(ctx);
            shown = matches!(outcome, PresentOutcome::Presented);
            match outcome {
                PresentOutcome::Presented => {
                    with_stats(&stats, |s| s.frames_presented += 1);
                    if world.scene.is_some() {
                        autopilot_frames += 1;
                    }
                    // The solid frame before a session does not count: the panel stays until the map.
                    after_present(
                        &outcome,
                        world.scene.as_ref().map(SessionScene::generation),
                        &mut announced_generation,
                        first_frame.as_deref(),
                    );
                }
                PresentOutcome::Skipped(_) | PresentOutcome::Lost => {
                    with_stats(&stats, |s| {
                        s.frames_skipped += 1;
                        if let Some(line) = outcome.skip_line(s.frames_skipped) {
                            if watch.lost(&ctx.device).is_none() {
                                log_line(&line);
                            }
                        }
                    });
                }
            }
        }
        failure = watch.failure(&ctx.device, presenter.lost());
        if failure.is_some() {
            continue;
        }
        if let Some(pilot) = &autopilot {
            if autopilot_frames >= pilot.frames {
                finish_autopilot(pilot, world.last_image(ctx), &stats, clock.started);
                break 'frames;
            }
        }
        let pause = pause_for(plan);
        if !pause.is_zero() {
            std::thread::sleep(pause);
        }
    }
    drop(world);
    log_line("render loop ended, GPU resources released");
    drop(gpu);
    if autopilot.is_some() {
        if let Some(done) = on_done {
            done();
        }
    }
    Ok(())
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
    use super::super::present::{
        test_displayed, test_window, PresentPath, READ_BACKS, TEST_WINDOW_USAGES,
    };
    use super::*;
    use civ_renderer::gpu::read_texture_rgba8;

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

    /// R-CLAUDE-R3D-D2-AWARIA-GPU-20261225: an error and a panic of the loop
    /// are told once with the reason; a normal end is not a failure.
    #[test]
    fn a_failed_loop_is_reported_once() {
        let run = |body: fn() -> Result<(), String>| {
            let stats = Arc::new(Mutex::new(LoopStats::default()));
            let mut told = Vec::new();
            run_guarded(&stats, |why| told.push(why), body);
            let stats = stats.lock().expect("stats").clone();
            assert!(stats.finished);
            assert_eq!(stats.last_error.as_ref(), told.first());
            told
        };
        assert_eq!(run(|| Ok(())), [""; 0]);
        assert_eq!(run(|| Err("no adapter".into())), ["no adapter"]);
        let told = run(|| panic!("boom {}", 1));
        assert_eq!(told, ["render thread panicked: boom 1"]);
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

    // Decision of `after_present` for each present outcome; the loop calls it
    // with the real `PresentOutcome` values.
    #[test]
    fn first_frame_hook_fires_only_on_a_presented_session_frame() {
        use std::sync::atomic::{AtomicUsize, Ordering};
        use std::sync::Arc;
        // Runs one present attempt with a fresh `announced` (a new session).
        let run = |outcome: PresentOutcome, generation: Option<u64>| -> usize {
            let calls = Arc::new(AtomicUsize::new(0));
            let counter = Arc::clone(&calls);
            let hook = move |_: u64| {
                counter.fetch_add(1, Ordering::SeqCst);
            };
            let mut announced = None;
            after_present(&outcome, generation, &mut announced, Some(&hook));
            calls.load(Ordering::SeqCst)
        };
        assert_eq!(
            run(PresentOutcome::Presented, None),
            0,
            "solid frame before a session"
        );
        assert_eq!(
            run(PresentOutcome::Skipped("test"), Some(1)),
            0,
            "skipped frame is not shown"
        );
        assert_eq!(
            run(PresentOutcome::Lost, Some(1)),
            0,
            "lost surface is not shown"
        );
        assert_eq!(
            run(PresentOutcome::Presented, Some(1)),
            1,
            "first session frame"
        );

        let calls = Arc::new(AtomicUsize::new(0));
        let counter = Arc::clone(&calls);
        let hook = move |_: u64| {
            counter.fetch_add(1, Ordering::SeqCst);
        };
        let mut announced = None;
        after_present(
            &PresentOutcome::Presented,
            Some(7),
            &mut announced,
            Some(&hook),
        );
        after_present(
            &PresentOutcome::Presented,
            Some(7),
            &mut announced,
            Some(&hook),
        );
        assert_eq!(
            calls.load(Ordering::SeqCst),
            1,
            "later frames of the same session do not call it again"
        );
        after_present(
            &PresentOutcome::Presented,
            Some(8),
            &mut announced,
            Some(&hook),
        );
        assert_eq!(
            calls.load(Ordering::SeqCst),
            2,
            "a new session announces its own first frame"
        );
    }

    // `main` matches the signal to its board by the generation, so the hook gets
    // the generation of the scene that was presented.
    #[test]
    fn first_frame_hook_gets_the_generation_of_the_presented_session() {
        use std::sync::{Arc, Mutex};
        let seen = Arc::new(Mutex::new(Vec::new()));
        let log = Arc::clone(&seen);
        let hook = move |generation: u64| log.lock().expect("log").push(generation);
        let mut announced = None;
        for generation in [7, 7, 8] {
            after_present(
                &PresentOutcome::Presented,
                Some(generation),
                &mut announced,
                Some(&hook),
            );
        }
        assert_eq!(*seen.lock().expect("log"), [7, 8]);
    }

    // The call site in `thread_main` runs only inside the GPU loop, so it is
    // checked as text: the call must appear exactly once. The needle is split so
    // this test's own source does not match it.
    #[test]
    fn first_frame_hook_is_called_from_the_render_loop() {
        let src = include_str!("runtime.rs");
        let call = concat!(
            "after_present(\n",
            "                        &outcome,\n",
            "                        world.scene.as_ref().map(SessionScene::generation),\n",
            "                        &mut announced_generation,\n",
            "                        first_frame.as_deref(),"
        );
        assert_eq!(
            src.matches(call).count(),
            1,
            "the render loop must call after_present once"
        );
    }

    // Covers only the helper contract (once per scene generation, never twice).
    #[test]
    fn first_frame_hook_runs_once_when_called() {
        use std::sync::atomic::{AtomicUsize, Ordering};
        use std::sync::Arc;
        let calls = Arc::new(AtomicUsize::new(0));
        let counter = Arc::clone(&calls);
        let hook = move |_: u64| {
            counter.fetch_add(1, Ordering::SeqCst);
        };
        let mut announced = None;
        assert!(after_present(
            &PresentOutcome::Presented,
            Some(3),
            &mut announced,
            Some(&hook)
        ));
        assert_eq!(
            calls.load(Ordering::SeqCst),
            1,
            "the first frame hides the panel"
        );
        assert!(!after_present(
            &PresentOutcome::Presented,
            Some(3),
            &mut announced,
            Some(&hook)
        ));
        assert_eq!(
            calls.load(Ordering::SeqCst),
            1,
            "later frames do not call it again"
        );
        assert!(!after_present(
            &PresentOutcome::Presented,
            Some(3),
            &mut announced,
            None
        ));
        assert!(after_present(
            &PresentOutcome::Presented,
            Some(4),
            &mut announced,
            None
        ));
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

    /// Camera during and after a player move, like the web: one jump to the
    /// hex the unit leaves when the march starts (`main.ts:31541`), then no
    /// follow during the glide nor at its end; the zoom stays. Selection and
    /// the end of turn move nothing.
    #[test]
    fn march_order_focuses_the_start_hex_and_the_glide_is_not_followed() {
        use crate::bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand};
        use civ_engine::domain::types::PositionDto;
        use civ_renderer::pick::hex::{axial_to_world_f, HEX_R};

        let engine: SharedEngine =
            Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
        let send = |cmd: EngineCommand| {
            engine
                .lock()
                .expect("engine lock")
                .handle(BridgeRequest::new("gpu3d-march-camera", cmd))
                .expect("command")
                .response
                .session_generation
        };
        let generation = send(EngineCommand::CreateSession {
            params: Default::default(),
        })
        .expect("generation");
        send(EngineCommand::FoundFirstCity { position: None });
        let scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        let frame = scene.last_frame().expect("frame").clone();
        let unit = frame
            .units
            .iter()
            .find(|u| u.owner_id == frame.viewer.owner_id && u.ruch_left > 0.0)
            .expect("player unit with moves")
            .clone();
        let id = unit.id.get();
        let mut world = test_world(scene);
        let mut rig = CameraRig::new(1280, 800);
        let mut state = LoopState::new(1280, 800);
        let reload = |world: &mut World, rig: &mut CameraRig, now: f64| {
            reload_world(world, rig, &engine, generation, now).expect("reload");
        };
        reload(&mut world, &mut rig, 0.0);
        // The player looks elsewhere at a zoom of their own.
        rig.apply(&WindowInput::FocusHex {
            q: 3,
            r: 4,
            dist: Some(31.0),
        });
        let looked = rig.focus_state().expect("camera");

        // Selecting the unit does not move the camera (`selectPlayerUnit`).
        send(EngineCommand::SelectUnit { unit_id: id });
        reload(&mut world, &mut rig, 1.0);
        assert_eq!(rig.focus_state(), Some(looked), "selection moved the view");

        let from = unit.hex;
        let dest = test_scene(&world)
            .last_frame()
            .expect("frame")
            .overlays
            .reachable
            .iter()
            .copied()
            .find(|h| *h != from)
            .expect("reachable hex");
        send(EngineCommand::MoveUnit {
            unit_id: id,
            destination: PositionDto::new(
                u16::try_from(dest.q).expect("q"),
                u16::try_from(dest.r).expect("r"),
            ),
            attack_unit_id: None,
        });
        reload(&mut world, &mut rig, 10.0);
        let unit_hex = |world: &World| {
            test_scene(world)
                .last_frame()
                .expect("frame")
                .units
                .iter()
                .find(|u| u.id.get() == id)
                .expect("unit")
                .hex
        };
        assert_ne!(unit_hex(&world), from, "the engine moved the unit");
        let (x, z) = axial_to_world_f(f64::from(from.q), f64::from(from.r), HEX_R);
        let start = rig.focus_state().expect("camera");
        assert!((start.x - x).abs() < 1e-9 && (start.z - z).abs() < 1e-9);
        assert!((start.dist - looked.dist).abs() < 1e-12, "zoom kept");

        // The glide and its end do not move the camera, and the player can
        // pan away: later refreshes do not pull the view back.
        let view = rig.view_proj();
        for step in 1..40 {
            let now = f64::from(step).mul_add(0.05, 10.0);
            tick_move(&mut state, &mut world, now, |e| panic!("{e}"));
            assert_eq!(rig.view_proj(), view, "camera follows the glide");
        }
        assert!(world.move_anim.is_none(), "glide ended");
        rig.apply(&WindowInput::FocusHex {
            q: 3,
            r: 4,
            dist: None,
        });
        reload(&mut world, &mut rig, 20.0);
        assert_eq!(rig.focus_state(), Some(looked), "refresh moved the view");
        send(EngineCommand::AdvanceTurn);
        reload(&mut world, &mut rig, 21.0);
        assert_eq!(rig.focus_state(), Some(looked), "end of turn moved it");
    }

    /// Overlays drawn in a frame of the window at its camera.
    #[derive(Debug, PartialEq, Eq, Clone, Copy)]
    struct Drawn {
        ring: Option<HexCoord>,
        range: usize,
        route: bool,
        turn_labels: usize,
    }

    /// The window loop over a real engine session whose player units have 4
    /// movement points (save round trip).
    struct SelectionLoop {
        engine: SharedEngine,
        generation: u64,
        world: World,
        rig: CameraRig,
        state: LoopState,
        now: f64,
    }

    impl SelectionLoop {
        fn send(engine: &SharedEngine, cmd: EngineCommand) -> crate::bridge::BridgeResponse {
            engine
                .lock()
                .expect("engine lock")
                .handle(BridgeRequest::new("gpu3d-selection-move", cmd))
                .expect("command")
                .response
        }

        fn new() -> Self {
            fn boost(v: &mut serde_json::Value, me: u64) {
                match v {
                    serde_json::Value::Object(m) => {
                        if m.contains_key("movementMax")
                            && m.get("ownerId").and_then(serde_json::Value::as_u64) == Some(me)
                        {
                            m.insert("movement".into(), 4.into());
                            m.insert("movementMax".into(), 4.into());
                        }
                        m.values_mut().for_each(|x| boost(x, me));
                    }
                    serde_json::Value::Array(a) => a.iter_mut().for_each(|x| boost(x, me)),
                    _ => {}
                }
            }
            let engine: SharedEngine =
                Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
            Self::send(
                &engine,
                EngineCommand::CreateSession {
                    params: Default::default(),
                },
            );
            Self::send(&engine, EngineCommand::FoundFirstCity { position: None });
            let save = Self::send(&engine, EngineCommand::SaveGame)
                .save_game
                .expect("save text");
            let me = engine
                .lock()
                .expect("engine lock")
                .adapter()
                .fog_session()
                .active_seat
                .get();
            let mut json: serde_json::Value = serde_json::from_str(&save).expect("save json");
            boost(&mut json, me);
            let generation = Self::send(
                &engine,
                EngineCommand::LoadGame {
                    save: json.to_string(),
                },
            )
            .session_generation
            .expect("generation");
            let scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
            let mut lp = Self {
                engine,
                generation,
                world: test_world(scene),
                rig: CameraRig::new(1280, 800),
                state: LoopState::new(1280, 800),
                now: 0.0,
            };
            lp.reload();
            lp
        }

        /// The state change event of a command: one loop reload.
        fn reload(&mut self) {
            self.now += 1.0;
            reload_world(
                &mut self.world,
                &mut self.rig,
                &self.engine,
                self.generation,
                self.now,
            )
            .expect("reload");
        }

        fn command(&mut self, cmd: EngineCommand) {
            Self::send(&self.engine, cmd);
            self.reload();
        }

        fn input(&mut self, input: &WindowInput) {
            self.rig.apply(input);
            test_map_input(
                &mut self.world,
                &self.engine,
                &self.rig,
                &mut self.state,
                input,
            );
        }

        /// The player looks at `h` and puts the cursor on it.
        fn cursor_on(&mut self, h: HexCoord) {
            self.rig.apply(&WindowInput::FocusHex {
                q: h.q,
                r: h.r,
                dist: Some(14.0),
            });
            self.input(&WindowInput::MouseMove { x: 640.0, y: 400.0 });
        }

        fn frame_step(&mut self) {
            self.now += 0.05;
            tick_move(&mut self.state, &mut self.world, self.now, |e| {
                panic!("{e}")
            });
        }

        fn finish_glide(&mut self) {
            for _ in 0..100 {
                if self.world.move_anim.is_none() {
                    return;
                }
                self.frame_step();
            }
            panic!("glide never ends");
        }

        fn frame(&self) -> &civ_view_model::RenderLayersDto {
            test_scene(&self.world).last_frame().expect("frame")
        }

        fn unit_hex(&self, id: u64) -> HexCoord {
            let u = self.frame().units.iter().find(|u| u.id.get() == id);
            let h = u.expect("unit").hex;
            HexCoord::new(h.q, h.r)
        }

        fn march(&mut self, unit_id: u64, to: HexCoord) {
            self.command(EngineCommand::MoveUnit {
                unit_id,
                destination: civ_engine::domain::types::PositionDto::new(
                    u16::try_from(to.q).expect("q"),
                    u16::try_from(to.r).expect("r"),
                ),
                attack_unit_id: None,
            });
        }

        /// What the draw list of the frame (and its billboards) holds.
        fn drawn(&self) -> Drawn {
            use civ_renderer::gpu::{HIGHLIGHT_LABEL, ROUTE_LABEL, SELECTION_LABEL};
            assert!(test_draw_is_fresh(&self.world), "stale draw list");
            let of = |p: &str| -> Vec<&SharedBatch> {
                self.world
                    .draw
                    .batches
                    .iter()
                    .filter(|b| b.label.starts_with(p))
                    .collect()
            };
            let rings = of(SELECTION_LABEL);
            assert!(rings.len() <= 1, "more than one ring");
            let ring = rings.first().map(|b| {
                let m = b.matrices.first().expect("ring matrix");
                civ_renderer::pick::hex::world_to_axial_hexutil(
                    f64::from(m[12]),
                    f64::from(m[14]),
                    civ_renderer::pick::hex::HEX_R,
                )
            });
            let camera = self.rig.pick_camera().expect("camera");
            Drawn {
                ring,
                range: of(HIGHLIGHT_LABEL).iter().map(|b| b.matrices.len()).sum(),
                route: !of(ROUTE_LABEL).is_empty(),
                turn_labels: test_scene(&self.world)
                    .route_label_batches(&camera, 1280, 800)
                    .expect("labels")
                    .len(),
            }
        }

        /// Selects a player unit and puts the cursor on a hex two or more
        /// turns away: `(unit, its hex, that hex)`.
        fn select_with_far_route(&mut self) -> (u64, HexCoord, HexCoord) {
            let me = self.frame().viewer.owner_id;
            let ids: Vec<u64> = self
                .frame()
                .units
                .iter()
                .filter(|u| u.owner_id == me && u.ruch_left > 0.0)
                .map(|u| u.id.get())
                .collect();
            for id in ids {
                self.command(EngineCommand::SelectUnit { unit_id: id });
                let from = self.unit_hex(id);
                for d in 5..=9 {
                    for (dq, dr) in [(d, 0), (-d, 0), (0, d), (0, -d), (d, -d), (-d, d)] {
                        let far = HexCoord::new(from.q + dq, from.r + dr);
                        self.cursor_on(far);
                        if test_scene(&self.world).hover_hex() == Some(far)
                            && self.drawn().turn_labels >= 2
                        {
                            return (id, from, far);
                        }
                    }
                }
            }
            panic!("no player unit with a route of two turns");
        }

        /// A reachable hex next to the selected unit.
        fn near(&self, from: HexCoord) -> HexCoord {
            let reach = &self.frame().overlays.reachable;
            reach
                .iter()
                .map(|h| HexCoord::new(h.q, h.r))
                .find(|h| {
                    let (dq, dr) = (h.q - from.q, h.r - from.r);
                    dq.abs().max(dr.abs()).max((dq + dr).abs()) == 1
                })
                .expect("reachable neighbour")
        }
    }

    const fn only_ring(at: HexCoord) -> Drawn {
        Drawn {
            ring: Some(at),
            range: 0,
            route: false,
            turn_labels: 0,
        }
    }

    const NOTHING: Drawn = Drawn {
        ring: None,
        range: 0,
        route: false,
        turn_labels: 0,
    };

    /// A move that leaves movement points: while the unit glides only the
    /// ring is drawn, on the destination (`main.ts:31423-31428`), whatever
    /// the cursor (`:32296-32300`) and the zoom do; at the end the range is
    /// back (`:44165-44174`) and the old hover route is not (`hoverKey =
    /// null`, `:31426`) until the cursor moves.
    #[test]
    fn move_with_movement_left_hides_range_and_route_until_the_glide_ends() {
        let mut lp = SelectionLoop::new();
        let (id, from, far) = lp.select_with_far_route();
        let selected = lp.drawn();
        assert_eq!(selected.ring, Some(from));
        assert!(selected.range > 0 && selected.route, "{selected:?}");

        let dest = lp.near(from);
        lp.march(id, dest);
        assert!(lp.world.move_anim.is_some(), "the move glides");
        assert_eq!(lp.unit_hex(id), dest);
        assert!(!lp.frame().overlays.reachable.is_empty(), "MP left");
        assert_eq!(lp.drawn(), only_ring(dest), "first glide frame");

        lp.frame_step();
        lp.cursor_on(far);
        assert_eq!(lp.drawn(), only_ring(dest), "cursor move in the glide");
        lp.rig.apply(&WindowInput::FocusHex {
            q: far.q,
            r: far.r,
            dist: Some(1.0e6),
        });
        let zoom = lp.world.zoom;
        lp.world.set_zoom_lod(&lp.rig).expect("zoom");
        assert_ne!(lp.world.zoom, zoom, "LOD rebuild of all objects");
        assert_eq!(lp.drawn(), only_ring(dest), "zoom in the glide");
        assert!(lp.world.move_anim.is_some(), "still gliding");

        lp.finish_glide();
        let range = lp.frame().overlays.reachable.len();
        let after = Drawn {
            range,
            ..only_ring(dest)
        };
        assert_eq!(lp.drawn(), after, "range back, no route");
        lp.cursor_on(far);
        let hovered = lp.drawn();
        assert!(hovered.route && hovered.range == range, "{hovered:?}");
    }

    /// A march of several turns: nothing but the ring in the glide, then the
    /// ring and the rest of the planned route with its turn numbers, without
    /// a range when the movement is spent (`main.ts:44175-44196`, `:31473`).
    /// Cancelling the march clears the route and the hover does not bring it
    /// back (`clearPlannedMarch`, `:31071-31073`).
    #[test]
    fn march_of_several_turns_shows_the_rest_of_the_route_after_the_glide() {
        let mut lp = SelectionLoop::new();
        let (id, from, far) = lp.select_with_far_route();
        lp.march(id, far);
        let stop = lp.unit_hex(id);
        assert!(stop != from && stop != far, "one segment of the march");
        assert_eq!(lp.drawn(), only_ring(stop), "first glide frame");
        lp.frame_step();
        assert_eq!(lp.drawn(), only_ring(stop), "glide frame");
        lp.finish_glide();
        let overlays = lp.frame().overlays.clone();
        let plan = overlays.path_route.expect("rest of the march");
        assert_eq!((plan.hexes[0].q, plan.hexes[0].r), (stop.q, stop.r));
        let after = Drawn {
            ring: Some(stop),
            range: overlays.reachable.len(),
            route: true,
            turn_labels: plan.turn_stops.len(),
        };
        assert_eq!(lp.drawn(), after);

        lp.cursor_on(from);
        assert_eq!(lp.drawn(), after, "the plan wins over the cursor");
        lp.command(EngineCommand::CancelPlannedMarch {
            unit_id: id,
            force: true,
        });
        let cancelled = Drawn {
            range: after.range,
            ..only_ring(stop)
        };
        assert_eq!(lp.drawn(), cancelled, "route of the old cursor");
    }

    /// After a cancelled march the route comes back only on another hex: the
    /// web clears it but keeps `hoverKey` (`main.ts:31071-31073`, `:32318`).
    /// A new order or selection sets `hoverKey = null` (`:31290`, `:7248`),
    /// so there the same hex draws at once.
    #[test]
    fn cancelled_march_draws_no_route_until_the_cursor_enters_another_hex() {
        use civ_renderer::core::map_style::QualityTier;
        let mut lp = SelectionLoop::new();
        let (id, from, far) = lp.select_with_far_route();
        let wiggle = |lp: &mut SelectionLoop, x: f64| {
            lp.input(&WindowInput::MouseMove { x, y: 400.0 });
        };
        let cancel = EngineCommand::CancelPlannedMarch {
            unit_id: id,
            force: true,
        };
        lp.march(id, far);
        lp.finish_glide();
        let stop = lp.unit_hex(id);
        lp.cursor_on(far);
        assert_eq!(test_scene(&lp.world).hover_hex(), Some(far));
        lp.command(cancel.clone());
        let cleared = Drawn {
            range: lp.frame().overlays.reachable.len(),
            ..only_ring(stop)
        };
        assert_eq!(lp.drawn(), cleared, "cancelled");
        wiggle(&mut lp, 641.0);
        assert_eq!(lp.drawn(), cleared, "1 px on the same hex");

        // A terrain rebuild (new `mapDetailQuality`) does not touch `hoverKey`.
        let scene = lp.world.scene.as_mut().expect("scene");
        let (render, detail) = (
            scene.quality().render_quality,
            scene.quality().map_detail_quality,
        );
        let other = if detail == QualityTier::Low {
            QualityTier::High
        } else {
            QualityTier::Low
        };
        assert!(scene.set_quality(render, other).expect("quality"));
        lp.reload();
        wiggle(&mut lp, 640.0);
        assert_eq!(lp.drawn(), cleared, "same hex after a terrain rebuild");

        lp.cursor_on(from);
        assert!(lp.drawn().route, "another hex");
        lp.cursor_on(far);
        assert!(lp.drawn().route, "back on the first hex");

        // Cancelled again, then selected anew: the same hex draws at once.
        lp.march(id, far);
        if lp.world.move_anim.is_some() {
            lp.finish_glide();
        }
        lp.cursor_on(far);
        lp.command(cancel);
        wiggle(&mut lp, 641.0);
        assert!(!lp.drawn().route, "cancelled again");
        // Twice: from the cancelled state and with the hover route drawn.
        for x in [640.0, 641.0] {
            lp.command(EngineCommand::ClearSelection);
            lp.command(EngineCommand::SelectUnit { unit_id: id });
            assert!(!lp.drawn().route);
            wiggle(&mut lp, x);
            assert!(lp.drawn().route, "new selection, same hex");
        }
    }

    /// Deselecting during the glide leaves nothing, also at its end
    /// (`main.ts:7096-7106`, `selectedId === finishedId` `:44165`); after an
    /// end of turn and with another unit selected the hover route of the old
    /// selection does not come back (`hoverKey = null`, `:7103`, `:7248`).
    #[test]
    fn deselect_end_of_turn_and_new_selection_leave_no_old_overlays() {
        let mut lp = SelectionLoop::new();
        let (id, from, far) = lp.select_with_far_route();
        let me = lp.frame().viewer.owner_id;
        let other = lp
            .frame()
            .units
            .iter()
            .find(|u| u.owner_id == me && u.id.get() != id)
            .expect("second unit")
            .id
            .get();
        lp.command(EngineCommand::SelectUnit { unit_id: other });
        let switched = lp.drawn();
        assert_eq!(switched.ring, Some(lp.unit_hex(other)));
        assert!(!switched.route && switched.turn_labels == 0, "{switched:?}");

        lp.command(EngineCommand::SelectUnit { unit_id: id });
        lp.cursor_on(far);
        assert!(lp.drawn().route);
        lp.command(EngineCommand::AdvanceTurn);
        assert_eq!(lp.drawn(), NOTHING, "end of turn");
        lp.command(EngineCommand::SelectUnit { unit_id: id });
        let again = lp.drawn();
        assert_eq!(again.ring, Some(from));
        assert!(again.range > 0 && !again.route, "{again:?}");

        let dest = lp.near(from);
        lp.march(id, dest);
        lp.frame_step();
        lp.input(&WindowInput::KeyDown {
            key: "Escape".into(),
        });
        assert_eq!(lp.drawn(), NOTHING, "Escape in the glide");
        assert!(lp.world.move_anim.is_some(), "the glide goes on");
        lp.finish_glide();
        assert_eq!(lp.drawn(), NOTHING, "end of the glide");

        // Selected and dropped within one frame, before the reload.
        SelectionLoop::send(&lp.engine, EngineCommand::SelectUnit { unit_id: other });
        lp.input(&WindowInput::KeyDown {
            key: "Escape".into(),
        });
        lp.reload();
        assert_eq!(lp.drawn(), NOTHING, "Escape right after the selection");
    }

    /// `isAnimating` / `isBattleSceneOpen()` for the keys of the window.
    #[test]
    fn key_guards_follow_the_glide_and_the_battle() {
        let guards = |world: &World| {
            let mut stats = LoopStats::default();
            world.publish_key_guards(&mut stats);
            (stats.gliding, stats.battle_open)
        };
        let mut lp = SelectionLoop::new();
        let (id, from, _) = lp.select_with_far_route();
        assert_eq!(guards(&lp.world), (false, false));
        let dest = lp.near(from);
        lp.march(id, dest);
        assert_eq!(guards(&lp.world), (true, false));
        lp.finish_glide();
        assert_eq!(guards(&lp.world), (false, false));
        let (cols, rows) = (
            civ_renderer::battle::field::BF_COLS,
            civ_renderer::battle::field::BF_ROWS,
        );
        let tiles = vec![0; usize::try_from(cols * rows).expect("grid")];
        let battle = serde_json::from_value(serde_json::json!({ "setup": {
            "grid": { "cols": cols, "rows": rows, "tiles": tiles },
            "desertPalette": false, "siege": false, "siegeCiv": "", "deploy": null,
            "playerSide": civ_view_model::BattleSide::Atk, "units": [],
            "fort": { "kind": "none", "towerMaterial": null, "towerRows": [] }
        }}));
        test_open_battle(&mut lp.world, &battle.expect("battle"));
        assert_eq!(guards(&lp.world), (false, true));
    }

    /// Mouse and game keys stay out of the world under a battle: the web map
    /// is not interactive (`main.ts:6742`), Esc keeps the selection
    /// (`dismissPlayerUnitSelectionIfAny`, `:7138-7139`).
    #[test]
    fn open_battle_keeps_mouse_and_escape_off_the_world() {
        use crate::gpu3d::battle::tests::setup;

        let mut lp = SelectionLoop::new();
        let (id, _, _) = lp.select_with_far_route();
        let selected = |lp: &SelectionLoop| {
            let engine = lp.engine.lock().expect("engine lock");
            engine.adapter().state().selected_unit_id
        };
        let battle = setup(civ_view_model::BattleSide::Atk);
        lp.world.battle.sync(Some(&battle)).expect("battle opens");
        assert!(lp.world.battle.is_open());
        let camera = lp.rig.focus_state();
        for input in [
            WindowInput::MouseDown {
                button: 0,
                x: 640.0,
                y: 400.0,
            },
            WindowInput::MouseMove { x: 300.0, y: 200.0 },
            WindowInput::MouseUp,
            WindowInput::Wheel {
                x: 300.0,
                y: 200.0,
                delta_y: 120.0,
            },
            WindowInput::KeyDown {
                key: "Escape".into(),
            },
        ] {
            // As in the window loop: camera first, then the map actions.
            let open = lp.world.battle.is_open();
            let cmd = LoopCmd::Input(input.clone());
            route_cmd(&mut lp.state, &mut lp.rig, cmd, open);
            test_map_input(&mut lp.world, &lp.engine, &lp.rig, &mut lp.state, &input);
            let allowed = lp.world.battle.world_camera_update_allowed();
            tick_camera(&mut lp.state, &mut lp.rig, 1.0 / 60.0, allowed);
            assert_eq!(lp.rig.focus_state(), camera, "{input:?}");
            assert_eq!(selected(&lp), Some(id), "{input:?}");
        }
    }

    /// The window gets the cursor of the map once per change: a move onto a
    /// reachable hex sends its kind, a repeat sends nothing, the pointer leaving
    /// and a battle over the map send the default.
    #[test]
    fn window_cursor_is_sent_once_per_change() {
        let mut lp = SelectionLoop::new();
        let (_, from, _) = lp.select_with_far_route();
        let near = lp.near(from);
        let sent: Arc<Mutex<Vec<MapCursor>>> = Arc::new(Mutex::new(Vec::new()));
        let log = Arc::clone(&sent);
        lp.world.cursor_to_window = Box::new(move |kind| log.lock().expect("sent").push(kind));
        let taken =
            |sent: &Arc<Mutex<Vec<MapCursor>>>| std::mem::take(&mut *sent.lock().expect("sent"));

        lp.cursor_on(near);
        assert_eq!(
            taken(&sent),
            [MapCursor::Move],
            "a move onto a reachable hex"
        );
        lp.cursor_on(near);
        lp.input(&WindowInput::MouseMove { x: 641.0, y: 400.0 });
        assert!(taken(&sent).is_empty(), "the same hex sends nothing");
        lp.input(&WindowInput::CursorLeft);
        assert_eq!(taken(&sent), [MapCursor::Default], "the pointer left");
        lp.input(&WindowInput::CursorLeft);
        assert!(taken(&sent).is_empty(), "the default is not sent twice");

        lp.cursor_on(near);
        assert_eq!(taken(&sent), [MapCursor::Move]);
        let battle = crate::gpu3d::battle::tests::setup(civ_view_model::BattleSide::Atk);
        lp.world.battle.sync(Some(&battle)).expect("battle opens");
        lp.input(&WindowInput::MouseMove { x: 640.0, y: 400.0 });
        assert_eq!(
            taken(&sent),
            [MapCursor::Default],
            "a battle covers the map"
        );
    }

    /// The cursor kept for a hex is dropped by a state change: the selection
    /// cleared by Escape changes the cursor under the same pointer.
    #[test]
    fn cursor_over_a_hex_follows_the_selection_made_there() {
        let mut lp = SelectionLoop::new();
        let (_, from, _) = lp.select_with_far_route();
        let near = lp.near(from);
        let sent: Arc<Mutex<Vec<MapCursor>>> = Arc::new(Mutex::new(Vec::new()));
        let log = Arc::clone(&sent);
        lp.world.cursor_to_window = Box::new(move |kind| log.lock().expect("sent").push(kind));

        lp.cursor_on(near);
        assert_eq!(
            std::mem::take(&mut *sent.lock().expect("sent")),
            [MapCursor::Move]
        );
        lp.input(&WindowInput::KeyDown {
            key: "Escape".into(),
        });
        lp.input(&WindowInput::MouseMove { x: 640.0, y: 400.0 });
        assert_eq!(
            std::mem::take(&mut *sent.lock().expect("sent")),
            [MapCursor::Default],
            "nothing is selected any more"
        );
    }

    /// A state change of the engine (a reload) drops the cursor kept for a hex:
    /// the selection cleared by a command changes the cursor under the same pointer.
    #[test]
    fn cursor_over_a_hex_follows_a_reload_of_the_engine() {
        let mut lp = SelectionLoop::new();
        let (_, from, _) = lp.select_with_far_route();
        let near = lp.near(from);
        let sent: Arc<Mutex<Vec<MapCursor>>> = Arc::new(Mutex::new(Vec::new()));
        let log = Arc::clone(&sent);
        lp.world.cursor_to_window = Box::new(move |kind| log.lock().expect("sent").push(kind));

        lp.cursor_on(near);
        assert_eq!(
            std::mem::take(&mut *sent.lock().expect("sent")),
            [MapCursor::Move]
        );
        assert!(
            lp.world.cursor_at.is_some(),
            "the cursor of the hex is kept"
        );
        lp.command(EngineCommand::ClearSelection);
        assert!(
            lp.world.cursor_at.is_none(),
            "the reload drops the kept cursor"
        );
        lp.input(&WindowInput::MouseMove { x: 640.0, y: 400.0 });
        assert_eq!(
            std::mem::take(&mut *sent.lock().expect("sent")),
            [MapCursor::Default],
            "the engine state changed under the pointer"
        );
    }

    /// A press on the map (any input but a pointer move) drops the cursor kept
    /// for a hex, even when no reload came: the engine changed without one
    /// here, so the next pointer move over the same hex must send the cursor of
    /// the new state, not the kept one.
    #[test]
    fn a_press_drops_the_cursor_kept_for_a_hex() {
        let mut lp = SelectionLoop::new();
        let (_, from, _) = lp.select_with_far_route();
        let near = lp.near(from);
        let sent: Arc<Mutex<Vec<MapCursor>>> = Arc::new(Mutex::new(Vec::new()));
        let log = Arc::clone(&sent);
        lp.world.cursor_to_window = Box::new(move |kind| log.lock().expect("sent").push(kind));

        lp.cursor_on(near);
        assert_eq!(
            std::mem::take(&mut *sent.lock().expect("sent")),
            [MapCursor::Move]
        );
        assert!(
            lp.world.cursor_at.is_some(),
            "the cursor of the hex is kept"
        );
        // The selection is cleared in the engine, but no reload follows.
        SelectionLoop::send(&lp.engine, EngineCommand::ClearSelection);
        lp.input(&WindowInput::MouseDown {
            button: 0,
            x: 640.0,
            y: 400.0,
        });
        assert!(
            lp.world.cursor_at.is_none(),
            "a press drops the kept cursor"
        );
        lp.input(&WindowInput::MouseMove { x: 640.0, y: 400.0 });
        assert_eq!(
            std::mem::take(&mut *sent.lock().expect("sent")),
            [MapCursor::Default],
            "the cursor is read from the engine state, not kept"
        );
    }

    /// A build mode that places a city, an improvement or a wonder gives the
    /// default cursor over a reachable hex while the unit stays selected (web
    /// `main.ts:32272`); an open panel with nothing chosen keeps the unit cursor.
    /// Opening the panel clears the selection (web `onOpenBuild`), so the unit
    /// is selected again with the panel open.
    #[test]
    fn a_placing_build_mode_gives_the_default_cursor() {
        let mut lp = SelectionLoop::new();
        let (id, from, _) = lp.select_with_far_route();
        let near = lp.near(from);
        let sent: Arc<Mutex<Vec<MapCursor>>> = Arc::new(Mutex::new(Vec::new()));
        let log = Arc::clone(&sent);
        lp.world.cursor_to_window = Box::new(move |kind| log.lock().expect("sent").push(kind));
        let taken =
            |sent: &Arc<Mutex<Vec<MapCursor>>>| std::mem::take(&mut *sent.lock().expect("sent"));
        let selected = |lp: &SelectionLoop| {
            lp.world
                .scene
                .as_ref()
                .is_some_and(|scene| scene.selected_unit().is_some())
        };
        let build_mode = |lp: &SelectionLoop, mode: serde_json::Value| {
            serde_json::from_value::<WindowInput>(serde_json::json!({
                "kind": "mapUi",
                "sessionGeneration": lp.generation,
                "borders": true,
                "tradeRoutes": true,
                "workers": true,
                "cityPanel": null,
                "buildMode": mode,
            }))
            .expect("map ui")
        };

        let open = build_mode(&lp, serde_json::json!({ "kind": "open" }));
        lp.input(&open);
        taken(&sent);
        lp.command(EngineCommand::SelectUnit { unit_id: id });
        assert!(selected(&lp), "the unit is selected with the panel open");
        lp.cursor_on(near);
        assert_eq!(
            taken(&sent),
            [MapCursor::Move],
            "an open panel with nothing chosen places nothing"
        );

        let city = build_mode(&lp, serde_json::json!({ "kind": "city" }));
        lp.input(&city);
        lp.input(&WindowInput::MouseMove { x: 640.0, y: 400.0 });
        assert!(selected(&lp), "choosing a city keeps the selection");
        assert_eq!(
            taken(&sent),
            [MapCursor::Default],
            "a city is placed under the pointer"
        );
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
        // The web remembers a key pressed in the battle (`camera.ts:222`) until
        // its `keyup` (`:223`), so it is released here before the next part.
        route_cmd(
            &mut state,
            &mut rig,
            LoopCmd::Input(WindowInput::KeyUp {
                key: "ArrowLeft".into(),
            }),
            true,
        );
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

    /// The window loop over a scene with mountains, hills and a shore
    /// (`test_relief_and_shore`), rendering into a window frame.
    struct LodLoop {
        lp: SelectionLoop,
        ctx: GpuContext,
        out: WindowFrame,
        map: civ_client::MapStatic,
        dto: civ_view_model::RenderLayersDto,
        painted: Vec<civ_view_model::HexCoord>,
    }

    impl LodLoop {
        fn new() -> Option<Self> {
            let ctx = match GpuContext::new_headless() {
                Ok(ctx) => ctx,
                Err(err) => {
                    crate::gpu3d::test_gpu::no_adapter("gpu3d lod window", &err);
                    return None;
                }
            };
            let mut lp = SelectionLoop::new();
            let scene = test_scene_mut(&mut lp.world);
            let (map, dto, painted) = scene.test_relief_and_shore();
            let map = scene.test_show(&map, &dto);
            let format = wgpu::TextureFormat::Rgba8Unorm;
            let out = WindowFrame::new(&ctx.device, format, TEST_WINDOW_USAGES);
            let mut w = Self {
                lp,
                ctx,
                out,
                map,
                dto,
                painted,
            };
            w.recompose();
            w.render();
            // Start close: the camera of a loaded session is over the whole
            // map.
            let at = w.painted[0];
            w.lp.rig.apply(&WindowInput::FocusHex {
                q: at.q,
                r: at.r,
                dist: None,
            });
            for _ in 0..200 {
                if w.level() == 0 {
                    break;
                }
                w.wheel(-120.0);
            }
            Some(w)
        }

        /// The list of a new state (`World::reload`, without the engine,
        /// which knows no mountains).
        fn recompose(&mut self) {
            let world = &mut self.lp.world;
            let scene = world.scene.as_ref().expect("scene");
            world.objects = scene.object_batches(&world.zoom).expect("objects");
            world.draw = WorldDrawList::build(scene, &world.objects).expect("draw");
        }

        fn render(&mut self) {
            self.lp
                .world
                .render(&self.ctx, (192, 108), &mut self.out, &self.lp.rig)
                .expect("render");
        }

        /// One frame of the window loop after `input`.
        fn step(&mut self, input: WindowInput) {
            let lp = &mut self.lp;
            route_cmd(&mut lp.state, &mut lp.rig, LoopCmd::Input(input), false);
            tick_camera(&mut lp.state, &mut lp.rig, 1.0 / 60.0, true);
            self.render();
        }

        fn wheel(&mut self, delta_y: f64) {
            let (x, y) = (640.0, 400.0);
            self.step(WindowInput::Wheel { x, y, delta_y });
        }

        fn level(&self) -> u8 {
            use civ_renderer::core::zoom_lod::{normalized_zoom_t, resolve_zoom_lod_level};
            let dist = self.lp.rig.focus_state().expect("focus").dist;
            let (min, max) = self.lp.rig.controller().expect("camera").dist_limits();
            resolve_zoom_lod_level(normalized_zoom_t(dist, min, max)).as_u8()
        }

        fn drawn(&self) -> &[SharedBatch] {
            &self.lp.world.draw.batches
        }

        /// The drawn batches labelled `prefix…`.
        fn of(&self, prefix: &str) -> Vec<SharedBatch> {
            let hit = |b: &&SharedBatch| b.label.starts_with(prefix);
            self.drawn().iter().filter(hit).cloned().collect()
        }

        /// Colours of the drawn (non-zero matrix) instances of the batches
        /// `prefix…` on `hex`.
        fn on(&self, prefix: &str, hex: civ_view_model::HexCoord) -> Vec<f32> {
            use civ_renderer::pick::hex::{axial_to_world, HEX_R};
            let (x, z) = axial_to_world(HexCoord::new(hex.q, hex.r), HEX_R);
            self.of(prefix)
                .iter()
                .flat_map(|b| b.matrices.iter().zip(&b.colors))
                .filter(|(m, _)| m[0] != 0.0 || m[2] != 0.0 || m[5] != 0.0)
                .filter(|(m, _)| (f64::from(m[12]) - x).hypot(f64::from(m[14]) - z) < 0.5 * HEX_R)
                .map(|(_, c)| c[0])
                .collect()
        }

        /// The web rule of `applyZoomLodDecor`: `styledDecor` on levels 0
        /// and 1 alone; returns the level of the frame.
        fn check_level(&self) -> u8 {
            let level = self.level();
            let styled = level < 2;
            for part in ["solid:gora", "solid:wzgorze", "coast:"] {
                assert_eq!(!self.of(part).is_empty(), styled, "level {level}: {part}");
            }
            assert!(!self.of("prism:").is_empty(), "level {level}: prisms");
            assert!(test_draw_is_fresh(&self.lp.world), "level {level}: stale");
            level
        }
    }

    fn list_builds() -> u64 {
        LIST_BUILDS.with(std::cell::Cell::get)
    }

    /// R-CLAUDE-R3D-D2-LOD-OKNO-BRYLY-20261230: through the window loop
    /// (wheel, camera, `World::render`) the list the window draws holds the
    /// mountain / hill solids and the shore on zoom levels 0 and 1 alone,
    /// like the web (`scene.ts:3373-3396`); they come back on the way in, as
    /// the very batches, under the fog of war of then; standing, panning and
    /// zooming inside one level build no list.
    #[test]
    fn window_loop_drops_solids_and_shore_from_level_2_like_the_web() {
        use civ_view_model::FogState;
        let Some(mut w) = LodLoop::new() else {
            return;
        };
        assert_eq!(w.check_level(), 0, "start");
        let near = w.drawn().to_vec();
        let near_prisms = w.of("prism:");
        for hex in &w.painted {
            let relief = !w.on("solid:", *hex).is_empty();
            let i = w
                .map
                .map()
                .hexes
                .iter()
                .position(|h| h.coord == *hex)
                .expect("hex");
            let terrain = w.map.map().hexes[i].teren_bazowy;
            let has = matches!(
                terrain,
                civ_view_model::Terrain::Gory | civ_view_model::Terrain::Wzgorza
            );
            assert_eq!(relief, has, "{hex:?} {terrain:?}");
        }

        // Zoom out to the limit: every level, one new list per level.
        let mut seen = vec![0];
        let mut dist = 0.0;
        for _ in 0..200 {
            let before = (w.level(), list_builds(), w.drawn().to_vec());
            w.wheel(120.0);
            let level = w.check_level();
            if level == before.0 {
                assert_eq!(list_builds(), before.1, "zoom inside level {level}");
                assert_eq!(w.drawn().len(), before.2.len());
            } else {
                assert_eq!(level, before.0 + 1);
                assert_eq!(list_builds(), before.1 + 1, "one build at {level}");
                seen.push(level);
            }
            let now = w.lp.rig.focus_state().expect("focus").dist;
            if now == dist {
                break;
            }
            dist = now;
        }
        assert_eq!(seen, [0, 1, 2, 3, 4], "every level");
        // The hex without its solid is the prism of the near frame.
        let far_prisms = w.of("prism:");
        assert_eq!(far_prisms.len(), near_prisms.len());
        let kept = far_prisms.iter().zip(&near_prisms);
        assert!(kept.into_iter().all(|(a, b)| Arc::ptr_eq(a, b)));

        // Standing and panning far out: no list is built.
        let builds = list_builds();
        for _ in 0..3 {
            w.render();
        }
        for key in ["ArrowLeft", "ArrowUp"] {
            w.step(WindowInput::KeyDown { key: key.into() });
            w.step(WindowInput::KeyUp { key: key.into() });
        }
        assert_eq!(list_builds(), builds, "standing / panning");

        // Back in: the solids and the shore return as the very batches.
        for _ in 0..200 {
            if w.level() == 0 {
                break;
            }
            w.wheel(-120.0);
            w.check_level();
        }
        assert_eq!(w.level(), 0);
        for b in &near {
            if ["solid:", "coast:", "prism:"]
                .iter()
                .any(|p| b.label.starts_with(p))
            {
                let same = w.drawn().iter().any(|a| Arc::ptr_eq(a, b));
                assert!(same, "{} built again", b.label);
            }
        }

        // The fog changes while far out, then while near: the layers come
        // back under the new fog.
        let solid_hexes: Vec<_> = w
            .painted
            .iter()
            .copied()
            .filter(|h| !w.on("solid:", *h).is_empty())
            .collect();
        assert!(solid_hexes.len() >= 3, "{solid_hexes:?}");
        let [seen_hex, gone_hex, lit_hex] = [solid_hexes[0], solid_hexes[1], solid_hexes[2]];
        #[allow(clippy::cast_possible_truncation)]
        let dim = civ_renderer::terrain::FOG_EXPLORED_BRIGHTNESS as f32;
        for far_first in [true, false] {
            if far_first {
                while w.level() < 4 {
                    w.wheel(120.0);
                }
            }
            for (i, h) in w.map.map().hexes.iter().enumerate() {
                let (explored, unknown) = if far_first {
                    (h.coord == seen_hex, h.coord == gone_hex)
                } else {
                    (h.coord == gone_hex, h.coord == seen_hex)
                };
                w.dto.fog.state[i] = if explored {
                    FogState::Explored
                } else if unknown {
                    FogState::Unexplored
                } else {
                    FogState::Visible
                };
            }
            let (map, dto) = (&w.map, &w.dto);
            test_scene_mut(&mut w.lp.world).test_apply(map, dto);
            w.recompose();
            w.render();
            w.check_level();
            if !far_first {
                while w.level() < 4 {
                    w.wheel(120.0);
                    w.check_level();
                }
            }
            assert!(!w.on("prism:", lit_hex).is_empty(), "prism of a lit hex");
            while w.level() > 0 {
                w.wheel(-120.0);
                w.check_level();
            }
            let (explored, unknown) = if far_first {
                (seen_hex, gone_hex)
            } else {
                (gone_hex, seen_hex)
            };
            assert_eq!(w.on("solid:", lit_hex), [1.0], "visible");
            assert_eq!(w.on("solid:", explored), [dim], "explored");
            assert!(w.on("solid:", unknown).is_empty(), "unknown");
        }
    }

    /// Engine with a fresh default (168x120) session after `FoundFirstCity`.
    fn engine_after_first_city() -> (SharedEngine, u64) {
        use crate::bridge::{BridgeRequest, EngineCommand};
        let engine: SharedEngine =
            Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
        let generation = {
            let mut e = engine.lock().expect("engine lock");
            let generation = e
                .handle(BridgeRequest::new(
                    "gpu3d-perf",
                    EngineCommand::CreateSession {
                        params: Default::default(),
                    },
                ))
                .expect("CreateSession")
                .response
                .session_generation
                .expect("generation");
            e.handle(BridgeRequest::new(
                "gpu3d-perf",
                EngineCommand::FoundFirstCity { position: None },
            ))
            .expect("FoundFirstCity");
            generation
        };
        (engine, generation)
    }

    /// Batches of the deposit overlays (`hex.nakladka`: clay, horses) in `batches`:
    /// at most one (merged) batch per overlay hex of the frame.
    fn overlay_deposit_batches(scene: &SessionScene, batches: &[SharedBatch]) -> usize {
        use civ_view_model::Nakladka;
        let width = scene.map_size().0 as usize;
        let frame = scene.last_frame().expect("frame");
        let overlays: std::collections::HashSet<String> = frame
            .hex_state
            .iter()
            .enumerate()
            .filter(|(_, d)| !matches!(d.nakladka, Nakladka::Brak | Nakladka::Las))
            .map(|(i, _)| format!("deposit:{},{}", i % width, i / width))
            .collect();
        let mut seen = std::collections::HashSet::new();
        let mut count = 0;
        for b in batches {
            let hex = b.label.split('#').next().unwrap_or_default();
            if overlays.contains(hex) {
                assert!(seen.insert(hex.to_owned()), "{hex}: more than one batch");
                count += 1;
            }
        }
        count
    }

    /// R-CLAUDE-R3D-WYDAJNOSC-DUZA-MAPA-20261222: the window draw list of a
    /// 168x120 session after `FoundFirstCity` (regression bound on batches /
    /// draw calls: 538 at the time of the change; the deposit overlays added by
    /// R-CLAUDE-D4-ZLOZA-NAKLADKA-STAN-20261231 are counted apart, one batch
    /// per hex), and the cached GPU path
    /// gives the frame of the uncached one while re-uploading only the
    /// per-frame billboards.
    #[test]
    fn large_map_draw_list_is_cached_and_frames_match() {
        let (engine, generation) = engine_after_first_city();
        let scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        assert_eq!(scene.map_size(), (168, 120));
        let (w, h) = (320_u32, 200_u32);
        let camera = world_camera(scene.map_size(), w, h);
        let objects = scene
            .object_batches(&initial_zoom_flags())
            .expect("objects");
        let mut draw = WorldDrawList::build(&scene, &objects).expect("draw");
        let total = draw.batches.len();
        let (batches, draws, _) = perf_counts(&draw.batches);
        let overlays = overlay_deposit_batches(&scene, &draw.batches);
        eprintln!("168x120 draw list: {batches} batches, of them {overlays} deposit overlays");
        assert!(overlays > 0, "the start area has deposit overlays");
        assert!(
            (400..=600).contains(&(batches - overlays)) && draws <= batches,
            "168x120 draw list: {batches} batches ({overlays} deposit overlays), {draws} draw calls"
        );
        assert!(draw.batches[draw.frame_slot..]
            .iter()
            .all(|b| b.label.starts_with(SKY_LABEL)));
        let mut scene_mut = scene;
        let billboards = scene_extra(&mut scene_mut, &camera, w, h);
        let n_extra = billboards.len();
        draw.with_frame(billboards.clone(), |b| assert_eq!(b.len(), total + n_extra));
        assert_eq!(draw.batches.len(), total, "billboards taken out again");

        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d large map cache", &err);
                return;
            }
        };
        let effects = scene_mut.frame_effects().expect("fx");
        let lights = SceneLights::web_roblox();
        let legacy = {
            let mut objs = objects.clone();
            objs.extend(billboards.clone());
            scene_mut
                .render(&ctx, w, h, &objs, &camera)
                .expect("legacy render")
        };
        let mut cache = GpuFrameCache::new();
        for frame in 0..2 {
            let clear = draw.clear;
            let texture = draw
                .with_frame(billboards.clone(), |b| {
                    render_batches_persistent_target(
                        &ctx, w, h, b, &camera, &lights, clear, &effects, &mut cache,
                    )
                })
                .expect("cached render");
            let image = read_texture_rgba8(&ctx, &texture, w, h).expect("readback");
            assert!(
                image.data == legacy.data,
                "frame {frame}: cached == uncached"
            );
            let stats = cache.stats();
            assert_eq!(stats.draws, draws + perf_counts(&billboards).1);
            if frame == 1 {
                assert_eq!(stats.uploads, 0, "unchanged frame uploads nothing");
            }
        }
    }

    fn scene_extra(
        scene: &mut SessionScene,
        camera: &civ_renderer::pick::camera::PickCamera,
        w: u32,
        h: u32,
    ) -> Vec<SharedBatch> {
        let mut v = scene.label_batches(camera, w, h).expect("labels");
        v.extend(scene.city_alert_batches(camera, w, h).expect("alerts"));
        v
    }

    /// The window list of a crowded map as `World` keeps it, and what the
    /// list had before the last event.
    struct ListWindow {
        frames: crate::gpu3d::scene::DenseFrames,
        zoom: ZoomLodFlags,
        draw: WorldDrawList,
        units: std::ops::Range<usize>,
        /// Billboards of the last frame.
        extra: Vec<SharedBatch>,
    }

    impl ListWindow {
        fn new() -> Self {
            let mut w = Self {
                frames: crate::gpu3d::scene::DenseFrames::new(60, 6, 12),
                zoom: initial_zoom_flags(),
                draw: WorldDrawList::default(),
                units: 0..0,
                extra: Vec::new(),
            };
            w.frames.add_wonders_and_alerts();
            w.compose();
            w
        }

        /// `World::reload` / `set_hover` / `set_zoom_lod`.
        fn compose(&mut self) {
            self.frames.scene.set_zoom_flags(&self.zoom);
            let scene = &self.frames.scene;
            let (objects, units) = scene.object_batches_with_units(&self.zoom).expect("list");
            self.draw = WorldDrawList::build(scene, &objects).expect("draw");
            self.units = units;
        }

        /// A glide frame that moves token number `i`; its id.
        fn glide(&mut self, i: usize) -> String {
            let id = self.frames.dto.units[i].id.to_string();
            let tokens = self.frames.scene.units_mut().expect("units");
            tokens.set_token_world_position(&id, 3.0, 1.0, 2.0);
            let part = self.frames.scene.unit_object_batches().expect("units");
            self.draw.splice_objects(self.units.clone(), &part);
            self.units.end = self.units.start + part.len();
            let signs = self.frames.scene.sign_batches().expect("signs");
            self.draw.set_signs(&signs);
            id
        }

        /// The billboards of `World::render` for a camera moved by `dx`.
        fn frame(&mut self, dx: f64) {
            let (w, h) = (320, 200);
            let mut camera = world_camera((168, 120), w, h);
            camera.target_x += dx;
            let scene = &mut self.frames.scene;
            self.extra = scene.label_batches(&camera, w, h).expect("labels");
            let alerts = scene.city_alert_batches(&camera, w, h).expect("alerts");
            self.extra.extend(alerts);
            let route = scene.route_label_batches(&camera, w, h).expect("route");
            self.extra.extend(route);
        }

        /// Checks the list after `event` and returns the labels of the
        /// batches made for it: the list equals the plain exports, and a batch
        /// equal to one of `before` IS that batch.
        fn new_batches(&self, before: &[SharedBatch], event: &str) -> Vec<String> {
            let (_, exported) = self.frames.scene.exported_batches(&self.zoom);
            assert!(self.draw.batches == exported, "{event}: list == exports");
            let mut made = Vec::new();
            for b in &self.draw.batches {
                if before.iter().any(|a| Arc::ptr_eq(a, b)) {
                    continue;
                }
                assert!(!before.contains(b), "{event}: {} copied", b.label);
                made.push(b.label.clone());
            }
            made
        }
    }

    /// Criteria 1 and 3 of R-CLAUDE-R3D-D1-OKNO-LISTA-PARTII-20261224: after
    /// a state change, a hover, a zoom level and a glide frame the list holds
    /// the very batches it had, except the changed ones, and equals the list
    /// made by the plain exports.
    #[test]
    fn window_list_shares_every_batch_that_did_not_change() {
        use civ_view_model::FogState;
        let mut w = ListWindow::new();
        let first = w.draw.batches.clone();
        for part in [
            "backdrop:",
            "prism:",
            "solid:",
            "river:",
            "las:",
            "improvement:",
            "wonder:piramidy@",
            "wonder:stonehenge@",
            "territory:",
            "culture-range:",
            "trade-route@",
            "unit:",
            "selection",
            "highlight",
            "route#",
            "plate:",
            "city:",
            "outline:",
            SKY_LABEL,
        ] {
            let has = first.iter().any(|b| b.label.starts_with(part));
            assert!(has, "{part} in the list");
        }
        let of = |made: &[String], parts: &[&str]| {
            assert!(!made.is_empty(), "{parts:?} changed");
            for l in made {
                assert!(parts.iter().any(|p| l.starts_with(p)), "{l}: {parts:?}");
            }
        };

        w.frames.show();
        w.compose();
        let made = w.new_batches(&first, "equal frame");
        assert!(made.is_empty(), "equal frame: {made:?}");

        w.frames.route_to(20);
        w.frames.show();
        w.compose();
        of(&w.new_batches(&first, "hover"), &["route#"]);

        let before = w.draw.batches.clone();
        for t in [0.3, 0.5, 0.7, 0.95, 0.0] {
            w.zoom = zoom_flags_at(t, 0.0, 1.0);
            w.compose();
            let made = w.new_batches(&before, "zoom level");
            assert!(made.is_empty(), "zoom level {t}: {made:?}");
        }

        let at = w.frames.land[9];
        w.frames.improve(9, "farma");
        w.frames.show();
        w.compose();
        let hex = format!("{},{}#", at.q, at.r);
        let one = format!("improvement:{hex}");
        of(&w.new_batches(&before, "improvement"), &[&one]);

        // One wonder falls into ruin: the other one stays as it is.
        let before = w.draw.batches.clone();
        w.frames.dto.wonders[1].ruin = true;
        w.frames.show();
        w.compose();
        of(&w.new_batches(&before, "wonder"), &["wonder:stonehenge@"]);

        // The last trade route gets another end: the other 39 stay.
        let before = w.draw.batches.clone();
        let to = w.frames.land[250];
        let routes = &mut w.frames.dto.overlays.trade_routes;
        routes.last_mut().expect("route").to = to;
        w.frames.show();
        w.compose();
        let made = w.new_batches(&before, "trade route");
        of(&made, &["trade-route@"]);
        assert_eq!(made.len(), 1, "one route: {made:?}");

        // One hex in the fog: only batches with an instance on it (and the
        // ocean backdrop, which hides while any hex is unknown).
        let before = w.draw.batches.clone();
        for state in [FogState::Explored, FogState::Unexplored, FogState::Visible] {
            let last = w.draw.batches.clone();
            w.frames.fog(2000, state);
            w.frames.show();
            w.compose();
            let made = w.new_batches(&last, "fog");
            let hex = w.frames.land[2000];
            let deposit = format!("deposit:{},{}#", hex.q, hex.r);
            // `coast:` and `djungla:`: hex 2000 of the generated session map is a jungle on a shore.
            let parts = [
                "prism:",
                "backdrop:",
                "las:",
                "solid:",
                "river:",
                "coast:",
                "djungla:",
                &deposit,
            ];
            of(&made, &parts);
            assert!(made.len() < last.len() / 10, "{state:?}: {made:?}");
        }
        assert!(w.draw.batches == before, "the fog is gone again");

        // A glide frame moves one token.
        let before = w.draw.batches.clone();
        let id = w.glide(3);
        let own = [
            format!("unit:{id}#"),
            format!("plate:{id}/"),
            format!("owner:{id}/"),
        ];
        let own = own.each_ref().map(String::as_str);
        of(&w.new_batches(&before, "glide"), &own);
    }

    /// A window loop over a session frame whose units carry every sign
    /// (`test_sign_frame`).
    struct SignWindow {
        lp: SelectionLoop,
        map: civ_client::MapStatic,
        dto: civ_view_model::RenderLayersDto,
    }

    /// Sign kinds of the web and the label prefixes of the list.
    const SIGN_KINDS: [&str; 6] = [
        "stars",
        "commander",
        "barracks",
        "forge",
        "owner",
        "general",
    ];

    impl SignWindow {
        fn new() -> Self {
            let mut lp = SelectionLoop::new();
            let scene = test_scene_mut(&mut lp.world);
            let (map, dto) = scene.test_sign_frame();
            let map = scene.test_show(&map, &dto);
            let mut w = Self { lp, map, dto };
            w.recompose();
            w.camera(10.0);
            w
        }

        /// The list of a new state (`World::reload`, without the engine).
        fn recompose(&mut self) {
            let world = &mut self.lp.world;
            let scene = world.scene.as_ref().expect("scene");
            world.objects = scene.object_batches(&world.zoom).expect("objects");
            world.draw = WorldDrawList::build(scene, &world.objects).expect("draw");
        }

        /// A new frame of `self.dto`.
        fn apply(&mut self) {
            let (map, dto) = (&self.map, &self.dto);
            test_scene_mut(&mut self.lp.world).test_apply(map, dto);
            self.recompose();
        }

        /// Looks at the unit 9301 from `dist`, as a frame of the loop does.
        fn camera(&mut self, dist: f64) {
            let hex = self.hex(9301);
            self.lp.rig.apply(&WindowInput::FocusHex {
                q: hex.q,
                r: hex.r,
                dist: Some(dist),
            });
            self.lp.world.set_zoom_lod(&self.lp.rig).expect("lod");
        }

        fn hex(&self, id: u64) -> civ_view_model::HexCoord {
            let unit = self.dto.units.iter().find(|u| u.id.get() == id);
            unit.expect("unit").hex
        }

        fn scene(&self) -> &SessionScene {
            test_scene(&self.lp.world)
        }

        fn drawn(&self) -> &[SharedBatch] {
            &self.lp.world.draw.batches
        }

        /// The drawn batches of the sign `kind` of unit `id`.
        fn sign(&self, kind: &str, id: u64) -> Vec<SharedBatch> {
            let (a, b) = (format!("{kind}:{id}/"), format!("{kind}:{id}#"));
            let hit = |x: &&SharedBatch| x.label.starts_with(&a) || x.label.starts_with(&b);
            self.drawn().iter().filter(hit).cloned().collect()
        }

        /// Batches per [`SIGN_KINDS`] of unit `id`.
        fn signs_of(&self, id: u64) -> [usize; 6] {
            SIGN_KINDS.map(|k| self.sign(k, id).len())
        }

        /// Every sign batch of the drawn list.
        fn all_signs(&self) -> Vec<SharedBatch> {
            let hit = |b: &&SharedBatch| super::super::sign_list::is_sign(b);
            self.drawn().iter().filter(hit).cloned().collect()
        }

        /// The drawn list equals the plain exports of the renderer.
        fn assert_list_is_exported(&self, event: &str) {
            let (_, world) = self.scene().exported_batches(&self.lp.world.zoom);
            assert!(self.drawn() == world, "{event}: list == exports");
        }

        /// Translation of the first instance of the first batch.
        fn at(batches: &[SharedBatch]) -> [f64; 3] {
            let m = batches.first().expect("a batch").matrices[0];
            [12, 13, 14].map(|i| f64::from(m[i]))
        }
    }

    /// R-CLAUDE-R3D-D2-ZNACZKI-ZETONU-20261231: the draw list of the window
    /// holds every sign the web hangs on a token (`units.ts:6204-6237`): two
    /// meshes per veteran star, the commander star, one quad per badge and
    /// for the owner medallion, the 7-hex band of a general. A unit outside
    /// `visibleIds` or outside the frame (fog of war) has none.
    #[test]
    fn window_list_draws_every_token_sign_and_none_of_a_hidden_unit() {
        let mut w = SignWindow::new();
        // [stars, commander, barracks, forge, owner, general]
        assert_eq!(
            w.signs_of(9301),
            [6, 0, 1, 1, 1, 0],
            "3 stars, levels 3 / 1"
        );
        assert_eq!(w.signs_of(9302), [2, 2, 0, 0, 1, 1], "1 star, commander");
        assert_eq!(w.signs_of(9303), [0, 0, 0, 0, 1, 0], "no level");
        assert_eq!(w.signs_of(9304), [4, 0, 0, 0, 1, 0], "foreign owner");
        assert_eq!(w.signs_of(9305), [0; 6], "not in visibleIds");
        w.assert_list_is_exported("first frame");

        // The general leaves the frame (fog of war): all its signs go, the
        // others stay the very batches.
        let kept = w.sign("stars", 9301);
        let gone = civ_view_model::UnitId::try_new(9302).expect("id");
        w.dto.units.retain(|u| u.id != gone);
        w.dto.stacks.visible_ids.retain(|&id| id != gone);
        w.apply();
        assert_eq!(w.signs_of(9302), [0; 6], "gone with the unit");
        assert!(!w.drawn().iter().any(|b| b.label.starts_with("general:")));
        let now = w.sign("stars", 9301);
        assert!(kept.iter().zip(&now).all(|(a, b)| Arc::ptr_eq(a, b)));
        w.assert_list_is_exported("unit gone");

        // Still in the frame, but hidden under the stack.
        let hidden = civ_view_model::UnitId::try_new(9301).expect("id");
        w.dto.stacks.visible_ids.retain(|&id| id != hidden);
        w.apply();
        assert_eq!(w.signs_of(9301), [0; 6], "hidden under its stack");
        w.assert_list_is_exported("hidden");
    }

    /// A glide frame of `World::tick_move` carries the signs and the band
    /// along with their unit; the signs of the standing units stay.
    #[test]
    fn window_signs_follow_the_march_of_their_unit() {
        use super::super::move_anim::DetectedMove;
        let mut w = SignWindow::new();
        let from = w.hex(9302);
        let taken: std::collections::HashSet<_> = w.dto.units.iter().map(|u| u.hex).collect();
        let near = [(1, 0), (0, 1), (-1, 1), (-1, 0), (0, -1), (1, -1)];
        let to = near
            .iter()
            .map(|&(q, r)| civ_view_model::HexCoord {
                q: from.q + q,
                r: from.r + r,
            })
            .find(|h| !taken.contains(h))
            .expect("free neighbour");
        let before = w.all_signs();
        let token = |w: &SignWindow| {
            let t = w.scene().units().expect("units").token("9302");
            let (x, y, z) = t.expect("token").position();
            [x, y, z]
        };
        let start = token(&w);
        let at = ["stars", "commander", "owner"].map(|k| SignWindow::at(&w.sign(k, 9302)));
        let band = w.sign("general", 9302)[0].clone();
        let mv = DetectedMove {
            id: "9302".to_owned(),
            stack: vec!["9302".to_owned()],
            from: HexCoord::new(from.q, from.r),
            path: vec![HexCoord::new(to.q, to.r)],
        };
        let units = test_scene_mut(&mut w.lp.world).units_mut().expect("units");
        w.lp.world.move_anim = Some(ActiveMove::start(units, &mv, 0.0));
        test_scene_mut(&mut w.lp.world).set_gliding(true);

        let mut frames = 0;
        for step in 1..=200 {
            let moving = w.lp.world.tick_move(f64::from(step) * 0.02).expect("tick");
            if !moving {
                break;
            }
            frames += 1;
            w.assert_list_is_exported("glide");
            let d: Vec<f64> = token(&w).iter().zip(start).map(|(a, b)| a - b).collect();
            for (k, was) in ["stars", "commander", "owner"].into_iter().zip(at) {
                let now = SignWindow::at(&w.sign(k, 9302));
                for i in 0..3 {
                    assert!(
                        (now[i] - was[i] - d[i]).abs() < 1e-5,
                        "{k} follows axis {i}"
                    );
                }
            }
            // The band follows the ground position (x, z); its height stays.
            let ring = w.sign("general", 9302);
            let m = ring[0].matrices[0];
            let was = band.matrices[0];
            for (i, axis) in [(12, 0), (14, 2)] {
                assert!((f64::from(m[i] - was[i]) - d[axis]).abs() < 1e-5, "band");
            }
            for b in w.all_signs() {
                let own = b.label.contains(":9302");
                let same = before.iter().any(|a| Arc::ptr_eq(a, &b));
                assert_eq!(same, !own, "{} after a glide frame", b.label);
            }
        }
        assert!(frames > 3, "the march takes several frames: {frames}");
        let d: Vec<f64> = token(&w).iter().zip(start).map(|(a, b)| a - b).collect();
        assert!(d[0].hypot(d[2]) > 1.0, "the unit moved: {d:?}");
    }

    /// The camera standing builds nothing; far out the web hides the stars
    /// (`applySmallPartLod`) and widens the band (`applyGeneralRingLod`), the
    /// badges and the medallion stay; a step within a zoom level builds no
    /// list.
    #[test]
    fn window_signs_follow_the_camera_lod_without_rebuilding() {
        let mut w = SignWindow::new();
        let width = |w: &SignWindow| {
            let ring = w.sign("general", 9302);
            let xs: Vec<f32> = ring[0].positions.iter().step_by(3).copied().collect();
            let max = xs.iter().copied().fold(f32::MIN, f32::max);
            let zs = ring[0].positions.iter().skip(2).step_by(3).copied();
            (max, zs.fold(f32::MIN, f32::max))
        };
        let near_width = width(&w);
        let exports = w.scene().sign_exports();
        let drawn = w.drawn().to_vec();
        let builds = list_builds();
        for _ in 0..5 {
            w.camera(10.0);
        }
        assert_eq!(w.scene().sign_exports(), exports, "standing camera");
        assert_eq!(list_builds(), builds, "standing camera");
        assert!(drawn.iter().zip(w.drawn()).all(|(a, b)| Arc::ptr_eq(a, b)));
        assert_eq!(drawn.len(), w.drawn().len());

        // Zoom out in small steps, every step checked against the exports.
        let (mut inside_level, mut dist) = (false, 10.0);
        let mut stars_at_far = true;
        for _ in 0..80 {
            let (zoom, builds) = (w.lp.world.zoom, list_builds());
            let stars = w.sign("stars", 9301).len();
            dist *= 1.06;
            w.camera(dist);
            w.assert_list_is_exported("zoom out");
            stars_at_far = !w.sign("stars", 9301).is_empty();
            if w.lp.world.zoom == zoom {
                assert_eq!(list_builds(), builds, "no list inside a level");
                inside_level |= stars != w.sign("stars", 9301).len();
            }
        }
        assert!(!stars_at_far, "stars gone far out");
        assert!(inside_level, "the stars went inside one zoom level");
        assert_eq!(
            w.signs_of(9301),
            [0, 0, 1, 1, 1, 0],
            "badges and medallion stay"
        );
        assert_eq!(w.signs_of(9302), [0, 0, 0, 0, 1, 1], "band stays");
        let far_width = width(&w);
        assert!(
            far_width.0 > near_width.0 && far_width.1 > near_width.1,
            "band wider far out: {near_width:?} -> {far_width:?}"
        );
        w.camera(10.0);
        assert_eq!(w.signs_of(9301), [6, 0, 1, 1, 1, 0], "back near");
        w.assert_list_is_exported("back near");
    }

    /// Criterion 1 for the billboards: a frame with a still camera draws the
    /// batches of the last one; a moving camera makes the quads again, with
    /// the textures of the last frame, and keeps the siege models; another
    /// siege keeps them too.
    #[test]
    fn window_billboards_share_batches_and_textures() {
        let mut w = ListWindow::new();
        w.frame(0.0);
        let first = std::mem::take(&mut w.extra);
        for part in ["badge:", "worker:", "route-turn#", "revolt:", "siege:"] {
            let has = first.iter().any(|b| b.label.starts_with(part));
            assert!(has, "{part} in the frame");
        }
        w.frame(0.0);
        assert_eq!(w.extra.len(), first.len());
        for (a, b) in first.iter().zip(&w.extra) {
            assert!(Arc::ptr_eq(a, b), "{} made again", b.label);
        }
        w.frame(1.0);
        assert_eq!(w.extra.len(), first.len());
        let mut models = Vec::new();
        for (a, b) in first.iter().zip(&w.extra) {
            match (&a.texture, &b.texture) {
                (Some(s), Some(t)) => {
                    assert!(!Arc::ptr_eq(a, b), "{} faces the camera", b.label);
                    assert!(Arc::ptr_eq(&s.rgba, &t.rgba), "{} copied", b.label);
                }
                _ => {
                    assert!(b.label.starts_with("siege:"), "{}: no canvas", b.label);
                    assert!(Arc::ptr_eq(a, b), "{} copied", b.label);
                    models.push(Arc::clone(b));
                }
            }
        }
        assert!(models.len() > 1, "disc, ring and camp of the siege");
        w.frames.besiege(4);
        w.frames.show();
        w.frame(1.0);
        assert!(w.extra.len() > first.len(), "the second siege is drawn");
        for m in &models {
            let kept = w.extra.iter().any(|b| Arc::ptr_eq(b, m));
            assert!(kept, "{} made again", m.label);
        }
        // The siege pulse of a frame makes the ring and the sprite again and
        // nothing else; the disc and the camps stay the batches they were.
        let pulsed = |w: &mut ListWindow, sec: f64| {
            let before = w.extra.clone();
            w.frames.scene.set_pulse_time(sec);
            w.frame(1.0);
            assert_eq!(w.extra.len(), before.len());
            let kept = |b: &&SharedBatch| before.iter().any(|a| Arc::ptr_eq(a, b));
            let made: Vec<_> = w.extra.iter().filter(|b| !kept(b)).cloned().collect();
            made
        };
        pulsed(&mut w, 1.4);
        let made = pulsed(&mut w, 1.5);
        let [mut rings, mut glyphs] = [0, 0];
        for b in &made {
            assert!(b.label.starts_with("siege:"), "{} made again", b.label);
            match b.render_order {
                82 => rings += 1,
                90 => glyphs += 1,
                _ => panic!("{} does not pulse", b.label),
            }
        }
        assert_eq!((rings, glyphs), (2, 2), "both sieges pulse");
        let still = |b: &&SharedBatch| b.label.starts_with("siege:") && b.texture.is_none();
        let still = w.extra.iter().filter(still).count() - rings;
        assert!(still > 2, "discs and camps: {still}");
        // Without a siege the clock changes nothing.
        w.frames.dto.sieges.clear();
        w.frames.show();
        w.frame(1.0);
        assert!(pulsed(&mut w, 1.6).is_empty(), "no siege, no new batch");
        // `with_frame` lends the list itself, not a copy of it.
        let total = w.draw.batches.len();
        let extra = w.extra.clone();
        w.draw.with_frame(extra, |list| {
            let shared = list.iter().filter(|b| Arc::strong_count(b) > 1).count();
            assert_eq!(shared, list.len(), "every batch has its cache behind it");
        });
        assert_eq!(w.draw.batches.len(), total);
    }

    /// Criterion 3: after a hover the GPU cache uploads the changed batches
    /// only and keeps the shadow map; a glide frame uploads the moved token.
    #[test]
    fn window_gpu_cache_uploads_only_changed_batches() {
        let mut w = ListWindow::new();
        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d list uploads", &err);
                return;
            }
        };
        let mut cache = GpuFrameCache::new();
        let mut render = |w: &mut ListWindow| {
            w.frame(0.0);
            let extra = std::mem::take(&mut w.extra);
            let effects = w.frames.scene.frame_effects().expect("fx");
            let camera = world_camera((168, 120), 160, 100);
            let clear = w.draw.clear;
            let lights = SceneLights::web_roblox();
            let drawn = w.draw.with_frame(extra, |list| {
                render_batches_persistent_target(
                    &ctx, 160, 100, list, &camera, &lights, clear, &effects, &mut cache,
                )
            });
            drawn.expect("render");
            cache.stats()
        };
        assert!(render(&mut w).uploads > 100, "first frame");
        w.frames.show();
        w.compose();
        let stats = render(&mut w);
        assert_eq!((stats.uploads, stats.shadow_redrawn), (0, false), "equal");
        let before = w.draw.batches.clone();
        w.frames.route_to(20);
        w.frames.show();
        w.compose();
        let made = w.new_batches(&before, "hover").len();
        let stats = render(&mut w);
        assert!(!stats.shadow_redrawn, "no caster changed");
        // The turn number of the route moved with it.
        assert!(
            stats.uploads <= made + 1 && stats.uploads > 0,
            "{} uploads for {made} new batches",
            stats.uploads
        );
        let before = w.draw.batches.clone();
        w.glide(3);
        let made = w.new_batches(&before, "glide").len();
        let uploads = render(&mut w).uploads;
        assert!(
            uploads <= made && uploads > 0,
            "glide: {uploads} uploads for {made} new batches"
        );
    }

    /// Cost of the window draw list on a crowded 168x120 map (no GPU): run
    /// with `cargo test --release --features gpu3d --lib window_list_cost --
    /// --ignored --nocapture`. One `name;median ms;list length` row per case.
    #[test]
    #[ignore = "measurement"]
    fn window_list_cost_168x120() {
        use crate::gpu3d::scene::DenseFrames;
        let mut w = DenseFrames::new(1200, 60, 400);
        let zoom = initial_zoom_flags();
        let far = zoom_flags_at(0.95, 0.0, 1.0);
        let camera = world_camera(w.scene.map_size(), 1280, 800);
        let build = |w: &DenseFrames, zoom: &ZoomLodFlags| {
            let (objects, units) = w.scene.object_batches_with_units(zoom).expect("objects");
            let draw = WorldDrawList::build(&w.scene, &objects).expect("draw");
            (objects, units, draw)
        };
        let mut rows: Vec<(&str, Vec<f64>, usize)> = Vec::new();
        let mut time = |name: &'static str, f: &mut dyn FnMut() -> usize| {
            let t = Instant::now();
            let n = f();
            let ms = t.elapsed().as_secs_f64() * 1e3;
            match rows.iter_mut().find(|r| r.0 == name) {
                Some(r) => r.1.push(ms),
                None => rows.push((name, vec![ms], n)),
            }
        };
        let (mut objects, mut units, mut draw) = build(&w, &zoom);
        let token = w.dto.units[3].id.to_string();
        for i in 0..15_usize {
            let kind = ["farma", "pastwisko"][i % 2];
            w.improve(9, kind);
            time("apply: improvement changed", &mut || {
                w.show();
                0
            });
            time("list: improvement changed", &mut || {
                (objects, units, draw) = build(&w, &zoom);
                draw.batches.len()
            });
            w.route_to(5 + i % 2);
            time("apply: hover", &mut || {
                w.show();
                0
            });
            time("list: hover", &mut || {
                (objects, units, draw) = build(&w, &zoom);
                draw.batches.len()
            });
            time("list: zoom level", &mut || {
                (objects, units, draw) = build(&w, &far);
                draw.batches.len()
            });
            (objects, units, draw) = build(&w, &zoom);
            let fog = [
                civ_view_model::FogState::Explored,
                civ_view_model::FogState::Visible,
            ][i % 2];
            w.fog(2000, fog);
            time("apply: fog of one hex", &mut || {
                w.show();
                0
            });
            time("list: fog of one hex", &mut || {
                (objects, units, draw) = build(&w, &zoom);
                draw.batches.len()
            });
            #[allow(clippy::cast_precision_loss)]
            let x = i as f64 * 0.1;
            let tokens = w.scene.units_mut().expect("units");
            tokens.set_token_world_position(&token, x, 1.0, 2.0);
            time("list: glide frame", &mut || {
                let part = w.scene.unit_object_batches().expect("units");
                draw.splice_objects(units.clone(), &part);
                let new = units.start..units.start + part.len();
                objects.splice(units.clone(), part);
                units = new;
                draw.batches.len()
            });
            // The camera of the measured frame stood in the frame before it.
            w.scene.label_batches(&camera, 1280, 800).expect("labels");
            w.scene
                .route_label_batches(&camera, 1280, 800)
                .expect("route");
            time("frame: 400 icons, still camera", &mut || {
                let mut extra = w.scene.label_batches(&camera, 1280, 800).expect("labels");
                extra.extend(
                    w.scene
                        .city_alert_batches(&camera, 1280, 800)
                        .expect("alerts"),
                );
                extra.extend(
                    w.scene
                        .route_label_batches(&camera, 1280, 800)
                        .expect("route"),
                );
                draw.with_frame(extra, |b| b.len())
            });
            let mut moved = camera;
            moved.target_x += x + 0.05;
            time("frame: 400 icons, moving camera", &mut || {
                let mut extra = w.scene.label_batches(&moved, 1280, 800).expect("labels");
                extra.extend(
                    w.scene
                        .city_alert_batches(&moved, 1280, 800)
                        .expect("alerts"),
                );
                extra.extend(
                    w.scene
                        .route_label_batches(&moved, 1280, 800)
                        .expect("route"),
                );
                draw.with_frame(extra, |b| b.len())
            });
        }
        for (name, mut ms, n) in rows {
            ms.sort_by(f64::total_cmp);
            println!("LISTA;{name};{:.3};{n}", ms[ms.len() / 2]);
        }
    }

    /// Draw paths compared by [`perf_large_map_frame_times`].
    fn perf_paths() -> &'static [&'static str] {
        &["legacy", "cached"]
    }

    #[derive(Default)]
    struct PerfState {
        draw: Option<WorldDrawList>,
        cache: GpuFrameCache,
    }

    /// Batches, draw calls (non-empty batches) and triangles of a draw list.
    fn perf_counts(batches: &[SharedBatch]) -> (usize, usize, usize) {
        use civ_renderer::gpu::draw::BatchTopology;
        let drawn: Vec<&SharedBatch> = batches
            .iter()
            .filter(|b| !b.matrices.is_empty() && !b.indices.is_empty())
            .collect();
        let tris = drawn
            .iter()
            .filter(|b| b.topology == BatchTopology::Triangles)
            .map(|b| b.indices.len() / 3 * b.matrices.len())
            .sum();
        (batches.len(), drawn.len(), tris)
    }

    /// One frame on `path`: (target, CPU ms of the draw list, counts).
    #[allow(clippy::too_many_arguments)]
    fn perf_frame(
        path: &str,
        state: &mut PerfState,
        ctx: &GpuContext,
        scene: &SessionScene,
        objects: &[SharedBatch],
        base: usize,
        camera: &civ_renderer::pick::camera::PickCamera,
        w: u32,
        h: u32,
    ) -> (wgpu::Texture, f64, (usize, usize, usize)) {
        let t0 = Instant::now();
        if path == "cached" {
            // = `World::render`: the draw list is built once per scene / LOD.
            if state.draw.is_none() {
                state.draw = Some(WorldDrawList::build(scene, &objects[..base]).expect("draw"));
            }
            let draw = state.draw.as_mut().expect("draw");
            let effects = scene.frame_effects().expect("fx");
            let clear = draw.clear;
            let cache = &mut state.cache;
            let mut counts = (0, 0, 0);
            let mut t = 0.0;
            let texture = draw.with_frame(objects[base..].to_vec(), |batches| {
                t = t0.elapsed().as_secs_f64() * 1e3;
                counts = perf_counts(batches);
                render_batches_persistent_target(
                    ctx,
                    w,
                    h,
                    batches,
                    camera,
                    &SceneLights::web_roblox(),
                    clear,
                    &effects,
                    cache,
                )
                .expect("render")
            });
            return (texture, t, counts);
        }
        assert_eq!(path, "legacy");
        let (batches, clear) = scene.world_batches(objects).expect("world");
        let t = t0.elapsed().as_secs_f64() * 1e3;
        let counts = perf_counts(&batches);
        // = `SessionScene::render_texture` (one `world_batches` per frame).
        let texture = civ_renderer::gpu::draw::render_batches_with_target(
            ctx,
            w,
            h,
            &batches,
            camera,
            &civ_renderer::gpu::SceneLights::web_roblox(),
            clear,
            &scene.frame_effects().expect("fx"),
        )
        .expect("render");
        (texture, t, counts)
    }

    /// R-CLAUDE-R3D-WYDAJNOSC-DUZA-MAPA-20261222: frame time of the window
    /// path on a 168x120 session after `FoundFirstCity`, start and max-zoom
    /// frames, per quality preset (MSAA in `high`). Run with
    /// `--ignored --nocapture`; prints one table row per case.
    #[test]
    #[ignore = "measurement (llvmpipe), run on demand"]
    fn perf_large_map_frame_times() {
        use civ_renderer::camera::CameraController;
        use civ_renderer::core::map_style::QualityTier;
        use civ_renderer::pick::camera::far_clip_roblox;
        use civ_renderer::pick::hex::ClientRect;

        let (engine, generation) = engine_after_first_city();
        let mut ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d perf", &err);
                return;
            }
        };
        let mut scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        assert_eq!(scene.map_size(), (168, 120));
        let (w, h) = (1280_u32, 800_u32);
        let rect = ClientRect {
            left: 0.0,
            top: 0.0,
            width: f64::from(w),
            height: f64::from(h),
        };
        let start = CameraController::for_world_map(168, 120, rect);
        let mut far = CameraController::for_world_map(168, 120, rect);
        let (_, dmax) = far.dist_limits();
        let f = far.focus_state();
        far.focus_at(f.x, f.z, Some(dmax));
        let frames = 5_u32;
        println!("| kadr | preset | sciezka | CPU batche ms | CPU+GPU klatka ms | batche | draw calle | trojkaty |");
        for (cam_name, controller) in [("start", &start), ("maxZoom", &far)] {
            let camera = controller.pick_camera(far_clip_roblox(168, 120));
            let fs = controller.focus_state();
            let (dmin, dmax) = controller.dist_limits();
            let zoom = zoom_flags_at(fs.dist, dmin, dmax);
            for tier in [QualityTier::Low, QualityTier::Medium, QualityTier::High] {
                scene
                    .set_quality(tier, QualityTier::Medium)
                    .expect("quality");
                scene.set_zoom_flags(&zoom);
                ctx.set_antialias(tier == QualityTier::High);
                let mut objects = scene.object_batches(&zoom).expect("objects");
                for path in perf_paths() {
                    let mut state = PerfState::default();
                    let (mut cpu, mut total) = (0.0_f64, 0.0_f64);
                    let mut counts = (0, 0, 0);
                    for i in 0..=frames {
                        let t0 = Instant::now();
                        let base = objects.len();
                        objects.extend(scene.label_batches(&camera, w, h).expect("labels"));
                        objects.extend(scene.city_alert_batches(&camera, w, h).expect("alerts"));
                        let t_labels = t0.elapsed().as_secs_f64() * 1e3;
                        let (texture, t_world, c) = perf_frame(
                            path, &mut state, &ctx, &scene, &objects, base, &camera, w, h,
                        );
                        let t_cpu = t_labels + t_world;
                        objects.truncate(base);
                        let _ = ctx.device.poll(wgpu::PollType::wait_indefinitely());
                        drop(texture);
                        let dt = t0.elapsed().as_secs_f64() * 1e3;
                        // Frame 0 warms caches (first frame of a scene).
                        if i > 0 {
                            cpu += t_cpu;
                            total += dt;
                        }
                        counts = c;
                    }
                    let n = f64::from(frames);
                    println!(
                        "| {cam_name} | {tier:?} | {path} | {:.1} | {:.1} | {} | {} | {} |",
                        cpu / n,
                        total / n,
                        counts.0,
                        counts.1,
                        counts.2
                    );
                }
            }
        }
    }

    // R-CLAUDE-R3D-RESIZE-OKNA-20261223: web `onResize` (`scene.ts:3105-3114`)
    // + `setPixelRatio(Math.min(devicePixelRatio, preset.pixelRatioMax))` (:1630).
    #[test]
    fn render_target_is_css_size_times_limited_pixel_ratio() {
        // DPI 1: drawing buffer = window, whatever the preset limit.
        for (w, h) in [(1280, 720), (1920, 1080), (800, 600)] {
            assert_eq!(render_target_size((w, h), 1.0, 1.0_f64.min(2.0)), (w, h));
        }
        // Minimised: nothing to draw, no panic.
        assert_eq!(render_target_size((0, 0), 1.0, 1.0), (0, 0));
        assert_eq!(render_target_size((0, 600), 2.0, 2.0), (0, 0));
        // DPI 2, preset limit 1 (`low`): half the physical size.
        assert_eq!(render_target_size((2560, 1440), 2.0, 1.0), (1280, 720));
        // DPI 2, limit 2 (`medium`/`high`): the physical size.
        assert_eq!(render_target_size((2560, 1440), 2.0, 2.0), (2560, 1440));
        // DPI 1.5 below the limit: physical size (no rounding loss).
        assert_eq!(render_target_size((1920, 1080), 1.5, 1.5), (1920, 1080));
        // DPI 3, limit 2: two thirds.
        assert_eq!(render_target_size((3000, 1500), 3.0, 2.0), (2000, 1000));
        // Broken inputs fall back to 1 and never give 0 for a real window.
        assert_eq!(render_target_size((640, 400), f64::NAN, -1.0), (640, 400));
        assert_eq!(render_target_size((1, 1), 4.0, 1.0), (1, 1));
        // The preset limit of a frame without a scene is the device ratio.
        assert!((frame_pixel_ratio(None, 2.5) - 2.5).abs() < 1e-12);
        assert!((frame_pixel_ratio(None, 0.0) - 1.0).abs() < 1e-12);
    }

    #[test]
    fn resize_sequence_keeps_aspect_and_survives_minimise() {
        let mut state = LoopState::new(1280, 720);
        let mut rig = CameraRig::new(1280, 720);
        rig.set_map(40, 30, 1);
        state.frame_ready();
        for (w, h, scale) in [
            (1920_u32, 1080_u32, 1.0),
            (0, 0, 1.0),
            (800, 600, 1.0),
            (800, 600, 2.0),
            (2560, 1440, 2.0),
        ] {
            route_cmd(
                &mut state,
                &mut rig,
                LoopCmd::Input(WindowInput::ScaleFactor { scale }),
                false,
            );
            route_cmd(
                &mut state,
                &mut rig,
                LoopCmd::Resize {
                    width: w,
                    height: h,
                },
                false,
            );
            assert_eq!(state.size(), (w, h));
            let rect = rig.client_rect();
            assert!(rect.width > 0.0 && rect.height > 0.0, "{w}x{h}: {rect:?}");
            assert!(rig
                .view_proj()
                .expect("map bound")
                .iter()
                .all(|v| v.is_finite()));
            if w == 0 {
                assert_eq!(state.plan(), FramePlan::Idle, "minimised: no frame");
                assert_eq!(
                    (rect.width, rect.height),
                    (1920.0, 1080.0),
                    "last rect kept"
                );
            } else {
                assert!((rect.width / rect.height - f64::from(w) / f64::from(h)).abs() < 1e-9);
                assert!((rect.width - f64::from(w) / scale).abs() < 1e-9, "CSS px");
                assert_eq!(state.plan(), FramePlan::Redraw);
                state.frame_ready();
            }
        }
        // A DPI change alone (same physical size) redraws: new drawing buffer.
        route_cmd(
            &mut state,
            &mut rig,
            LoopCmd::Input(WindowInput::ScaleFactor { scale: 1.0 }),
            false,
        );
        assert_eq!(state.plan(), FramePlan::Redraw);
        state.frame_ready();
        route_cmd(
            &mut state,
            &mut rig,
            LoopCmd::Input(WindowInput::ScaleFactor { scale: 1.0 }),
            false,
        );
        assert_eq!(state.plan(), FramePlan::Present, "same DPI: no redraw");
    }

    /// The cursor at the same relative window point picks the same hex after
    /// a resize / DPI change (cursor converted with the new size and scale).
    #[test]
    fn pick_after_resize_hits_the_same_hex() {
        let (engine, generation) = engine_after_first_city();
        let scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        let (mw, mh) = scene.map_size();
        let mut rig = CameraRig::new(1280, 720);
        rig.set_map(mw, mh, generation);
        let pick = |rig: &CameraRig, w: u32, h: u32, fx: f64, fy: f64| {
            let camera = rig.pick_camera().expect("camera");
            let (cx, cy) = rig.css_point(f64::from(w) * fx, f64::from(h) * fy);
            scene
                .pick_hex(&camera, &rig.client_rect(), cx, cy)
                .expect("pick")
        };
        let points = [(0.5, 0.5), (0.3, 0.4), (0.7, 0.65)];
        let before: Vec<_> = points
            .iter()
            .map(|&(fx, fy)| pick(&rig, 1280, 720, fx, fy))
            .collect();
        assert!(before.iter().all(Option::is_some), "{before:?}");
        // Same aspect, bigger window, then HiDPI, then minimise and back.
        for (w, h, scale) in [(1920, 1080, 1.0), (0, 0, 1.0), (2560, 1440, 2.0)] {
            rig.apply(&WindowInput::ScaleFactor { scale });
            rig.apply(&WindowInput::Resize {
                width: w,
                height: h,
            });
            if w == 0 {
                continue;
            }
            for (i, &(fx, fy)) in points.iter().enumerate() {
                assert_eq!(
                    pick(&rig, w, h, fx, fy),
                    before[i],
                    "{w}x{h}@{scale} {fx},{fy}"
                );
            }
        }
        // Another aspect: the centre still hits the centre hex.
        rig.apply(&WindowInput::ScaleFactor { scale: 1.0 });
        rig.apply(&WindowInput::Resize {
            width: 800,
            height: 600,
        });
        assert_eq!(pick(&rig, 800, 600, 0.5, 0.5), before[0]);
    }

    /// Depth / MSAA targets follow every size and preset change and are
    /// replaced (not accumulated): one set kept after 20 changes.
    #[test]
    fn targets_follow_resizes_without_accumulating() {
        let mut ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d resize targets", &err);
                return;
            }
        };
        let camera = world_camera((20, 14), 64, 64);
        let effects = civ_renderer::gpu::FrameEffects::NONE;
        let lights = SceneLights::web_roblox();
        let mut cache = GpuFrameCache::new();
        let sizes = [(1280_u32, 720_u32), (1920, 1080), (0, 0), (800, 600)];
        let textures = |ctx: &GpuContext| ctx.device.get_internal_counters().hal.textures.read();
        let mut baseline = None;
        for i in 0..20_usize {
            let (w, h) = sizes[i % sizes.len()];
            let scale = if i % 3 == 0 { 2.0 } else { 1.0 };
            let limit = if i % 2 == 0 { 1.0 } else { 2.0 };
            let samples = ctx.set_antialias(i % 5 < 2);
            let (tw, th) = render_target_size((w, h), scale, f64::min(scale, limit));
            if tw == 0 {
                continue;
            }
            // Keep the test light on llvmpipe: the same ratios at 1/8 size.
            let (tw, th) = ((tw / 8).max(1), (th / 8).max(1));
            let texture = render_batches_persistent_target(
                &ctx,
                tw,
                th,
                &[] as &[SharedBatch],
                &camera,
                &lights,
                [0.0, 0.0, 0.0, 1.0],
                &effects,
                &mut cache,
            )
            .expect("render");
            assert_eq!((texture.width(), texture.height()), (tw, th));
            assert_eq!(
                cache.pass_target_key(),
                Some((tw, th, samples)),
                "change {i}"
            );
            drop(texture);
            let _ = ctx.device.poll(wgpu::PollType::wait_indefinitely());
            let now = textures(&ctx);
            let base = *baseline.get_or_insert(now);
            assert!(now <= base + 1, "change {i}: textures {now} > {base} + 1");
        }
    }

    // R-CLAUDE-R3D-PIXELRATIO-20261223: the drawing buffer of a session frame
    // follows the window scale factor (startup and DPI change) and the zoom
    // LOD (`scene.ts:1630`, `scene.ts:3243`, `zoomLod.ts:117-120`), and the
    // window targets are replaced, not accumulated, over 20 changes.
    #[test]
    fn session_pixel_ratio_follows_scale_and_zoom_without_leaking_targets() {
        use civ_renderer::core::map_style::QualityTier;
        let (engine, generation) = engine_after_first_city();
        let mut scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        let web = |dpr: f64, max: f64, mul: f64| dpr.min(0.75_f64.max(max * mul));
        // Levels 0..4 at normalised distances 0, .3, .5, .7, .9.
        let levels = [0.0, 0.3, 0.5, 0.7, 0.9].map(|d| zoom_flags_at(d, 0.0, 1.0));
        let muls: Vec<f64> = levels.iter().map(|z| z.pixel_ratio_mul).collect();
        assert_eq!(muls, vec![1.0, 0.85, 0.65, 0.5, 0.35]);
        for (tier, max) in [
            (QualityTier::Low, 1.0),
            (QualityTier::Medium, 2.0),
            (QualityTier::High, 2.0),
        ] {
            scene.set_quality(tier, QualityTier::High).expect("quality");
            // Startup: level 0 = `Math.min(devicePixelRatio, pixelRatioMax)`.
            scene.set_zoom_flags(&initial_zoom_flags());
            for dpr in [1.0, 1.5, 2.0, 3.0] {
                let ratio = frame_pixel_ratio(Some(&scene), dpr);
                assert!((ratio - dpr.min(max)).abs() < 1e-12, "{tier:?} {dpr}");
                for zoom in &levels {
                    scene.set_zoom_flags(zoom);
                    let ratio = frame_pixel_ratio(Some(&scene), dpr);
                    let want = web(dpr, max, zoom.pixel_ratio_mul);
                    assert!((ratio - want).abs() < 1e-12, "{tier:?} {dpr} {zoom:?}");
                    // Window 1920x1080 CSS px at this DPI.
                    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
                    let phys = ((1920.0 * dpr) as u32, (1080.0 * dpr) as u32);
                    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
                    let css_target = (
                        (1920.0 * want + 1e-6).floor() as u32,
                        (1080.0 * want + 1e-6).floor() as u32,
                    );
                    assert_eq!(render_target_size(phys, dpr, ratio), css_target);
                }
                scene.set_zoom_flags(&initial_zoom_flags());
            }
        }
        // A detail-quality rebuild keeps the zoom pixel ratio of the camera.
        scene
            .set_quality(QualityTier::High, QualityTier::High)
            .expect("q");
        scene.set_zoom_flags(&levels[4]);
        scene
            .set_quality(QualityTier::High, QualityTier::Low)
            .expect("q");
        assert!((frame_pixel_ratio(Some(&scene), 3.0) - 0.75).abs() < 1e-12);

        let mut ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d pixel ratio targets", &err);
                return;
            }
        };
        ctx.set_antialias(false);
        let camera = world_camera((20, 14), 64, 64);
        let effects = civ_renderer::gpu::FrameEffects::NONE;
        let lights = SceneLights::web_roblox();
        let mut cache = GpuFrameCache::new();
        let textures = |ctx: &GpuContext| ctx.device.get_internal_counters().hal.textures.read();
        let mut baseline = None;
        let scales = [1.0, 1.5, 2.0, 3.0];
        for i in 0..20_usize {
            let dpr = scales[i % scales.len()];
            scene.set_zoom_flags(&levels[i % levels.len()]);
            #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
            let phys = ((1280.0 * dpr) as u32, (720.0 * dpr) as u32);
            let (tw, th) = render_target_size(phys, dpr, frame_pixel_ratio(Some(&scene), dpr));
            // Light on llvmpipe: the same ratios at 1/8 size.
            let (tw, th) = ((tw / 8).max(1), (th / 8).max(1));
            let texture = render_batches_persistent_target(
                &ctx,
                tw,
                th,
                &[] as &[SharedBatch],
                &camera,
                &lights,
                [0.0, 0.0, 0.0, 1.0],
                &effects,
                &mut cache,
            )
            .expect("render");
            assert_eq!((texture.width(), texture.height()), (tw, th));
            drop(texture);
            let _ = ctx.device.poll(wgpu::PollType::wait_indefinitely());
            let now = textures(&ctx);
            let base = *baseline.get_or_insert(now);
            assert!(now <= base + 1, "change {i}: textures {now} > {base} + 1");
        }
    }

    /// The rendered window frame goes to the screen on the GPU: `World::render`
    /// and `WindowFrame::draw` (what `Presenter::present` runs) for the map and
    /// a battle, a smaller and an equal drawing buffer, all surface formats.
    #[test]
    fn window_frames_reach_the_screen_without_leaving_the_gpu() {
        use crate::gpu3d::battle::tests::setup;
        let ctx = match GpuContext::new_headless() {
            Ok(ctx) => ctx,
            Err(err) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d window frames", &err);
                return;
            }
        };
        READ_BACKS.with(|n| n.set(0));
        let read_backs = || READ_BACKS.with(std::cell::Cell::get);
        let window = (192_u32, 108_u32);
        let mut lp = SelectionLoop::new();
        lp.rig = CameraRig::new(window.0, window.1);
        lp.rig.apply(&WindowInput::ScaleFactor { scale: 1.5 });
        lp.reload();
        for battle in [false, true] {
            if battle {
                let dto = setup(civ_view_model::BattleSide::Atk);
                lp.world.battle.sync(Some(&dto)).expect("battle opens");
            }
            // Pixel ratio 0.75 at scale 1.5, the window size and (map only, a
            // battle frame is slow on llvmpipe) an uneven ratio.
            let ratios: &[f64] = if battle {
                &[0.75, 1.5]
            } else {
                &[0.75, 1.5, 1.1]
            };
            for &ratio in ratios {
                let target = render_target_size(window, 1.5, ratio);
                let mut screens = Vec::new();
                for format in [
                    wgpu::TextureFormat::Rgba8Unorm,
                    wgpu::TextureFormat::Rgba8UnormSrgb,
                    wgpu::TextureFormat::Bgra8Unorm,
                    wgpu::TextureFormat::Bgra8UnormSrgb,
                ] {
                    let what = format!("battle={battle} {target:?} {format:?}");
                    let mut out = WindowFrame::new(&ctx.device, format, TEST_WINDOW_USAGES);
                    let before = read_backs();
                    lp.world
                        .render(&ctx, target, &mut out, &lp.rig)
                        .expect("render");
                    let screen = test_window(&ctx, format, window);
                    let path = out.draw(&ctx, &screen);
                    assert_eq!(read_backs(), before, "{what}: frame read back to RAM");
                    assert!(lp.world.image.is_none(), "{what}: RAM image");
                    // The drawn frame is the very texture the renderer filled.
                    assert!(lp.world.texture.is_some(), "{what}");
                    assert_eq!(out.texture(), lp.world.texture.as_ref(), "{what}");
                    let rgba = format.remove_srgb_suffix() == wgpu::TextureFormat::Rgba8Unorm;
                    let want = if rgba && target == window {
                        PresentPath::GpuCopy
                    } else {
                        PresentPath::GpuBlit
                    };
                    assert_eq!(path, Some(want), "{what}");

                    let shown = test_displayed(&ctx, &screen);
                    let last = lp.world.last_image(&ctx).expect("autopilot image");
                    assert_eq!(read_backs(), before + 1, "autopilot reads on demand");
                    assert_eq!((last.width, last.height), target, "{what}");
                    let first = &last.data[..4];
                    assert!(
                        last.data.as_chunks::<4>().0.iter().any(|p| p != first),
                        "{what}: blank frame"
                    );
                    if target == window {
                        assert!(shown.data == last.data, "{what}: bytes changed");
                    }
                    screens.push((what, shown));
                }
                for (what, shown) in &screens[1..] {
                    let diff = shown
                        .data
                        .iter()
                        .zip(&screens[0].1.data)
                        .map(|(a, b)| a.abs_diff(*b))
                        .max();
                    assert!(diff <= Some(1), "{what}: {diff:?} off Rgba8Unorm");
                }
            }
        }

        // Before a session exists the solid frame comes from RAM.
        lp.world.battle = BattleOverlay::new();
        lp.world.scene = None;
        let format = wgpu::TextureFormat::Bgra8UnormSrgb;
        let mut out = WindowFrame::new(&ctx.device, format, TEST_WINDOW_USAGES);
        lp.world
            .render(&ctx, window, &mut out, &lp.rig)
            .expect("solid");
        let screen = test_window(&ctx, format, window);
        assert_eq!(out.draw(&ctx, &screen), Some(PresentPath::GpuBlit));
        let solid = solid_frame(window.0, window.1);
        assert_eq!(test_displayed(&ctx, &screen).data, solid.data);
        assert_eq!(lp.world.last_image(&ctx), Some(solid));
    }

    /// 20 changes of window size, DPI scale and zoom: the live textures,
    /// buffers, bind groups and views of the window loop do not add up
    /// (counted by the wgpu instance, not by the code under test).
    #[test]
    fn window_frames_do_not_accumulate_gpu_resources() {
        let instance =
            wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle_from_env());
        let options = wgpu::RequestAdapterOptions::default();
        let adapter = match pollster::block_on(instance.request_adapter(&options)) {
            Ok(adapter) => adapter,
            Err(err) => {
                crate::gpu3d::test_gpu::no_adapter("gpu3d window resources", &err);
                return;
            }
        };
        let (device, queue) = pollster::block_on(adapter.request_device(&wgpu::DeviceDescriptor {
            required_limits: wgpu::Limits::downlevel_defaults().using_resolution(adapter.limits()),
            ..Default::default()
        }))
        .expect("device");
        let ctx = GpuContext {
            adapter_info: adapter.get_info(),
            device,
            queue,
            msaa_max: msaa_support(&adapter),
            msaa_samples: 1,
        };
        let live = || {
            let _ = ctx.device.poll(wgpu::PollType::wait_indefinitely());
            let hub = instance.generate_report().expect("wgpu-core report").hub;
            [
                hub.textures.num_allocated,
                hub.texture_views.num_allocated,
                hub.buffers.num_allocated,
                hub.bind_groups.num_allocated,
            ]
        };
        let mut lp = SelectionLoop::new();
        let (_, focus, _) = lp.select_with_far_route();
        let (near, far) = lp.rig.controller().expect("camera").dist_limits();
        let format = wgpu::TextureFormat::Bgra8UnormSrgb;
        let mut out = WindowFrame::new(&ctx.device, format, TEST_WINDOW_USAGES);
        let sizes = [(160_u32, 90_u32), (320, 200), (200, 200), (241, 133)];
        let scales = [1.0, 1.5, 2.0, 3.0];
        let mut counts = Vec::new();
        let mut targets = std::collections::BTreeSet::new();
        let mut lods = std::collections::BTreeSet::new();
        // The first 4 steps warm up; step i + 4k repeats the state of step i.
        for i in 0..24_usize {
            let (window, scale) = (sizes[i % 4], scales[i % 4]);
            lp.rig.apply(&WindowInput::ScaleFactor { scale });
            lp.rig.apply(&WindowInput::Resize {
                width: window.0,
                height: window.1,
            });
            lp.rig.apply(&WindowInput::FocusHex {
                q: focus.q,
                r: focus.r,
                dist: Some(near + (far - near) * [0.1, 0.95, 0.3, 0.6][i % 4]),
            });
            let ratio = frame_pixel_ratio(lp.world.scene.as_ref(), scale);
            let target = render_target_size(window, scale, ratio);
            targets.insert(target);
            lp.world
                .render(&ctx, target, &mut out, &lp.rig)
                .expect("render");
            let screen = test_window(&ctx, format, window);
            // Presented twice, as when nothing changes between two frames.
            out.draw(&ctx, &screen).expect("frame");
            out.draw(&ctx, &screen).expect("frame");
            drop(screen);
            lods.insert(format!("{:?}", lp.world.zoom));
            counts.push(live());
        }
        println!("live textures, views, buffers, bind groups: {counts:?}");
        assert!(targets.len() == 4 && lods.len() > 1, "{targets:?} {lods:?}");
        let [textures, _, buffers, bind_groups] = counts[4];
        assert!(textures > 0 && buffers > 0 && bind_groups > 0, "no counts");
        for i in 8..24 {
            assert_eq!(counts[i], counts[4 + i % 4], "step {i}: {counts:?}");
        }
    }

    /// Median milliseconds of `n` runs (after one warm-up run).
    fn median_ms(n: usize, mut run: impl FnMut()) -> f64 {
        run();
        let mut ms: Vec<f64> = (0..n)
            .map(|_| {
                let t0 = Instant::now();
                run();
                t0.elapsed().as_secs_f64() * 1e3
            })
            .collect();
        ms.sort_by(f64::total_cmp);
        ms[n / 2]
    }

    /// R-CLAUDE-R3D-D2-GPU-SKALOWANIE-20261223: time from `World::render` to
    /// the finished window texture of 1920x1080. Run with
    /// `--ignored --nocapture`.
    #[test]
    #[ignore = "measurement (llvmpipe), run on demand"]
    fn perf_window_frame_handoff() {
        use crate::gpu3d::battle::tests::setup;
        let ctx = GpuContext::new_headless().expect("adapter");
        println!("adapter: {}", ctx.describe());
        let window = (1920_u32, 1080_u32);
        for (format, target) in [
            (wgpu::TextureFormat::Rgba8UnormSrgb, (960_u32, 540_u32)),
            (wgpu::TextureFormat::Bgra8UnormSrgb, (960, 540)),
            (wgpu::TextureFormat::Bgra8Unorm, (960, 540)),
            (wgpu::TextureFormat::Bgra8UnormSrgb, window),
        ] {
            let mut lp = SelectionLoop::new();
            lp.rig = CameraRig::new(window.0, window.1);
            lp.rig.apply(&WindowInput::ScaleFactor { scale: 1.5 });
            lp.reload();
            let screen = test_window(&ctx, format, window);
            let mut out = WindowFrame::new(&ctx.device, format, TEST_WINDOW_USAGES);
            for battle in [false, true] {
                if battle {
                    let dto = setup(civ_view_model::BattleSide::Atk);
                    lp.world.battle.sync(Some(&dto)).expect("battle");
                }
                let whole = median_ms(9, || {
                    lp.world
                        .render(&ctx, target, &mut out, &lp.rig)
                        .expect("render");
                    out.draw(&ctx, &screen);
                    let _ = ctx.device.poll(wgpu::PollType::wait_indefinitely());
                });
                println!(
                    "| {format:?} | {target:?} | battle={battle} | render+oddanie {whole:.2} ms |"
                );
            }
            let texture = lp
                .world
                .battle
                .render_texture(&ctx, target.0, target.1)
                .expect("battle")
                .expect("texture");
            let _ = ctx.device.poll(wgpu::PollType::wait_indefinitely());
            let hand = median_ms(31, || {
                out.set_texture(texture.clone());
                out.draw(&ctx, &screen);
                let _ = ctx.device.poll(wgpu::PollType::wait_indefinitely());
            });
            println!("| {format:?} | {target:?} | samo oddanie klatki {hand:.2} ms |");
        }
    }

    /// The tooltips (`MainEvent::VeteranTip`) of the events a move sent.
    fn veteran_tips(lp: &mut SelectionLoop) -> Vec<Option<VeteranTip>> {
        test_to_main(&mut lp.world, &CityPickGate::default())
            .into_iter()
            .filter_map(|event| match event {
                MainEvent::VeteranTip(tip) => Some(tip),
                _ => None,
            })
            .collect()
    }

    /// Screen points (physical px) of the centres of the star triangles of
    /// `unit` in the signs of the window.
    fn star_points(lp: &SelectionLoop, unit: u64) -> Vec<(f64, f64)> {
        let signs = test_scene(&lp.world).sign_batches().expect("signs");
        points_of(lp, &signs, unit)
    }

    fn points_of(lp: &SelectionLoop, signs: &[SharedBatch], unit: u64) -> Vec<(f64, f64)> {
        let label = format!("{}{unit}/", civ_renderer::gpu::STARS_LABEL);
        let vp = lp.rig.view_proj().expect("camera");
        let mut out = Vec::new();
        for batch in signs.iter().filter(|b| b.label.starts_with(&label)) {
            for m in &batch.matrices {
                for tri in batch.indices.as_chunks::<3>().0 {
                    let mut c = [0.0f64; 3];
                    for &i in tri {
                        let p = &batch.positions[i as usize * 3..i as usize * 3 + 3];
                        for (r, sum) in c.iter_mut().enumerate() {
                            let v = m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r];
                            *sum += f64::from(v) / 3.0;
                        }
                    }
                    let clip: Vec<f64> = (0..4)
                        .map(|r| {
                            f64::from(vp[r]) * c[0]
                                + f64::from(vp[4 + r]) * c[1]
                                + f64::from(vp[8 + r]) * c[2]
                                + f64::from(vp[12 + r])
                        })
                        .collect();
                    let (x, y) = (clip[0] / clip[3], clip[1] / clip[3]);
                    out.push(((x + 1.0) * 640.0, (1.0 - y) * 400.0));
                }
            }
        }
        out
    }

    /// The window loop over a save with veteran units: both own starters have
    /// three wins, a foreign warrior next to them two, a foreign warrior far
    /// in the fog three. Returns the loop and the ids of the foreign two.
    fn veteran_loop() -> (SelectionLoop, u64, (u64, HexCoord)) {
        let engine: SharedEngine =
            Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
        let send = |cmd| SelectionLoop::send(&engine, cmd);
        send(EngineCommand::CreateSession {
            params: Default::default(),
        });
        send(EngineCommand::FoundFirstCity { position: None });
        let save = send(EngineCommand::SaveGame).save_game.expect("save text");
        let mut json: serde_json::Value = serde_json::from_str(&save).expect("save json");
        let state = &mut json["playable"]["state"];
        let units = state["units"].as_array_mut().expect("units");
        let base = units[0]["position"].clone();
        let me = units[0]["ownerId"].clone();
        let foreign: Vec<usize> = (0..units.len())
            .filter(|&i| units[i]["ownerId"] != me)
            .collect();
        let near = foreign[0];
        // The farthest foreign unit: out of sight of everything.
        let away = |i: usize| {
            let p = &units[i]["position"];
            let d = |k: &str| (p[k].as_i64().expect("p") - base[k].as_i64().expect("b")).abs();
            d("x") + d("y")
        };
        let far = foreign
            .iter()
            .copied()
            .max_by_key(|&i| away(i))
            .expect("foreign");
        units[near]["position"] = serde_json::json!({
            "x": base["x"].as_i64().expect("x") + 1,
            "y": base["y"].clone(),
        });
        let at = |u: &serde_json::Value, key: &str| {
            i32::try_from(u["position"][key].as_i64().expect("position")).expect("i32")
        };
        let far_hex = HexCoord::new(at(&units[far], "x"), at(&units[far], "y"));
        let (near, far) = (
            units[near]["id"].as_u64().expect("id"),
            units[far]["id"].as_u64().expect("id"),
        );
        let wins: Vec<(u64, u8)> = units
            .iter()
            .filter(|u| u["ownerId"] == me)
            .map(|u| (u["id"].as_u64().expect("id"), 3))
            .chain([(near, 2), (far, 3)])
            .collect();
        for (id, wins) in wins {
            state["economy"]["units"][id.to_string()]["battlesSurvived"] = wins.into();
        }
        let generation = send(EngineCommand::LoadGame {
            save: json.to_string(),
        })
        .session_generation
        .expect("generation");
        let scene = SessionScene::load(Arc::clone(&engine), generation).expect("load");
        let mut lp = SelectionLoop {
            engine,
            generation,
            world: test_world(scene),
            rig: CameraRig::new(1280, 800),
            state: LoopState::new(1280, 800),
            now: 0.0,
        };
        lp.reload();
        (lp, near, (far, far_hex))
    }

    /// Looks at `hex` from `dist` and draws the stars for that camera, like a
    /// frame of the window.
    fn look_at(lp: &mut SelectionLoop, hex: HexCoord, dist: f64) {
        lp.rig.apply(&WindowInput::FocusHex {
            q: hex.q,
            r: hex.r,
            dist: Some(dist),
        });
        lp.world.set_zoom_lod(&lp.rig).expect("lod");
    }

    /// Moves the cursor over the star points of `unit` until a tooltip comes.
    fn hover_stars(lp: &mut SelectionLoop, unit: u64) -> Option<(VeteranTip, (f64, f64))> {
        for (x, y) in star_points(lp, unit) {
            lp.input(&WindowInput::MouseMove { x, y });
            if let Some(Some(tip)) = veteran_tips(lp).pop() {
                return Some((tip, (x, y)));
            }
        }
        None
    }

    /// The own unit whose three stars are drawn (a stack shows one token).
    fn own_veteran(lp: &mut SelectionLoop) -> u64 {
        let me = lp.frame().viewer.owner_id;
        let own: Vec<(u64, HexCoord)> = lp
            .frame()
            .units
            .iter()
            .filter(|u| u.owner_id == me && u.veteran_stars == 3)
            .map(|u| (u.id.get(), HexCoord::new(u.hex.q, u.hex.r)))
            .collect();
        for (id, hex) in &own {
            look_at(lp, *hex, 10.0);
            if !star_points(lp, *id).is_empty() {
                return *id;
            }
        }
        let labels: Vec<String> = test_scene(&lp.world)
            .sign_batches()
            .expect("signs")
            .iter()
            .map(|b| b.label.clone())
            .collect();
        panic!("no own veteran stars drawn: {own:?} {labels:?}");
    }

    /// Any tooltip while the cursor sweeps the middle of the window.
    fn sweep(lp: &mut SelectionLoop) -> Vec<Option<VeteranTip>> {
        let mut out = Vec::new();
        for gx in 0..60 {
            for gy in 0..60 {
                let (x, y) = (
                    f64::from(gx).mul_add(8.0, 400.0),
                    f64::from(gy).mul_add(8.0, 160.0),
                );
                lp.input(&WindowInput::MouseMove { x, y });
                out.extend(veteran_tips(lp));
            }
        }
        out
    }

    /// Resting the cursor on the veteran stars of an own or a visible foreign
    /// unit shows the tooltip at the cursor; leaving them, or the window, takes
    /// it away (`main.ts:32242-32260`, `:32345`).
    #[test]
    fn cursor_on_veteran_stars_shows_and_hides_the_tooltip() {
        let (mut lp, near, _) = veteran_loop();
        let own = own_veteran(&mut lp);
        for (unit, level, pct) in [
            (own, "veteran-level-weteran", 20),
            (near, "veteran-level-doswiadczony", 15),
        ] {
            let hex = lp.unit_hex(unit);
            look_at(&mut lp, hex, 10.0);
            let ids: Vec<u64> = lp.frame().units.iter().map(|u| u.id.get()).collect();
            assert!(ids.contains(&unit), "unit {unit} is in sight");
            let drawn = star_points(&lp, unit);
            assert!(!drawn.is_empty(), "unit {unit} has stars on the map");
            let (tip, (x, y)) = hover_stars(&mut lp, unit).expect("tooltip");
            assert_eq!((tip.level, tip.pct), (level, pct), "unit {unit}");
            assert_eq!((tip.x, tip.y), (x, y), "at the cursor");
            // The same point again: nothing new to say.
            lp.input(&WindowInput::MouseMove { x, y });
            assert_eq!(veteran_tips(&mut lp), [], "unit {unit}");
            // Off the stars.
            lp.input(&WindowInput::MouseMove { x: 5.0, y: 5.0 });
            assert_eq!(veteran_tips(&mut lp), [None], "unit {unit}");
            lp.input(&WindowInput::MouseMove { x, y });
            assert_eq!(veteran_tips(&mut lp).len(), 1);
            lp.input(&WindowInput::CursorLeft);
            assert_eq!(veteran_tips(&mut lp), [None], "unit {unit} left");
        }
    }

    /// A unit in the fog and a covered map give no tooltip; stars the camera
    /// LOD no longer draws stay a target, as in the web.
    #[test]
    fn hidden_and_covered_stars_give_no_tooltip_but_lod_cut_ones_do() {
        let (mut lp, _, (far, hidden)) = veteran_loop();
        let ids: Vec<u64> = lp.frame().units.iter().map(|u| u.id.get()).collect();
        assert!(!ids.contains(&far), "the far unit is in the fog");
        look_at(&mut lp, hidden, 10.0);
        assert!(star_points(&lp, far).is_empty(), "no stars drawn in fog");
        assert_eq!(sweep(&mut lp), [], "nothing told over the hidden unit");

        let own = own_veteran(&mut lp);
        let hex = lp.unit_hex(own);
        look_at(&mut lp, hex, 10.0);
        let (_, (x, y)) = hover_stars(&mut lp, own).expect("tooltip");
        // The choice "city or unit?" covers the map.
        lp.world.city_pick.open(1);
        lp.input(&WindowInput::MouseMove { x, y });
        assert_eq!(veteran_tips(&mut lp), [None], "under the choice");
        lp.world.city_pick.take();
        lp.input(&WindowInput::MouseMove { x, y });
        assert_eq!(veteran_tips(&mut lp).len(), 1);
        // Far away the stars are too small to be drawn; the web raycaster
        // ignores `visible`, so they are still a target.
        look_at(&mut lp, hex, 200.0);
        assert!(star_points(&lp, own).is_empty(), "cut by the LOD");
        lp.input(&WindowInput::MouseMove { x: 5.0, y: 5.0 });
        veteran_tips(&mut lp);
        // The points the same stars would have without the LOD.
        let full = test_scene(&lp.world).units().expect("units");
        let mut signs = Vec::new();
        SignList::default().extend(full, None, &mut signs);
        let (x, y) = points_of(&lp, &signs, own)[0];
        lp.input(&WindowInput::MouseMove { x, y });
        let tips = veteran_tips(&mut lp);
        assert!(matches!(tips[..], [Some(_)]), "cut stars: {tips:?}");
    }

    /// An open battle and the city panel take the tooltip away and keep it
    /// away; once the battle is gone the same point shows it again.
    #[test]
    fn a_battle_and_the_city_panel_block_the_veteran_tooltip() {
        let (mut lp, _, _) = veteran_loop();
        let own = own_veteran(&mut lp);
        let hex = lp.unit_hex(own);
        look_at(&mut lp, hex, 10.0);
        let (_, (x, y)) = hover_stars(&mut lp, own).expect("tooltip");
        let battle = crate::gpu3d::battle::tests::setup(civ_view_model::BattleSide::Atk);
        let frame = |lp: &mut SelectionLoop| {
            let (state, world, rig) = (&mut lp.state, &mut lp.world, &mut lp.rig);
            tick_frame(state, world, rig, (0.05, lp.now), true, &mut |e| {
                panic!("{e}")
            });
        };

        // A move under the battle takes it away and brings none.
        test_open_battle(&mut lp.world, &battle);
        lp.input(&WindowInput::MouseMove { x, y });
        assert_eq!(veteran_tips(&mut lp), [None], "under the battle");
        lp.input(&WindowInput::MouseMove { x, y });
        assert_eq!(veteran_tips(&mut lp), [], "blocked by the battle");
        assert_eq!(lp.world.battle.sync(None), Ok(true));
        lp.input(&WindowInput::MouseMove { x, y });
        assert!(matches!(veteran_tips(&mut lp)[..], [Some(_)]), "after it");

        // A battle without any mouse move: the frame forgets the tooltip, so
        // the same point tells it again afterwards.
        test_open_battle(&mut lp.world, &battle);
        frame(&mut lp);
        assert_eq!(lp.world.battle.sync(None), Ok(true));
        look_at(&mut lp, hex, 10.0);
        veteran_tips(&mut lp);
        lp.input(&WindowInput::MouseMove { x, y });
        assert!(
            matches!(veteran_tips(&mut lp)[..], [Some(_)]),
            "shown again"
        );

        // The city panel, as `main` opens it; a tooltip is on the screen.
        assert!(lp.world.veteran_tip.is_some());
        let text = include_str!("testdata/city-panel.json");
        let cases: serde_json::Value = serde_json::from_str(text).expect("fixture");
        for payload in cases[0]["inputs"].as_array().expect("payloads") {
            let input = crate::gpu3d::parse_input(crate::gpu3d::UI_WINDOW_LABEL, payload.clone());
            lp.input(&input.expect("payload"));
        }
        assert!(lp.rig.city_panel_open());
        veteran_tips(&mut lp);
        look_at(&mut lp, hex, 10.0);
        assert!(!star_points(&lp, own).is_empty(), "stars still drawn");
        lp.input(&WindowInput::MouseMove { x, y });
        assert_eq!(veteran_tips(&mut lp), [None], "taken by the panel");
        lp.input(&WindowInput::MouseMove { x, y });
        assert_eq!(veteran_tips(&mut lp), [], "nothing under the panel");
        assert!(hover_stars(&mut lp, own).is_none(), "blocked by the panel");
    }
}
