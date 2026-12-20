//! Tauri shell adapter for the Rust engine bridge.
//!
//! The desktop shell owns the application handle and event transport; the
//! command envelope and engine adapter remain in `rust-port/engine/src/bridge.rs`.
//! A real Tauri crate should depend on the engine crate as `civ_engine` and call
//! [`run`] from its binary entry point.

#[path = "../../rust-port/engine/src/bridge.rs"]
pub mod bridge;

use std::sync::{Arc, Mutex};

use civ_client::{
    ClientError, MapDetailQuality, RenderClient, RenderFramePayload, RenderMapPayload,
    RenderSource, RenderUiParams, SessionRenderFrame, SessionRenderMap,
};
use serde::Serialize;
use bridge::{
    BridgeError, BridgeRequest, BridgeResponse, CivEngineAdapter, EngineBridge, EngineCommand,
    BridgeResult,
};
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
    fn new(
        engine: Arc<Mutex<EngineBridge<CivEngineAdapter>>>,
        session_generation: u64,
    ) -> Self {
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
            format!("tauri-render-{}-{}", self.session_generation, self.next_request_id),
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
            return Err(BridgeError::internal("render map requested for another session"));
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
            return Err(BridgeError::internal("render frame requested for another session"));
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
        self.frame_for_session(expected_generation, seat, ui).map(Some)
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

/// The only command the frontend invokes.  Mutating commands return a snapshot
/// and emit `engine_state_changed`; `get_state` returns a snapshot without an
/// event.  The request id is echoed in both response and event for correlation.
#[tauri::command]
fn engine_command<R: Runtime>(
    app: AppHandle<R>,
    state: State<'_, EngineStateHandle>,
    request: BridgeRequest,
) -> Result<BridgeResponse, BridgeError> {
    let dispatch = {
        let mut engine = state
            .0
            .lock()
            .map_err(|_| BridgeError::internal("engine state lock is poisoned"))?;
        engine.handle(request)?
    };

    for event in &dispatch.events {
        app.emit(event.channel(), event)
            .map_err(|error| BridgeError::event_emission(error.to_string()))?;
    }

    Ok(dispatch.response)
}

/// Read and compose the first map/frame for the session returned by a prior
/// successful `CreateSession`. Both reads use the managed engine instance; the
/// generation token rejects a replacement session between map and frame reads.
#[tauri::command]
fn render_session(
    state: State<'_, EngineStateHandle>,
    session_generation: u64,
) -> Result<RenderSessionSnapshot, BridgeError> {
    let source = EngineBridgeRenderSource::new(state.0.clone(), session_generation);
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
    Ok(RenderSessionSnapshot {
        session_generation,
        map,
        frame,
    })
}

fn configure<R: Runtime>(builder: tauri::Builder<R>) -> tauri::Builder<R> {
    builder
        .manage(EngineStateHandle::default())
        .invoke_handler(tauri::generate_handler![engine_command, render_session])
}

/// Build and run the desktop shell.  The frontend must invoke `engine_command`.
pub fn run() {
    configure(tauri::Builder::default())
        .run(tauri::generate_context!())
        .expect("error while running Tauri application");
}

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
        assert_ne!(generation_a, generation_b, "identical starts are distinct instances");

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
        assert!(client_b.scene().is_some(), "matching frame builds CPU scene state");
        assert_eq!(
            client_b.source().last_map.as_ref().map(|map| map.0.seed),
            client_b.map().map(|map| map.map().seed),
            "the accepted map is the DTO used by RenderClient"
        );
    }
}
