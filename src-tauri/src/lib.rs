//! Tauri shell adapter for the Rust engine bridge.
//!
//! The desktop shell owns the application handle and event transport; the
//! command envelope and engine adapter remain in `rust-port/engine/src/bridge.rs`.
//! A real Tauri crate should depend on the engine crate as `civ_engine` and call
//! [`run`] from its binary entry point.

// bridge.rs belongs to rust-port/engine and is included here via #[path]. It uses
// only std APIs available on this crate's rust-version (1.88), so no MSRV lint
// waiver is needed.
#[path = "../../rust-port/engine/src/bridge.rs"]
pub mod bridge;
#[cfg(feature = "gpu3d")]
pub mod gpu3d;
pub mod render_payload;
mod save_slots;
pub mod settings;

use std::sync::{mpsc, Arc, Mutex, PoisonError};

use bridge::{
    BridgeDispatch, BridgeError, BridgeEvent, BridgeRequest, BridgeResponse, BridgeResult,
    CivEngineAdapter, EngineBridge, EngineCommand,
};
use civ_client::{
    ClientError, ClientUiState, RenderFramePayload, RenderMapPayload, RenderUiParams, VIEWER_SEAT,
};
#[cfg(any(feature = "gpu3d", test))]
use civ_client::{RenderSource, SessionRenderFrame, SessionRenderMap};
use civ_engine::domain::playable::{PlayableMapFeatures, PlayableState, PlayableTile};
use civ_view_model::{MapViewDto, RenderLayersDto};
use serde::Serialize;
use tauri::{ipc::Invoke, AppHandle, Emitter, Runtime, State};

/// Tauri-managed owner of the one engine instance used by the window.
pub struct EngineStateHandle(Arc<Mutex<EngineBridge<CivEngineAdapter>>>);

impl Default for EngineStateHandle {
    fn default() -> Self {
        Self(Arc::new(Mutex::new(EngineBridge::new(
            CivEngineAdapter::default(),
        ))))
    }
}

type Engine = EngineBridge<CivEngineAdapter>;

fn lock_engine(engine: &Mutex<Engine>) -> Result<std::sync::MutexGuard<'_, Engine>, BridgeError> {
    engine
        .lock()
        .map_err(|_| BridgeError::internal("engine state lock is poisoned"))
}

#[cfg(test)]
thread_local! {
    /// `(maps, frames)` composed by the engine for this thread.
    static COMPOSED: std::cell::Cell<(u32, u32)> = const { std::cell::Cell::new((0, 0)) };
}

/// One read-only renderer query for the session `generation`.
fn render_query(
    engine: &mut Engine,
    generation: u64,
    number: u64,
    command: EngineCommand,
) -> Result<BridgeResult, BridgeError> {
    let request = BridgeRequest::new(format!("tauri-render-{generation}-{number}"), command)
        .with_session_generation(generation);
    let dispatch = engine.handle(request)?;
    if dispatch.response.session_generation != Some(generation) {
        return Err(BridgeError::internal(format!(
            "render response generation mismatch: expected {generation}, got {:?}",
            dispatch.response.session_generation
        )));
    }
    if !dispatch.events.is_empty() {
        return Err(BridgeError::internal(
            "read-only renderer query unexpectedly emitted an event",
        ));
    }
    Ok(dispatch.response.result)
}

fn query_map(
    engine: &mut Engine,
    generation: u64,
    number: u64,
) -> Result<RenderMapPayload, BridgeError> {
    #[cfg(test)]
    COMPOSED.with(|n| n.set((n.get().0 + 1, n.get().1)));
    match render_query(engine, generation, number, EngineCommand::GetRenderMap)? {
        BridgeResult::RenderMap { map } => Ok(map),
        result => Err(BridgeError::internal(format!(
            "get_render_map returned unexpected result {result:?}"
        ))),
    }
}

fn query_frame(
    engine: &mut Engine,
    generation: u64,
    number: u64,
    seat: Option<u64>,
    ui: Option<RenderUiParams>,
) -> Result<RenderFramePayload, BridgeError> {
    #[cfg(test)]
    COMPOSED.with(|n| n.set((n.get().0, n.get().1 + 1)));
    let command = EngineCommand::GetRenderFrame { seat, ui };
    match render_query(engine, generation, number, command)? {
        BridgeResult::RenderFrame { frame } => Ok(frame),
        result => Err(BridgeError::internal(format!(
            "get_render_frame returned unexpected result {result:?}"
        ))),
    }
}

/// Production RenderSource of the native 3D window using the same EngineBridge
/// instance managed by Tauri. It is bound to the generation returned by the
/// real CreateSession response and validates the generation echoed by both
/// read-only responses.
#[cfg(any(feature = "gpu3d", test))]
struct EngineBridgeRenderSource {
    engine: Arc<Mutex<Engine>>,
    session_generation: u64,
    next_request_id: u64,
}

