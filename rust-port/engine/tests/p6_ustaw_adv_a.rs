//! R-CLAUDE-D6-USTAW-ADV-A-20261223: `victoryMode`, `cityStateDifficultyOverride = 'off'`, the `rivals`
//! alias and save/load of these settings. Web pin `07d2fbd72`: `gra/src/main.ts:43479` (victoryMode),
//! `:44436-44442` (off and rivals), `gra/src/game/victory.ts:61-70` (victory mode predicates).

use civ_engine::domain::playable::{default_city_states_count, PlayableAdvancedParams};
use civ_engine::domain::victory::VictoryKind;
use civ_engine::{PlayableGame, StartGameParams};
use serde_json::{json, Value};

fn params_with(epoch_id: &str, advanced: PlayableAdvancedParams) -> StartGameParams {
    StartGameParams {
        epoch_id: epoch_id.to_owned(),
        advanced,
        ..StartGameParams::default()
    }
}

fn advanced_victory(mode: &str) -> PlayableAdvancedParams {
    PlayableAdvancedParams {
        victory_mode: mode.to_owned(),
        ..PlayableAdvancedParams::default()
    }
}

fn advanced_off() -> PlayableAdvancedParams {
    PlayableAdvancedParams {
        city_state_difficulty_override: Some("off".to_owned()),
        ..PlayableAdvancedParams::default()
    }
}

/// Victory kind after one turn in the Iron epoch (the default mode ends the game with dominance there).
fn koniec_po_turze(mode: &str) -> Option<VictoryKind> {
    let mut game =
        PlayableGame::new_with_founded_start_city(params_with("zelazo", advanced_victory(mode)))
            .expect("new game");
    game.advance_turn().expect("end turn");
    game.state().koniec_gry.map(|result| result.rodzaj)
}

#[test]
fn victory_mode_moc_does_not_end_game_with_dominance() {
    assert_eq!(koniec_po_turze("moc"), None);
}

#[test]
fn victory_mode_dominacja_ends_game_with_dominance() {
    assert_eq!(koniec_po_turze("dominacja"), Some(VictoryKind::Dominacja));
}

#[test]
fn victory_mode_moc_i_dominacja_ends_game_with_dominance() {
    assert_eq!(
        koniec_po_turze("moc_i_dominacja"),
        Some(VictoryKind::Dominacja)
    );
}

/// The web never hands an unknown `victoryMode` to the predicates (victory.ts:61-70): `migrateAdvanced`
/// (newGameFlow.ts:349-390) and the wizard (newGameFlow.ts:1750) yield only the three modes, and the default
/// is `moc_i_dominacja`. So an unknown value behaves as the default: dominance is granted.
#[test]
fn unknown_victory_mode_falls_back_to_default_like_web_sanitizer() {
    assert_eq!(koniec_po_turze("nieznany"), Some(VictoryKind::Dominacja));
}

/// Web `victoryMode: null` gives `_menuAdvanced?.victoryMode ?? 'moc_i_dominacja'` (main.ts:43479): the game
/// starts and the default mode applies, so a null in the wizard JSON must not be a deserialization error.
#[test]
fn null_victory_mode_in_new_game_uses_default_like_web() {
    let params: StartGameParams = serde_json::from_value(json!({
        "epochId": "zelazo",
        "advanced": {"victoryMode": null}
    }))
    .expect("null victoryMode must deserialize");
    let mut game = PlayableGame::new_with_founded_start_city(params).expect("new game");
    assert_eq!(game.state().params.advanced.victory_mode, "moc_i_dominacja");
    game.advance_turn().expect("end turn");
    assert_eq!(
        game.state().koniec_gry.map(|result| result.rodzaj),
        Some(VictoryKind::Dominacja)
    );
}

#[test]
fn default_victory_mode_is_moc_i_dominacja_like_web() {
    assert_eq!(
        PlayableAdvancedParams::default().victory_mode,
        "moc_i_dominacja"
    );
}

/// Number of cities owned by city-state owners of the start plan (web `isCityStateOwner`, main.ts:8310).
fn city_state_cities(game: &PlayableGame) -> usize {
    let Some(plan) = game.state().start_plan.as_ref() else {
        return 0;
    };
    game.state()
        .cities
        .iter()
        .filter(|city| {
            plan.simplified_diplomacy_owners.contains(&city.owner_id)
                || plan.typ_city_copy_owners.contains(&city.owner_id)
        })
        .count()
}

