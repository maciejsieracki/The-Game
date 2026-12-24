//! Click on a foreign city with a wall: "besiege or storm?"
//! (R-CLAUDE-R3D-D2-SZTURM-PRZYCISK-20261224; web `resolveEnemyCityClick`,
//! `map-attack-city.ts:106-190`, and `showCityAttackChoice`,
//! `main.ts:32524-32531` @07d2fbd72).
//!
//! The window with the choice is in `main`:
//!
//! [`super::map_click::run_click`] -> event [`CITY_ATTACK_EVENT`] ->
//! `frontend-v2/src/controller/cityAttack.ts` -> `StartSiegeStorm` through
//! `engine_command` -> [`super::siege_lead`].
//!
//! The click sends no order and changes no state. Unlike "city or unit?" the
//! choice does not cover the map: its web layer has `pointer-events: none`, so
//! the map takes clicks under it and there is no gate here.

use civ_engine::domain::playable::{PlayableCity, PlayableState};
use civ_engine::domain::playable_movement::{klucz_of, ruch_jednostka_of};
use civ_engine::domain::siege_battle_adapter_playable::siege_inputs_from_playable;
use civ_engine::domain::PlayerId;
use serde::Serialize;

/// Event for the `main` window; payload [`CityAttack`].
pub const CITY_ATTACK_EVENT: &str = "map3d://city-attack";

/// A unit of the choice (`RuntimeUnit`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AttackUnit {
    pub id: u64,
    pub owner_id: u64,
    pub type_id: String,
}

/// `MapSiegeContext` (`mapSiegeDetect.ts:12-19`) of the click. Sent only for
/// a city with a wall, so `maMur` is not a field.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CityAttack {
    pub session_generation: u64,
    pub city_id: u64,
    pub city_name: String,
    pub city_owner_id: u64,
    pub city_population: u32,
    /// `atakujacy`: the unit that storms.
    pub attacker: AttackUnit,
    /// `garnizonUnit`: the first unit of the owner on the hex of the city.
    pub garrison: Option<AttackUnit>,
}

/// `city.maMur`, from the engine's own reader of the state for a storm.
#[must_use]
pub fn has_wall(state: &PlayableState, city: &PlayableCity) -> bool {
    siege_inputs_from_playable(state, city.id.get(), None).is_ok_and(|inputs| inputs.city.ma_mur)
}

impl CityAttack {
    /// The unit `attacker` in front of `city`; `None` = no such unit.
    #[must_use]
    pub fn new(
        state: &PlayableState,
        city: &PlayableCity,
        attacker: u64,
        session_generation: u64,
    ) -> Option<Self> {
        let find = |wanted: &dyn Fn(u64, PlayerId, (i32, i32)) -> bool| {
            let mut units = state.units.iter();
            let unit = units.find(|u| wanted(u.id.get(), u.owner_id, klucz_of(u.position)))?;
            Some(AttackUnit {
                id: unit.id.get(),
                owner_id: unit.owner_id.get(),
                type_id: ruch_jednostka_of(state, unit).type_id.unwrap_or_default(),
            })
        };
        let hex = klucz_of(city.position);
        Some(Self {
            session_generation,
            city_id: city.id.get(),
            city_name: city.name.clone(),
            city_owner_id: city.owner_id.get(),
            city_population: city.population,
            attacker: find(&|id, _, _| id == attacker)?,
            garrison: find(&|_, owner, at| owner == city.owner_id && at == hex),
        })
    }
}
