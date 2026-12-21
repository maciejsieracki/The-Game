//! R-CLAUDE-PM-DISPLAYNAME-A-20261221: display labels of city-states and AI owners in the session state.
//!
//! Web (pin `07d2fbd72`, `gra/src`): `ownerDiploLabel` (`main.ts:10500-10538`) =
//! `resolveOwnerBaseName` (`game/display-names.ts:262-296`) -> `sanitizeOwnerDisplayBase` (`:301`) ->
//! `formatOwnerDiploLabel` (`:198`) -> `formatEntityDisplayName` (`:17`). For a city-state the label is
//! `"<city> · <civilization> · miasto-państwo"` (`"<civilization> · miasto-państwo"` when the city name
//! equals the civilization name or is missing); a full civilization (cluster capital) is just its name.
//! The expected strings below are computed by hand from the web rule and `civs.json`, not by the port code.

use civ_engine::data::civilizations::parse_civs;
use civ_engine::domain::playable::{PlayableGame, StartGameParams};
use civ_engine::domain::PlayerId;
use serde_json::Value;

const HUMAN: PlayerId = PlayerId::new(1);
const SEP: &str = " · ";
const CITY_STATE: &str = "miasto-państwo";

fn game(seed: u32) -> PlayableGame {
    PlayableGame::new(StartGameParams {
        seed,
        ..StartGameParams::default()
    })
    .expect("session")
}

fn founded(seed: u32) -> PlayableGame {
    let mut g = game(seed);
    g.found_first_city(None).expect("first city");
    g
}

/// `civs.json` `Cywilizacja` of a civilization key (web `civDisplayNameForOwner`, `main.ts:10451`).
fn civ_name(key: &str) -> String {
    parse_civs()
        .expect("civs")
        .cywilizacje
        .iter()
        .find(|c| c.ikona_id == key || c.typ_cywilizacji == key)
        .map(|c| c.cywilizacja.clone())
        .expect("civ row")
}

/// Hand-computed web label of an owner from the session state.
fn expected_label(g: &PlayableGame, owner: PlayerId) -> String {
    let state = g.state();
    let plan = state.start_plan.as_ref().expect("plan");
    let civ_key = &plan
        .ai_owners
        .iter()
        .find(|a| a.owner_id == owner)
        .expect("registered AI owner")
        .civ_id;
    let civ = civ_name(civ_key);
    let is_city_state = plan.simplified_diplomacy_owners.contains(&owner)
        || plan.typ_city_copy_owners.contains(&owner);
    let city = state
        .cities
        .iter()
        .find(|c| c.owner_id == owner)
        .map(|c| c.name.clone());
    if !is_city_state {
        return civ;
    }
    match city {
        Some(city) if city != civ => format!("{city}{SEP}{civ}{SEP}{CITY_STATE}"),
        _ => format!("{civ}{SEP}{CITY_STATE}"),
    }
}

#[test]
fn city_state_labels_match_web_rule_for_two_seeds() {
    let mut city_states_seen = 0;
    for seed in [11_u32, 12] {
        let g = founded(seed);
        let state = g.state();
        let plan = state.start_plan.as_ref().expect("plan");
        assert!(!state.owner_labels.is_empty(), "seed {seed}: labels exist");
        for entry in &plan.ai_owners {
            let label = state
                .owner_labels
                .iter()
                .find(|l| l.owner_id == entry.owner_id)
                .unwrap_or_else(|| panic!("seed {seed}: no label for owner {:?}", entry.owner_id));
            assert_eq!(
                label.label,
                expected_label(&g, entry.owner_id),
                "seed {seed}"
            );
            eprintln!(
                "seed {seed} owner {}: {}",
                entry.owner_id.get(),
                label.label
            );
            let is_cs = plan.simplified_diplomacy_owners.contains(&entry.owner_id)
                || plan.typ_city_copy_owners.contains(&entry.owner_id);
            assert_eq!(label.is_city_state, is_cs, "seed {seed}");
            assert_eq!(label.label.ends_with(CITY_STATE), is_cs, "seed {seed}");
            assert!(
                !label.label.chars().any(|c| c.is_ascii_digit()),
                "seed {seed}: no technical id in the label: {}",
                label.label
            );
            if is_cs {
                city_states_seen += 1;
            }
        }
        assert!(
            state.owner_labels.iter().all(|l| l.owner_id != HUMAN),
            "the human has no AI label"
        );
    }
    assert!(city_states_seen >= 2, "the seeds must contain city-states");
}

