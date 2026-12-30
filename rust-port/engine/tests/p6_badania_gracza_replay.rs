//! `R-CLAUDE-D6-BADANIA-GRACZA-20261224` (D6 item 75, criterion K3): replay of the vectors generated from the running
//! web code (pin `07d2fbd72`, `tests/p6_badania_gracza_vectors/generator.mjs`).
//!
//! Every case starts a normal new game with the case's epoch, pace and difficulty, then applies the recorded actions
//! through the engine commands (`set_research_target`, `enqueue_research_target`, `dequeue_research_target`,
//! `reorder_research_plan`, `advance_turn`). The scenario setter only puts the science pool, as the web vectors do.
//! After every action the engine state must equal the web state: acceptance, pool, current tech, explicit target,
//! queue, researched set, plan and the read-only view (target, cost, progress, turns left, available techs).

use std::collections::BTreeSet;

use civ_engine::{PlayableGame, StartGameParams};
use serde_json::{json, Value};

const VECTORS: &str = include_str!("p6_badania_gracza_vectors/vectors.json");
const HUMAN_OWNER: u64 = 1;

/// Web state shape of one step, with the float fields (`pool`, `postepFraction`) read as numbers.
fn expected_state(state: &Value) -> Value {
    let view = &state["view"];
    let progress: f64 = view["postepFraction"]
        .as_str()
        .expect("progress string")
        .parse()
        .expect("progress number");
    let pool: f64 = state["pool"]
        .as_str()
        .expect("pool string")
        .parse()
        .expect("pool number");
    json!({
        "pool": pool,
        "current": state["current"],
        "target": state["target"],
        "queue": state["queue"],
        "researched": state["researched"],
        "plan": state["plan"],
        "view": {
            "targetId": view["targetId"],
            "kosztCelu": view["kosztCelu"],
            "postepFraction": progress,
            "turnsLeft": view["turnsLeft"],
            "available": view["available"],
        },
    })
}

/// The same shape read from the engine state and the read-only research view.
fn engine_state(game: &PlayableGame) -> Value {
    let research = game
        .state()
        .economy
        .human_research_by_owner
        .get(&HUMAN_OWNER)
        .cloned()
        .unwrap_or_default();
    let researched: Vec<String> = game
        .state()
        .stores
        .researched_techs_by_owner
        .get(&HUMAN_OWNER)
        .map(|set: &BTreeSet<String>| set.iter().cloned().collect())
        .unwrap_or_default();
    let view = game.human_research_view().expect("research view");
    json!({
        "pool": research.pool,
        "current": research.current,
        "target": research.target,
        "queue": research.queue,
        "researched": researched,
        "plan": view.plan,
        "view": {
            "targetId": view.target_id,
            "kosztCelu": view.target_cost,
            "postepFraction": view.progress,
            "turnsLeft": view.turns_left,
            "available": view.available,
        },
    })
}

fn start_game(case: &Value) -> PlayableGame {
    let params = StartGameParams {
        epoch_id: case["epoch"].as_str().expect("epoch").to_owned(),
        speed: case["speed"].as_str().expect("speed").to_owned(),
        difficulty: case["difficulty"].as_str().expect("difficulty").to_owned(),
        ..StartGameParams::default()
    };
    PlayableGame::new(params).expect("new game")
}

/// Applies one recorded action; returns whether the engine accepted it.
fn apply(game: &mut PlayableGame, op: &Value) -> bool {
    let id = || op["id"].as_str().expect("tech id").to_owned();
    match op["op"].as_str().expect("op kind") {
        "set" => game.set_research_target(&id()).is_ok(),
        "enqueue" => game.enqueue_research_target(&id()).is_ok(),
        "dequeue" => game.dequeue_research_target(&id()).is_ok(),
        "reorder" => {
            let from = op["from"].as_u64().expect("from index");
            let to = op["to"].as_u64().expect("to index");
            game.reorder_research_plan(from, to).is_ok()
        }
        "pool" => {
            let value: f64 = op["value"]
                .as_str()
                .expect("pool value")
                .parse()
                .expect("pool number");
            game.set_human_research_pool_for_scenario(value);
            true
        }
        "turn" => game.advance_turn().is_ok(),
        other => panic!("unknown vector op {other}"),
    }
}

#[test]
fn every_vector_case_replays_on_the_engine_state_by_state() {
    let doc: Value = serde_json::from_str(VECTORS).expect("vectors json");
    assert_eq!(doc["pin"], "07d2fbd72f758705f8e1d59cc4968027ffbafe75");
    let cases = doc["cases"].as_array().expect("cases");
    assert!(!cases.is_empty());
    let mut mismatches: Vec<String> = Vec::new();
    for case in cases {
        let name = case["name"].as_str().expect("case name");
        let mut game = start_game(case);
        let researched_start: Vec<String> = game
            .state()
            .stores
            .researched_techs_by_owner
            .get(&HUMAN_OWNER)
            .map(|set| set.iter().cloned().collect())
            .unwrap_or_default();
        let expected_start: Vec<String> = case["initial"]["researched"]
            .as_array()
            .expect("initial researched")
            .iter()
            .map(|id| id.as_str().expect("id").to_owned())
            .collect();
        if researched_start != expected_start {
            mismatches.push(format!("{name}: start researched set differs"));
            continue;
        }
        for (index, op) in case["ops"].as_array().expect("ops").iter().enumerate() {
            let accepted = apply(&mut game, op);
            let expected_ok = op["ok"].as_bool().expect("ok");
            if accepted != expected_ok {
                mismatches.push(format!(
                    "{name} step {index} {}: accepted {accepted}, web {expected_ok}",
                    op["op"]
                ));
                break;
            }
            let actual = engine_state(&game);
            let expected = expected_state(&op["state"]);
            if actual != expected {
                mismatches.push(format!(
                    "{name} step {index} {}: state differs\n  engine: {actual}\n  web:    {expected}",
                    op["op"]
                ));
                break;
            }
        }
    }
    assert!(
        mismatches.is_empty(),
        "vector mismatches:\n{}",
        mismatches.join("\n")
    );
}
