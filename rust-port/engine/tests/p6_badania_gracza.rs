//! `R-CLAUDE-D6-BADANIA-GRACZA-20261224` (D6 item 75): human research driven by engine commands.
//! Web pin: `07d2fbd72` (`gra/src/main.ts` 8578-8690, `gra/src/game/playerState.ts` 359-670).
//!
//! The expected values come from the rules of the web functions, not from a copy of the port code. Tests that
//! read game data never write a tech name by hand: the ids come from the tech table or from the research view.

use civ_engine::data::buildings_tech::{parse_buildings, parse_tech};
use civ_engine::domain::city_capture_apply::PlayableProductionKind;
use civ_engine::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
use civ_engine::domain::improvement_build::get_improvement_meta;
use civ_engine::domain::playable::{
    PlayableCity, PlayablePlayer, PlayableReplaceUnit, PlayableSiegeMachineKind, PlayableState,
    PlayableTerrain, PlayableUnit, PlayableUnitKind,
};
use civ_engine::domain::player_research::HumanResearchError;
use civ_engine::{
    CityId, PlayableError, PlayableGame, PlayerId, PositionDto, StartGameParams, UnitId,
};

const HUMAN_OWNER: u64 = 1;

fn new_game() -> PlayableGame {
    PlayableGame::new(StartGameParams::default()).expect("new game")
}

fn new_game_with_epoch(epoch_id: &str) -> PlayableGame {
    let params = StartGameParams {
        epoch_id: epoch_id.to_owned(),
        ..StartGameParams::default()
    };
    PlayableGame::new(params).expect("new game with epoch")
}

fn refusal(error: PlayableError) -> HumanResearchError {
    match error {
        PlayableError::HumanResearch(inner) => inner,
        other => panic!("expected a research refusal, got {other:?}"),
    }
}

fn all_tech_ids() -> Vec<String> {
    parse_tech()
        .expect("tech data")
        .technologie
        .into_iter()
        .map(|tech| tech.technologia)
        .filter(|id| !id.trim().is_empty())
        .collect()
}

fn city_science(game: &PlayableGame) -> f64 {
    civ_engine::domain::ai_turn_research::city_economy_science(
        game.state(),
        PlayerId::new(HUMAN_OWNER),
    )
}

fn snapshot(game: &PlayableGame) -> String {
    serde_json::to_string(game.state()).expect("state json")
}

#[test]
fn new_game_research_view_starts_empty_with_techs_to_pick() {
    let game = new_game();
    let view = game.human_research_view().expect("view");
    assert_eq!(view.pool, 0.0);
    assert_eq!(view.target_id, None);
    assert!(view.plan.is_empty());
    assert!(view.queue_max > 0);
    assert!(!view.available.is_empty());
    assert!(game
        .state()
        .stores
        .researched_techs_by_owner
        .get(&HUMAN_OWNER)
        .is_none_or(|set| set.is_empty()));
}

#[test]
fn set_target_reads_back_as_target_and_plan() {
    let mut game = new_game();
    let first = game.human_research_view().expect("view").available[0].clone();
    game.set_research_target(&first).expect("set target");
    let view = game.human_research_view().expect("view");
    assert_eq!(view.target_id.as_deref(), Some(first.as_str()));
    assert_eq!(view.plan, vec![first]);
}

#[test]
fn enqueue_first_becomes_target_and_next_items_follow_in_order() {
    let mut game = new_game();
    let available = game.human_research_view().expect("view").available;
    let (first, second) = (available[0].clone(), available[1].clone());
    game.enqueue_research_target(&first).expect("first");
    game.enqueue_research_target(&second).expect("second");
    let view = game.human_research_view().expect("view");
    assert_eq!(view.target_id.as_deref(), Some(first.as_str()));
    assert_eq!(view.plan, vec![first, second]);
}