#[cfg(any(feature = "gpu3d", test))]
impl EngineBridgeRenderSource {
    fn new(engine: Arc<Mutex<Engine>>, session_generation: u64) -> Self {
        Self {
            engine,
            session_generation,
            next_request_id: 0,
        }
    }

    fn map_for_session(
        &mut self,
        expected_generation: u64,
    ) -> Result<SessionRenderMap, BridgeError> {
        if expected_generation != self.session_generation {
            return Err(BridgeError::internal(
                "render map requested for another session",
            ));
        }
        self.next_request_id += 1;
        let mut engine = lock_engine(&self.engine)?;
        Ok(SessionRenderMap {
            session_generation: self.session_generation,
            payload: query_map(&mut engine, self.session_generation, self.next_request_id)?,
        })
    }

    fn frame_for_session(
        &mut self,
        expected_generation: u64,
        seat: Option<u64>,
        ui: Option<RenderUiParams>,
    ) -> Result<SessionRenderFrame, BridgeError> {
        if expected_generation != self.session_generation {
            return Err(BridgeError::internal(
                "render frame requested for another session",
            ));
        }
        self.next_request_id += 1;
        let mut engine = lock_engine(&self.engine)?;
        Ok(SessionRenderFrame {
            session_generation: self.session_generation,
            payload: query_frame(
                &mut engine,
                self.session_generation,
                self.next_request_id,
                seat,
                ui,
            )?,
        })
    }
}

#[cfg(any(feature = "gpu3d", test))]
impl RenderSource for EngineBridgeRenderSource {
    type Error = BridgeError;

    fn render_map(&mut self) -> Result<RenderMapPayload, Self::Error> {
        Ok(self.map_for_session(self.session_generation)?.payload)
    }

    fn render_frame(
        &mut self,
        seat: Option<u64>,
        ui: Option<RenderUiParams>,
    ) -> Result<RenderFramePayload, Self::Error> {
        Ok(self
            .frame_for_session(self.session_generation, seat, ui)?
            .payload)
    }

    fn render_map_for_session(
        &mut self,
        expected_generation: u64,
    ) -> Result<Option<SessionRenderMap>, Self::Error> {
        self.map_for_session(expected_generation).map(Some)
    }

    fn render_frame_for_session(
        &mut self,
        expected_generation: u64,
        seat: Option<u64>,
        ui: Option<RenderUiParams>,
    ) -> Result<Option<SessionRenderFrame>, Self::Error> {
        self.frame_for_session(expected_generation, seat, ui)
            .map(Some)
    }
}

/// The response DTOs of `render_session` without `format`.
/// This is transport data, not a native 3D frame or GPU render result.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
struct RenderSessionSnapshot {
    session_generation: u64,
    map: RenderMapPayload,
    frame: RenderFramePayload,
}

/// Runs one request. `siege` gets the answer of a siege battle command
/// (`true` = `SkipSiegeBattle`) while the engine is still locked: the order of
/// the calls is the order of the engine.
fn handle_request(
    engine: &Mutex<EngineBridge<CivEngineAdapter>>,
    request: BridgeRequest,
    siege: impl FnOnce(bool, &BridgeResponse),
) -> Result<BridgeDispatch, BridgeError> {
    let skip = matches!(request.command, EngineCommand::SkipSiegeBattle);
    let mut engine = lock_engine(engine)?;
    let dispatch = engine.handle(request)?;
    if dispatch.response.siege_battle.is_some() {
        siege(skip, &dispatch.response);
    }
    Ok(dispatch)
}

/// Drops the parts of the state that never leave the shell: the wire form of `EngineState`
/// (`serialize_state_wire` of the bridge) has `tileCount` instead of the tiles and no `features`, but it is
/// made by serializing them first. The JSON is the same: without tiles `tileCount` is `width * height`, so
/// the tiles are dropped only when their number is exactly that.
fn drop_unsent_state(dispatch: &mut BridgeDispatch) {
    fn drop_from(state: &mut PlayableState) {
        let map = &mut state.map;
        if map.tiles.len() as u64 == u64::from(map.width) * u64::from(map.height) {
            map.tiles = Vec::new();
        }
        map.features = PlayableMapFeatures::default();
    }
    if let BridgeResult::State { state } = &mut dispatch.response.result {
        drop_from(state);
    }
    for BridgeEvent::StateChanged { state, .. } in &mut dispatch.events {
        drop_from(state);
    }
}

