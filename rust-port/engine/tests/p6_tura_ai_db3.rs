//! R-CLAUDE-TURA-AI-D-B3-20261222: `foundedBy`, the contact gate, `atWarWithCiv` and the AI sieges.
//!
//! `war` and `siege` vectors are produced by executing the pinned web code (`p6_tura_ai_db3_gen.mjs`):
//! `decideAITurn` and `decideAISiegeStance`. The post-loop scan itself is a `main.ts` closure, so it is
//! covered by behaviour tests of `ai_auto_siege`.

use std::cell::RefCell;
use std::collections::BTreeSet;

use civ_engine::domain::ai_auto_siege::{
    ai_siege_turn, scan_auto_sieges_after_ai_turn, validate_active_sieges, AutoSiegeOutcome,
};
use civ_engine::domain::ai_home_war::HomeWarMemory;
use civ_engine::domain::ai_siege::{
    decide_ai_siege_stance, AiSiegeStance, AiSiegeTier, SiegeDefenceCity, SiegeStrengthUnit,
};
use civ_engine::domain::ai_turn::AiCommand;
use civ_engine::domain::ai_turn_attack::{exec_ai_attack, AttackOutcome};
use civ_engine::domain::ai_turn_core::decide_ai_turn_session_with;
use civ_engine::domain::ai_turn_exec::{execute_ai_commands, run_ai_phase_session};
use civ_engine::domain::ai_turn_profile::AiTurnOpts;
use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
use civ_engine::domain::dto_bridge::engine_territory_nodes;
use civ_engine::domain::eliminacja::eliminate_owner;
use civ_engine::domain::playable::{
    MovementPoints, PlayableCity, PlayableGame, PlayablePlayer, PlayableReplaceUnit, PlayableState,
    PlayableTerrain, PlayableTile, PlayableUnit, PlayableUnitKind, StartGameParams,
};
use civ_engine::domain::siege_surrender::{run_siege_turn, SiegeEngineBuilds, SiegeTickReport};
use civ_engine::domain::turn_war_inputs::web_owner_id;
use civ_engine::domain::{CityId, PlayerId, PositionDto, UnitId};
use serde_json::{json, Value};

const VECTORS: &str = include_str!("p6_tura_ai_db3_vectors/vectors.json");

fn root() -> Value {
    let root: Value = serde_json::from_str(VECTORS).unwrap();
    assert_eq!(root["pin"], "07d2fbd72f758705f8e1d59cc4968027ffbafe75");
    root
}

fn pos(q: i64, r: i64) -> PositionDto {
    PositionDto::new(q as u16, r as u16)
}

fn plain_state(size: u16) -> PlayableState {
    let mut state = PlayableState::empty();
    state.map.width = size;
    state.map.height = size;
    for y in 0..size {
        for x in 0..size {
            state.map.tiles.push(PlayableTile {
                position: PositionDto::new(x, y),
                terrain: PlayableTerrain::Plains,
                passable: true,
            });
        }
    }
    state.turn = 30;
    state.params.epoch_id = "kamien".to_owned();
    state
}

fn max_move(type_id: &str) -> f64 {
    match type_id {
        "Zwiadowca" => 3.0,
        "Rydwan konny" => 4.0,
        _ => 2.0,
    }
}

