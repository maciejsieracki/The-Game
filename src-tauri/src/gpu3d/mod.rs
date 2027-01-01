//! Native wgpu 3D window of the game (feature `gpu3d`, ON by default since
//! R-CLAUDE-P4-3D-DOMYSLNIE-20261231; R-CLAUDE-R3D-OKNO-A-20261221).
//!
//! # Layer architecture (decision)
//!
//! Evidence (spike RR-T1, run R2 under Xvfb/Linux, llvmpipe): a wgpu surface on
//! the Tauri window works (surface, 10 477 frames, IPC and memory in the
//! norm), but the HTML webview of the SAME window was NOT visible over it
//! (panel areas had a standard deviation of 0 = plain wgpu colour). Variant
//! "A" (wgpu under a transparent webview in one window) is therefore not proven
//! on Linux/X11 and untested on Windows/WebView2.
//!
//! Chosen: variant **B** = a separate top-level window `map3d` owns the wgpu
//! surface; the existing `main` window with all HTML UI (and the 2D map) is
//! untouched, so no layer of one window ever has to composite over another.
//! The `map3d` window still has a (blank, transparent) webview because Tauri
//! cannot create a window without one; by the spike's evidence wgpu wins over
//! it on X11, and `transparent(true)` keeps it harmless on WebView2.
//! `CIV_GPU3D_TARGET=main` puts the surface on the `main` window instead
//! (variant A, for the follow-up Windows pass); nothing else changes.
//!
//! # Threads
//!
//! Main thread: creates the window and the surface (required on macOS) and
//! forwards window events and engine state changes as [`pacing::LoopCmd`].
//! Render thread ([`runtime`]): owns every wgpu object and the renderer scene.
//!
//! # Native pass (not run by this topic)
//!
//! `CIV_GPU3D_AUTOPILOT=1` creates an engine session itself, renders
//! `CIV_GPU3D_FRAMES` (default 120) frames, writes `gpu3d-frame.png` and
//! `gpu3d-report.json` to `CIV_GPU3D_OUT` (default `./gpu3d-out`) and exits.

pub mod arrival;
pub mod battle;
pub mod battle_audio;
pub mod battle_camera;
pub mod battle_layer;
pub mod battle_panels;
pub mod board_order;
pub mod build_ghost;
pub mod camera;
pub mod city_attack;
pub mod city_panel;
pub mod city_pick;
#[cfg(test)]
mod e2e_tests;
pub mod field_battle;
pub mod hint;
#[cfg(test)]
mod map_block_tests;
pub mod map_click;
pub mod map_ui;
#[cfg(test)]
mod map_ui_tests;
pub mod march_audio;
#[cfg(test)]
mod march_audio_tests;
pub mod minimap_view;
#[cfg(test)]
mod minimap_view_tests;
pub mod move_anim;
pub mod pacing;
pub mod panel_window;
pub mod plate_pick;
pub mod present;
pub mod recovery;
#[cfg(test)]
mod resize_leak_tests;
pub mod runtime;
pub mod scene;
pub mod siege_end;
#[cfg(test)]
mod siege_label_tests;
pub mod siege_labels;
pub mod siege_lead;
#[cfg(test)]
mod siege_tests;
#[cfg(test)]
mod siege_window_tests;
mod sign_list;
pub mod state_event;
pub mod surface;
#[cfg(test)]
mod test_gpu;
pub mod window_keys;

use std::path::{Path, PathBuf};
use std::sync::mpsc::{self, Sender};
use std::sync::{Arc, Mutex};
use std::thread::JoinHandle;
use std::time::Duration;

use civ_renderer::gpu::wgpu;
use tauri::ipc::Invoke;
use tauri::{
    AppHandle, Emitter, EventTarget, Manager, Runtime, WebviewUrl, WebviewWindow,
    WebviewWindowBuilder, WindowEvent,
};

use crate::bridge::{BridgeRequest, BridgeResponse, EngineCommand};
use crate::settings::{self, MapView};
use crate::EngineStateHandle;
use camera::{WindowInput, INPUT_EVENT};
use pacing::LoopCmd;
use runtime::{Autopilot, LoopStats, ThreadArgs};
use siege_lead::SiegeInbox;
use surface::{AttemptOutcome, SurfacePhase};

/// Label of the separate 3D window.
pub const WINDOW_LABEL: &str = "map3d";

/// Label of the window with the HTML UI (`tauri.conf.json`).
pub const UI_WINDOW_LABEL: &str = "main";

/// Input page of the separate window (`frontend-v2/public/map3d/`, copied
/// verbatim into `frontendDist` by Vite).
pub const PAGE_PATH: &str = "map3d/index.html";

/// Event telling the `main` window that the shown map view changed outside
/// its own switch (the player closed the 3D window); payload `"2d"`/`"3d"`.
pub const VIEW_CHANGED_EVENT: &str = "map-view://changed";
/// The first frame of a session is on screen in the 3D window
/// (payload `{ sessionGeneration }`).
/// `main` hides its loading board then (`frontend-v2/src/main.ts`).
pub const FIRST_FRAME_EVENT: &str = "map3d://first-frame";

/// Command of `settings.rs` that stores the language.
const LANGUAGE_COMMAND: &str = "set_language_setting";

/// Key of the title of the 3D window in `locales/*/common.ftl`.
const MAP_TITLE_KEY: &str = "window-title-map3d";

/// Whether the window `label` is the [`input_target`] (its own input only).
#[must_use]
pub fn listens_as_input(label: &str) -> bool {
    matches!(input_target(), EventTarget::WebviewWindow { label: l } if l == label)
}

/// The only window whose pointer/key input reaches the camera: the separate
/// 3D window (`main` may only send focus requests and the pan keys,
/// [`parse_input`]).
/// `input.js` calls the command `gpu3d_input`, whose `Webview` argument is the
/// real sender (set by Tauri, not by the page), so input from any other
/// window is rejected ([`accept_input`]); FRONT-PRZELACZNIK-A replaced the
/// former app event, which carried no sender.
#[must_use]
pub fn input_target() -> EventTarget {
    EventTarget::webview_window(WINDOW_LABEL)
}

/// Where the wgpu surface lives.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Target {
    /// Own top-level window (variant B, default).
    SeparateWindow,
    /// The `main` window under its webview (variant A).
    MainWindow,
}

impl Target {
    /// Parses `CIV_GPU3D_TARGET` (`main` = variant A, anything else = B).
    #[must_use]
    pub fn parse(value: Option<&str>) -> Self {
        match value.map(str::trim) {
            Some(v) if v.eq_ignore_ascii_case("main") => Self::MainWindow,
            _ => Self::SeparateWindow,
        }
    }

    /// Label of the window that owns the surface.
    #[must_use]
    pub const fn label(self) -> &'static str {
        match self {
            Self::SeparateWindow => WINDOW_LABEL,
            Self::MainWindow => "main",
        }
    }
}

/// Parses the autopilot settings from the environment values.
#[must_use]
pub fn parse_autopilot(
    flag: Option<&str>,
    frames: Option<&str>,
    out: Option<&str>,
) -> Option<Autopilot> {
    let on = matches!(flag.map(str::trim), Some("1" | "true" | "yes"));
    if !on {
        return None;
    }
    let frames = frames
        .and_then(|v| v.trim().parse::<u64>().ok())
        .filter(|n| *n > 0)
        .unwrap_or(120);
    Some(Autopilot {
        frames,
        out_dir: PathBuf::from(out.unwrap_or("gpu3d-out")),
    })
}

/// Tauri-managed handle of the running 3D loop.
pub struct Gpu3dHandle {
    tx: Mutex<Sender<LoopCmd>>,
    join: Mutex<Option<JoinHandle<()>>>,
    stats: Arc<Mutex<LoopStats>>,
    surface: Mutex<SurfaceSlot>,
}

/// Surface phase plus what the render thread needs while it is not started.
struct SurfaceSlot {
    phase: SurfacePhase,
    start: Option<PendingStart>,
}

/// Render-thread inputs kept until the surface exists (lazy path).
struct PendingStart {
    instance: wgpu::Instance,
    engine: Arc<Mutex<crate::bridge::EngineBridge<crate::bridge::CivEngineAdapter>>>,
    siege: SiegeInbox,
    rx: mpsc::Receiver<LoopCmd>,
    autopilot: Option<Autopilot>,
    on_done: Option<Box<dyn FnOnce() + Send>>,
}

impl Gpu3dHandle {
    /// The render thread gave up: [`is_available`] says no from now on.
    fn fail(&self, reason: &str) {
        if let Ok(mut slot) = self.surface.lock() {
            slot.phase.fail(reason.to_owned());
        }
    }

    fn is_available(&self) -> bool {
        self.surface
            .lock()
            .is_ok_and(|slot| slot.phase.is_available())
    }

    /// Sends a command to the render thread (ignored when it already ended).
    pub fn send(&self, cmd: LoopCmd) {
        if let Ok(tx) = self.tx.lock() {
            let _ = tx.send(cmd);
        }
    }

