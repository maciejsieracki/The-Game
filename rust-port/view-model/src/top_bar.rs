//! R-CLAUDE-R3D-D3-PASEK-GORNY-DTO-20261231: values of the top HUD bar above the map (web `buildHudStateRaw`,
//! `gra/src/main.ts:22225` @ pin `07d2fbd72`; `HudState` fields, `gra/src/ui/hud.ts:91`).
//!
//! The DTO carries only the fields the engine state holds: the turn, the treasury of the active seat (human seat
//! only, see [`GAP_ZLOTO_FOTEL_OBCY`]), and the population and city counts. Every other `HudState` field (era, science,
//! labour, food, culture, religion, diplomacy, power, resources) is named in [`TopBarDto::gaps`] and is absent from
//! the JSON. The port never guesses a value and never writes zero in place of missing state.
//!
//! The table "field -> web line -> engine source -> status" is in the topic report (`10-operator-r1.md`).

use serde::{Deserialize, Serialize};

/// Gap: era label (web `gameEpochHudLabel(ps.era)`, `main.ts:22458`). The player state does not carry `era`.
pub const GAP_EPOKA: &str = "epoka";
/// Gap: era and research progress (web `epokaPostep`, `main.ts:22237`; `ps.nauka`, `researchProgress`, `badana`).
/// The state carries no live science pool or researched-technology field in the form the web reads.
pub const GAP_NAUKA: &str = "nauka";
/// Gap: net treasury change per turn (web `zlotoRate`, `main.ts:22409`) and its gross breakdown.
pub const GAP_SKARBIEC_PRZYROST: &str = "skarbiecPrzyrost";
/// Gap: food stock, projection and army starvation (web `zywnoscLabel`, `zywnoscRate`, `glodWojska`, `main.ts:22400-22420`).
pub const GAP_ZYWNOSC: &str = "zywnosc";
/// Gap: labour production and its projection and upkeep (web `praca`, `pracaRate`, `pracaPrognoza`, `main.ts:22415`).
pub const GAP_PRACA: &str = "praca";
/// Gap: empire culture (web `kultura`, `kulturaRate`, `ownerLastKultura`, `main.ts:22424`).
pub const GAP_KULTURA: &str = "kultura";
/// Gap: empire religion (web `religionStock`, `religionRate`, `stateReligion`, `aggregateReligionEmpire`, `main.ts:22305`).
pub const GAP_RELIGIA: &str = "religia";
/// Gap: recruits, recruit pool and unit cost (web `rekruci`, `rekrutEkw`, `kosztJednostki`, `empirePoborTotals`,
/// `main.ts:22441`).
pub const GAP_REKRUCI: &str = "rekruci";
/// Gap: army units on the map and recruit regeneration (web `armyUnitsOnMap`, `rekruciRegenPerTurn`, `main.ts:22300-22470`).
pub const GAP_ARMIA: &str = "armia";
/// Gap: empire power (web `power`, `objectivePowerForOwnerEffective(0)`, `main.ts:22246`).
pub const GAP_MOC: &str = "moc";
/// Gap: discontent and nation and civilization medallion (web `zadowolenie`, `nacja`, `civIconId`, `civKolorHex`).
pub const GAP_TOZSAMOSC_CYWILIZACJI: &str = "tozsamoscCywilizacji";
/// Gap: stored resources (web `surowceSummary`, `surowceAlert`, `surowceBilans`, `main.ts:22300-22330`).
pub const GAP_SUROWCE: &str = "surowce";
/// Gap: trade income and route count (web `handelIncome`, `handelRouteCount`).
pub const GAP_HANDEL: &str = "handel";
/// Gap: diplomacy chips (web `sojusze`, `pakty`, `wojny`, `collectDiploChipCounts`, `main.ts:22237`).
pub const GAP_DYPLOMACJA_CHIPY: &str = "dyplomacjaChipy";
/// Gap: population change per turn and the absolute population label (web `ludnoscRate`, `ludnoscAbsLabel`, `main.ts:22436`).
pub const GAP_LUDNOSC_PRZYROST: &str = "ludnoscPrzyrost";
/// Gap: era gate tooltip, the reason an era advance is blocked (web `eraGateSummary`, `formatEraGateSummary`).
pub const GAP_EPOKA_BRAMKA: &str = "epokaBramka";
/// Gap: the Spichlerz II salt bonus (web `uchwalaSolAktywna`, `uchwalaSolSpichlerzIICount`, `main.ts:22300-22330`).
pub const GAP_USTAWA_SOL: &str = "uchwalaSol";
/// Gap: treasury of a seat other than the human seat (web `ps.skarbiec` from `playerStateByHuman.get(ownerId)`,
/// `main.ts:22232`, `ps.skarbiec` at `main.ts:22408`). The engine keeps the human seat's treasury in `economy.treasury`.
/// AI treasuries live in a different map, `economy.ai_treasury_by_owner` (web `aiSkarbiecByOwner`, `main.ts:10260`), which
/// the web HUD does not read for `zloto`; the port therefore does not use it as the source. `zloto` is OMITTED,
/// not zeroed, for any seat other than the human seat.
pub const GAP_ZLOTO_FOTEL_OBCY: &str = "zlotoFotelObcy";

