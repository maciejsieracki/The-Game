//! R-CLAUDE-TURA-AI-D-B2-20261222 (B2a): war part of the AI turn against vectors produced by executing the
//! pinned web `decideAITurn` (`p6_tura_ai_db2_gen.mjs`): home defense 4b2, flank units, concentration and
//! front merge, `applyHomeWarPriorities` and `applyArmySeeksEnemyArmy`. A scenario is a list of turns of one
//! owner; the home-war hysteresis memory is carried between its steps like the web module memory.

use std::cell::RefCell;

use civ_engine::domain::ai_home_war::HomeWarMemory;
use civ_engine::domain::ai_turn::AiCommand;
use civ_engine::domain::ai_turn_core::{decide_ai_turn_session, decide_ai_turn_session_with};
use civ_engine::domain::ai_turn_exec::run_ai_phase_session;
use civ_engine::domain::ai_turn_profile::AiTurnOpts;
use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
use civ_engine::domain::dto_bridge::engine_territory_nodes;
use civ_engine::domain::playable::{
    MovementPoints, PlayableCity, PlayablePlayer, PlayableReplaceUnit, PlayableState,
    PlayableTerrain, PlayableTile, PlayableUnit, PlayableUnitKind,
};
use civ_engine::domain::{CityId, PlayerId, PositionDto, UnitId};
use serde_json::Value;

const VECTORS: &str = include_str!("p6_tura_ai_db2_vectors/vectors.json");

fn pos(q: i64, r: i64) -> PositionDto {
    PositionDto::new(q as u16, r as u16)
}

fn max_move(type_id: &str) -> f64 {
    match type_id {
        "Zwiadowca" => 3.0,
        "Rydwan konny" => 4.0,
        _ => 2.0,
    }
}

fn state_of(sc: &Value, step: &Value) -> PlayableState {
    let mut state = PlayableState::empty();
    let grid: Vec<&str> = sc["grid"]
        .as_array()
        .unwrap()
        .iter()
        .map(|row| row.as_str().unwrap())
        .collect();
    state.map.width = grid.len() as u16;
    state.map.height = grid.len() as u16;
    for (y, row) in grid.iter().enumerate() {
        for (x, ch) in row.chars().enumerate() {
            assert_eq!(ch, 'P', "vectors use plain grids");
            state.map.tiles.push(PlayableTile {
                position: PositionDto::new(x as u16, y as u16),
                terrain: PlayableTerrain::Plains,
                passable: true,
            });
        }
    }
    state.turn = step["turn"].as_u64().unwrap() as u32;
    state.params.epoch_id = "kamien".to_owned();
    let ai = sc["ai"].as_u64().unwrap();
    let mut owners = std::collections::BTreeSet::from([1, ai]);
    for u in step["units"].as_array().unwrap() {
        let id = u[0].as_u64().unwrap();
        let owner = u[1].as_u64().unwrap();
        let type_id = u[2].as_str().unwrap();
        let hp = u[5].as_f64();
        owners.insert(owner);
        state.units.push(PlayableUnit {
            id: UnitId::new(id),
            owner_id: PlayerId::new(owner),
            kind: PlayableUnitKind::Warrior,
            position: pos(u[3].as_i64().unwrap(), u[4].as_i64().unwrap()),
            movement: MovementPoints::new(u[6].as_f64().unwrap_or_else(|| max_move(type_id))),
            movement_max: MovementPoints::new(max_move(type_id)),
            selected: false,
        });
        if type_id != "Wojownik" || hp.is_some() {
            state.economy.units.insert(
                id,
                PlayableReplaceUnit {
                    type_id: Some(type_id.to_owned()),
                    hp,
                    ..PlayableReplaceUnit::default()
                },
            );
        }
    }
    let capitals: Vec<u64> = sc["capitals"]
        .as_array()
        .unwrap()
        .iter()
        .map(|v| v.as_u64().unwrap())
        .collect();
    for c in step["cities"].as_array().unwrap() {
        let id = c[0].as_u64().unwrap();
        let owner = c[1].as_u64().unwrap();
        owners.insert(owner);
        state.cities.push(PlayableCity {
            id: CityId::new(id),
            owner_id: PlayerId::new(owner),
            name: format!("Miasto {id}"),
            position: pos(c[2].as_i64().unwrap(), c[3].as_i64().unwrap()),
            is_capital: capitals.contains(&id),
            population: c[4].as_u64().unwrap() as u32,
            culture: 0,
        });
        if let Some(from) = c[5].as_u64() {
            state
                .captured_from_owner_by_city
                .insert(CityId::new(id), PlayerId::new(from));
        }
    }
    for enemy in sc["war"].as_array().unwrap() {
        state.war.diplomacy.set_relation(
            CivilizationPair::new(PlayerId::new(ai), PlayerId::new(enemy.as_u64().unwrap())),
            Relation::new(0.0, 0.0, RelationStatus::War),
        );
    }
    // Harness assumption kept for parity: every AI owner has a formal contact with the human seat, written
    // explicitly in web numbering. A flat list is the main seat (web 0), read as in `main.ts:46828-46843`; the
    // web writes the set at `main.ts:37311`. Production does not assume a contact any more
    // (R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224, A1). Vectors of this class carry no `contacts` field.
    // This injection keeps the old AI outcomes; it is NOT a measurement of the change (see p6_wojna_gracza.rs, K8).
    let web_ids: Vec<i64> = owners
        .iter()
        .filter(|&&o| o != 1)
        .map(|&o| civ_engine::domain::turn_war_inputs::web_owner_id(o as i64))
        .collect();
    state.war.opaque.insert(
        "diplomaticContactEstablished".to_owned(),
        serde_json::json!(web_ids),
    );
    for owner in owners {
        state.players.push(PlayablePlayer {
            id: PlayerId::new(owner),
            name: format!("Gracz {owner}"),
            civilization: "Rzymianie".to_owned(),
            is_human: owner == 1,
        });
    }
    state
}

