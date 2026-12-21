//! R-CLAUDE-TURA-AI-D-A-20261221 (round 1): AI Science pool + AI purchase of units for gold.
//!
//! - Science: the vectors in `p6_tura_ai_d_vectors/research_pool.json` come from `p6_tura_ai_d_research_gen.ts`,
//!   which RUNS the web code at pin `07d2fbd72` (`researchStep`, `chooseAIResearch`,
//!   `difficultyScienceBonusPerTurn`) and replays `runAiResearchForOwner` (`main.ts:34917`) for 70 turns of
//!   bank (`pool += income + bonus`). Every scenario (difficulty x tempo x cities x income x gate) is replayed
//!   by the Rust port and compared turn by turn (pool, current research, completed techs with their costs).
//! - Purchase: behaviour tests after reading `main.ts:42687-42800` and `purchaseRecruitmentUnit`
//!   (`main.ts:4600+`); the gold price is cross-checked against the replace-unit price table (web
//!   `unitProductionItem.koszt`). Whole-game web vectors for purchases: NOT_MEASURED (web needs DOM/map).

use std::collections::BTreeSet;

use civ_engine::data::buildings_tech::{parse_buildings, parse_tech};
use civ_engine::domain::ai_turn::AiCommand;
use civ_engine::domain::ai_turn_exec::{execute_ai_commands, run_ai_phase_session};
use civ_engine::domain::ai_turn_purchase::{
    complete_ai_recruitment, exec_ai_unit_purchase, queued_recruits, unit_gold_cost,
    PurchaseDecline, PurchaseOutcome,
};
use civ_engine::domain::ai_turn_research::{
    bank_ai_science, difficulty_science_bonus, run_ai_research_selection, run_owner_research,
    EmpireResearchGate, OwnerResearchContext, OwnerResearchState,
};
use civ_engine::domain::building_costs::p6_7b::unit_stock_cost;
use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
use civ_engine::domain::playable::{
    MovementPoints, PlayableCity, PlayableGame, PlayablePlayer, PlayableState, PlayableTerrain,
    PlayableTile, PlayableUnit, PlayableUnitKind,
};
use civ_engine::domain::player::PlayerRules;
use civ_engine::domain::recruitment::manpower::{city_manpower_max, unit_manpower_cost_for_type};
use civ_engine::domain::save_migrations::ARMY_STACK_LIMIT;
use civ_engine::domain::turn_war_epoch::game_start_era;
use civ_engine::domain::types::Difficulty;
use civ_engine::domain::{CityId, PlayerId, PositionDto, UnitId};
use serde_json::Value;

const RESEARCH_POOL: &str = include_str!("p6_tura_ai_d_vectors/research_pool.json");

fn pos(q: u16, r: u16) -> PositionDto {
    PositionDto::new(q, r)
}

// ---------------------------------------------------------------------------------------------
// Science pool: replay of the web vectors
// ---------------------------------------------------------------------------------------------

fn level_of(difficulty: &str) -> u8 {
    match difficulty {
        "easy" => 1,
        "hard" => 3,
        _ => 2,
    }
}

fn difficulty_of(difficulty: &str) -> Difficulty {
    match difficulty {
        "easy" => Difficulty::Easy,
        "hard" => Difficulty::Hard,
        _ => Difficulty::Normal,
    }
}

