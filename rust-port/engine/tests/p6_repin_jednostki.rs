//! R-CLAUDE-D6-DATA-REPIN-JEDNOSTKI-20261223 -- dane jednostek silnika = pin web 07d2fbd72.
//!
//! Wartosci oczekiwane sa przepisane z `git show 07d2fbd72:gra/data/units.json` (nie z wyjscia Rust).
//! `fieldPower` z pinu jest zgodny z formula `unit-power.ts:122` (`field_power`) na statystykach tej
//! samej jednostki: to sprawdza test `pin_field_power_formula_matches_cache`. Test wola bezposrednio
//! `domain::unit_power::field_power` z wejsciem zbudowanym tak samo jak `ArmyUnitDef::from_unit_record`
//! (`src/domain/brake_power_army.rs:50-67`). Most `GetFieldPower` (`src/bridge.rs` ok. 1110-1180) liczy to samo
//! dla jednostki gracza bez weterana i bez mnoznika trudnosci AI, ale sama komenda `GetFieldPower` w tym tescie
//! NIE jest wolana i ta sciezka nie jest tu pokryta.
//!
//! Test musi byc czerwony na danych sprzed repinu (Falanga 5/10/2/0, Procarz 12, Konnica w Brazie).

use civ_engine::data::units_combat::parse_units;
use civ_engine::domain::unit_power::{field_power, UnitPowerCoeffs, UnitPowerInput};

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
