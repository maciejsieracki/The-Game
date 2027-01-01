//! R-CLAUDE-R3D-D3-KONIEC-GRY-DTO-20261231: data of the end-of-game screen (web `buildVictoryScreenData` and the
//! `buildStatCards` cards, `gra/src/ui/victoryScreen.ts:79-83` and `:237-283` at pin `07d2fbd72`; the
//! `showVictoryScreen` calls in `gra/src/main.ts:34027` and `:43488-43494`).
//!
//! A field the engine does not carry is OMITTED from the JSON and its name is listed in [`GameEndDto::gaps`]
//! (never a zero or an empty string). `udzialMocy` applies only to the `dominacja` kind, as in the web.
//! The values are computed by the engine (`civ_engine::domain::game_end_view`).

use serde::{Deserialize, Serialize};

/// Gap: turn in which the outcome was decided (web `stats.turn`, `main.ts:43493`).
pub const GAP_GAME_END_TURA: &str = "tura";
/// Gap: share of the player's Power in the total (web `stats.powerShare`, `main.ts:43485`; dominacja only).
pub const GAP_GAME_END_UDZIAL_MOCY: &str = "udzialMocy";
/// Gap: era label of the player (web `stats.eraLabel`, `main.ts:43489`).
pub const GAP_GAME_END_EPOKA: &str = "epoka";
/// Gap: civilization name of the player (web `stats.civLabel`, `main.ts:43491`).
pub const GAP_GAME_END_CYWILIZACJA: &str = "cywilizacja";

/// All known gaps in the field order of the DTO; an unknown name or a wrong order in `gaps` fails validation.
pub const KNOWN_GAME_END_GAPS: &[&str] = &[
    GAP_GAME_END_TURA,
    GAP_GAME_END_UDZIAL_MOCY,
    GAP_GAME_END_EPOKA,
    GAP_GAME_END_CYWILIZACJA,
];

/// Kind of game end (web `VictoryRodzaj`, `victoryScreen.ts:12`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum GameEndKind {
    /// Power dominance above 50% in the last era (web `dominacja`).
    Dominacja,
    /// Science: all technologies and the rocket (web `nauka`).
    Nauka,
    /// Defeat: the player has no cities left after owning one (web `przegrana`).
    Przegrana,
}

/// End of game: the `gameEnd` field of `BridgeResponse` (present only once the game has ended).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameEndDto {
    /// Kind of ending.
    pub rodzaj: GameEndKind,
    /// Turn in which the outcome was decided (web `stats.turn`).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub tura: Option<u32>,
    /// Share of the player's Power, 0..1 (web `stats.powerShare`); dominacja only.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub udzial_mocy: Option<f64>,
    /// Era label of the player, e.g. `Żelazo` (web `stats.eraLabel`). // i18n-allow: game era label from the web table
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub epoka: Option<String>,
    /// Civilization name of the player (web `stats.civLabel`).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub cywilizacja: Option<String>,
    /// Names of the fields the engine does not carry (in the order of [`KNOWN_GAME_END_GAPS`]).
    pub gaps: Vec<String>,
}

/// Validation error for [`GameEndDto`]: the field and the reason.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct GameEndInvalid {
    /// The DTO field the error concerns.
    pub field: String,
    /// Why the value was rejected.
    pub reason: &'static str,
}

/// Checks the DTO: a field is present exactly when its gap is absent; `udzialMocy` only for `dominacja`; share in 0..1.
pub fn validate_game_end(dto: &GameEndDto) -> Result<(), GameEndInvalid> {
    let invalid = |field: &str, reason: &'static str| GameEndInvalid {
        field: field.to_owned(),
        reason,
    };
    let is_dominacja = dto.rodzaj == GameEndKind::Dominacja;
    let checks: [(&str, bool); 4] = [
        (GAP_GAME_END_TURA, dto.tura.is_some()),
        (GAP_GAME_END_UDZIAL_MOCY, dto.udzial_mocy.is_some()),
        (GAP_GAME_END_EPOKA, dto.epoka.is_some()),
        (GAP_GAME_END_CYWILIZACJA, dto.cywilizacja.is_some()),
    ];
    let mut expected_gaps = Vec::new();
    for (name, present) in checks {
        if name == GAP_GAME_END_UDZIAL_MOCY && !is_dominacja {
            if present {
                return Err(invalid(name, "udzialMocy only applies to dominacja"));
            }
            continue;
        }
        if !present {
            expected_gaps.push(name);
        }
    }
    if dto.gaps != expected_gaps {
        return Err(invalid(
            "gaps",
            "gaps do not match the absent fields or are out of order",
        ));
    }
    if let Some(share) = dto.udzial_mocy {
        if !share.is_finite() || !(0.0..=1.0).contains(&share) {
            return Err(invalid("udzialMocy", "share outside 0..1"));
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn full(kind: GameEndKind) -> GameEndDto {
        GameEndDto {
            rodzaj: kind,
            tura: Some(12),
            udzial_mocy: (kind == GameEndKind::Dominacja).then_some(0.61),
            epoka: Some("Żelazo".to_owned()), // i18n-allow: game era label from the web table
            cywilizacja: Some("Rzym".to_owned()),
            gaps: Vec::new(),
        }
    }

    #[test]
    fn complete_dominacja_is_valid() {
        assert_eq!(validate_game_end(&full(GameEndKind::Dominacja)), Ok(()));
    }

    #[test]
    fn przegrana_without_share_is_valid() {
        assert_eq!(validate_game_end(&full(GameEndKind::Przegrana)), Ok(()));
    }

    #[test]
    fn missing_field_must_be_named_in_gaps() {
        let mut dto = full(GameEndKind::Przegrana);
        dto.epoka = None;
        assert!(validate_game_end(&dto).is_err());
        dto.gaps = vec![GAP_GAME_END_EPOKA.to_owned()];
        assert_eq!(validate_game_end(&dto), Ok(()));
    }

    #[test]
    fn share_on_przegrana_is_rejected() {
        let mut dto = full(GameEndKind::Przegrana);
        dto.udzial_mocy = Some(0.7);
        assert!(validate_game_end(&dto).is_err());
    }

    #[test]
    fn share_out_of_range_is_rejected() {
        let mut dto = full(GameEndKind::Dominacja);
        dto.udzial_mocy = Some(1.5);
        assert!(validate_game_end(&dto).is_err());
    }
}
