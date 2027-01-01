//! R-CLAUDE-D6-WIOSKI-NAGRODY-20270101 (round 4, K3): a looted village does not come back after save and load.
//!
//! The test path goes through the bridge (`SaveGame` / `LoadGame`, `src/bridge.rs`), not through `serde_json` on the state:
//! this is the production save and load route (web `buildSaveGameSnapshot` `main.ts:37171`, `restoreGameFromSave`
//! `main.ts:46225`, `lootedVillageHexKeys` `main.ts:31802`). Control: an unvisited village stays after loading.

#![allow(dead_code)]

#[path = "../src/bridge.rs"]
mod bridge;
#[allow(dead_code)]
#[path = "common/render_session.rs"]
mod render_session;

use bridge::{
    BridgeDispatch, BridgeError, BridgeResult, CivEngineAdapter, EngineBridge, EngineCommand,
    StartGameParams,
};
use civ_engine::domain::playable::{
    MovementPoints, PlayableGame, PlayableHexFeatures, PlayableMap, PlayableMapFeatures,
    PlayableState, PlayableTerrain, PlayableTile, PlayableUnit, PlayableUnitKind,
    StartGameParams as PlayableStart,
};
use civ_engine::{PlayerId, PositionDto, UnitId};

const HUMAN: u64 = 1;

fn send(
    b: &mut EngineBridge<CivEngineAdapter>,
    cmd: EngineCommand,
) -> Result<BridgeDispatch, BridgeError> {
    let request = render_session::request_for_session(b, "r", cmd);
    b.handle(request)
}

fn state_of(d: &BridgeDispatch) -> &PlayableState {
    match &d.response.result {
        BridgeResult::State { state } => state,
        _ => panic!("expected a State response"),
    }
}

/// Corridor of 5 plain hexes with villages on (2, 0) and (4, 0); unit of HUMAN on (0, 0) with 5 movement points.
fn corridor_with_two_villages() -> PlayableState {
    let mut state = PlayableGame::new(PlayableStart::default())
        .expect("start scenario")
        .state()
        .clone();
    state.map = PlayableMap {
        width: 5,
        height: 1,
        tiles: (0..5)
            .map(|x| PlayableTile {
                position: PositionDto::new(x, 0),
                terrain: PlayableTerrain::Plains,
                forest: false,
                passable: true,
            })
            .collect(),
        improvements: Vec::new(),
        features: PlayableMapFeatures::default(),
    };
    state.cities.clear();
    state.units.clear();
    state.planned_marches.clear();
    state.economy = Default::default();
    for x in [2u16, 4u16] {
        state.map.features.hexes.push(PlayableHexFeatures {
            position: PositionDto::new(x, 0),
            river: false,
            river_edges: Vec::new(),
            village: true,
            village_population: 1,
            deposit: None,
            overlay_deposit: None,
            deposit_min_era: None,
        });
    }
    state.units.push(PlayableUnit {
        id: UnitId::new(900),
        owner_id: PlayerId::new(HUMAN),
        kind: PlayableUnitKind::Warrior,
        position: PositionDto::new(0, 0),
        movement: MovementPoints::new(5.0),
        movement_max: MovementPoints::new(5.0),
        selected: false,
    });
    state
}

fn village_on(state: &PlayableState, x: u16) -> bool {
    state
        .map
        .features
        .hexes
        .iter()
        .any(|hex| hex.position == PositionDto::new(x, 0) && hex.village)
}

#[test]
fn looted_village_stays_looted_after_save_and_load_through_bridge() {
    // Collect the village on (2, 0) by moving a unit (as in the game); the village on (4, 0) stays untouched.
    let mut game = PlayableGame::from_state(corridor_with_two_villages());
    game.select_unit(900).expect("unit selection");
    game.move_unit(900, PositionDto::new(3, 0))
        .expect("move through the village");
    assert!(
        !village_on(game.state(), 2),
        "move collects the village (2, 0)"
    );
    assert!(village_on(game.state(), 4), "control: (4, 0) untouched");

    // Save through the bridge.
    let mut saver = EngineBridge::new(CivEngineAdapter::from_game(game));
    let dispatch = send(&mut saver, EngineCommand::SaveGame).expect("SaveGame");
    let save = dispatch
        .response
        .save_game
        .clone()
        .expect("response carries saveGame");

    // Load through the bridge into a different start session.
    let mut loader = EngineBridge::new(CivEngineAdapter::with_fixture_map());
    send(
        &mut loader,
        EngineCommand::CreateSession {
            params: StartGameParams {
                seed: 999,
                ..StartGameParams::default()
            },
        },
    )
    .expect("different start session");
    let loaded = send(&mut loader, EngineCommand::LoadGame { save }).expect("LoadGame");
    let state = state_of(&loaded);

    assert!(
        !village_on(state, 2),
        "looted village (2, 0) does not come back after load"
    );
    assert!(
        village_on(state, 4),
        "untouched village (4, 0) stays after load (map save control)"
    );
}
