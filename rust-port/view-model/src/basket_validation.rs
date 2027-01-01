//! R-CLAUDE-R3D-D3-DYPLOMACJA-KOSZYK-ZAPYTANIA-20270101: odpowiedź `ValidateTradeBasketSides` (web
//! `validateTradeBasketSides`, `gra/src/game/diplomacy-trade-validation.ts:15-36` @ pin `07d2fbd72`).
//!
//! DTO niesie wynik (`valid`) i stabilny klucz i18n powodu (`reason`, tylko gdy `valid` jest `false`).
//! Tekst powodu formatuje front.

use serde::{Deserialize, Serialize};

/// Klucze i18n powodów, które silnik może zwrócić. Zbiór zamknięty: walidator odrzuca inne.
pub const KNOWN_BASKET_VALIDATION_REASONS: [&str; 2] = [
    "diplomacy.basket.gift_needs_give_item",
    "diplomacy.basket.trade_needs_any_item",
];

/// Odpowiedź `ValidateTradeBasketSides` (klucz JSON `basketValidation`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BasketSidesValidationDto {
    /// `true` gdy strony koszyka są poprawne (web `valid`).
    pub valid: bool,
    /// Klucz i18n powodu; obecny wyłącznie przy `valid: false`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub reason: Option<String>,
}

/// Błąd walidacji odpowiedzi koszyka: pole i reguła.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BasketValidationInvalid {
    /// Ścieżka pola w JSON, np. `reason`.
    pub field: String,
    /// Reguła, którą pole łamie.
    pub reason: &'static str,
}

impl std::fmt::Display for BasketValidationInvalid {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}: {}", self.field, self.reason)
    }
}

impl std::error::Error for BasketValidationInvalid {}

/// Sprawdza odpowiedź: `valid: false` wymaga znanego klucza powodu, `valid: true` zakazuje powodu.
///
/// # Errors
/// Zwraca [`BasketValidationInvalid`] przy naruszeniu reguły.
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