    /// One accepted input: a game key goes to `main` through
    /// `emit(event, key)` and only there, anything else to the render thread.
    fn take<E>(
        &self,
        game_key: Option<window_keys::MapKey>,
        input: WindowInput,
        emit: impl FnOnce(&str, window_keys::MapKey) -> Result<(), E>,
    ) -> Result<(), E> {
        if let Some(key) = game_key {
            let guards = self.stats();
            // The web starts its sounds at any key of a battle (`battleScene.ts:3524`), also at
            // one which its battle does not use.
            if guards.battle_open && battle_audio::is_gesture(&input) {
                self.send(LoopCmd::Gesture);
            }
            return key.route(&guards, emit);
        }
        self.send_input(input);
        Ok(())
    }

    /// Sends one input of the page ([`WindowInput::expand`]).
    fn send_input(&self, input: WindowInput) {
        for input in input.expand() {
            self.send(LoopCmd::Input(input));
        }
    }

    /// Snapshot of the loop counters.
    #[must_use]
    pub fn stats(&self) -> LoopStats {
        self.stats.lock().map(|s| s.clone()).unwrap_or_default()
    }

    /// Stops the loop and waits for the thread (clean GPU shutdown).
    pub fn shutdown(&self) {
        self.send(LoopCmd::Shutdown);
        let handle = self.join.lock().ok().and_then(|mut j| j.take());
        if let Some(handle) = handle {
            let _ = handle.join();
        }
    }
}

/// Tells the 3D loop that the engine state of session `generation` changed.
pub fn notify_state_changed<R: Runtime>(app: &AppHandle<R>, generation: u64) {
    if let Some(handle) = app.try_state::<Gpu3dHandle>() {
        handle.send(LoopCmd::SessionChanged { generation });
    }
}

/// Hands the answer of a siege battle command (`skip` = `SkipSiegeBattle`) to
/// the 3D loop, which runs the battle ([`siege_lead`]). Called while the engine
/// is locked, so the loop gets the answers in the order of the engine.
pub fn siege_answer<R: Runtime>(app: &AppHandle<R>, skip: bool, response: &BridgeResponse) {
    if let Some(inbox) = app.try_state::<SiegeInbox>() {
        inbox.accept(skip, response);
    }
}

/// wgpu instance for a Tauri window.
///
/// Linux/X11: no display handle on the instance (tao hands out a fresh
/// `Display*` on each call, so wgpu would report `MismatchingDisplayHandle`;
/// spike RR-T1 r1/r2). Other platforms keep the window's display handle.
fn make_instance<R: Runtime>(window: &WebviewWindow<R>) -> wgpu::Instance {
    #[cfg(target_os = "linux")]
    {
        let _ = window;
        wgpu::Instance::new(wgpu::InstanceDescriptor::new_without_display_handle_from_env())
    }
    #[cfg(not(target_os = "linux"))]
    {
        wgpu::Instance::new(wgpu::InstanceDescriptor::new_with_display_handle_from_env(
            Box::new(window.clone()),
        ))
    }
}

fn window_for(app: &tauri::App, target: Target) -> Result<WebviewWindow, String> {
    match target {
        Target::MainWindow => app
            .get_webview_window("main")
            .ok_or_else(|| "window 'main' does not exist".to_owned()),
        Target::SeparateWindow => {
            // Transparent input page (KAMERA-C): DOM listeners -> `gpu3d://input`.
            // Hidden until the stored map view is applied (FRONT-PRZELACZNIK-A).
            let language = stored_language(app.handle());
            let builder =
                WebviewWindowBuilder::new(app, WINDOW_LABEL, WebviewUrl::App(PAGE_PATH.into()))
                    .title(settings::window_title(language.as_deref(), MAP_TITLE_KEY))
                    .initialization_script(settings::document_lang_init_script(language.as_deref()))
                    .inner_size(1280.0, 800.0)
                    .visible(false);
            // Not on macOS (needs `macos-private-api`); 3D is off there, [`supported`].
            #[cfg(not(target_os = "macos"))]
            let builder = builder.transparent(true);
            builder
                .build()
                .map_err(|e| format!("create window {WINDOW_LABEL}: {e}"))
        }
    }
}

/// Longest wait of the render thread for the main thread.
const RENEW_TIMEOUT: Duration = Duration::from_secs(2);

/// A new instance and surface of the window `label` after the graphics card
/// was lost. Called on the render thread; the window handle belongs to the
/// main thread, so the surface is made there.
fn renew_surface<R: Runtime>(
    app: &AppHandle<R>,
    label: &'static str,
) -> Result<(wgpu::Instance, wgpu::Surface<'static>), String> {
    let (tx, rx) = mpsc::channel();
    let main = app.clone();
    app.run_on_main_thread(move || {
        let made = main
            .get_webview_window(label)
            .ok_or_else(|| format!("window {label} does not exist"))
            .and_then(|window| {
                let instance = make_instance(&window);
                match instance.create_surface(window) {
                    Ok(surface) => Ok((instance, surface)),
                    Err(e) => Err(format!("create_surface({label}): {e}")),
                }
            });
        // Nobody waits any more: the surface is dropped.
        let _ = tx.send(made);
    })
    .map_err(|e| format!("main thread: {e}"))?;
    rx.recv_timeout(RENEW_TIMEOUT)
        .map_err(|e| format!("main thread: {e}"))?
}

/// The render thread has ended for good (`reason`): no 3D in this session.
fn thread_failed<R: Runtime>(app: &AppHandle<R>, reason: String) {
    let main = app.clone();
    let posted = app.run_on_main_thread(move || {
        if let Some(handle) = main.try_state::<Gpu3dHandle>() {
            handle.fail(&reason);
        }
        if let Some(window) = main.get_webview_window(WINDOW_LABEL) {
            switch_to_2d(&window, Some(&reason));
        }
    });
    if let Err(e) = posted {
        log::warn!("gpu3d: main thread: {e}");
    }
}

/// Payload of [`FIRST_FRAME_EVENT`]: the session whose first frame is on screen.
fn first_frame_payload(session_generation: u64) -> serde_json::Value {
    serde_json::json!({ "sessionGeneration": session_generation })
}

/// Tells `main` that the first frame of the session `session_generation` is on
/// screen, so the loading board of that session goes (`frontend-v2/src/main.ts`).
/// Called from the render thread: emitting an event needs no main thread.
fn notify_first_frame<R: Runtime>(app: &AppHandle<R>, session_generation: u64) {
    let payload = first_frame_payload(session_generation);
    if let Err(e) = app.emit_to(UI_WINDOW_LABEL, FIRST_FRAME_EVENT, payload) {
        log::warn!("gpu3d: first frame signal for {UI_WINDOW_LABEL}: {e}");
    }
    // The board is gone with the first frame: the 3D window comes back on top
    // with the focus (window calls belong to the main thread).
    let front_app = app.clone();
    let posted = app.run_on_main_thread(move || {
        board_order::apply(&front_app, board_order::Event::FirstFrame);
    });
    if let Err(e) = posted {
        log::warn!("gpu3d: first frame order: {e}");
    }
}

/// How the render thread shows the message of a click ([`ThreadArgs::show_hint`]).
type ShowHint = Box<dyn Fn(hint::Hint) + Send>;

/// How it sends an event of the loop ([`ThreadArgs::to_main`]).
type ToWindows = Box<dyn Fn(state_event::MainEvent) -> bool + Send>;

/// The ways of the render thread to the windows. The message of a click, the
/// tooltip of the veteran stars and the panels of a battle share one [`hint::Overlay`], whose states `over` gives to
/// the window over the 3D window; `emit` gets the events for `main`.
fn ways_to_windows(
    over: impl Fn(Option<serde_json::Value>) + Clone + Send + 'static,
    emit: impl Fn(state_event::MainEvent) -> bool + Send + 'static,
) -> (ShowHint, ToWindows) {
    let overlay = hint::Overlay::default();
    let (shown, over_hint) = (overlay.clone(), over.clone());
    let show_hint = Box::new(move |message: hint::Hint| over_hint(shown.hint(&message)));
    let to_main = Box::new(move |event: state_event::MainEvent| {
        if let state_event::MainEvent::VeteranTip(tip) = &event {
            over(overlay.tip(tip.as_ref()));
            return true;
        }
        if let state_event::MainEvent::BattlePanels(panels) = event {
            let panels = panels.map(|panels| battle_panels::for_page(&panels));
            over(overlay.panels(panels));
            return true;
        }
        emit(event)
    });
    (show_hint, to_main)
}

