//! R-CLAUDE-R3D-D3-KONTAKTY-DYPLOMATYCZNE-20261224: the diplomacy list reads the contacts discovered by the seat
//! from the session (web `getDiplomaticContacts`, `gra/src/main.ts:22523`; list `buildPlayerDiploRelations`,
//! `main.ts:8321`).
//!
//! The new-game scenario goes ONLY through public commands (new game, found the capital, select and move a unit,
//! end turn, save and load). Contacts are not written into the state by hand: they come from vision
//! (`refresh_discovered`, called by `move_unit` and `advance_turn`).

use std::collections::BTreeSet;

use civ_engine::domain::diplo_list_view::diplo_list_dto;
use civ_engine::domain::playable::{PlayableGame, PlayablePlayer, PlayableState};
use civ_engine::domain::player_war_session::{
    contacts_from_visibility, merge_discovered, merge_established, read_discovered,
    read_established, KEY_DISCOVERED_OWNERS,
};
use civ_engine::domain::types::PositionDto;
use civ_engine::domain::{PlayerId, UnitId};
use civ_engine::StartGameParams;
use civ_view_model::DiploListDto;
use serde_json::json;

const SEED: u32 = 11;
/// Upper bound on turns spent waiting for the unit to reach the neighbour or to return to the capital.
const MAX_TURNS: usize = 80;

fn human_of(state: &PlayableState) -> PlayerId {
    state
        .players
        .iter()
        .find(|p| p.is_human)
        .expect("human seat")
        .id
}

fn rivals_of(state: &PlayableState) -> Vec<PlayerId> {
    state
        .players
        .iter()
        .filter(|p| !p.is_human)
        .map(|p| p.id)
        .collect()
}

fn listed_dto(state: &PlayableState, viewer: PlayerId) -> DiploListDto {
    diplo_list_dto(state, viewer).expect("diplomacy list answer")
}

fn listed(state: &PlayableState, viewer: PlayerId) -> Vec<u64> {
    listed_dto(state, viewer)
        .entries
        .iter()
        .map(|e| e.owner_id)
        .collect()
}

fn unit_position(state: &PlayableState, unit: UnitId) -> Option<PositionDto> {
    state
        .units
        .iter()
        .find(|u| u.id == unit)
        .map(|u| u.position)
}

fn distance(a: PositionDto, b: PositionDto) -> i32 {
    (i32::from(a.x()) - i32::from(b.x())).abs() + (i32::from(a.y()) - i32::from(b.y())).abs()
}

fn offset(p: PositionDto, dx: i32, dy: i32) -> Option<PositionDto> {
    let x = u16::try_from(i32::from(p.x()) + dx).ok()?;
    let y = u16::try_from(i32::from(p.y()) + dy).ok()?;
    Some(PositionDto::new(x, y))
}

/// Owners in sight of `seat` now (web `computeDiplomaticContacts` over `currentVisible()`).
fn in_sight(game: &PlayableGame, seat: PlayerId) -> BTreeSet<i64> {
    contacts_from_visibility(game.state(), game.fog_session(), seat)
}

/// Re-issues the march order for `unit` towards `to` unless the unit already stands there.
fn order_march(game: &mut PlayableGame, unit: UnitId, to: PositionDto) {
    if unit_position(game.state(), unit) != Some(to) {
        game.select_unit(unit.get()).expect("select the unit");
        game.move_unit(unit.get(), to).expect("march order");
    }
}

fn new_game_with_capital() -> PlayableGame {
    let mut game = PlayableGame::new(StartGameParams {
        seed: SEED,
        ..StartGameParams::default()
    })
    .expect("new game");
    game.found_first_city(None).expect("found the capital");
    game
}