#[test]
fn refused_commands_leave_the_state_unchanged() {
    let mut game = new_game();
    let available = game.human_research_view().expect("view").available;
    game.enqueue_research_target(&available[0])
        .expect("enqueue");
    let before = snapshot(&game);

    let unknown = refusal(
        game.set_research_target("no-such-technology-id")
            .expect_err("unknown target"),
    );
    assert_eq!(
        unknown,
        HumanResearchError::UnknownTech("no-such-technology-id".to_owned())
    );
    assert_eq!(snapshot(&game), before);

    let duplicate = refusal(
        game.enqueue_research_target(&available[0])
            .expect_err("duplicate in plan"),
    );
    assert_eq!(
        duplicate,
        HumanResearchError::AlreadyInPlan(available[0].clone())
    );
    assert_eq!(snapshot(&game), before);

    let missing = refusal(
        game.dequeue_research_target("no-such-technology-id")
            .expect_err("not in plan"),
    );
    assert_eq!(
        missing,
        HumanResearchError::NotInPlan("no-such-technology-id".to_owned())
    );
    assert_eq!(snapshot(&game), before);
}

#[test]
fn target_without_met_prerequisites_is_refused() {
    let mut game = new_game();
    let available = game.human_research_view().expect("view").available;
    let blocked = all_tech_ids()
        .into_iter()
        .find(|id| !available.contains(id))
        .expect("a tech that is not available yet");
    let before = snapshot(&game);
    let error = refusal(
        game.set_research_target(&blocked)
            .expect_err("unavailable target"),
    );
    assert_eq!(error, HumanResearchError::NotAvailable(blocked));
    assert_eq!(snapshot(&game), before);
}

#[test]
fn full_plan_refuses_one_more_item_without_change() {
    let mut game = new_game();
    let max = game.human_research_view().expect("view").queue_max;
    let mut added = 0;
    for id in all_tech_ids() {
        match game.enqueue_research_target(&id) {
            Ok(()) => added += 1,
            Err(error) => match refusal(error) {
                HumanResearchError::PlanFull { max: reported } => {
                    assert_eq!(reported, max);
                    break;
                }
                HumanResearchError::AlreadyInPlan(_) => continue,
                other => panic!("unexpected refusal while filling the plan: {other:?}"),
            },
        }
    }
    assert_eq!(added, max);
    assert_eq!(game.human_research_view().expect("view").plan.len(), max);
    let before = snapshot(&game);
    let candidate = all_tech_ids()
        .into_iter()
        .find(|id| !game.human_research_view().expect("view").plan.contains(id))
        .expect("a tech outside the plan");
    let error = refusal(
        game.enqueue_research_target(&candidate)
            .expect_err("plan is full"),
    );
    assert_eq!(error, HumanResearchError::PlanFull { max });
    assert_eq!(snapshot(&game), before);
}

#[test]
fn reorder_moves_items_and_bad_indices_are_refused() {
    let mut game = new_game();
    let ids: Vec<String> = all_tech_ids().into_iter().take(3).collect();
    for id in &ids {
        game.enqueue_research_target(id).expect("enqueue");
    }
    assert_eq!(game.human_research_view().expect("view").plan, ids);

    game.reorder_research_plan(0, 2).expect("reorder");
    let moved = vec![ids[1].clone(), ids[2].clone(), ids[0].clone()];
    assert_eq!(game.human_research_view().expect("view").plan, moved);

    let before = snapshot(&game);
    game.reorder_research_plan(1, 1)
        .expect("same index is a no-op");
    assert_eq!(snapshot(&game), before);

    let error = refusal(
        game.reorder_research_plan(0, 9)
            .expect_err("index outside the plan"),
    );
    assert_eq!(
        error,
        HumanResearchError::IndexOutOfRange { index: 9, len: 3 }
    );
    assert_eq!(snapshot(&game), before);

    game.dequeue_research_target(&ids[2]).expect("dequeue");
    assert_eq!(
        game.human_research_view().expect("view").plan,
        vec![ids[1].clone(), ids[0].clone()]
    );
}

