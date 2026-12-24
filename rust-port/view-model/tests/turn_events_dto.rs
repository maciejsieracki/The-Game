//! R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224: kształt JSON i walidacja `TurnEventsDto` (`view-model/src/turn_events.rs`).

use civ_view_model::{
    validate_turn_events, TurnEventDto, TurnEventsDto, KNOWN_TURN_EVENTS_GAPS, TURN_EVENT_KINDS,
};
use serde_json::json;

/// Nazwy luk w kolejności tabeli raportu. Zmiana nazwy albo kolejności to zmiana kontraktu z webem i frontem.
const TABLE_GAPS: [&str; 21] = [
    "dziennikRacjiAuto",
    "dziennikWiosek",
    "dziennikSzlakowHandlowych",
    "dziennikPrzemarszow",
    "zmianaEpoki",
    "epokaLudowMorza",
    "wypowiedzenieWojny",
    "administratorMiasta",
    "doswiadczeniWojownicy",
    "zatrzymanieMarszu",
    "zbadanaTechnologia",
    "odlozoneEot",
    "ostrzezenieBuntu",
    "buntMiasta",
    "pustaProdukcja",
    "skrzynkaDyplomacji",
    "stolNegocjacyjny",
    "ukryteWpisy",
    "podpowiedziFarmy",
    "polaWpisu",
    "limitWspolnyDziennika",
];

fn all_gaps() -> Vec<String> {
    TABLE_GAPS.iter().map(|g| (*g).to_owned()).collect()
}

fn event(id: &str) -> TurnEventDto {
    TurnEventDto {
        id: id.to_owned(),
        icon: "\u{1F3F0}".to_owned(),
        title: "Miasto zdobyte".to_owned(),
        subtitle: Some("Zdobyte przez gracza".to_owned()),
        kind: "city".to_owned(),
        negative: None,
        turn_created: 5,
    }
}

fn answer() -> TurnEventsDto {
    TurnEventsDto {
        events: vec![event("capture-5-7-1-2")],
        gaps: all_gaps(),
    }
}

#[test]
fn gap_names_are_the_report_table_in_order() {
    assert_eq!(KNOWN_TURN_EVENTS_GAPS.len(), 21);
    assert_eq!(KNOWN_TURN_EVENTS_GAPS.to_vec(), TABLE_GAPS.to_vec());
}

#[test]
fn kinds_are_the_web_side_panel_event_kinds() {
    assert_eq!(
        TURN_EVENT_KINDS.to_vec(),
        vec!["science", "culture", "city", "unit", "enemy", "info", "diplo"]
    );
}

#[test]
fn an_entry_writes_only_the_fields_it_has() {
    let v = serde_json::to_value(event("capture-5-7-1-2")).expect("json");
    assert_eq!(
        v,
        json!({
            "id": "capture-5-7-1-2",
            "icon": "\u{1F3F0}",
            "title": "Miasto zdobyte",
            "subtitle": "Zdobyte przez gracza",
            "kind": "city",
            "turnCreated": 5
        })
    );
}

#[test]
fn an_entry_without_subtitle_or_negative_has_no_such_key() {
    let mut plain = event("war-5-1-2");
    plain.subtitle = None;
    let v = serde_json::to_value(&plain).expect("json");
    assert!(v.get("subtitle").is_none(), "omitted, never null");
    assert!(v.get("negative").is_none(), "omitted, never false");
}

#[test]
fn the_answer_writes_events_and_gaps_in_camel_case() {
    let v = serde_json::to_value(answer()).expect("json");
    assert!(v["events"].is_array());
    assert_eq!(v["gaps"].as_array().map(Vec::len), Some(21));
    assert_eq!(v.as_object().map(|o| o.len()), Some(2), "no extra keys");
}

#[test]
fn unknown_fields_are_rejected_both_on_the_entry_and_on_the_answer() {
    let with_hex = json!({
        "id": "capture-5-7-1-2", "icon": "x", "title": "t", "kind": "city", "turnCreated": 5, "hex": {"q": 1, "r": 2}
    });
    assert!(serde_json::from_value::<TurnEventDto>(with_hex).is_err());
    let extra = json!({"events": [], "gaps": [], "extra": 1});
    assert!(serde_json::from_value::<TurnEventsDto>(extra).is_err());
}

#[test]
fn a_valid_answer_passes_the_validation() {
    validate_turn_events(&answer()).expect("valid");
    let empty = TurnEventsDto {
        events: vec![],
        gaps: all_gaps(),
    };
    validate_turn_events(&empty).expect("an empty list with its gaps is valid");
}

#[test]
fn an_unknown_kind_is_rejected_with_its_field() {
    let mut dto = answer();
    dto.events[0].kind = "farm".to_owned();
    let err = validate_turn_events(&dto).expect_err("unknown kind");
    assert_eq!(err.field, "events[0].kind");
}

#[test]
fn an_empty_id_and_a_negative_turn_are_rejected() {
    let mut dto = answer();
    dto.events[0].id.clear();
    assert_eq!(
        validate_turn_events(&dto).expect_err("id").field,
        "events[0].id"
    );

    let mut dto = answer();
    dto.events[0].turn_created = -1;
    assert_eq!(
        validate_turn_events(&dto).expect_err("turn").field,
        "events[0].turnCreated"
    );
}

#[test]
fn a_false_negative_is_rejected_because_the_field_is_omitted_instead() {
    let mut dto = answer();
    dto.events[0].negative = Some(false);
    let err = validate_turn_events(&dto).expect_err("false negative");
    assert_eq!(err.field, "events[0].negative");
}

#[test]
fn an_unknown_or_duplicated_gap_is_rejected() {
    let mut dto = answer();
    dto.gaps.push("nieznanaLuka".to_owned());
    assert_eq!(
        validate_turn_events(&dto).expect_err("unknown").field,
        "gaps[21]"
    );

    let mut dto = answer();
    dto.gaps[1] = dto.gaps[0].clone();
    assert_eq!(
        validate_turn_events(&dto).expect_err("duplicate").reason,
        "gap listed twice"
    );
}
