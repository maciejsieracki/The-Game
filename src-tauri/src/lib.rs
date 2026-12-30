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
mod map_gen_progress;
pub mod render_payload;
mod save_slots;
pub mod settings;

use std::sync::{Arc, Mutex};

use bridge::{
    BridgeDispatch, BridgeError, BridgeRequest, BridgeResponse, BridgeResult, CivEngineAdapter,
    EngineBridge, EngineCommand,
};
use civ_client::{
    ClientError, MapDetailQuality, RenderClient, RenderFramePayload, RenderMapPayload,
    RenderSource, RenderUiParams, SessionRenderFrame, SessionRenderMap,
};
use civ_engine::domain::map_gen_progress::MapGenProgressSink;
use serde::Serialize;
use tauri::{AppHandle, Emitter, Runtime, State};

/// Tauri-managed owner of the one engine instance used by the window.
pub struct EngineStateHandle(Arc<Mutex<EngineBridge<CivEngineAdapter>>>);

impl Default for EngineStateHandle {
    fn default() -> Self {
        Self(Arc::new(Mutex::new(EngineBridge::new(
            CivEngineAdapter::default(),
        ))))
    }
}

/// Production RenderSource using the same EngineBridge instance managed by
/// Tauri. It is bound to the generation returned by the real CreateSession
/// response and validates the generation echoed by both read-only responses.
struct EngineBridgeRenderSource {
    engine: Arc<Mutex<EngineBridge<CivEngineAdapter>>>,
    session_generation: u64,
    next_request_id: u64,
    last_map: Option<RenderMapPayload>,
    last_frame: Option<RenderFramePayload>,
}

impl EngineBridgeRenderSource {
    fn new(engine: Arc<Mutex<EngineBridge<CivEngineAdapter>>>, session_generation: u64) -> Self {
        Self {
            engine,
            session_generation,
            next_request_id: 0,
            last_map: None,
            last_frame: None,
        }
    }

