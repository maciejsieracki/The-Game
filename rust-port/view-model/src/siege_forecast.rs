//! R-CLAUDE-R3D-D3-LICZNIK-PODDANIA-DTO-20261231: licznik „za ile tur miasto się podda” dla znacznika oblężenia
//! (web `turnsUntilSiegeSurrender`, `gra/src/game/siege-surrender-forecast.ts:96`, wywołanie w plakietce
//! `siegeSurrenderBadgeFor`, `gra/src/main.ts:17539-17555` @ pin `07d2fbd72`).
//!
//! DTO niesie LICZBĘ TUR (`turns`) albo `null` (web `null` = „poddanie: —”: miasto nie jest oblężone albo zapasy
//! nie maleją). Tekst plakietki (`poddanie za N tur`, odmiana PL) i tooltip formatuje FRONT, tak jak web.
//! Luki, których stan silnika nie niesie, są w `gaps` (nazwy stałe poniżej); nigdy nie zastępujemy ich zerem.

use serde::{Deserialize, Serialize};

/// Luka: liczba garnizonu miasta (web `city.garnizon`, `syncGarnizonForCity` = jednostki `inGarnizon` na heksie).
/// Stan playable nie trzyma flagi `inGarnizon` (zawsze `false`, `playable_movement.rs`), więc składnik zużycia
/// `ludność + garnizon` wynosi tylko ludność. Ta sama wartość jest używana przez tick ekonomii w porcie.
pub const GAP_GARNIZON_LICZBA: &str = "garnizonLiczbaMiasta";

/// Wszystkie znane nazwy luk licznika poddania. [`validate_siege_forecast`] wymaga dokładnie tej listy w `gaps`.
pub const KNOWN_SIEGE_FORECAST_GAPS: [&str; 1] = [GAP_GARNIZON_LICZBA];

/// Odpowiedź `GetSiegeForecast`: prognoza tur do poddania jednego miasta.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SiegeForecastDto {
    /// Id miasta (engine `CityId`).
    pub city_id: u64,
    /// Liczba końców tur do przejęcia miasta (web `turnsUntilSiegeSurrender`, zawsze >= 1), albo `null`.
    pub turns: Option<i64>,
    /// Nazwy luk (zawsze pełna lista [`KNOWN_SIEGE_FORECAST_GAPS`]).
    pub gaps: Vec<String>,
}

/// Powód odrzucenia odpowiedzi licznika poddania.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SiegeForecastInvalid {
    /// Pole, które naruszyło warunek.
    pub field: String,
    /// Powód odrzucenia.
    pub reason: &'static str,
}

/// Sprawdza kształt odpowiedzi: liczba tur >= 1 albo `null`, a `gaps` równe [`KNOWN_SIEGE_FORECAST_GAPS`].
///
/// # Errors
/// Zwraca pierwszy naruszony warunek (pole i powód).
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
