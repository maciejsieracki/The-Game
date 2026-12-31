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
use civ_engine::domain::combat::{
    counter_multiplier, effective_strength, CombatUnit, CounterBonus, DefenseStructures, Terrain,
};
use civ_engine::domain::siege_battle_adapter_unit::{counter_multiplier_pin, norm_counters};

const TOLERANCE: f64 = 1e-12;
/// Falangite (attack 10, 10 hp, morale 100 = factor 1.0) against a Spearman target.
const FALANGITE_STRENGTH_WITH_COUNTER: f64 = 10.0 * 10.0 * 1.3;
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

#[test]
fn explicit_unit_bonus_is_used_once_not_multiplied_by_table() {
    // The unit data already carries the +30% row: the table value must not be applied on top.
    let with_data = counter_multiplier(
        "falangite",
        "spearman",
        &[CounterBonus::new("Spearman", FALANGITE_SPEARMAN_MULTIPLIER)],
    );
    let table_only = counter_multiplier("falangite", "spearman", &[]);
    assert!(
        (with_data - FALANGITE_SPEARMAN_MULTIPLIER).abs() < TOLERANCE,
        "explicit bonus: {with_data}"
    );
    assert!(
        (table_only - FALANGITE_SPEARMAN_MULTIPLIER).abs() < TOLERANCE,
        "table only: {table_only}"
    );
}

#[test]
fn falangite_strength_applies_one_counter_factor() {
    let attackers = vec![CombatUnit::new(1, "Falangite", "falangite", 10, 10, 100)];
    let defenders = vec![CombatUnit::new(2, "Spearman", "spearman", 5, 10, 100)];
    let strength = effective_strength(
        &attackers,
        &defenders,
        Terrain::Plain,
        DefenseStructures::default(),
        false,
        false,
    );
    assert!(
        (strength - FALANGITE_STRENGTH_WITH_COUNTER).abs() < TOLERANCE,
        "one factor 1.30 expected, got strength {strength}"
    );
}

#[test]
fn falangite_strength_with_unit_bonus_is_not_stacked() {
    let attackers = vec![CombatUnit::new(1, "Falangite", "falangite", 10, 10, 100)
        .with_counter("spearman", FALANGITE_SPEARMAN_MULTIPLIER)];
    let defenders = vec![CombatUnit::new(2, "Spearman", "spearman", 5, 10, 100)];
    let strength = effective_strength(
        &attackers,
        &defenders,
        Terrain::Plain,
        DefenseStructures::default(),
        false,
        false,
    );
    assert!(
        (strength - FALANGITE_STRENGTH_WITH_COUNTER).abs() < TOLERANCE,
        "unit bonus and table must not stack, got strength {strength}"
    );
}

#[test]
fn several_opposing_types_take_the_largest_factor_not_a_sum() {
    // Falangite vs Spearman 1.30 and Falangite vs Falangite 1.00: the strength uses the maximum.
    let attackers = vec![CombatUnit::new(1, "Falangite", "falangite", 10, 10, 100)];
    let defenders = vec![
        CombatUnit::new(2, "Spearman", "spearman", 5, 10, 100),
        CombatUnit::new(3, "Falangite", "falangite", 5, 10, 100),
    ];
    let strength = effective_strength(
        &attackers,
        &defenders,
        Terrain::Plain,
        DefenseStructures::default(),
        false,
        false,
    );
    assert!(
        (strength - FALANGITE_STRENGTH_WITH_COUNTER).abs() < TOLERANCE,
        "maximum factor expected, got strength {strength}"
    );
}
