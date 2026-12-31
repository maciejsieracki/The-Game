//! R-CLAUDE-R3D-D3-PASEK-GORNY-DTO-20261231: wire shape and validation of [`civ_view_model::TopBarDto`].

use civ_view_model::{
    validate_top_bar, TopBarDto, TopBarInvalid, GAP_EPOKA, GAP_ZLOTO_FOTEL_OBCY,
    KNOWN_TOP_BAR_GAPS, OSIEDLA_MAX_WEB,
};

fn human_bar() -> TopBarDto {
    TopBarDto {
        tura: 7,
        zloto: Some(42),
        ludnosc: 5,
        osiedla: 2,
        osiedla_max: OSIEDLA_MAX_WEB,
        gaps: KNOWN_TOP_BAR_GAPS
            .iter()
            .filter(|g| **g != GAP_ZLOTO_FOTEL_OBCY)
            .map(|g| (*g).to_owned())
            .collect(),
    }
}

#[test]
fn osiedla_max_is_the_web_constant() {
    assert_eq!(OSIEDLA_MAX_WEB, 99, "web main.ts:22456 osiedlaMax: 99");
}

#[test]
fn human_bar_validates_and_serializes_camel_case() {
    let bar = human_bar();
    assert!(validate_top_bar(&bar).is_ok());
    let json = serde_json::to_value(&bar).expect("json");
    assert_eq!(json["tura"], 7);
    assert_eq!(json["zloto"], 42);
    assert_eq!(json["osiedlaMax"], 99);
    assert!(json.get("osiedla_max").is_none(), "camelCase only");
}

#[test]
fn foreign_seat_bar_omits_zloto_and_names_its_gap() {
    let mut bar = human_bar();
    bar.zloto = None;
    bar.gaps.push(GAP_ZLOTO_FOTEL_OBCY.to_owned());
    assert!(validate_top_bar(&bar).is_ok());
    let json = serde_json::to_value(&bar).expect("json");
    assert!(json.get("zloto").is_none(), "absent, never zero");
}

#[test]
fn zloto_without_its_gap_or_gap_without_zloto_is_rejected() {
    let mut missing = human_bar();
    missing.zloto = None;
    assert_eq!(
        validate_top_bar(&missing),
        Err(TopBarInvalid::ZlotoGapMismatch)
    );

    let mut extra = human_bar();
    extra.gaps.push(GAP_ZLOTO_FOTEL_OBCY.to_owned());
    assert_eq!(
        validate_top_bar(&extra),
        Err(TopBarInvalid::ZlotoGapMismatch)
    );
}

#[test]
fn unknown_and_duplicate_gaps_are_rejected() {
    let mut unknown = human_bar();
    unknown.gaps.push("nieznanaLuka".to_owned());
    assert_eq!(
        validate_top_bar(&unknown),
        Err(TopBarInvalid::UnknownGap("nieznanaLuka".to_owned()))
    );

    let mut dup = human_bar();
    dup.gaps.push(GAP_EPOKA.to_owned());
    assert_eq!(
        validate_top_bar(&dup),
        Err(TopBarInvalid::DuplicateGap(GAP_EPOKA.to_owned()))
    );
}

#[test]
fn city_counts_are_checked() {
    let mut over = human_bar();
    over.osiedla = 100;
    assert_eq!(validate_top_bar(&over), Err(TopBarInvalid::OsiedlaOverMax));

    let mut no_city = human_bar();
    no_city.osiedla = 0;
    assert_eq!(
        validate_top_bar(&no_city),
        Err(TopBarInvalid::PopulationWithoutCity)
    );
}

#[test]
fn known_gap_table_has_no_duplicates() {
    let mut names: Vec<&str> = KNOWN_TOP_BAR_GAPS.to_vec();
    names.sort_unstable();
    names.dedup();
    assert_eq!(names.len(), KNOWN_TOP_BAR_GAPS.len());
}