#[test]
fn turn_completes_target_with_exact_cost_and_moves_to_the_next_plan_item() {
    let mut game = new_game();
    game.found_first_city(None).expect("first city");
    let available = game.human_research_view().expect("view").available;
    let (first, second) = (available[0].clone(), available[1].clone());
    game.set_research_target(&first).expect("target");
    game.enqueue_research_target(&second).expect("queue");
    let cost = game.human_research_view().expect("view").target_cost;
    assert!(cost > 0);

    // Scenario value, not produced by a turn: the pool covers the first tech and a half.
    game.set_human_research_pool_for_scenario(f64::from(cost) + 0.5);
    // The city adds its Science before the research step (web `main.ts:38900` `hState.nauka += hEcon.nauka`,
    // then `researchStep` at `main.ts:39013`).
    let income = city_science(&game);
    assert!(income > 0.0);
    game.advance_turn().expect("advance turn");

    let view = game.human_research_view().expect("view");
    assert!(game
        .state()
        .stores
        .researched_techs_by_owner
        .get(&HUMAN_OWNER)
        .is_some_and(|set| set.contains(&first)));
    assert_eq!(
        view.pool,
        0.5 + income,
        "exactly the cost of the first tech is spent"
    );
    assert_eq!(view.target_id.as_deref(), Some(second.as_str()));
    assert_eq!(view.plan, vec![second]);
}

#[test]
fn turn_without_science_completes_nothing_and_keeps_the_target() {
    // No city, so no Science (web `sumEconomyForOwner` of an owner without cities is 0).
    let mut game = new_game();
    let first = game.human_research_view().expect("view").available[0].clone();
    game.set_research_target(&first).expect("target");
    game.advance_turn().expect("advance turn");
    let view = game.human_research_view().expect("view");
    assert_eq!(view.pool, 0.0);
    assert_eq!(view.target_id.as_deref(), Some(first.as_str()));
    assert_eq!(
        view.turns_left, None,
        "no income means no turns estimate, as in the web"
    );
    assert!(game
        .state()
        .stores
        .researched_techs_by_owner
        .get(&HUMAN_OWNER)
        .is_none_or(|set| !set.contains(&first)));
}

#[test]
fn turn_with_one_city_adds_its_science_and_keeps_the_target() {
    let mut game = new_game();
    game.found_first_city(None).expect("first city");
    let first = game.human_research_view().expect("view").available[0].clone();
    game.set_research_target(&first).expect("target");
    let income = city_science(&game);
    assert!(income > 0.0);
    game.advance_turn().expect("advance turn");
    let view = game.human_research_view().expect("view");
    assert_eq!(view.pool, income, "web `main.ts:38900`");
    assert_eq!(view.target_id.as_deref(), Some(first.as_str()));
    assert!(view.turns_left.is_some(), "income gives a turns estimate");
}

#[test]
fn starting_epoch_grants_earlier_techs_and_they_are_refused_as_targets() {
    let game = new_game_with_epoch("braz");
    let researched = game
        .state()
        .stores
        .researched_techs_by_owner
        .get(&HUMAN_OWNER)
        .cloned()
        .expect("earlier-epoch techs are granted");
    assert!(!researched.is_empty());
    let stone = "Kamień"; // i18n-allow: game data label of the earlier epoch (web `Epoka`, research.ts:596)
    let table = parse_tech().expect("tech data").technologie;
    for id in &researched {
        let row = table
            .iter()
            .find(|tech| &tech.technologia == id)
            .expect("granted tech is in the table");
        assert_eq!(row.epoka, stone);
    }

    let mut game = game;
    let granted = researched.iter().next().expect("one granted tech").clone();
    let error = refusal(
        game.set_research_target(&granted)
            .expect_err("already researched"),
    );
    assert_eq!(error, HumanResearchError::AlreadyResearched(granted));
}

#[test]
fn default_epoch_grants_no_techs() {
    let game = new_game();
    assert!(!game
        .state()
        .stores
        .researched_techs_by_owner
        .contains_key(&HUMAN_OWNER));
}

