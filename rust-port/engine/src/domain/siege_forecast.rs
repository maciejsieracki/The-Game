//! R-CLAUDE-R3D-D3-LICZNIK-PODDANIA-DTO-20261231: prognoza „za ile tur miasto się podda” (licznik plakietki
//! oblężenia), port `turnsUntilSiegeSurrender` z `gra/src/game/siege-surrender-forecast.ts:96` @ pin `07d2fbd72`,
//! wywołanie: `siegeSurrenderBadgeFor` (`gra/src/main.ts:17539-17555`).
//!
//! Dwie warstwy:
//! * [`turns_until_siege_surrender`] = czysta funkcja webowa (bez stanu gry), wejścia jak w webie;
//! * [`siege_surrender_turns_for_city`] = odczyt ze stanu playable: `ctx.food` = `getCityFood` ([`city_food_of`]),
//!   `hpFrac` = `glodWojskaHpFrac` ([`glod_wojska_hp_frac`]), `garrison` = `siegeDefenderUnits` (ta sama reguła co
//!   tick oblężenia, [`defender_indices`]) z `hpMax ?? getMaxHp(typeId)`, `siegeStarveStartMaxHp` i
//!   `siegeCapitulationPending` z [`PlayableCitySiege`].
//!
//! Odstępstwa i założenia:
//! * Zawsze ścieżka „z listą jednostek” (web: `ctx.garrison != null`). Gałąź ułamkowa (`hungerTicksFractional`, brak
//!   listy) nie jest potrzebna: wywołujący silnika zawsze podaje garnizon. Nie jest portowana.
//! * Zużycie = `ludność + garnizon`; `garnizon` = 0 (luka `GAP_GARNIZON_LICZBA` w view-model, stan playable nie
//!   niesie `inGarnizon`). Tak samo liczy tick ekonomii w porcie (`turn_economy_loop.rs`, galąź oblężenia).
//! * Ludność stała (web też zakłada to: plakietka jest odświeżana co turę).
//! * Brak filtru mgły: web rysuje plakietkę każdemu oblężonemu miastu (`refreshSiegeHtmlLabels`, `main.ts:17565`).
//!   Zwracana jest tylko liczba tur, bez hp jednostek.
//! * Reguły rozgrywki nie są zmieniane (to zakres D6): funkcje tylko odczytują stan.

use crate::domain::playable::PlayableState;
use crate::domain::siege_starvation::SIEGE_SURRENDER_BELOW_FRAC;
use crate::domain::siege_surrender::{
    city_food_of, defender_indices, garrison_of, glod_wojska_hp_frac, siege_unit_max_hp,
};
use crate::domain::CityId;

/// Maksymalna liczba ticków symulacji atrycji (web `k <= 1000`).
const HUNGER_TICK_LIMIT: u32 = 1000;

/// Pola miasta czytane przez prognozę (web `SiegeForecastCity`).
#[derive(Debug, Clone, PartialEq, Default)]
pub struct ForecastCity {
    pub population: f64,
    /// Web `garnizon` (`None` = `undefined`).
    pub garnizon: Option<f64>,
    /// Web `oblegane === true`.
    pub oblegane: bool,
    /// Web `siegeCapitulationPending === true`.
    pub siege_capitulation_pending: bool,
    /// Web `siegeStarveStartMaxHp` (`None` = nie zapisano startu głodu).
    pub siege_starve_start_max_hp: Option<f64>,
}

/// Jednostka garnizonu z już rozwiązanym `hpMax` (web `{ hp, hpMax }`).
#[derive(Debug, Clone, PartialEq)]
pub struct ForecastUnit {
    /// Web `hp` (`None` = pole nieustawione, wtedy pełne `hpMax`).
    pub hp: Option<f64>,
    /// Web `hpMax` (już po `?? getMaxHp(typeId)`).
    pub hp_max: f64,
}

/// Kontekst prognozy (web `SiegeForecastCtx`, wszystkie pola podane).
#[derive(Debug, Clone, PartialEq)]
pub struct ForecastCtx {
    /// Web `food` (`getCityFood`).
    pub food: f64,
    /// Web `hpFrac` (`glodWojskaHpFrac`).
    pub hp_frac: f64,
    /// Web `garrison` (`siegeDefenderUnits` po mapowaniu).
    pub garrison: Vec<ForecastUnit>,
}

/// JS `!(x > 0)`: prawda dla NaN i dla wartości <= 0.
fn not_positive(x: f64) -> bool {
    x.is_nan() || x <= 0.0
}

