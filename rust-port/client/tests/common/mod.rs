//! Wspolne pomocniki testow klienta: kontrakt CIV3-08 wymaga `sessionGeneration` w `GetRenderMap` /
//! `GetRenderFrame` (`bridge.rs`, `require_session_generation`). Zrodlo testowe zapamietuje generacje z
//! odpowiedzi mostu (CreateSession / LoadGame) i dokleja ja do zapytan renderujacych; asercje testow bez zmian.
//! Kazdy plik testowy dolacza ten modul razem z `mod bridge` (`#[path]`), wiec typy sa te same.

use crate::bridge::{
    BridgeDispatch, BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand, StartGameParams,
};
use civ_engine::PlayableGame;

/// Zapytanie z generacja sesji, gdy to odczyt renderujacy (`GetRenderMap` / `GetRenderFrame`);
/// inne komendy przechodza bez zmian (generacje zwraca im sam most).
pub fn request_with_generation(
    request_id: String,
    command: EngineCommand,
    generation: Option<u64>,
) -> BridgeRequest {
    let needs_generation = matches!(
        command,
        EngineCommand::GetRenderMap | EngineCommand::GetRenderFrame { .. }
    );
    let request = BridgeRequest::new(request_id, command);
    match generation {
        Some(g) if needs_generation => request.with_session_generation(g),
        _ => request,
    }
}

/// Generacja z odpowiedzi mostu, jesli ja niesie (po udanym `CreateSession` / `LoadGame`).
pub fn track_generation(dispatch: &BridgeDispatch, generation: &mut Option<u64>) {
    if let Some(g) = dispatch.response.session_generation {
        *generation = Some(g);
    }
}

/// Most z prawdziwa sesja (`CreateSession`) i gotowa gra podmieniona w adapterze: generacja zostaje
/// przy moscie, gra zachowuje swoj stan (`from_game` samo nie nadaje generacji).
pub fn bridge_over_game(game: PlayableGame) -> (EngineBridge<CivEngineAdapter>, u64) {
    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    let created = bridge
        .handle(BridgeRequest::new(
            "create-session",
            EngineCommand::CreateSession {
                params: StartGameParams::default(),
            },
        ))
        .expect("create session");
    let generation = created
        .response
        .session_generation
        .expect("session generation after CreateSession");
    *bridge.adapter_mut() = CivEngineAdapter::from_game(game);
    (bridge, generation)
}