    fn dispatch(&mut self, command: EngineCommand) -> Result<BridgeResponse, BridgeError> {
        self.next_request_id += 1;
        let request = BridgeRequest::new(
            format!(
                "tauri-render-{}-{}",
                self.session_generation, self.next_request_id
            ),
            command,
        )
        .with_session_generation(self.session_generation);
        let mut engine = self
            .engine
            .lock()
            .map_err(|_| BridgeError::internal("engine state lock is poisoned"))?;
        let dispatch = engine.handle(request)?;
        if dispatch.response.session_generation != Some(self.session_generation) {
            return Err(BridgeError::internal(format!(
                "render response generation mismatch: expected {}, got {:?}",
                self.session_generation, dispatch.response.session_generation
            )));
        }
        if !dispatch.events.is_empty() {
            return Err(BridgeError::internal(
                "read-only renderer query unexpectedly emitted an event",
            ));
        }
        Ok(dispatch.response)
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
        let response = self.dispatch(EngineCommand::GetRenderMap)?;
        let map = match response.result {
            BridgeResult::RenderMap { map } => map,
            result => {
                return Err(BridgeError::internal(format!(
                    "get_render_map returned unexpected result {result:?}"
                )))
            }
        };
        self.last_map = Some(map.clone());
        Ok(SessionRenderMap {
            session_generation: self.session_generation,
            payload: map,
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
        let response = self.dispatch(EngineCommand::GetRenderFrame { seat, ui })?;
        let frame = match response.result {
            BridgeResult::RenderFrame { frame } => frame,
            result => {
                return Err(BridgeError::internal(format!(
                    "get_render_frame returned unexpected result {result:?}"
                )))
            }
        };
        self.last_frame = Some(frame.clone());
        Ok(SessionRenderFrame {
            session_generation: self.session_generation,
            payload: frame,
        })
    }
}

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

/// The actual response DTOs consumed by the production CPU RenderClient.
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
    let mut engine = engine
        .lock()
        .map_err(|_| BridgeError::internal("engine state lock is poisoned"))?;
    let dispatch = engine.handle(request)?;
    if dispatch.response.siege_battle.is_some() {
        siege(skip, &dispatch.response);
    }
    Ok(dispatch)
}

/// `CreateSession` with its map generation reports (D2-33): the same lock and siege answer as [`handle_request`];
/// the engine reports each generation phase into `progress` while it is locked.
fn handle_create_session(
    engine: &Mutex<EngineBridge<CivEngineAdapter>>,
    request: BridgeRequest,
    progress: MapGenProgressSink,
    siege: impl FnOnce(bool, &BridgeResponse),
) -> Result<BridgeDispatch, BridgeError> {
    let mut engine = engine
        .lock()
        .map_err(|_| BridgeError::internal("engine state lock is poisoned"))?;
    let dispatch = engine.handle_with_progress(request, progress)?;
    if dispatch.response.siege_battle.is_some() {
        siege(false, &dispatch.response);
    }
    Ok(dispatch)
}

/// The only command the frontend invokes.  Mutating commands return a snapshot
/// and emit `engine_state_changed`; `get_state` returns a snapshot without an
/// event.  The request id is echoed in both response and event for correlation.
#[tauri::command]
fn engine_command<R: Runtime>(
    app: AppHandle<R>,
    state: State<'_, EngineStateHandle>,
    request: BridgeRequest,
) -> Result<BridgeResponse, BridgeError> {
    let siege = |skip: bool, response: &BridgeResponse| {
        // Feature `gpu3d`: the native 3D window shows and runs the siege battle.
        #[cfg(feature = "gpu3d")]
        gpu3d::siege_answer(&app, skip, response);
        #[cfg(not(feature = "gpu3d"))]
        let _ = (skip, response);
    };
    // D2-33: only `CreateSession` reports its map generation, through the `engine_map_gen_progress` event.
    let dispatch = if matches!(request.command, EngineCommand::CreateSession { .. }) {
        handle_create_session(
            &state.0,
            request,
            map_gen_progress::forward_to(app.clone()),
            siege,
        )
    } else {
        handle_request(&state.0, request, siege)
    }?;

    for event in &dispatch.events {
        app.emit(event.channel(), event)
            .map_err(|error| BridgeError::event_emission(error.to_string()))?;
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

/// Composes the first map/frame of the session with the production `RenderClient` and
/// returns the accepted payloads.
fn compose_render_session(
    engine: Arc<Mutex<EngineBridge<CivEngineAdapter>>>,
    session_generation: u64,
) -> Result<(RenderMapPayload, RenderFramePayload), BridgeError> {
    let source = EngineBridgeRenderSource::new(engine, session_generation);
    let mut client = RenderClient::new(source, MapDetailQuality::High);
    client
        .on_session_created_for_generation(session_generation)
        .map_err(|error: ClientError<BridgeError>| BridgeError::internal(error.to_string()))?;
    client
        .on_state_changed_for_generation(session_generation)
        .map_err(|error| BridgeError::internal(error.to_string()))?;

    let source = client.source();
    let map = source
        .last_map
        .clone()
        .ok_or_else(|| BridgeError::internal("RenderClient accepted no map payload"))?;
    let frame = source
        .last_frame
        .clone()
        .ok_or_else(|| BridgeError::internal("RenderClient accepted no frame payload"))?;
    if client.session_generation() != Some(session_generation) || client.scene().is_none() {
        return Err(BridgeError::internal(
            "RenderClient did not compose the requested session generation",
        ));
    }
    Ok((map, frame))
}

fn render_session_response(
    engine: Arc<Mutex<EngineBridge<CivEngineAdapter>>>,
    session_generation: u64,
    format: Option<u32>,
) -> Result<RenderSessionResponse, BridgeError> {
    if !matches!(
        format,
        None | Some(1) | Some(render_payload::COMPACT_FORMAT)
    ) {
        return Err(BridgeError::internal(format!(
            "unsupported render_session format {format:?}"
        )));
    }
    let (map, frame) = compose_render_session(engine, session_generation)?;
    Ok(if format == Some(render_payload::COMPACT_FORMAT) {
        RenderSessionResponse::Compact(render_payload::encode_session(
            session_generation,
            &map.0,
            &frame.0,
        ))
    } else {
        RenderSessionResponse::Full(RenderSessionSnapshot {
            session_generation,
            map,
            frame,
        })
    })
}

/// Read and compose the first map/frame for the session returned by a prior
/// successful `CreateSession`. Both reads use the managed engine instance; the
/// generation token rejects a replacement session between map and frame reads.
///
/// `format`: absent or `1` = full DTO pair (`{sessionGeneration, map, frame}`, the legacy
/// shape the current frontend reads); `2` = compact payload
/// (`render_payload::CompactRenderSession`, ~50x smaller).
#[tauri::command]
fn render_session(
    state: State<'_, EngineStateHandle>,
    session_generation: u64,
    format: Option<u32>,
) -> Result<RenderSessionResponse, BridgeError> {
    render_session_response(state.0.clone(), session_generation, format)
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

/// Pointer/wheel/key input of the 3D window. Tauri sets `webview` to the
/// real sender, so only the `map3d` window steers the camera.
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

fn configure<R: Runtime>(builder: tauri::Builder<R>) -> tauri::Builder<R> {
    builder
        .manage(EngineStateHandle::default())
        .invoke_handler(guarded_commands(tauri::generate_handler![
            engine_command,
            render_session,
            settings::get_language_setting,
            settings::set_language_setting,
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
mod render_payload_fog_tests;

#[cfg(test)]
mod tests {
    use super::*;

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

    /// D2-33: the real CreateSession reports its generation through the sink, and the last report is `Done 100`.
    #[test]
    fn create_session_progress_reaches_the_sink_and_ends_with_done() {
        use civ_engine::domain::map_gen_progress::{MapGenPhaseKey, MapGenProgress};

        let engine = Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
        let reports: Arc<Mutex<Vec<MapGenProgress>>> = Arc::new(Mutex::new(Vec::new()));
        let sink_reports = Arc::clone(&reports);
        let sink: MapGenProgressSink = Box::new(move |event| {
            sink_reports.lock().expect("reports lock").push(event);
        });
        let dispatch = handle_create_session(
            &engine,
            BridgeRequest::new(
                "progress-create",
                EngineCommand::CreateSession {
                    params: Default::default(),
                },
            ),
            sink,
            |_, _| {},
        )
        .expect("CreateSession with progress");
        assert!(dispatch.response.session_generation.is_some());
        let reports = reports.lock().expect("reports lock");
        let last = reports.last().expect("at least one progress report");
        assert_eq!(last.phase_key, MapGenPhaseKey::Done);
        assert_eq!(last.pct, 100);
        assert_eq!(
            reports
                .iter()
                .filter(|r| r.phase_key == MapGenPhaseKey::Done)
                .count(),
            1
        );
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
        assert_eq!(
            client_b.source().last_map.as_ref().map(|map| map.0.seed),
            client_b.map().map(|map| map.map().seed),
            "the accepted map is the DTO used by RenderClient"
        );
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
        assert!(compact_json.starts_with("{\"format\":2,"));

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
            packed.frame.hex_state.len(),
            non_default,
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
        bad_format.format = 3;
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