#[test]
fn save_keeps_pool_current_and_queue_but_not_the_explicit_target() {
    let mut game = new_game();
    game.found_first_city(None).expect("first city");
    let available = game.human_research_view().expect("view").available;
    let (first, second) = (available[0].clone(), available[1].clone());
    game.set_research_target(&first).expect("target");
    game.enqueue_research_target(&second).expect("queue");
    game.set_human_research_pool_for_scenario(3.0);

    let json = game.save_json().expect("save");
    let (loaded, _report) = PlayableGame::load_json(&json).expect("load");
    let view = loaded.human_research_view().expect("view");
    assert_eq!(view.pool, 3.0);
    assert_eq!(
        view.target_id, None,
        "web does not save the explicit target"
    );
    assert_eq!(view.plan, vec![second]);
}

#[test]
fn fresh_game_save_has_no_research_key() {
    let game = new_game();
    let json = game.save_json().expect("save");
    assert!(!json.contains("humanResearchByOwner"));
}

fn human_city(game: &PlayableGame) -> u64 {
    game.state()
        .cities
        .iter()
        .find(|city| city.owner_id.get() == HUMAN_OWNER)
        .expect("human city")
        .id
        .get()
}

fn new_game_with_city() -> PlayableGame {
    PlayableGame::new_with_founded_start_city(StartGameParams {
        seed: 7,
        ..StartGameParams::default()
    })
    .expect("scenario: session with the first city")
}

fn researched_set(game: &PlayableGame) -> std::collections::BTreeSet<String> {
    game.state()
        .stores
        .researched_techs_by_owner
        .get(&HUMAN_OWNER)
        .cloned()
        .unwrap_or_default()
}

const TECH_REFUSAL: &str = "Wymaga technologii"; // i18n-allow: game refusal text of the improvement build (web applyBuildRequest)

fn is_tech_refusal(result: &Result<(), PlayableError>) -> bool {
    matches!(result, Err(PlayableError::ImprovementRejected(message)) if message.as_str() == TECH_REFUSAL)
}

/// Hexes around the capital of the human seat (candidates of an improvement build).
fn capital_hexes(game: &PlayableGame, radius: i32) -> Vec<(i32, i32)> {
    let capital = game
        .state()
        .cities
        .iter()
        .find(|city| city.owner_id.get() == HUMAN_OWNER)
        .expect("human city");
    let (cq, cr) = (
        i32::from(capital.position.x()),
        i32::from(capital.position.y()),
    );
    (-radius..=radius)
        .flat_map(|dq| (-radius..=radius).map(move |dr| (cq + dq, cr + dr)))
        .collect()
}

#[test]
fn research_finished_in_a_turn_unlocks_a_building_and_an_improvement_for_the_next_commands() {
    let mut game = new_game_with_city();
    let city = human_city(&game);
    // Scenario value: wood in stock, so the technology gate is the only reason the building is not offered yet.
    game.set_city_stock_for_scenario(city, &[("drewno", 1_000.0)])
        .expect("wood in stock");
    let building_tech = parse_buildings()
        .expect("building data")
        .into_iter()
        .find(|building| building.id == "stolarnia")
        .expect("building of the scenario")
        .tech_unlock;
    let farm_tech = get_improvement_meta("farma")
        .and_then(|meta| meta.tech_id)
        .expect("tech of the improvement, from the data");
    assert_ne!(
        building_tech, farm_tech,
        "two techs: both finish in one turn"
    );

    // Before the research both commands are refused by the technology gate.
    assert!(matches!(
        game.enqueue_city_production(city, PlayableProductionKind::Budynek, "stolarnia"),
        Err(PlayableError::ProductionItemNotAllowed { .. })
    ));
    // The technology gate is checked before the terrain gate, so only some of these hexes can take a farm later.
    let refused_by_technology: Vec<(i32, i32)> = capital_hexes(&game, 4)
        .into_iter()
        .filter(|&(q, r)| is_tech_refusal(&game.build_improvement("farma", q, r)))
        .collect();
    assert!(
        !refused_by_technology.is_empty(),
        "a hex refused by the technology gate"
    );

    game.set_research_target(&building_tech)
        .expect("technology of the building is available");
    game.enqueue_research_target(&farm_tech)
        .expect("technology of the improvement joins the plan");
    // Scenario value, not produced by a turn: the pool covers both techs.
    game.set_human_research_pool_for_scenario(1_000.0);
    game.advance_turn().expect("turn");
    let researched = researched_set(&game);
    assert!(researched.contains(&building_tech));
    assert!(researched.contains(&farm_tech));

    // Scenario value: the labour pool for the build (not produced by a turn).
    game.set_owner_praca_pool(HUMAN_OWNER, 1_000_000.0)
        .expect("labour pool");
    game.enqueue_city_production(city, PlayableProductionKind::Budynek, "stolarnia")
        .expect("building accepted right after the research");
    assert!(
        refused_by_technology
            .iter()
            .any(|&(q, r)| game.build_improvement("farma", q, r).is_ok()),
        "improvement accepted right after the research"
    );
}