/// Creates the surface of `window` (main thread) and starts the render
/// thread; a surface failure hands `start` back for a later attempt
/// (`None` = nothing left to retry with).
fn create_and_spawn<R: Runtime>(
    window: &WebviewWindow<R>,
    start: PendingStart,
    stats: &Arc<Mutex<LoopStats>>,
) -> Result<JoinHandle<()>, (Option<PendingStart>, String)> {
    let size = match window.inner_size() {
        Ok(size) => size,
        Err(e) => return Err((Some(start), format!("inner_size: {e}"))),
    };
    let surface = match start.instance.create_surface(window.clone()) {
        Ok(surface) => surface,
        Err(e) => {
            let error = format!("create_surface({}): {e}", window.label());
            return Err((Some(start), error));
        }
    };
    let app = window.app_handle().clone();
    siege_labels::set_language(stored_language(&app).as_deref());
    let (renew_app, failed_app) = (app.clone(), app.clone());
    let label = if window.label() == WINDOW_LABEL {
        WINDOW_LABEL
    } else {
        UI_WINDOW_LABEL
    };
    let first_frame: Option<runtime::FirstFrameHook> = (label == WINDOW_LABEL).then(|| {
        let first_app = app.clone();
        Arc::new(move |generation| notify_first_frame(&first_app, generation))
            as runtime::FirstFrameHook
    });
    let battle_app = app.clone();
    let battle_to_main = Box::new(move |open: bool| {
        if let Err(e) = battle_app.emit_to(UI_WINDOW_LABEL, window_keys::BATTLE_EVENT, open) {
            log::warn!("gpu3d: battle signal for {UI_WINDOW_LABEL}: {e}");
        }
    });
    let cursor_app = app.clone();
    let cursor_to_window = Box::new(move |kind: map_click::MapCursor| {
        let Some(window) = cursor_app.get_webview_window(WINDOW_LABEL) else {
            return;
        };
        let script = cursor_script(kind);
        if let Err(e) = window.eval(script) {
            log::warn!("gpu3d: {WINDOW_LABEL}: cannot set the cursor: {e}");
        }
    });
    let over_app = app.clone();
    let (show_hint, to_main) = ways_to_windows(
        move |state| panel_window::update(&over_app, state, stored_language(&over_app)),
        move |event| {
            let name = event.name();
            app.emit_to(UI_WINDOW_LABEL, name, event)
                .map_err(|e| log::warn!("gpu3d: {name} for {UI_WINDOW_LABEL}: {e}"))
                .is_ok()
        },
    );
    let PendingStart {
        instance,
        engine,
        siege,
        rx,
        autopilot,
        on_done,
    } = start;
    runtime::spawn(ThreadArgs {
        instance,
        surface,
        size: (size.width, size.height),
        engine,
        siege,
        rx,
        stats: Arc::clone(stats),
        autopilot,
        to_main,
        battle_to_main,
        cursor_to_window,
        show_hint,
        renew: Box::new(move || renew_surface(&renew_app, label)),
        on_failed: Box::new(move |reason| thread_failed(&failed_app, reason)),
        on_done,
        on_first_frame: first_frame,
    })
    .map_err(|e| (None, format!("render thread: {e}")))
}

/// The language the player chose, for the page of the panels.
fn stored_language<R: Runtime>(app: &AppHandle<R>) -> Option<String> {
    settings::read_language(&settings::config_dir_of(app).ok()?)
}

/// The command handler of the app; the page of the battle panels stays out of
/// it ([`panel_window::guarded`]) and hears of a new language.
pub fn guarded_commands<R: Runtime>(
    next: impl Fn(Invoke<R>) -> bool + Send + Sync + 'static,
) -> impl Fn(Invoke<R>) -> bool + Send + Sync + 'static {
    panel_window::guarded(move |invoke| {
        let language = invoke.message.command() == LANGUAGE_COMMAND;
        let app = language.then(|| invoke.message.webview_ref().app_handle().clone());
        // The command is not `async`: the choice is stored when it returns.
        let known = next(invoke);
        if let Some(app) = app {
            let chosen = stored_language(&app);
            siege_labels::set_language(chosen.as_deref());
            panel_window::set_language(&app, chosen.clone());
            set_map_window_language(&app, chosen.as_deref());
        }
        known
    })
}

/// The frontend reported the language of the system (`settings::set_system_language`).
/// Without a stored choice the open 3D window and the siege labels take it; with a
/// choice nothing changes.
pub fn system_language_changed<R: Runtime>(app: &AppHandle<R>) {
    let chosen = stored_language(app);
    if chosen.is_none() {
        siege_labels::set_language(None);
        set_map_window_language(app, None);
        panel_window::set_language(app, None);
    }
}

/// Title and page language of the 3D window follow the language the player chose.
fn set_map_window_language<R: Runtime>(app: &AppHandle<R>, language: Option<&str>) {
    let Some(window) = app.get_webview_window(WINDOW_LABEL) else {
        return;
    };
    if let Err(e) = window.set_title(&settings::window_title(language, MAP_TITLE_KEY)) {
        log::warn!("gpu3d: {WINDOW_LABEL}: cannot set the title: {e}");
    }
    if let Err(e) = window.eval(settings::set_document_lang_script(language)) {
        log::warn!("gpu3d: {WINDOW_LABEL}: cannot set the page language: {e}");
    }
}

/// Lazy path (Linux/GTK): tries to create the surface of the shown 3D window
/// and start the render thread. Must run on the main thread; called after
/// `apply_view(3D)` and on window events. A no-op unless pending and shown.
pub fn attempt_surface<R: Runtime>(app: &AppHandle<R>) {
    let Some(handle) = app.try_state::<Gpu3dHandle>() else {
        return;
    };
    let Some(window) = app.get_webview_window(WINDOW_LABEL) else {
        return;
    };
    let visible = window.is_visible().unwrap_or(false);
    let outcome = {
        let Ok(mut slot) = handle.surface.lock() else {
            return;
        };
        if !slot.phase.wants_attempt(visible) {
            return;
        }
        let Some(start) = slot.start.take() else {
            return;
        };
        match create_and_spawn(&window, start, &handle.stats) {
            Ok(join) => {
                if let Ok(mut j) = handle.join.lock() {
                    *j = Some(join);
                }
                slot.phase.record(Ok(()))
            }
            Err((start, error)) => {
                let outcome = if start.is_some() {
                    slot.phase.record(Err(error))
                } else {
                    // Thread refused: no retry possible.
                    slot.phase = SurfacePhase::Failed(error.clone());
                    AttemptOutcome::GiveUp(error)
                };
                if !matches!(outcome, AttemptOutcome::GiveUp(_)) {
                    slot.start = start;
                }
                outcome
            }
        }
    };
    // Phase trace for native trials (stderr; only with CIV_GPU3D_TRACE set).
    let trace = std::env::var_os("CIV_GPU3D_TRACE").is_some();
    match outcome {
        AttemptOutcome::Created => {
            if trace {
                eprintln!("gpu3d: trace: surface of {WINDOW_LABEL} created (Ready)");
            }
            log::info!("gpu3d: surface of {WINDOW_LABEL} created")
        }
        AttemptOutcome::Retry => {
            if trace {
                eprintln!("gpu3d: trace: surface of {WINDOW_LABEL} not ready yet (Pending, visible={visible})");
            }
            log::info!("gpu3d: surface of {WINDOW_LABEL} not ready yet")
        }
        AttemptOutcome::GiveUp(reason) => {
            switch_to_2d(&window, Some(&reason));
        }
    }
}

/// Engine session for the autopilot (default new-game parameters).
fn create_autopilot_session(app: &tauri::App) -> Result<u64, String> {
    let state = app.state::<EngineStateHandle>();
    let mut engine = state
        .0
        .lock()
        .map_err(|_| "engine state lock is poisoned".to_owned())?;
    let dispatch = engine
        .handle(BridgeRequest::new(
            "gpu3d-autopilot",
            EngineCommand::CreateSession {
                params: Default::default(),
            },
        ))
        .map_err(|e| format!("CreateSession: {e:?}"))?;
    dispatch
        .response
        .session_generation
        .ok_or_else(|| "CreateSession returned no generation".to_owned())
}

/// Brings the window `label` to the front with the keyboard focus. The 3D
/// window is hidden in the 2D view and stays so. While the loading board of
/// `main` is up, the 3D window does not come in front of `main`
/// ([`board_order`]).
fn raise<R: Runtime>(app: &AppHandle<R>, label: &str) {
    if label == WINDOW_LABEL {
        board_order::apply(app, board_order::Event::Raise3d);
    } else {
        show_and_focus(app, label);
    }
}

/// Shows, unminimizes and focuses the window `label`; the 3D window only when
/// it is already shown (see [`raise`]).
fn show_and_focus<R: Runtime>(app: &AppHandle<R>, label: &str) {
    let Some(window) = app.get_webview_window(label) else {
        return;
    };
    if label == WINDOW_LABEL && !window.is_visible().unwrap_or(false) {
        return;
    }
    let raised = window
        .show()
        .and_then(|()| window.unminimize())
        .and_then(|()| window.set_focus());
    if let Err(e) = raised {
        log::warn!("gpu3d: focus {label}: {e}");
    }
}