/// Waits until the main thread has run everything posted to it before this call. An event emitted from the
/// engine thread is only posted to the main thread, and the answer of the command takes another way to the
/// page (the IPC protocol), so without this wait the answer could overtake the event. The caller must not
/// hold the engine lock: the main thread may be waiting for it.
fn after_main_thread<R: Runtime>(app: &AppHandle<R>) {
    let (done, wait) = mpsc::channel::<()>();
    // The closure is dropped unrun when the event loop is gone (app exit): `recv` returns then as well.
    if app
        .run_on_main_thread(move || {
            let _ = done.send(());
        })
        .is_ok()
    {
        let _ = wait.recv();
    }
}

/// The only command the frontend invokes.  Mutating commands return a snapshot
/// and emit `engine_state_changed`; `get_state` returns a snapshot without an
/// event.  The request id is echoed in both response and event for correlation.
/// Runs on the engine thread ([`EngineThread`]).
#[tauri::command]
fn engine_command<R: Runtime>(
    app: AppHandle<R>,
    state: State<'_, EngineStateHandle>,
    request: BridgeRequest,
) -> Result<BridgeResponse, BridgeError> {
    let mut dispatch = handle_request(&state.0, request, |skip, response| {
        // Feature `gpu3d`: the native 3D window shows and runs the siege battle.
        #[cfg(feature = "gpu3d")]
        gpu3d::siege_answer(&app, skip, response);
        #[cfg(not(feature = "gpu3d"))]
        let _ = (skip, response);
    })?;
    drop_unsent_state(&mut dispatch);

    for event in &dispatch.events {
        app.emit(event.channel(), event)
            .map_err(|error| BridgeError::event_emission(error.to_string()))?;
    }
    if !dispatch.events.is_empty() {
        after_main_thread(&app);
    }

    // Feature `gpu3d`: a state change of a session refreshes the native 3D window.
    #[cfg(feature = "gpu3d")]
    if !dispatch.events.is_empty() {
        if let Some(generation) = dispatch.response.session_generation {
            gpu3d::notify_state_changed(&app, generation);
        }
    }

    Ok(dispatch.response)
}

/// Response of `render_session`: the full DTO pair (default, `format` absent) or the
/// compact `format: 2` payload (R-CLAUDE-RENDER-PAYLOAD-A-20261220). Untagged: the JSON
/// of each variant is exactly the variant's own object.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(untagged)]
enum RenderSessionResponse {
    Full(RenderSessionSnapshot),
    Compact(render_payload::CompactRenderSession),
}

/// Errors of the renderer reads keep the text and the code they had when `RenderClient` made them.
fn read_error(error: BridgeError) -> BridgeError {
    BridgeError::internal(ClientError::Source(error).to_string())
}

fn check_map(map: &MapViewDto) -> Result<(), BridgeError> {
    civ_view_model::validate_map(map)
        .map_err(|error| BridgeError::internal(format!("render map: {error}")))
}

fn check_frame(frame: &RenderLayersDto, cells: usize) -> Result<(), BridgeError> {
    let expected = (civ_view_model::CONTRACT_VERSION, cells, cells);
    let actual = (
        frame.contract_version,
        frame.hex_state.len(),
        frame.fog.state.len(),
    );
    if actual == expected {
        return Ok(());
    }
    Err(BridgeError::internal(format!(
        "render frame: (contractVersion, hexState, fog) = {actual:?}, expected {expected:?}"
    )))
}

fn first_frame(engine: &mut Engine, generation: u64) -> Result<RenderFramePayload, BridgeError> {
    let ui = ClientUiState::web_initial().frame_ui;
    query_frame(engine, generation, 2, VIEWER_SEAT, Some(ui)).map_err(read_error)
}

/// Map and frame of the session as the engine composes them, each once, for the seat and the UI state of a
/// fresh `RenderClient`. No renderer scene is built: the answer does not contain any of it.
fn compose_render_session(
    engine: Arc<Mutex<Engine>>,
    session_generation: u64,
) -> Result<(RenderMapPayload, RenderFramePayload), BridgeError> {
    let mut engine = lock_engine(&engine)?;
    let map = query_map(&mut engine, session_generation, 1).map_err(read_error)?;
    check_map(&map.0)?;
    let frame = first_frame(&mut engine, session_generation)?;
    check_frame(&frame.0, map.0.hexes.len())?;
    Ok((map, frame))
}

/// Everything `GetRenderMap` reads from the state.
#[derive(PartialEq)]
struct MapSource {
    width: u16,
    height: u16,
    seed: u32,
    tiles: Vec<PlayableTile>,
    features: PlayableMapFeatures,
}

impl MapSource {
    fn of(state: &PlayableState) -> Self {
        Self {
            width: state.map.width,
            height: state.map.height,
            seed: state.params.seed,
            tiles: state.map.tiles.clone(),
            features: state.map.features.clone(),
        }
    }

