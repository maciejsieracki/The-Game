//! R-CLAUDE-R3D-D3-LISTA-ARMII-DTO-20261231: behaviour of the army list (`army_list_dto`) on a session state.
//! Expectations derived from `buildPlayerArmyListEntries` (`gra/src/main.ts:8218` @ pin `07d2fbd72`):
//! owner filter (`main.ts:8219`), stack per hex, representative `group[0]`, `ruchLeft` = min, `ruchMax` = max.

use civ_engine::domain::army_list_view::army_list_dto;
use civ_engine::domain::playable::{
    MovementPoints, PlayableGame, PlayableState, PlayableUnit, PlayableUnitKind,
};
use civ_engine::domain::types::PositionDto;
use civ_engine::domain::{PlayerId, UnitId};
use civ_engine::StartGameParams;
use civ_view_model::{validate_army_list, KNOWN_ARMY_LIST_GAPS};

const HUMAN: u64 = 1;

fn empty_state() -> PlayableState {
    let mut state = PlayableGame::new(StartGameParams::default())
        .expect("start")
        .state()
        .clone();
    state.units.clear();
    state
}

fn unit(id: u64, owner: u64, x: u16, y: u16, ruch_left: f64, ruch: f64) -> PlayableUnit {
    PlayableUnit {
        id: UnitId::new(id),
        owner_id: PlayerId::new(owner),
        kind: PlayableUnitKind::Warrior,
        position: PositionDto::new(x, y),
        movement: MovementPoints::new(ruch_left),
        movement_max: MovementPoints::new(ruch),
        selected: false,
    }
}

#[test]
fn without_units_the_list_is_empty_and_lists_every_known_gap() {
    let state = empty_state();
    let dto = army_list_dto(&state, PlayerId::new(HUMAN));
    assert!(dto.entries.is_empty(), "no units: no army");
    assert_eq!(dto.viewer_owner_id, HUMAN);
    validate_army_list(&dto).expect("valid answer");
    assert_eq!(
        dto.gaps,
        KNOWN_ARMY_LIST_GAPS
            .iter()
            .map(|g| (*g).to_owned())
            .collect::<Vec<_>>()
    );
}

#[test]
fn only_the_viewer_units_are_listed_and_foreign_units_never_appear() {
    let mut state = empty_state();
    state.units = vec![
        unit(10, HUMAN, 2, 2, 2.0, 2.0),
        unit(11, 2, 2, 2, 2.0, 2.0),
        unit(12, 3, 5, 5, 1.0, 1.0),
        unit(13, HUMAN, 7, 1, 2.0, 2.0),
    ];
    let dto = army_list_dto(&state, PlayerId::new(HUMAN));
    let ids: Vec<u64> = dto.entries.iter().map(|e| e.id).collect();
    assert_eq!(
        ids,
        vec![10, 13],
        "foreign units on the same hex are excluded"
    );
    assert!(dto.entries.iter().all(|e| e.unit_count == 1));
    validate_army_list(&dto).expect("valid answer");
}

#[test]
fn units_on_one_hex_form_one_stack_led_by_the_first_unit_with_min_left_and_max_ruch() {
    let mut state = empty_state();
    // Web `group[0]` = first unit of the stack in state order; ruchLeft = min, ruchMax = max (`main.ts:8268`).
    state.units = vec![
        unit(21, HUMAN, 4, 4, 2.0, 2.0),
        unit(22, HUMAN, 4, 4, 0.0, 3.0),
        unit(23, HUMAN, 4, 4, 1.0, 2.0),
    ];
    let dto = army_list_dto(&state, PlayerId::new(HUMAN));
    assert_eq!(dto.entries.len(), 1);
    let stack = &dto.entries[0];
    assert_eq!(stack.id, 21);
    assert_eq!(stack.unit_count, 3);
    assert_eq!(stack.unit_type_ids, vec!["Wojownik".to_owned()]);
    assert_eq!((stack.hex_x, stack.hex_y), (4, 4));
    assert_eq!(stack.ruch_left, 0.0, "min over the stack");
    assert_eq!(stack.ruch_max, 3.0, "max over the stack");
    validate_army_list(&dto).expect("valid answer");
}

#[test]
fn entries_are_ordered_by_type_then_count_then_id_for_every_run() {
    let mut state = empty_state();
    state.units = vec![
        unit(31, HUMAN, 9, 9, 1.0, 1.0),
        unit(32, HUMAN, 1, 1, 1.0, 1.0),
        unit(33, HUMAN, 1, 1, 1.0, 1.0),
        unit(34, HUMAN, 5, 5, 1.0, 1.0),
    ];
    let first = army_list_dto(&state, PlayerId::new(HUMAN));
    let second = army_list_dto(&state, PlayerId::new(HUMAN));
    assert_eq!(first, second, "pure function: same state, same answer");
    let counts: Vec<u64> = first.entries.iter().map(|e| e.unit_count).collect();
    assert_eq!(counts, vec![1, 1, 2], "count 1 before count 2, ties by id");
    let ids: Vec<u64> = first.entries.iter().map(|e| e.id).collect();
    assert_eq!(ids, vec![31, 34, 32]);
}

#[test]
fn the_list_does_not_change_the_state() {
    let mut state = empty_state();
    state.units = vec![unit(41, HUMAN, 0, 0, 1.0, 2.0)];
    let before = state.clone();
    let _ = army_list_dto(&state, PlayerId::new(HUMAN));
    assert_eq!(state, before);
}
