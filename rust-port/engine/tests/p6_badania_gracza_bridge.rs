//! `R-CLAUDE-D6-BADANIA-GRACZA-20261224` (criterion K2): the read-only research query `get_human_research` of the
//! bridge. It answers the research view of the human seat (pool, target, cost, progress, turns left, plan and every
//! tech with its state) next to `State`, changes nothing, and leaves the answers of the other commands unchanged.

#![allow(dead_code)]

#[path = "../src/bridge.rs"]
mod bridge;

use bridge::{BridgeDispatch, BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand};
use civ_engine::domain::player_research::{HumanResearchDto, HumanResearchTechState};
use civ_engine::{PlayableGame, StartGameParams};

fn bridge_with_city() -> EngineBridge<CivEngineAdapter> {
    let game = PlayableGame::new_with_founded_start_city(StartGameParams {
        seed: 7,
        ..StartGameParams::default()
    })
    .expect("scenario: session with the first city");
    EngineBridge::new(CivEngineAdapter::from_game(game))
}

fn send(bridge: &mut EngineBridge<CivEngineAdapter>, command: EngineCommand) -> BridgeDispatch {
    bridge
        .handle(BridgeRequest::new("r", command))
        .expect("bridge answer")
}

fn research_of(dispatch: &BridgeDispatch) -> &HumanResearchDto {
    dispatch
        .response
        .human_research
        .as_ref()
        .expect("answer of get_human_research")
}

#[test]
fn research_query_answers_the_view_without_changing_the_state() {
    let mut bridge = bridge_with_city();
    let before = send(&mut bridge, EngineCommand::GetState);
    let answer = send(&mut bridge, EngineCommand::GetHumanResearch);
    let research = research_of(&answer);

    assert_eq!(research.pool, 0.0);
    assert_eq!(research.target_id, None);
    assert!(research.plan.is_empty());
    assert!(research.queue_max > 0);
    assert!(answer.events.is_empty(), "a query emits no events");
    assert_eq!(
        serde_json::to_string(&answer.response.result).expect("result json"),
        serde_json::to_string(&before.response.result).expect("result json"),
        "the state in the answer is unchanged"
    );
    let available: Vec<&str> = research
        .techs
        .iter()
        .filter(|tech| tech.state == HumanResearchTechState::Available)
        .map(|tech| tech.id.as_str())
        .collect();
    assert!(!available.is_empty());
    assert!(research
        .techs
        .iter()
        .all(|tech| tech.state != HumanResearchTechState::Researched));
}

#[test]
fn target_set_by_command_shows_in_the_plan_and_as_in_plan_state() {
    let mut bridge = bridge_with_city();
    let answer = send(&mut bridge, EngineCommand::GetHumanResearch);
    let chosen = research_of(&answer)
        .techs
        .iter()
        .find(|tech| tech.state == HumanResearchTechState::Available)
        .expect("an available tech")
        .id
        .clone();

    send(
        &mut bridge,
        EngineCommand::SetResearchTarget {
            tech_id: chosen.clone(),
        },
    );
    let after = send(&mut bridge, EngineCommand::GetHumanResearch);
    let research = research_of(&after);
    assert_eq!(research.target_id.as_deref(), Some(chosen.as_str()));
    assert_eq!(research.plan, vec![chosen.clone()]);
    let row = research
        .techs
        .iter()
        .find(|tech| tech.id == chosen)
        .expect("the chosen tech is listed");
    assert_eq!(row.state, HumanResearchTechState::InPlan);
}

#[test]
fn other_answers_have_no_research_field() {
    let mut bridge = bridge_with_city();
    let state = send(&mut bridge, EngineCommand::GetState);
    let json = serde_json::to_string(&state.response).expect("response json");
    assert!(!json.contains("humanResearch"));
    let query = send(&mut bridge, EngineCommand::GetHumanResearch);
    let json = serde_json::to_string(&query.response).expect("response json");
    assert!(json.contains("\"humanResearch\""));
    assert!(json.contains("\"queueMax\""));
}

fn bridge_of_plain_new_game() -> EngineBridge<CivEngineAdapter> {
    // A plain new game: no city is founded (criterion K2, the start the player sees before founding).
    let game = PlayableGame::new(StartGameParams {
        seed: 7,
        ..StartGameParams::default()
    })
    .expect("scenario: plain new game");
    EngineBridge::new(CivEngineAdapter::from_game(game))
}

#[test]
fn research_commands_work_on_a_plain_new_game() {
    let mut bridge = bridge_of_plain_new_game();
    let answer = send(&mut bridge, EngineCommand::GetHumanResearch);
    let research = research_of(&answer);
    assert_eq!(research.pool, 0.0);
    assert!(research
        .techs
        .iter()
        .all(|tech| tech.state != HumanResearchTechState::Researched));
    let chosen = research
        .techs
        .iter()
        .find(|tech| tech.state == HumanResearchTechState::Available)
        .expect("an available tech on a plain new game")
        .id
        .clone();

    send(
        &mut bridge,
        EngineCommand::SetResearchTarget {
            tech_id: chosen.clone(),
        },
    );
    let after = send(&mut bridge, EngineCommand::GetHumanResearch);
    assert_eq!(
        research_of(&after).target_id.as_deref(),
        Some(chosen.as_str())
    );
}

#[test]
fn research_query_works_after_founding_the_first_city_on_a_plain_game() {
    let mut game = PlayableGame::new(StartGameParams {
        seed: 7,
        ..StartGameParams::default()
    })
    .expect("scenario: plain new game");
    game.found_first_city(None).expect("first city");
    let mut bridge = EngineBridge::new(CivEngineAdapter::from_game(game));
    let answer = send(&mut bridge, EngineCommand::GetHumanResearch);
    let research = research_of(&answer);
    assert!(research.queue_max > 0);
    assert!(research
        .techs
        .iter()
        .any(|tech| tech.state == HumanResearchTechState::Available));
}
