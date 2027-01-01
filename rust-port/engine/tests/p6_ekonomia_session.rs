//! R-CLAUDE-D6-TURA-EKONOMIA-20261231: the economy tick context built from the session state
//! (`run_session_economy_tick`). The values of `advance_turn` against the web vectors are in `p6_ekonomia_tury.rs`.

use civ_engine::domain::playable::{PlayableGame, StartGameParams};
use civ_engine::domain::turn_economy_loop::run_session_economy_tick;
use serde_json::{json, Value};

/// Owner id of the primary human seat (`HUMAN_PLAYER_ID` is crate-private).
const HUMAN_SEAT_OWNER_ID: i64 = 1;

#[test]
fn economy_tick_runs_on_founded_session_and_keeps_state() {
    let game = PlayableGame::new_with_founded_start_city(StartGameParams::default())
        .expect("new game with founded start city");
    let state = game.state().clone();
    assert!(!state.cities.is_empty(), "scenario founds a city");

    let tick = run_session_economy_tick(game.state());

    assert_eq!(
        tick.cities.len(),
        state.cities.len(),
        "one City per session city"
    );
    for (before, after) in state.cities.iter().zip(&tick.cities) {
        assert_eq!(after.id, before.id.get().to_string());
        assert!(after.population.is_finite());
    }
    assert!(
        tick.outcome
            .banks
            .iter()
            .any(|bank| bank.is_human && bank.owner_id == HUMAN_SEAT_OWNER_ID),
        "human owner has a bank: {:?}",
        tick.outcome.banks
    );
    assert_eq!(
        game.state(),
        &state,
        "tick takes the state by reference only"
    );
    // A second tick over the same state gives the same outcome (determinism, on top of the purity check above).
    let again = run_session_economy_tick(game.state());
    assert_eq!(
        again.outcome, tick.outcome,
        "tick is a function of the state"
    );
    assert_eq!(
        again.cities, tick.cities,
        "tick cities are a function of the state"
    );
}

#[test]
fn economy_tick_runs_on_session_without_cities() {
    let game = PlayableGame::new(StartGameParams::default()).expect("new game");
    let tick = run_session_economy_tick(game.state());
    assert!(tick.cities.is_empty());
    assert!(tick.extras.is_empty());
}

#[test]
fn saved_and_restored_session_takes_the_same_next_turn() {
    let mut continued = PlayableGame::new_with_founded_start_city(StartGameParams::default())
        .expect("new game with founded start city");
    let json = continued.save_json().expect("save session");
    let (mut restored, _report) = PlayableGame::load_json(&json).expect("load session");

    continued.advance_turn().expect("turn without save");
    restored.advance_turn().expect("turn after restore");
    assert_eq!(
        restored.state(),
        continued.state(),
        "a turn after a save and load gives the same state as a turn without the save"
    );
}

/// Zapis sprzed D6-105 (commit 1e1dcfc23f, `PlayableGame::new_with_fixture_map(StartGameParams::default())`, `save_json`).
/// It has no `economy` with the Handel split (default fields are skipped on write).
const SAVE_SPRZED_D6_105: &str = include_str!("p6_ekonomia_vectors/save-sprzed-d6-105.json");

/// Podzial Handlu w postaci zapisu (`PlayablePodzialHandlu`, klucze camelCase jak web `CityPodzialHandlu`).
fn podzial(pieniadz: f64, nauka: f64, luksus: f64) -> Value {
    json!({"procentPieniadz": pieniadz, "procentNauka": nauka, "procentLuksus": luksus})
}

/// Zapis sprzed zmiany z podzialem wpisanym do `economy` (sciezka `playable.state`).
fn save_with_economy(economy: Value) -> String {
    let mut doc: Value = serde_json::from_str(SAVE_SPRZED_D6_105).expect("old save is json");
    doc["playable"]["state"]["economy"] = economy;
    doc.to_string()
}

fn tick_outcome(text: &str) -> civ_engine::domain::turn_economy_wire::GameEconomyTickOutcome {
    let (game, _) = PlayableGame::load_json(text).expect("load");
    run_session_economy_tick(game.state()).outcome
}

#[test]
fn old_save_without_podzial_fields_loads_with_defaults_and_saves_byte_for_byte() {
    let (game, _) = PlayableGame::load_json(SAVE_SPRZED_D6_105).expect("old save loads");
    assert!(game.state().economy.owner_default_podzial_handlu.is_empty());
    assert!(game.state().economy.city_podzial_handlu.is_empty());
    assert_eq!(
        game.save_json().expect("save"),
        SAVE_SPRZED_D6_105,
        "old save is written back byte for byte"
    );
}

#[test]
fn podzial_in_the_save_reaches_the_tick_through_load_json() {
    let base = tick_outcome(SAVE_SPRZED_D6_105);
    let owner_y = tick_outcome(&save_with_economy(
        json!({"ownerDefaultPodzialHandlu": {"1": podzial(10.0, 20.0, 70.0)}}),
    ));
    assert_ne!(
        owner_y, base,
        "the empire split from the save changes the tick"
    );

    let text =
        save_with_economy(json!({"ownerDefaultPodzialHandlu": {"1": podzial(10.0, 20.0, 70.0)}}));
    let (loaded, _) = PlayableGame::load_json(&text).expect("load");
    let (again, _) = PlayableGame::load_json(&loaded.save_json().expect("save")).expect("reload");
    assert_eq!(
        again.state(),
        loaded.state(),
        "the split survives save and load"
    );
}

#[test]
fn city_override_in_the_save_beats_the_empire_split_and_flag_off_ignores_it() {
    let base = tick_outcome(SAVE_SPRZED_D6_105);
    let owner_y = tick_outcome(&save_with_economy(
        json!({"ownerDefaultPodzialHandlu": {"1": podzial(10.0, 20.0, 70.0)}}),
    ));
    let city_on = tick_outcome(&save_with_economy(json!({
        "cityPodzialHandlu": {"1": {"override": true, "podzial": podzial(10.0, 20.0, 70.0)}}
    })));
    assert_eq!(
        city_on, owner_y,
        "override Y on the city gives the tick of empire split Y"
    );
    assert_ne!(city_on, base);

    let city_off = tick_outcome(&save_with_economy(json!({
        "cityPodzialHandlu": {"1": {"override": false, "podzial": podzial(10.0, 20.0, 70.0)}}
    })));
    assert_eq!(
        city_off, base,
        "override switched off ignores the local split"
    );
}

#[test]
fn city_override_without_split_uses_the_default_not_the_empire_split() {
    // Web `ensureCityPodzialDefaults` (cities.ts:709-710): override bez podzialu = DEFAULT_PODZIAL_HANDLU.
    let base = tick_outcome(SAVE_SPRZED_D6_105);
    let owner_y = tick_outcome(&save_with_economy(
        json!({"ownerDefaultPodzialHandlu": {"1": podzial(10.0, 20.0, 70.0)}}),
    ));
    let city_bare = tick_outcome(&save_with_economy(json!({
        "ownerDefaultPodzialHandlu": {"1": podzial(10.0, 20.0, 70.0)},
        "cityPodzialHandlu": {"1": {"override": true}}
    })));
    assert_ne!(owner_y, base);
    assert_eq!(
        city_bare, base,
        "override without split is the web default, not the empire split"
    );
}
