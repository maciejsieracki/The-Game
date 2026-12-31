//! R-CLAUDE-R3D-D3-LICZNIK-PODDANIA-DTO-20261231: the "turns until the city surrenders" counter for the siege
//! marker (web `turnsUntilSiegeSurrender`, `gra/src/game/siege-surrender-forecast.ts:96`, called from the badge
//! `siegeSurrenderBadgeFor`, `gra/src/main.ts:17539-17555` @ pin `07d2fbd72`).
//!
//! The DTO carries the NUMBER OF TURNS (`turns`) or `null` (web `null` = badge shows `poddanie: —`: the city is not
//! besieged or its food does not fall). The badge text (`poddanie za N tur`, Polish plural forms) and the tooltip
//! are formatted by the FRONT, as on the web.
//! Gaps the engine state does not carry are listed in `gaps` (constant names below); we never replace them with zero.

use serde::{Deserialize, Serialize};

/// Gap: the city's garrison count (web `city.garnizon`, `syncGarnizonForCity` = units with `inGarnizon` on the hex).
/// The playable state does not keep the `inGarnizon` flag (always `false`, `playable_movement.rs`), so the consumption
/// term `population + garrison` is only the population. The economy tick in the port uses the same value.
pub const GAP_CITY_GARRISON_COUNT: &str = "cityGarrisonCount";

/// Gap: the hunger HP fraction (`hpFrac`) is taken from the menu difficulty, not from the city owner's difficulty.
/// The web (`main.ts:17548`) uses `effectiveGameDifficultyForOwner(city.ownerId)`, which for city-state owners
/// (`typCityCopyOwnerIds`) returns `menuCityStateDifficulty`. The playable state has no city-state difficulty.
pub const GAP_CITY_OWNER_DIFFICULTY: &str = "cityOwnerDifficulty";

/// All known gap names of the surrender counter. [`validate_siege_forecast`] requires exactly this list in `gaps`.
pub const KNOWN_SIEGE_FORECAST_GAPS: [&str; 2] =
    [GAP_CITY_GARRISON_COUNT, GAP_CITY_OWNER_DIFFICULTY];

/// Answer to `GetSiegeForecast`: the forecast of turns until one city surrenders.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SiegeForecastDto {
    /// City id (engine `CityId`).
    pub city_id: u64,
    /// Number of turn ends until the city is taken (web `turnsUntilSiegeSurrender`, always >= 1), or `null`.
    pub turns: Option<i64>,
    /// Gap names (always the full list [`KNOWN_SIEGE_FORECAST_GAPS`]).
    pub gaps: Vec<String>,
}

/// Reason for rejecting a surrender counter answer.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SiegeForecastInvalid {
    /// The field that broke the condition.
    pub field: String,
    /// The reason for rejection.
    pub reason: &'static str,
}

/// Checks the shape of the answer: turns >= 1 or `null`, and `gaps` equal to [`KNOWN_SIEGE_FORECAST_GAPS`].
///
/// # Errors
/// Returns the first broken condition (field and reason).
pub fn validate_siege_forecast(dto: &SiegeForecastDto) -> Result<(), SiegeForecastInvalid> {
    if let Some(turns) = dto.turns {
        if turns < 1 {
            return Err(SiegeForecastInvalid {
                field: "turns".to_owned(),
                reason: "turns must be at least 1 or null",
            });
        }
    }
    if dto
        .gaps
        .iter()
        .map(String::as_str)
        .ne(KNOWN_SIEGE_FORECAST_GAPS)
    {
        return Err(SiegeForecastInvalid {
            field: "gaps".to_owned(),
            reason: "gaps must list exactly the known siege forecast gaps",
        });
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn dto(turns: Option<i64>) -> SiegeForecastDto {
        SiegeForecastDto {
            city_id: 3,
            turns,
            gaps: KNOWN_SIEGE_FORECAST_GAPS
                .iter()
                .map(|g| (*g).to_owned())
                .collect(),
        }
    }

    #[test]
    fn null_and_positive_turns_are_valid() {
        assert!(validate_siege_forecast(&dto(None)).is_ok());
        assert!(validate_siege_forecast(&dto(Some(1))).is_ok());
    }

    #[test]
    fn zero_or_negative_turns_are_rejected() {
        assert_eq!(
            validate_siege_forecast(&dto(Some(0))).unwrap_err().field,
            "turns"
        );
        assert!(validate_siege_forecast(&dto(Some(-2))).is_err());
    }

    #[test]
    fn gaps_must_match_the_known_list() {
        let mut bad = dto(Some(2));
        bad.gaps.clear();
        assert_eq!(validate_siege_forecast(&bad).unwrap_err().field, "gaps");
    }

    #[test]
    fn wire_shape_keeps_null_turns() {
        let json = serde_json::to_value(dto(None)).expect("json");
        assert_eq!(json["turns"], serde_json::Value::Null);
        assert_eq!(json["cityId"], 3);
    }
}