#[test]
fn contact_appears_after_the_unit_sees_the_neighbour_and_survives_losing_sight() {
    let mut game = new_game_with_capital();
    let human = human_of(game.state());
    let state = game.state().clone();
    let unit = state
        .units
        .iter()
        .find(|u| u.owner_id == human)
        .expect("unit of the human seat")
        .clone();
    let capital = state
        .cities
        .iter()
        .find(|c| c.owner_id == human && c.is_capital)
        .expect("human capital")
        .position;
    let rivals = rivals_of(&state);
    let before = listed(&state, human);
    // The neighbour: an AI rival that is not listed before the discovery and whose city is closest to the unit.
    let neighbour = state
        .cities
        .iter()
        .filter(|c| rivals.contains(&c.owner_id) && !before.contains(&c.owner_id.get()))
        .min_by_key(|c| distance(c.position, unit.position))
        .expect("an AI rival outside the initial contacts")
        .clone();
    let target = neighbour.owner_id;
    assert!(
        !listed(&state, human).contains(&target.get()),
        "before the discovery the neighbour is not listed"
    );

    let candidates: Vec<PositionDto> = (-1..=1)
        .flat_map(|dy| (-1..=1).map(move |dx| (dx, dy)))
        .filter(|&(dx, dy)| (dx, dy) != (0, 0))
        .filter_map(|(dx, dy)| offset(neighbour.position, dx, dy))
        .collect();
    // Destination: the first tile next to the neighbour's city that the move command accepts.
    game.select_unit(unit.id.get()).expect("select the unit");
    let destination = candidates
        .into_iter()
        .find(|&p| game.move_unit(unit.id.get(), p).is_ok())
        .expect("a move towards the neighbour");
    assert_ne!(destination, neighbour.position);
    // Sight before the march: the capital and the unit still at the capital do not see the neighbour.
    assert!(
        !in_sight(&game, human).contains(&(target.get() as i64)),
        "before the march the neighbour is out of sight"
    );

    // Each turn the player re-issues the march order (one segment per turn, as web `planMarchTo`), then ends the turn.
    let mut turns = 0;
    while !listed(game.state(), human).contains(&target.get()) {
        assert!(
            turns < MAX_TURNS,
            "the neighbour did not appear in the list within {MAX_TURNS} turns"
        );
        order_march(&mut game, unit.id, destination);
        game.advance_turn().expect("end turn");
        turns += 1;
    }
    // Discovery by sight: the neighbour is in sight now, and it was not before the march (cities do not move,
    // so the change comes from the unit's walk).
    assert!(
        in_sight(&game, human).contains(&(target.get() as i64)),
        "at the discovery the neighbour is in sight"
    );
    let discovered = read_discovered(&game.state().war.opaque, human.get() as i64).expect("save");
    assert!(
        discovered.contains(&(target.get() as i64)),
        "the discovery is stored in the seat's save entry"
    );
    let rows = game
        .state()
        .war
        .opaque
        .get(KEY_DISCOVERED_OWNERS)
        .and_then(|v| v.as_array())
        .expect("discovered key after the discovery");
    assert!(
        rows.iter().all(|row| row
            .as_array()
            .is_some_and(|p| p.len() == 2 && p[1].is_array())),
        "web shape [[humanId,[ownerIds]]]: {rows:?}"
    );

    // Losing sight: the unit walks back to the capital; the neighbour stays listed (the discovered set is permanent).
    let mut back = 0;
    while unit_position(game.state(), unit.id) != Some(capital) {
        assert!(back < MAX_TURNS, "the unit did not return to the capital");
        order_march(&mut game, unit.id, capital);
        game.advance_turn().expect("end turn");
        back += 1;
    }
    assert!(
        !in_sight(&game, human).contains(&(target.get() as i64)),
        "back at the capital the neighbour is out of sight"
    );
    for _ in 0..3 {
        game.advance_turn().expect("end turn");
        assert!(
            listed(game.state(), human).contains(&target.get()),
            "after losing sight the neighbour is still listed"
        );
    }

    // Save and load: the list is unchanged.
    let json = game.save_json().expect("save");
    let (loaded, _report) = PlayableGame::load_json(&json).expect("load");
    assert_eq!(
        listed_dto(loaded.state(), human),
        listed_dto(game.state(), human),
        "after save and load the list is unchanged"
    );
}

#[test]
fn each_human_seat_lists_only_its_own_discovered_contacts() {
    let game = new_game_with_capital();
    let mut state = game.state().clone();
    let seat1 = human_of(&state);
    let rivals = rivals_of(&state);
    assert!(rivals.len() >= 2, "the scenario needs two AI rivals");
    let seat2 = PlayerId::new(state.players.iter().map(|p| p.id.get()).max().unwrap_or(0) + 1);
    // The second human seat is added inside the test; the contacts of both seats are written by the save producer.
    state.players.push(PlayablePlayer {
        id: seat2,
        name: "Second seat".to_owned(),
        civilization: "player-2".to_owned(),
        is_human: true,
    });
    state.war.opaque.remove(KEY_DISCOVERED_OWNERS);
    merge_discovered(
        &mut state.war.opaque,
        seat1.get() as i64,
        &BTreeSet::from([rivals[0].get() as i64]),
    )
    .expect("seat 1 contacts");
    merge_discovered(
        &mut state.war.opaque,
        seat2.get() as i64,
        &BTreeSet::from([rivals[1].get() as i64]),
    )
    .expect("seat 2 contacts");
    assert_eq!(
        listed(&state, seat1),
        vec![rivals[0].get()],
        "seat 1 lists its own contacts"
    );
    assert_eq!(
        listed(&state, seat2),
        vec![rivals[1].get()],
        "seat 2 lists its own contacts"
    );
}

#[test]
fn formal_contact_alone_does_not_put_a_civilization_on_the_list() {
    let game = new_game_with_capital();
    let mut state = game.state().clone();
    let seat = human_of(&state);
    let rival = rivals_of(&state)[0];
    state.war.opaque.remove(KEY_DISCOVERED_OWNERS);
    merge_established(
        &mut state.war.opaque,
        seat.get() as i64,
        &BTreeSet::from([rival.get() as i64]),
    )
    .expect("formal contact");
    assert!(
        read_established(&state.war.opaque, seat.get() as i64)
            .expect("save")
            .contains(&(rival.get() as i64)),
        "the formal contact is stored"
    );
    assert!(
        listed(&state, seat).is_empty(),
        "a formal contact without discovery makes no list entry (web getDiplomaticContacts)"
    );
}

#[test]
fn malformed_contacts_entry_is_a_named_error_not_an_empty_list() {
    let game = new_game_with_capital();
    let mut state = game.state().clone();
    let seat = human_of(&state);
    state
        .war
        .opaque
        .insert(KEY_DISCOVERED_OWNERS.to_owned(), json!("malformed"));
    let error = diplo_list_dto(&state, seat).expect_err("a malformed entry must be an error");
    assert!(
        error.contains(KEY_DISCOVERED_OWNERS),
        "the error names the save key: {error}"
    );
}
