//! R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231 (runda 6): owner of the building card -> civilization in the engine.
//!
//! The engine numbers the human player `PlayerId 1` (`HUMAN_PLAYER_ID`), and the front sends that id for the
//! card of a city and for the preview without a city. Web `civKeyForOwnerId(0)` (`HUMAN_OWNER_PRIMARY === 0`) is a
//! different numbering: there, owner 0 is the human. The vectors in `building_card_web_vectors.json` pass the civ key
//! directly, so this test checks the owner -> civ step that the vectors do not cover.

use civ_engine::domain::building_card_view::{
    building_card_rules, building_card_rules_for_state, BuildingCardQuery,
};
use civ_engine::domain::playable::{PlayableGame, StartGameParams};

const HUMAN_CIV: &str = "rzymianie";

fn game_with_human_civ() -> PlayableGame {
    PlayableGame::new_with_fixture_map(StartGameParams {
        civ_id: HUMAN_CIV.to_owned(),
        civ_name: "Rzymianie".to_owned(),
        seed: 42,
        ..StartGameParams::default()
    })
    .expect("fixture session with a Roman human")
}

fn barracks_query(owner_id: i64, has_city: bool) -> BuildingCardQuery<'static> {
    BuildingCardQuery {
        building_id: "koszary",
        display_level: 1,
        has_city,
        owner_id,
    }
}

#[test]
fn human_owner_1_gets_the_human_civ_premium_without_a_city() {
    let game = game_with_human_civ();
    let state = game.state();
    let human = state
        .players
        .iter()
        .find(|p| p.id.get() == 1)
        .expect("human player has PlayerId 1");
    assert_eq!(human.civilization, HUMAN_CIV);
    // Web vector (building_card_web_vectors.json, koszary L1, niski, normal, civ rzymianie): workCost 40.
    // The explicit call takes the session's own difficulty and pace labels (the state keeps them as the engine writes them).
    let expected = building_card_rules(
        barracks_query(1, false),
        Some(HUMAN_CIV),
        &state.params.difficulty,
        &state.params.advanced.building_cost_pace,
    )
    .expect("explicit civ rules");
    assert_eq!(expected.work_cost, 40.0);

    let preview = building_card_rules_for_state(state, barracks_query(1, false))
        .expect("preview rules for the human owner");
    assert_eq!(preview.work_cost, 40.0, "preview without a city (owner 1)");
    assert_eq!(preview, expected);

    let with_city = building_card_rules_for_state(state, barracks_query(1, true))
        .expect("rules for a city of the human owner");
    assert_eq!(with_city.work_cost, 40.0, "city of owner 1");
}

#[test]
fn owner_0_is_not_a_player_in_the_engine_and_stays_neutral() {
    // Engine numbering: owner 0 is no player, so no civ premium. The front translates the web human id 0 to
    // HUMAN_OWNER_ID before the query (entityCardRules.ts engineOwnerId, used by the cache lookup), so the engine
    // never receives 0 for the human.
    let game = game_with_human_civ();
    let rules = building_card_rules_for_state(game.state(), barracks_query(0, false))
        .expect("rules for owner 0");
    assert_eq!(
        rules.work_cost, 50.0,
        "owner 0 carries no civ premium in the engine"
    );
}
