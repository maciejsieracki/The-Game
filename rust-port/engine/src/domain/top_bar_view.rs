//! R-CLAUDE-R3D-D3-PASEK-GORNY-DTO-20261231: values of the top HUD bar for the active seat (web `buildHudStateRaw`,
//! `gra/src/main.ts:22225` @ pin `07d2fbd72`; `HudState` fields `gra/src/ui/hud.ts:91`).
//!
//! Read rules, matching the web:
//! * `tura` = `turn` (web `main.ts:22457`);
//! * `zloto` = `floor(skarbiec)` (web `main.ts:22408`). The engine keeps the human seat's treasury in
//!   `economy.treasury` (see `set_human_treasury`); for any other seat the field is omitted with the gap
//!   [`GAP_ZLOTO_FOTEL_OBCY`];
//! * `ludnosc` = sum of `population` over the seat's cities (web `pop`, `main.ts:22436`);
//! * `osiedla` = number of the seat's cities (web `pc.length`, `main.ts:22455`); `osiedlaMax` = constant `99` (web `main.ts:22456`).
//!
//! Fields without engine state are listed by [`civ_view_model::KNOWN_TOP_BAR_GAPS`]; they are never zeroed.

use civ_view_model::{TopBarDto, GAP_ZLOTO_FOTEL_OBCY, KNOWN_TOP_BAR_GAPS, OSIEDLA_MAX_WEB};

use crate::domain::playable::{PlayableState, HUMAN_PLAYER_ID};
use crate::domain::PlayerId;

/// Bar values for seat `viewer` (web `buildHudState(ownerId)` with `ownerId = ME()`).
///
/// # Errors
/// Returns an error when the human seat's treasury is not a finite number (a corrupt state; the web never produces
/// one, so the port does not substitute zero).
pub fn top_bar_dto(state: &PlayableState, viewer: PlayerId) -> Result<TopBarDto, String> {
    let zloto = if viewer == HUMAN_PLAYER_ID {
        let treasury = state.economy.treasury;
        if !treasury.is_finite() {
            return Err(format!(
                "top_bar: treasury of seat {} is not a finite number",
                viewer.get()
            ));
        }
        Some(treasury.floor() as i64)
    } else {
        None
    };

    let mut ludnosc: u64 = 0;
    let mut osiedla: u32 = 0;
    for city in state.cities.iter().filter(|c| c.owner_id == viewer) {
        ludnosc += u64::from(city.population);
        osiedla += 1;
    }

    let mut gaps: Vec<String> = KNOWN_TOP_BAR_GAPS
        .iter()
        .filter(|g| **g != GAP_ZLOTO_FOTEL_OBCY)
        .map(|g| (*g).to_owned())
        .collect();
    if zloto.is_none() {
        // The foreign-seat treasury gap is the last entry of the table, so it is appended last.
        gaps.push(GAP_ZLOTO_FOTEL_OBCY.to_owned());
    }

    Ok(TopBarDto {
        tura: state.turn,
        zloto,
        ludnosc,
        osiedla,
        osiedla_max: OSIEDLA_MAX_WEB,
        gaps,
    })
}
