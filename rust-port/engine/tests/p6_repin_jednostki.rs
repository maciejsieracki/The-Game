//! R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223 -- engine unit data = web pin 07d2fbd72.
//!
//! Expected values are copied from `git show 07d2fbd72:gra/data/units.json` (not from Rust output).
//! `fieldPower` of the pin agrees with the formula `unit-power.ts:122` (`field_power`) on the stats of the
//! same unit: `pin_field_power_formula_matches_cache` checks that by calling `domain::unit_power::field_power`
//! with an input built like `ArmyUnitDef::from_unit_record` (`src/domain/brake_power_army.rs:50-67`).
//! `pin_get_field_power_command_matches_pin_values` calls the bridge command `EngineCommand::GetFieldPower`
//! (`src/bridge.rs`, `field_power_for_units`) for each of the nine units with a changed `fieldPower`, set on a
//! human-owned unit without veteran status (type set by the production replacement, `replace_unit_with_defs`),
//! and checks the pin result.
//!
//! The tests must be red on the data from before the repin (`Falanga` 5/10/2/0, `Procarz` 12, `Konnica` in Bronze).

// Bridge compiled as in `tests/bridge_contract.rs` (same `#[path]`, no public module in the crate).
#[allow(dead_code)]
#[path = "../src/bridge.rs"]
mod bridge;

use bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand};
use civ_engine::data::units_combat::parse_units;
use civ_engine::domain::building_costs::p6_7b::unit_stock_cost;
use civ_engine::domain::playable::{PlayableGame, StartGameParams};
use civ_engine::domain::types::Difficulty;
use civ_engine::domain::unit_power::{field_power, UnitPowerCoeffs, UnitPowerInput};
use civ_engine::domain::unit_replace_defs::production_replace_defs_for_civ;

/// Id of the first human-owned unit in the start scenario.
const HUMAN_UNIT: u64 = 1;

/// Units with a changed `fieldPower` (pin 07d2fbd72): (name, pin fieldPower).
const FIELD_POWER_CHANGED: [(&str, f64); 9] = [
    ("Falanga", 58.5),            // i18n-allow: game unit name
    ("Procarz", 16.0),            // i18n-allow: game unit name
    ("Łucznik", 19.0),            // i18n-allow: game unit name
    ("Procarz (Huaracoc)", 16.0), // i18n-allow: game unit name
    ("Łucznik egipski", 18.0),    // i18n-allow: game unit name
    ("Łucznik nubijski", 19.0),   // i18n-allow: game unit name
    ("Łucznik sumeryjski", 14.0), // i18n-allow: game unit name
    ("Łucznik akadyjski", 18.0),  // i18n-allow: game unit name
    ("Łucznik asyryjski", 19.0),  // i18n-allow: game unit name
];

fn record<'a>(
    rows: &'a [civ_engine::data::units_combat::UnitRecord],
    name: &str,
) -> &'a civ_engine::data::units_combat::UnitRecord {
    rows.iter()
        .find(|r| r.jednostka == name) // i18n-allow: units.json key name (data schema)
        .unwrap_or_else(|| panic!("unit {name} missing in units.json"))
}

#[test]
fn pin_falanga_combat_stats_match_web_pin() {
    let rows = parse_units().expect("units.json must parse");
    let f = record(&rows, "Falanga");
    assert_eq!(f.melee_attack, 7, "meleeAttack of Falanga (pin 07d2fbd72)"); // i18n-allow: game unit name
    assert_eq!(
        f.melee_defence, 12,
        "meleeDefence of Falanga (pin 07d2fbd72)" // i18n-allow: game unit name
    );
    assert_eq!(f.piercing, Some(4), "piercing of Falanga (pin 07d2fbd72)"); // i18n-allow: game unit name
    assert_eq!(
        f.bonus_vs_spearman_proc, 30,
        "Bonus vs Spearman % of Falanga (pin 07d2fbd72)" // i18n-allow: game unit name
    );
    assert_eq!(f.obrona, 12, "defence of Falanga (pin 07d2fbd72)"); // i18n-allow: game unit name
    assert_eq!(f.tech, "Sztuka wojenna", "tech of Falanga (pin 07d2fbd72)"); // i18n-allow: game unit and tech names
}

#[test]
fn pin_field_power_cache_matches_pin_values() {
    let rows = parse_units().expect("units.json must parse");
    for (name, pin_fp) in FIELD_POWER_CHANGED {
        let r = record(&rows, name);
        assert_eq!(
            r.field_power, pin_fp,
            "cache fieldPower {name} (pin 07d2fbd72)"
        );
    }
}