/// Every known gap name, in the order of the report table. [`validate_top_bar`] rejects any other name.
pub const KNOWN_TOP_BAR_GAPS: [&str; 18] = [
    GAP_EPOKA,
    GAP_NAUKA,
    GAP_SKARBIEC_PRZYROST,
    GAP_ZYWNOSC,
    GAP_PRACA,
    GAP_KULTURA,
    GAP_RELIGIA,
    GAP_REKRUCI,
    GAP_ARMIA,
    GAP_MOC,
    GAP_TOZSAMOSC_CYWILIZACJI,
    GAP_SUROWCE,
    GAP_HANDEL,
    GAP_DYPLOMACJA_CHIPY,
    GAP_LUDNOSC_PRZYROST,
    GAP_EPOKA_BRAMKA,
    GAP_USTAWA_SOL,
    GAP_ZLOTO_FOTEL_OBCY,
];

/// Web constant `osiedlaMax: 99` (`main.ts:22456`). Not a gap: the port returns it directly in [`TopBarDto::osiedla_max`].
pub const OSIEDLA_MAX_WEB: u32 = 99;

/// Answer of `GetTopBar`: the bar values the engine computes, plus gaps for the remaining fields.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct TopBarDto {
    /// Turn number (web `HudState.tura` = `turn`, `main.ts:22457`).
    pub tura: u32,
    /// Treasury (web `HudState.zloto` = `Math.floor(ps.skarbiec)`, `main.ts:22408`). Omitted when the seat is not
    /// the human seat and its treasury is not in the state ([`GAP_ZLOTO_FOTEL_OBCY`]).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub zloto: Option<i64>,
    /// Sum of the population of the seat's cities (web `HudState.ludnosc` = `pop`, `main.ts:22436`).
    pub ludnosc: u64,
    /// Number of the seat's cities (web `HudState.osiedla` = `pc.length`, `main.ts:22455`).
    pub osiedla: u32,
    /// Constant `99` (web `HudState.osiedlaMax`, `main.ts:22456`).
    pub osiedla_max: u32,
    /// Gaps of this answer ([`KNOWN_TOP_BAR_GAPS`], report table order). A field with a gap is OMITTED from the JSON.
    pub gaps: Vec<String>,
}

/// Reason an answer to `GetTopBar` was rejected by [`validate_top_bar`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum TopBarInvalid {
    /// Gap name outside [`KNOWN_TOP_BAR_GAPS`].
    UnknownGap(String),
    /// The same gap listed twice.
    DuplicateGap(String),
    /// `zloto` is missing without the [`GAP_ZLOTO_FOTEL_OBCY`] gap, or the gap is present while `zloto` is set.
    ZlotoGapMismatch,
    /// `osiedla` is larger than `osiedlaMax` (web constant).
    OsiedlaOverMax,
    /// `osiedla` is 0 while `ludnosc` is above 0 (population without cities).
    PopulationWithoutCity,
}

/// Checks an answer to `GetTopBar` before it leaves: known and unique gaps, `zloto` consistent with its gap,
/// and city limits.
pub fn validate_top_bar(dto: &TopBarDto) -> Result<(), TopBarInvalid> {
    let mut seen: Vec<&str> = Vec::new();
    for gap in &dto.gaps {
        if !KNOWN_TOP_BAR_GAPS.contains(&gap.as_str()) {
            return Err(TopBarInvalid::UnknownGap(gap.clone()));
        }
        if seen.contains(&gap.as_str()) {
            return Err(TopBarInvalid::DuplicateGap(gap.clone()));
        }
        seen.push(gap.as_str());
    }
    let zloto_gap = dto.gaps.iter().any(|g| g == GAP_ZLOTO_FOTEL_OBCY);
    if dto.zloto.is_none() != zloto_gap {
        return Err(TopBarInvalid::ZlotoGapMismatch);
    }
    if dto.osiedla > dto.osiedla_max {
        return Err(TopBarInvalid::OsiedlaOverMax);
    }
    if dto.osiedla == 0 && dto.ludnosc > 0 {
        return Err(TopBarInvalid::PopulationWithoutCity);
    }
    Ok(())
}
