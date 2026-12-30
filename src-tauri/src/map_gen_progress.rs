//! D2-33 GEN-STATUS-EKRAN: map generation progress of a `CreateSession` call, forwarded to the webview.
//!
//! The engine reports every generator phase into a sink on the calling thread (`EngineBridge::handle_with_progress`,
//! `rust-port/engine/src/bridge.rs`). This module only turns each report into a Tauri event. It stays out of
//! `lib.rs` on purpose: the bridge contract test expects exactly one `.emit(` (the engine event channel) there.

use civ_engine::domain::map_gen_progress::{MapGenProgress, MapGenProgressSink};
use tauri::{AppHandle, Emitter, Runtime};

/// Tauri event name of one map generation report. Payload: `MapGenProgress` as camelCase JSON
/// (`phaseKey`, `pct`, `phaseNum`, `phaseTotal`).
pub const MAP_GEN_PROGRESS_EVENT: &str = "engine_map_gen_progress";

/// Sink that forwards every report of one bridge call to the webview. A failed emit is ignored: the progress is
/// informative and must not fail the session creation.
pub fn forward_to<R: Runtime>(app: AppHandle<R>) -> MapGenProgressSink {
    Box::new(move |progress: MapGenProgress| {
        let _ = app.emit(MAP_GEN_PROGRESS_EVENT, progress);
    })
}
