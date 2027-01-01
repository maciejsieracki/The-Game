//! R-CLAUDE-R3D-D3-DYPLOMACJA-KOSZYK-ZAPYTANIA-20270101: shape and validation of the `basketValidation` answer.

use civ_view_model::{
    validate_basket_validation, BasketSidesValidationDto, KNOWN_BASKET_VALIDATION_REASONS,
};
use serde_json::json;

#[test]
fn valid_answer_serializes_without_reason_and_passes() {
    let dto = BasketSidesValidationDto {
        valid: true,
        reason: None,
    };
    assert_eq!(
        serde_json::to_value(&dto).expect("serialize"),
        json!({"valid": true})
    );
    assert!(validate_basket_validation(&dto).is_ok());
}

#[test]
fn invalid_answer_requires_a_known_reason_key() {
    for key in KNOWN_BASKET_VALIDATION_REASONS {
        let dto = BasketSidesValidationDto {
            valid: false,
            reason: Some(key.to_owned()),
        };
        assert!(validate_basket_validation(&dto).is_ok(), "{key} is known");
    }
    let missing = BasketSidesValidationDto {
        valid: false,
        reason: None,
    };
    assert!(validate_basket_validation(&missing).is_err());
    let unknown = BasketSidesValidationDto {
        valid: false,
        reason: Some("Add at least one item to the gift".to_owned()),
    };
    assert!(
        validate_basket_validation(&unknown).is_err(),
        "display text is not a key"
    );
}

#[test]
fn valid_answer_must_not_carry_a_reason() {
    let dto = BasketSidesValidationDto {
        valid: true,
        reason: Some(KNOWN_BASKET_VALIDATION_REASONS[0].to_owned()),
    };
    assert!(validate_basket_validation(&dto).is_err());
}