    fn is_of(&self, state: &PlayableState) -> bool {
        self.width == state.map.width
            && self.height == state.map.height
            && self.seed == state.params.seed
            && self.tiles == state.map.tiles
            && self.features == state.map.features
    }
}

struct EncodedMap {
    generation: u64,
    source: MapSource,
    map: render_payload::CompactMap,
}

/// Encoded map of the last compact answer. Few orders change the map (a farm in a forest, the end of a forest
/// clearing), so most refreshes compose only the frame. The entry is used only for the same generation AND an
/// equal [`MapSource`]: after a change of the terrain the map is composed again.
#[derive(Default)]
struct MapCache(Mutex<Option<EncodedMap>>);

/// The `format: 2` answer. Lock order: the cache, then the engine; nothing takes the cache with the engine
/// locked. The engine is released before the frame is encoded.
fn compact_render_session(
    engine: &Mutex<Engine>,
    cache: &MapCache,
    generation: u64,
) -> Result<render_payload::CompactRenderSession, BridgeError> {
    let mut cache = cache.0.lock().unwrap_or_else(PoisonError::into_inner);
    let mut engine = lock_engine(engine)?;
    let known = cache.take().filter(|entry| {
        entry.generation == generation && entry.source.is_of(engine.adapter().state())
    });
    let (entry, frame) = match known {
        Some(entry) => match first_frame(&mut engine, generation) {
            Ok(frame) => (entry, frame),
            // A replaced session is refused by the map query, as without the cache.
            Err(error) => {
                query_map(&mut engine, generation, 1).map_err(read_error)?;
                return Err(error);
            }
        },
        None => {
            let map = query_map(&mut engine, generation, 1).map_err(read_error)?;
            check_map(&map.0)?;
            let entry = EncodedMap {
                generation,
                source: MapSource::of(engine.adapter().state()),
                map: render_payload::encode_map(&map.0),
            };
            let frame = first_frame(&mut engine, generation)?;
            (entry, frame)
        }
    };
    drop(engine);
    let map = cache.insert(entry).map.clone();
    let (width, height) = (map.width, map.height);
    check_frame(&frame.0, width as usize * height as usize)?;
    Ok(render_payload::CompactRenderSession {
        format: render_payload::WIRE_FORMAT,
        session_generation: generation,
        map,
        frame: render_payload::encode_frame(&frame.0, width, height),
    })
}

fn cached_session_response(
    engine: Arc<Mutex<Engine>>,
    cache: &MapCache,
    session_generation: u64,
    format: Option<u32>,
) -> Result<RenderSessionResponse, BridgeError> {
    match format {
        None | Some(1) => {
            let (map, frame) = compose_render_session(engine, session_generation)?;
            Ok(RenderSessionResponse::Full(RenderSessionSnapshot {
                session_generation,
                map,
                frame,
            }))
        }
        Some(render_payload::COMPACT_FORMAT) => {
            compact_render_session(&engine, cache, session_generation)
                .map(RenderSessionResponse::Compact)
        }
        Some(_) => Err(BridgeError::internal(format!(
            "unsupported render_session format {format:?}"
        ))),
    }
}

/// The answer to the first request of a session.
#[cfg(test)]
fn render_session_response(
    engine: Arc<Mutex<Engine>>,
    session_generation: u64,
    format: Option<u32>,
) -> Result<RenderSessionResponse, BridgeError> {
    cached_session_response(engine, &MapCache::default(), session_generation, format)
}

/// Read and compose the first map/frame for the session returned by a prior
/// successful `CreateSession`. Both reads use the managed engine instance; the
/// generation token rejects a replacement session between map and frame reads.
///
/// `format`: absent or `1` = full DTO pair (`{sessionGeneration, map, frame}`, the legacy
/// shape the current frontend reads); `2` = compact payload
/// (`render_payload::CompactRenderSession`, ~50x smaller).
///
/// Runs on the engine thread ([`EngineThread`]).
#[tauri::command]
fn render_session(
    state: State<'_, EngineStateHandle>,
    cache: State<'_, MapCache>,
    session_generation: u64,
    format: Option<u32>,
) -> Result<RenderSessionResponse, BridgeError> {
    cached_session_response(state.0.clone(), &cache, session_generation, format)
}

type EngineJob = Box<dyn FnOnce() + Send>;

/// The one thread that runs the engine commands of the frontend, in the order in which the main thread
/// received them (first in, first out). The main thread only appends a job, so it never waits for the engine;
/// a command starts after the previous one has answered, as when both ran on the main thread.
struct EngineThread(mpsc::Sender<EngineJob>);

