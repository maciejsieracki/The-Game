//! R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224: shape and validation of the typed part of the static catalog
//! (`civ_view_model::static_catalog`). Computed values and constants are pinned by the web vectors in `engine/tests`.

use civ_view_model::{
    validate_static_catalog_computed, MapGenPhaseLabelsDto, StaticCatalogComputedDto,
    StaticCatalogConstantsDto, KNOWN_STATIC_CATALOG_GAPS, UNIT_CATEGORIES,
};
use std::collections::BTreeMap;

fn labels() -> MapGenPhaseLabelsDto {
    MapGenPhaseLabelsDto {
        prep: "a".into(),
        terrain: "b".into(),
        land_sea: "c".into(),
        relief: "d".into(),
        coast: "e".into(),
        rivers_main: "f".into(),
        rivers_fill: "g".into(),
        forest: "h".into(),
        deposits: "i".into(),
        starts: "j".into(),
    }
}

#[test]
fn map_gen_labels_serialize_in_web_key_order_with_camel_case() {
    let text = serde_json::to_string(&labels()).expect("json");
    assert_eq!(
        text,
        r#"{"prep":"a","terrain":"b","landSea":"c","relief":"d","coast":"e","riversMain":"f","riversFill":"g","forest":"h","deposits":"i","starts":"j"}"#
    );
}

#[test]
fn constants_reject_unknown_fields_and_missing_labels() {
    let good = r#"{"handelSurowceKeys":["drewno"],"researchQueueMax":4,"mapGenPhaseTotal":10,"mapGenPhaseLabels":{"prep":"a","terrain":"b","landSea":"c","relief":"d","coast":"e","riversMain":"f","riversFill":"g","forest":"h","deposits":"i","starts":"j"},"maxProcentNauka":60,"minPodzialPracyBudynkiPercent":50,"maxPodzialPracyBudynkiPercent":100,"maxProcentPuliImperium":50,"maxUlepszeniaPracaAutoPercent":100,"handelPctStep":10,"wyzywienieMin":0,"wyzywienieMax":6,"wyzywienieStep":0.5,"citizenUpkeepRatePerCitizen":1,"barbarianCooperationDefaultDurationTurns":10,"progDominacjiPower":0.5,"tempoGry":{"szybka":1,"standardowa":2,"dluga":4},"zywnoscNaPn":1,"progDarRelacja":30,"handelZaufaniePerTura":1,"audienceMultiOwnActionIds":["14"],"miastoAkcjeDozwolone":["pokoj","wasal"]}"#;
    let parsed: StaticCatalogConstantsDto = serde_json::from_str(good).expect("good constants");
    assert_eq!(parsed.research_queue_max, 4);
    assert_eq!(parsed.tempo_gry.len(), 3);
    let extra = good.replacen('{', r#"{"nieznane":1,"#, 1);
    assert!(serde_json::from_str::<StaticCatalogConstantsDto>(&extra).is_err());
    let missing = good.replace(r#""starts":"j""#, r#""zzz":"j""#);
    assert!(serde_json::from_str::<StaticCatalogConstantsDto>(&missing).is_err());
    let no_number = good.replace(r#""progDarRelacja":30,"#, "");
    assert!(serde_json::from_str::<StaticCatalogConstantsDto>(&no_number).is_err());
}

#[test]
fn computed_validator_accepts_known_categories_and_names_the_bad_field() {
    let mut computed = StaticCatalogComputedDto {
        unit_category: BTreeMap::from([("Osadnik".to_owned(), "osadnik".to_owned())]),
        unit_category_name_only: BTreeMap::from([("Osadnik".to_owned(), "domyslny".to_owned())]),
        tech_terrain_unlock_labels: BTreeMap::from([(
            "Garncarstwo".to_owned(),
            vec!["Glinianka".to_owned()],
        )]),
        terrain_improvement_work_cost: BTreeMap::from([("farma".to_owned(), 20.0)]),
    };
    assert!(validate_static_catalog_computed(&computed).is_ok());
    computed
        .unit_category_name_only
        .insert("Taran".to_owned(), "taranowy".to_owned());
    let error = validate_static_catalog_computed(&computed).expect_err("unknown category");
    assert_eq!(error.field, "unitCategoryNameOnly.Taran");
}

#[test]
fn category_set_has_the_eighteen_web_values_and_no_duplicates() {
    assert_eq!(UNIT_CATEGORIES.len(), 18);
    let mut sorted = UNIT_CATEGORIES.to_vec();
    sorted.sort_unstable();
    sorted.dedup();
    assert_eq!(sorted.len(), UNIT_CATEGORIES.len());
}

#[test]
fn gap_list_is_the_documented_set() {
    assert_eq!(KNOWN_STATIC_CATALOG_GAPS, &["wiki"]);
}