#[test]
fn save_load_and_the_next_turn_match_the_game_without_save() {
    let mut reference = new_game_with_city();
    let available = reference.human_research_view().expect("view").available;
    let (first, second) = (available[0].clone(), available[1].clone());
    reference.set_research_target(&first).expect("target");
    reference.enqueue_research_target(&second).expect("queue");
    // No science: the explicit target becomes the current tech on the turn (web researchStep), and stays the target.
    reference.advance_turn().expect("turn without science");

    let (mut loaded, _report) =
        PlayableGame::load_json(&reference.save_json().expect("save")).expect("load");
    assert_eq!(
        loaded.human_research_view().expect("view").target_id,
        reference.human_research_view().expect("view").target_id,
        "the current tech is saved, so the view names the same tech after the load"
    );

    for game in [&mut reference, &mut loaded] {
        game.set_human_research_pool_for_scenario(1_000.0);
        game.advance_turn().expect("turn with science");
    }
    assert_eq!(snapshot(&loaded), snapshot(&reference));
    assert_eq!(
        loaded.human_research_view().expect("view"),
        reference.human_research_view().expect("view")
    );
}

// The web does not save `playerResearchTargetId` (main.ts:37213-37228). A page reload therefore starts with an empty
// target, which is what this test checks. Within one web page session the target survives the load (the primary
// seat keeps the live `player` object, main.ts:46415, and the load does not reset the target); the engine load
// always builds a new state, so that same-session case is not reproduced (see the run report, K6).
#[test]
fn explicit_target_that_is_not_current_is_lost_on_load_as_after_a_page_reload() {
    let mut game = new_game_with_city();
    let available = game.human_research_view().expect("view").available;
    let chosen = available[1].clone();
    game.set_research_target(&chosen).expect("target");
    let (mut loaded, _report) =
        PlayableGame::load_json(&game.save_json().expect("save")).expect("load");
    assert_eq!(
        loaded.human_research_view().expect("view").target_id,
        None,
        "web does not save playerResearchTargetId; a page reload starts without it"
    );
    // The next turn then differs by design: the reference picks the explicit target, the loaded game the first
    // available tech (both as the web does on the same data).
    game.set_human_research_pool_for_scenario(0.0);
    loaded.set_human_research_pool_for_scenario(0.0);
    game.advance_turn().expect("turn");
    loaded.advance_turn().expect("turn");
    let current = |g: &PlayableGame| {
        g.state()
            .economy
            .human_research_by_owner
            .get(&HUMAN_OWNER)
            .and_then(|research| research.current.clone())
    };
    assert_eq!(current(&game), Some(chosen));
    assert_eq!(current(&loaded), Some(available[0].clone()));
}

#[test]
fn save_without_research_loads_with_the_starting_research_values() {
    let game = new_game();
    let (loaded, _report) =
        PlayableGame::load_json(&game.save_json().expect("save")).expect("load");
    let view = loaded.human_research_view().expect("view");
    assert_eq!(view.pool, 0.0);
    assert_eq!(view.target_id, None);
    assert!(view.plan.is_empty());
}

const ENEMY: u64 = 101;
const SIEGE_CITY: u64 = 900;
const SIEGE_ANCHOR: u64 = 7001;
const WARRIOR_TYPE: &str = "Wojownik"; // i18n-allow: unit type id of the game data (units.json)

