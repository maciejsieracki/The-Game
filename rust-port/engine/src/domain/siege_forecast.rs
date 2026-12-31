//! R-CLAUDE-R3D-D3-LICZNIK-PODDANIA-DTO-20261231: the "turns until the city surrenders" forecast (the siege
//! marker counter), a port of `turnsUntilSiegeSurrender` from `gra/src/game/siege-surrender-forecast.ts:96` @ pin
//! `07d2fbd72`; called from `siegeSurrenderBadgeFor` (`gra/src/main.ts:17539-17555`).
//!
//! Two layers:
//! * [`turns_until_siege_surrender`] = the pure web function (no game state), inputs as on the web;
//! * [`siege_surrender_turns_for_city`] = reads the playable state: `ctx.food` = `getCityFood` ([`city_food_of`]),
//!   `hpFrac` = `glodWojskaHpFrac` ([`glod_wojska_hp_frac`]), `garrison` = `siegeDefenderUnits` (same rule as the
//!   siege tick, [`defender_indices`]) with `hpMax ?? getMaxHp(typeId)`, and `siegeStarveStartMaxHp` and
//!   `siegeCapitulationPending` from [`PlayableCitySiege`].
//!
//! Deviations and assumptions:
//! * Always the "unit list" path (web: `ctx.garrison != null`). The fractional branch (`hungerTicksFractional`, no
//!   list) is not needed: the engine caller always passes the garrison. It is not ported.
//! * Consumption = `population + garrison`; `garrison` = 0 (gap [`GAP_CITY_GARRISON_COUNT`] in the view-model; the
//!   playable state does not carry `inGarnizon`). The economy tick in the port counts it the same way
//!   (`turn_economy_loop.rs`, siege branch).
//! * Population is constant (the web assumes this too: the badge is refreshed every turn).
//! * No fog filter: the web draws the badge for every besieged city (`refreshSiegeHtmlLabels`, `main.ts:17565`).
//!   Only the turn count is returned, not unit hp.
//! * Gap [`GAP_CITY_OWNER_DIFFICULTY`]: `hpFrac` uses the menu difficulty (`state.params.difficulty`) for every
//!   owner. The web uses the owner's difficulty (city-state copies use `menuCityStateDifficulty`). The siege tick
//!   has the same simplification (existing debt, `siege_surrender.rs`).
//! * Game rules are not changed (that is the D6 scope): the functions only read the state.

use crate::domain::playable::PlayableState;
use crate::domain::siege_starvation::SIEGE_SURRENDER_BELOW_FRAC;
use crate::domain::siege_surrender::{
    city_food_of, defender_indices, garrison_of, glod_wojska_hp_frac, siege_unit_max_hp,
};
use crate::domain::CityId;

/// Maximum number of attrition simulation ticks (web `k <= 1000`).
const HUNGER_TICK_LIMIT: u32 = 1000;

/// City fields read by the forecast (web `SiegeForecastCity`).
#[derive(Debug, Clone, PartialEq, Default)]
pub struct ForecastCity {
    pub population: f64,
    /// Web `garnizon` (`None` = `undefined`).
    pub garnizon: Option<f64>,
    /// Web `oblegane === true`.
    pub oblegane: bool,
    /// Web `siegeCapitulationPending === true`.
    pub siege_capitulation_pending: bool,
    /// Web `siegeStarveStartMaxHp` (`None` = no hunger start recorded).
    pub siege_starve_start_max_hp: Option<f64>,
}

/// Garrison unit with `hpMax` already resolved (web `{ hp, hpMax }`).
#[derive(Debug, Clone, PartialEq)]
pub struct ForecastUnit {
    /// Web `hp` (`None` = field not set, then full `hpMax`).
    pub hp: Option<f64>,
    /// Web `hpMax` (already after `?? getMaxHp(typeId)`).
    pub hp_max: f64,
}

/// Forecast context (web `SiegeForecastCtx`, all fields given).
#[derive(Debug, Clone, PartialEq)]
pub struct ForecastCtx {
    /// Web `food` (`getCityFood`).
    pub food: f64,
    /// Web `hpFrac` (`glodWojskaHpFrac`).
    pub hp_frac: f64,
    /// Web `garrison` (`siegeDefenderUnits` after mapping).
    pub garrison: Vec<ForecastUnit>,
}

/// JS `!(x > 0)`: true for NaN and for values <= 0.
fn not_positive(x: f64) -> bool {
    x.is_nan() || x <= 0.0
}

/// Web `hungerTicksSimulated` (`siege-surrender-forecast.ts:64`): number of attrition ticks until HP < 50% of the start.
/// `None` = no result (bad `hpFrac` or tick limit reached).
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

/// Web `turnsUntilSiegeSurrender` (`siege-surrender-forecast.ts:96`): number of turn ends until the city is taken,
/// `None` when the city is not besieged or the food does not fall.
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
        // City without a garrison: the legacy path (flag + next tick).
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

/// Error reading the forecast from the state.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SiegeForecastError {
    /// The city id does not exist in the state.
    UnknownCity(u64),
    /// Game difficulty with no economy table entry (as in the siege tick).
    Difficulty(String),
}

/// Turns-until-surrender forecast for a city from the playable state (web `siegeSurrenderBadgeFor`, `main.ts:17539`).
/// A city that is not besieged gives `Ok(None)`; an unknown id is an error.
///
/// # Errors
/// [`SiegeForecastError::UnknownCity`] for an unknown city, [`SiegeForecastError::Difficulty`] for an invalid difficulty.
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
        // Web: `turnsUntilSiegeSurrender` returns null for a city that is not besieged, before it reads anything else.
        return Ok(None);
    }
    let siege = state.siege_city.get(&city_id);
    let food = city_food_of(siege);
    // Gap GAP_CITY_OWNER_DIFFICULTY (see module docs): menu difficulty is used for every owner, as in the tick.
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
