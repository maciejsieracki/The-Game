//! R-CLAUDE-USTAW-TRUDNOSC-A: `StartGameParams.difficulty` (web `_menuDifficulty`) trafia do kontekstow wojny
//! i religii zamiast twardego `Normal`.
//!
//! Zrodlo logiki: pin 07d2fbd72, `main.ts:2753` (`loadReligionParams(data.societyParams, _menuDifficulty)` w
//! `computeObjectivePower`) oraz `_menuDifficulty` jako trudnosc strumieni wiarygodnosci. Wartosci progu
//! dominacji religii z `society-params.json` (`religia_prog_dominacji`): easy 38 / normal 50 / hard 62 (%).

use civ_engine::domain::brake_power::Component;
use civ_engine::domain::order_effects_culture::{civ_religion_for_key, load_religion_params};
use civ_engine::domain::playable::{PlayableGame, PlayableState, StartGameParams};
use civ_engine::domain::turn_war_inputs::{
    build_war_inputs, dipl_steps_inputs, game_difficulty_of, power_raw_for_owner, WarInputsError,
};
use civ_engine::domain::types::Difficulty;
use civ_engine::domain::{CityId, PlayableCity, PlayerId, PositionDto};

fn state_with_ai(label: &str) -> PlayableState {
    let mut game = PlayableGame::new(StartGameParams {
        seed: 11,
        difficulty: label.to_owned(),
        ..StartGameParams::default()
    })
    .expect("scenario");
    // Wlasciciel moze juz byc AI z planu startu (SESJA-AI-C-A: `players` z `start_plan.ai_owners`).
    let _ = game.add_player(2, "AI".to_owned());
    let mut state = game.state().clone();
    state.cities.push(PlayableCity {
        id: CityId::new(900),
        owner_id: PlayerId::new(2),
        name: "AI-city".to_owned(),
        position: PositionDto::new(5, 5),
        is_capital: true,
        population: 1,
        culture: 0,
    });
    state
        .players
        .iter_mut()
        .find(|p| p.id.get() == 2)
        .unwrap()
        .civilization = "Grecy".to_owned();
    state
}

fn unity(state: &PlayableState) -> f64 {
    match power_raw_for_owner(state, 2, 1.0)
        .expect("ai")
        .miasta_jednosc_religii
    {
        Component::Provided(v) => v,
        other => panic!("oczekiwano Provided, jest {other:?}"),
    }
}

fn own_religion() -> String {
    let civs: serde_json::Value =
        serde_json::from_str(civ_engine::data::civilizations::CIVS_JSON).expect("civs");
    let society: serde_json::Value =
        serde_json::from_str(civ_engine::data::derived::SOCIETY_PARAMS_JSON).expect("society");
    civ_religion_for_key(Some("Grecy"), Some(&society), Some(&civs)).expect("religia Grecy")
}

#[test]
fn label_mapping_matches_web() {
    for (label, want) in [
        ("Łatwy", Difficulty::Easy),
        ("Normalny", Difficulty::Normal),
        ("Trudny", Difficulty::Hard),
    ] {
        assert_eq!(
            game_difficulty_of(&state_with_ai(label)),
            Ok(want),
            "{label}"
        );
    }
}

#[test]
fn unknown_label_is_an_error_not_normal() {
    let state = state_with_ai("Koszmar");
    assert_eq!(
        game_difficulty_of(&state),
        Err(WarInputsError::UnknownDifficulty("Koszmar".to_owned()))
    );
    assert!(dipl_steps_inputs(&state).is_err());
    assert!(build_war_inputs(&state, &state.war).is_err());
}

#[test]
fn religion_threshold_params_differ_per_difficulty() {
    // Zalozenie testu = wartosci z danych (nie literaly w kodzie produkcyjnym).
    let society: serde_json::Value =
        serde_json::from_str(civ_engine::data::derived::SOCIETY_PARAMS_JSON).expect("society");
    let prog = |d| load_religion_params(Some(&society), d).prog_dominacji_pct;
    assert_eq!(prog(Difficulty::Easy), 38.0);
    assert_eq!(prog(Difficulty::Normal), 50.0);
    assert_eq!(prog(Difficulty::Hard), 62.0);
}

#[test]
fn religion_unity_in_war_inputs_follows_difficulty() {
    let own = own_religion();
    // 55% wlasnej religii: dominuje przy progu 38 i 50, nie przy 62.
    // 45% (reszta rozbita na dwie obce, wlasna = lider): dominuje tylko przy progu 38.
    for (pct, easy, normal, hard) in [(55u32, 1.0, 1.0, 0.0), (45, 1.0, 0.0, 0.0)] {
        for (label, want) in [("Łatwy", easy), ("Normalny", normal), ("Trudny", hard)] {
            let mut state = state_with_ai(label);
            state.stores.religion_by_city.insert(
                900,
                [
                    (own.clone(), pct),
                    ("ObcaA".to_owned(), (100 - pct) / 2),
                    ("ObcaB".to_owned(), 100 - pct - (100 - pct) / 2),
                ]
                .into(),
            );
            assert_eq!(unity(&state), want, "{label} przy {pct}%");
        }
    }
}

#[test]
fn dipl_steps_inputs_carries_game_difficulty() {
    for (label, want) in [
        ("Łatwy", Difficulty::Easy),
        ("Normalny", Difficulty::Normal),
        ("Trudny", Difficulty::Hard),
    ] {
        let inputs = dipl_steps_inputs(&state_with_ai(label)).expect("dipl");
        assert_eq!(inputs.difficulty, want, "{label}");
    }
}

#[test]
fn default_params_keep_normal_behaviour() {
    let state = state_with_ai(&StartGameParams::default().difficulty);
    assert_eq!(game_difficulty_of(&state), Ok(Difficulty::Normal));
    assert_eq!(
        dipl_steps_inputs(&state).unwrap().difficulty,
        Difficulty::Normal
    );
}
