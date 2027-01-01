//! `R-CLAUDE-D6-ZASADY-PRODUKCJA-PARYTET-20261230` (D6 item 17, stage A): city Science of the session state.
//! Web pin: `07d2fbd72`. The expected values are produced by the web code itself (`advanceCityEconomy`), see
//! `p6_produkcja_vectors/gen-nauka.mjs`. The inputs of that run are written by [`dump_nauka_inputs`]; the tests
//! assert that the live state still equals those inputs, so a stale oracle fails instead of passing.

use std::collections::{BTreeMap, BTreeSet};

use civ_engine::domain::ai_turn_research::{city_economy_science, difficulty_science_bonus};
use civ_engine::domain::playable::{PlayableCity, PlayableState};
use civ_engine::domain::turn_economy_loop::city_science_by_city;
use civ_engine::{CityId, PlayableGame, PlayerId, PositionDto, StartGameParams};
use serde_json::{json, Value};

const INPUTS: &str = include_str!("p6_produkcja_vectors/nauka-inputs.json");
const EXPECTED: &str = include_str!("p6_produkcja_vectors/nauka-expected.json");
const HUMAN: u64 = 1;
/// Hexes around every city that are written to the oracle inputs (more than the largest city range).
const RADIUS: i32 = 7;

/// `(name, civilization, difficulty, seed)` of the new games.
const GAMES: [(&str, &str, &str, u32); 3] = [
    ("normal-rzymianie", "rzymianie", "Normalny", 11),
    ("easy-grecy", "grecy", "Łatwy", 7), // i18n-allow: difficulty label of the start params
    ("hard-egipt", "egipt", "Trudny", 3),
];

fn params(civ_id: &str, difficulty: &str, seed: u32) -> StartGameParams {
    StartGameParams {
        civ_id: civ_id.to_owned(),
        difficulty: difficulty.to_owned(),
        seed,
        ..StartGameParams::default()
    }
}

/// A new game whose first city was founded by the player command.
fn founded(civ_id: &str, difficulty: &str, seed: u32) -> PlayableGame {
    let mut game = PlayableGame::new(params(civ_id, difficulty, seed)).expect("new game");
    game.found_first_city(None).expect("first city");
    game
}

/// The founded game grown by hand: a second and a third human city far from the capital, larger populations,
/// a library and the `Waluta` technology, so corruption, worked tiles and building Science are exercised.
fn grown_state() -> PlayableState {
    let mut state = founded("rzymianie", "Normalny", 11).state().clone();
    let capital = state
        .cities
        .iter()
        .find(|c| c.owner_id.get() == HUMAN)
        .expect("human city")
        .clone();
    let taken: Vec<(i32, i32)> = state.cities.iter().map(|c| xy(c.position)).collect();
    let mut free = state.map.tiles.iter().filter(|t| {
        t.passable
            && distance(xy(t.position), xy(capital.position)) >= 9
            && taken.iter().all(|&p| distance(xy(t.position), p) >= 6)
    });
    let second = free.next().expect("second site").position;
    let third = free
        .find(|t| distance(xy(t.position), xy(second)) >= 8)
        .expect("third site")
        .position;
    for (id, position, population) in [(9001, second, 4), (9002, third, 7)] {
        state.cities.push(PlayableCity {
            id: CityId::new(id),
            owner_id: PlayerId::new(HUMAN),
            name: format!("city-{id}"),
            position,
            is_capital: false,
            population,
            culture: 0,
        });
    }
    state
        .stores
        .buildings_by_city
        .insert(9002, vec!["biblioteka".to_owned()]);
    state
        .stores
        .researched_techs_by_owner
        .entry(HUMAN)
        .or_default()
        .insert("Waluta".to_owned());
    state
}

fn xy(position: PositionDto) -> (i32, i32) {
    (i32::from(position.x()), i32::from(position.y()))
}

fn distance(a: (i32, i32), b: (i32, i32)) -> i32 {
    let (dq, dr) = (a.0 - b.0, a.1 - b.1);
    dq.abs().max(dr.abs()).max((dq + dr).abs())
}

fn scenarios() -> Vec<(String, PlayableState)> {
    let mut out: Vec<(String, PlayableState)> = GAMES
        .iter()
        .map(|&(name, civ, difficulty, seed)| {
            (
                name.to_owned(),
                founded(civ, difficulty, seed).state().clone(),
            )
        })
        .collect();
    out.push(("grown".to_owned(), grown_state()));
    out
}

