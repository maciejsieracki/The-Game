//! R-CLAUDE-D6-BADANIA-GRACZA-20261224 (D6 item 75): human research driven by engine commands.
//! Web pin: `07d2fbd72` (`gra/src/main.ts` 8578-8660, `gra/src/game/playerState.ts` 362-670).
//!
//! The expected values come from the rules of the web functions, not from a copy of the port code. Tests that
//! read game data never write a tech name by hand: the ids come from the tech table or from the research view.

use civ_engine::data::buildings_tech::parse_tech;
use civ_engine::domain::player_research::HumanResearchError;
use civ_engine::{PlayableError, PlayableGame, StartGameParams};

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
    game.advance_turn().expect("advance turn");

    let view = game.human_research_view().expect("view");
    assert!(game
        .state()
        .stores
        .researched_techs_by_owner
        .get(&HUMAN_OWNER)
        .is_some_and(|set| set.contains(&first)));
    assert_eq!(
        view.pool, 0.5,
        "exactly the cost of the first tech is spent"
    );
    assert_eq!(view.target_id.as_deref(), Some(second.as_str()));
    assert_eq!(view.plan, vec![second]);
}

#[test]
fn turn_without_science_completes_nothing_and_keeps_the_target() {
    let mut game = new_game();
    game.found_first_city(None).expect("first city");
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
