//! R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223 -- dane jednostek silnika = pin web 07d2fbd72.
//!
//! Wartosci oczekiwane sa przepisane z `git show 07d2fbd72:gra/data/units.json` (nie z wyjscia Rust).
//! `fieldPower` z pinu jest zgodny z formula `unit-power.ts:122` (`field_power`) na statystykach tej
//! samej jednostki: to sprawdza test `pin_field_power_formula_matches_cache`. Test wola bezposrednio
//! `domain::unit_power::field_power` z wejsciem zbudowanym tak samo jak `ArmyUnitDef::from_unit_record`
//! (`src/domain/brake_power_army.rs:50-67`). Test `pin_get_field_power_command_matches_pin_values` wola
//! komende mostu `EngineCommand::GetFieldPower` (`src/bridge.rs`, `field_power_for_units`) dla Falangi i Procarza
//! gracza bez weterana (typ ustawiony przez produkcyjna zamiane, `replace_unit_with_defs`) i sprawdza wynik z pinu.
//!
//! Test musi byc czerwony na danych sprzed repinu (Falanga 5/10/2/0, Procarz 12, Konnica w Brazie).

// Most kompilowany jak w `tests/bridge_contract.rs` (ta sama sciezka `#[path]`, bez publicznego modulu w crate).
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

/// Id pierwszej jednostki gracza (ludzkiego) w scenariuszu startowym.
const HUMAN_UNIT: u64 = 1;

/// Jednostki ze zmienionym `fieldPower` (pin 07d2fbd72): (nazwa, fieldPower pinu).
const FIELD_POWER_CHANGED: [(&str, f64); 9] = [
    ("Falanga", 58.5),
    ("Procarz", 16.0),
    ("Łucznik", 19.0),
    ("Procarz (Huaracoc)", 16.0),
    ("Łucznik egipski", 18.0),
    ("Łucznik nubijski", 19.0),
    ("Łucznik sumeryjski", 14.0),
    ("Łucznik akadyjski", 18.0),
    ("Łucznik asyryjski", 19.0),
];

fn record<'a>(
    rows: &'a [civ_engine::data::units_combat::UnitRecord],
    name: &str,
) -> &'a civ_engine::data::units_combat::UnitRecord {
    rows.iter()
        .find(|r| r.jednostka == name)
        .unwrap_or_else(|| panic!("brak jednostki {name} w units.json"))
}

#[test]
fn pin_falanga_combat_stats_match_web_pin() {
    let rows = parse_units().expect("units.json musi sie parsowac");
    let f = record(&rows, "Falanga");
    assert_eq!(f.melee_attack, 7, "meleeAttack Falangi (pin 07d2fbd72)");
    assert_eq!(f.melee_defence, 12, "meleeDefence Falangi (pin 07d2fbd72)");
    assert_eq!(f.piercing, Some(4), "piercing Falangi (pin 07d2fbd72)");
    assert_eq!(
        f.bonus_vs_spearman_proc, 30,
        "Bonus vs Spearman % Falangi (pin 07d2fbd72)"
    );
    assert_eq!(f.obrona, 12, "Obrona Falangi (pin 07d2fbd72)");
    assert_eq!(f.tech, "Sztuka wojenna", "Tech Falangi (pin 07d2fbd72)");
}

#[test]
fn pin_field_power_cache_matches_pin_values() {
    let rows = parse_units().expect("units.json musi sie parsowac");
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
    let rows = parse_units().expect("units.json musi sie parsowac");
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
            jednostka: Some(r.jednostka.clone()),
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
    let rows = parse_units().expect("units.json musi sie parsowac");
    for name in ["Konnica", "Jeździec chiński"] {
        let r = record(&rows, name);
        assert_eq!(r.epoka, "Żelazo", "Epoka {name} (pin 07d2fbd72)");
        assert_eq!(r.tech, "Sztuka wojenna", "Tech {name} (pin 07d2fbd72)");
        assert_eq!(
            r.pieniadz_koszt,
            if name == "Konnica" { 11 } else { 14 },
            "Pieniądz (koszt) {name} (pin 07d2fbd72)"
        );
    }
}

#[test]
fn units_count_is_pin_count() {
    let rows = parse_units().expect("units.json musi sie parsowac");
    assert_eq!(rows.len(), 75, "liczba jednostek pinu 07d2fbd72");
}

/// Gra startowa z pierwsza jednostka gracza ustawiona na `type_id` przez produkcyjna zamiane
/// (`replace_unit_with_defs`, tabela `production_replace_defs_for_civ` dla frakcji rzymskiej, jak w
/// `tests/p6_unit_replace_defs.rs`). Jednostka startowa nie ma bitew, wiec nie ma weterana.
fn game_with_human_unit_type(type_id: &str) -> PlayableGame {
    let defs = production_replace_defs_for_civ("rzymianie", "niski", Difficulty::Normal);
    let def = defs
        .get(type_id)
        .unwrap_or_else(|| panic!("brak definicji zamiany dla {type_id}"));
    let cost = unit_stock_cost(def.stock_source.as_ref());
    let money = def.money_cost;
    let mut game = PlayableGame::new_with_founded_start_city(StartGameParams {
        seed: 7,
        ..StartGameParams::default()
    })
    .expect("scenariusz startowy");
    game.set_human_treasury(money + 1.0).expect("skarbiec");
    game.set_capital_stock(cost).expect("stolica");
    game.replace_unit_with_defs(HUMAN_UNIT, type_id, &defs, None)
        .expect("zamiana produkcyjna ma sie udac");
    game
}

/// `fieldPower.total` odpowiedzi mostu na `GetFieldPower` dla jednostki gracza ustawionej na `type_id`.
fn bridge_field_power_total(type_id: &str) -> f64 {
    let game = game_with_human_unit_type(type_id);
    assert_eq!(
        game.state()
            .economy
            .units
            .get(&HUMAN_UNIT)
            .and_then(|r| r.battles_survived),
        None,
        "{type_id}: jednostka bez weterana"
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
        .unwrap_or_else(|| panic!("{type_id}: brak fieldPower.total w odpowiedzi"))
}

#[test]
fn pin_get_field_power_command_matches_pin_values() {
    for (name, pin_fp) in [("Falanga", 58.5), ("Procarz", 16.0)] {
        assert_eq!(
            bridge_field_power_total(name),
            pin_fp,
            "GetFieldPower {name}, gracz bez weterana (pin 07d2fbd72)"
        );
    }
}