/// Input of the command `gpu3d_input`: accepted from the webview labelled
/// [`WINDOW_LABEL`], focus requests and camera and battle keys also from [`UI_WINDOW_LABEL`]
/// (`sender` is the label Tauri gives the command), which also answers the
/// choice "city or unit?" ([`city_pick::FromMain`]) and tells about the end
/// screen of a battle ([`siege_end::FromMain`]) here.
///
/// # Errors
///
/// Foreign sender, malformed payload, or no running 3D loop.
pub fn accept_input<R: Runtime>(
    app: &AppHandle<R>,
    sender: &str,
    input: serde_json::Value,
) -> Result<(), String> {
    let handle = app.try_state::<Gpu3dHandle>();
    if let Some(board_order::FromMain::BoardUp { up }) =
        board_order::FromMain::from_payload(sender, &input)
    {
        board_order::apply(app, board_order::Event::Board(up));
        return Ok(());
    }
    if let Some(from_main) = city_pick::FromMain::from_payload(sender, &input) {
        let gate = handle.map(|h| h.stats().city_pick);
        if let Some(label) = gate.and_then(|gate| city_pick::answer(&gate, from_main)) {
            raise(app, label);
        }
        return Ok(());
    }
    if let Some(from_main) = siege_end::FromMain::from_payload(sender, &input) {
        let desk = handle.map(|h| h.stats().siege_end);
        if let Some(label) = desk.and_then(|desk| siege_end::answer(&desk, from_main)) {
            raise(app, label);
        }
        return Ok(());
    }
    let game_key = window_keys::MapKey::from_payload(sender, &input);
    let parsed = parse_input(sender, input);
    let count = handle
        .as_ref()
        .map_or(0, |h| count_input(&h.stats, parsed.is_ok()));
    if std::env::var_os("CIV_GPU3D_TRACE").is_some() && should_trace(count) {
        eprintln!("gpu3d: trace: {}", input_trace_line(sender, &parsed, count));
    }
    let input = parsed?;
    let handle = handle.ok_or_else(|| "gpu3d: 3D loop is not running".to_owned())?;
    handle
        .take(game_key, input, |event, key| {
            app.emit_to(UI_WINDOW_LABEL, event, key)
        })
        .map_err(|e| format!("gpu3d: key for {UI_WINDOW_LABEL}: {e}"))
}

/// Counts one `gpu3d_input` call in the loop stats; returns the running
/// total of that kind (accepted or rejected).
fn count_input(stats: &Mutex<LoopStats>, accepted: bool) -> u64 {
    stats.lock().map_or(0, |mut s| {
        if accepted {
            s.inputs_accepted += 1;
            s.inputs_accepted
        } else {
            s.inputs_rejected += 1;
            s.inputs_rejected
        }
    })
}

/// Trace only the first 20 inputs, then every 100th (a drag sends many).
#[must_use]
pub fn should_trace(count: u64) -> bool {
    count <= 20 || count.is_multiple_of(100)
}

/// One `CIV_GPU3D_TRACE` line of an input call.
#[must_use]
pub fn input_trace_line(sender: &str, parsed: &Result<WindowInput, String>, count: u64) -> String {
    match parsed {
        Ok(input) => format!("input #{count} from {sender:?} accepted: {input:?}"),
        Err(e) => format!("input #{count} from {sender:?} rejected: {e}"),
    }
}

/// Sender filter and payload parsing of [`accept_input`] (no Tauri needed).
///
/// Pointer, wheel and key input comes only from the 3D window; the `main`
/// window, where the HTML panels are, may only ask for a camera focus
/// ([`WindowInput::is_focus_request`], R-CLAUDE-R3D-D2-FOCUSHEX-UI-20261223)
/// and send the keys of the cameras and of a battle ([`WindowInput::is_main_key`],
/// R-CLAUDE-R3D-D2-KLAWISZE-FOKUS-MAIN-20261223) and the Escape that none of
/// its panels took ([`WindowInput::is_escape`]). The interface state of the
/// map ([`map_ui::MapUi`]) comes only from `main`.
///
/// # Errors
///
/// Foreign sender or malformed payload.
pub fn parse_input(sender: &str, input: serde_json::Value) -> Result<WindowInput, String> {
    let rejected = || format!("gpu3d: input from window {sender:?} rejected");
    let from_ui = sender == UI_WINDOW_LABEL;
    if !from_ui && !listens_as_input(sender) {
        return Err(rejected());
    }
    let input: WindowInput = serde_json::from_value(input)
        .map_err(|e| format!("gpu3d: bad {INPUT_EVENT} payload: {e}"))?;
    let of_main = matches!(input, WindowInput::MapUi(_));
    let shared = input.is_focus_request() || input.is_main_key() || input.is_escape();
    if from_ui != of_main && !(from_ui && shared) {
        return Err(rejected());
    }
    Ok(input)
}

/// Whether the separate 3D window works (loop running, window alive).
#[must_use]
pub fn is_available<R: Runtime>(app: &AppHandle<R>) -> bool {
    let phase_ok = app
        .try_state::<Gpu3dHandle>()
        .is_some_and(|h| h.is_available());
    phase_ok && app.get_webview_window(WINDOW_LABEL).is_some()
}

/// Shows and focuses (3D) or hides (2D) the 3D window. "Close" is a hide:
/// destroying the window would end the render loop and its surface.
///
/// # Errors
///
/// No 3D window, or the window call failed.
pub fn apply_view<R: Runtime>(app: &AppHandle<R>, view: MapView) -> Result<(), String> {
    let window = app
        .get_webview_window(WINDOW_LABEL)
        .ok_or_else(|| format!("window {WINDOW_LABEL} does not exist"))?;
    match view {
        MapView::ThreeD => window.show().and_then(|()| window.unminimize()).map(|()| {
            // The order of the windows follows the loading board of `main`
            // (`board_order`): `main` stays on top until the first frame.
            board_order::apply(app, board_order::Event::View3d);
            // Lazy surface: the show request is handled by the event loop
            // later, so try after it (and again on window events).
            let app = app.clone();
            let _ = window.run_on_main_thread(move || attempt_surface(&app));
        }),
        MapView::TwoD => window
            .hide()
            .map(|()| board_order::apply(app, board_order::Event::View2d)),
    }
    .map_err(|e| format!("{WINDOW_LABEL}: {e}"))
    .inspect(|()| panel_window::sync_soon(app))
}

/// Stores 2D when the player closed the 3D window. After a `failure` the
/// choice of the player stays: the next start tries 3D again.
fn store_2d(dir: &Path, failure: Option<&str>) -> Result<(), settings::SettingsError> {
    if failure.is_some() {
        return Ok(());
    }
    settings::write_map_view(dir, MapView::TwoD.as_str()).map(drop)
}

/// The player closed the 3D window or it cannot go on (`failure`): hide it,
/// store the choice of the player ([`store_2d`]) and tell `main`.
fn switch_to_2d<R: Runtime>(window: &WebviewWindow<R>, failure: Option<&str>) {
    if let Some(reason) = failure {
        eprintln!("gpu3d: 3D view off in this session, back to 2D: {reason}");
        log::error!("gpu3d: 3D view off in this session, back to 2D: {reason}");
    }
    if let Err(e) = window.hide() {
        log::warn!("gpu3d: hide {WINDOW_LABEL}: {e}");
    }
    let app = window.app_handle();
    // Without the 3D window `main` keeps the focus, whatever the board did.
    board_order::apply(app, board_order::Event::View2d);
    panel_window::sync_soon(app);
    if let Ok(dir) = settings::config_dir_of(app) {
        if let Err(e) = store_2d(&dir, failure) {
            log::warn!("gpu3d: store map view: {}", e.message);
        }
    }
    let _ = app.emit_to("main", VIEW_CHANGED_EVENT, MapView::TwoD.as_str());
}

/// `setup` hook of the app: window, surface, render thread.
///
/// A failure here is reported on stderr and the game starts without 3D: the
/// feature must never stop the HTML game from opening.
///
/// # Errors
///
/// Never; every failure is logged (kept as a `Result` for the Tauri hook).
pub fn setup(app: &mut tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    if let Err(e) = try_setup(app) {
        eprintln!("gpu3d: disabled: {e}");
        log::error!("gpu3d: disabled: {e}");
    }
    Ok(())
}

/// Whether the 3D view is offered on this system. Not on macOS: a transparent
/// webview needs Tauri's `macos-private-api`, and the window was never run there.
fn supported(macos: bool) -> Result<(), String> {
    if macos {
        return Err("the 3D window is not offered on macOS".to_owned());
    }
    Ok(())
}

