//! R-CLAUDE-R3D-D3-DYPLOMACJA-KOSZYK-ZAPYTANIA-20270101: validation of the trade basket sides (web
//! `validateTradeBasketSides`, `gra/src/game/diplomacy-trade-validation.ts:15-36` @ pin `07d2fbd72`).
//!
//! The rule is exactly the web one:
//! * `gift` (gift): at least one item in "I give" (`giveItems`) is required;
//! * `trade` (trade): at least one item on either side is required;
//! * `treaty` (treaty): always valid (web returns `valid: true` without conditions).
//!
//! Instead of the web text (`reason`) the port returns a stable i18n key ([`BasketSidesReason::key`]); the text
//! is displayed by the front. The keys are not in the i18n dictionary yet: gap `KLUCZE_I18N_KOSZYKA` in the topic report.

use serde::{Deserialize, Serialize};

use super::diplomacy::BasketItem;

/// Tryb koszyka (web `TradeBasketMode`: `'trade' | 'gift' | 'treaty'`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum BasketTradeMode {
    Trade,
    Gift,
    Treaty,
}

/// Reason for rejecting the basket sides (web `reason`, replaced by an i18n key).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BasketSidesReason {
    /// Web: `'Dodaj co najmniej jedną pozycję do daru'`.
    GiftNeedsGiveItem,
    /// Web: `'Dodaj co najmniej jedną pozycję w „Co oddaję" lub „Co dostaję"'`.
    TradeNeedsAnyItem,
}

impl BasketSidesReason {
    /// Stabilny klucz i18n powodu.
    pub fn key(self) -> &'static str {
        match self {
            Self::GiftNeedsGiveItem => "diplomacy.basket.gift_needs_give_item",
            Self::TradeNeedsAnyItem => "diplomacy.basket.trade_needs_any_item",
        }
    }
}

/// Wynik walidacji stron (web `TradeBasketSidesValidation`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct BasketSidesValidation {
    pub valid: bool,
    pub reason: Option<BasketSidesReason>,
}

/// Port `validateTradeBasketSides` (pin `gra/src/game/diplomacy-trade-validation.ts:15-36`).
/// Pure function: only checks whether a side is empty; the content of items does not affect the result (as on the pin).
pub fn validate_trade_basket_sides(
    mode: BasketTradeMode,
    give_items: &[BasketItem],
    receive_items: &[BasketItem],
) -> BasketSidesValidation {
    match mode {
        BasketTradeMode::Gift => {
            if give_items.is_empty() {
                BasketSidesValidation {
                    valid: false,
                    reason: Some(BasketSidesReason::GiftNeedsGiveItem),
                }
            } else {
                BasketSidesValidation {
                    valid: true,
                    reason: None,
                }
            }
        }
        BasketTradeMode::Trade => {
            if give_items.is_empty() && receive_items.is_empty() {
                BasketSidesValidation {
                    valid: false,
                    reason: Some(BasketSidesReason::TradeNeedsAnyItem),
                }
            } else {
                BasketSidesValidation {
                    valid: true,
                    reason: None,
                }
            }
        }
        BasketTradeMode::Treaty => BasketSidesValidation {
            valid: true,
            reason: None,
        },
    }
}

#[cfg(test)]
mod tests {
    use super::super::diplomacy::{BasketItem, BasketItemKind};
    use super::*;

    fn item() -> BasketItem {
        BasketItem {
            kind: BasketItemKind::Gold,
            id: "zloto".to_owned(),
            quantity: 10.0,
            level: None,
            hex_key: None,
        }
    }

    #[test]
    fn gift_requires_a_give_item_and_ignores_receive_side() {
        let empty: [BasketItem; 0] = [];
        let one = [item()];
        assert_eq!(
            validate_trade_basket_sides(BasketTradeMode::Gift, &empty, &empty),
            BasketSidesValidation {
                valid: false,
                reason: Some(BasketSidesReason::GiftNeedsGiveItem),
            }
        );
        assert_eq!(
            validate_trade_basket_sides(BasketTradeMode::Gift, &empty, &one),
            BasketSidesValidation {
                valid: false,
                reason: Some(BasketSidesReason::GiftNeedsGiveItem),
            }
        );
        assert!(validate_trade_basket_sides(BasketTradeMode::Gift, &one, &empty).valid);
    }

    #[test]
    fn trade_accepts_an_item_on_either_side_only() {
        let empty: [BasketItem; 0] = [];
        let one = [item()];
        assert_eq!(
            validate_trade_basket_sides(BasketTradeMode::Trade, &empty, &empty),
            BasketSidesValidation {
                valid: false,
                reason: Some(BasketSidesReason::TradeNeedsAnyItem),
            }
        );
        assert!(validate_trade_basket_sides(BasketTradeMode::Trade, &one, &empty).valid);
        assert!(validate_trade_basket_sides(BasketTradeMode::Trade, &empty, &one).valid);
        assert!(validate_trade_basket_sides(BasketTradeMode::Trade, &one, &one).valid);
    }

    #[test]
    fn treaty_is_always_valid_even_when_both_sides_are_empty() {
        let empty: [BasketItem; 0] = [];
        assert_eq!(
            validate_trade_basket_sides(BasketTradeMode::Treaty, &empty, &empty),
            BasketSidesValidation {
                valid: true,
                reason: None,
            }
        );
    }

    #[test]
    fn reason_keys_are_stable_i18n_keys() {
        assert_eq!(
            BasketSidesReason::GiftNeedsGiveItem.key(),
            "diplomacy.basket.gift_needs_give_item"
        );
        assert_eq!(
            BasketSidesReason::TradeNeedsAnyItem.key(),
            "diplomacy.basket.trade_needs_any_item"
        );
    }
}