impl EngineThread {
    fn spawn() -> Self {
        let (jobs, inbox) = mpsc::channel::<EngineJob>();
        std::thread::Builder::new()
            .name("engine".to_owned())
            .spawn(move || {
                for job in inbox {
                    // A panic of one command must not leave the next ones without an answer.
                    let _ = std::panic::catch_unwind(std::panic::AssertUnwindSafe(job));
                }
            })
            .expect("engine thread");
        Self(jobs)
    }

    fn run(&self, job: impl FnOnce() + Send + 'static) {
        // The thread ends only together with this sender.
        let _ = self.0.send(Box::new(job));
    }
}

/// Commands that work on the engine; the others only touch windows and settings and stay on the main thread.
fn runs_on_engine_thread(command: &str) -> bool {
    matches!(command, "engine_command" | "render_session")
}

/// `commands` with the engine commands moved to the [`EngineThread`]: arguments, answer and its JSON are
/// handled there too.
fn with_engine_thread<R: Runtime>(
    commands: impl Fn(Invoke<R>) -> bool + Send + Sync + 'static,
) -> impl Fn(Invoke<R>) -> bool + Send + Sync + 'static {
    let commands = Arc::new(commands);
    let engine = EngineThread::spawn();
    move |invoke| {
        if !runs_on_engine_thread(invoke.message.command()) {
            return commands(invoke);
        }
        let commands = Arc::clone(&commands);
        engine.run(move || {
            let resolver = invoke.resolver.clone();
            let run = std::panic::AssertUnwindSafe(|| commands(invoke));
            if std::panic::catch_unwind(run).is_err() {
                resolver.reject(BridgeError::internal("the engine command panicked"));
            }
        });
        true
    }
}

/// Map view state for the frontend switch (R-CLAUDE-R3D-FRONT-PRZELACZNIK-A-20261221).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MapViewStatus {
    /// Whether this build has a working 3D window (feature `gpu3d`, setup OK).
    pub available: bool,
    /// Stored choice (`null` = none yet).
    pub stored: Option<settings::MapView>,
    /// View in effect: 3D by default when available, otherwise 2D.
    pub view: settings::MapView,
}

impl MapViewStatus {
    /// Status for a stored choice and the 3D availability.
    #[must_use]
    pub fn new(stored: Option<settings::MapView>, available: bool) -> Self {
        Self {
            available,
            stored,
            view: settings::MapView::effective(stored, available),
        }
    }
}

fn gpu3d_available<R: Runtime>(app: &AppHandle<R>) -> bool {
    #[cfg(feature = "gpu3d")]
    {
        gpu3d::is_available(app)
    }
    #[cfg(not(feature = "gpu3d"))]
    {
        let _ = app;
        false
    }
}

/// Shows/hides the 3D window for `view`; a no-op without `gpu3d` or for 2D
/// when there is no 3D window.
fn apply_map_view<R: Runtime>(
    app: &AppHandle<R>,
    view: settings::MapView,
    available: bool,
) -> Result<(), settings::SettingsError> {
    if !available {
        return Ok(());
    }
    #[cfg(feature = "gpu3d")]
    {
        gpu3d::apply_view(app, view).map_err(|message| settings::SettingsError {
            code: "window",
            message,
        })
    }
    #[cfg(not(feature = "gpu3d"))]
    {
        let _ = (app, view);
        Ok(())
    }
}

/// Stored map view, 3D availability and the view in effect.
#[tauri::command]
fn get_map_view<R: Runtime>(app: AppHandle<R>) -> Result<MapViewStatus, settings::SettingsError> {
    let stored = settings::read_map_view(&settings::config_dir_of(&app)?);
    Ok(MapViewStatus::new(stored, gpu3d_available(&app)))
}

/// Stores the player's choice (`"2d"` / `"3d"`) and opens (show + focus) or
/// closes (hides) the 3D window. Without 3D the choice is stored but 2D stays.
#[tauri::command]
fn set_map_view<R: Runtime>(
    app: AppHandle<R>,
    view: String,
) -> Result<MapViewStatus, settings::SettingsError> {
    let stored = settings::write_map_view(&settings::config_dir_of(&app)?, &view)?;
    let status = MapViewStatus::new(Some(stored), gpu3d_available(&app));
    apply_map_view(&app, status.view, status.available)?;
    Ok(status)
}

/// Brings the 3D window to the front when 3D is in effect.
#[tauri::command]
fn focus_map3d<R: Runtime>(app: AppHandle<R>) -> Result<MapViewStatus, settings::SettingsError> {
    let stored = settings::read_map_view(&settings::config_dir_of(&app)?);
    let status = MapViewStatus::new(stored, gpu3d_available(&app));
    if status.view == settings::MapView::ThreeD {
        apply_map_view(&app, status.view, status.available)?;
    }
    Ok(status)
}

