//! R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231: disbanding one human unit, port of web
//! `disbandPlayerUnit` (`gra/src/main.ts:7327-7388` @ `07d2fbd72`).
//!
//! Effects mirrored on [`PlayableState`]:
//! - manpower of the unit's recruitment cost goes back to the empire pool with the web
//!   `refundManpowerToEmpire` rules (`recruitment::manpower`, cities with free room, sorted by room);
//!   gold is never refunded;
//! - the unit leaves `units` after its planned march is dropped (forced, as in web `clearPlayerUnitSelection(true)`),
//!   the selection is cleared when it pointed at the unit, and its side records are removed
//!   (`drop_unit_records`);
//! - when the unit was besieging a city and no other unit still besieges it, the siege ends
//!   (web `endMapSiege`) unless an owner of the besieging side has a unit adjacent to the city.
//!
//! Gaps against the web (documented, not silently skipped):
//! - stock refund (web `disbandStockRefundCredit`, 100% of `stockPaid`): the port does not record
//!   `stockPaid` per unit (see `ai_turn_purchase`), so a disbanded unit has no trace and refunds nothing,
//!   which is also the web result for a unit without a trace;
//! - garrison sync (web `syncGarnizonForCity`): the port state has no garrison flag;
//! - siege besieger fallback (web `siegeBesiegerByCity`): only `oblegajacyOwnerId` is read;
//! - siege battle guard (NOT in web `disbandPlayerUnit`): [`refuse_during_siege_battle`] refuses with
//!   `SiegeBattleInProgress` while a siege battle is active, because the port keeps the battle as its own
//!   state (`ActiveSiegeBattle`: `anchor_unit_id`, attacker/defender rosters) that a removed unit would leave
//!   dangling. This is a deliberate divergence, not a parity claim; the owner may instead drop the guard.
//! - UI hints and the stack/army refresh of the web view (no UI in the engine).

use crate::domain::ai_turn_core::owner_epoch;
use crate::domain::city_capture_apply::end_map_siege_state;
use crate::domain::pathfinding::ruch_jednostek::hex_distance;
use crate::domain::playable::{base_type_id, PlayableError, PlayableState, HUMAN_PLAYER_ID};
use crate::domain::recruitment::manpower::{
    civ_manpower_max_mult, civ_manpower_mults, refund_manpower_to_empire,
    unit_manpower_cost_for_type, ManpowerCity,
};
use crate::domain::siege_battle_apply::ActiveSiegeBattle;
use crate::domain::CityId;

/// Web `disbandPlayerUnit(unitId)`: removes a human unit and returns its manpower to the empire pool.
///
/// Refusals leave the state untouched: an unknown unit is `UnitNotFound`, a unit of another owner is
/// `UnitNotOwned` (web `if (u.ownerId !== 0) return false`).
pub fn disband_player_unit(state: &mut PlayableState, unit_id: u64) -> Result<(), PlayableError> {
    let unit = state
        .units
        .iter()
        .find(|unit| unit.id.get() == unit_id)
        .ok_or(PlayableError::UnitNotFound(unit_id))?;
    if unit.owner_id != HUMAN_PLAYER_ID {
        return Err(PlayableError::UnitNotOwned(unit_id));
    }
    let unit_key = unit.id;
    let type_id = state
        .economy
        .units
        .get(&unit_id)
        .and_then(|record| record.type_id.clone())
        .unwrap_or_else(|| base_type_id(unit.kind).to_owned());
    let besieged_city: Option<CityId> = state.oblega_city_by_unit.get(&unit_key).copied();

    refund_unit_manpower(state, &type_id);

    state.clear_planned_march_for_unit(unit_key, true);
    if state.selected_unit_id == Some(unit_id) {
        state.selected_unit_id = None;
    }
    state.units.retain(|unit| unit.id != unit_key);
    state.drop_unit_records(unit_id);

    if let Some(city_id) = besieged_city {
        end_siege_if_unattended(state, city_id);
    }
    Ok(())
}

/// Guard of `PlayableGame::disband_unit`: while a siege battle is active the disband is refused with
/// `SiegeBattleInProgress` (the same error as the other map commands gated by the siege battle).
/// Deliberate divergence from web, see the module header (gaps).
pub fn refuse_during_siege_battle(battle: Option<&ActiveSiegeBattle>) -> Result<(), PlayableError> {
    match battle {
        Some(battle) => Err(PlayableError::SiegeBattleInProgress {
            city_id: battle.city_id,
        }),
        None => Ok(()),
    }
}

