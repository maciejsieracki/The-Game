//! R-CLAUDE-R3D-D3-KARTA-JEDNOSTKI-DTO-20261223: wire shape of the unit card DTO (`UnitCardDto`, camelCase, the
//! field names of the front types `UnitCardCombatDisplayDto`, `UnitCardBadgesDto`, `vitals`) and its validator.

use civ_view_model::{
    validate_unit_card, UnitCardBadgesDto, UnitCardCombatDisplayDto, UnitCardDto,
    UnitCardVitalsDto, UnitId, ViewError, GAP_PANCERZ_BONUS_PROC,
};
use serde_json::json;

fn card() -> UnitCardDto {
    UnitCardDto {
        unit_id: UnitId::try_new(5).expect("id"),
        unit_type: "Wojownik".to_owned(),
        combat: UnitCardCombatDisplayDto {
            atak_base: 4.0,
            atak_effective: 4.8,
            obrona_base: 4.0,
            obrona_effective: 4.8,
            hp_max_base: 22.0,
            hp_max_effective: 26.4,
            pancerz_base: 2.0,
            pancerz_effective: 2.0,
            weapon_damage_base: 4.0,
            weapon_damage_effective: 4.0,
            piercing_base: 1.0,
            piercing_effective: 1.0,
            charge_bonus_base: 2.0,
            charge_bonus_effective: 2.4,
            missile_attack_base: 0.0,
            missile_attack_effective: 0.0,
            typ: "Swordsman".to_owned(),
            jednostka: "Wojownik".to_owned(),
            ranged_damage_mult: 1.0,
        },
        badges: UnitCardBadgesDto {
            soft_path: 1,
            armor_path: 0,
            veteran_stars: 0,
        },
        vitals: UnitCardVitalsDto {
            hp: 26.4,
            hp_max: 26.4,
            ruch_left: 2.0,
            ruch_max: 2.0,
            mov: 2.0,
            rng: 0.0,
        },
        gaps: vec![GAP_PANCERZ_BONUS_PROC.to_owned()],
    }
}

#[test]
fn unit_card_json_uses_the_front_field_names_and_round_trips() {
    let value = serde_json::to_value(card()).expect("json");
    assert_eq!(value["unitId"], json!(5));
    assert_eq!(value["unitType"], "Wojownik");
    assert_eq!(value["combat"]["atakBase"], json!(4.0));
    assert_eq!(value["combat"]["hpMaxEffective"], json!(26.4));
    assert_eq!(value["combat"]["weaponDamageEffective"], json!(4.0));
    assert_eq!(value["combat"]["piercingEffective"], json!(1.0));
    assert_eq!(value["combat"]["chargeBonusEffective"], json!(2.4));
    assert_eq!(value["combat"]["missileAttackEffective"], json!(0.0));
    assert_eq!(value["combat"]["typ"], "Swordsman");
    assert_eq!(value["combat"]["jednostka"], "Wojownik");
    assert_eq!(value["combat"]["rangedDamageMult"], json!(1.0));
    assert_eq!(value["badges"]["softPath"], json!(1));
    assert_eq!(value["badges"]["armorPath"], json!(0));
    assert_eq!(value["badges"]["veteranStars"], json!(0));
    assert_eq!(value["vitals"]["ruchLeft"], json!(2.0));
    assert_eq!(value["vitals"]["mov"], json!(2.0));
    assert_eq!(value["vitals"]["rng"], json!(0.0));
    assert_eq!(value["gaps"], json!(["pancerzBonusProc"]));

    let back: UnitCardDto = serde_json::from_value(value).expect("round trip");
    assert_eq!(back, card());
}

#[test]
fn unit_card_rejects_unknown_fields() {
    let mut value = serde_json::to_value(card()).expect("json");
    value["status"] = json!({});
    assert!(serde_json::from_value::<UnitCardDto>(value).is_err());
}

#[test]
fn validator_accepts_the_card_and_flags_a_non_finite_value() {
    assert!(validate_unit_card(&card()).is_ok());
    let mut bad = card();
    bad.combat.pancerz_effective = f64::NAN;
    match validate_unit_card(&bad) {
        Err(ViewError::NonFinite { field }) => assert_eq!(field, "combat.pancerzEffective"),
        other => panic!("expected NonFinite, got {other:?}"),
    }
}
