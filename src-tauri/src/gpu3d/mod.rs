//! Native wgpu 3D window of the game (feature `gpu3d`, OFF by default;
//! R-CLAUDE-R3D-OKNO-A-20261221).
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

pub mod camera;
pub mod pacing;
pub mod present;
pub mod runtime;
pub mod scene;

use std::path::PathBuf;
use std::sync::mpsc::{self, Sender};
use std::sync::{Arc, Mutex};
use std::thread::JoinHandle;

use civ_renderer::gpu::wgpu;
use tauri::{
    AppHandle, EventTarget, Listener, Manager, Runtime, WebviewUrl, WebviewWindow,
    WebviewWindowBuilder, WindowEvent,
};

use crate::bridge::{BridgeRequest, EngineCommand};
use crate::EngineStateHandle;
use camera::{WindowInput, INPUT_EVENT};
use pacing::LoopCmd;
use runtime::{Autopilot, LoopStats, ThreadArgs};

/// Label of the separate 3D window.
pub const WINDOW_LABEL: &str = "map3d";

/// Input page of the separate window (`frontend-v2/public/map3d/`, copied
/// verbatim into `frontendDist` by Vite).
pub const PAGE_PATH: &str = "map3d/index.html";

/// Whether the window `label` is the [`input_target`] (its own events only).
#[must_use]
pub fn listens_as_input(label: &str) -> bool {
    matches!(input_target(), EventTarget::WebviewWindow { label: l } if l == label)
}

/// The only event target whose `gpu3d://input` reaches the camera: the
/// separate 3D window (`input.js` emits with `emitTo` to itself). Events
/// sent with `emitTo` to other windows are not delivered here. Note: Tauri
/// events carry no source, so a global `emit` from another window that has
/// the emit permission still reaches this listener (filter by target only).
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
}

impl Gpu3dHandle {
    /// Sends a command to the render thread (ignored when it already ended).
    pub fn send(&self, cmd: LoopCmd) {
        if let Ok(tx) = self.tx.lock() {
            let _ = tx.send(cmd);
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

/// wgpu instance for a Tauri window.
///
/// Linux/X11: no display handle on the instance (tao hands out a fresh
/// `Display*` on each call, so wgpu would report `MismatchingDisplayHandle`;
/// spike RR-T1 r1/r2). Other platforms keep the window's display handle.
fn make_instance(window: &WebviewWindow) -> wgpu::Instance {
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
            WebviewWindowBuilder::new(app, WINDOW_LABEL, WebviewUrl::App(PAGE_PATH.into()))
                .title("Civ The Game - 3D map")
                .inner_size(1280.0, 800.0)
                .transparent(true)
                .build()
                .map_err(|e| format!("create window {WINDOW_LABEL}: {e}"))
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

/// Listens for [`INPUT_EVENT`] targeted at the 3D window ([`input_target`]);
/// `listen_any` would also take events `emitTo`-ed at other windows.
fn listen_input<R: Runtime>(window: &WebviewWindow<R>, input_tx: Mutex<Sender<LoopCmd>>) {
    if !listens_as_input(window.label()) {
        log::warn!("gpu3d: {INPUT_EVENT} ignored for window {}", window.label());
        return;
    }
    window.listen(INPUT_EVENT, move |event| {
        match serde_json::from_str::<WindowInput>(event.payload()) {
            Ok(input) => {
                if let Ok(tx) = input_tx.lock() {
                    let _ = tx.send(LoopCmd::Input(input));
                }
            }
            Err(e) => log::warn!("gpu3d: bad {INPUT_EVENT} payload: {e}"),
        }
    });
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

fn try_setup(app: &mut tauri::App) -> Result<(), String> {
    let target = Target::parse(std::env::var("CIV_GPU3D_TARGET").ok().as_deref());
    let autopilot = parse_autopilot(
        std::env::var("CIV_GPU3D_AUTOPILOT").ok().as_deref(),
        std::env::var("CIV_GPU3D_FRAMES").ok().as_deref(),
        std::env::var("CIV_GPU3D_OUT").ok().as_deref(),
    );
    let window = window_for(app, target)?;
    let size = window
        .inner_size()
        .map_err(|e| format!("inner_size: {e}"))?;
    let instance = make_instance(&window);
    // The surface is created on the main thread (setup) - required on macOS.
    let surface = instance
        .create_surface(window.clone())
        .map_err(|e| format!("create_surface({}): {e}", target.label()))?;

    let (tx, rx) = mpsc::channel();
    let stats = Arc::new(Mutex::new(LoopStats::default()));
    let engine = Arc::clone(&app.state::<EngineStateHandle>().0);
    let handle_for_exit = app.handle().clone();
    let on_done: Option<Box<dyn FnOnce() + Send>> = autopilot
        .as_ref()
        .map(|_| Box::new(move || handle_for_exit.exit(0)) as Box<dyn FnOnce() + Send>);
    let join = runtime::spawn(ThreadArgs {
        instance,
        surface,
        size: (size.width, size.height),
        engine,
        rx,
        stats: Arc::clone(&stats),
        autopilot: autopilot.clone(),
        on_done,
    })
    .map_err(|e| format!("render thread: {e}"))?;

    // Camera (KAMERA-B): DPI first, so the start rect is in CSS pixels.
    if let Ok(scale) = window.scale_factor() {
        let _ = tx.send(LoopCmd::Input(WindowInput::ScaleFactor { scale }));
    }
    let events_tx = tx.clone();
    window.on_window_event(move |event| match event {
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
            let _ = events_tx.send(LoopCmd::Input(WindowInput::Focus { focused: *focused }));
        }
        WindowEvent::CloseRequested { .. } | WindowEvent::Destroyed => {
            let _ = events_tx.send(LoopCmd::Shutdown);
        }
        _ => {}
    });
    // Pointer, wheel and keys: Tauri has no such window events (they belong
    // to the webview), so they arrive as the app event `gpu3d://input`.
    // Only events targeted at the map3d window (KAMERA-C; was `listen_any`,
    // i.e. from any window). In the main-window mode no page sends them.
    if target == Target::SeparateWindow {
        listen_input(&window, Mutex::new(tx.clone()));
    }
    app.manage(Gpu3dHandle {
        tx: Mutex::new(tx.clone()),
        join: Mutex::new(Some(join)),
        stats,
    });
    if autopilot.is_some() {
        let generation = create_autopilot_session(app)?;
        let _ = tx.send(LoopCmd::SessionChanged { generation });
    }
    Ok(())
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

    #[test]
    fn input_is_taken_only_from_the_map3d_window() {
        assert!(listens_as_input(WINDOW_LABEL));
        assert!(!listens_as_input("main"));
        assert!(!listens_as_input(""));
        // Same shape as `TARGET` in frontend-v2/public/map3d/input.js.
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
}