/// Web `refundManpowerToEmpire(cities, 0, ep, mpRefund, maxMult)` with `mpRefund` taken from the unit type.
/// Only a non-zero refund rewrites the per-city manpower record (web writes `c.manpower` in the same loop).
fn refund_unit_manpower(state: &mut PlayableState, type_id: &str) {
    let epoch = owner_epoch(state, HUMAN_PLAYER_ID);
    let max_mult = civ_manpower_max_mult(None);
    let cost_mult = civ_manpower_mults(None).0;
    let refund = unit_manpower_cost_for_type(Some(type_id), epoch, max_mult, cost_mult);
    if refund <= 0.0 {
        return;
    }
    let owner = i64::try_from(HUMAN_PLAYER_ID.get()).unwrap_or(i64::MAX);
    let city_ids: Vec<u64> = state.cities.iter().map(|city| city.id.get()).collect();
    let mut cities: Vec<ManpowerCity> = manpower_cities(state);
    refund_manpower_to_empire(&mut cities, owner, epoch, refund, max_mult);
    for (city_id, row) in city_ids.iter().zip(&cities) {
        match row.manpower {
            Some(value) => {
                state.economy.manpower_by_city.insert(*city_id, value);
            }
            None => {
                state.economy.manpower_by_city.remove(city_id);
            }
        }
    }
}

/// Manpower view of the session cities (same field mapping as the AI purchase adapter).
fn manpower_cities(state: &PlayableState) -> Vec<ManpowerCity> {
    state
        .cities
        .iter()
        .map(|city| ManpowerCity {
            id: city.id.get().to_string(),
            owner_id: i64::try_from(city.owner_id.get()).unwrap_or(i64::MAX),
            population: f64::from(city.population),
            manpower: state.economy.manpower_by_city.get(&city.id.get()).copied(),
            q: i32::from(city.position.x()),
            r: i32::from(city.position.y()),
            oblegane: Some(state.oblegane.contains(&city.id)),
        })
        .collect()
}

