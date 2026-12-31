//! R-CLAUDE-D4-AI-TECHY-EPOKI-STARTU-20261231: every AI owner (rivals and city-states included) starts a later
//! epoch with the technologies of the earlier epochs, as the web does (pin `07d2fbd72`, `setupAiOwnerEpoch`
//! `gra/src/main.ts:2582-2586`, which calls `grantTechEpokWczesniejszych` `gra/src/game/research.ts:596`).
//! Expected sets: `p6_d4_ai_start_techs_vectors/web-start-techs.json`, generated from the pinned tech table by
//! `gen_web_start_techs.py`. Owners founded by the first city (rivals, city-states) are covered by the founding
//! path in `playable/first_city.rs`.

use std::collections::BTreeSet;

use civ_engine::domain::player_research::starting_researched_techs;
use civ_engine::{PlayableGame, StartGameParams};
use serde_json::Value;

const VECTORS: &str = include_str!("p6_d4_ai_start_techs_vectors/web-start-techs.json");

fn web_epoch(epoch_id: &str) -> BTreeSet<String> {
    let doc: Value = serde_json::from_str(VECTORS).expect("web-start-techs.json parses");
    assert_eq!(
        doc["_pin"].as_str(),
        Some("07d2fbd72f758705f8e1d59cc4968027ffbafe75"),
        "vectors come from the pinned web"
    );
    doc["epochs"][epoch_id]
        .as_array()
        .unwrap_or_else(|| panic!("epoch {epoch_id} in vectors"))
        .iter()
        .map(|v| v.as_str().expect("tech id").to_owned())
        .collect()
}

fn game(epoch_id: &str, seed: u32) -> PlayableGame {
    PlayableGame::new(StartGameParams {
        seed,
        epoch: epoch_id.to_owned(),
        epoch_id: epoch_id.to_owned(),
        ..StartGameParams::default()
    })
    .expect("sesja")
}

/// Researched set of an owner in the state (empty when the owner has no entry).
fn researched(game: &PlayableGame, owner: u64) -> BTreeSet<String> {
    game.state()
        .stores
        .researched_techs_by_owner
        .get(&owner)
        .cloned()
        .unwrap_or_default()
}

/// Every AI owner of the start registry must hold exactly the web set of the start epoch.
fn assert_all_ai_owners_match_web(game: &PlayableGame, epoch_id: &str, ctx: &str) {
    let expected = web_epoch(epoch_id);
    let plan = game.state().start_plan.as_ref().expect("plan startu");
    assert!(!plan.ai_owners.is_empty(), "{ctx}: sesja ma AI");
    for entry in &plan.ai_owners {
        assert_eq!(
            researched(game, entry.owner_id.get()),
            expected,
            "{ctx}: AI {} ({}) researched set",
            entry.owner_id.get(),
            entry.civ_id
        );
    }
}

#[test]
fn engine_start_techs_equal_web_grant_for_every_epoch() {
    for (epoch_id, expected_len) in [("kamien", 0_usize), ("braz", 12), ("zelazo", 24)] {
        let got = starting_researched_techs(epoch_id).expect("start techs");
        assert_eq!(got, web_epoch(epoch_id), "epoka {epoch_id}");
        assert_eq!(got.len(), expected_len, "epoch {epoch_id} count");
    }
}

#[test]
fn ai_owners_get_web_start_techs_in_braz_and_zelazo() {
    for epoch_id in ["braz", "zelazo"] {
        let game = game(epoch_id, 11);
        assert_all_ai_owners_match_web(&game, epoch_id, &format!("start {epoch_id}"));
        // The human gets the same techs (cross-check with the existing human path).
        assert_eq!(
            researched(&game, 1),
            web_epoch(epoch_id),
            "start {epoch_id}: human"
        );
    }
}

#[test]
fn kamien_start_gives_ai_no_techs() {
    let game = game("kamien", 11);
    let plan = game.state().start_plan.as_ref().expect("plan startu");
    assert!(!plan.ai_owners.is_empty(), "sesja ma AI");
    for entry in &plan.ai_owners {
        assert!(
            researched(&game, entry.owner_id.get()).is_empty(),
            "kamien: AI {} without techs",
            entry.owner_id.get()
        );
    }
    assert!(
        !game
            .state()
            .stores
            .researched_techs_by_owner
            .keys()
            .any(|owner| *owner != 1),
        "kamien: no AI entries in the store"
    );
}

#[test]
fn rivals_founded_with_first_city_get_web_start_techs() {
    for epoch_id in ["braz", "zelazo"] {
        let mut game = game(epoch_id, 11);
        let before = game
            .state()
            .start_plan
            .as_ref()
            .expect("plan startu")
            .ai_owners
            .len();
        game.found_first_city(None).expect("first city");
        let after = game
            .state()
            .start_plan
            .as_ref()
            .expect("plan startu")
            .ai_owners
            .len();
        assert!(
            after > before,
            "{epoch_id}: founding the city adds AI owners (rivals / city-states)"
        );
        assert_all_ai_owners_match_web(&game, epoch_id, &format!("after first city {epoch_id}"));
    }
}

#[test]
fn ai_start_techs_survive_save_round_trip() {
    let mut game = game("zelazo", 11);
    game.found_first_city(None).expect("first city");
    let json = game.save_json().expect("save");
    let (loaded, _report) = PlayableGame::load_json(&json).expect("wczytanie");
    let plan = loaded.state().start_plan.as_ref().expect("plan startu");
    let expected = web_epoch("zelazo");
    for entry in &plan.ai_owners {
        assert_eq!(
            researched(&loaded, entry.owner_id.get()),
            expected,
            "AI {} after load",
            entry.owner_id.get()
        );
    }
    assert_eq!(
        loaded.state().stores.researched_techs_by_owner,
        game.state().stores.researched_techs_by_owner,
        "research store unchanged after round-trip"
    );
}
