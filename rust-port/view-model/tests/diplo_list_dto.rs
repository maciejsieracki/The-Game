//! R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224: kształt i walidacja odpowiedzi `GetDiploList` (`DiploListDto`).
//! Zachowanie listy (kto trafia, jakie wartości) jest w `engine/tests/diplo_list_*.rs`; tu tylko kontrakt JSON.

use civ_view_model::diplo_list::{GAP_FLAGA_MIASTA_STARTOWA, GAP_KOLEJNOSC_PARTNEROW};
use civ_view_model::{validate_diplo_list, DiploListDto, DiploListEntryDto, KNOWN_DIPLO_LIST_GAPS};

fn entry(owner_id: u64, name: &str, tier: u8) -> DiploListEntryDto {
    DiploListEntryDto {
        owner_id,
        name: name.to_owned(),
        tier,
        is_city_state: false,
        zaufanie: 45,
        population: 12,
        army_count: 4,
        kolor_hex: None,
        treaty_kinds: Vec::new(),
        war_partner_ids: Vec::new(),
        alliance_partner_ids: Vec::new(),
        trade_partner_ids: Vec::new(),
    }
}

fn list(entries: Vec<DiploListEntryDto>) -> DiploListDto {
    DiploListDto {
        viewer_owner_id: 1,
        entries,
        gaps: KNOWN_DIPLO_LIST_GAPS
            .iter()
            .map(|g| (*g).to_owned())
            .collect(),
    }
}

#[test]
fn known_gaps_are_eleven_unique_names_in_order() {
    assert_eq!(KNOWN_DIPLO_LIST_GAPS.len(), 11);
    let mut names = KNOWN_DIPLO_LIST_GAPS.to_vec();
    names.sort_unstable();
    names.dedup();
    assert_eq!(names.len(), 11, "no duplicate gap names");
    assert!(
        !KNOWN_DIPLO_LIST_GAPS.contains(&"kontaktyDyplomatyczne"),
        "contacts are read from the save, so the gap is gone (D3-55)"
    );
    assert_eq!(KNOWN_DIPLO_LIST_GAPS[0], "respektKierunkowy");
    assert_eq!(KNOWN_DIPLO_LIST_GAPS[9], GAP_KOLEJNOSC_PARTNEROW);
    assert_eq!(KNOWN_DIPLO_LIST_GAPS[10], GAP_FLAGA_MIASTA_STARTOWA);
}

#[test]
fn valid_list_passes_validation() {
    let dto = list(vec![entry(2, "Grecy", 3)]);
    validate_diplo_list(&dto).expect("valid list");
}

#[test]
fn empty_list_with_all_gaps_is_valid() {
    validate_diplo_list(&list(Vec::new())).expect("no contacts is still a valid answer");
}

#[test]
fn json_omits_absent_optional_fields_and_keeps_zero_population() {
    let mut dto = list(vec![entry(2, "Grecy", 3)]);
    dto.entries[0].population = 0;
    let json = serde_json::to_value(&dto).expect("json");
    let first = &json["entries"][0];
    assert!(first.get("isCityState").is_none(), "false flag is omitted");
    assert!(
        first.get("treatyKinds").is_none(),
        "empty treaty list is omitted"
    );
    assert_eq!(first["population"], 0, "a real zero population is written");
    assert_eq!(first["warPartnerIds"], serde_json::json!([]));
    assert_eq!(json["viewerOwnerId"], 1);
    assert_eq!(json["gaps"].as_array().map(Vec::len), Some(11));
}

#[test]
fn kolor_is_omitted_when_absent_and_checked_when_present() {
    let mut e = entry(2, "Grecy", 2);
    let json = serde_json::to_value(list(vec![e.clone()])).expect("json");
    assert!(
        json["entries"][0].get("kolorHex").is_none(),
        "no civs colour: field omitted"
    );
    e.kolor_hex = Some("#aabbcc".to_owned());
    validate_diplo_list(&list(vec![e.clone()])).expect("valid colour");
    e.kolor_hex = Some("aabbcc".to_owned());
    let err = validate_diplo_list(&list(vec![e])).expect_err("no hash");
    assert_eq!(err.field, "entries[0].kolorHex");
}

#[test]
fn json_round_trips() {
    let mut e = entry(3, "Grecy · miasto-państwo", 4);
    e.is_city_state = true;
    e.treaty_kinds = vec!["sojusz_pelny".to_owned()];
    e.war_partner_ids = vec![1, 9];
    let dto = list(vec![e]);
    let text = serde_json::to_string(&dto).expect("encode");
    let back: DiploListDto = serde_json::from_str(&text).expect("decode");
    assert_eq!(back, dto);
    validate_diplo_list(&back).expect("round-tripped list is valid");
}

#[test]
fn rejects_tier_above_four() {
    let err = validate_diplo_list(&list(vec![entry(2, "Grecy", 5)])).expect_err("tier 5");
    assert_eq!(err.field, "entries[0].tier");
}

#[test]
fn rejects_trust_outside_range() {
    let mut e = entry(2, "Grecy", 2);
    e.zaufanie = 101;
    let err = validate_diplo_list(&list(vec![e])).expect_err("trust 101");
    assert_eq!(err.field, "entries[0].zaufanie");
}

#[test]
fn rejects_duplicate_owner() {
    let err = validate_diplo_list(&list(vec![entry(2, "Grecy", 2), entry(2, "Grecy", 2)]))
        .expect_err("duplicate owner");
    assert_eq!(err.field, "entries[1].ownerId");
}

#[test]
fn rejects_unknown_treaty_kind() {
    let mut e = entry(2, "Grecy", 2);
    e.treaty_kinds = vec!["sojusz_tajny".to_owned()];
    let err = validate_diplo_list(&list(vec![e])).expect_err("unknown treaty");
    assert_eq!(err.field, "entries[0].treatyKinds");
}

#[test]
fn rejects_partner_listed_twice() {
    let mut e = entry(2, "Grecy", 2);
    e.war_partner_ids = vec![5, 5];
    let err = validate_diplo_list(&list(vec![e])).expect_err("partner twice");
    assert_eq!(err.field, "entries[0].warPartnerIds");
}

#[test]
fn rejects_missing_gap_and_wrong_order() {
    let mut dto = list(Vec::new());
    dto.gaps.pop();
    assert_eq!(
        validate_diplo_list(&dto).expect_err("missing gap").field,
        "gaps"
    );

    let mut swapped = list(Vec::new());
    swapped.gaps.swap(0, 1);
    assert_eq!(
        validate_diplo_list(&swapped).expect_err("order").field,
        "gaps"
    );
}

#[test]
fn rejects_unknown_fields_on_the_wire() {
    let text = r#"{"viewerOwnerId":1,"entries":[],"gaps":[],"extra":true}"#;
    assert!(serde_json::from_str::<DiploListDto>(text).is_err());
}
