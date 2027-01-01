//! R-CLAUDE-R3D-D3-DYPLOMACJA-KOSZYK-ZAPYTANIA-20270101: answer of `ValidateTradeBasketSides` (web
//! `validateTradeBasketSides`, `gra/src/game/diplomacy-trade-validation.ts:15-36` @ pin `07d2fbd72`).
//!
//! The DTO carries the result (`valid`) and a stable i18n key of the reason (`reason`, only when `valid` is `false`).
//! The front formats the reason text.

use serde::{Deserialize, Serialize};

/// i18n keys of the reasons the engine may return. Closed set: the validator rejects any other.
pub const KNOWN_BASKET_VALIDATION_REASONS: [&str; 2] = [
    "diplomacy.basket.gift_needs_give_item",
    "diplomacy.basket.trade_needs_any_item",
];

/// Answer of `ValidateTradeBasketSides` (JSON key `basketValidation`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BasketSidesValidationDto {
    /// `true` when the basket sides are valid (web `valid`).
    pub valid: bool,
    /// i18n key of the reason; present only when `valid` is `false`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub reason: Option<String>,
}

/// Error of validating a basket answer: field and rule.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BasketValidationInvalid {
    /// Path of the field in the JSON, e.g. `reason`.
    pub field: String,
    /// Rule the field breaks.
    pub reason: &'static str,
}

impl std::fmt::Display for BasketValidationInvalid {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}: {}", self.field, self.reason)
    }
}

impl std::error::Error for BasketValidationInvalid {}

/// Checks the answer: `valid: false` requires a known reason key, `valid: true` forbids a reason.
///
/// # Errors
/// Returns [`BasketValidationInvalid`] when a rule is broken.
pub fn validate_basket_validation(
    dto: &BasketSidesValidationDto,
) -> Result<(), BasketValidationInvalid> {
    match (dto.valid, dto.reason.as_deref()) {
        (true, None) => Ok(()),
        (true, Some(_)) => Err(BasketValidationInvalid {
            field: "reason".to_owned(),
            reason: "valid answer must not carry a reason",
        }),
        (false, Some(key)) if KNOWN_BASKET_VALIDATION_REASONS.contains(&key) => Ok(()),
        (false, Some(_)) => Err(BasketValidationInvalid {
            field: "reason".to_owned(),
            reason: "unknown basket validation reason key",
        }),
        (false, None) => Err(BasketValidationInvalid {
            field: "reason".to_owned(),
            reason: "invalid answer must carry a reason",
        }),
    }
}