fn try_setup(app: &mut tauri::App) -> Result<(), String> {
    supported(cfg!(target_os = "macos"))?;
    let target = Target::parse(std::env::var("CIV_GPU3D_TARGET").ok().as_deref());
    let autopilot = parse_autopilot(
        std::env::var("CIV_GPU3D_AUTOPILOT").ok().as_deref(),
        std::env::var("CIV_GPU3D_FRAMES").ok().as_deref(),
        std::env::var("CIV_GPU3D_OUT").ok().as_deref(),
    );
    let window = window_for(app, target)?;
    let instance = make_instance(&window);
    let (tx, rx) = mpsc::channel();
    let stats = Arc::new(Mutex::new(LoopStats::default()));
    let engine = Arc::clone(&app.state::<EngineStateHandle>().0);
    let siege = SiegeInbox::default();
    let handle_for_exit = app.handle().clone();
    let on_done: Option<Box<dyn FnOnce() + Send>> = autopilot
        .as_ref()
        .map(|_| Box::new(move || handle_for_exit.exit(0)) as Box<dyn FnOnce() + Send>);
    let start = PendingStart {
        instance,
        engine,
        siege: siege.clone(),
        rx,
        autopilot: autopilot.clone(),
        on_done,
    };
    let deferred = surface::deferred(target == Target::SeparateWindow, cfg!(target_os = "linux"));
    let (slot, join) = if deferred {
        // Linux/GTK: the hidden window has no raw handle yet and `show()` is
        // asynchronous; the surface is created in `attempt_surface` once the
        // window is shown. 3D is offered only if an adapter exists at all.
        let options = wgpu::RequestAdapterOptions {
            power_preference: wgpu::PowerPreference::from_env().unwrap_or_default(),
            ..Default::default()
        };
        pollster::block_on(start.instance.request_adapter(&options))
            .map_err(|e| format!("request_adapter: {e}"))?;
        (
            SurfaceSlot {
                phase: SurfacePhase::default(),
                start: Some(start),
            },
            None,
        )
    } else {
        // Windows/macOS/`main`: eager surface on the main thread (setup),
        // required on macOS; a failure disables 3D as before.
        let join = create_and_spawn(&window, start, &stats).map_err(|(_, e)| e)?;
        (
            SurfaceSlot {
                phase: SurfacePhase::Ready,
                start: None,
            },
            Some(join),
        )
    };

    // Camera (KAMERA-B): DPI first, so the start rect is in CSS pixels.
    if let Ok(scale) = window.scale_factor() {
        let _ = tx.send(LoopCmd::Input(WindowInput::ScaleFactor { scale }));
    }
    let events_tx = tx.clone();
    let separate = target == Target::SeparateWindow;
    let events_window = window.clone();
    window.on_window_event(move |event| {
        // Lazy surface: the window is realized once it really is shown;
        // these events arrive after that (main thread).
        if deferred
            && matches!(
                event,
                WindowEvent::Resized(_)
                    | WindowEvent::Moved(_)
                    | WindowEvent::Focused(true)
                    | WindowEvent::ScaleFactorChanged { .. }
            )
        {
            attempt_surface(events_window.app_handle());
        }
        on_event(event, &events_tx, separate, &events_window);
    });
    if let Some(ui) = app.get_webview_window(UI_WINDOW_LABEL).filter(|_| separate) {
        let ui_tx = tx.clone();
        ui.on_window_event(move |event| {
            for input in ui_window_inputs(event) {
                let _ = ui_tx.send(LoopCmd::Input(input));
            }
        });
    }
    // Pointer, wheel and keys: Tauri has no such window events (they belong
    // to the webview), so they arrive through the command `gpu3d_input`
    // ([`accept_input`], sender-checked).
    let panels = siege.panels().clone();
    app.manage(siege);
    app.manage(panel_window::PanelWindow::new(move |battle, input| {
        panels.accept(battle, input)
    }));
    app.manage(Gpu3dHandle {
        tx: Mutex::new(tx.clone()),
        join: Mutex::new(join),
        stats,
        surface: Mutex::new(slot),
    });
    if target == Target::SeparateWindow {
        let view = if autopilot.is_some() {
            MapView::ThreeD
        } else {
            let stored = settings::config_dir_of(app.handle())
                .ok()
                .and_then(|dir| settings::read_map_view(&dir));
            MapView::effective(stored, true)
        };
        apply_view(app.handle(), view)?;
    }
    if autopilot.is_some() {
        let generation = create_autopilot_session(app)?;
        let _ = tx.send(LoopCmd::SessionChanged { generation });
    }
    Ok(())
}

/// Camera inputs caused by an event of the `main` (UI) window: taking the
/// focus releases the pan keys held in the 3D window
/// ([`camera::release_pan_keys`]). The other direction: [`focus_inputs`].
fn ui_window_inputs(event: &WindowEvent) -> Vec<WindowInput> {
    match event {
        WindowEvent::Focused(true) => camera::release_pan_keys().collect(),
        _ => Vec::new(),
    }
}

/// Camera inputs of a focus change of the window with the surface. The
/// `separate` 3D window taking the focus releases the pan keys pressed in
/// `main`, whose `keyup` may reach neither webview.
fn focus_inputs(focused: bool, separate: bool) -> Vec<WindowInput> {
    let mut inputs = Vec::new();
    if focused && separate {
        inputs.extend(camera::release_pan_keys());
    }
    inputs.push(WindowInput::Focus { focused });
    inputs
}