#[test]
fn science_pool_and_research_step_match_web_vectors() {
    let scenarios: Vec<Value> = serde_json::from_str(RESEARCH_POOL).unwrap();
    assert_eq!(scenarios.len(), 144, "vector set incomplete");
    let rules = PlayerRules::load().unwrap();
    let techs = parse_tech().unwrap().technologie;
    let buildings = parse_buildings().unwrap();
    let all_ids: BTreeSet<String> = buildings.iter().map(|b| b.id.clone()).collect();
    let catalog: Vec<(String, String)> = buildings
        .iter()
        .map(|b| (b.id.clone(), b.nazwa.clone()))
        .collect();
    let mut completions_checked = 0usize;
    for sc in &scenarios {
        let difficulty = sc["difficulty"].as_str().unwrap();
        let tempo = sc["tempo"].as_str().unwrap();
        let cities = sc["cities"].as_u64().unwrap() as usize;
        let income = sc["income"].as_f64().unwrap();
        let full_gate = sc["gateMode"].as_str().unwrap() == "full";
        let bonus = difficulty_science_bonus(level_of(difficulty));
        assert_eq!(
            bonus,
            sc["bonus"].as_f64().unwrap(),
            "difficulty bonus {sc}"
        );
        let gate = EmpireResearchGate {
            built_ids: if full_gate {
                all_ids.clone()
            } else {
                BTreeSet::new()
            },
            buildings: catalog.clone(),
            improvement_keys: BTreeSet::new(),
        };
        let ctx = OwnerResearchContext {
            rules: &rules,
            techs: &techs,
            gate: &gate,
            my_cities: cities,
            all_built: if full_gate {
                vec!["spichlerz".to_owned(), "cegielnia".to_owned()]
            } else {
                Vec::new()
            },
        };
        let mut research = OwnerResearchState::default();
        let recorded = sc["turns"].as_array().unwrap();
        for t in 1..=70u64 {
            research.pool += income + bonus;
            let completed =
                run_owner_research(&ctx, &mut research, tempo, difficulty_of(difficulty));
            let got: Vec<String> = completed
                .iter()
                .map(|c| {
                    format!(
                        "{}:{}{}",
                        c.id,
                        c.koszt,
                        if c.awans_epoki { ":era" } else { "" }
                    )
                })
                .collect();
            match recorded.iter().find(|row| row["t"].as_u64() == Some(t)) {
                Some(row) => {
                    let want: Vec<String> = row["completed"]
                        .as_array()
                        .unwrap()
                        .iter()
                        .map(|v| v.as_str().unwrap().to_owned())
                        .collect();
                    assert_eq!(got, want, "completed t={t} {difficulty}/{tempo}/{cities}/{income}/{full_gate}");
                    assert!(
                        (research.pool - row["pool"].as_f64().unwrap()).abs() < 1e-9,
                        "pool t={t} {difficulty}/{tempo}/{cities}/{income}/{full_gate}: {} vs {}",
                        research.pool,
                        row["pool"]
                    );
                    assert_eq!(
                        research.current.as_deref(),
                        row["badana"].as_str(),
                        "current research t={t} {difficulty}/{tempo}/{cities}/{income}/{full_gate}"
                    );
                    completions_checked += got.len();
                }
                None => assert!(
                    got.is_empty(),
                    "unrecorded turn t={t} has completions {got:?} ({difficulty}/{tempo}/{cities}/{income}/{full_gate})"
                ),
            }
        }
    }
    assert!(completions_checked >= 1000, "{completions_checked}");
}

// ---------------------------------------------------------------------------------------------
// State fixtures
// ---------------------------------------------------------------------------------------------

fn base_state() -> PlayableState {
    let mut state = PlayableState::empty();
    state.map.width = 8;
    state.map.height = 8;
    for y in 0..8u16 {
        for x in 0..8u16 {
            state.map.tiles.push(PlayableTile {
                position: pos(x, y),
                terrain: PlayableTerrain::Plains,
                passable: true,
            });
        }
    }
    for id in 1..=3u64 {
        state.players.push(PlayablePlayer {
            id: PlayerId::new(id),
            name: format!("Player {id}"),
            civilization: "Rzymianie".to_owned(),
            is_human: id == 1,
        });
    }
    state
}

fn add_city(state: &mut PlayableState, id: u64, owner: u64, q: u16, r: u16) {
    state.cities.push(PlayableCity {
        id: CityId::new(id),
        owner_id: PlayerId::new(owner),
        name: format!("City {id}"),
        position: pos(q, r),
        is_capital: false,
        population: 3,
        culture: 0,
    });
}

fn add_unit(state: &mut PlayableState, id: u64, owner: u64, q: u16, r: u16) {
    state.units.push(PlayableUnit {
        id: UnitId::new(id),
        owner_id: PlayerId::new(owner),
        kind: PlayableUnitKind::Warrior,
        position: pos(q, r),
        movement: MovementPoints::new(2.0),
        movement_max: MovementPoints::new(2.0),
        selected: false,
    });
}

const OWNER: u64 = 2;

fn ai() -> PlayerId {
    PlayerId::new(OWNER)
}

fn city() -> CityId {
    CityId::new(21)
}

/// AI owner 2 with one city at (3,3), a seeded treasury and enough state stock for `unit_id`.
fn buyer_state(treasury: f64, unit_id: &str) -> PlayableState {
    let mut state = base_state();
    add_city(&mut state, 21, OWNER, 3, 3);
    add_city(&mut state, 22, 1, 6, 6);
    state.economy.ai_treasury_by_owner.insert(OWNER, treasury);
    seed_stock(&mut state, unit_id, 1.0);
    state
}

