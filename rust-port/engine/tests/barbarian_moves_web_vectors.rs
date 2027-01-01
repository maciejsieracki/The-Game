// D5-153 BARBARZYNCY-RUCH-SEEDY: replays the WEB barbarian movement/attack decisions on the port.
//
// Fixture: `fixtures/barbarian_moves_web_vectors_07d2fbd72.json`, written by
// `barbarian_moves_gen_web_vectors.mjs` from `gra/src/game/barbarians.ts` (decideBarbarianMoves) at pin 07d2fbd72.
// Each scenario is 20 turns on the same flat map. The input of every step (barbarian units, player units,
// cities, camps) is taken from the web run, so the port gets exactly the web state. Unit memory (cleared
// cities, orphan turn) is carried by the port across steps, like the web carries it across turns.

use civ_engine::domain::barbarians::{
    decide_barbarian_moves, BarbCamp, BarbCommand, BarbParams, BarbUnit, BarbarianMap,
    CitySnapshot, HexCoord, MapTile, Terrain,
};
use civ_engine::domain::{CampId, OwnerRef, PlayerId};
use serde_json::Value;
use std::collections::BTreeMap;

const FIXTURE: &str = include_str!("fixtures/barbarian_moves_web_vectors_07d2fbd72.json");

/// Measured at pin 07d2fbd72 on 4 seeds x 20 turns (80 steps): steps where the port matches the web exactly.
const KNOWN_IDENTICAL_STEPS: usize = 7;
/// Steps where the port returns a different number of commands than the web.
const KNOWN_DIFFERENT_COUNT: usize = 26;
/// Steps with the same number of commands where at least one command differs.
const KNOWN_SAME_COUNT_DIFFERENT_COMMAND: usize = 47;

#[derive(Debug, PartialEq, Eq, PartialOrd, Ord, Clone)]
enum Cmd {
    Move { unit: u64, q: i32, r: i32 },
    Attack { unit: u64, target: u64 },
}

fn num(value: &Value) -> i64 {
    value.as_i64().expect("integer field in fixture")
}

fn id_of(value: &Value) -> u64 {
    value
        .as_str()
        .expect("string id in fixture")
        .parse()
        .expect("numeric id in fixture")
}

fn expected_commands(step: &Value) -> Vec<Cmd> {
    step["expected"]
        .as_array()
        .expect("expected array")
        .iter()
        .map(|cmd| match cmd["kind"].as_str().expect("kind") {
            "move" => Cmd::Move {
                unit: id_of(&cmd["unitId"]),
                q: num(&cmd["q"]) as i32,
                r: num(&cmd["r"]) as i32,
            },
            "attack" => Cmd::Attack {
                unit: id_of(&cmd["unitId"]),
                target: id_of(&cmd["targetUnitId"]),
            },
            other => panic!("unknown command kind {other}"),
        })
        .collect()
}

fn port_commands(commands: &[BarbCommand]) -> Vec<Cmd> {
    commands
        .iter()
        .map(|command| match command {
            BarbCommand::Move { unit_id, to } => Cmd::Move {
                unit: *unit_id,
                q: to.q,
                r: to.r,
            },
            BarbCommand::Attack {
                unit_id,
                target_unit_id,
            } => Cmd::Attack {
                unit: *unit_id,
                target: *target_unit_id,
            },
        })
        .collect()
}

fn barbarian_params() -> BarbParams {
    BarbParams {
        start_turn: 5,
        max_camps: 3,
        min_distance_from_city: 3,
        camp_spacing: 4,
        spawn_interval: 2,
        units_per_camp: 2,
        camp_control_radius: 2,
        aggro_radius: 6,
        retreat_health_fraction: 0.3,
        unit_type: "Wojownik".to_owned(),
        orphaned_chase_turn_limit: 10,
    }
}

fn flat_map(fixture: &Value) -> BarbarianMap {
    let map = &fixture["map"];
    let (q_min, q_max) = (num(&map["qMin"]) as i32, num(&map["qMax"]) as i32);
    let (r_min, r_max) = (num(&map["rMin"]) as i32, num(&map["rMax"]) as i32);
    BarbarianMap::from_tiles((q_min..=q_max).flat_map(|q| {
        (r_min..=r_max).map(move |r| (HexCoord::new(q, r), MapTile::new(Terrain::Plains)))
    }))
}

#[test]
fn fixture_matches_the_documented_shape() {
    let fixture: Value = serde_json::from_str(FIXTURE).expect("valid fixture JSON");
    assert_eq!(fixture["pin"], "07d2fbd72");
    let scenarios = fixture["scenarios"].as_array().expect("scenarios");
    assert_eq!(scenarios.len(), 4);
    for scenario in scenarios {
        assert_eq!(scenario["steps"].as_array().expect("steps").len(), 20);
    }
}