#[allow(clippy::too_many_arguments)]
fn add_unit(
    state: &mut PlayableState,
    id: u64,
    owner: u64,
    type_id: &str,
    q: i64,
    r: i64,
    hp: Option<f64>,
    left: Option<f64>,
) {
    state.units.push(PlayableUnit {
        id: UnitId::new(id),
        owner_id: PlayerId::new(owner),
        kind: PlayableUnitKind::Warrior,
        position: pos(q, r),
        movement: MovementPoints::new(left.unwrap_or_else(|| max_move(type_id))),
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

fn add_city(state: &mut PlayableState, id: u64, owner: u64, q: i64, r: i64, population: u32) {
    state.cities.push(PlayableCity {
        id: CityId::new(id),
        owner_id: PlayerId::new(owner),
        name: format!("Miasto {id}"),
        position: pos(q, r),
        is_capital: id == 10 || id == 20,
        population,
        culture: 0,
    });
}

fn set_relation(state: &mut PlayableState, a: u64, b: u64, status: RelationStatus) {
    state.war.diplomacy.set_relation(
        CivilizationPair::new(PlayerId::new(a), PlayerId::new(b)),
        Relation::new(0.0, 0.0, status),
    );
}

fn add_players(state: &mut PlayableState, owners: &BTreeSet<u64>) {
    for &owner in owners {
        state.players.push(PlayablePlayer {
            id: PlayerId::new(owner),
            name: format!("Gracz {owner}"),
            civilization: "Rzymianie".to_owned(),
            is_human: owner == 1,
        });
    }
}

// ---------------------------------------------------------------- war vectors

fn state_of(sc: &Value, step: &Value) -> PlayableState {
    let size = sc["grid"].as_array().unwrap().len() as u16;
    let mut state = plain_state(size);
    state.turn = step["turn"].as_u64().unwrap() as u32;
    let ai = sc["ai"].as_u64().unwrap();
    let mut owners = BTreeSet::from([1, ai]);
    for u in step["units"].as_array().unwrap() {
        let owner = u[1].as_u64().unwrap();
        owners.insert(owner);
        add_unit(
            &mut state,
            u[0].as_u64().unwrap(),
            owner,
            u[2].as_str().unwrap(),
            u[3].as_i64().unwrap(),
            u[4].as_i64().unwrap(),
            u[5].as_f64(),
            u[6].as_f64(),
        );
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
        add_city(
            &mut state,
            id,
            owner,
            c[2].as_i64().unwrap(),
            c[3].as_i64().unwrap(),
            c[4].as_u64().unwrap() as u32,
        );
        state.cities.last_mut().unwrap().is_capital = capitals.contains(&id);
        if let Some(founder) = c[5].as_u64() {
            state.record_city_founder(CityId::new(id), PlayerId::new(founder));
        }
        if let Some(from) = c[6].as_u64() {
            state
                .captured_from_owner_by_city
                .insert(CityId::new(id), PlayerId::new(from));
        }
    }
    for enemy in sc["war"].as_array().unwrap() {
        set_relation(&mut state, ai, enemy.as_u64().unwrap(), RelationStatus::War);
    }
    if !sc["contacts"].is_null() {
        // The vectors list port ids; the save meta stays in web ids (web human seat 0).
        let web_ids: Vec<i64> = sc["contacts"]
            .as_array()
            .unwrap()
            .iter()
            .map(|id| web_owner_id(id.as_i64().unwrap()))
            .collect();
        state
            .war
            .opaque
            .insert("diplomaticContactEstablished".to_owned(), json!(web_ids));
    } else {
        // Vector without `contacts`: the old harness assumption (contact with every AI) is written explicitly in web
        // numbering, flat list = main seat (web 0; `main.ts:46828-46843`, written at `main.ts:37311`). Production
        // (`human_contact_allows`) does not assume a contact (R-CLAUDE-D6-WYPOWIEDZENIE-WOJNY-GRACZA-20261224, A1).
        // Parity-keeping injection, not a measurement of the change (see p6_wojna_gracza.rs, K8).
        let web_ids: Vec<i64> = owners
            .iter()
            .filter(|&&o| o != 1)
            .map(|&o| web_owner_id(o as i64))
            .collect();
        state
            .war
            .opaque
            .insert("diplomaticContactEstablished".to_owned(), json!(web_ids));
    }
    add_players(&mut state, &owners);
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

fn commands_of(sc: &Value, state: &PlayableState, memory: &mut HomeWarMemory) -> Vec<AiCommand> {
    let owner = PlayerId::new(sc["ai"].as_u64().unwrap());
    let territory = sc["territory"].as_bool().unwrap();
    let opts = AiTurnOpts {
        territory_nodes: territory.then(|| engine_territory_nodes(state).unwrap()),
        home_war_memory: Some(RefCell::new(memory.clone())),
        ..AiTurnOpts::default()
    };
    let commands = decide_ai_turn_session_with(state, owner, &opts);
    *memory = opts.home_war_memory.unwrap().into_inner();
    commands
}

/// `strip` removes one input of the new rules from the state before planning.
fn run_class(class: &str, strip: impl Fn(&mut PlayableState)) -> (usize, Vec<String>) {
    let root = root();
    let mut total = 0;
    let mut failures = Vec::new();
    for sc in root["vectors"].as_array().unwrap() {
        if sc["class"] != class {
            continue;
        }
        let mut memory = HomeWarMemory::default();
        for (i, step) in sc["steps"].as_array().unwrap().iter().enumerate() {
            total += 1;
            let mut state = state_of(sc, step);
            strip(&mut state);
            let rust = commands_of(sc, &state, &mut memory);
            let web = web_commands(step);
            if rust != web {
                failures.push(format!(
                    "{} step {i}:\n  web  = {web:?}\n  rust = {rust:?}",
                    sc["name"]
                ));
            }
        }
    }
    (total, failures)
}

fn assert_parity(class: &str, min_steps: usize) {
    let (total, failures) = run_class(class, |_| {});
    assert!(total >= min_steps, "{class}: {total} steps");
    eprintln!("PARITY {class}: {}/{total}", total - failures.len());
    assert!(
        failures.is_empty(),
        "{class}: parity {}/{total}:\n{}",
        total - failures.len(),
        failures[..failures.len().min(8)].join("\n")
    );
}

#[test]
fn parity_contact_gate() {
    assert_parity("contact", 6);
}

#[test]
fn parity_city_founder() {
    assert_parity("founder", 5);
}

#[test]
fn parity_at_war_counts_only_city_owners() {
    assert_parity("atwar", 2);
}

#[test]
fn parity_random_wars_with_founders_and_contacts() {
    assert_parity("rand", 250);
}

/// The founder map and the contact list must matter: without them the same vectors no longer match.
#[test]
fn vectors_depend_on_founders_and_contacts() {
    let (_, without_founder) = run_class("founder", |s| s.founded_by_city.clear());
    assert!(!without_founder.is_empty());
    let (_, without_contacts) = run_class("contact", |s| {
        s.war.opaque.remove("diplomaticContactEstablished");
    });
    assert!(!without_contacts.is_empty());
    let (total, rand_without) = run_class("rand", |s| {
        s.founded_by_city.clear();
        s.war.opaque.remove("diplomaticContactEstablished");
    });
    assert!(rand_without.len() > 5, "{}/{total}", rand_without.len());
}

/// The contact rows of a web save (`[[humanId, ids]]`, web ids: human 0, the AI with port id 2 is 1) are read
/// like the flat list.
#[test]
fn contact_rows_of_a_web_save_are_read() {
    let root = root();
    let sc = root["vectors"]
        .as_array()
        .unwrap()
        .iter()
        .find(|s| s["name"] == "k1_odbicie_z_kontaktem")
        .unwrap();
    let step = &sc["steps"][0];
    let mut state = state_of(sc, step);
    let plan = |state: &PlayableState| commands_of(sc, state, &mut HomeWarMemory::default());
    for (rows, known) in [
        (json!([[0, [1]]]), true),
        (json!([[5, [1]], [0, [2, 1]]]), true),
        (json!([1]), true),
        (json!([[0, [2]]]), false),
        (json!([[5, [1]]]), false),
        (json!([2]), false),
        (json!([]), false),
    ] {
        state
            .war
            .opaque
            .insert("diplomaticContactEstablished".to_owned(), rows.clone());
        assert_eq!(plan(&state) == web_commands(step), known, "{rows}");
    }
}

// ---------------------------------------------------------------- siege stance vectors

fn strength_units(v: &Value) -> Vec<SiegeStrengthUnit> {
    v.as_array()
        .unwrap()
        .iter()
        .map(|u| {
            let n = |i: usize| u[i].as_f64().unwrap();
            SiegeStrengthUnit {
                attack: n(0),
                defence: n(1),
                charge: n(2),
                armour: n(3),
                weapon_damage: u[4].as_f64(),
                health: n(5),
            }
        })
        .collect()
}

#[test]
fn parity_siege_stance() {
    let root = root();
    let cases = root["siege"].as_array().unwrap();
    assert!(cases.len() >= 400);
    for case in cases {
        let city = SiegeDefenceCity {
            terrain: case["terrain"].as_str().unwrap().to_owned(),
            garrison: strength_units(&case["garrison"]),
            population: case["population"].as_f64().unwrap(),
            has_garrison_building: case["garrisonBuilding"].as_bool().unwrap(),
        };
        let got = decide_ai_siege_stance(
            &strength_units(&case["army"]),
            &city,
            case["siegeTurn"].as_u64().unwrap() as u32,
            case["machinesReady"].as_u64().unwrap() as u32,
        );
        let web = &case["web"];
        let name = &case["name"];
        assert_eq!(got.stance.web_key(), web["stance"], "{name}");
        let tier = match got.tier {
            AiSiegeTier::T1 => "T1",
            AiSiegeTier::T2 => "T2",
            AiSiegeTier::T3 => "T3",
            AiSiegeTier::Unsafe => "unsafe",
        };
        assert_eq!(tier, web["tier"], "{name}");
        let float = |key: &str| web[key].as_str().unwrap().parse::<f64>().unwrap();
        assert_eq!(got.ratio, float("ratio"), "{name}");
        assert_eq!(got.army_strength, float("armyStrength"), "{name}");
        assert_eq!(got.defender_strength, float("defenderStrength"), "{name}");
        assert_eq!(
            got.machines_per_turn,
            web["machinesPerTurn"].as_u64().unwrap(),
            "{name}"
        );
    }
}

// ---------------------------------------------------------------- post-loop sieges

const WALLED: CityId = CityId::new(20);
const RING: [(i64, i64); 6] = [(11, 10), (9, 10), (10, 11), (10, 9), (11, 9), (9, 11)];

/// Walled city 20 of `defender` at (10,10), AI 2 at war with it; AI capital 10 and a second city of the
/// defender far away.
fn siege_state(defender: u64) -> PlayableState {
    let mut state = plain_state(24);
    add_city(&mut state, 20, defender, 10, 10, 3);
    add_city(&mut state, 10, 2, 2, 2, 4);
    add_city(&mut state, 21, defender, 20, 20, 2);
    state
        .stores
        .buildings_by_city
        .insert(20, vec!["mury".to_owned()]);
    state.record_city_founder(WALLED, PlayerId::new(defender));
    set_relation(&mut state, defender, 2, RelationStatus::War);
    add_players(&mut state, &BTreeSet::from([1, 2, defender]));
    state
}

/// `count` AI units around the walled city, `hp` each.
fn add_besiegers(state: &mut PlayableState, count: u64, type_id: &str, hp: Option<f64>) {
    for i in 0..count {
        let (q, r) = RING[(i % 6) as usize];
        add_unit(state, 100 + i, 2, type_id, q, r, hp, None);
    }
}

fn locked(state: &PlayableState) -> usize {
    state
        .oblega_city_by_unit
        .values()
        .filter(|c| **c == WALLED)
        .count()
}

#[test]
fn strong_army_without_engine_starts_a_siege_of_the_human_city() {
    let mut state = siege_state(1);
    add_besiegers(&mut state, 3, "Włócznik", None);
    let entries = scan_auto_sieges_after_ai_turn(&mut state);
    assert_eq!(entries.len(), 1);
    assert_eq!(entries[0].stance, AiSiegeStance::Assault);
    assert_eq!(entries[0].outcome, AutoSiegeOutcome::Besieged);
    assert!(state.oblegane.contains(&WALLED));
    assert_eq!(
        state.siege_city[&WALLED].oblegajacy_owner_id,
        Some(PlayerId::new(2))
    );
    assert_eq!(locked(&state), 3);
    assert!(state
        .units
        .iter()
        .all(|u| u.movement == MovementPoints::new(0.0)));
    // An already besieged city is not decided again.
    assert!(scan_auto_sieges_after_ai_turn(&mut state).is_empty());
    assert_eq!(locked(&state), 3);
}

#[test]
fn peace_walls_or_distance_prevent_the_scan() {
    let mut peace = siege_state(1);
    add_besiegers(&mut peace, 3, "Włócznik", None);
    set_relation(&mut peace, 1, 2, RelationStatus::Peace);
    assert!(scan_auto_sieges_after_ai_turn(&mut peace).is_empty());
    let mut unwalled = siege_state(1);
    add_besiegers(&mut unwalled, 3, "Włócznik", None);
    unwalled.stores.buildings_by_city.clear();
    assert!(scan_auto_sieges_after_ai_turn(&mut unwalled).is_empty());
    let mut far = siege_state(1);
    add_unit(&mut far, 100, 2, "Włócznik", 13, 10, None, None);
    assert!(scan_auto_sieges_after_ai_turn(&mut far).is_empty());
}

#[test]
fn weak_army_retreats() {
    let mut state = siege_state(1);
    add_besiegers(&mut state, 1, "Wojownik", Some(1.0));
    for i in 0..3 {
        add_unit(&mut state, 200 + i, 1, "Włócznik", 10, 10, None, None);
    }
    let entries = scan_auto_sieges_after_ai_turn(&mut state);
    assert_eq!(entries[0].outcome, AutoSiegeOutcome::Retreat);
    assert!(state.oblegane.is_empty());
    assert!(state.oblega_city_by_unit.is_empty());
}

#[test]
fn medium_army_starves_the_city() {
    let mut state = siege_state(1);
    add_unit(&mut state, 200, 1, "Wojownik", 10, 10, Some(20.0), None);
    add_besiegers(&mut state, 6, "Wojownik", Some(4.0));
    let entries = scan_auto_sieges_after_ai_turn(&mut state);
    assert_eq!(entries[0].stance, AiSiegeStance::SiegeStarve);
    assert_eq!(entries[0].outcome, AutoSiegeOutcome::Besieged);
    assert_eq!(locked(&state), 6);
}

/// Twelve warriors on each side, the besiegers at full HP 30 against 20: ratio 1.5.
fn medium_siege_state() -> PlayableState {
    let mut state = siege_state(1);
    for i in 0..12 {
        add_unit(&mut state, 200 + i, 1, "Wojownik", 10, 10, Some(20.0), None);
    }
    add_besiegers(&mut state, 12, "Wojownik", Some(30.0));
    state
}

/// `siege_build`: ten qualifying units, the technology, gold and wood buy one ram.
#[test]
fn siege_build_buys_one_engine_when_the_gates_allow() {
    let mut state = medium_siege_state();
    state
        .stores
        .researched_techs_by_owner
        .insert(2, BTreeSet::from(["Obróbka drewna".to_owned()]));
    state.economy.ai_treasury_by_owner.insert(2, 500.0);
    state
        .economy
        .city_stock
        .insert(10, [("drewno".to_owned(), 100.0)].into_iter().collect());
    let entries = scan_auto_sieges_after_ai_turn(&mut state);
    assert_eq!(entries[0].stance, AiSiegeStance::SiegeBuild);
    assert_eq!(entries[0].outcome, AutoSiegeOutcome::BesiegedWithEngine);
    let ram = state.units.iter().max_by_key(|u| u.id).unwrap();
    assert_eq!(
        state.economy.units[&ram.id.get()].type_id.as_deref(),
        Some("Taran")
    );
    assert_eq!(state.oblega_city_by_unit.get(&ram.id), Some(&WALLED));
    assert_eq!(ram.movement, MovementPoints::new(0.0));
    assert!(state.economy.ai_treasury_by_owner[&2] < 500.0);
    assert!(state.economy.city_stock[&10]["drewno"] < 100.0);

    // Without gold the siege starts without the engine.
    let mut poor = medium_siege_state();
    let units = poor.units.len();
    let entries = scan_auto_sieges_after_ai_turn(&mut poor);
    assert_eq!(entries[0].outcome, AutoSiegeOutcome::Besieged);
    assert_eq!(poor.units.len(), units);
}

#[test]
fn undefended_walled_city_falls_to_an_army_with_an_engine() {
    let mut state = siege_state(1);
    add_besiegers(&mut state, 2, "Włócznik", None);
    add_unit(&mut state, 150, 2, "Taran", 10, 11, None, None);
    let entries = scan_auto_sieges_after_ai_turn(&mut state);
    assert_eq!(
        entries[0].outcome,
        AutoSiegeOutcome::Captured,
        "{entries:?}"
    );
    let city = state.cities.iter().find(|c| c.id == WALLED).unwrap();
    assert_eq!(city.owner_id, PlayerId::new(2));
    assert!(state.oblegane.is_empty());
    assert_eq!(state.captured_from_owner_by_city[&WALLED], PlayerId::new(1));
}

#[test]
fn defended_city_with_an_engine_is_besieged_until_the_battle_is_ported() {
    let mut state = siege_state(1);
    add_besiegers(&mut state, 3, "Włócznik", None);
    add_unit(&mut state, 150, 2, "Taran", 10, 11, None, None);
    add_unit(&mut state, 200, 1, "Wojownik", 10, 10, Some(1.0), None);
    let entries = scan_auto_sieges_after_ai_turn(&mut state);
    assert_eq!(entries[0].outcome, AutoSiegeOutcome::StormDeferred);
    assert!(state.oblegane.contains(&WALLED));
    assert!(state.units.iter().any(|u| u.id.get() == 200));
}

#[test]
fn ai_besieges_a_walled_city_of_another_ai() {
    let mut state = siege_state(3);
    add_besiegers(&mut state, 3, "Włócznik", None);
    let entries = scan_auto_sieges_after_ai_turn(&mut state);
    assert_eq!(entries[0].besieger, 2);
    assert!(state.oblegane.contains(&WALLED));
}

#[test]
fn siege_ends_with_peace_or_without_adjacent_besiegers() {
    let besieged = || {
        let mut state = siege_state(1);
        add_besiegers(&mut state, 2, "Włócznik", None);
        scan_auto_sieges_after_ai_turn(&mut state);
        assert!(state.oblegane.contains(&WALLED));
        state
    };
    let mut peace = besieged();
    set_relation(&mut peace, 1, 2, RelationStatus::Peace);
    assert_eq!(validate_active_sieges(&mut peace), vec![20]);
    assert!(peace.oblegane.is_empty());
    assert!(peace.oblega_city_by_unit.is_empty());
    let mut gone = besieged();
    for unit in &mut gone.units {
        unit.position = PositionDto::new(2, 3);
    }
    assert_eq!(validate_active_sieges(&mut gone), vec![20]);
    assert!(gone.oblegane.is_empty());
    let mut still = besieged();
    assert!(validate_active_sieges(&mut still).is_empty());
}

#[test]
fn session_ai_phase_reports_the_siege_and_locked_units_stay_after_the_turn() {
    let mut state = siege_state(1);
    add_besiegers(&mut state, 3, "Włócznik", None);
    for unit in &mut state.units {
        unit.movement = MovementPoints::new(0.0);
    }
    let mut phase_state = state.clone();
    let report = run_ai_phase_session(&mut phase_state);
    assert_eq!(report.auto_sieges.len(), 1);
    assert!(phase_state.oblegane.contains(&WALLED));

    let mut game = PlayableGame::from_state(state);
    game.advance_turn().expect("advance_turn");
    let after = game.state();
    assert!(after.oblegane.contains(&WALLED));
    assert!(after
        .units
        .iter()
        .filter(|u| after.oblega_city_by_unit.contains_key(&u.id))
        .all(|u| u.movement == MovementPoints::new(0.0)));
    assert_eq!(locked(after), 3);
}

/// `foundedBy` survives the save round trip; a save without the field loads with an empty map.
#[test]
fn founder_map_round_trips_through_the_save() {
    let mut state = siege_state(1);
    state
        .captured_from_owner_by_city
        .insert(CityId::new(21), PlayerId::new(2));
    let game = PlayableGame::from_state(state.clone());
    let first = game.save_json().expect("save");
    assert!(first.contains("foundedBy"));
    let (loaded, _) = PlayableGame::load_json(&first).expect("load");
    assert_eq!(loaded.state().founded_by_city, state.founded_by_city);
    assert_eq!(loaded.save_json().unwrap(), first);

    let mut old = state;
    old.founded_by_city.clear();
    let json = serde_json::to_string(&old).unwrap();
    assert!(!json.contains("foundedByCity"));
    let restored: PlayableState = serde_json::from_str(&json).unwrap();
    assert!(restored.founded_by_city.is_empty());
    // Founder rules of a city without the field: captured = unknown, otherwise the current owner.
    assert_eq!(
        restored.city_founder_fields(CityId::new(21)),
        (None, Some(false))
    );
    assert_eq!(restored.city_founder_fields(CityId::new(10)), (None, None));
}

// ---------------------------------------------------------------- founder written by founding and capture

/// The only besieged city of the tick report.
fn tick(state: &mut PlayableState) -> SiegeTickReport {
    let report = run_siege_turn(state);
    assert_eq!(report.error, None);
    assert_eq!(report.entries.len(), 1);
    report
}

#[test]
fn storm_capture_records_the_old_owner_as_founder() {
    let mut state = siege_state(1);
    state.founded_by_city.clear();
    add_besiegers(&mut state, 2, "Włócznik", None);
    add_unit(&mut state, 150, 2, "Taran", 10, 11, None, None);
    let entries = scan_auto_sieges_after_ai_turn(&mut state);
    assert_eq!(entries[0].outcome, AutoSiegeOutcome::Captured);
    assert_eq!(state.founded_by_city.get(&WALLED), Some(&PlayerId::new(1)));
}

#[test]
fn starvation_capitulation_records_the_old_owner_as_founder() {
    for (founder, expected) in [(None, 1), (Some(3), 3)] {
        let mut state = siege_state(1);
        state.founded_by_city.clear();
        if let Some(third) = founder {
            state.record_city_founder(WALLED, PlayerId::new(third));
        }
        add_besiegers(&mut state, 3, "Włócznik", None);
        scan_auto_sieges_after_ai_turn(&mut state);
        assert!(state.oblegane.contains(&WALLED));
        // Empty stock and no garrison: the flag first, the surrender on the next tick.
        tick(&mut state);
        let report = tick(&mut state);
        assert!(report.entries[0].capitulation.is_some());
        assert_eq!(report.entries[0].ai_decision, None);
        let city = state.cities.iter().find(|c| c.id == WALLED).unwrap();
        assert_eq!(city.owner_id, PlayerId::new(2));
        assert_eq!(
            state.founded_by_city.get(&WALLED),
            Some(&PlayerId::new(expected))
        );
    }
}

#[test]
fn ai_founding_records_the_founder() {
    let mut state = plain_state(24);
    add_city(&mut state, 10, 2, 2, 2, 5);
    add_players(&mut state, &BTreeSet::from([1, 2]));
    state.economy.praca_pool_by_owner.insert(2, 50.0);
    let report = execute_ai_commands(
        &mut state,
        PlayerId::new(2),
        &[AiCommand::FoundCityAt { q: 12, r: 12 }],
    );
    assert_eq!(report.founded, 1, "{report:?}");
    let founded = state.cities.iter().max_by_key(|c| c.id).unwrap().id;
    assert_eq!(state.founded_by_city.get(&founded), Some(&PlayerId::new(2)));
}

#[test]
fn first_city_of_the_human_records_the_founder() {
    let mut game = PlayableGame::new(StartGameParams {
        seed: 11,
        ..StartGameParams::default()
    })
    .expect("session");
    game.found_first_city(None).expect("first city");
    let state = game.state();
    assert!(!state.cities.is_empty());
    for city in &state.cities {
        assert_eq!(
            state.founded_by_city.get(&city.id),
            Some(&city.owner_id),
            "{}",
            city.name
        );
    }
}

// ---------------------------------------------------------------- the running siege

/// The ratio of `medium_siege_state` with `count` units a side (more units = one engine weighs less), plus the
/// technology, gold and wood for engines and a city that does not starve.
fn supplied_siege_state(count: u64) -> PlayableState {
    let mut state = siege_state(1);
    for i in 0..count {
        add_unit(&mut state, 200 + i, 1, "Wojownik", 10, 10, Some(20.0), None);
    }
    add_besiegers(&mut state, count, "Wojownik", Some(30.0));
    state
        .stores
        .researched_techs_by_owner
        .insert(2, BTreeSet::from(["Obróbka drewna".to_owned()]));
    state.economy.ai_treasury_by_owner.insert(2, 100_000.0);
    state
        .economy
        .city_stock
        .insert(10, [("drewno".to_owned(), 10_000.0)].into_iter().collect());
    state.siege_city.entry(WALLED).or_default().magazyn_zywnosci = Some(10_000.0);
    state
}

fn engines(state: &PlayableState) -> usize {
    state
        .units
        .iter()
        .filter(|u| {
            state.oblega_city_by_unit.contains_key(&u.id)
                && state.economy.units[&u.id.get()].type_id.as_deref() == Some("Taran")
        })
        .count()
}

#[test]
fn running_siege_buys_one_engine_a_turn_until_the_assault() {
    let mut state = supplied_siege_state(48);
    scan_auto_sieges_after_ai_turn(&mut state);
    assert_eq!(state.siege_city[&WALLED].siege_turn, 1);
    assert_eq!(engines(&state), 1);
    // The quota of a turn is floor(units / 10) = 4: fill it, then the next call buys nothing.
    state
        .siege_city
        .entry(WALLED)
        .or_default()
        .siege_engine_builds_this_turn = Some(SiegeEngineBuilds {
        turn: state.turn,
        count: 4,
    });
    let again = ai_siege_turn(&mut state, WALLED, 2).unwrap();
    assert_eq!(again.stance, AiSiegeStance::SiegeBuild);
    assert_eq!(again.outcome, AutoSiegeOutcome::Besieged);
    assert_eq!(engines(&state), 1);
    let mut history = Vec::new();
    for _ in 0..6 {
        state.turn += 1;
        let entry = tick(&mut state).entries[0].ai_decision.unwrap();
        history.push((
            state.siege_city[&WALLED].siege_turn,
            entry.stance,
            entry.outcome,
            engines(&state),
        ));
    }
    use AiSiegeStance::{Assault, SiegeBuild};
    use AutoSiegeOutcome::{BesiegedWithEngine, StormDeferred};
    assert_eq!(
        history,
        [
            (2, SiegeBuild, BesiegedWithEngine, 2),
            (3, SiegeBuild, BesiegedWithEngine, 3),
            (4, SiegeBuild, BesiegedWithEngine, 4),
            // `t2_max_wait_turns` = 5: assault; the battle is not ported, the siege goes on.
            (5, Assault, StormDeferred, 4),
            (6, Assault, StormDeferred, 4),
            (7, Assault, StormDeferred, 4),
        ]
    );
    assert!(state.oblegane.contains(&WALLED));
    assert_eq!(locked(&state), 52);
}

#[test]
fn advance_turn_keeps_deciding_in_the_running_siege() {
    let mut state = supplied_siege_state(48);
    scan_auto_sieges_after_ai_turn(&mut state);
    let mut game = PlayableGame::from_state(state);
    for turn in 2..=4 {
        game.advance_turn().expect("advance_turn");
        assert_eq!(game.state().siege_city[&WALLED].siege_turn, turn);
        assert_eq!(engines(game.state()), turn as usize);
    }
    let state = game.state();
    assert!(state
        .units
        .iter()
        .filter(|u| state.oblega_city_by_unit.contains_key(&u.id))
        .all(|u| u.movement == MovementPoints::new(0.0)));
}

/// Without the gates of the engine the wait ends in an assault that a walled city rejects.
#[test]
fn assault_after_the_wait_without_an_engine_keeps_the_siege() {
    let mut state = medium_siege_state();
    state.siege_city.entry(WALLED).or_default().magazyn_zywnosci = Some(10_000.0);
    scan_auto_sieges_after_ai_turn(&mut state);
    for siege_turn in 2..=5 {
        let entry = tick(&mut state).entries[0].ai_decision.unwrap();
        let expected = if siege_turn < 5 {
            AiSiegeStance::SiegeBuild
        } else {
            AiSiegeStance::Assault
        };
        assert_eq!(entry.stance, expected, "turn {siege_turn}");
        assert_eq!(entry.outcome, AutoSiegeOutcome::Besieged);
    }
    assert!(state.oblegane.contains(&WALLED));
}

#[test]
fn engine_arriving_at_a_running_siege_takes_the_undefended_city() {
    let mut state = siege_state(1);
    state.siege_city.entry(WALLED).or_default().magazyn_zywnosci = Some(10_000.0);
    add_besiegers(&mut state, 2, "Włócznik", None);
    scan_auto_sieges_after_ai_turn(&mut state);
    assert!(state.oblegane.contains(&WALLED));
    add_unit(&mut state, 150, 2, "Taran", 10, 11, None, None);
    let entry = tick(&mut state).entries[0].ai_decision.unwrap();
    assert_eq!(entry.outcome, AutoSiegeOutcome::Captured);
    let city = state.cities.iter().find(|c| c.id == WALLED).unwrap();
    assert_eq!(city.owner_id, PlayerId::new(2));
    assert!(state.oblegane.is_empty());
    assert!(state.oblega_city_by_unit.is_empty());
    assert_eq!(state.siege_city.get(&WALLED).map_or(0, |f| f.siege_turn), 0);
}

#[test]
fn running_siege_without_an_ai_decision_or_without_war() {
    let besieged = || {
        let mut state = siege_state(1);
        state.siege_city.entry(WALLED).or_default().magazyn_zywnosci = Some(10_000.0);
        add_besiegers(&mut state, 2, "Włócznik", None);
        scan_auto_sieges_after_ai_turn(&mut state);
        state
    };
    // The human besieger decides for himself; the counter still advances.
    let mut human = besieged();
    human
        .siege_city
        .entry(WALLED)
        .or_default()
        .oblegajacy_owner_id = Some(PlayerId::new(1));
    assert_eq!(tick(&mut human).entries[0].ai_decision, None);
    assert_eq!(human.siege_city[&WALLED].siege_turn, 2);
    // No besieger unit next to the city: no decision.
    let mut gone = besieged();
    for unit in &mut gone.units {
        unit.position = PositionDto::new(2, 3);
    }
    assert_eq!(tick(&mut gone).entries[0].ai_decision, None);
    // Peace: the storm lifts the siege and the counter is dropped.
    let mut peace = besieged();
    set_relation(&mut peace, 1, 2, RelationStatus::Peace);
    let entry = tick(&mut peace).entries[0].ai_decision.unwrap();
    assert_eq!(entry.outcome, AutoSiegeOutcome::Lifted);
    assert!(peace.oblegane.is_empty());
    assert_eq!(peace.siege_city[&WALLED].siege_turn, 0);
}

/// Web `healInconsistentUnits` drops the lock of a finished siege at the start of the turn.
#[test]
fn stale_siege_lock_is_dropped_at_the_turn_start() {
    let mut state = plain_state(24);
    add_city(&mut state, 20, 1, 10, 10, 3);
    add_unit(&mut state, 100, 1, "Wojownik", 11, 10, None, Some(0.0));
    add_players(&mut state, &BTreeSet::from([1]));
    state.oblega_city_by_unit.insert(UnitId::new(100), WALLED);
    let mut game = PlayableGame::from_state(state);
    game.advance_turn().expect("advance_turn");
    let state = game.state();
    assert!(state.oblega_city_by_unit.is_empty());
    assert_eq!(state.units[0].movement, state.units[0].movement_max);
}

/// A locked besieger with the highest id dies: the next unit gets the same id (highest + 1) and must not
/// inherit the siege lock.
#[test]
fn dead_besieger_leaves_no_lock_for_the_unit_that_reuses_its_id() {
    let mut state = siege_state(1);
    add_besiegers(&mut state, 3, "Włócznik", None);
    scan_auto_sieges_after_ai_turn(&mut state);
    assert_eq!(locked(&state), 3);
    state.economy.units.get_mut(&102).unwrap().hp = Some(1.0);
    set_relation(&mut state, 2, 3, RelationStatus::War);
    add_players(&mut state, &BTreeSet::from([3]));
    for (id, q, r) in [(50, 8, 11), (51, 8, 12), (52, 9, 12)] {
        add_unit(&mut state, id, 3, "Włócznik", q, r, None, None);
    }
    let outcome = exec_ai_attack(&mut state, PlayerId::new(3), 50, 102);
    let AttackOutcome::Resolved(report) = outcome else {
        panic!("{outcome:?}");
    };
    assert!(report.dead_defenders.contains(&102));
    assert!(!state.oblega_city_by_unit.contains_key(&UnitId::new(102)));

    let new_id = state.units.iter().map(|u| u.id.get()).max().unwrap() + 1;
    assert_eq!(new_id, 102);
    add_unit(&mut state, new_id, 1, "Wojownik", 20, 19, None, Some(0.0));
    let mut game = PlayableGame::from_state(state);
    game.advance_turn().expect("advance_turn");
    let after = game.state();
    assert!(after.oblegane.contains(&WALLED));
    let recruit = after.units.iter().find(|u| u.id.get() == new_id).unwrap();
    assert_eq!(recruit.movement, recruit.movement_max);
}

#[test]
fn eliminating_the_besieger_drops_its_siege_locks() {
    let mut state = siege_state(1);
    add_besiegers(&mut state, 3, "Włócznik", None);
    scan_auto_sieges_after_ai_turn(&mut state);
    assert_eq!(locked(&state), 3);
    let result = eliminate_owner(&mut state, &mut Vec::new(), 2).expect("eliminacja");
    assert_eq!(result.usuniete_jednostki, 3);
    assert!(state.oblega_city_by_unit.is_empty());
}