/// Input of the 3D window. Tauri sets `webview` to the real sender: `map3d`
/// sends its pointer, wheel and keys; `main` sends camera focus requests, the
/// keys of the cameras and of a battle, Escape, the interface state of the map
/// and the answers about its own dialogs; the rest is refused
/// (`gpu3d::accept_input`).
#[tauri::command]
fn gpu3d_input<R: Runtime>(
    app: AppHandle<R>,
    webview: tauri::Webview<R>,
    input: serde_json::Value,
) -> Result<(), String> {
    #[cfg(feature = "gpu3d")]
    {
        gpu3d::accept_input(&app, webview.label(), input)
    }
    #[cfg(not(feature = "gpu3d"))]
    {
        let _ = (app, webview, input);
        Err("gpu3d: not built with the 3D window".to_owned())
    }
}

#[cfg(feature = "gpu3d")]
use gpu3d::guarded_commands;

/// Without the 3D window there is no window to keep out of the commands.
#[cfg(not(feature = "gpu3d"))]
fn guarded_commands<R: Runtime>(
    handler: impl Fn(tauri::ipc::Invoke<R>) -> bool + Send + Sync + 'static,
) -> impl Fn(tauri::ipc::Invoke<R>) -> bool + Send + Sync + 'static {
    handler
}

/// The command handler of the app: the guard of the panel page on the main thread first, then the engine
/// commands on the [`EngineThread`].
fn shell_commands<R: Runtime>(
    commands: impl Fn(Invoke<R>) -> bool + Send + Sync + 'static,
) -> impl Fn(Invoke<R>) -> bool + Send + Sync + 'static {
    guarded_commands(with_engine_thread(commands))
}

fn configure<R: Runtime>(builder: tauri::Builder<R>) -> tauri::Builder<R> {
    builder
        .manage(EngineStateHandle::default())
        .manage(MapCache::default())
        .invoke_handler(shell_commands(tauri::generate_handler![
            engine_command,
            render_session,
            settings::get_language_setting,
            settings::set_language_setting,
            settings::set_system_language,
            get_map_view,
            set_map_view,
            focus_map3d,
            gpu3d_input,
            save_slots::list_saves,
            save_slots::write_save,
            save_slots::read_save,
            save_slots::delete_save,
            save_slots::allocate_save_slot,
            save_slots::set_last_played
        ]))
}

/// Build and run the desktop shell.  The frontend must invoke `engine_command`.
pub fn run() {
    let builder = configure(tauri::Builder::default());
    #[cfg(not(feature = "gpu3d"))]
    builder
        .run(tauri::generate_context!())
        .expect("error while running Tauri application");
    #[cfg(feature = "gpu3d")]
    builder
        .setup(gpu3d::setup)
        .build(tauri::generate_context!())
        .expect("error while building Tauri application")
        .run(|app, event| {
            // The hidden 3D window must not keep the app alive after `main`.
            if let tauri::RunEvent::WindowEvent {
                label,
                event: tauri::WindowEvent::Destroyed,
                ..
            } = &event
            {
                if label == "main" {
                    app.exit(0);
                }
            }
            if matches!(event, tauri::RunEvent::Exit) {
                if let Some(handle) = tauri::Manager::try_state::<gpu3d::Gpu3dHandle>(app) {
                    handle.shutdown();
                }
            }
        });
}

#[cfg(test)]
mod odswiezanie_pomiar_tests;
#[cfg(test)]
mod odswiezanie_tests;
#[cfg(test)]
mod render_payload_bench_tests;
#[cfg(test)]
mod render_payload_fog_tests;
#[cfg(test)]
mod render_payload_limit_tests;

#[cfg(test)]
mod tests {
    use super::*;
    use civ_client::{MapDetailQuality, RenderClient};

    fn create_identical_session(
        engine: &Arc<Mutex<EngineBridge<CivEngineAdapter>>>,
        request_id: &str,
    ) -> u64 {
        let mut engine = engine.lock().expect("engine lock");
        let dispatch = engine
            .handle(BridgeRequest::new(
                request_id,
                EngineCommand::CreateSession {
                    params: Default::default(),
                },
            ))
            .expect("CreateSession");
        assert_eq!(dispatch.events.len(), 1, "CreateSession emits once");
        dispatch
            .response
            .session_generation
            .expect("CreateSession response generation")
    }

