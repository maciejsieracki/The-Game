//! P6 REPIN-COUNTERS (R-CLAUDE-D6-DATA-REPIN-COUNTERS-20261225).
//!
//! The web pin 07d2fbd72 `gra/data/counters.json` has 18 attack rules. The port copy
//! `data/counters.json` must carry the same 18 rules, including Falangite -> Spearman
//! "+30%". The siege path reads that file through `norm_counters` and
//! `counter_multiplier_pin`, so it must return 1.30 for that pair. The derived table
//! (`counter_multiplier`) is a separate source with the same value. The tests here check
//! that both sources agree on 1.30. They do not prove the absence of stacking: that is
//! structural, because `combat::resolve` has no production caller.

use civ_engine::data::units_combat::{parse_combat_params, parse_counters, COUNTERS_JSON};
use civ_engine::domain::combat::counter_multiplier;
use civ_engine::domain::siege_battle_adapter_unit::{counter_multiplier_pin, norm_counters};

const TOLERANCE: f64 = 1e-12;
const EXPECTED_RULE_COUNT: usize = 18;
const FALANGITE_SPEARMAN_MULTIPLIER: f64 = 1.3;

fn raw_counters() -> serde_json::Value {
    serde_json::from_str(COUNTERS_JSON).expect("counters.json is valid JSON")
}

#[test]
fn counters_file_has_18_rules() {
    let rules = parse_counters().expect("counters.json parses into CounterRule");
    assert_eq!(
        rules.len(),
        EXPECTED_RULE_COUNT,
        "rule count must match pin 07d2fbd72"
    );

    let rows = norm_counters(&raw_counters());
    assert_eq!(
        rows.len(),
        EXPECTED_RULE_COUNT,
        "normCounters must keep all rules"
    );
}

#[test]
fn counters_file_contains_falangite_spearman_rule() {
    let rules = parse_counters().expect("counters.json parses into CounterRule");
    let found = rules.iter().any(|rule| {
        rule.typ_atakujacy == "Falangite" && rule.cel_typ == "Spearman" && rule.bonus == "+30%"
    });
    assert!(
        found,
        "Falangite -> Spearman +30% row missing from counters.json"
    );
}

#[test]
fn siege_path_gives_falangite_spearman_1_30() {
    let rows = norm_counters(&raw_counters());
    let counter_mult = parse_combat_params()
        .expect("combat-params.json parses")
        .counter_multiplier;
    let got = counter_multiplier_pin("Falangite", "Spearman", &rows, counter_mult);
    assert!(
        (got - FALANGITE_SPEARMAN_MULTIPLIER).abs() < TOLERANCE,
        "siege path Falangite -> Spearman: got {got}, expected 1.30"
    );
}

#[test]
fn falangite_spearman_siege_and_derived_sources_agree_on_1_30() {
    let rows = norm_counters(&raw_counters());
    let counter_mult = parse_combat_params()
        .expect("combat-params.json parses")
        .counter_multiplier;
    let siege = counter_multiplier_pin("Falangite", "Spearman", &rows, counter_mult);
    let derived = counter_multiplier("falangite", "spearman", &[]);

    assert!(
        (siege - FALANGITE_SPEARMAN_MULTIPLIER).abs() < TOLERANCE,
        "siege: {siege}"
    );
    assert!(
        (derived - FALANGITE_SPEARMAN_MULTIPLIER).abs() < TOLERANCE,
        "derived: {derived}"
    );
    assert!(
        (siege - derived).abs() < TOLERANCE,
        "both sources must agree on one value, not stack: siege {siege}, derived {derived}"
    );
}