/// Forwards one window event to the render loop.
fn on_event<R: Runtime>(
    event: &WindowEvent,
    events_tx: &Sender<LoopCmd>,
    separate: bool,
    window: &WebviewWindow<R>,
) {
    match event {
        WindowEvent::Resized(s) => {
            let _ = events_tx.send(LoopCmd::Resize {
                width: s.width,
                height: s.height,
            });
        }
        WindowEvent::ScaleFactorChanged { scale_factor, .. } => {
            let _ = events_tx.send(LoopCmd::Input(WindowInput::ScaleFactor {
                scale: *scale_factor,
            }));
        }
        WindowEvent::Focused(focused) => {
            for input in focus_inputs(*focused, separate) {
                let _ = events_tx.send(LoopCmd::Input(input));
            }
        }
        // Closing the separate window only hides it (= switch to 2D), so the
        // 3D view can be shown again; the loop ends with the app.
        WindowEvent::CloseRequested { api, .. } if separate => {
            api.prevent_close();
            switch_to_2d(window, None);
        }
        WindowEvent::CloseRequested { .. } | WindowEvent::Destroyed => {
            let _ = events_tx.send(LoopCmd::Shutdown);
        }
        _ => {}
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn target_defaults_to_the_separate_window() {
        assert_eq!(Target::parse(None), Target::SeparateWindow);
        assert_eq!(Target::parse(Some("window")), Target::SeparateWindow);
        assert_eq!(Target::parse(Some(" MAIN ")), Target::MainWindow);
        assert_eq!(Target::SeparateWindow.label(), "map3d");
        assert_eq!(Target::MainWindow.label(), "main");
    }

    /// macOS keeps the 2D map; Windows and Linux offer the 3D window.
    #[test]
    fn the_3d_view_is_not_offered_on_macos() {
        assert_eq!(supported(false), Ok(()));
        assert!(supported(true).unwrap_err().contains("macOS"));
    }

    #[test]
    fn input_command_rejects_foreign_senders_and_bad_payloads() {
        let ok = serde_json::json!({ "kind": "keyDown", "key": "w" });
        assert_eq!(
            parse_input(WINDOW_LABEL, ok.clone()),
            Ok(WindowInput::KeyDown { key: "w".into() })
        );
        // `main`: `main_window_input_is_a_closed_list`.
        for sender in ["Main", "", "MAP3D", "map3d "] {
            let err = parse_input(sender, ok.clone()).unwrap_err();
            assert!(err.contains("rejected"), "{sender:?}: {err}");
        }
        let err = parse_input(WINDOW_LABEL, serde_json::json!({ "kind": "teleport" })).unwrap_err();
        assert!(err.contains("bad"), "{err}");
    }

    /// The payloads of `frontend-v2/src/controller/cameraFocus.ts` (fixture
    /// checked by `cameraFocus.test.mjs`), sent by `main`, move the camera to
    /// the hex.
    #[test]
    fn ui_focus_payloads_from_main_set_the_camera_target() {
        let payloads: Vec<serde_json::Value> =
            serde_json::from_str(include_str!("testdata/ui-focus.json")).expect("fixture");
        let mut rig = camera::CameraRig::new(1280, 800);
        rig.set_map(168, 120, 1);
        let start = rig.focus_state().unwrap();
        for payload in &payloads {
            let input = parse_input("main", payload.clone()).expect("focus accepted from main");
            assert_eq!(
                parse_input(WINDOW_LABEL, payload.clone()),
                Ok(input.clone())
            );
            assert!(parse_input("other", payload.clone()).is_err());
            let before = rig.focus_state().unwrap();
            rig.apply(&input);
            let now = rig.focus_state().unwrap();
            match input {
                WindowInput::FocusHex { q, r, dist } => {
                    let (x, z) = civ_renderer::pick::hex::axial_to_world_f(
                        f64::from(q),
                        f64::from(r),
                        civ_renderer::pick::hex::HEX_R,
                    );
                    assert!((now.x - x).abs() < 1e-9 && (now.z - z).abs() < 1e-9);
                    assert!((now.dist - dist.unwrap_or(before.dist)).abs() < 1e-9);
                }
                WindowInput::SaveFocus => assert_eq!(now, before),
                other => assert_eq!((other, now), (WindowInput::RestoreFocus, start)),
            }
        }
        for kind in ["mouseUp", "cursorLeft"] {
            let err = parse_input("main", serde_json::json!({ "kind": kind })).unwrap_err();
            assert!(err.contains("rejected"), "{err}");
        }
    }

    #[test]
    fn input_is_taken_only_from_the_map3d_window() {
        assert!(listens_as_input(WINDOW_LABEL));
        assert!(!listens_as_input("main"));
        assert!(!listens_as_input(""));
        assert_eq!(
            serde_json::to_value(input_target()).expect("serialises"),
            serde_json::json!({ "kind": "WebviewWindow", "label": "map3d" })
        );
        assert_eq!(PAGE_PATH, "map3d/index.html");
    }

    #[test]
    fn autopilot_is_opt_in_and_parses_its_settings() {
        assert!(parse_autopilot(None, Some("5"), None).is_none());
        assert!(parse_autopilot(Some("0"), None, None).is_none());
        let p = parse_autopilot(Some("1"), None, None).expect("on");
        assert_eq!((p.frames, p.out_dir), (120, PathBuf::from("gpu3d-out")));
        let p = parse_autopilot(Some("1"), Some("30"), Some("/tmp/x")).expect("on");
        assert_eq!((p.frames, p.out_dir), (30, PathBuf::from("/tmp/x")));
        let p = parse_autopilot(Some("1"), Some("zero"), None).expect("on");
        assert_eq!(p.frames, 120, "bad frame count falls back to the default");
        let p = parse_autopilot(Some("1"), Some("0"), None).expect("on");
        assert_eq!(
            p.frames, 120,
            "zero frames would end before the first scene"
        );
    }

    /// R-CLAUDE-R3D-WEJSCIE-DIAG: the payloads `input.js` hands to
    /// `invoke('gpu3d_input')` (fixture checked by the node test
    /// `frontend-v2/src/map3d/map3dInput.test.mjs`) pass the sender filter of
    /// the `map3d` window and move the camera (`CameraRig` -> `CameraInput`).
    #[test]
    fn page_payloads_reach_camera_input() {
        let payloads: Vec<serde_json::Value> =
            serde_json::from_str(include_str!("testdata/map3d-input.json")).expect("fixture");
        let mut rig = camera::CameraRig::new(1280, 800);
        rig.set_map(20, 12, 1);
        let mut moved = 0;
        for payload in &payloads {
            let input = parse_input(WINDOW_LABEL, payload.clone()).expect("map3d input accepted");
            moved += usize::from(rig.apply(&input));
        }
        assert!(moved > 0, "page input never reached the camera");
    }

    /// R-CLAUDE-R3D-D2-AWARIA-GPU-20261225: a failure of the 3D window keeps
    /// the choice of the player, closing the window is a choice.
    #[test]
    fn only_the_player_stores_2d() {
        let dir = std::env::temp_dir().join(format!("civ-gpu3d-2d-{}", std::process::id()));
        std::fs::create_dir_all(&dir).expect("dir");
        store_2d(&dir, Some("device lost")).expect("failure");
        assert_eq!(settings::read_map_view(&dir), None, "no choice yet");
        settings::write_map_view(&dir, "3d").expect("choice");
        store_2d(&dir, Some("device lost")).expect("failure");
        let stored = settings::read_map_view(&dir);
        assert_eq!(stored, Some(MapView::ThreeD));
        // This session shows 2D, the next one tries 3D again.
        let mut phase = SurfacePhase::Ready;
        phase.fail("device lost".into());
        let now = MapView::effective(stored, phase.is_available());
        let next = MapView::effective(stored, SurfacePhase::default().is_available());
        assert_eq!((now, next), (MapView::TwoD, MapView::ThreeD));
        store_2d(&dir, None).expect("closed");
        assert_eq!(settings::read_map_view(&dir), Some(MapView::TwoD));
        std::fs::remove_dir_all(dir).expect("clean");
    }

    /// The callers of `switch_to_2d` need a running app, so their arguments
    /// are read from the source: `None` only for the close button.
    #[test]
    fn failures_are_not_reported_as_a_choice_of_the_player() {
        let source = include_str!("mod.rs").replace("\r\n", "\n");
        let code = source
            .split("#[cfg(test)]\nmod tests")
            .next()
            .expect("code");
        let failure = "switch_to_2d(&window, Some(&reason));";
        assert_eq!(code.matches("switch_to_2d(").count(), 3);
        assert_eq!(code.matches(failure).count(), 2);
        let closed = "api.prevent_close();\n            switch_to_2d(window, None);";
        assert!(code.contains(closed));
        assert!(!code.contains("write_map_view(&"));
    }

    /// The shape `main.ts` reads from [`FIRST_FRAME_EVENT`].
    #[test]
    fn the_first_frame_signal_carries_the_session_generation() {
        assert_eq!(
            first_frame_payload(7),
            serde_json::json!({ "sessionGeneration": 7 })
        );
    }

    /// The window events call [`board_order::apply`] (the order itself is
    /// tested in `board_order`). The callers need a running app, so the calls
    /// are counted in the source: each event site and no old direct call.
    #[test]
    fn window_events_go_through_the_board_order() {
        let source = include_str!("mod.rs").replace("\r\n", "\n");
        let code = source
            .split("#[cfg(test)]\nmod tests")
            .next()
            .expect("code");
        let count = |call: &str| code.matches(call).count();
        let expected = [
            ("board_order::apply(app, board_order::Event::View3d);", 1),
            ("board_order::apply(app, board_order::Event::View2d)", 2),
            ("board_order::apply(app, board_order::Event::Raise3d);", 1),
            ("board_order::apply(app, board_order::Event::Board(up));", 1),
            (
                "board_order::apply(&front_app, board_order::Event::FirstFrame);",
                1,
            ),
            ("board_order::front(", 0),
            ("board_order::clear(", 0),
            ("board_order::set_board_up(", 0),
        ];
        for (call, times) in expected {
            assert_eq!(count(call), times, "{call}");
        }
    }

    /// `main` must not offer a 3D view without a render thread.
    #[test]
    fn a_failed_render_thread_ends_the_3d_view_of_the_session() {
        let handle = Gpu3dHandle {
            tx: Mutex::new(mpsc::channel().0),
            join: Mutex::new(None),
            stats: Arc::default(),
            surface: Mutex::new(SurfaceSlot {
                phase: SurfacePhase::Ready,
                start: None,
            }),
        };
        assert!(handle.is_available());
        handle.fail("device lost");
        assert!(!handle.is_available());
        // The way from the thread to the handle needs a running app.
        let source = include_str!("mod.rs").replace("\r\n", "\n");
        let body = |head: &str| {
            let from = source.split(head).nth(1).expect("function");
            let body = from.split("\n}\n").next().expect("body");
            body.split_whitespace().collect::<Vec<_>>().join(" ")
        };
        let failed = body("\nfn thread_failed<");
        let told =
            "if let Some(handle) = main.try_state::<Gpu3dHandle>() { handle.fail(&reason); }";
        assert!(failed.contains(told), "{failed}");
        let asked = body("\npub fn is_available<");
        assert!(asked.contains(".is_some_and(|h| h.is_available())"));
        let start = body("\nfn create_and_spawn<");
        for part in [
            "renew: Box::new(move || renew_surface(&renew_app, label)),",
            "on_failed: Box::new(move |reason| thread_failed(&failed_app, reason)),",
        ] {
            assert!(start.contains(part), "{part}");
        }
    }

    /// A message of a click and the panels of a battle reach the window over
    /// the 3D window through one state; every other event goes to `main`.
    #[test]
    fn a_message_and_the_panels_reach_the_window_over_the_map() {
        use battle_panels::{Field, Panels, Tempo, Viewport};
        use state_event::MainEvent;

        let (over, states) = mpsc::channel();
        let (emit, emitted) = mpsc::channel();
        let (show_hint, to_main) = ways_to_windows(
            move |state| over.send(state).expect("state"),
            move |event| emit.send(event).is_ok(),
        );
        let state = || states.try_recv().expect("a state").expect("shown");

        show_hint(hint::Hint::target_hidden());
        let first = state();
        assert_eq!(first["hint"]["key"], "mh-target-hidden");
        // No battle: the message stays on the screen.
        assert!(to_main(MainEvent::BattlePanels(None)));
        assert_eq!(state()["hint"], first["hint"]);

        let panels = Panels {
            siege: None,
            battle: 4,
            tempo: Tempo {
                paused: false,
                speed_idx: 1,
                speed_max: 3,
                speed_mul: 1.0,
            },
            field: Field {
                cols: 1,
                rows: 1,
                terrain: "0".into(),
            },
            units: Vec::new(),
            viewport: Viewport {
                col_min: 0,
                row_min: 0,
                col_max: 1,
                row_max: 1,
            },
            turn: 1,
            labels: Default::default(),
            camera: None,
            card: None,
            cursor: None,
        };
        assert!(to_main(MainEvent::BattlePanels(Some(Box::new(panels)))));
        let battle = state();
        assert_eq!(battle["battle"], 4);
        assert!(battle["hint"].is_null(), "the battle covers the message");

        assert!(emitted.try_recv().is_err(), "nothing of this for main");
        assert!(to_main(MainEvent::state_changed(7)));
        assert_eq!(emitted.try_recv(), Ok(MainEvent::state_changed(7)));
        assert!(states.try_recv().is_err(), "not a state of the window");
    }

    /// The tooltip of the veteran stars goes to the window over the 3D window,
    /// not to `main`.
    #[test]
    fn the_veteran_tooltip_reaches_the_window_over_the_map() {
        use state_event::MainEvent;

        let (over, states) = mpsc::channel();
        let (emit, emitted) = mpsc::channel();
        let (_, to_main) = ways_to_windows(
            move |state| over.send(state).expect("state"),
            move |event| emit.send(event).is_ok(),
        );
        let tip = hint::VeteranTip::new(3, (4.0, 5.0)).expect("tip");
        assert!(to_main(MainEvent::VeteranTip(Some(tip))));
        let shown = states.try_recv().expect("a state").expect("shown");
        assert_eq!(shown["veteranTip"]["pct"], 20);
        assert!(to_main(MainEvent::VeteranTip(None)));
        let gone = states.try_recv().expect("a state").expect("told");
        assert!(gone["veteranTip"].is_null());
        assert!(emitted.try_recv().is_err(), "nothing of this for main");
    }

    /// Both ways need a running app, so what [`create_and_spawn`] gives to them
    /// and to the render thread is read from the source.
    #[test]
    fn the_render_thread_gets_the_ways_to_both_windows() {
        let source = include_str!("mod.rs").replace("\r\n", "\n");
        let from = source.split("\nfn create_and_spawn<").nth(1);
        let body = from.expect("function").split("\n}\n").next().expect("body");
        let body = body.split_whitespace().collect::<Vec<_>>().join(" ");
        for part in [
            "let (show_hint, to_main) = ways_to_windows(",
            "move |state| panel_window::update(&over_app, state, stored_language(&over_app)),",
            "app.emit_to(UI_WINDOW_LABEL, name, event)",
            "autopilot, to_main, battle_to_main, cursor_to_window, show_hint, renew:",
        ] {
            assert!(body.contains(part), "{part}");
        }
    }

    /// World step of one web frame at `dist`: `keyPanSpeed * (dist / 30)`
    /// (`camera.ts:276`), `keyPanSpeed: 0.3` (`main.ts:2200`).
    fn web_step(dist: f64) -> f64 {
        0.3 * (dist / 30.0)
    }

    /// Moves of one frame of `dt` seconds.
    fn frame(rig: &mut camera::CameraRig, dt: f64) -> (f64, f64) {
        let a = rig.focus_state().expect("camera");
        rig.tick(dt);
        let b = rig.focus_state().expect("camera");
        assert!((a.dist - b.dist).abs() < 1e-12, "keys never zoom");
        (b.x - a.x, b.z - a.z)
    }

    fn assert_move(got: (f64, f64), want: (f64, f64), what: &str) {
        assert!(
            (got.0 - want.0).abs() < 1e-9 && (got.1 - want.1).abs() < 1e-9,
            "{what}: moved {got:?}, web {want:?}"
        );
    }

    /// The keyboard session `input.js` sent (from DOM events, checked by
    /// `map3dInput.test.mjs`): `(payload, web pan direction of the frame after
    /// it)`, directions of `camera.ts:278-281`.
    fn key_session() -> Vec<(serde_json::Value, (f64, f64))> {
        const IDLE: (f64, f64) = (0.0, 0.0);
        const UP: (f64, f64) = (0.0, -1.0);
        const DOWN: (f64, f64) = (0.0, 1.0);
        const LEFT: (f64, f64) = (-1.0, 0.0);
        const RIGHT: (f64, f64) = (1.0, 0.0);
        const UP_RIGHT: (f64, f64) = (1.0, -1.0);
        const DOWN_RIGHT: (f64, f64) = (1.0, 1.0);
        let want = [
            // w and a repeated ArrowUp: one speed. Then ArrowUp released, blur
            // and cursor left with w held, Shift+w released as "W".
            [UP, UP, UP, UP, UP, IDLE].as_slice(),
            // The arrows, a, Ctrl+S, Shift+D released as "d".
            &[UP, IDLE, DOWN, IDLE, LEFT, IDLE, RIGHT, IDLE],
            &[LEFT, IDLE, DOWN, IDLE, RIGHT, IDLE],
            // Press w, d, s (w and s cancel); release w, s, d.
            &[UP, UP_RIGHT, RIGHT, DOWN_RIGHT, RIGHT, IDLE],
            // Not camera keys in the web: + - = _ q e Space Home PageUp Shift.
            &[IDLE; 10],
        ]
        .concat();
        let payloads: Vec<serde_json::Value> =
            serde_json::from_str(include_str!("testdata/map3d-input.json")).expect("fixture");
        let keys = &payloads[5..];
        assert_eq!(keys.len(), want.len(), "fixture and web table differ");
        keys.iter().cloned().zip(want).collect()
    }

    #[test]
    fn page_keys_pan_the_camera_like_the_web() {
        for dist in [22.0, 60.0] {
            // One web frame (1/60 s), then the time-scaled pan of the port
            // (P4-11 Q2): 1/30 s = 2 web frames, a hitch counts at most 0.1 s.
            for (dt, frames) in [(1.0 / 60.0, 1.0), (1.0 / 30.0, 2.0), (1.0, 6.0)] {
                let mut rig = camera::CameraRig::new(1280, 800);
                rig.set_map(168, 120, 1);
                rig.focus_hex(40, 33, Some(dist));
                let step = web_step(dist) * frames;
                for (i, (payload, dir)) in key_session().into_iter().enumerate() {
                    let input = parse_input(WINDOW_LABEL, payload.clone()).expect("accepted");
                    assert!(!rig.apply(&input), "a key alone moves nothing");
                    assert_move(
                        frame(&mut rig, dt),
                        (dir.0 * step, dir.1 * step),
                        &format!("key event {i} {payload}, dist {dist}, dt {dt}"),
                    );
                }
            }
        }
    }

    /// Web: a new game builds a new controller with no keys (`main.ts:44867`);
    /// the repeated `keydown` of a key still held pans again.
    #[test]
    fn held_key_pans_again_in_a_new_session_from_its_repeat() {
        let (repeat, _) = key_session().swap_remove(1);
        assert_eq!(repeat["key"], "ArrowUp", "the repeat event of the fixture");
        let repeat = parse_input(WINDOW_LABEL, repeat).expect("accepted");
        let mut rig = camera::CameraRig::new(1280, 800);
        rig.set_map(168, 120, 1);
        rig.apply(&repeat);
        rig.set_map_focus(168, 120, 2, Some((40, 33)));
        assert_move(frame(&mut rig, 1.0 / 60.0), (0.0, 0.0), "new controller");
        rig.apply(&repeat);
        assert_move(frame(&mut rig, 1.0 / 60.0), (0.0, -0.22), "repeat");
    }

    /// Web `cityUxFrame.ts:131-146`: with the city panel open the left/right
    /// arrows switch cities and do not pan; every other camera key pans.
    #[test]
    fn city_panel_takes_the_left_right_arrows() {
        let press = |rig: &mut camera::CameraRig, kind: &str, key: &str| {
            let payload = serde_json::json!({ "kind": kind, "key": key });
            rig.apply(&parse_input(WINDOW_LABEL, payload).expect("accepted"));
        };
        let ui = |rig: &mut camera::CameraRig, payload: serde_json::Value| {
            rig.apply(&parse_input("main", payload).expect("focus request"));
        };
        let mut rig = camera::CameraRig::new(1280, 800);
        rig.set_map(168, 120, 1);
        ui(&mut rig, serde_json::json!({ "kind": "saveFocus" }));
        ui(
            &mut rig,
            serde_json::json!({ "kind": "focusHex", "q": 40, "r": 33, "dist": 30.0 }),
        );
        let s = web_step(30.0);
        for (key, want) in [
            ("ArrowLeft", (0.0, 0.0)),
            ("ArrowRight", (0.0, 0.0)),
            ("ArrowUp", (0.0, -s)),
            ("ArrowDown", (0.0, s)),
            ("a", (-s, 0.0)),
            ("d", (s, 0.0)),
        ] {
            press(&mut rig, "keyDown", key);
            assert_move(frame(&mut rig, 1.0 / 60.0), want, key);
            press(&mut rig, "keyUp", key);
        }
        // Closed panel: the arrows pan; a key held before the panel opens
        // pans on and its release still counts.
        ui(&mut rig, serde_json::json!({ "kind": "restoreFocus" }));
        rig.focus_hex(40, 33, Some(30.0));
        press(&mut rig, "keyDown", "ArrowLeft");
        assert_move(frame(&mut rig, 1.0 / 60.0), (-s, 0.0), "panel closed");
        ui(&mut rig, serde_json::json!({ "kind": "saveFocus" }));
        assert_move(frame(&mut rig, 1.0 / 60.0), (-s, 0.0), "held before");
        press(&mut rig, "keyUp", "ArrowLeft");
        assert_move(frame(&mut rig, 1.0 / 60.0), (0.0, 0.0), "released");
    }

    /// The UI window taking the focus ends the pan (its webview gets the
    /// `keyup`); its other events do nothing to the camera.
    #[test]
    fn ui_window_focus_releases_the_pan_keys() {
        assert!(ui_window_inputs(&WindowEvent::Focused(false)).is_empty());
        assert!(ui_window_inputs(&WindowEvent::Destroyed).is_empty());
        for key in [
            "w",
            "a",
            "s",
            "d",
            "ArrowUp",
            "ArrowDown",
            "ArrowLeft",
            "ArrowRight",
        ] {
            let mut rig = camera::CameraRig::new(1280, 800);
            rig.set_map(168, 120, 1);
            let down = serde_json::json!({ "kind": "keyDown", "key": key });
            rig.apply(&parse_input(WINDOW_LABEL, down).expect("accepted"));
            assert!(rig.tick(1.0 / 60.0), "{key} pans");
            for input in ui_window_inputs(&WindowEvent::Focused(true)) {
                rig.apply(&input);
            }
            assert!(!rig.tick(1.0 / 60.0), "{key} released");
        }
    }

    /// One step of `testdata/main-keys.json`. The node test
    /// `main.cameraKeys.test.mjs` plays the same steps as DOM events on the
    /// real `main.ts` and `input.js` and checks that they send `sent`.
    #[derive(serde::Deserialize)]
    struct KeyStep {
        /// Window that gets the event.
        window: String,
        event: String,
        #[serde(default)]
        key: String,
        /// Payload of `gpu3d_input`; `None` = the page sends nothing.
        sent: Option<serde_json::Value>,
        /// Web pan direction of the next frame (`camera.ts:278-281`).
        pan: (f64, f64),
    }

    #[test]
    fn main_window_keys_pan_the_camera_like_the_web() {
        let steps: Vec<KeyStep> =
            serde_json::from_str(include_str!("testdata/main-keys.json")).expect("fixture");
        let mut rig = camera::CameraRig::new(1280, 800);
        rig.set_map(168, 120, 1);
        rig.focus_hex(40, 33, Some(30.0));
        let s = web_step(30.0);
        for (i, step) in steps.iter().enumerate() {
            let what = format!("step {i}: {} {} {}", step.window, step.event, step.key);
            let inputs = if step.event == "focus" {
                assert!(step.sent.is_none(), "{what}: focus is a window event");
                if step.window == UI_WINDOW_LABEL {
                    ui_window_inputs(&WindowEvent::Focused(true))
                } else {
                    focus_inputs(true, true)
                }
            } else {
                let sent = step.sent.iter().cloned();
                sent.map(|p| parse_input(&step.window, p).expect(&what))
                    .collect()
            };
            for input in &inputs {
                assert!(!rig.apply(input), "{what}: a key alone moves nothing");
            }
            let want = (step.pan.0 * s, step.pan.1 * s);
            assert_move(frame(&mut rig, 1.0 / 60.0), want, &what);
        }
    }

    /// `main` steers the cameras only with focus requests and the keys of the
    /// map and of a battle.
    #[test]
    fn main_window_input_is_a_closed_list() {
        const PAN: [&str; 12] = [
            "w",
            "a",
            "s",
            "d",
            "W",
            "A",
            "S",
            "D",
            "ArrowUp",
            "ArrowDown",
            "ArrowLeft",
            "ArrowRight",
        ];
        let from_main = |payload: serde_json::Value| parse_input("main", payload);
        for kind in ["keyDown", "keyUp"] {
            for key in PAN {
                let payload = serde_json::json!({ "kind": kind, "key": key });
                assert!(from_main(payload.clone()).is_ok(), "{payload}");
                assert!(parse_input("other", payload).is_err());
            }
            let escape = from_main(serde_json::json!({ "kind": kind, "key": "Escape" }));
            assert_eq!(escape.is_ok(), kind == "keyDown", "Escape {kind}");
            for key in [
                " ", "n", "N", "q", "e", "v", "h", "p", "Home", "PageUp", "Enter", "Tab", "Shift",
                "Control", "F9", "KeyW", "ww", "",
            ] {
                let payload = serde_json::json!({ "kind": kind, "key": key });
                assert!(from_main(payload.clone()).is_err(), "{payload}");
            }
            // The zoom of a battle has no release (`battleScene.ts:3502`).
            for key in ["+", "=", "Add", "-", "_", "Subtract"] {
                let zoom = from_main(serde_json::json!({ "kind": kind, "key": key }));
                assert_eq!(zoom.is_ok(), kind == "keyDown", "{key} {kind}");
            }
        }
        // With the physical key: `code` counts for a battle, `key` for the map.
        for (key, code, down, up) in [
            ("z", "KeyW", true, true),
            ("ф", "KeyA", true, true),
            ("W", "KeyZ", true, true),
            ("ArrowLeft", "Numpad4", true, true),
            ("+", "Equal", true, false),
            ("q", "KeyQ", false, false),
            ("м", "KeyV", false, false),
            ("n", "KeyN", false, false),
            ("Escape", "Escape", false, false),
            (" ", "Space", false, false),
            ("6", "Digit6", false, false),
            ("x", "ArrowUp", false, false),
            ("x", "keyw", false, false),
            ("", "", false, false),
        ] {
            for (kind, ok) in [("codeDown", down), ("codeUp", up)] {
                let payload = serde_json::json!({ "kind": kind, "key": key, "code": code });
                assert_eq!(from_main(payload.clone()).is_ok(), ok, "{payload}");
                assert!(parse_input(WINDOW_LABEL, payload.clone()).is_ok());
                assert!(parse_input("other", payload).is_err());
            }
        }
        for (key, code, ok) in [
            ("v", "", true),
            ("H", "KeyH", true),
            ("p", "KeyP", true),
            ("м", "KeyV", true),
            ("w", "KeyW", false),
            ("i", "KeyI", false),
            ("m", "KeyM", false),
            ("", "", false),
        ] {
            let payload = serde_json::json!({ "kind": "battleKey", "key": key, "code": code });
            assert_eq!(from_main(payload.clone()).is_ok(), ok, "{payload}");
            assert!(parse_input("other", payload).is_err());
        }
        for payload in [
            serde_json::json!({ "kind": "mouseDown", "button": 0, "x": 1.0, "y": 1.0 }),
            serde_json::json!({ "kind": "mouseMove", "x": 1.0, "y": 1.0 }),
            serde_json::json!({ "kind": "mouseUp" }),
            serde_json::json!({ "kind": "mouseRelease", "button": 0, "x": 1.0, "y": 1.0 }),
            serde_json::json!({ "kind": "wheel", "x": 1.0, "y": 1.0, "deltaY": 1.0 }),
            serde_json::json!({ "kind": "focus", "focused": true }),
            serde_json::json!({ "kind": "cursorLeft" }),
            serde_json::json!({ "kind": "resize", "width": 10, "height": 10 }),
            serde_json::json!({ "kind": "scaleFactor", "scale": 2.0 }),
        ] {
            assert!(parse_input(WINDOW_LABEL, payload.clone()).is_ok());
            assert!(from_main(payload.clone()).is_err(), "{payload}");
        }
    }

    /// The 3D window forwards its focus; only a separate window taking it
    /// releases the pan keys (losing it keeps them, web `camera.ts:212`).
    #[test]
    fn map_window_focus_releases_the_pan_keys() {
        let focus = |focused| WindowInput::Focus { focused };
        assert_eq!(focus_inputs(false, true), [focus(false)]);
        assert_eq!(focus_inputs(true, false), [focus(true)]);
        let mut want: Vec<_> = camera::release_pan_keys().collect();
        assert_eq!(want.len(), 8);
        want.push(focus(true));
        assert_eq!(focus_inputs(true, true), want);
    }

    #[test]
    fn input_calls_are_counted_and_traced() {
        let stats = Mutex::new(LoopStats::default());
        assert_eq!(count_input(&stats, true), 1);
        assert_eq!(count_input(&stats, true), 2);
        assert_eq!(count_input(&stats, false), 1);
        let s = stats.lock().unwrap().clone();
        assert_eq!((s.inputs_accepted, s.inputs_rejected), (2, 1));
        assert!(should_trace(1) && should_trace(20) && should_trace(200));
        assert!(!should_trace(21) && !should_trace(150));
        let ok = parse_input(WINDOW_LABEL, serde_json::json!({"kind": "mouseUp"}));
        assert_eq!(
            input_trace_line(WINDOW_LABEL, &ok, 3),
            "input #3 from \"map3d\" accepted: MouseUp"
        );
        let bad = parse_input("main", serde_json::json!({"kind": "mouseUp"}));
        assert!(input_trace_line("main", &bad, 1).contains("rejected"));
    }
}

/// The script that sets the cursor of the map page (`setCursor` of
/// `public/map3d/input.js`, by the name of the kind).
fn cursor_script(kind: map_click::MapCursor) -> String {
    format!(
        "window.civMap3dInput && window.civMap3dInput.setCursor('{}')",
        kind.name()
    )
}

#[cfg(test)]
mod cursor_script_tests {
    use super::cursor_script;
    use super::map_click::MapCursor;

    /// Each kind is the name the page maps to its CSS cursor.
    #[test]
    fn cursor_script_names_each_kind_for_set_cursor() {
        assert_eq!(
            cursor_script(MapCursor::Sword),
            "window.civMap3dInput && window.civMap3dInput.setCursor('sword')"
        );
        assert_eq!(
            cursor_script(MapCursor::EnterCity),
            "window.civMap3dInput && window.civMap3dInput.setCursor('enterCity')"
        );
        assert_eq!(
            cursor_script(MapCursor::Default),
            "window.civMap3dInput && window.civMap3dInput.setCursor('default')"
        );
    }
}