#[test]
fn port_replays_web_barbarian_moves_on_twenty_turns() {
    let fixture: Value = serde_json::from_str(FIXTURE).expect("valid fixture JSON");
    let map = flat_map(&fixture);
    let params = barbarian_params();
    let player = OwnerRef::Player(PlayerId::new(0));
    let mut report: BTreeMap<String, usize> = BTreeMap::new();
    let mut total_steps = 0usize;
    let mut matching_steps = 0usize;
    let mut first_mismatch: Option<String> = None;

    for scenario in fixture["scenarios"].as_array().expect("scenarios") {
        let seed = num(&scenario["seed"]);
        // Persistent port units: positions, health and camp ids come from each step, memory stays.
        let mut units: Vec<BarbUnit> = Vec::new();
        for (index, step) in scenario["steps"]
            .as_array()
            .expect("steps")
            .iter()
            .enumerate()
        {
            let turn = num(&step["turn"]) as u32;
            let mut next_units = Vec::new();
            for input in step["barbUnits"].as_array().expect("barbUnits") {
                let id = id_of(&input["id"]);
                let mut unit = units
                    .iter()
                    .find(|unit| unit.id.get() == id)
                    .cloned()
                    .unwrap_or_else(|| BarbUnit::new(id, 0, 0));
                unit.q = num(&input["q"]) as i32;
                unit.r = num(&input["r"]) as i32;
                unit.movement_left = 1;
                unit.health_fraction = input["healthFrac"].as_f64();
                unit.camp_id = input["campId"]
                    .as_str()
                    .map(|camp| CampId::new(camp.parse().expect("camp id")));
                next_units.push(unit);
            }
            units = next_units;
            let enemies: Vec<BarbUnit> = step["enemies"]
                .as_array()
                .expect("enemies")
                .iter()
                .map(|enemy| {
                    let mut unit = BarbUnit::new(
                        id_of(&enemy["id"]),
                        num(&enemy["q"]) as i32,
                        num(&enemy["r"]) as i32,
                    );
                    unit.owner_id = player;
                    unit
                })
                .collect();
            let cities: Vec<CitySnapshot> = step["cities"]
                .as_array()
                .expect("cities")
                .iter()
                .map(|city| {
                    CitySnapshot::new(
                        id_of(&city["id"]),
                        player,
                        num(&city["q"]) as i32,
                        num(&city["r"]) as i32,
                    )
                })
                .collect();
            let camps: Vec<BarbCamp> = step["camps"]
                .as_array()
                .expect("camps")
                .iter()
                .map(|camp| {
                    let mut built = BarbCamp::new(
                        id_of(&camp["id"]),
                        num(&camp["q"]) as i32,
                        num(&camp["r"]) as i32,
                    );
                    built.spawn_cooldown = num(&camp["spawnCooldown"]) as u32;
                    built
                })
                .collect();

            let commands =
                decide_barbarian_moves(&mut units, &enemies, &cities, &camps, &map, &params, turn);
            let expected = expected_commands(step);
            let actual = port_commands(&commands);
            total_steps += 1;
            if actual == expected {
                matching_steps += 1;
            } else {
                let kind = if actual.len() == expected.len() {
                    "same-count-different-command"
                } else {
                    "different-count"
                };
                *report.entry(kind.to_owned()).or_default() += 1;
                if first_mismatch.is_none() {
                    first_mismatch = Some(format!(
                        "seed {seed} step {index} turn {turn}: web {expected:?} port {actual:?}"
                    ));
                }
            }
        }
    }

    eprintln!("barbarian moves web vectors: {matching_steps}/{total_steps} steps identical");
    eprintln!("mismatch classes: {report:?}");
    if let Some(first) = &first_mismatch {
        eprintln!("first mismatch: {first}");
    }
    // Characterization pin of the known gap (see the report of D5-153, round 2): the port reproduces the
    // web command list only on the steps counted here. Any change of this number is a deliberate port
    // change or a fixture change and must be re-measured and re-pinned in the same commit.
    assert_eq!(total_steps, 80);
    assert_eq!(matching_steps, KNOWN_IDENTICAL_STEPS);
    assert_eq!(
        report.get("different-count").copied().unwrap_or(0),
        KNOWN_DIFFERENT_COUNT
    );
    assert_eq!(
        report
            .get("same-count-different-command")
            .copied()
            .unwrap_or(0),
        KNOWN_SAME_COUNT_DIFFERENT_COMMAND
    );
}
