#[path = "../../engine/src/bridge.rs"]
#[allow(dead_code)]
mod bridge;

use bridge::{
    BridgeEvent, BridgeRequest, BridgeResult, CivEngineAdapter, EngineBridge, EngineCommand,
    StartGameParams,
};
use civ_client::{FrameInputs, MapStatic, MapUiState};
use civ_engine::PlayableGame;
use civ_view_model::MapViewDto;

fn read_map(bridge: &mut EngineBridge<CivEngineAdapter>, request_id: &str) -> MapViewDto {
    let dispatch = bridge
        .handle(BridgeRequest::new(request_id, EngineCommand::GetRenderMap))
        .expect("read render map");
    let BridgeResult::RenderMap { map } = dispatch.response.result else {
        panic!("expected a render map");
    };
    map.0
}

#[test]
fn advance_turn_snapshot_matches_cpu_inputs_on_the_same_map() {
    let mut game = PlayableGame::new_with_fixture_map(StartGameParams::default()).expect("new game");
    let turn_before = game.state().turn;
    let session_id = game.state().session_id.clone();
    // A non-default reveal value makes dropping the original reveal visible at the CPU seam.
    game.fog_session_parts().1.reveal_all_land = true;
    let mut bridge = EngineBridge::new(CivEngineAdapter::from_game(game));
    let map = read_map(&mut bridge, "map-before");
    let saved_map = MapStatic::from_dto(&map).expect("valid initial map");

    let advance_id = "advance-1";
    let advance = bridge
        .handle(BridgeRequest::new(advance_id, EngineCommand::AdvanceTurn))
        .expect("advance ordinary turn");
    assert_eq!(advance.response.request_id, advance_id);
    let BridgeResult::State { state } = &advance.response.result else {
        panic!("expected a state reply");
    };
    let [BridgeEvent::StateChanged {
        request_id,
        state: event_state,
        ..
    }] = advance.events.as_slice()
    else {
        panic!("expected exactly one StateChanged event");
    };
    assert_eq!(request_id, advance_id);
    assert_eq!(state, event_state);
    assert_eq!(state.turn, turn_before + 1);
    assert_eq!(state.session_id, session_id);

    let frame = bridge
        .handle(BridgeRequest::new(
            "frame-after",
            EngineCommand::GetRenderFrame {
                seat: None,
                ui: None,
            },
        ))
        .expect("read frame after advance");
    let BridgeResult::RenderFrame { frame } = frame.response.result else {
        panic!("expected a render frame");
    };
    let layers = frame.0;
    let map_after = read_map(&mut bridge, "map-after");
    assert_eq!(saved_map.map(), &map_after);
    assert_eq!(layers.turn, state.turn);
    assert_eq!(layers.hex_state.len(), map_after.hexes.len());
    assert_eq!(layers.fog.state.len(), map_after.hexes.len());
    let reveal = layers.reveal.as_ref().expect("reveal in original DTO");
    assert!(reveal.reveal_all_land);

    let inputs = FrameInputs::from_dto(&saved_map, &layers, &MapUiState::WEB_INITIAL, false)
        .expect("CPU inputs from the original frame and unchanged map");
    assert_eq!(inputs.turn, layers.turn);
    assert_eq!(inputs.viewer, layers.viewer);
    assert!(inputs.land_reveal);
}
