//! Wspolny pomocnik testow mostu: odczyty renderujace (`GetRenderMap` / `GetRenderFrame`) wymagaja
//! `sessionGeneration` biezacej sesji (CIV3-08, `require_session_generation`). Generacje czytamy z
//! odpowiedzi `GetState` (czysty odczyt, bez zdarzen, niosacy generacje mostu) i doklejamy ja do zapytania;
//! asercje testow bez zmian. Plik dolaczany `#[path]` obok `mod bridge`.

use crate::bridge::{BridgeRequest, EngineBridge, EngineCommand, EnginePort};

/// Generacja biezacej sesji mostu (`None` przed `CreateSession` / `LoadGame`).
pub fn current_generation<A: EnginePort>(bridge: &mut EngineBridge<A>) -> Option<u64> {
    bridge
        .handle(BridgeRequest::new(
            "generation-probe",
            EngineCommand::GetState,
        ))
        .ok()?
        .response
        .session_generation
}

/// Zapytanie; dla odczytow renderujacych z generacja biezacej sesji, dla pozostalych komend bez zmian.
pub fn request_for_session<A: EnginePort>(
    bridge: &mut EngineBridge<A>,
    request_id: &str,
    command: EngineCommand,
) -> BridgeRequest {
    let needs_generation = matches!(
        command,
        EngineCommand::GetRenderMap | EngineCommand::GetRenderFrame { .. }
    );
    let request = BridgeRequest::new(request_id, command);
    match needs_generation
        .then(|| current_generation(bridge))
        .flatten()
    {
        Some(generation) => request.with_session_generation(generation),
        None => request,
    }
}