    #[test]
    fn identical_starts_get_distinct_generations_and_old_frame_is_rejected() {
        let engine = Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
        let generation_a = create_identical_session(&engine, "same-params-a");

        let mut client_a = RenderClient::new(
            EngineBridgeRenderSource::new(engine.clone(), generation_a),
            MapDetailQuality::Low,
        );
        client_a
            .on_session_created_for_generation(generation_a)
            .expect("map for session A");
        assert_eq!(client_a.session_generation(), Some(generation_a));
        assert!(client_a.map().is_some());
        assert!(client_a.last_frame().is_none());

        let generation_b = create_identical_session(&engine, "same-params-b");
        assert_ne!(
            generation_a, generation_b,
            "identical starts are distinct instances"
        );

        // This is the old request completing after session B replaced A. The
        // production source sends A's token to the same bridge, which rejects
        // it before RenderClient can cache or present a frame.
        let stale = client_a.on_state_changed_for_generation(generation_a);
        assert!(matches!(stale, Err(ClientError::Source(_))));
        assert!(client_a.last_frame().is_none(), "stale frame is not cached");
        assert!(client_a.scene().is_none(), "stale frame is not applied");

        let mut client_b = RenderClient::new(
            EngineBridgeRenderSource::new(engine.clone(), generation_b),
            MapDetailQuality::Low,
        );
        client_b
            .on_session_created_for_generation(generation_b)
            .expect("map for session B");
        client_b
            .on_state_changed_for_generation(generation_b)
            .expect("frame for session B");
        assert_eq!(client_b.session_generation(), Some(generation_b));
        assert!(client_b.map().is_some());
        assert!(client_b.last_frame().is_some());
        assert!(
            client_b.scene().is_some(),
            "matching frame builds CPU scene state"
        );
        let (map, frame) = compose_render_session(engine, generation_b).expect("compose");
        assert_eq!(
            client_b.map().map(|accepted| accepted.map()),
            Some(&map.0),
            "the answer has the map used by RenderClient"
        );
        assert_eq!(client_b.last_frame(), Some(&frame.0), "and its frame");
    }

    /// Standardowy 168x120, seed 13732, jak natywna proba R-CLAUDE-NATIVE-MAPA-DUZA.
    fn create_standard_session(engine: &Arc<Mutex<EngineBridge<CivEngineAdapter>>>) -> u64 {
        let request: BridgeRequest = serde_json::from_value(serde_json::json!({
            "contractVersion": 1,
            "requestId": "payload-standard",
            "command": {"kind": "create_session", "params": {
                "civId": "rzymianie", "civName": "Rzymianie", "epoch": "Epoka Kamienia",
                "epochId": "kamien", "difficulty": "Normalny", "mapSize": "Standardowy",
                "speed": "Standardowa", "worldType": "Kontynenty", "typSwiata": "kontynenty",
                "seed": 13732, "mapQuality": "medium", "renderQuality": "medium",
                "mapDetailQuality": "medium", "civTypesCount": 7, "cityStatesCount": 6,
                "landFractionPercent": 30
            }}
        }))
        .expect("create_session request");
        let dispatch = engine
            .lock()
            .expect("engine lock")
            .handle(request)
            .expect("CreateSession standard");
        dispatch.response.session_generation.expect("generation")
    }

    #[test]
    fn compact_render_session_standard_168x120_is_small_and_lossless() {
        let engine = Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
        let generation = create_standard_session(&engine);

        let full = render_session_response(engine.clone(), generation, None).expect("full");
        let compact =
            render_session_response(engine.clone(), generation, Some(2)).expect("compact");
        let (RenderSessionResponse::Full(full_snapshot), RenderSessionResponse::Compact(packed)) =
            (&full, &compact)
        else {
            panic!("unexpected response variants");
        };
        assert_eq!(full_snapshot.map.0.width, 168);
        assert_eq!(full_snapshot.map.0.height, 120);
        assert_eq!(full_snapshot.map.0.hexes.len(), 20_160);

        let full_bytes = serde_json::to_string(&full).expect("full json").len();
        let compact_json = serde_json::to_string(&compact).expect("compact json");
        eprintln!(
            "render_session 168x120 seed 13732: full={full_bytes} B, compact={} B",
            compact_json.len()
        );
        assert!(
            full_bytes > 4_000_000,
            "baseline is the multi-megabyte full DTO"
        );
        assert!(
            compact_json.len() <= 500_000,
            "compact render_session must be <= 500 kB, got {}",
            compact_json.len()
        );
        assert!(compact_json.starts_with("{\"format\":4,"));

        // The wire form decodes (through JSON text, as the frontend receives it) into DTOs
        // equal to the full ones, without any loss.
        let wire: render_payload::CompactRenderSession =
            serde_json::from_str(&compact_json).expect("compact wire parses");
        assert_eq!(&wire, packed);
        let (map, frame) = render_payload::decode_session(&wire).expect("decode");
        assert_eq!(map, full_snapshot.map.0);
        assert_eq!(frame, full_snapshot.frame.0);
        assert_eq!(wire.session_generation, generation);
        assert_eq!(wire.frame.turn, full_snapshot.frame.0.turn);
    }

