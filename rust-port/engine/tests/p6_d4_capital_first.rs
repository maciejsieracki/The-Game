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

/// Every city state (a city that is not a capital, of a city-state owner) belongs to a civilisation whose
/// capital stands on the map.
fn assert_no_city_without_its_capital(game: &PlayableGame) {
    let plan = start_plan(game);
    let standing: HashSet<String> = game
        .state()
        .cities
        .iter()
        .filter(|city| city.is_capital)
        .map(|city| civ_of(game, city.owner_id))
        .collect();
    for city in game.state().cities.iter().filter(|city| {
        !city.is_capital
            && (plan.simplified_diplomacy_owners.contains(&city.owner_id)
                || plan.typ_city_copy_owners.contains(&city.owner_id))
    }) {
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
        assert_capital_precedes_its_city_states(&game);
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

/// Parameters of the matrix: map size, world type, land share (`None` = the default share), seed.
fn matrix_params(
    map_size: &str,
    world: &str,
    land: Option<u8>,
    seed: u32,
    civ_types: u16,
    city_states: u16,
) -> StartGameParams {
    let mut params = StartGameParams {
        map_size: map_size.to_owned(),
        world_type_id: world.to_owned(),
        seed,
        civ_types_count: civ_types,
        city_states_count: city_states,
        ..StartGameParams::default()
    };
    if let Some(percent) = land {
        params.land_fraction_percent = percent;
        params.advanced.land_fraction_custom = true;
    }
    params
}

/// Each city state of a civilisation comes after the capital of that civilisation in the spawn list, so the
/// capital's founding decides whether its city states are founded (the promotion of a substitute capital too).
fn assert_capital_precedes_its_city_states(game: &PlayableGame) {
    let plan = start_plan(game);
    let is_city_state = |owner: PlayerId| {
        plan.simplified_diplomacy_owners.contains(&owner)
            || plan.typ_city_copy_owners.contains(&owner)
    };
    for (index, city) in plan.spawn_cities.iter().enumerate() {
        if !is_city_state(city.owner_id) {
            continue;
        }
        let civ = civ_of(game, city.owner_id);
        let capital_before = plan.spawn_cities[..index].iter().any(|earlier| {
            plan.cluster_capital_owner_ids.contains(&earlier.owner_id)
                && civ_of(game, earlier.owner_id) == civ
        });
        assert!(
            capital_before,
            "city state {} of civilisation {civ} is listed before its capital",
            city.name
        );
    }
}

/// City states of the spawn list whose civilisation has no standing capital (the approved deviation).
/// `plan` is the start plan taken before the first city: `found_first_city` empties `spawn_cities`.
fn dropped_city_states(game: &PlayableGame, plan: &PlayableStartPlan) -> usize {
    let standing: HashSet<String> = game
        .state()
        .cities
        .iter()
        .filter(|city| city.is_capital)
        .map(|city| civ_of(game, city.owner_id))
        .collect();
    plan.spawn_cities
        .iter()
        .filter(|city| {
            (plan.simplified_diplomacy_owners.contains(&city.owner_id)
                || plan.typ_city_copy_owners.contains(&city.owner_id))
                && !standing.contains(&civ_of(game, city.owner_id))
        })
        .count()
}

#[test]
fn no_city_state_without_its_capital_on_the_matrix() {
    let worlds: [(&str, Option<u8>); 4] = [
        ("wyspy", Some(20)),
        ("wyspy", None),
        ("kontynenty", None),
        ("pangea", None),
    ];
    let (mut games, mut refused, mut dropped) = (0_usize, 0_usize, 0_usize);
    let map_sizes = ["Malenki", "Mały"]; // i18n-allow: map size labels of the wizard
    for map_size in map_sizes {
        for (world, land) in worlds {
            for seed in 1..=6 {
                let mut game = PlayableGame::new(matrix_params(map_size, world, land, seed, 8, 4))
                    .expect("new game");
                assert_capital_precedes_its_city_states(&game);
                let plan = start_plan(&game).clone();
                game.found_first_city(None)
                    .expect("first city on the start");
                assert_no_city_without_its_capital(&game);
                let requested = usize::from(game.state().params.civ_types_count) - 1;
                refused += requested.saturating_sub(founded_foreign_capitals(&game));
                dropped += dropped_city_states(&game, &plan);
                games += 1;
            }
        }
    }
    println!("matrix: {games} games, {refused} refused capitals, {dropped} dropped city states in the plan");
    assert!(refused > 0, "the matrix must include a refused capital");
}
