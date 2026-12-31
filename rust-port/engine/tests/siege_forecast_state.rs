//! R-CLAUDE-R3D-D3-LICZNIK-PODDANIA-DTO-20261231: odczyt prognozy poddania ze stanu playable
//! ([`siege_surrender_turns_for_city`]). Wartości z czystej funkcji `turns_until_siege_surrender` (wektory weba w
//! `siege_forecast_web_vectors.rs`); tu sprawdzamy, że wejścia są zebrane tak jak w webie: garnizon = jednostki
//! właściciela na heksie miasta (bez cywilów i bez `hp <= 0`), zapasy = `getCityFood`, start głodu i pending z miasta.

use civ_engine::domain::playable::{
    PlayableCity, PlayableGame, PlayablePlayer, PlayableReplaceUnit, PlayableState, PlayableUnit,
    PlayableUnitKind, StartGameParams,
};
use civ_engine::domain::siege_forecast::{
    siege_surrender_turns_for_city, turns_until_siege_surrender, ForecastCity, ForecastCtx,
    ForecastUnit, SiegeForecastError,
};
use civ_engine::domain::siege_surrender::{glod_wojska_hp_frac, PlayableCitySiege};
use civ_engine::{CityId, PlayerId, PositionDto, UnitId};

const CITY: u64 = 900;
const OWNER: u64 = 1;
const ENEMY: u64 = 2;

fn base_state() -> PlayableState {
    let mut st = PlayableGame::new(StartGameParams::default())
        .expect("start")
        .state()
        .clone();
    st.cities.clear();
    st.units.clear();
    st.economy.units.clear();
    st.oblegane.clear();
    st.siege_city.clear();
    st.players.clear();
    for owner in [OWNER, ENEMY] {
        st.players.push(PlayablePlayer {
            id: PlayerId::new(owner),
            name: format!("p{owner}"),
            civilization: "grecy".into(),
            is_human: owner == OWNER,
        });
    }
    st.cities.push(PlayableCity {
        id: CityId::new(CITY),
        owner_id: PlayerId::new(OWNER),
        name: "Test".into(),
        position: PositionDto::new(4, 4),
        is_capital: true,
        population: 4,
        culture: 0,
    });
    st
}

fn add_unit(st: &mut PlayableState, id: u64, owner: u64, q: u16, r: u16, hp: f64, hp_max: f64) {
    st.units.push(PlayableUnit {
        id: UnitId::new(id),
        owner_id: PlayerId::new(owner),
        kind: PlayableUnitKind::Warrior,
        position: PositionDto::new(q, r),
        movement: 1u8.into(),
        movement_max: 1u8.into(),
        selected: false,
    });
    st.economy.units.insert(
        id,
        PlayableReplaceUnit {
            hp: Some(hp),
            hp_max: Some(hp_max),
            ..PlayableReplaceUnit::default()
        },
    );
}

fn besiege(st: &mut PlayableState, food: f64, pending: bool, start: Option<f64>) {
    st.oblegane.insert(CityId::new(CITY));
    st.siege_city.insert(
        CityId::new(CITY),
        PlayableCitySiege {
            oblegajacy_owner_id: Some(PlayerId::new(ENEMY)),
            siege_capitulation_pending: pending,
            siege_starve_start_max_hp: start,
            magazyn_zywnosci: Some(food),
            ..PlayableCitySiege::default()
        },
    );
}

fn forecast(st: &PlayableState) -> Option<i64> {
    siege_surrender_turns_for_city(st, CityId::new(CITY)).expect("known city")
}

#[test]
fn unbesieged_city_has_no_forecast() {
    let st = base_state();
    assert_eq!(forecast(&st), None);
}

#[test]
fn unknown_city_is_an_error_not_a_zero() {
    let st = base_state();
    assert_eq!(
        siege_surrender_turns_for_city(&st, CityId::new(4242)),
        Err(SiegeForecastError::UnknownCity(4242))
    );
}

#[test]
fn empty_city_with_no_food_surrenders_in_two_turns() {
    // Web: bez garnizonu, zapasy 0 -> 2 (flaga + nastepny tick).
    let mut st = base_state();
    besiege(&mut st, 0.0, false, None);
    assert_eq!(forecast(&st), Some(2));
}

#[test]
fn pending_capitulation_is_one_turn() {
    let mut st = base_state();
    besiege(&mut st, 50.0, true, None);
    assert_eq!(forecast(&st), Some(1));
}

#[test]
fn food_is_counted_against_population_only_without_garrison_flag() {
    // Web: zapasy 10, zuzycie 4 (ludnosc 4, garnizon 0), bez garnizonu -> ceil(10/4)+1 = 4.
    let mut st = base_state();
    besiege(&mut st, 10.0, false, None);
    assert_eq!(forecast(&st), Some(4));
}

#[test]
fn garrison_hunger_matches_the_pure_forecast_with_the_same_inputs() {
    // Garnizon: jednostka wlasciciela na heksie miasta (pelne HP) oraz wrogi i martwy, ktorzy nie licza sie.
    let mut st = base_state();
    add_unit(&mut st, 10, OWNER, 4, 4, 10.0, 10.0);
    add_unit(&mut st, 11, ENEMY, 4, 4, 10.0, 10.0);
    add_unit(&mut st, 12, OWNER, 4, 4, 0.0, 10.0);
    add_unit(&mut st, 13, OWNER, 5, 4, 10.0, 10.0);
    besiege(&mut st, 0.0, false, None);
    let frac = glod_wojska_hp_frac(&st.params.difficulty).expect("difficulty");
    let expected = turns_until_siege_surrender(
        &ForecastCity {
            population: 4.0,
            garnizon: None,
            oblegane: true,
            siege_capitulation_pending: false,
            siege_starve_start_max_hp: None,
        },
        &ForecastCtx {
            food: 0.0,
            hp_frac: frac,
            garrison: vec![ForecastUnit {
                hp: Some(10.0),
                hp_max: 10.0,
            }],
        },
    );
    assert_eq!(forecast(&st), expected);
    assert!(
        expected.is_some_and(|t| t >= 2),
        "garrison adds hunger turns: {expected:?}"
    );
}

#[test]
fn recorded_hunger_start_is_used_as_the_surrender_base() {
    // Start glodu zapisany (100 HP), obecne 10 HP z 10 -> sumaHP/start = 0,1 < 0,5: kapitulacja w pierwszym ticku.
    let mut st = base_state();
    add_unit(&mut st, 10, OWNER, 4, 4, 10.0, 10.0);
    besiege(&mut st, 0.0, false, Some(100.0));
    assert_eq!(forecast(&st), Some(1));
}
