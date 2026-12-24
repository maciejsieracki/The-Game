//! R-CLAUDE-D6-USTAW-ADV-A-20261223: `victoryMode`, `cityStateDifficultyOverride = 'off'`, the `rivals`
//! alias and save/load of these settings. Web pin `07d2fbd72`: `gra/src/main.ts:43479` (victoryMode),
//! `:44436-44442` (off and rivals), `gra/src/game/victory.ts:61-70` (victory mode predicates), and
//! `gra/src/ui/newGameFlow.ts:378-390` (`migrateAdvanced`: victoryMode and pace sanitizer).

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

/// Web has no upper guard for the counts: `clampMiastaPanstwaCount` keeps them at most 9 (newGameMapDefaults.ts:528,
/// 539-545), for `rivals` (main.ts:44440) and for `cityStatesCount` alike.
#[test]
fn counts_above_max_are_clamped_to_nine_like_web() {
    assert_eq!(
        city_states_after_new(json!({"epochId": "kamien", "rivals": 40})),
        9
    );
    assert_eq!(
        city_states_after_new(json!({"epochId": "kamien", "cityStatesCount": 40})),
        9
    );
}

/// Web `cityStatesCount` is truthy for any non-zero number, then `clampMiastaPanstwaCount` floors it and keeps it in
/// 1..=9 (main.ts:44438). Red on f75a6817: a negative or fractional count fails deserialization.
#[test]
fn city_states_count_below_one_or_fractional_is_clamped_like_web() {
    assert_eq!(
        city_states_after_new(json!({"epochId": "kamien", "cityStatesCount": -1})),
        1
    );
    assert_eq!(
        city_states_after_new(json!({"epochId": "kamien", "cityStatesCount": 4.5})),
        4
    );
}

/// Web `parseInt(String(rivals), 10)` (main.ts:44440): a leading `-` gives a truthy negative count that clamps to 1,
/// and a leading `+` is accepted. Red on f75a6817: both strings give the default count there.
#[test]
fn rivals_string_with_sign_is_read_like_parse_int() {
    assert_eq!(
        city_states_after_new(json!({"epochId": "kamien", "rivals": "-4"})),
        1
    );
    assert_eq!(
        city_states_after_new(json!({"epochId": "kamien", "rivals": "+4"})),
        4
    );
}

/// Web `parseInt(String(rivals))` on a JSON number: a negative number clamps to 1 and a fraction is truncated.
/// Red on f75a6817: `-1` fails deserialization there.
#[test]
fn rivals_negative_and_fractional_numbers_are_clamped_like_web() {
    assert_eq!(
        city_states_after_new(json!({"epochId": "kamien", "rivals": -1})),
        1
    );
    assert_eq!(
        city_states_after_new(json!({"epochId": "kamien", "rivals": 4.5})),
        4
    );
}