/// Everything the web run needs, in the port's own terms (the generator translates it to the web shapes).
fn inputs_of(state: &PlayableState) -> Value {
    let centres: Vec<(i32, i32)> = state.cities.iter().map(|c| xy(c.position)).collect();
    let near = |p: PositionDto| centres.iter().any(|&c| distance(xy(p), c) <= RADIUS);
    let tiles: Vec<Value> = state
        .map
        .tiles
        .iter()
        .filter(|t| near(t.position))
        .map(|t| {
            json!([
                t.position.x(),
                t.position.y(),
                format!("{:?}", t.terrain),
                t.forest
            ])
        })
        .collect();
    let features: Vec<Value> = state
        .map
        .features
        .hexes
        .iter()
        .filter(|f| near(f.position))
        .map(|f| json!([f.position.x(), f.position.y(), f.river, f.deposit]))
        .collect();
    let improvements: Vec<Value> = state
        .map
        .improvements
        .iter()
        .filter(|i| near(i.position))
        .map(|i| json!([i.position.x(), i.position.y(), i.ulepszenie, i.ulepszenia]))
        .collect();
    let cities: Vec<Value> = state
        .cities
        .iter()
        .map(|c| {
            json!({
                "id": c.id.get(),
                "owner": c.owner_id.get(),
                "human": state.players.iter().any(|p| p.id == c.owner_id && p.is_human),
                "q": c.position.x(),
                "r": c.position.y(),
                "population": c.population,
                "built": state.stores.buildings_by_city.get(&c.id.get()).cloned().unwrap_or_default(),
            })
        })
        .collect();
    let owners: BTreeSet<u64> = state.cities.iter().map(|c| c.owner_id.get()).collect();
    let civs: BTreeMap<String, String> = owners
        .iter()
        .map(|&o| {
            let civ = state
                .players
                .iter()
                .find(|p| p.id.get() == o)
                .map(|p| p.civilization.clone())
                .filter(|c| !c.is_empty())
                .or_else(|| {
                    state.start_plan.as_ref().and_then(|plan| {
                        plan.ai_owners
                            .iter()
                            .find(|a| a.owner_id.get() == o)
                            .map(|a| a.civ_id.clone())
                    })
                })
                .unwrap_or_default();
            (o.to_string(), civ)
        })
        .collect();
    let techs: BTreeMap<String, BTreeSet<String>> = owners
        .iter()
        .map(|&o| {
            let done = state.stores.researched_techs_by_owner.get(&o);
            (o.to_string(), done.cloned().unwrap_or_default())
        })
        .collect();
    json!({
        "difficulty": state.params.difficulty,
        "epochId": state.params.epoch_id,
        "tiles": tiles,
        "features": features,
        "improvements": improvements,
        "cities": cities,
        "civs": civs,
        "techs": techs,
    })
}

fn expected() -> Value {
    serde_json::from_str(EXPECTED).expect("expected json")
}

/// Web Science of the cities of one owner in a scenario, keyed by city id.
fn web_science(name: &str, state: &PlayableState, owner: u64) -> BTreeMap<u64, f64> {
    let table = expected();
    state
        .cities
        .iter()
        .filter(|c| c.owner_id.get() == owner)
        .map(|c| {
            let value = table["scenarios"][name][c.id.get().to_string()]
                .as_f64()
                .expect("web science of the city");
            (c.id.get(), value)
        })
        .collect()
}

#[test]
fn live_state_matches_the_oracle_inputs() {
    let committed: Value = serde_json::from_str(INPUTS).expect("inputs json");
    for (name, state) in scenarios() {
        assert_eq!(inputs_of(&state), committed[&name], "{name}");
    }
}

#[test]
fn city_science_equals_the_web_for_every_city_and_owner() {
    let mut cities = 0;
    let mut positive = 0;
    for (name, state) in scenarios() {
        let owners: BTreeSet<u64> = state.cities.iter().map(|c| c.owner_id.get()).collect();
        assert!(owners.len() > 1, "{name}: the human and at least one AI");
        for owner in owners {
            let web = web_science(&name, &state, owner);
            assert_eq!(
                city_science_by_city(&state, PlayerId::new(owner)),
                web,
                "{name}, owner {owner}"
            );
            assert_eq!(
                city_economy_science(&state, PlayerId::new(owner)),
                web.values().sum::<f64>(),
                "{name}, owner {owner}"
            );
            cities += web.len();
            positive += web.values().filter(|v| **v > 0.0).count();
        }
    }
    assert!(
        cities >= 3 && positive >= 3,
        "{cities} cities, {positive} with Science"
    );
}

#[test]
fn an_owner_without_cities_gets_no_science() {
    let game = PlayableGame::new(params("rzymianie", "Normalny", 11)).expect("new game");
    assert!(game.state().cities.is_empty());
    assert_eq!(
        city_economy_science(game.state(), PlayerId::new(HUMAN)),
        0.0
    );
    let founded = founded("rzymianie", "Normalny", 11);
    assert_eq!(
        city_economy_science(founded.state(), PlayerId::new(999)),
        0.0
    );
}

fn human_pool(game: &PlayableGame) -> f64 {
    game.human_research_view().expect("view").pool
}

