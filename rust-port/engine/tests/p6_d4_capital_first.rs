//! R-CLAUDE-D4-STOLICA-PIERWSZA-20261231 (approved deviation from the web, owner decision 2026-12-31):
//! the capital of a civilisation comes first, and a civilisation whose capital is refused gets no city
//! states of its type. The web (pin `07d2fbd72`) removes the whole type in `cluster-spawn.ts:335-402`
//! but `spawnPendingForeignClusters` (`main.ts:11304-11400`) still founds its city states.

use std::collections::HashSet;

use civ_engine::domain::playable::{PlayableGame, PlayableStartPlan, StartGameParams};
use civ_engine::domain::PlayerId;

const HUMAN: PlayerId = PlayerId::new(1);

/// A wizard game on a tiny island map with 20 % of land.
fn island_params(map_size: &str, seed: u32, civ_types: u16, city_states: u16) -> StartGameParams {
    let mut params = StartGameParams {
        map_size: map_size.to_owned(),
        world_type_id: "wyspy".to_owned(), // i18n-allow: world type key of the wizard
        seed,
        civ_types_count: civ_types,
        city_states_count: city_states,
        land_fraction_percent: 20,
        ..StartGameParams::default()
    };
    params.advanced.land_fraction_custom = true;
    params
}

fn start_plan(game: &PlayableGame) -> &PlayableStartPlan {
    game.state().start_plan.as_ref().expect("start plan")
}

/// Civilisation of an owner: the human's own civilisation, or the type the start plan gave the AI owner.
fn civ_of(game: &PlayableGame, owner: PlayerId) -> String {
    if owner == HUMAN {
        return game.state().params.civ_id.clone();
    }
    start_plan(game)
        .ai_owners
        .iter()
        .find(|entry| entry.owner_id == owner)
        .map(|entry| entry.civ_id.clone())
        .expect("every AI owner has a civilisation")
}

/// Every city that is not a capital belongs to a civilisation whose capital stands on the map.
fn assert_no_city_without_its_capital(game: &PlayableGame) {
    let standing: HashSet<String> = game
        .state()
        .cities
        .iter()
        .filter(|city| city.is_capital)
        .map(|city| civ_of(game, city.owner_id))
        .collect();
    for city in game.state().cities.iter().filter(|city| !city.is_capital) {
        let civ = civ_of(game, city.owner_id);
        assert!(
            standing.contains(&civ),
            "city {} of civilisation {civ} stands without the capital of its type",
            city.name
        );
    }
}

/// Foreign civilisations whose capital stands on the map.
fn founded_foreign_capitals(game: &PlayableGame) -> usize {
    start_plan(game)
        .cluster_capital_owner_ids
        .iter()
        .filter(|id| game.state().cities.iter().any(|c| c.owner_id == **id))
        .count()
}

#[test]
fn city_states_of_a_civilisation_are_not_founded_without_its_capital() {
    // Tiny islands: the capital of some civilisations is refused, their city states must not stand.
    let mut refused_capitals = 0;
    for seed in 1..=12 {
        let mut game = PlayableGame::new(island_params("Malenki", seed, 8, 4)).expect("new game"); // i18n-allow: map size label of the wizard
        game.found_first_city(None)
            .expect("first city on the start");
        assert_no_city_without_its_capital(&game);
        let requested = usize::from(game.state().params.civ_types_count) - 1;
        refused_capitals += requested.saturating_sub(founded_foreign_capitals(&game));
    }
    assert!(
        refused_capitals > 0,
        "the seeds must include a refused capital, otherwise the rule is not exercised"
    );
}

#[test]
fn seed_three_keeps_the_unplaced_count_with_the_city_states_of_the_refused_type_dropped() {
    let mut game = PlayableGame::new(island_params("Malenki", 3, 8, 4)).expect("new game"); // i18n-allow: map size label of the wizard
    game.found_first_city(None)
        .expect("first city on the start");
    assert_no_city_without_its_capital(&game);
    let requested = usize::from(game.state().params.civ_types_count) - 1;
    assert_eq!(
        requested - founded_foreign_capitals(&game),
        1,
        "one capital is refused on seed 3"
    );
}