#[test]
fn pin_field_power_formula_matches_cache() {
    let rows = parse_units().expect("units.json must parse");
    let coeffs = UnitPowerCoeffs::from_params();
    for (name, pin_fp) in FIELD_POWER_CHANGED {
        let r = record(&rows, name);
        let input = UnitPowerInput {
            melee_attack: r.melee_attack as f64,
            melee_defence: r.melee_defence as f64,
            weapon_damage: r.weapon_damage as f64,
            piercing: r.piercing.unwrap_or(0) as f64,
            armor: r.armor.unwrap_or(0) as f64,
            charge_bonus: r.charge_bonus.unwrap_or(0) as f64,
            health: r.health_lc as f64,
            missile_attack: r.missile_attack as f64,
            typ: Some(r.typ.clone()),
            jednostka: Some(r.jednostka.clone()), // i18n-allow: units.json key name (data schema)
        };
        let got = field_power(&input, &coeffs);
        assert_eq!(
            got.total, pin_fp,
            "fieldPower (formula) {name} (pin 07d2fbd72)"
        );
    }
}

#[test]
fn pin_horse_units_moved_to_iron_era() {
    let rows = parse_units().expect("units.json must parse");
    let iron_era = "Żelazo"; // i18n-allow: game era name
    let horse_units = ["Konnica", "Jeździec chiński"]; // i18n-allow: game unit names
    for name in horse_units {
        let r = record(&rows, name);
        assert_eq!(r.epoka, iron_era, "era of {name} (pin 07d2fbd72)");
        assert_eq!(r.tech, "Sztuka wojenna", "tech of {name} (pin 07d2fbd72)"); // i18n-allow: game tech name
        assert_eq!(
            r.pieniadz_koszt,
            if name == "Konnica" { 11 } else { 14 }, // i18n-allow: game unit name
            "gold cost of {name} (pin 07d2fbd72)"
        );
    }
}

#[test]
fn units_count_is_pin_count() {
    let rows = parse_units().expect("units.json must parse");
    assert_eq!(rows.len(), 75, "unit count of pin 07d2fbd72");
}

/// Start game whose first human unit is set to `type_id` by the production replacement
/// (`replace_unit_with_defs`, table `production_replace_defs_for_civ` for the Roman faction, as in
/// `tests/p6_unit_replace_defs.rs`). A start unit has no battles, so it is not a veteran.
fn game_with_human_unit_type(type_id: &str) -> PlayableGame {
    let defs = production_replace_defs_for_civ("rzymianie", "niski", Difficulty::Normal);
    let def = defs
        .get(type_id)
        .unwrap_or_else(|| panic!("no replacement definition for {type_id}"));
    let cost = unit_stock_cost(def.stock_source.as_ref());
    let money = def.money_cost;
    let mut game = PlayableGame::new_with_founded_start_city(StartGameParams {
        seed: 7,
        ..StartGameParams::default()
    })
    .expect("start scenario");
    game.set_human_treasury(money + 1.0).expect("treasury");
    game.set_capital_stock(cost).expect("capital");
    game.replace_unit_with_defs(HUMAN_UNIT, type_id, &defs, None)
        .expect("production replacement must succeed");
    game
}

/// `fieldPower.total` of the bridge response to `GetFieldPower` for the human unit set to `type_id`.
fn bridge_field_power_total(type_id: &str) -> f64 {
    let game = game_with_human_unit_type(type_id);
    assert_eq!(
        game.state()
            .economy
            .units
            .get(&HUMAN_UNIT)
            .and_then(|r| r.battles_survived),
        None,
        "{type_id}: unit must not be a veteran"
    );
    let mut bridge = EngineBridge::new(CivEngineAdapter::from_game(game));
    let dispatch = bridge
        .handle(BridgeRequest::new(
            "fp-repin",
            EngineCommand::GetFieldPower {
                unit_ids: vec![HUMAN_UNIT],
            },
        ))
        .expect("get_field_power");
    assert!(dispatch.events.is_empty(), "read-only: no StateChanged");
    let json = serde_json::to_value(&dispatch.response).expect("json");
    json["fieldPower"]["units"][0]["power"]["total"]
        .as_f64()
        .unwrap_or_else(|| panic!("{type_id}: no fieldPower.total in the response"))
}

#[test]
fn pin_get_field_power_command_matches_pin_values() {
    for (name, pin_fp) in FIELD_POWER_CHANGED {
        assert_eq!(
            bridge_field_power_total(name),
            pin_fp,
            "GetFieldPower {name}, human, no veteran (pin 07d2fbd72)"
        );
    }
}
