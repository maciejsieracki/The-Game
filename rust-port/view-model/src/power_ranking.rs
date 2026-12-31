//! R-CLAUDE-R3D-D3-RANKING-MOCY-DTO-20261231 (D3-71): player power components and the country ranking for the power
//! overlay above the map (web `buildPowerOverlayData`, `gra/src/main.ts` around line 19154; `buildPowerRankingByOwner`,
//! around line 19245; types `PowerComponentRow` / `PowerRankingRow`, `gra/src/ui/powerOverlayHud.ts` around lines 18-79;
//! pin `07d2fbd72`).
//!
//! The DTO carries NUMBERS and IDENTIFIERS: component keys (the front formats the labels, `power-labels`), weights,
//! points, the Military/Economic split, and the absolute position. A field the state does not carry is OMITTED from the
//! JSON and its name is listed in `gaps` (never a zero or an empty string used as evidence). No UI here (D2).

use serde::{Deserialize, Serialize};

/// Gap: effective power variant (web `objectivePowerForOwnerEffective`, `R-MOC-RANKING-ROZJAZD-Q1=B`). The port computes
/// the nominal power (`power_raw_for_owner`, the same as the AI path); the difference comes from effective army, which
/// the port does not compute.
pub const GAP_MOC_EFEKTYWNA: &str = "mocEfektywna";
/// Gap: fog-of-war toggle (web `filterOwnersForPowerRanking(…, { showAllCivs: !fogOn })`, dev key F). The port state
/// carries no `fogOn`: the answer is the production mode (`fogOn = true`), so the list holds the seat's contacts and the
/// player only; the dev mode that lists every civilization is not ported.
pub const GAP_TRYB_MGLY: &str = "trybMgly";
/// Gap: civilization credibility (web `wiarygodnosc`, `getWiarygodnosc`). The port does not expose it in this DTO.
pub const GAP_WIARYGODNOSC: &str = "wiarygodnosc";
/// Gap: civilization label in the ranking (web `civDisplayNameForKey` / `ownerDiploLabel`). An owner without a label in
/// the `owner_labels` cache gets the `name` omitted, not an invented one.
pub const GAP_ETYKIETA_RANKINGU: &str = "etykietaRankingu";
/// Gap: respect example (web `respektExample`, `computeRespekt`). This answer does not carry it.
pub const GAP_RESPEKT_PRZYKLAD: &str = "respektPrzyklad";
/// Gap: AI diagnostics per major owner (web `diagMajorAi`, `buildAiMocDiagRows`). This answer does not carry it.
pub const GAP_DIAG_AI: &str = "diagnostykaAi";

/// Every known gap name of the power overlay, in report-table order. [`validate_power_ranking`] requires exactly this
/// list in `gaps`.
pub const KNOWN_POWER_RANKING_GAPS: [&str; 6] = [
    GAP_MOC_EFEKTYWNA,
    GAP_TRYB_MGLY,
    GAP_WIARYGODNOSC,
    GAP_ETYKIETA_RANKINGU,
    GAP_RESPEKT_PRZYKLAD,
    GAP_DIAG_AI,
];

fn is_false(value: &bool) -> bool {
    !*value
}

/// One power component of the player (web `PowerComponentRow` / `PowerComponentBreakdown`, without the label).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct PowerComponentDto {
    /// Component key (web `key`: `armia`, `bitwy`, `ludki`, `rekruci`, `miasta`, `terytorium`, `infra`, `tech`,
    /// `ulepszenia`, `kultura`, `religia`, `zdobycze`). The front formats the label.
    pub key: String,
    /// Raw count of the component (web `raw`).
    pub raw_count: f64,
    /// Weight coefficient (web `coefficient` / `weightPct`).
    pub weight: f64,
    /// Points = raw count times coefficient (web `points`).
    pub points: f64,
    /// Military component (web `military`, JSON `wojskowy`); omitted when `false`.
    #[serde(default, skip_serializing_if = "is_false")]
    pub military: bool,
}

/// One row of the power ranking (web `PowerRankingRow`). Integer values, rounded like `Math.round`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct PowerRankingRowDto {
    /// Owner id (web: list position; here `owner_id`).
    pub owner_id: u64,
    /// Civilization label (web `civ`); omitted when the `owner_labels` cache has none (see [`GAP_ETYKIETA_RANKINGU`]).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub name: Option<String>,
    /// Total power: the value and the default sort key (web `power`).
    pub power: i64,
    /// Military power: sum of the points of military components (web `powerMilitary`, Army + Recruits).
    pub power_military: i64,
    /// Economic power: sum of the points of the other components (web `powerEconomic`).
    pub power_economic: i64,
    /// Position in the ranking, from 1 (web `rank`).
    pub rank: u32,
    /// The player (web `isPlayer`); omitted when `false`.
    #[serde(default, skip_serializing_if = "is_false")]
    pub is_player: bool,
}