#[test]
fn labels_are_deterministic_for_a_seed() {
    let a = founded(11);
    let b = founded(11);
    assert_eq!(a.state().owner_labels, b.state().owner_labels);
    let c = founded(12);
    assert_ne!(a.state().owner_labels, c.state().owner_labels);
}

/// Before the human founds the first city the same-type rivals are only reserved ids (web: not yet
/// spawned): the label is the civilization name + the city-state suffix, never `Miasto-państwo <id>`.
#[test]
fn pending_city_states_have_a_label_without_id() {
    let g = game(11);
    let state = g.state();
    let plan = state.start_plan.as_ref().expect("plan");
    assert!(
        !plan.pending_same_type_rival_owner_ids.is_empty(),
        "default params reserve same-type rivals"
    );
    let civ = civ_name(&state.params.civ_id);
    for owner in &plan.pending_same_type_rival_owner_ids {
        let label = state
            .owner_labels
            .iter()
            .find(|l| l.owner_id == *owner)
            .expect("label of a pending city-state");
        assert_eq!(label.label, format!("{civ}{SEP}{CITY_STATE}"));
        assert!(label.is_city_state);
    }
}

#[test]
fn first_city_replaces_pending_label_with_city_name() {
    let g = founded(11);
    let state = g.state();
    let plan = state.start_plan.as_ref().expect("plan");
    // after the spawn the human's same-type rivals are registered AI owners with a city
    let rival_cities: Vec<_> = plan
        .ai_owners
        .iter()
        .filter(|a| {
            a.civ_id == state.params.civ_id
                && plan.simplified_diplomacy_owners.contains(&a.owner_id)
        })
        .collect();
    assert!(!rival_cities.is_empty());
    for rival in rival_cities {
        let city = state
            .cities
            .iter()
            .find(|c| c.owner_id == rival.owner_id)
            .expect("rival city");
        let label = &state
            .owner_labels
            .iter()
            .find(|l| l.owner_id == rival.owner_id)
            .expect("label")
            .label;
        assert!(
            label.starts_with(&city.name),
            "{label} should start with {}",
            city.name
        );
        assert!(label.ends_with(&format!("{SEP}{CITY_STATE}")));
    }
}

#[test]
fn labels_roundtrip_through_the_save() {
    let g = founded(11);
    let text = g.save_json().expect("save");
    let (loaded, _) = PlayableGame::load_json(&text).expect("load");
    assert_eq!(loaded.state().owner_labels, g.state().owner_labels);
}

fn strip_key(value: &mut Value, key: &str) -> usize {
    match value {
        Value::Object(map) => {
            let mut removed = usize::from(map.remove(key).is_some());
            for v in map.values_mut() {
                removed += strip_key(v, key);
            }
            removed
        }
        Value::Array(items) => items.iter_mut().map(|v| strip_key(v, key)).sum(),
        _ => 0,
    }
}

/// An old save has no `ownerLabels`: loading computes them exactly as the web derives the label on read.
#[test]
fn old_save_without_the_field_gets_labels_on_load() {
    let g = founded(11);
    let text = g.save_json().expect("save");
    let mut value: Value = serde_json::from_str(&text).expect("json");
    let removed = strip_key(&mut value, "ownerLabels");
    assert!(removed >= 1, "the save carries the field: {removed}");
    let (loaded, _) =
        PlayableGame::load_json(&serde_json::to_string(&value).expect("json")).expect("old save");
    assert_eq!(loaded.state().owner_labels, g.state().owner_labels);
}

#[test]
fn state_dto_carries_camel_case_labels() {
    let g = founded(11);
    let value = serde_json::to_value(g.state()).expect("dto");
    let labels = value
        .get("ownerLabels")
        .and_then(Value::as_array)
        .expect("ownerLabels array");
    assert!(!labels.is_empty());
    let first = &labels[0];
    for key in ["ownerId", "baseName", "label", "isCityState"] {
        assert!(first.get(key).is_some(), "missing {key}: {first}");
    }
}