/// Web `cityStatesCount || ...` (main.ts:44438): `false` and `""` are falsy and fall through to `rivals`.
#[test]
fn falsy_city_states_count_falls_through_to_rivals_like_web() {
    assert_eq!(
        city_states_after_new(json!({"epochId": "kamien", "cityStatesCount": false, "rivals": 4})),
        4
    );
    assert_eq!(
        city_states_after_new(json!({"epochId": "kamien", "cityStatesCount": "", "rivals": 4})),
        4
    );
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

/// Web `cityStatesCount || parseInt(String(rivals)) || default` (main.ts:44440): `null` is a missing count, so it
/// falls through to `rivals` and then to the map-size default. Red on 3be3ce72: `null` fails deserialization.
#[test]
fn null_city_states_count_falls_through_like_missing() {
    assert_eq!(
        city_states_after_new(json!({"epochId": "kamien", "cityStatesCount": null, "rivals": 4})),
        4
    );
    assert_eq!(
        city_states_after_new(json!({"epochId": "kamien", "cityStatesCount": null})),
        city_states_after_new(json!({"epochId": "kamien"}))
    );
}

#[test]
fn null_rivals_is_missing_like_web() {
    assert_eq!(
        city_states_after_new(json!({"epochId": "kamien", "rivals": null})),
        city_states_after_new(json!({"epochId": "kamien"}))
    );
}

/// Web `parseInt(String(rivals))` (main.ts:44440): a numeric string is read by its leading digits.
#[test]
fn rivals_numeric_string_is_read_like_parse_int() {
    assert_eq!(
        city_states_after_new(json!({"epochId": "kamien", "rivals": "4"})),
        4
    );
}

/// A non-numeric string gives `parseInt` NaN, which is falsy in web: the count is missing.
#[test]
fn rivals_non_numeric_string_is_missing_like_web() {
    assert_eq!(
        city_states_after_new(json!({"epochId": "kamien", "rivals": "abc"})),
        city_states_after_new(json!({"epochId": "kamien"}))
    );
}

/// Web `migrateAdvanced` (newGameFlow.ts:378-390) sanitizes any `victoryMode` that is not a string of the
/// three web modes to the default, so a non-string value must not break the new game.
#[test]
fn non_string_victory_mode_uses_default_like_web() {
    let params: StartGameParams = serde_json::from_value(json!({
        "epochId": "zelazo",
        "advanced": {"victoryMode": 5}
    }))
    .expect("non-string victoryMode must deserialize");
    let mut game = PlayableGame::new_with_founded_start_city(params).expect("new game");
    assert_eq!(game.state().params.advanced.victory_mode, "moc_i_dominacja");
    game.advance_turn().expect("end turn");
    assert_eq!(
        game.state().koniec_gry.map(|result| result.rodzaj),
        Some(VictoryKind::Dominacja)
    );
}

/// Web `params.advanced ? { ...params.advanced } : undefined` (main.ts:44503): `null` means no advanced options.
#[test]
fn null_advanced_uses_defaults_like_web() {
    let params: StartGameParams = serde_json::from_value(json!({
        "epochId": "zelazo",
        "advanced": null
    }))
    .expect("null advanced must deserialize");
    assert_eq!(params.advanced, PlayableAdvancedParams::default());
}

/// Web `migrateAdvanced` (newGameFlow.ts:378-390): a pace that is not a web value for its field is reset to the
/// wizard default `normalny` (`DEFAULT_ADVANCED`, newGameFlow.ts:257-272). Covers `null`, a non-string and a
/// missing key. Red on f75a6817 for the non-string cases (deserialization error or raw value kept).
#[test]
fn null_or_non_string_pace_uses_wizard_default_like_migrate_advanced() {
    let params: StartGameParams = serde_json::from_value(json!({
        "epochId": "zelazo",
        "advanced": {
            "buildingCostPace": null,
            "kosztJednostekPace": 7,
            "wzrostLudnosciPace": null,
            "ruchSwiataPace": true
        }
    }))
    .expect("null or non-string pace must deserialize");
    assert_eq!(params.advanced.building_cost_pace, "normalny");
    assert_eq!(params.advanced.unit_cost_pace, "normalny");
    assert_eq!(params.advanced.population_growth_pace, "normalny");
    assert_eq!(params.advanced.world_movement_pace, "normalny");

    let missing: StartGameParams = serde_json::from_value(json!({
        "epochId": "zelazo",
        "advanced": {"victoryMode": "dominacja"}
    }))
    .expect("advanced without pace keys must deserialize");
    assert_eq!(missing.advanced.building_cost_pace, "normalny");
    assert_eq!(missing.advanced.world_movement_pace, "normalny");
}

/// Web `migrateAdvanced` (newGameFlow.ts:378-390) keeps only web values, so an unknown string such as `szybki`
/// or a value of another pace field (`wolny` for building cost) is reset to `normalny`. Red on f75a6817: the raw
/// string is kept there, and the cost formulas would read it.
#[test]
fn unknown_pace_is_reset_to_wizard_default_like_migrate_advanced() {
    let params: StartGameParams = serde_json::from_value(json!({
        "epochId": "zelazo",
        "advanced": {"ruchSwiataPace": "szybki", "buildingCostPace": "wolny"}
    }))
    .expect("unknown pace must deserialize");
    let game = PlayableGame::new(params).expect("new game");
    assert_eq!(game.state().params.advanced.world_movement_pace, "normalny");
    assert_eq!(game.state().params.advanced.building_cost_pace, "normalny");
}

/// A game created with null pace values keeps the wizard default through save and load (K5).
#[test]
fn null_pace_game_saves_and_loads_with_default_pace() {
    let params: StartGameParams = serde_json::from_value(json!({
        "epochId": "zelazo",
        "advanced": {"buildingCostPace": null, "wzrostLudnosciPace": null}
    }))
    .expect("null pace must deserialize");
    let game = PlayableGame::new(params).expect("new game");
    let (loaded, _) =
        PlayableGame::load_json(&game.save_json().expect("save")).expect("load after save");
    assert_eq!(
        loaded.state().params.advanced.building_cost_pace,
        "normalny"
    );
    assert_eq!(
        loaded.state().params.advanced.population_growth_pace,
        "normalny"
    );
}