/// Absolute position among all living civilizations (web `absoluteRank`, `R-RANKING-MOC`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct AbsoluteRankDto {
    /// 1 = the strongest among the counted civilizations.
    pub rank: u32,
    /// Number of counted civilizations.
    pub total: u32,
}

/// Answer of `GetPowerRanking` (key `powerRanking`): the player's components, the ranking, and the absolute position.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct PowerRankingDto {
    /// Id of the seat the overlay was computed for (web `0`, the player).
    pub viewer_owner_id: u64,
    /// Total power of the player (web `power`, `buildObjectivePowerForOwnerEffective(0).power`).
    pub power: i64,
    /// Power components of the player, in web order.
    pub components: Vec<PowerComponentDto>,
    /// Country ranking: sorted descending by `power`, ties in owner id order, numbered from 1.
    pub ranking: Vec<PowerRankingRowDto>,
    /// Absolute position of the player (web `absoluteRank`). The engine always fills it (the player is always an owner
    /// of the session); the field is optional so that the JSON may omit it, and the validator checks it when present.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub absolute_rank: Option<AbsoluteRankDto>,
    /// Gaps of this answer: exactly [`KNOWN_POWER_RANKING_GAPS`], in this order.
    pub gaps: Vec<String>,
}

/// A field of the power ranking answer breaks a rule (error of [`validate_power_ranking`]).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PowerRankingInvalid {
    /// Field path in the JSON, for example `ranking[1].rank`.
    pub field: String,
    /// The rule the field breaks.
    pub reason: &'static str,
}

impl std::fmt::Display for PowerRankingInvalid {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}: {}", self.field, self.reason)
    }
}

impl std::error::Error for PowerRankingInvalid {}

/// Checks the power ranking answer: component values finite and non-negative, power non-negative, the ranking numbered
/// 1..n and sorted descending by power, owner ids without repetition, the split not above the total power (within one
/// point of rounding), an absolute rank within 1..total, and `gaps` exactly equal to [`KNOWN_POWER_RANKING_GAPS`].
///
/// # Errors
///
/// Returns [`PowerRankingInvalid`] with the first broken field.
pub fn validate_power_ranking(dto: &PowerRankingDto) -> Result<(), PowerRankingInvalid> {
    let invalid = |field: String, reason: &'static str| PowerRankingInvalid { field, reason };
    if dto.power < 0 {
        return Err(invalid("power".to_owned(), "negative power"));
    }
    for (index, component) in dto.components.iter().enumerate() {
        let finite_non_negative = |v: f64| v.is_finite() && v >= 0.0;
        if !finite_non_negative(component.raw_count)
            || !finite_non_negative(component.weight)
            || !finite_non_negative(component.points)
        {
            return Err(invalid(
                format!("components[{index}]"),
                "component value not finite or negative",
            ));
        }
    }
    for (index, row) in dto.ranking.iter().enumerate() {
        let at = |field: &str| format!("ranking[{index}].{field}");
        if dto.ranking[..index]
            .iter()
            .any(|other| other.owner_id == row.owner_id)
        {
            return Err(invalid(at("ownerId"), "owner listed twice"));
        }
        if row.rank != u32::try_from(index + 1).unwrap_or(u32::MAX) {
            return Err(invalid(at("rank"), "rank is not 1-based position"));
        }
        if row.power < 0 || row.power_military < 0 || row.power_economic < 0 {
            return Err(invalid(at("power"), "negative power"));
        }
        if row.power_military + row.power_economic > row.power.saturating_add(1) {
            return Err(invalid(at("powerMilitary"), "split above total power"));
        }
        if index > 0 && dto.ranking[index - 1].power < row.power {
            return Err(invalid(at("power"), "ranking not sorted by power"));
        }
        if let Some(name) = &row.name {
            if name.is_empty() {
                return Err(invalid(at("name"), "empty name"));
            }
        }
    }
    if let Some(absolute) = dto.absolute_rank {
        if absolute.rank == 0 || absolute.rank > absolute.total.max(1) {
            return Err(invalid("absoluteRank".to_owned(), "rank outside 1..total"));
        }
    }
    if dto
        .gaps
        .iter()
        .map(String::as_str)
        .ne(KNOWN_POWER_RANKING_GAPS)
    {
        return Err(invalid(
            "gaps".to_owned(),
            "gaps must be the known list in order",
        ));
    }
    Ok(())
}