fn web_commands(step: &Value) -> Vec<AiCommand> {
    let n = |v: &Value| v.as_u64().unwrap();
    let h = |v: &Value| v.as_i64().unwrap() as i32;
    step["web"]
        .as_array()
        .unwrap()
        .iter()
        .map(|c| match c["type"].as_str().unwrap() {
            "build" => AiCommand::Build {
                city_id: CityId::new(n(&c["cityId"])),
                building_id: c["buildingId"].as_str().unwrap().to_owned(),
            },
            "move" => AiCommand::Move {
                unit_id: n(&c["unitId"]),
                to_q: h(&c["toQ"]),
                to_r: h(&c["toR"]),
            },
            "attack" => AiCommand::Attack {
                unit_id: n(&c["unitId"]),
                target_unit_id: n(&c["targetUnitId"]),
            },
            "foundCityAt" => AiCommand::FoundCityAt {
                q: h(&c["q"]),
                r: h(&c["r"]),
            },
            "endTurn" => AiCommand::EndTurn,
            other => panic!("unknown web command {other}"),
        })
        .collect()
}

/// Commands of every step of one scenario, with the home-war memory carried along.
fn rust_steps(sc: &Value) -> Vec<Vec<AiCommand>> {
    let owner = PlayerId::new(sc["ai"].as_u64().unwrap());
    let mut memory = HomeWarMemory::default();
    sc["steps"]
        .as_array()
        .unwrap()
        .iter()
        .map(|step| {
            let state = state_of(sc, step);
            let territory = sc["territory"].as_bool().unwrap();
            let opts = AiTurnOpts {
                territory_nodes: territory.then(|| engine_territory_nodes(&state).unwrap()),
                home_war_memory: Some(RefCell::new(memory.clone())),
                ..AiTurnOpts::default()
            };
            let commands = decide_ai_turn_session_with(&state, owner, &opts);
            memory = opts.home_war_memory.unwrap().into_inner();
            commands
        })
        .collect()
}

fn scenarios() -> Vec<Value> {
    let root: Value = serde_json::from_str(VECTORS).unwrap();
    assert_eq!(root["pin"], "07d2fbd72f758705f8e1d59cc4968027ffbafe75");
    root["vectors"].as_array().unwrap().clone()
}

fn assert_class(class: &str, min_scenarios: usize) {
    let all = scenarios();
    let selected: Vec<&Value> = all.iter().filter(|s| s["class"] == class).collect();
    assert!(
        selected.len() >= min_scenarios,
        "{class}: {} scenarios",
        selected.len()
    );
    let mut failures = Vec::new();
    let mut total = 0;
    for sc in selected {
        let rust = rust_steps(sc);
        for (i, step) in sc["steps"].as_array().unwrap().iter().enumerate() {
            total += 1;
            let web = web_commands(step);
            if rust[i] != web {
                failures.push(format!(
                    "{} step {i}:\n  web  = {web:?}\n  rust = {:?}",
                    sc["name"], rust[i]
                ));
            }
        }
    }
    eprintln!("PARITY {class}: {}/{total}", total - failures.len());
    assert!(
        failures.is_empty(),
        "{class}: parity {}/{total}:\n{}",
        total - failures.len(),
        failures
            .iter()
            .take(8)
            .cloned()
            .collect::<Vec<_>>()
            .join("\n")
    );
}

#[test]
fn parity_home_defense() {
    assert_class("defense", 4);
}

#[test]
fn parity_flank_units() {
    assert_class("flank", 4);
}

#[test]
fn parity_concentration_and_front_merge() {
    assert_class("muster", 4);
}

#[test]
fn parity_home_war_priorities() {
    assert_class("homewar", 8);
}

#[test]
fn parity_army_seeks_army() {
    assert_class("seek", 6);
}

#[test]
fn parity_hysteresis_over_turns() {
    assert_class("sequence", 3);
}

#[test]
fn parity_random_wars() {
    assert_class("rand", 250);
}

/// The vectors must exercise the ported branches: without war the same states give different commands.
#[test]
fn vectors_depend_on_the_war_rules() {
    let mut changed = 0;
    let all = scenarios();
    for sc in &all {
        let step = &sc["steps"][0];
        let mut state = state_of(sc, step);
        state.war = Default::default();
        let owner = PlayerId::new(sc["ai"].as_u64().unwrap());
        if decide_ai_turn_session(&state, owner) != web_commands(step) {
            changed += 1;
        }
    }
    assert!(changed * 2 > all.len(), "{changed}/{}", all.len());
}

/// The session AI phase stores the hysteresis memory of the owner in the state, and it survives a
/// serde round trip.
#[test]
fn ai_phase_keeps_the_home_war_memory() {
    let all = scenarios();
    let sc = all
        .iter()
        .find(|s| s["name"] == "q1_obrona_do_zwolnienia")
        .unwrap();
    let mut state = state_of(sc, &sc["steps"][0]);
    assert!(state.stores.ai_home_war_memory_by_owner.is_empty());
    run_ai_phase_session(&mut state);
    let memory = &state.stores.ai_home_war_memory_by_owner[&2];
    assert_eq!(memory.last_turn, 10);
    assert!(!memory.defense.is_empty());
    let json = serde_json::to_string(&state.stores).unwrap();
    assert!(json.contains("aiHomeWarMemoryByOwner"));
    let restored: civ_engine::domain::playable::PlayableStores =
        serde_json::from_str(&json).unwrap();
    assert_eq!(restored, state.stores);
}
