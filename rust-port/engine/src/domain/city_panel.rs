//! R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223: dane panelu miasta gracza (web `showCityPanel`,
//! `gra/src/ui/cityPanel.ts:12538` @ pin `07d2fbd72`; otwarcie: `openCityPanelForPlayer`, `main.ts:7195`).
//!
//! Ten moduł NIE ma drugiej kopii reguł gry: składa istniejące funkcje i pola stanu:
//! * zasięg: `terrain::city_range_for_population` (web `cityRangeForPopulation`, `okolica.ts:46`);
//! * budynki: `stores.buildings_by_city` (web `getBuiltBuildingIds`, `main.ts:30814`);
//! * garnizon: `order_effects_lane::count_law_garrison_on_city_hex` (web `unitsOnCityHexForLaw`, `armyMerge.ts:1207`);
//! * populacja, nazwa, heks, właściciel: pola `PlayableCity`.
//!
//! What is NOT here is listed in [`CityPanelDto::gaps`]: yields and the food balance (`computeView`, `cityPanel.ts:1283`),
//! population growth, the production queue (the state carries it, wiring: D3-31), culture, religion and the
//! construction of buildings (the build queue). These data are neither computed nor zeroed. The list `built_building_ids`
//! exists, but it gives only finished buildings (`stores.buildings_by_city`); the gap [`GAP_BUDYNKI_BUDOWA`] is about
//! the construction itself.
//!
//! Kto może zobaczyć panel, decyduje most (`bridge::city_panel_for_seat`): tylko miasto aktywnego fotela.

use civ_view_model::{
    CityId, CityPanelDto, HexCoord, IdOutOfRange, PlayerId as VmPlayerId, GAP_BUDYNKI_BUDOWA,
    GAP_KOLEJKA_PRODUKCJI, GAP_KULTURA, GAP_PLONY_BILANS, GAP_POPULACJA_W_TURZE, GAP_RELIGIA,
    GAP_ZYWNOSC_WZROST,
};

use crate::domain::order_effects_lane::{count_law_garrison_on_city_hex, LawGarrisonUnit};
use crate::domain::playable::PlayableState;
use crate::domain::terrain::city_range_for_population;

/// Błąd budowy panelu miasta.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum CityPanelError {
    /// Brak miasta o tym id w stanie.
    UnknownCity(u64),
    /// Id miasta albo właściciela przekracza zakres bezpieczny dla JSON (`<= 2^53 - 1`).
    IdOutOfRange(IdOutOfRange),
}

impl std::fmt::Display for CityPanelError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::UnknownCity(id) => write!(f, "unknown city {id}"),
            Self::IdOutOfRange(e) => write!(f, "id out of range: {}", e.value),
        }
    }
}

/// Luki tej odpowiedzi, w kolejności tabeli raportu. Wszystkie dane poza tymi polami są w tej odpowiedzi policzone.
const PANEL_GAPS: [&str; 7] = [
    GAP_KOLEJKA_PRODUKCJI,
    GAP_PLONY_BILANS,
    GAP_ZYWNOSC_WZROST,
    GAP_POPULACJA_W_TURZE,
    GAP_KULTURA,
    GAP_RELIGIA,
    GAP_BUDYNKI_BUDOWA,
];

/// Panel miasta o `city_id` ze stanu (bez sprawdzania właściciela; ten warunek jest w moście).
///
/// # Errors
///
/// [`CityPanelError::UnknownCity`] gdy brak miasta; [`CityPanelError::IdOutOfRange`] gdy id nie mieści się w JSON.
pub fn city_panel_dto(state: &PlayableState, city_id: u64) -> Result<CityPanelDto, CityPanelError> {
    let city = state
        .cities
        .iter()
        .find(|c| c.id.get() == city_id)
        .ok_or(CityPanelError::UnknownCity(city_id))?;
    let vm_city = CityId::try_new(city.id.get()).map_err(CityPanelError::IdOutOfRange)?;
    let vm_owner =
        VmPlayerId::try_new(city.owner_id.get()).map_err(CityPanelError::IdOutOfRange)?;
    let population = f64::from(city.population);
    // Web `getBuiltBuildingIds` = `cityBuilt.get(id) ?? []`: brak wpisu = pusta lista (luka: `GAP_BUDYNKI_BUDOWA`).
    let built_building_ids = state
        .stores
        .buildings_by_city
        .get(&city.id.get())
        .cloned()
        .unwrap_or_default();
    // Web `gCount` (`cityPanel.ts:3490`, użycie `:3495`) = `getUnitsAt(q, r).length` (`main.ts:9335-9338`) = `unitsOnCityHexForLaw`:
    // jednostki właściciela miasta na jego heksie bez oblegających; ukryte w garnizonie też się liczą. Jednostka,
    // której właściciel nie mieści się w `i64`, nie może być właścicielem miasta (id miasta mieści się w `2^53`).
    let law_units: Vec<LawGarrisonUnit> = state
        .units
        .iter()
        .filter_map(|u| {
            Some(LawGarrisonUnit {
                owner_id: i64::try_from(u.owner_id.get()).ok()?,
                q: f64::from(u.position.x()),
                r: f64::from(u.position.y()),
                oblega: state.oblega_city_by_unit.contains_key(&u.id),
            })
        })
        .collect();
    let city_owner = i64::try_from(city.owner_id.get()).map_err(|_| {
        CityPanelError::IdOutOfRange(IdOutOfRange {
            value: city.owner_id.get(),
        })
    })?;
    let garrison_count = count_law_garrison_on_city_hex(
        &law_units,
        f64::from(city.position.x()),
        f64::from(city.position.y()),
        city_owner,
    );
    Ok(CityPanelDto {
        city_id: vm_city,
        owner_id: vm_owner,
        name: city.name.clone(),
        hex: HexCoord::new(i32::from(city.position.x()), i32::from(city.position.y())),
        population,
        range_radius: city_range_for_population(population),
        built_building_ids,
        garrison_count,
        gaps: PANEL_GAPS.iter().map(|g| (*g).to_owned()).collect(),
    })
}
