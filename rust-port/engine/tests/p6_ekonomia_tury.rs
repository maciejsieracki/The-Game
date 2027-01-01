//! R-CLAUDE-D6-TURA-EKONOMIA-20261231 (D6-104, K3): the city economy and production of `advance_turn`, turn by turn.
//! Web pin: `07d2fbd72`. The expected values are produced by the web code itself, see
//! `p6_ekonomia_vectors/gen-ekonomia.mjs`. Its inputs are written by [`dump_ekonomia_inputs`]; the tests assert
//! that the live session still equals those inputs, so a stale oracle fails instead of passing.

use std::collections::BTreeSet;

use civ_engine::domain::city_capture_apply::PlayableProductionKind;
use civ_engine::domain::playable::PlayableState;
use civ_engine::{PlayableGame, PositionDto, StartGameParams};
use serde_json::{json, Value};

const INPUTS: &str = include_str!("p6_ekonomia_vectors/ekonomia-inputs.json");
const EXPECTED: &str = include_str!("p6_ekonomia_vectors/ekonomia-expected.json");
/// Web human seat is owner 0; the port keeps it as owner 1.
const HUMAN: u64 = 1;
const RADIUS: i32 = 7;
const TURNS: usize = 12;
/// Buildings tried for the queue of a new city; the first one the port accepts is queued.
const QUEUE_CANDIDATES: [&str; 8] = [
    "kamienne_kregi",
    "studnia",
    "palisada",
    "stela",
    "palac",
    "stolarnia",
    "spichlerz",
    "garncarnia",
];

/// The start of `p6_unit_replace_l3_state` (fixture map, unit 1 moved one hex right before the turn).
const FIXTURE_START: &str = "fixture-start";

/// `(name, civilization, difficulty, seed, queue a building)`. The three `podzial-*` games are `default-build` with the
/// split of Handel changed in the save (D6-105, see [`podzial_patch`]).
const GAMES: [(&str, &str, &str, u32, bool); 8] = [
    ("normal-rzymianie-build", "rzymianie", "Normalny", 11, true),
    ("easy-grecy-idle", "grecy", "Łatwy", 7, false), // i18n-allow: difficulty label of the start params
    ("hard-egipt-build", "egipt", "Trudny", 3, true), // i18n-allow: difficulty label of the start params
    (FIXTURE_START, "rzymianie", "Normalny", 7, false),
    // `StartGameParams::default()` (seed 42): the ordinary new game of `p6_produkcja_kolejka`.
    ("default-build", "rzymianie", "Normalny", 42, true),
    (
        "podzial-imperium-zmieniony",
        "rzymianie",
        "Normalny",
        42,
        true,
    ),
    ("podzial-miasto-on", "rzymianie", "Normalny", 42, true),
    ("podzial-miasto-off", "rzymianie", "Normalny", 42, true),
];

/// Podzial Handlu as the save writes it (`PlayablePodzialHandlu`, camelCase like the web `CityPodzialHandlu`).
fn podzial(pieniadz: f64, nauka: f64, luksus: f64) -> Value {
    json!({"procentPieniadz": pieniadz, "procentNauka": nauka, "procentLuksus": luksus})
}

/// D6-105 scenarios: the economy part of the save that changes the split of Handel. The web default is 60/20/20
/// (`DEFAULT_PODZIAL_HANDLU`); the changed split is 10/20/70.
fn podzial_patch(name: &str, city: u64) -> Option<Value> {
    let changed = podzial(10.0, 20.0, 70.0);
    match name {
        // Web `ownerDefaultPodzialHandlu` of the human seat.
        "podzial-imperium-zmieniony" => Some(json!({"ownerDefaultPodzialHandlu": {"1": changed}})),
        // Web `City.podzialHandluOverride = true` over the default empire split.
        "podzial-miasto-on" => Some(json!({
            "cityPodzialHandlu": {city.to_string(): {"override": true, "podzial": changed}}
        })),
        // Web `City.podzialHandluOverride = false`: the local split is kept on the city but ignored by the tick.
        "podzial-miasto-off" => Some(json!({
            "ownerDefaultPodzialHandlu": {"1": changed},
            "cityPodzialHandlu": {city.to_string(): {"override": false, "podzial": podzial(60.0, 20.0, 20.0)}}
        })),
        _ => None,
    }
}

/// Puts [`podzial_patch`] into the economy of the game through a save and a load (the public way into the state).
fn with_podzial(name: &str, game: PlayableGame) -> PlayableGame {
    let city = human_city_id(game.state());
    let Some(patch) = podzial_patch(name, city) else {
        return game;
    };
    let mut doc: Value = serde_json::from_str(&game.save_json().expect("save")).expect("save json");
    let mut economy = doc["playable"]["state"]["economy"].take();
    if economy.is_null() {
        economy = json!({});
    }
    for (key, value) in patch.as_object().expect("patch object") {
        economy[key.as_str()] = value.clone();
    }
    doc["playable"]["state"]["economy"] = economy;
    PlayableGame::load_json(&doc.to_string())
        .expect("load with podzial")
        .0
}

