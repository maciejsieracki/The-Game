//! R-CLAUDE-D5-SYMULACJA-100-TUR-20261231 (item 142): a 100-turn engine simulation without panics and with deterministic statistics.
//!
//! Production path as in `tests/p6_wojna_hamulec.rs`: `PlayableGame::new` + `found_first_city(None)`, seed 42,
//! then 100 calls to `advance_turn`. The session API has no separate AI-vs-AI mode; the AI phase runs for every
//! non-human player, and the human player issues no commands (the turn ends without actions).
//!
//! GOAL "AI vs AI" is realised this way on purpose: `PlayableGame::new` always creates the human player
//! (`is_human: true`, `rust-port/engine/src/domain/playable.rs:2102`), and `sync_ai_players_from_plan`
//! (`playable.rs:1530-1545`) only adds or renames AI entries, it never removes or converts the human.
//! A game built purely from AI players would need a constructor change, which is out of scope for D5.
//!
//! K1: 100 turns complete without a panic, the final turn is 101, and the game does not end early.
//! K2: two runs with the same seed produce identical statistics after every turn.

use civ_engine::domain::diplomacy::RelationStatus;
use civ_engine::{PlayableGame, StartGameParams};

const SEED: u32 = 42;
const TURNS: u32 = 100;

/// Statistics captured after one turn.
#[derive(Debug, PartialEq, Eq, Clone, Copy)]
struct TurnStats {
    turn: u32,
    city_count: usize,
    total_population: u64,
    unit_count: usize,
    player_count: usize,
    war_relation_count: usize,
}

fn game_params(seed: u32) -> StartGameParams {
    let mut params = StartGameParams {
        civ_id: "rzymianie".to_owned(),
        civ_name: "Rzymianie".to_owned(),
        seed,
        ..StartGameParams::default()
    };
    params.advanced.city_state_difficulty_override = Some("off".to_owned());
    params
}

fn collect_stats(game: &PlayableGame) -> TurnStats {
    let state = game.state();
    TurnStats {
        turn: state.turn,
        city_count: state.cities.len(),
        total_population: state.cities.iter().map(|c| u64::from(c.population)).sum(),
        unit_count: state.units.len(),
        player_count: state.players.len(),
        war_relation_count: state
            .war
            .diplomacy
            .relations
            .iter()
            .filter(|(_, relation)| relation.status == RelationStatus::War)
            .count(),
    }
}

/// Runs `TURNS` turns and returns the statistics after each one (length `TURNS`).
fn run_simulation(seed: u32) -> Vec<TurnStats> {
    let mut game = PlayableGame::new(game_params(seed)).expect("new game");
    game.found_first_city(None)
        .expect("found the first player city");
    let mut stats = Vec::with_capacity(TURNS as usize);
    for index in 0..TURNS {
        game.advance_turn()
            .unwrap_or_else(|error| panic!("turn {index} (seed {seed}): {error:?}"));
        stats.push(collect_stats(&game));
    }
    assert_eq!(
        game.state().turn,
        TURNS + 1,
        "after {TURNS} turns the current turn must be {}",
        TURNS + 1
    );
    assert!(
        game.state().koniec_gry.is_none(),
        "the game must not end before {TURNS} turns"
    );
    stats
}

#[test]
fn simulation_100_turns_completes_without_panic() {
    let stats = run_simulation(SEED);
    assert_eq!(stats.len(), TURNS as usize);
    assert!(stats.last().is_some_and(|s| s.turn == TURNS + 1));
    assert!(
        stats.iter().all(|s| s.player_count >= 2),
        "the game must have at least two players in every turn"
    );
}

#[test]
fn simulation_100_turns_same_seed_gives_identical_statistics() {
    let first = run_simulation(SEED);
    let second = run_simulation(SEED);
    assert_eq!(
        first, second,
        "two runs with seed {SEED} diverge in their statistics"
    );
}