/// Web tail of `disbandPlayerUnit` (`main.ts:7347-7360`): when no unit besieges the city any more and the
/// city is still marked `oblegane`, the siege ends unless a unit of its besieger is adjacent to the city.
fn end_siege_if_unattended(state: &mut PlayableState, city_id: CityId) {
    if state
        .oblega_city_by_unit
        .values()
        .any(|city| *city == city_id)
    {
        return;
    }
    if !state.oblegane.contains(&city_id) {
        return;
    }
    let Some(city) = state.cities.iter().find(|city| city.id == city_id) else {
        return;
    };
    let city_q = i32::from(city.position.x());
    let city_r = i32::from(city.position.y());
    let besieger = state
        .siege_city
        .get(&city_id)
        .and_then(|siege| siege.oblegajacy_owner_id);
    let adjacent = besieger.is_some_and(|owner| {
        state.units.iter().any(|unit| {
            unit.owner_id == owner
                && hex_distance(
                    i32::from(unit.position.x()),
                    i32::from(unit.position.y()),
                    city_q,
                    city_r,
                ) == 1
        })
    });
    if !adjacent {
        end_map_siege_state(state, city_id);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
    use crate::domain::playable::{
        MovementPoints, PlayableGame, PlayableUnit, PlayableUnitKind, StartGameParams,
    };
    use crate::domain::playable::{
        PlayableCity, PlayablePlayer, PlayableReplaceUnit, PlayableTerrain,
    };
    use crate::domain::recruitment::manpower::city_manpower_max;
    use crate::domain::siege_surrender::PlayableCitySiege;
    use crate::domain::types::PositionDto;
    use crate::domain::{PlayerId, UnitId};

    const DISBANDED: u64 = 5_001;
    const ENEMY: u64 = 9_002;
    const CITY: u64 = 900;

    fn start_state() -> PlayableState {
        PlayableGame::new_with_founded_start_city(StartGameParams::default())
            .expect("start scenario")
            .state()
            .clone()
    }

    fn unit(id: u64, owner: u64, q: u16, r: u16) -> PlayableUnit {
        PlayableUnit {
            id: UnitId::new(id),
            owner_id: PlayerId::new(owner),
            kind: PlayableUnitKind::Warrior,
            position: PositionDto::new(q, r),
            movement: MovementPoints::from(1_u8),
            movement_max: MovementPoints::from(1_u8),
            selected: false,
        }
    }

    fn human_city_ids(state: &PlayableState) -> Vec<u64> {
        state
            .cities
            .iter()
            .filter(|city| city.owner_id == HUMAN_PLAYER_ID)
            .map(|city| city.id.get())
            .collect()
    }

    #[test]
    fn disband_returns_the_unit_manpower_cost_capped_by_city_room() {
        let mut state = start_state();
        state
            .units
            .push(unit(DISBANDED, HUMAN_PLAYER_ID.get(), 1, 1));
        let cities = human_city_ids(&state);
        assert!(!cities.is_empty(), "start scenario has a human city");
        for city in &cities {
            state.economy.manpower_by_city.insert(*city, 0.0);
        }

        disband_player_unit(&mut state, DISBANDED).expect("own unit disbands");

        let epoch = owner_epoch(&state, HUMAN_PLAYER_ID);
        let cost = unit_manpower_cost_for_type(Some("Wojownik"), epoch, 1.0, 1.0); // i18n-allow: fixture data from the game catalogue
        assert!(cost > 0.0, "warrior has a manpower cost in the data");
        let total_cap: f64 = state
            .cities
            .iter()
            .filter(|city| city.owner_id == HUMAN_PLAYER_ID)
            .map(|city| city_manpower_max(f64::from(city.population), epoch, 1.0))
            .sum();
        let total_after: f64 = cities
            .iter()
            .map(|city| {
                state
                    .economy
                    .manpower_by_city
                    .get(city)
                    .copied()
                    .unwrap_or(0.0)
            })
            .sum();
        assert_eq!(total_after, cost.min(total_cap));
        assert!(state.units.iter().all(|unit| unit.id.get() != DISBANDED));
    }

    #[test]
    fn last_besieger_leaving_ends_the_siege_when_no_besieger_is_adjacent() {
        let mut state = start_state();
        let city = state.cities[0].id;
        state.cities[0].position = PositionDto::new(10, 10);
        state
            .units
            .push(unit(DISBANDED, HUMAN_PLAYER_ID.get(), 0, 0));
        state.units.push(unit(ENEMY, 2, 0, 1));
        state.oblegane.insert(city);
        state
            .oblega_city_by_unit
            .insert(UnitId::new(DISBANDED), city);
        state.siege_city.insert(
            city,
            PlayableCitySiege {
                oblegajacy_owner_id: Some(PlayerId::new(2)),
                ..PlayableCitySiege::default()
            },
        );

        disband_player_unit(&mut state, DISBANDED).expect("own unit disbands");

        assert!(!state.oblegane.contains(&city));
        assert!(state.oblega_city_by_unit.is_empty());
    }

    #[test]
    fn siege_holds_when_the_besieger_is_adjacent_to_the_city() {
        let mut state = start_state();
        let city = state.cities[0].id;
        state.cities[0].position = PositionDto::new(10, 10);
        state
            .units
            .push(unit(DISBANDED, HUMAN_PLAYER_ID.get(), 0, 0));
        state.units.push(unit(ENEMY, 2, 10, 11));
        state.oblegane.insert(city);
        state
            .oblega_city_by_unit
            .insert(UnitId::new(DISBANDED), city);
        state.siege_city.insert(
            city,
            PlayableCitySiege {
                oblegajacy_owner_id: Some(PlayerId::new(2)),
                ..PlayableCitySiege::default()
            },
        );

        disband_player_unit(&mut state, DISBANDED).expect("own unit disbands");

        assert!(state.oblegane.contains(&city));
    }

    fn add_unit(st: &mut PlayableState, id: u64, owner: u64, pos: (u16, u16)) {
        st.units.push(PlayableUnit {
            id: UnitId::new(id),
            owner_id: PlayerId::new(owner),
            kind: PlayableUnitKind::Warrior,
            position: PositionDto::new(pos.0, pos.1),
            movement: 1u8.into(),
            movement_max: 1u8.into(),
            selected: false,
        });
        st.economy.units.insert(
            id,
            PlayableReplaceUnit {
                type_id: Some("Wojownik".to_owned()), // i18n-allow: fixture data from the game catalogue
                ..PlayableReplaceUnit::default()
            },
        );
    }

    fn storm_game() -> PlayableGame {
        let mut st = PlayableGame::new(StartGameParams {
            seed: 11,
            ..StartGameParams::default()
        })
        .expect("start")
        .state()
        .clone();
        for t in &mut st.map.tiles {
            t.terrain = PlayableTerrain::Plains;
            t.passable = true;
        }
        st.units.clear();
        st.economy.units.clear();
        st.players.push(PlayablePlayer {
            id: PlayerId::new(101),
            name: "wrog".into(), // i18n-allow: fixture data from the game catalogue
            civilization: "rzymianie".into(), // i18n-allow: fixture data from the game catalogue
            is_human: false,
        });
        st.war.diplomacy.set_relation(
            CivilizationPair::new(PlayerId::new(1), PlayerId::new(101)),
            Relation::new(50.0, 50.0, RelationStatus::War),
        );
        st.cities.push(PlayableCity {
            id: CityId::new(CITY),
            owner_id: PlayerId::new(101),
            name: "Twierdza".into(), // i18n-allow: fixture data from the game catalogue
            position: PositionDto::new(4, 3),
            is_capital: false,
            population: 3,
            culture: 0,
        });
        st.stores
            .buildings_by_city
            .insert(CITY, vec!["palisada".to_owned()]); // i18n-allow: fixture data from the game catalogue
        st.oblegane.insert(CityId::new(CITY));
        for i in 0..5 {
            add_unit(&mut st, 7001 + i, 1, (5, 3));
        }
        add_unit(&mut st, 8001, 101, (4, 3));
        PlayableGame::from_state(st)
    }

    #[test]
    fn disband_refused_during_siege_battle_leaves_state_unchanged() {
        let mut g = storm_game();
        g.start_siege_storm(CITY, 7001).expect("start");
        assert!(g.siege_battle().is_some(), "siege battle is active");
        let before = g.state().clone();
        let e = g
            .disband_unit(7002)
            .expect_err("disband is refused during a siege battle");
        assert!(
            matches!(e, PlayableError::SiegeBattleInProgress { city_id: CITY }),
            "{e:?}"
        );
        assert_eq!(g.state(), &before, "state is unchanged");
    }
}
