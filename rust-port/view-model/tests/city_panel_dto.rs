//! R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223: kształt JSON i walidacja `CityPanelDto` (`view-model/src/city_panel.rs`).

use civ_view_model::{
    validate_city_panel, CityId, CityPanelDto, HexCoord, PlayerId, GAP_BUDYNKI_BUDOWA,
    GAP_KOLEJKA_PRODUKCJI, GAP_KULTURA, GAP_PLONY_BILANS, GAP_POPULACJA_W_TURZE, GAP_RELIGIA,
    GAP_ZYWNOSC_WZROST, KNOWN_CITY_PANEL_GAPS,
};
use serde_json::json;

fn all_gaps() -> Vec<String> {
    [
        GAP_KOLEJKA_PRODUKCJI,
        GAP_PLONY_BILANS,
        GAP_ZYWNOSC_WZROST,
        GAP_POPULACJA_W_TURZE,
        GAP_KULTURA,
        GAP_RELIGIA,
        GAP_BUDYNKI_BUDOWA,
    ]
    .iter()
    .map(|g| (*g).to_owned())
    .collect()
}

fn panel() -> CityPanelDto {
    CityPanelDto {
        city_id: CityId::try_new(5).expect("id"),
        owner_id: PlayerId::try_new(1).expect("id"),
        name: "Miasto".to_owned(),
        hex: HexCoord::new(2, -3),
        population: 4.0,
        range_radius: 5.0,
        built_building_ids: vec!["koszary".to_owned(), "mur".to_owned()],
        garrison_count: 2.0,
        gaps: all_gaps(),
    }
}

#[test]
fn json_keys_are_camel_case_and_exactly_the_contract_fields() {
    let v = serde_json::to_value(panel()).expect("json");
    assert_eq!(
        v,
        json!({
            "cityId": 5,
            "ownerId": 1,
            "name": "Miasto",
            "hex": { "q": 2, "r": -3 },
            "population": 4.0,
            "rangeRadius": 5.0,
            "builtBuildingIds": ["koszary", "mur"],
            "garrisonCount": 2.0,
            "gaps": [
                "kolejkaProdukcji", "plonyBilans", "zywnoscIWzrost", "populacjaWTurze",
                "kultura", "religia", "budynkiBudowa"
            ],
        })
    );
}

#[test]
fn round_trip_and_unknown_key_is_rejected() {
    let text = serde_json::to_string(&panel()).expect("json");
    let back: CityPanelDto = serde_json::from_str(&text).expect("round trip");
    assert_eq!(back, panel());
    let with_extra = text.replacen('{', r#"{"plony":{},"#, 1);
    assert!(
        serde_json::from_str::<CityPanelDto>(&with_extra).is_err(),
        "deny_unknown_fields"
    );
}

#[test]
fn valid_panel_passes_validation_including_empty_lists() {
    validate_city_panel(&panel()).expect("valid");
    let mut empty = panel();
    empty.built_building_ids.clear();
    empty.gaps.clear();
    validate_city_panel(&empty).expect("empty lists are valid");
}

#[test]
fn non_finite_and_negative_numbers_are_rejected_by_field() {
    let mut p = panel();
    p.population = f64::NAN;
    let err = validate_city_panel(&p).expect_err("nan population");
    assert_eq!(err.field, "population");

    let mut p = panel();
    p.range_radius = f64::INFINITY;
    let err = validate_city_panel(&p).expect_err("infinite range");
    assert_eq!(err.field, "rangeRadius");

    let mut p = panel();
    p.population = -1.0;
    let err = validate_city_panel(&p).expect_err("negative population");
    assert_eq!(err.reason, "negative population");

    let mut p = panel();
    p.range_radius = -0.5;
    let err = validate_city_panel(&p).expect_err("negative range");
    assert_eq!(err.reason, "negative range");

    let mut p = panel();
    p.garrison_count = f64::NAN;
    let err = validate_city_panel(&p).expect_err("nan garrison");
    assert_eq!(err.field, "garrisonCount");

    let mut p = panel();
    p.garrison_count = -1.0;
    let err = validate_city_panel(&p).expect_err("negative garrison");
    assert_eq!(err.reason, "negative garrison count");
}

#[test]
fn empty_building_id_and_bad_gaps_are_rejected() {
    let mut p = panel();
    p.built_building_ids.push(String::new());
    let err = validate_city_panel(&p).expect_err("empty id");
    assert!(err.to_string().contains("builtBuildingIds[2]"), "{err}");

    let mut p = panel();
    p.gaps.push("zero".to_owned());
    assert!(validate_city_panel(&p).is_err(), "unknown gap");

    let mut p = panel();
    p.gaps.push(GAP_KULTURA.to_owned());
    let err = validate_city_panel(&p).expect_err("repeated gap");
    assert!(err.to_string().contains("gaps[7]"), "{err}");
    assert_eq!(err.reason, "gap listed twice");
}

#[test]
fn known_gap_list_is_the_seven_named_fields() {
    assert_eq!(KNOWN_CITY_PANEL_GAPS.len(), 7);
    assert_eq!(
        KNOWN_CITY_PANEL_GAPS.to_vec(),
        all_gaps().iter().map(String::as_str).collect::<Vec<_>>()
    );
}
