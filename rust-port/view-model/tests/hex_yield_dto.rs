//! R-CLAUDE-TILE-YIELD-DTO-A-20261221: JSON shape, strict input and finite validation of `HexYieldDto`,
//! plus the `name` key of `CityViewDto`.

mod common;

use civ_view_model::{
    validate_hex_yield, CityViewDto, HexCoord, HexResourceProductionDto, HexYieldDeltaDto,
    HexYieldDto, HexYieldPartDto, HexYieldPartKind, HexYieldValuesDto, ViewError,
};

fn sample() -> HexYieldDto {
    HexYieldDto {
        hex: HexCoord::new(3, -2),
        era: 2.0,
        total: HexYieldValuesDto {
            food: 6.0,
            labor: 6.0,
            tax: 5.0,
            wood: 5.0,
            stone: 2.0,
            clay: 0.0,
            ore: 0.0,
            iron_ore: 0.0,
        },
        parts: vec![HexYieldPartDto {
            kind: HexYieldPartKind::Improvement,
            key: Some("farma".into()),
            delta: HexYieldDeltaDto {
                food: 4.0,
                labor: 4.0,
                tax: 4.0,
            },
        }],
        production: vec![HexResourceProductionDto {
            improvement_key: "tartak".into(),
            resource_key: "drewno".into(),
            amount: 75.0,
        }],
    }
}

#[test]
fn json_keys_are_camel_case_and_kind_is_snake_case() {
    let v = serde_json::to_value(sample()).unwrap();
    assert_eq!(
        v,
        serde_json::json!({
            "hex": {"q": 3, "r": -2},
            "era": 2.0,
            "total": {"food": 6.0, "labor": 6.0, "tax": 5.0, "wood": 5.0, "stone": 2.0,
                      "clay": 0.0, "ore": 0.0, "ironOre": 0.0},
            "parts": [{"kind": "improvement", "key": "farma",
                       "delta": {"food": 4.0, "labor": 4.0, "tax": 4.0}}],
            "production": [{"improvementKey": "tartak", "resourceKey": "drewno", "amount": 75.0}]
        })
    );
}

#[test]
fn round_trip_and_unknown_keys() {
    let q = sample();
    let text = serde_json::to_string(&q).unwrap();
    assert_eq!(serde_json::from_str::<HexYieldDto>(&text).unwrap(), q);
    let bad = text.replacen("\"era\"", "\"extra\":1,\"era\"", 1);
    assert!(serde_json::from_str::<HexYieldDto>(&bad).is_err());
}

#[test]
fn validate_names_the_non_finite_path() {
    assert!(validate_hex_yield(&sample()).is_ok());
    let mut q = sample();
    q.total.iron_ore = f64::INFINITY;
    assert_eq!(
        validate_hex_yield(&q),
        Err(ViewError::NonFinite {
            field: "total.ironOre".into()
        })
    );
    let mut q = sample();
    q.production[0].amount = f64::NAN;
    assert_eq!(
        validate_hex_yield(&q),
        Err(ViewError::NonFinite {
            field: "production[0].amount".into()
        })
    );
}

#[test]
fn city_name_is_serialised_and_required_on_input() {
    let mut city = common::sample_city();
    city.name = "Roma".into();
    let mut v = serde_json::to_value(&city).unwrap();
    assert_eq!(v["name"], "Roma");
    assert_eq!(
        serde_json::from_value::<CityViewDto>(v.clone()).unwrap(),
        city
    );
    v.as_object_mut().unwrap().remove("name");
    assert!(serde_json::from_value::<CityViewDto>(v).is_err());
}