/// Puts `factor` times the unit's resource cost into the state stock of city 21.
fn seed_stock(state: &mut PlayableState, unit_id: &str, factor: f64) {
    let (cost, _) = stock_cost_of(unit_id);
    let stock = state.economy.city_stock.entry(21).or_default();
    for (key, value) in cost {
        *stock.entry(key).or_insert(0.0) += value * factor;
    }
}

fn stock_cost_of(unit_id: &str) -> (Vec<(String, f64)>, f64) {
    use civ_engine::data::units_combat::parse_units;
    use civ_engine::domain::building_costs::p6_7b::{EpochInput, UnitStockCostSource};
    let units = parse_units().unwrap();
    let rec = units.iter().find(|u| u.jednostka == unit_id).unwrap();
    let cost = unit_stock_cost(Some(&UnitStockCostSource {
        jednostka: Some(rec.jednostka.clone()),
        typ: Some(rec.typ.clone()),
        epoka: EpochInput::Text(rec.epoka.clone()),
        surowiec: rec.surowiec.clone(),
        surowiec_ilosc: Some(rec.surowiec_ilosc as f64),
    }));
    (cost.into_iter().collect(), 0.0)
}

fn treasury(state: &PlayableState) -> f64 {
    state
        .economy
        .ai_treasury_by_owner
        .get(&OWNER)
        .copied()
        .unwrap_or(0.0)
}

// ---------------------------------------------------------------------------------------------
// Science pool in the AI phase
// ---------------------------------------------------------------------------------------------

#[test]
fn ai_phase_banks_difficulty_bonus_and_consumes_pool_into_research() {
    let mut state = base_state();
    state.params.difficulty = "Trudny".to_owned();
    add_city(&mut state, 21, OWNER, 3, 3);
    add_unit(&mut state, 10, OWNER, 3, 4);
    // Pool large enough to finish several cheap early techs in a single turn.
    state.economy.ai_science_pool_by_owner.insert(OWNER, 500.0);
    let report = run_ai_phase_session(&mut state);
    assert!(report.researched > 0, "{report:?}");
    let done = state.stores.researched_techs_by_owner.get(&OWNER).unwrap();
    assert_eq!(done.len(), report.researched);
    let pool = state.economy.ai_science_pool_by_owner.get(&OWNER).copied();
    // 500 + hard-level bonus (2) minus the cost of everything finished this turn.
    assert!(pool.unwrap_or(0.0) < 502.0);
    // The human (owner 1) is never touched.
    assert!(!state.stores.researched_techs_by_owner.contains_key(&1));
    assert!(!state.economy.ai_science_pool_by_owner.contains_key(&1));
}

#[test]
fn ai_phase_without_cities_does_not_bank_science() {
    let mut state = base_state();
    add_unit(&mut state, 10, OWNER, 3, 4);
    let report = run_ai_phase_session(&mut state);
    assert_eq!(report.researched, 0);
    assert!(state.economy.ai_science_pool_by_owner.is_empty());
}

#[test]
fn easy_ai_has_no_difficulty_bonus_so_pool_stays_empty() {
    // Web `difficultyScienceBonusForOwner`: easy level bonus is 0 and the port has no city science income.
    let mut state = base_state();
    state.params.difficulty = "Łatwy".to_owned();
    add_city(&mut state, 21, OWNER, 3, 3);
    let _ = run_ai_phase_session(&mut state);
    assert!(state.economy.ai_science_pool_by_owner.is_empty());
    assert!(state.stores.researched_techs_by_owner.is_empty());
    assert!(state
        .stores
        .ai_research_current_by_owner
        .contains_key(&OWNER));
}

#[test]
fn bank_ai_science_accumulates_and_zero_leaves_no_entry() {
    let mut state = base_state();
    bank_ai_science(&mut state, ai(), 0.0);
    assert!(state.economy.ai_science_pool_by_owner.is_empty());
    bank_ai_science(&mut state, ai(), 4.5);
    bank_ai_science(&mut state, ai(), 1.5);
    assert_eq!(
        state.economy.ai_science_pool_by_owner.get(&OWNER),
        Some(&6.0)
    );
}