    #[test]
    fn compact_payload_round_trips_non_default_hexes_fog_and_rivers() {
        use civ_view_model::{FogState, Nakladka, Terrain, Ulepszenie};
        let engine = Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
        let generation = create_standard_session(&engine);
        let (map, frame) = compose_render_session(engine, generation).expect("compose");
        let (mut map, mut frame) = (map.0, frame.0);
        // Exercise every sparse field and the non-trivial run boundaries.
        map.hexes[0].teren_bazowy = Terrain::Gory;
        map.hexes[7].rzeka_krawedzie = vec![0, 3, 5];
        let last = map.hexes.len() - 1;
        map.hexes[last].rzeka_krawedzie = vec![2];
        frame.hex_state[3].nakladka = Nakladka::Las;
        frame.hex_state[5].ulepszenie = Ulepszenie::DrogaBrukowana;
        frame.hex_state[5].road_mask = 0b10_1010;
        frame.hex_state[9].ulepszenia = Some(vec![]);
        frame.hex_state[9].improvement_key = Some("tarasy".to_owned());
        frame.hex_state[9].zloze = Some("zelazo".to_owned());
        frame.hex_state[9].village_present = true;
        frame.hex_state[9].terraces = true;
        frame.hex_state[9].covering_improvement = true;
        // The clearing flag alone must make a hex non-default.
        frame.hex_state[11] = render_payload::default_hex();
        frame.hex_state[11].forest_clearing = true;
        frame.hex_state[last].road_mask = 1;
        frame.fog.state[0] = FogState::Visible;
        frame.fog.state[1] = FogState::Explored;
        frame.fog.state[last] = FogState::Explored;

        let packed = render_payload::encode_session(generation, &map, &frame);
        let json = serde_json::to_string(&packed).expect("json");
        let wire: render_payload::CompactRenderSession =
            serde_json::from_str(&json).expect("parse");
        let (map_back, frame_back) = render_payload::decode_session(&wire).expect("decode");
        assert_eq!(map_back, map);
        assert_eq!(frame_back, frame);
        let non_default = frame
            .hex_state
            .iter()
            .filter(|hex| **hex != render_payload::default_hex())
            .count();
        assert!(non_default >= 4, "the test hexes above are non-default");
        assert_eq!(
            packed.frame.hex_state.hexes.len(),
            3 * non_default,
            "exactly the non-default hexes are sent"
        );
    }

    #[test]
    fn compact_decoder_rejects_malformed_payloads() {
        let engine = Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
        let generation = create_standard_session(&engine);
        let (map, frame) = compose_render_session(engine, generation).expect("compose");
        let good = render_payload::encode_session(generation, &map.0, &frame.0);

        let mut short_terrain = good.clone();
        short_terrain
            .map
            .terrain
            .runs
            .truncate(short_terrain.map.terrain.runs.len() - 2);
        assert!(render_payload::decode_session(&short_terrain).is_err());

        let mut bad_dict = good.clone();
        bad_dict.map.terrain.runs[0] = 99;
        assert!(render_payload::decode_session(&bad_dict).is_err());

        let mut bad_fog = good.clone();
        bad_fog.frame.fog[0] = 7;
        assert!(render_payload::decode_session(&bad_fog).is_err());

        let mut bad_format = good;
        bad_format.format = 2;
        assert!(render_payload::decode_session(&bad_format).is_err());

        let rejected = render_session_response(
            Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default()))),
            1,
            Some(9),
        );
        assert!(
            rejected.is_err(),
            "unknown format is refused before any work"
        );
    }

    /// Owner decision 2026-12-31: a plain build and the Windows installers of CI
    /// (no feature flags) contain the 3D window.
    #[test]
    fn the_3d_window_is_a_default_feature() {
        let manifest = include_str!("../Cargo.toml").replace("\r\n", "\n");
        assert!(manifest.contains("\ndefault = [\"gpu3d\"]\n"));
    }

    #[test]
    fn map_view_status_defaults_to_3d_and_falls_back_without_gpu3d() {
        use settings::MapView::{ThreeD, TwoD};
        let s = MapViewStatus::new(None, true);
        assert_eq!((s.view, s.stored, s.available), (ThreeD, None, true));
        assert_eq!(MapViewStatus::new(Some(TwoD), true).view, TwoD);
        let s = MapViewStatus::new(Some(ThreeD), false);
        assert_eq!((s.view, s.stored), (TwoD, Some(ThreeD)));
        assert_eq!(
            serde_json::to_value(MapViewStatus::new(None, false)).unwrap(),
            serde_json::json!({ "available": false, "stored": null, "view": "2d" })
        );
    }
}
