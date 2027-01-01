//! Click on a visible foreign city with no unit selected: the choice
//! "information or diplomacy?" (R-CLAUDE-R3D-D2-FOREIGN-CITY-CLICK-20270101;
//! web `main.ts:13289-13305` and `:32613-32623` @07d2fbd72, window
//! `gra/src/ui/cityForeignPick.ts`).
//!
//! The web shows `showCityForeignPick` over the map. Here the window is in
//! `main`, so the click goes there as an event:
//!
//! [`super::map_click::run_click`] -> [`ToMain::Open`] -> event
//! [`FOREIGN_CITY_PICK_EVENT`] -> `frontend-v2/src/controller/foreignCityPick.ts`
//! -> command `gpu3d_input` with the answer of `main`, which [`super::city_pick::answer`]
//! reads. The choice shares the gate of the choice "city or unit?"
//! ([`super::city_pick::CityPickGate`]), so the map takes no click while it is
//! open, and a click on the map cancels it, as in the web.
//!
//! A city in the fog gives only its hint ([`super::hint`]), never this choice.

use civ_engine::domain::playable::{PlayableCity, PlayableState};
use serde::Serialize;

/// Event for the `main` window; payload [`ToMain`].
pub const FOREIGN_CITY_PICK_EVENT: &str = "map3d://foreign-city-pick";

/// What the web gives `offerForeignCityInteraction`, with the number of the
/// click ([`super::city_pick::CityPickGate`]) and the session it belongs to.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ForeignCityPick {
    /// Number of the click.
    pub id: u64,
    pub session_generation: u64,
    pub city_id: u64,
    pub city_name: String,
    pub city_population: u32,
    /// Hex of the city (`city.q`, `city.r` in the web): `main` opens the hex panel of it with "information".
    pub q: u16,
    pub r: u16,
    /// `ownerDiploLabel(ownerId)`: the civilization of the owner, as `main`
    /// shows it.
    pub civ_name: String,
    /// `!isBarbarian(ownerId)`. The state has no barbarians (`map_click.rs`,
    /// `at_war_with`), so this is always `true` here.
    pub diplomacy_available: bool,
}

impl ForeignCityPick {
    /// The values of `city` in `state`; `None` when its owner is not a player
    /// of the state.
    #[must_use]
    pub fn new(
        (id, session_generation): (u64, u64),
        state: &PlayableState,
        city: &PlayableCity,
    ) -> Option<Self> {
        let owner = state.players.iter().find(|p| p.id == city.owner_id)?;
        Some(Self {
            id,
            session_generation,
            city_id: city.id.get(),
            city_name: city.name.clone(),
            city_population: city.population,
            q: city.position.x(),
            r: city.position.y(),
            civ_name: owner.civilization.clone(),
            diplomacy_available: true,
        })
    }
}

/// Payload of [`FOREIGN_CITY_PICK_EVENT`].
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum ToMain {
    Open { pick: Box<ForeignCityPick> },
    Close { id: u64 },
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn payload_names_the_kind_and_the_camel_case_fields() {
        let pick = ForeignCityPick {
            id: 3,
            session_generation: 7,
            city_id: 11,
            city_name: "Ostia".to_owned(),
            city_population: 2,
            q: 128,
            r: 60,
            civ_name: "Rome".to_owned(),
            diplomacy_available: true,
        };
        let open = serde_json::to_value(ToMain::Open {
            pick: Box::new(pick),
        })
        .expect("serializes");
        assert_eq!(open["kind"], "open");
        assert_eq!(open["pick"]["sessionGeneration"], 7);
        assert_eq!(open["pick"]["q"], 128);
        assert_eq!(open["pick"]["r"], 60);
        assert_eq!(open["pick"]["civName"], "Rome");
        assert_eq!(open["pick"]["diplomacyAvailable"], true);
        let close = serde_json::to_value(ToMain::Close { id: 3 }).expect("serializes");
        assert_eq!(close, serde_json::json!({ "kind": "close", "id": 3 }));
    }
}