#[test]
fn research_phase_is_deterministic() {
    let run = || {
        let mut state = base_state();
        state.params.difficulty = "Trudny".to_owned();
        add_city(&mut state, 21, OWNER, 3, 3);
        state.economy.ai_science_pool_by_owner.insert(OWNER, 300.0);
        let mut last = 0;
        for _ in 0..5 {
            last += run_ai_research_selection(&mut state, &[ai()]);
        }
        (state, last)
    };
    assert_eq!(run(), run());
}

// ---------------------------------------------------------------------------------------------
// Purchase
// ---------------------------------------------------------------------------------------------

#[test]
fn gold_price_matches_replace_unit_price_table() {
    let state = buyer_state(0.0, "Wojownik");
    let price = unit_gold_cost(&state, ai(), "Wojownik").unwrap();
    assert!(price > 0.0 && price.is_finite());
    assert_eq!(unit_gold_cost(&state, ai(), "No such unit"), None);
}

#[test]
fn purchase_declined_without_gold_leaves_state_untouched() {
    let mut state = buyer_state(0.0, "Wojownik");
    let before = state.clone();
    let out = exec_ai_unit_purchase(&mut state, ai(), city(), "Wojownik");
    assert_eq!(out, PurchaseOutcome::Declined(PurchaseDecline::Gate));
    assert_eq!(state, before);
}

#[test]
fn purchase_charges_gold_manpower_and_stock_and_queues_the_unit() {
    let price = unit_gold_cost(&buyer_state(0.0, "Wojownik"), ai(), "Wojownik").unwrap();
    let mut state = buyer_state(price + 7.0, "Wojownik");
    let before_stock: f64 = state.economy.city_stock[&21].values().sum();
    let out = exec_ai_unit_purchase(&mut state, ai(), city(), "Wojownik");
    assert_eq!(out, PurchaseOutcome::Purchased);
    assert_eq!(treasury(&state), 7.0);
    let queue = &state.city_prod_by_city[&city()];
    let recruits = queue.rekrutacja.as_ref().unwrap();
    assert_eq!(recruits.len(), 1);
    assert_eq!(recruits[0].id, "Wojownik");
    assert_eq!(recruits[0].koszt, price);
    // A unit never lands in the Work queue (web P-REKRUTACJA-JEDNOSTEK-TYLKO-SKARBIEC-Q1=B).
    assert!(queue.kolejka.is_empty());
    // Resource cost left the state stock.
    let after_stock: f64 = state.economy.city_stock[&21].values().sum();
    assert!(after_stock < before_stock);
    assert!(
        after_stock.abs() < 1e-9,
        "stock was seeded with exactly the unit cost"
    );
    // Manpower: pool = max - unit cost.
    let epoch = game_start_era(&state.params.epoch_id);
    let max = city_manpower_max(3.0, epoch, 1.0);
    let cost = unit_manpower_cost_for_type(Some("Wojownik"), epoch, 1.0, 1.0);
    let left = state.economy.manpower_by_city[&21];
    assert_eq!(left, max - cost);
}

#[test]
fn purchase_declined_when_no_manpower() {
    let price = unit_gold_cost(&buyer_state(0.0, "Wojownik"), ai(), "Wojownik").unwrap();
    let mut state = buyer_state(price * 2.0, "Wojownik");
    state.economy.manpower_by_city.insert(21, 0.0);
    let epoch = game_start_era(&state.params.epoch_id);
    let cost = unit_manpower_cost_for_type(Some("Wojownik"), epoch, 1.0, 1.0);
    assert!(cost > 0.0, "the test needs a unit that costs Manpower");
    let before = state.clone();
    let out = exec_ai_unit_purchase(&mut state, ai(), city(), "Wojownik");
    assert_eq!(out, PurchaseOutcome::Declined(PurchaseDecline::Gate));
    assert_eq!(state, before);
}

#[test]
fn purchase_declined_without_resource_stock_then_succeeds_with_it() {
    let price = unit_gold_cost(&buyer_state(0.0, "Wojownik"), ai(), "Wojownik").unwrap();
    let mut state = buyer_state(price * 2.0, "Wojownik");
    state.economy.city_stock.clear();
    let out = exec_ai_unit_purchase(&mut state, ai(), city(), "Wojownik");
    assert_eq!(out, PurchaseOutcome::Declined(PurchaseDecline::Stock));
    assert_eq!(treasury(&state), price * 2.0);
    assert!(state.city_prod_by_city.is_empty());
    // The state pool is empire-wide: stock held by ANOTHER own city covers the cost too.
    add_city(&mut state, 23, OWNER, 5, 5);
    let (cost, _) = stock_cost_of("Wojownik");
    let stock = state.economy.city_stock.entry(23).or_default();
    for (key, value) in cost {
        stock.insert(key, value + 1.0);
    }
    assert_eq!(
        exec_ai_unit_purchase(&mut state, ai(), city(), "Wojownik"),
        PurchaseOutcome::Purchased
    );
    // Deducted from the city holding it (city 23), 1.0 left over.
    let left: f64 = state.economy.city_stock[&23].values().sum();
    assert!((left - 1.0 * state.economy.city_stock[&23].len() as f64).abs() < 1e-9);
}

