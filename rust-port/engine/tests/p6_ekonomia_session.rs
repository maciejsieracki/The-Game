//! R-CLAUDE-D6-TURA-EKONOMIA-20261231, stage A: the economy tick context built from the session state
//! (`run_session_economy_tick`). The tick must run on a founded session and on an empty one, leave the
//! session state untouched, and report one bank per owner with cities.

use civ_engine::domain::playable::{PlayableGame, StartGameParams};
use civ_engine::domain::turn_economy_loop::run_session_economy_tick;

/// Owner id of the primary human seat (`HUMAN_PLAYER_ID` is crate-private).
const HUMAN_SEAT_OWNER_ID: i64 = 1;

#[test]
fn economy_tick_runs_on_founded_session_and_keeps_state() {
    let game = PlayableGame::new_with_founded_start_city(StartGameParams::default())
        .expect("new game with founded start city");
    let state = game.state().clone();
    assert!(!state.cities.is_empty(), "scenario founds a city");

    let tick = run_session_economy_tick(game.state());

    assert_eq!(
        tick.cities.len(),
        state.cities.len(),
        "one City per session city"
    );
    for (before, after) in state.cities.iter().zip(&tick.cities) {
        assert_eq!(after.id, before.id.get().to_string());
        assert!(after.population.is_finite());
    }
    assert!(
        tick.outcome
            .banks
            .iter()
            .any(|bank| bank.is_human && bank.owner_id == HUMAN_SEAT_OWNER_ID),
        "human owner has a bank: {:?}",
        tick.outcome.banks
    );
    assert_eq!(
        game.state(),
        &state,
        "tick takes the state by reference only"
    );
}

#[test]
fn economy_tick_runs_on_session_without_cities() {
    let game = PlayableGame::new(StartGameParams::default()).expect("new game");
    let tick = run_session_economy_tick(game.state());
    assert!(tick.cities.is_empty());
    assert!(tick.extras.is_empty());
}