fn params(civ_id: &str, difficulty: &str, seed: u32) -> StartGameParams {
    StartGameParams {
        civ_id: civ_id.to_owned(),
        difficulty: difficulty.to_owned(),
        seed,
        ..StartGameParams::default()
    }
}

fn human_city_id(state: &PlayableState) -> u64 {
    state
        .cities
        .iter()
        .find(|c| c.owner_id.get() == HUMAN)
        .expect("human city")
        .id
        .get()
}

/// A new game whose first city was founded by the player command, with a building queued by command.
fn start(
    name: &str,
    civ: &str,
    difficulty: &str,
    seed: u32,
    queue: bool,
) -> (PlayableGame, Option<String>) {
    if name == FIXTURE_START {
        let mut game =
            PlayableGame::new_with_fixture_map(params(civ, difficulty, seed)).expect("fixture");
        let from = game.state().units[0].position;
        game.select_unit(1).expect("select");
        game.move_unit(1, PositionDto::new(from.x() + 1, from.y()))
            .expect("move");
        return (game, None);
    }
    let mut game = PlayableGame::new(params(civ, difficulty, seed)).expect("new game");
    game.found_first_city(None).expect("first city");
    let mut queued = None;
    if queue {
        let city = human_city_id(game.state());
        queued = QUEUE_CANDIDATES
            .iter()
            .find(|id| {
                game.enqueue_city_production(city, PlayableProductionKind::Budynek, id)
                    .is_ok()
            })
            .map(|id| (*id).to_owned());
        assert!(queued.is_some(), "no candidate building can be queued");
    }
    (with_podzial(name, game), queued)
}

fn xy(position: PositionDto) -> (i32, i32) {
    (i32::from(position.x()), i32::from(position.y()))
}

fn distance(a: (i32, i32), b: (i32, i32)) -> i32 {
    let (dq, dr) = (a.0 - b.0, a.1 - b.1);
    dq.abs().max(dr.abs()).max((dq + dr).abs())
}

/// Everything the web run needs about the start, in the port's own terms.
fn inputs_of(game: &PlayableGame) -> Value {
    let state = game.state();
    let city = state
        .cities
        .iter()
        .find(|c| c.owner_id.get() == HUMAN)
        .expect("human city");
    let near = |p: PositionDto| distance(xy(p), xy(city.position)) <= RADIUS;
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
    let units: Vec<Value> = state
        .units
        .iter()
        .filter(|u| u.owner_id.get() == HUMAN)
        .map(|u| {
            json!([
                u.position.x(),
                u.position.y(),
                format!("{:?}", u.kind),
                state
                    .economy
                    .units
                    .get(&u.id.get())
                    .and_then(|entry| entry.type_id.clone()),
            ])
        })
        .collect();
    let civ = state
        .players
        .iter()
        .find(|p| p.id.get() == HUMAN)
        .map(|p| p.civilization.clone())
        .unwrap_or_default();
    let queue: Vec<Value> = state
        .city_prod_by_city
        .get(&city.id)
        .map(|prod| {
            prod.kolejka
                .iter()
                .map(|item| json!({"id": item.id, "cost": item.koszt, "kind": "budynek"}))
                .collect()
        })
        .unwrap_or_default();
    // Centres of the other cities: a city centre is never a worked tile, so the oracle has to know them too.
    let neighbours: Vec<Value> = state
        .cities
        .iter()
        .filter(|c| c.id != city.id && distance(xy(c.position), xy(city.position)) <= RADIUS)
        .map(|c| json!({"q": c.position.x(), "r": c.position.y()}))
        .collect();
    json!({
        "neighbours": neighbours,
        "difficulty": state.params.difficulty,
        "civ": civ,
        "city": {"q": city.position.x(), "r": city.position.y(), "population": city.population},
        "queue": queue,
        "units": units,
        "tiles": tiles,
        "features": features,
        "improvements": improvements,
        "treasury": state.economy.treasury,
        "stock": state.economy.city_stock.get(&city.id.get()).cloned().unwrap_or_default(),
        "podzial": {
            "ownerDefault": serde_json::to_value(&state.economy.owner_default_podzial_handlu).expect("json"),
            "city": serde_json::to_value(&state.economy.city_podzial_handlu).expect("json"),
        },
    })
}

/// The researched techs of the human before each turn (the research step belongs to another module).
fn techs_by_turn(mut game: PlayableGame) -> Vec<BTreeSet<String>> {
    (0..TURNS)
        .map(|_| {
            let techs = game
                .state()
                .stores
                .researched_techs_by_owner
                .get(&HUMAN)
                .cloned()
                .unwrap_or_default();
            game.advance_turn().expect("turn");
            techs
        })
        .collect()
}

