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

#[cfg(test)]
mod tests {
    use super::top_bar_dto;
    use crate::domain::playable::{
        PlayableCity, PlayableGame, StartGameParams, FOUNDING_CITY_POPULATION, HUMAN_PLAYER_ID,
    };
    use crate::domain::{CityId, PlayerId, PositionDto};

    const AI_SEAT: u64 = 2;

    fn city(id: u64, owner: PlayerId, population: u32) -> PlayableCity {
        PlayableCity {
            id: CityId::new(id),
            owner_id: owner,
            name: format!("city-{id}"),
            position: PositionDto::new(0, 0),
            is_capital: false,
            population,
            culture: 0,
        }
    }

    /// Two seats: the human seat (1) owns cities of population 3, 5 and 7; the AI seat (2) owns one of population 100.
    /// Expected values follow web `buildHudStateRaw` (`gra/src/main.ts:22251-22255`, pin `07d2fbd72`):
    /// `pc = cities.filter(c => isMe(c.ownerId))`, `pop = pc.reduce(... c.population)`, `osiedla = pc.length`.
    fn two_seat_game() -> PlayableGame {
        let mut game = PlayableGame::new(StartGameParams {
            seed: 11,
            ..StartGameParams::default()
        })
        .expect("scenario");
        let human = HUMAN_PLAYER_ID;
        let ai = PlayerId::new(AI_SEAT);
        let state = game.state_mut_for_test();
        state.cities.clear();
        state.cities.push(city(1, human, 3));
        state.cities.push(city(2, ai, 100));
        state.cities.push(city(3, human, 5));
        state.cities.push(city(4, human, 7));
        game
    }

    #[test]
    fn ludnosc_and_osiedla_sum_only_the_viewer_cities() {
        let game = two_seat_game();
        let dto = top_bar_dto(game.state(), HUMAN_PLAYER_ID).expect("dto");
        // web: pop = 3 + 5 + 7 = 15 (AI city of 100 excluded); osiedla = 3 cities of the viewer.
        assert_eq!(dto.ludnosc, 15);
        assert_eq!(dto.osiedla, 3);
    }

    #[test]
    fn ludnosc_and_osiedla_for_foreign_seat_count_its_own_cities() {
        let game = two_seat_game();
        let dto = top_bar_dto(game.state(), PlayerId::new(AI_SEAT)).expect("dto");
        // web: the AI seat owns one city of population 100 -> ludnosc 100, osiedla 1.
        assert_eq!(dto.ludnosc, 100);
        assert_eq!(dto.osiedla, 1);
        assert_eq!(dto.zloto, None);
    }

    #[test]
    fn seat_without_cities_has_zero_population_and_settlements() {
        let mut game = PlayableGame::new(StartGameParams {
            seed: 11,
            ..StartGameParams::default()
        })
        .expect("scenario");
        game.state_mut_for_test().cities.clear();
        let dto = top_bar_dto(game.state(), HUMAN_PLAYER_ID).expect("dto");
        assert_eq!(dto.ludnosc, 0);
        assert_eq!(dto.osiedla, 0);
        // Sanity: a freshly founded city counts with the founding population.
        game.state_mut_for_test()
            .cities
            .push(city(9, HUMAN_PLAYER_ID, FOUNDING_CITY_POPULATION));
        let dto = top_bar_dto(game.state(), HUMAN_PLAYER_ID).expect("dto");
        assert_eq!(dto.ludnosc, u64::from(FOUNDING_CITY_POPULATION));
        assert_eq!(dto.osiedla, 1);
    }
}
