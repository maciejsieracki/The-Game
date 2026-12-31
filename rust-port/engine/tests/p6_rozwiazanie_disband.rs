//! R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231: disbanding a human unit through the game command and
//! the bridge, compared with web `disbandPlayerUnit` (`gra/src/main.ts:7327-7388` @ `07d2fbd72`).
//!
//! Scenarios: own unit removed with its planned march and selection (K2); foreign and unknown units refused
//! with the state unchanged (K2); the state after a disband survives a JSON round trip (K3); the CivEngine
//! and mock adapters answer the same way (K4 contract). Manpower values are checked in the module tests of
//! `domain::unit_disband`, where the owner epoch is reachable.

#[path = "../src/bridge.rs"]
#[allow(dead_code)]
mod bridge;

use bridge::{CivEngineAdapter, EngineCommand, EnginePort, MockEngineAdapter};
use civ_engine::domain::playable::{MovementPoints, PlayablePlannedMarch};
use civ_engine::{
    PlayableError, PlayableGame, PlayableState, PlayableUnit, PlayableUnitKind, PlayerId,
    PositionDto, StartGameParams, UnitId,
};

/// Human owner of the starting units (`HUMAN_PLAYER_ID`).
const HUMAN: u64 = 1;
/// Owner of an enemy unit in the fixture scenario.
const ENEMY_OWNER: u64 = 2;

fn human_unit_ids(state: &PlayableState) -> Vec<u64> {
    state
        .units
        .iter()
        .filter(|unit| unit.owner_id == PlayerId::new(HUMAN))
        .map(|unit| unit.id.get())
        .collect()
}

fn json(state: &PlayableState) -> String {
    serde_json::to_string(state).expect("state serializes")
}

fn fixture_state() -> PlayableState {
    PlayableGame::new_with_founded_start_city(StartGameParams::default())
        .expect("start scenario")
        .state()
        .clone()
}

/// State with one enemy unit next to the human units, so a foreign disband can be attempted.
fn state_with_enemy() -> PlayableState {
    let mut state = fixture_state();
    let enemy = PlayableUnit {
        id: UnitId::new(9_001),
        owner_id: PlayerId::new(ENEMY_OWNER),
        kind: PlayableUnitKind::Warrior,
        position: PositionDto::new(2, 1),
        movement: MovementPoints::from(1_u8),
        movement_max: MovementPoints::from(1_u8),
        selected: false,
    };
    state.units.push(enemy);
    state
}

#[test]
fn own_unit_is_removed_and_the_rest_of_the_state_is_kept() {
    let mut game = PlayableGame::new_with_founded_start_city(StartGameParams::default())
        .expect("start scenario");
    let before = game.state().clone();
    let target = *human_unit_ids(&before)
        .first()
        .expect("scenario has a human unit");
    game.disband_unit(target).expect("own unit disbands");
    let after = game.state();
    assert!(after.units.iter().all(|unit| unit.id.get() != target));
    assert_eq!(after.units.len(), before.units.len() - 1);
    assert_eq!(after.cities, before.cities);
    assert_eq!(after.map, before.map);
}

#[test]
fn foreign_unit_is_refused_and_the_state_is_unchanged() {
    let state = state_with_enemy();
    let mut game = PlayableGame::new_with_founded_start_city(StartGameParams::default())
        .expect("start scenario");
    // Rebuild the scenario through the pure function: the foreign unit lives only in `state`.
    let mut state_copy = state.clone();
    let err = civ_engine::domain::unit_disband::disband_player_unit(&mut state_copy, 9_001)
        .expect_err("foreign unit is refused");
    assert_eq!(err, PlayableError::UnitNotOwned(9_001));
    assert_eq!(json(&state_copy), json(&state));
    let _ = game
        .disband_unit(9_001)
        .expect_err("no such unit in a fresh game");
}

#[test]
fn unknown_unit_is_refused_and_the_state_is_unchanged() {
    let mut game = PlayableGame::new_with_founded_start_city(StartGameParams::default())
        .expect("start scenario");
    let before = json(game.state());
    let err = game
        .disband_unit(999_999)
        .expect_err("unknown unit is refused");
    assert_eq!(err, PlayableError::UnitNotFound(999_999));
    assert_eq!(json(game.state()), before);
}