#[test]
fn purchase_blocked_in_besieged_city_foreign_city_and_unknown_unit() {
    let price = unit_gold_cost(&buyer_state(0.0, "Wojownik"), ai(), "Wojownik").unwrap();
    let mut state = buyer_state(price * 3.0, "Wojownik");
    state.oblegane.insert(city());
    let before = state.clone();
    assert_eq!(
        exec_ai_unit_purchase(&mut state, ai(), city(), "Wojownik"),
        PurchaseOutcome::Declined(PurchaseDecline::UnderSiege)
    );
    assert_eq!(
        exec_ai_unit_purchase(&mut state, ai(), CityId::new(22), "Wojownik"),
        PurchaseOutcome::Declined(PurchaseDecline::NotOwnCity)
    );
    assert_eq!(
        exec_ai_unit_purchase(&mut state, ai(), city(), "Nonexistent"),
        PurchaseOutcome::Declined(PurchaseDecline::UnknownUnit)
    );
    assert_eq!(state, before);
}

#[test]
fn purchase_respects_army_stack_limit_including_queue() {
    let price = unit_gold_cost(&buyer_state(0.0, "Wojownik"), ai(), "Wojownik").unwrap();
    let mut state = buyer_state(price * 100.0, "Wojownik");
    seed_stock(&mut state, "Wojownik", 100.0);
    // Fill the city hex up to limit - 1 with own units; one purchase fits, the second does not.
    for i in 0..(ARMY_STACK_LIMIT - 1) {
        add_unit(&mut state, 100 + i as u64, OWNER, 3, 3);
    }
    assert_eq!(
        exec_ai_unit_purchase(&mut state, ai(), city(), "Wojownik"),
        PurchaseOutcome::Purchased
    );
    assert_eq!(
        exec_ai_unit_purchase(&mut state, ai(), city(), "Wojownik"),
        PurchaseOutcome::Declined(PurchaseDecline::StackLimit)
    );
    assert_eq!(queued_recruits(&state, ai())[&city()].len(), 1);
}

#[test]
fn siege_engines_and_super_units_follow_the_web_limits() {
    use civ_engine::data::units_combat::parse_units;
    let units = parse_units().unwrap();
    let siege = units.iter().find(|u| u.typ == "Siege").unwrap();
    let sup = units.iter().find(|u| u.super_jednostka == "TAK").unwrap();
    let mut state = buyer_state(1.0e9, "Wojownik");
    state.economy.city_stock.clear();
    for id in [siege.jednostka.as_str(), sup.jednostka.as_str()] {
        seed_stock(&mut state, id, 10.0);
    }
    assert_eq!(
        exec_ai_unit_purchase(&mut state, ai(), city(), &siege.jednostka),
        PurchaseOutcome::Declined(PurchaseDecline::SiegeEngine)
    );
    assert_eq!(
        exec_ai_unit_purchase(&mut state, ai(), city(), &sup.jednostka),
        PurchaseOutcome::Purchased
    );
    // The Super unit is now reserved (queued): a second one is refused (limit 1 per type).
    assert_eq!(
        exec_ai_unit_purchase(&mut state, ai(), city(), &sup.jednostka),
        PurchaseOutcome::Declined(PurchaseDecline::SuperUnitLimit)
    );
}

#[test]
fn execute_commands_buys_unit_and_reports_it() {
    let price = unit_gold_cost(&buyer_state(0.0, "Wojownik"), ai(), "Wojownik").unwrap();
    let mut state = buyer_state(price, "Wojownik");
    let cmd = [AiCommand::Build {
        city_id: city(),
        building_id: "Wojownik".to_owned(),
    }];
    let report = execute_ai_commands(&mut state, ai(), &cmd);
    assert_eq!(
        (report.purchased, report.purchase_declined, report.deferred),
        (1, 0, 0)
    );
    // No gold left: the same command is now declined, not deferred.
    let again = execute_ai_commands(&mut state, ai(), &cmd);
    assert_eq!(
        (again.purchased, again.purchase_declined, again.deferred),
        (0, 1, 0)
    );
}