#[test]
fn advance_turn_adds_the_web_science_to_the_human_pool_and_the_ai_pools() {
    for (name, civ, difficulty, seed) in GAMES {
        let mut game = founded(civ, difficulty, seed);
        let before = game.state().clone();
        assert_eq!(human_pool(&game), 0.0, "{name}");
        let human: f64 = web_science(name, &before, HUMAN).values().sum();
        game.advance_turn().expect("turn");
        assert_eq!(human_pool(&game), human, "{name}: human pool");

        let level = match difficulty {
            "Łatwy" => 1, // i18n-allow: difficulty label of the start params
            "Trudny" => 3,
            _ => 2,
        };
        let plan = before.start_plan.as_ref().expect("plan");
        let mut checked = 0;
        let owners: BTreeSet<u64> = before
            .cities
            .iter()
            .map(|c| c.owner_id.get())
            .filter(|&o| o != HUMAN)
            // `ai_turn_exec::ai_owner_list` leaves the city-state copies of the player's type out of the AI turn, so
            // the port does not bank Science for them yet (the web does, `main.ts:38950`).
            .filter(|&o| !plan.typ_city_copy_owners.contains(&PlayerId::new(o)))
            .collect();
        for owner in owners {
            let id = PlayerId::new(owner);
            let city_state = plan.simplified_diplomacy_owners.contains(&id)
                || plan.typ_city_copy_owners.contains(&id);
            let bonus = if city_state {
                0.0
            } else {
                difficulty_science_bonus(level)
            };
            let web: f64 = web_science(name, &before, owner).values().sum();
            let done_before = before.stores.researched_techs_by_owner.get(&owner);
            let done_after = game.state().stores.researched_techs_by_owner.get(&owner);
            // A pool that paid for a technology in the same turn is no longer equal to the income.
            if done_before == done_after {
                let pool = game
                    .state()
                    .economy
                    .ai_science_pool_by_owner
                    .get(&owner)
                    .copied()
                    .unwrap_or(0.0);
                assert_eq!(pool, web + bonus, "{name}: AI owner {owner}");
                checked += 1;
            }
        }
        assert!(checked > 0, "{name}: no AI pool was checked");
    }
}

#[test]
fn research_ends_from_city_science_alone() {
    let mut game = founded("rzymianie", "Normalny", 11);
    let science: f64 = web_science("normal-rzymianie", game.state(), HUMAN)
        .values()
        .sum();
    assert!(science > 0.0, "the web gives a new city no Science");
    let target = game.human_research_view().expect("view").available[0].clone();
    game.set_research_target(&target).expect("target");
    let cost = f64::from(game.human_research_view().expect("view").target_cost);
    let has = |g: &PlayableGame| {
        g.state()
            .stores
            .researched_techs_by_owner
            .get(&HUMAN)
            .is_some_and(|set| set.contains(&target))
    };
    // D6-104: the city grows during these turns, so the Science of a turn changes. The web banks the Science of the
    // tick before the growth of the same turn (`main.ts:38897-39013`, growth `:39930`), so the research ends in the
    // first turn whose summed pre-turn city Science reaches the cost.
    let mut pool = 0.0;
    let mut turn = 0;
    while pool < cost {
        turn += 1;
        assert!(!has(&game), "researched before turn {turn}");
        assert!(turn <= 200, "the research never ends");
        pool += city_science_by_city(game.state(), PlayerId::new(HUMAN))
            .values()
            .sum::<f64>();
        game.advance_turn().expect("turn");
    }
    assert!(has(&game), "{target} costs {cost}, {turn} turns");
}

#[test]
fn a_loaded_save_continues_like_the_game_without_save() {
    let mut reference = founded("rzymianie", "Normalny", 11);
    reference.advance_turn().expect("turn");
    let (mut loaded, _report) =
        PlayableGame::load_json(&reference.save_json().expect("save")).expect("load");
    for _ in 0..2 {
        reference.advance_turn().expect("turn");
        loaded.advance_turn().expect("turn");
    }
    assert_eq!(human_pool(&loaded), human_pool(&reference));
    assert!(human_pool(&loaded) > 0.0);
    assert_eq!(
        serde_json::to_value(loaded.state()).expect("state"),
        serde_json::to_value(reference.state()).expect("state")
    );
}

/// Writes the oracle inputs: `cargo test --test suite_g10 dump_nauka_inputs -- --ignored`, then run
/// `node tests/p6_produkcja_vectors/gen-nauka.mjs` (see its header).
#[test]
#[ignore = "writes the oracle inputs"]
fn dump_nauka_inputs() {
    let all: BTreeMap<String, Value> = scenarios()
        .into_iter()
        .map(|(name, state)| (name, inputs_of(&state)))
        .collect();
    let path = concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/tests/p6_produkcja_vectors/nauka-inputs.json"
    );
    std::fs::write(path, serde_json::to_string(&all).expect("json")).expect("write inputs");
}