#[test]
fn disband_clears_selection_and_planned_march_of_the_unit() {
    let mut state = fixture_state();
    let target = *human_unit_ids(&state)
        .first()
        .expect("scenario has a human unit");
    state.selected_unit_id = Some(target);
    state.planned_marches = vec![PlayablePlannedMarch {
        unit_id: UnitId::new(target),
        dest_q: 4,
        dest_r: 2,
        attack_unit_id: Some(UnitId::new(9_001)),
        general_target_id: None,
    }];
    state
        .march_attack_targets
        .insert(UnitId::new(target), UnitId::new(9_001));

    civ_engine::domain::unit_disband::disband_player_unit(&mut state, target)
        .expect("own unit disbands");

    assert_eq!(state.selected_unit_id, None);
    assert!(state.planned_marches.is_empty());
    assert!(!state
        .march_attack_targets
        .contains_key(&UnitId::new(target)));
    assert!(state.units.iter().all(|unit| unit.id.get() != target));
}

#[test]
fn disbanded_state_survives_a_save_and_load_round_trip() {
    let mut civ = CivEngineAdapter::with_fixture_map();
    civ.execute(EngineCommand::CreateSession {
        params: StartGameParams::default(),
    })
    .expect("civ create");
    let target = *human_unit_ids(civ.state())
        .first()
        .expect("scenario has a human unit");
    civ.execute(EngineCommand::DisbandUnit { unit_id: target })
        .expect("civ disbands own unit");
    let (saved, save) = civ.save_game().expect("disbanded state saves");
    assert!(saved.units.iter().all(|unit| unit.id.get() != target));

    let mut loaded = CivEngineAdapter::default();
    let restored = loaded.load_game(&save).expect("save reads back");
    assert_eq!(restored, saved);
    assert!(restored.units.iter().all(|unit| unit.id.get() != target));
}

#[test]
fn bridge_adapters_share_the_disband_contract() {
    let create = EngineCommand::CreateSession {
        params: StartGameParams::default(),
    };
    let mut civ = CivEngineAdapter::with_fixture_map();
    let mut mock = MockEngineAdapter::default();
    civ.execute(create.clone()).expect("civ create");
    mock.execute(create).expect("mock create");

    let unknown = EngineCommand::DisbandUnit { unit_id: 999_999 };
    let civ_before = civ.state().clone();
    let mock_before = mock.state().clone();
    let civ_err = civ.execute(unknown.clone()).expect_err("civ unknown");
    let mock_err = mock.execute(unknown).expect_err("mock unknown");
    assert_eq!(civ_err, mock_err);
    assert_eq!(civ_err.message, "unit 999999 does not exist");
    assert_eq!(civ.state(), &civ_before, "civ state is unchanged");
    assert_eq!(mock.state(), &mock_before, "mock state is unchanged");

    let target = *human_unit_ids(civ.state())
        .first()
        .expect("scenario has a human unit");
    let before_units = civ.state().units.len();
    let ok = civ
        .execute(EngineCommand::DisbandUnit { unit_id: target })
        .expect("civ disbands own unit");
    assert_eq!(ok.units.len(), before_units - 1);
    assert!(ok.units.iter().all(|unit| unit.id.get() != target));
}

#[test]
fn bridge_adapters_refuse_a_foreign_unit_and_keep_the_state() {
    let state = state_with_enemy();
    let before = PlayableGame::from_state(state.clone()).state().clone();
    let mut civ = CivEngineAdapter::from_game(PlayableGame::from_state(state.clone()));
    let mut mock = MockEngineAdapter::from_game(PlayableGame::from_state(state));
    let foreign = EngineCommand::DisbandUnit { unit_id: 9_001 };

    let civ_err = civ
        .execute(foreign.clone())
        .expect_err("civ refuses a foreign unit");
    let mock_err = mock
        .execute(foreign)
        .expect_err("mock refuses a foreign unit");
    assert_eq!(civ_err, mock_err);
    assert_eq!(
        civ_err.message,
        "unit 9001 is not owned by the human player"
    );
    assert_eq!(civ.state(), &before, "civ state is unchanged");
    assert_eq!(mock.state(), &before, "mock state is unchanged");
}

#[test]
fn disband_command_wire_shape_is_snake_case() {
    let command = EngineCommand::DisbandUnit { unit_id: 7 };
    let value = serde_json::to_value(&command).expect("command serializes");
    assert_eq!(
        value,
        serde_json::json!({ "kind": "disband_unit", "unit_id": 7 })
    );
}