#[test]
fn off_sets_city_states_count_to_zero_in_session_state() {
    let game = PlayableGame::new(params_with("kamien", advanced_off())).expect("new game");
    assert_eq!(game.state().params.city_states_count, 0);
}

#[test]
fn off_places_no_city_states_on_map() {
    let mut game = PlayableGame::new(params_with("kamien", advanced_off())).expect("new game");
    game.found_first_city(None).expect("found first city");
    assert_eq!(city_state_cities(&game), 0);
}

/// Control: without `off` the same parameters place city states, so the test above measures `off`
/// and not a generator that never creates them.
#[test]
fn without_off_city_states_are_placed_on_map() {
    let mut game = PlayableGame::new(params_with("kamien", PlayableAdvancedParams::default()))
        .expect("new game");
    game.found_first_city(None).expect("found first city");
    assert!(city_state_cities(&game) > 0);
}

fn city_states_after_new(value: Value) -> u16 {
    let params: StartGameParams = serde_json::from_value(value).expect("wizard params");
    PlayableGame::new(params)
        .expect("new game")
        .state()
        .params
        .city_states_count
}

#[test]
fn rivals_replaces_missing_city_states_count() {
    assert_eq!(
        city_states_after_new(json!({"epochId": "kamien", "rivals": 4})),
        4
    );
}

#[test]
fn city_states_count_takes_precedence_over_rivals() {
    let value = json!({"epochId": "kamien", "cityStatesCount": 3, "rivals": 5});
    assert_eq!(city_states_after_new(value), 3);
}

/// Web `cityStatesCount || parseInt(rivals) || default` (main.ts:44440): zero is falsy, so it falls through.
#[test]
fn zero_city_states_count_falls_through_to_rivals_like_web() {
    let value = json!({"epochId": "kamien", "cityStatesCount": 0, "rivals": 4});
    assert_eq!(city_states_after_new(value), 4);
}

#[test]
fn without_either_field_default_depends_on_map_size() {
    let value = json!({"epochId": "kamien", "mapSize": "Mały"});
    assert_eq!(
        city_states_after_new(value),
        default_city_states_count("Mały")
    );
}

#[test]
fn off_takes_precedence_over_rivals() {
    let value = json!({
        "epochId": "kamien",
        "rivals": 4,
        "advanced": {"cityStateDifficultyOverride": "off"}
    });
    assert_eq!(city_states_after_new(value), 0);
}

/// Web `_menuRivals = _menuCityStates` (main.ts:44441): the `rivals` alias carries the resolved count, so it is
/// 0 under `off` and equal to the placed count otherwise.
#[test]
fn rivals_alias_carries_resolved_count_like_web() {
    let off: StartGameParams = serde_json::from_value(json!({
        "epochId": "kamien",
        "rivals": 4,
        "advanced": {"cityStateDifficultyOverride": "off"}
    }))
    .expect("params");
    let game = PlayableGame::new(off).expect("new game");
    assert_eq!(game.state().params.rivals, 0);

    let plain: StartGameParams =
        serde_json::from_value(json!({"epochId": "kamien", "rivals": 4})).expect("params");
    let game = PlayableGame::new(plain).expect("new game");
    assert_eq!(game.state().params.rivals, 4);
}

/// The `rivals` > 32 check (web-range guard) still sees the raw wizard value, not the resolved alias.
#[test]
fn rivals_above_32_is_rejected_before_resolution() {
    let params: StartGameParams =
        serde_json::from_value(json!({"epochId": "kamien", "rivals": 40})).expect("params");
    assert!(PlayableGame::new(params).is_err());
}

