//! R-CLAUDE-D6-TURA-EKONOMIA-20261231: the economy tick context built from the session state
//! (`run_session_economy_tick`, stage A) and its wiring into `advance_turn` (stage B1: banking of the human and AI
//! treasuries and of the city stock in the Economy phase).

use civ_engine::domain::playable::{PlayableGame, StartGameParams};
use civ_engine::domain::turn_economy_loop::run_session_economy_tick;

/// Owner id of the primary human seat (`HUMAN_PLAYER_ID` is crate-private).
const HUMAN_SEAT_OWNER_ID: i64 = 1;

#[test]
fn economy_tick_runs_on_founded_session_and_is_pure() {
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
    // The tick reads the state; a second tick over the same state gives the same outcome.
    let again = run_session_economy_tick(game.state());
    assert_eq!(
        again.outcome, tick.outcome,
        "tick is a function of the state"
    );
    assert_eq!(
        again.cities, tick.cities,
        "tick cities are a function of the state"
    );
}

#[test]
fn economy_tick_runs_on_session_without_cities() {
    let game = PlayableGame::new(StartGameParams::default()).expect("new game");
    let tick = run_session_economy_tick(game.state());
    assert!(tick.cities.is_empty());
    assert!(tick.extras.is_empty());
}

#[test]
fn advance_turn_banks_the_city_economy_into_the_human_treasury() {
    let mut game = PlayableGame::new_with_founded_start_city(StartGameParams::default())
        .expect("new game with founded start city");
    let before = game.state().clone();

    // Expected value from the same tick over the pre-turn state (no war phase changes the treasury in this scenario).
    let expected_tick = run_session_economy_tick(&before);
    let bank = expected_tick
        .outcome
        .banks
        .iter()
        .find(|bank| bank.is_human && bank.owner_id == HUMAN_SEAT_OWNER_ID)
        .expect("human bank");
    let expected_treasury = bank.apply_treasury(before.economy.treasury);
    assert_ne!(
        expected_treasury, before.economy.treasury,
        "the scenario gives the capital a non-zero city income, so the wiring is observable"
    );

    game.advance_turn().expect("advance turn");

    assert_eq!(
        game.state().economy.treasury,
        expected_treasury,
        "advance_turn writes the human bank into economy.treasury"
    );
    for (city_id, stock) in expected_tick
        .cities
        .iter()
        .filter_map(|city| city.surowce.as_ref().map(|s| (&city.id, s)))
    {
        let id: u64 = city_id.parse().expect("city id is numeric");
        assert_eq!(
            game.state().economy.city_stock.get(&id),
            Some(stock),
            "city stock written back for city {id}"
        );
    }
}

#[test]
fn saved_and_restored_session_takes_the_same_next_turn() {
    let mut continued = PlayableGame::new_with_founded_start_city(StartGameParams::default())
        .expect("new game with founded start city");
    let json = continued.save_json().expect("save session");
    let (mut restored, _report) = PlayableGame::load_json(&json).expect("load session");

    continued.advance_turn().expect("turn without save");
    restored.advance_turn().expect("turn after restore");
    assert_eq!(
        restored.state(),
        continued.state(),
        "a turn after a save and load gives the same state as a turn without the save"
    );
}