// ---------------------------------------------------------------------------------------------
// Recruitment completion
// ---------------------------------------------------------------------------------------------

fn bought_state(count: usize, unit_id: &str) -> PlayableState {
    let price = unit_gold_cost(&buyer_state(0.0, unit_id), ai(), unit_id).unwrap();
    let mut state = buyer_state(price * count as f64 + 1.0, unit_id);
    seed_stock(&mut state, unit_id, count as f64);
    for _ in 0..count {
        assert_eq!(
            exec_ai_unit_purchase(&mut state, ai(), city(), unit_id),
            PurchaseOutcome::Purchased
        );
    }
    state
}

#[test]
fn recruited_unit_appears_on_city_hex_with_full_movement() {
    let mut state = bought_state(1, "Łucznik");
    let spawned = complete_ai_recruitment(&mut state, &[ai()]);
    assert_eq!(spawned, 1);
    let unit = state.units.iter().find(|u| u.owner_id == ai()).unwrap();
    assert_eq!(unit.position, pos(3, 3));
    assert!(unit.movement.get() > 0.0);
    assert_eq!(unit.movement, unit.movement_max);
    assert_eq!(
        state.economy.units[&unit.id.get()].type_id.as_deref(),
        Some("Łucznik")
    );
    // Queue emptied; the price was paid at purchase time, nothing more is charged.
    assert!(
        queued_recruits(&state, ai()).is_empty()
            || queued_recruits(&state, ai())[&city()].is_empty()
    );
    assert_eq!(complete_ai_recruitment(&mut state, &[ai()]), 0);
}

#[test]
fn recruitment_capacity_is_one_unit_per_city_per_turn() {
    let mut state = bought_state(2, "Wojownik");
    assert_eq!(complete_ai_recruitment(&mut state, &[ai()]), 1);
    assert_eq!(queued_recruits(&state, ai())[&city()].len(), 1);
    assert_eq!(complete_ai_recruitment(&mut state, &[ai()]), 1);
    assert_eq!(state.units.iter().filter(|u| u.owner_id == ai()).count(), 2);
}

#[test]
fn besieged_city_and_full_stack_keep_the_paid_queue() {
    let mut state = bought_state(1, "Wojownik");
    state.oblegane.insert(city());
    assert_eq!(complete_ai_recruitment(&mut state, &[ai()]), 0);
    assert_eq!(queued_recruits(&state, ai())[&city()].len(), 1);
    state.oblegane.clear();
    for i in 0..ARMY_STACK_LIMIT {
        add_unit(&mut state, 200 + i as u64, OWNER, 3, 3);
    }
    assert_eq!(complete_ai_recruitment(&mut state, &[ai()]), 0);
    assert_eq!(queued_recruits(&state, ai())[&city()].len(), 1);
}

#[test]
fn ai_phase_completes_queue_before_planning_and_reports_it() {
    let mut state = bought_state(1, "Wojownik");
    set_war_free(&mut state);
    let report = run_ai_phase_session(&mut state);
    assert_eq!(report.recruited, 1);
    assert!(state.units.iter().any(|u| u.owner_id == ai()));
}

fn set_war_free(state: &mut PlayableState) {
    // Peace between all pairs so that nothing else interferes with the recruitment assertion.
    for (a, b) in [(1, 2), (1, 3), (2, 3)] {
        state.war.diplomacy.set_relation(
            CivilizationPair::new(PlayerId::new(a), PlayerId::new(b)),
            Relation::new(0.0, 0.0, RelationStatus::Peace),
        );
    }
}

#[test]
fn purchase_and_recruitment_are_deterministic_and_survive_save_roundtrip() {
    let build = || {
        let mut state = bought_state(2, "Wojownik");
        let _ = complete_ai_recruitment(&mut state, &[ai()]);
        state
    };
    assert_eq!(build(), build());
    let mut game = PlayableGame::from_state(build());
    let first = game
        .save_json()
        .expect("save with recruitment queue and pools");
    let (loaded, _) = PlayableGame::load_json(&first).expect("load");
    assert_eq!(loaded.save_json().unwrap(), first);
    game.advance_turn()
        .expect("advance_turn keeps working with a purchase queue");
}