fn scenario_inputs(name: &str, civ: &str, difficulty: &str, seed: u32, queue: bool) -> Value {
    let (game, _) = start(name, civ, difficulty, seed, queue);
    let mut inputs = inputs_of(&game);
    inputs["techsByTurn"] = json!(techs_by_turn(game));
    inputs
}

fn row(state: &PlayableState, city: u64) -> Value {
    let id = civ_engine::CityId::new(city);
    let live = state.cities.iter().find(|c| c.id == id).expect("city");
    let prod = state.city_prod_by_city.get(&id);
    json!({
        "population": live.population,
        "treasury": state.economy.treasury,
        "stock": state.economy.city_stock.get(&city).cloned().unwrap_or_default(),
        "queue": prod.map(|p| p.kolejka.iter().map(|i| i.id.clone()).collect::<Vec<_>>()).unwrap_or_default(),
        "progress": prod.map_or(0.0, |p| p.postep),
        "built": state.stores.buildings_by_city.get(&city).cloned().unwrap_or_default(),
        "work": state.economy.praca_pool_by_owner.get(&HUMAN).copied().unwrap_or(0.0),
        "stateFood": state.economy.empire_food_by_owner.get(&HUMAN).map_or(0.0, |f| f.state_stock),
        "ration": state.economy.city_growth_by_city.get(&city).and_then(|g| g.ration_level),
    })
}

fn approx(path: &str, web: &Value, port: &Value) {
    match (web, port) {
        (Value::Number(a), Value::Number(b)) => {
            let (a, b) = (a.as_f64().expect("f64"), b.as_f64().expect("f64"));
            assert!((a - b).abs() < 1e-9, "{path}: web {a}, port {b}");
        }
        (Value::Array(a), Value::Array(b)) => {
            assert_eq!(a.len(), b.len(), "{path}: web {web}, port {port}");
            for (i, (x, y)) in a.iter().zip(b).enumerate() {
                approx(&format!("{path}[{i}]"), x, y);
            }
        }
        (Value::Object(a), Value::Object(b)) => {
            let keys: BTreeSet<&String> = a.keys().chain(b.keys()).collect();
            for key in keys {
                let zero = json!(0.0);
                approx(
                    &format!("{path}.{key}"),
                    a.get(key).unwrap_or(&zero),
                    b.get(key).unwrap_or(&zero),
                );
            }
        }
        _ => assert_eq!(web, port, "{path}"),
    }
}

fn expected(name: &str) -> Value {
    let all: Value = serde_json::from_str(EXPECTED).expect("expected json");
    all["scenarios"][name].clone()
}

#[test]
fn live_session_matches_the_oracle_inputs() {
    let committed: Value = serde_json::from_str(INPUTS).expect("inputs json");
    for (name, civ, difficulty, seed, queue) in GAMES {
        assert_eq!(
            scenario_inputs(name, civ, difficulty, seed, queue),
            committed[name],
            "{name}"
        );
    }
}

#[test]
fn advance_turn_gives_the_web_population_treasury_and_build_queue_every_turn() {
    for (name, civ, difficulty, seed, queue) in GAMES {
        let (mut game, _) = start(name, civ, difficulty, seed, queue);
        let city = human_city_id(game.state());
        let web = expected(name);
        let web = web.as_array().expect("turns");
        assert_eq!(web.len(), TURNS, "{name}");
        for (turn, want) in web.iter().enumerate() {
            game.advance_turn().expect("turn");
            approx(
                &format!("{name} turn {}", turn + 1),
                want,
                &row(game.state(), city),
            );
        }
    }
}

#[test]
fn a_save_in_the_middle_gives_the_same_following_turns() {
    for (name, civ, difficulty, seed, queue) in GAMES {
        let (mut continued, _) = start(name, civ, difficulty, seed, queue);
        for _ in 0..4 {
            continued.advance_turn().expect("turn");
        }
        let json = continued.save_json().expect("save");
        let (mut restored, _) = PlayableGame::load_json(&json).expect("load");
        for turn in 0..4 {
            continued.advance_turn().expect("turn");
            restored.advance_turn().expect("turn");
            assert_eq!(restored.state(), continued.state(), "{name} turn {turn}");
        }
    }
}

/// Writes the oracle inputs: `cargo test --test suite_gNN dump_ekonomia_inputs -- --ignored`, then run
/// `node tests/p6_ekonomia_vectors/gen-ekonomia.mjs` (see its header).
#[test]
#[ignore = "writes the oracle inputs"]
fn dump_ekonomia_inputs() {
    let all: serde_json::Map<String, Value> = GAMES
        .iter()
        .map(|&(name, civ, difficulty, seed, queue)| {
            (
                name.to_owned(),
                scenario_inputs(name, civ, difficulty, seed, queue),
            )
        })
        .collect();
    let path = concat!(
        env!("CARGO_MANIFEST_DIR"),
        "/tests/p6_ekonomia_vectors/ekonomia-inputs.json"
    );
    std::fs::write(path, serde_json::to_string(&all).expect("json")).expect("write inputs");
}
