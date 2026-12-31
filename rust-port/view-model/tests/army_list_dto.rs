//! R-CLAUDE-R3D-D3-LISTA-ARMII-DTO-20261231: JSON shape of the army list and its validation (`validate_army_list`).

use civ_view_model::{validate_army_list, ArmyListDto, ArmyListEntryDto, KNOWN_ARMY_LIST_GAPS};

fn entry(id: u64) -> ArmyListEntryDto {
    ArmyListEntryDto {
        id,
        unit_type_ids: vec!["Wojownik".to_owned()],
        unit_count: 1,
        hex_x: 2,
        hex_y: 3,
        ruch_left: 1.0,
        ruch_max: 2.0,
    }
}

fn list(entries: Vec<ArmyListEntryDto>) -> ArmyListDto {
    ArmyListDto {
        viewer_owner_id: 1,
        entries,
        gaps: KNOWN_ARMY_LIST_GAPS
            .iter()
            .map(|g| (*g).to_owned())
            .collect(),
    }
}

#[test]
fn json_uses_camel_case_and_round_trips() {
    let dto = list(vec![entry(7)]);
    validate_army_list(&dto).expect("valid");
    let json = serde_json::to_value(&dto).expect("json");
    assert_eq!(json["viewerOwnerId"], serde_json::json!(1));
    assert_eq!(
        json["entries"][0]["unitTypeIds"],
        serde_json::json!(["Wojownik"])
    );
    assert_eq!(json["entries"][0]["unitCount"], serde_json::json!(1));
    assert_eq!(json["entries"][0]["hexX"], serde_json::json!(2));
    assert_eq!(json["entries"][0]["ruchLeft"], serde_json::json!(1.0));
    let back: ArmyListDto = serde_json::from_value(json).expect("back");
    assert_eq!(back, dto);
}

#[test]
fn unknown_fields_are_rejected() {
    let bad = serde_json::json!({
        "viewerOwnerId": 1, "entries": [], "gaps": [], "extra": true
    });
    assert!(serde_json::from_value::<ArmyListDto>(bad).is_err());
    let bad_entry = serde_json::json!({
        "id": 1, "unitTypeIds": ["Wojownik"], "unitCount": 1, "hexX": 0, "hexY": 0,
        "ruchLeft": 1.0, "ruchMax": 1.0, "hp": 5
    });
    assert!(serde_json::from_value::<ArmyListEntryDto>(bad_entry).is_err());
}

#[test]
fn duplicate_unit_ids_are_rejected() {
    let dto = list(vec![entry(7), entry(7)]);
    let err = validate_army_list(&dto).expect_err("duplicate");
    assert_eq!(err.field, "entries[1].id");
}

#[test]
fn empty_stack_and_empty_type_are_rejected() {
    let mut empty = entry(1);
    empty.unit_count = 0;
    assert_eq!(
        validate_army_list(&list(vec![empty]))
            .expect_err("count")
            .field,
        "entries[0].unitCount"
    );
    let mut no_type = entry(2);
    no_type.unit_type_ids = Vec::new();
    assert_eq!(
        validate_army_list(&list(vec![no_type]))
            .expect_err("type")
            .field,
        "entries[0].unitTypeIds"
    );
}

#[test]
fn movement_must_be_finite_and_left_at_most_max() {
    let mut nan = entry(1);
    nan.ruch_left = f64::NAN;
    assert_eq!(
        validate_army_list(&list(vec![nan])).expect_err("nan").field,
        "entries[0].ruchLeft"
    );
    let mut over = entry(2);
    over.ruch_left = 3.0;
    over.ruch_max = 2.0;
    assert_eq!(
        validate_army_list(&list(vec![over]))
            .expect_err("over")
            .reason,
        "movement left above maximum"
    );
}

#[test]
fn gaps_must_be_the_known_list_in_order() {
    let mut dto = list(vec![entry(1)]);
    dto.gaps.swap(0, 1);
    assert_eq!(validate_army_list(&dto).expect_err("order").field, "gaps");
    let mut short = list(Vec::new());
    short.gaps.pop();
    assert_eq!(validate_army_list(&short).expect_err("short").field, "gaps");
}
