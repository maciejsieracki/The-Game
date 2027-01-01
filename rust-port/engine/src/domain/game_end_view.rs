//! R-CLAUDE-R3D-D3-KONIEC-GRY-DTO-20261231: data of the end-of-game screen for the bridge (web `buildVictoryScreenData`,
//! `gra/src/ui/victoryScreen.ts:79-83`, the calls in `gra/src/main.ts:43488-43494` at pin `07d2fbd72`).
//!
//! The end (`koniec_gry`) is decided by the Victory phase of `advance_turn`. Together with it we store [`GameEndStats`]
//! at the moment of the decision (turn, Power share, era, civilization), because the state changes after the turn ends.
//! There are no victory rules here: only the transfer of the data into the DTO.
//!
//! Gaps: the web also shows the screen after losing the last city in a battle (`gra/src/main.ts:34027`, a separate
//! defeat check outside the end-of-turn block). The port has no such call, so that defeat does not appear here until the rule is
//! wired (gameplay, D6). The `nauka` branch is unreachable because the pin never sets `rakietaWystrzelona`.
//! The era (`epoka`) is a gap too: `PlayableState` tracks no research, so the human era is only derived from the start
//! era (`DerivedFromStartEra`, `turn_war_epoch.rs`, KNOWN_GAPS[0]). The stats therefore carry no era, and the DTO names it.

use super::playable::PlayableState;
use super::victory::VictoryKind;
use civ_view_model::{
    GameEndDto, GameEndKind, GAP_GAME_END_CYWILIZACJA, GAP_GAME_END_EPOKA, GAP_GAME_END_TURA,
    GAP_GAME_END_UDZIAL_MOCY,
};

/// Screen data saved at the decision (`#[serde(skip)]` in the state, like `koniec_gry`).
#[derive(Debug, Clone, PartialEq)]
pub struct GameEndStats {
    /// Turn in which the outcome was decided (web `turn`).
    pub tura: u32,
    /// Share of the player's Power, 0..1 (web `powerShare`); always computed, shown in the DTO for dominacja only.
    pub udzial_mocy: f64,
    /// Era of the player (1 = Stone, web `player.era`). `None` while `PlayableState` does not track the era: the
    /// human era is derived from the start era, so it is not stored as if it were the player's state, and the DTO
    /// names `epoka` as a gap.
    pub epoka: Option<i64>,
    /// Civilization type of the player (human seat; web `player.civType`).
    pub cywilizacja: String,
}

// `Eq` assumes the Power inputs are not NaN: `power_share` propagates NaN (victory.rs test
// `power_share_propaguje_nan_jak_math_max`), so a NaN `udzial_mocy` would not equal itself. The Power inputs come
// from `objective_power_for_owner`; the caller of `impl Eq` relies on that producer staying finite.
impl Eq for GameEndStats {}

/// Era labels of the web (`victoryScreen.ts:208`, `main.ts:43489`); index 0 is empty, as in the web.
const ERA_LABELS: [&str; 4] = ["", "Kamień", "Brąz", "Żelazo"]; // i18n-allow: game era labels from the web table

fn era_label(era: i64) -> Option<String> {
    let label = match usize::try_from(era) {
        Ok(index) => match ERA_LABELS.get(index) {
            Some(label) => (*label).to_owned(),
            // Web: `eraLabels[era] ?? 'Epoka ' + era` for an era outside the table.
            None => format!("Epoka {era}"), // i18n-allow: web fallback label
        },
        Err(_) => String::new(),
    };
    (!label.is_empty()).then_some(label)
}

fn kind_of(rodzaj: VictoryKind) -> GameEndKind {
    match rodzaj {
        VictoryKind::Dominacja => GameEndKind::Dominacja,
        VictoryKind::Nauka => GameEndKind::Nauka,
        VictoryKind::Przegrana => GameEndKind::Przegrana,
    }
}

/// End-of-game answer for the state: `None` while the game runs. Fields without data are omitted and named in `gaps`.
pub fn game_end_dto(state: &PlayableState) -> Option<GameEndDto> {
    let result = state.koniec_gry?;
    let kind = kind_of(result.rodzaj);
    let stats = state.koniec_gry_stats.as_ref();
    let is_dominacja = kind == GameEndKind::Dominacja;

    let tura = stats.map(|s| s.tura);
    let udzial_mocy = stats.filter(|_| is_dominacja).map(|s| s.udzial_mocy);
    let epoka = stats.and_then(|s| s.epoka).and_then(era_label);
    let cywilizacja = stats
        .map(|s| s.cywilizacja.trim().to_owned())
        .filter(|name| !name.is_empty());

    let mut gaps = Vec::new();
    if tura.is_none() {
        gaps.push(GAP_GAME_END_TURA.to_owned());
    }
    if is_dominacja && udzial_mocy.is_none() {
        gaps.push(GAP_GAME_END_UDZIAL_MOCY.to_owned());
    }
    if epoka.is_none() {
        gaps.push(GAP_GAME_END_EPOKA.to_owned());
    }
    if cywilizacja.is_none() {
        gaps.push(GAP_GAME_END_CYWILIZACJA.to_owned());
    }

    Some(GameEndDto {
        rodzaj: kind,
        tura,
        udzial_mocy,
        epoka,
        cywilizacja,
        gaps,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn era_labels_follow_web_table() {
        assert_eq!(era_label(1).as_deref(), Some("Kamień")); // i18n-allow: game era label
        assert_eq!(era_label(3).as_deref(), Some("Żelazo")); // i18n-allow: game era label
        assert_eq!(era_label(0), None);
        assert_eq!(era_label(7).as_deref(), Some("Epoka 7")); // i18n-allow: web fallback label
        assert_eq!(era_label(-1), None);
    }

    #[test]
    fn kinds_map_one_to_one() {
        assert_eq!(kind_of(VictoryKind::Dominacja), GameEndKind::Dominacja);
        assert_eq!(kind_of(VictoryKind::Nauka), GameEndKind::Nauka);
        assert_eq!(kind_of(VictoryKind::Przegrana), GameEndKind::Przegrana);
    }
}