/// Web `hungerTicksSimulated` (`siege-surrender-forecast.ts:64`): ile ticków atrycji do HP < 50% startu.
/// `None` = brak wyniku (zły `hpFrac` albo limit ticków).
#[must_use]
pub fn hunger_ticks_simulated(
    garrison: &[ForecastUnit],
    hp_frac: f64,
    start_max_hp: Option<f64>,
) -> Option<i64> {
    if not_positive(hp_frac) {
        return None;
    }
    // Web: `alive = garrison.filter(u => u.hpMax > 0).map(u => ({ max, hp: u.hp ?? u.hpMax }))`.
    let mut alive: Vec<(f64, f64)> = garrison
        .iter()
        .filter(|u| u.hp_max > 0.0)
        .map(|u| (u.hp_max, u.hp.unwrap_or(u.hp_max)))
        .collect();
    if alive.is_empty() {
        return Some(0);
    }
    let start = match start_max_hp {
        Some(s) if s > 0.0 => s,
        _ => alive.iter().map(|(max, _)| max).sum(),
    };
    for k in 1..=HUNGER_TICK_LIMIT {
        let mut hp_sum = 0.0;
        let mut count = 0_u32;
        for (max, hp) in &mut alive {
            if *hp <= 0.0 {
                continue;
            }
            // Web: `Math.max(0, u.hp - Math.max(1, Math.floor(u.max * hpFrac)))`.
            let loss = (*max * hp_frac).floor().max(1.0);
            *hp = (*hp - loss).max(0.0);
            if *hp > 0.0 {
                count += 1;
                hp_sum += *hp;
            }
        }
        if count == 0 || hp_sum / start < SIEGE_SURRENDER_BELOW_FRAC {
            return Some(i64::from(k));
        }
    }
    None
}

/// Web `turnsUntilSiegeSurrender` (`siege-surrender-forecast.ts:96`): liczba końców tur do przejęcia miasta,
/// `None` gdy miasto nie jest oblężone albo zapasy nie maleją.
#[must_use]
pub fn turns_until_siege_surrender(city: &ForecastCity, ctx: &ForecastCtx) -> Option<i64> {
    if !city.oblegane {
        return None;
    }
    if city.siege_capitulation_pending {
        return Some(1);
    }
    let food = if ctx.food.is_finite() && ctx.food > 0.0 {
        ctx.food
    } else {
        0.0
    };
    let garnizon = match city.garnizon {
        Some(g) if g > 0.0 => g,
        _ => 0.0,
    };
    let cons = city.population + garnizon;
    let garrison_count = ctx.garrison.iter().filter(|u| u.hp_max > 0.0).count();
    let start_recorded = matches!(city.siege_starve_start_max_hp, Some(s) if s > 0.0);

    if garrison_count == 0 && !start_recorded {
        // Miasto bez garnizonu: ścieżka historyczna (flaga + następny tick).
        if food <= 0.0 {
            return Some(2);
        }
        if not_positive(cons) {
            return None;
        }
        return Some((food / cons).ceil() as i64 + 1);
    }
    let to_start = if food > 0.0 {
        if not_positive(cons) {
            return None;
        }
        (food / cons).ceil() as i64
    } else if start_recorded {
        0
    } else {
        1
    };
    // Web: `startRecorded && food <= 0 ? city.siegeStarveStartMaxHp : undefined`.
    let start_for_sim = if start_recorded && food <= 0.0 {
        city.siege_starve_start_max_hp
    } else {
        None
    };
    let n = hunger_ticks_simulated(&ctx.garrison, ctx.hp_frac, start_for_sim)?;
    Some((to_start + n).max(1))
}

/// Błąd odczytu prognozy ze stanu.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SiegeForecastError {
    /// Id miasta nie istnieje w stanie.
    UnknownCity(u64),
    /// Trudność gry bez wpisu w tabeli ekonomii (jak w ticku oblężenia).
    Difficulty(String),
}

/// Prognoza tur do poddania miasta ze stanu playable (web `siegeSurrenderBadgeFor`, `main.ts:17539`).
/// Miasto nieoblężone daje `Ok(None)`; nieznane id to błąd.
///
/// # Errors
/// [`SiegeForecastError::UnknownCity`] dla nieznanego miasta, [`SiegeForecastError::Difficulty`] dla złej trudności.
pub fn siege_surrender_turns_for_city(
    state: &PlayableState,
    city_id: CityId,
) -> Result<Option<i64>, SiegeForecastError> {
    let city = state
        .cities
        .iter()
        .find(|c| c.id == city_id)
        .ok_or(SiegeForecastError::UnknownCity(city_id.get()))?;
    let oblegane = state.oblegane.contains(&city_id);
    if !oblegane {
        // Web: `turnsUntilSiegeSurrender` zwraca null dla miasta nieoblężonego, zanim czyta cokolwiek innego.
        return Ok(None);
    }
    let siege = state.siege_city.get(&city_id);
    let food = city_food_of(siege);
    let hp_frac =
        glod_wojska_hp_frac(&state.params.difficulty).map_err(SiegeForecastError::Difficulty)?;
    let idx = defender_indices(state, city.owner_id, city.position);
    let garrison: Vec<ForecastUnit> = garrison_of(state, &idx)
        .into_iter()
        .map(|u| ForecastUnit {
            hp: u.hp,
            hp_max: u
                .hp_max
                .unwrap_or_else(|| siege_unit_max_hp(u.type_id.as_deref().unwrap_or(""))),
        })
        .collect();
    let city_view = ForecastCity {
        population: f64::from(city.population),
        garnizon: None,
        oblegane,
        siege_capitulation_pending: siege.is_some_and(|s| s.siege_capitulation_pending),
        siege_starve_start_max_hp: siege.and_then(|s| s.siege_starve_start_max_hp),
    };
    let ctx = ForecastCtx {
        food,
        hp_frac,
        garrison,
    };
    Ok(turns_until_siege_surrender(&city_view, &ctx))
}