fn add_unit(state: &mut PlayableState, id: u64, owner: u64, position: (u16, u16)) {
    state.units.push(PlayableUnit {
        id: UnitId::new(id),
        owner_id: PlayerId::new(owner),
        kind: PlayableUnitKind::Warrior,
        position: PositionDto::new(position.0, position.1),
        movement: 1u8.into(),
        movement_max: 1u8.into(),
        selected: false,
    });
    state.economy.units.insert(
        id,
        PlayableReplaceUnit {
            type_id: Some(WARRIOR_TYPE.to_owned()),
            ..PlayableReplaceUnit::default()
        },
    );
}

/// Scenario of a siege battle (the same setup as the siege-battle tests of the bridge): the human seat besieges
/// a walled city of an enemy at war, with six attackers and a machine ready.
fn besieged_game() -> PlayableGame {
    let mut state: PlayableState = PlayableGame::new(StartGameParams {
        seed: 11,
        ..StartGameParams::default()
    })
    .expect("start")
    .state()
    .clone();
    for tile in &mut state.map.tiles {
        tile.terrain = PlayableTerrain::Plains;
        tile.passable = true;
    }
    state.units.clear();
    state.economy.units.clear();
    state.players.push(PlayablePlayer {
        id: PlayerId::new(ENEMY),
        name: "enemy".into(),
        civilization: "rzymianie".into(), // i18n-allow: civilization key of the game data
        is_human: false,
    });
    state.war.diplomacy.set_relation(
        CivilizationPair::new(PlayerId::new(HUMAN_OWNER), PlayerId::new(ENEMY)),
        Relation::new(50.0, 50.0, RelationStatus::War),
    );
    state.cities.push(PlayableCity {
        id: CityId::new(SIEGE_CITY),
        owner_id: PlayerId::new(ENEMY),
        name: "fortress".into(),
        position: PositionDto::new(4, 3),
        is_capital: false,
        population: 3,
        culture: 0,
    });
    state.stores.buildings_by_city.insert(
        SIEGE_CITY,
        ["palisada"].iter().map(|b| (*b).to_owned()).collect(), // i18n-allow: building id of the game data
    );
    state.oblegane.insert(CityId::new(SIEGE_CITY));
    state.siege_machines_ready.insert(
        CityId::new(SIEGE_CITY),
        vec![PlayableSiegeMachineKind::Taran],
    );
    for index in 0..6 {
        add_unit(&mut state, SIEGE_ANCHOR + index, HUMAN_OWNER, (5, 3));
    }
    add_unit(&mut state, 8001, ENEMY, (4, 3));
    PlayableGame::from_state(state)
}

#[test]
fn research_commands_are_refused_during_a_siege_battle_and_leave_the_state_unchanged() {
    let mut game = besieged_game();
    let available = game.human_research_view().expect("view").available;
    let (first, second, third) = (
        available[0].clone(),
        available[1].clone(),
        available[2].clone(),
    );
    game.set_research_target(&first)
        .expect("target before the battle");
    game.enqueue_research_target(&second)
        .expect("queue before the battle");
    game.start_siege_storm(SIEGE_CITY, SIEGE_ANCHOR)
        .expect("siege battle starts");
    assert!(game.siege_battle().is_some());

    let before = snapshot(&game);
    let refusals = [
        game.set_research_target(&third)
            .expect_err("target in battle"),
        game.enqueue_research_target(&third)
            .expect_err("enqueue in battle"),
        game.dequeue_research_target(&second)
            .expect_err("dequeue in battle"),
        game.reorder_research_plan(0, 1)
            .expect_err("reorder in battle"),
    ];
    for refusal in refusals {
        assert!(
            matches!(refusal, PlayableError::SiegeBattleInProgress { .. }),
            "{refusal:?}"
        );
    }
    assert_eq!(snapshot(&game), before, "refused commands change nothing");
    assert_eq!(
        game.human_research_view()
            .expect("view")
            .target_id
            .as_deref(),
        Some(first.as_str()),
        "the research view stays readable in battle"
    );
}
