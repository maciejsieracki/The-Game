//! R-CLAUDE-FIELD-POWER-DTO-A1-20261221: JSON shape of the field power DTOs (frontend `FieldPowerDto`:
//! `{attack, defense, total}`), strict input and finite validation.

use civ_view_model::{
    validate_field_power, FieldPowerDto, FieldPowerQueryDto, UnitFieldPowerDto, UnitId, ViewError,
};

fn sample() -> FieldPowerQueryDto {
    FieldPowerQueryDto {
        units: vec![UnitFieldPowerDto {
            unit_id: UnitId::try_new(7).expect("id"),
            power: FieldPowerDto {
                attack: 12.5,
                defense: 9.0,
                total: 21.5,
            },
        }],
    }
}

#[test]
fn json_keys_match_frontend_type() {
    let v = serde_json::to_value(sample()).unwrap();
    assert_eq!(
        v,
        serde_json::json!({"units":[{"unitId":7,"power":{"attack":12.5,"defense":9.0,"total":21.5}}]})
    );
}

#[test]
fn json_roundtrip_is_lossless() {
    let q = sample();
    let text = serde_json::to_string(&q).unwrap();
    assert_eq!(
        serde_json::from_str::<FieldPowerQueryDto>(&text).unwrap(),
        q
    );
}

#[test]
fn unknown_fields_are_rejected() {
    let bad = r#"{"units":[{"unitId":7,"power":{"attack":1,"defense":1,"total":2,"x":0}}]}"#;
    assert!(serde_json::from_str::<FieldPowerQueryDto>(bad).is_err());
    let bad = r#"{"units":[],"extra":1}"#;
    assert!(serde_json::from_str::<FieldPowerQueryDto>(bad).is_err());
}

#[test]
fn validate_accepts_finite_and_names_the_non_finite_path() {
    assert!(validate_field_power(&sample()).is_ok());
    let mut q = sample();
    q.units[0].power.defense = f64::NAN;
    assert_eq!(
        validate_field_power(&q),
        Err(ViewError::NonFinite {
            field: "units[0].power.defense".into()
        })
    );
}
