//! R-CLAUDE-TILE-YIELD-DTO-A-20261221: yields of one map hex as the tile panel shows them (web
//! `hexContextTooltip.ts` @ `07d2fbd72`: `fullTileYield`, `yieldParts`, `formatTerritoryMagazynPart`).
//!
//! Distinct from [`crate::overlays::TileYieldDto`] (the sparse three-field `okolica` overlay value).
//! Web keys map to English names: `zywnosc` -> `food`, `praca` -> `labor` (UI label "Praca"/production),
//! `handel` -> `tax` (UI label "Podatek"), `drewno` -> `wood`, `kamien` -> `stone`, `glina` -> `clay`,
//! `ruda` -> `ore`, `ruda_zelaza` -> `ironOre`.

use crate::ids::HexCoord;
use serde::{Deserialize, Serialize};

/// Full web `TileYield` of a hex (`tileYield`, `game/economy.ts:427`): every field clamped to `>= 0`.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct HexYieldValuesDto {
    /// `zywnosc`.
    pub food: f64,
    /// `praca`.
    pub labor: f64,
    /// `handel` (UI "Podatek").
    pub tax: f64,
    /// `drewno`.
    pub wood: f64,
    /// `kamien`.
    pub stone: f64,
    /// `glina`.
    pub clay: f64,
    /// `ruda`.
    pub ore: f64,
    /// `ruda_zelaza`.
    pub iron_ore: f64,
}

/// Signed city-yield delta of one breakdown line (web `cityYieldOnly`: food, labor, tax only).
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct HexYieldDeltaDto {
    /// `zywnosc`.
    pub food: f64,
    /// `praca`.
    pub labor: f64,
    /// `handel`.
    pub tax: f64,
}

/// Source of one breakdown line (web `yieldParts` labels).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum HexYieldPartKind {
    /// "teren bazowy": the terrain row without overlay, river and improvements.
    Terrain,
    /// "las": the forest overlay modifier.
    Forest,
    /// "rzeka": the river modifier.
    River,
    /// An improvement of the hex (`key` names it).
    Improvement,
}

/// One breakdown line: base + modifiers = total (web `formatCityYieldBreakdownHtml`).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct HexYieldPartDto {
    /// What contributes.
    pub kind: HexYieldPartKind,
    /// Improvement key for [`HexYieldPartKind::Improvement`], else `null`.
    pub key: Option<String>,
    /// Its contribution to food / labor / tax.
    pub delta: HexYieldDeltaDto,
}

/// Territory resource produced by an improvement on the hex (web `territoryResourceYieldForImprovement`,
/// UI "+50 Kamien/t"); works without a worker.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct HexResourceProductionDto {
    /// Improvement producing it.
    pub improvement_key: String,
    /// `TerritoryResourceKey` (`drewno`, `kamien`, ...).
    pub resource_key: String,
    /// Amount per turn (only `> 0` is listed).
    pub amount: f64,
}

/// Yields of one hex for the tile panel.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct HexYieldDto {
    /// The queried hex.
    pub hex: HexCoord,
    /// Era used to scale improvement yields (the viewer's era, web `currentEra`).
    pub era: f64,
    /// Full yield (`fullTileYield`).
    pub total: HexYieldValuesDto,
    /// Breakdown lines in web order: terrain, forest, river, then improvements.
    pub parts: Vec<HexYieldPartDto>,
    /// Improvement resource production, in improvement order.
    pub production: Vec<HexResourceProductionDto>,
}

impl Eq for HexYieldDto {}