/// Replaces (`Some`, with the given JSON value, e.g. a string or `null`) or removes (`None`) every `victoryMode`
/// key in a save tree; returns the number of hits.
fn rewrite_victory_mode(value: &mut Value, replacement: &Option<Value>) -> usize {
    match value {
        Value::Object(map) => {
            let mut hits = 0;
            if map.contains_key("victoryMode") {
                hits += 1;
                match replacement {
                    Some(mode) => {
                        map.insert("victoryMode".to_owned(), mode.clone());
                    }
                    None => {
                        map.remove("victoryMode");
                    }
                }
            }
            for child in map.values_mut() {
                hits += rewrite_victory_mode(child, replacement);
            }
            hits
        }
        Value::Array(items) => items
            .iter_mut()
            .map(|item| rewrite_victory_mode(item, replacement))
            .sum(),
        _ => 0,
    }
}

#[test]
fn victory_mode_off_and_pace_survive_save_and_load() {
    let advanced = PlayableAdvancedParams {
        victory_mode: "dominacja".to_owned(),
        city_state_difficulty_override: Some("off".to_owned()),
        building_cost_pace: "wysoki".to_owned(),
        ..PlayableAdvancedParams::default()
    };
    let game = PlayableGame::new_with_founded_start_city(params_with("zelazo", advanced))
        .expect("new game");
    let text = game.save_json().expect("save");
    let (mut loaded, _) = PlayableGame::load_json(&text).expect("load");
    {
        let params = &loaded.state().params;
        assert_eq!(params.advanced.victory_mode, "dominacja");
        assert_eq!(params.advanced.building_cost_pace, "wysoki");
        assert_eq!(params.city_states_count, 0);
    }
    loaded.advance_turn().expect("end turn");
    assert_eq!(
        loaded.state().koniec_gry.map(|result| result.rodzaj),
        Some(VictoryKind::Dominacja)
    );
}

#[test]
fn save_without_victory_mode_loads_with_default_mode_like_web() {
    let game = PlayableGame::new_with_founded_start_city(params_with(
        "zelazo",
        PlayableAdvancedParams::default(),
    ))
    .expect("new game");
    let mut value: Value = serde_json::from_str(&game.save_json().expect("save")).expect("json");
    assert_eq!(rewrite_victory_mode(&mut value, &None), 1);
    let (mut loaded, _) = PlayableGame::load_json(&value.to_string()).expect("load");
    assert_eq!(
        loaded.state().params.advanced.victory_mode,
        "moc_i_dominacja"
    );
    loaded.advance_turn().expect("end turn");
    assert_eq!(
        loaded.state().koniec_gry.map(|result| result.rodzaj),
        Some(VictoryKind::Dominacja)
    );
}

/// A save carrying an unknown `victoryMode` loads and behaves like the web default (dominance is granted),
/// the same as the new-game sanitizer; the loaded state keeps the raw string, the decision sanitizes it.
#[test]
fn save_with_unknown_victory_mode_still_grants_default_dominance() {
    let game = PlayableGame::new_with_founded_start_city(params_with(
        "zelazo",
        PlayableAdvancedParams::default(),
    ))
    .expect("new game");
    let mut value: Value = serde_json::from_str(&game.save_json().expect("save")).expect("json");
    assert_eq!(
        rewrite_victory_mode(&mut value, &Some(json!("nieznany"))),
        1
    );
    let (mut loaded, _) = PlayableGame::load_json(&value.to_string()).expect("load");
    loaded.advance_turn().expect("end turn");
    assert_eq!(
        loaded.state().koniec_gry.map(|result| result.rodzaj),
        Some(VictoryKind::Dominacja)
    );
}

/// A save with `"victoryMode": null` loads (web `??` gives the default mode) and grants default dominance.
#[test]
fn save_with_null_victory_mode_loads_with_default_mode_like_web() {
    let game = PlayableGame::new_with_founded_start_city(params_with(
        "zelazo",
        PlayableAdvancedParams::default(),
    ))
    .expect("new game");
    let mut value: Value = serde_json::from_str(&game.save_json().expect("save")).expect("json");
    assert_eq!(rewrite_victory_mode(&mut value, &Some(Value::Null)), 1);
    let (mut loaded, _) =
        PlayableGame::load_json(&value.to_string()).expect("null victoryMode must not break load");
    assert_eq!(
        loaded.state().params.advanced.victory_mode,
        "moc_i_dominacja"
    );
    loaded.advance_turn().expect("end turn");
    assert_eq!(
        loaded.state().koniec_gry.map(|result| result.rodzaj),
        Some(VictoryKind::Dominacja)
    );
}
