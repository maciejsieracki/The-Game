//! R-CLAUDE-D6-TURA-EKONOMIA-20261231 (D6-104, stages B2 and C): the parts of the web end of turn that follow the
//! city economy tick. Persisted per city and per owner state (the web keeps them on `City` and in
//! `empireFoodStates`), the production loop (`main.ts:39765-39800`), the upkeep of the Work pool
//! (`main.ts:39967-39985`) and the population growth after the central food tick (`main.ts:39930`).
//!
//! Web order (`runWorldEndTurn`): tick (`:38356`) -> EmpireFood (`:38569`) -> banking (`:38897-38978`) ->
//! research step -> per city production (`:39765`) -> population growth (`:39930`) -> Work upkeep (`:39967`).

use std::collections::{BTreeMap, BTreeSet};

use serde::{Deserialize, Serialize};

use crate::domain::city_growth::p6_7a::empire_food::{
    build_empire_food_params, max_safe_poziom_racji_for_city, MaxSafePoziomOpts,
};
use crate::domain::city_growth::p6_7a::growth_v85::{
    apply_post_central_population_growth_ext, ensure_city_ration_defaults,
    resolve_population_matrix_for_civ_in, PopulationChangeHooks, PostCentralGrowthExt,
    PostCentralGrowthOpts,
};
use crate::domain::city_growth::p6_7a::{
    city_has_spichlerz_building, city_population_cap, game_difficulty_from_web,
    get_city_ration_level, resolve_population_cap_matrix_delta_in, CityEconomyTick,
    EconomyTickResult as GrowthEconomy, GameDifficulty, GrowthCity, PopCapParams,
    SpichlerzCityBonusState,
};
use crate::domain::civ_matrix::civ_matrix_param;
use crate::domain::economy_city_params::load_econ_params;
use crate::domain::playable::{PlayableState, HUMAN_PLAYER_ID};
use crate::domain::production_queue::{advance_production, insert_at_front};
use crate::domain::production_units::{
    apply_completed_building_ids, praca_imperial_pool_gain, BuildingLinkRow, CityProduction,
    PracaSplitTick, ProductionKind,
};
use crate::domain::siege_transfer_q5::{
    apply_live_safe_ration_for_city, is_city_auto_wyzywienie_enabled,
};
use crate::domain::terrain::city_founding::p6_6b::cities::{
    default_podzial_handlu, City, CityPodzialHandlu, FoodBuffer, WealthState,
};
use crate::domain::turn_economy::economy_upkeep_p2::{build_unit_food_table, load_upkeep_params};
use crate::domain::turn_economy_advance::difficulty_enum;
use crate::domain::turn_economy_empirefood::{
    food_tick_of, military_food_consumption_with_spichlerz,
};
use crate::domain::turn_economy_loop::{
    run_session_economy_tick, state_owner_civ, yield_data, SessionEconomyTick,
};
use crate::domain::turn_economy_upkeep::raw_econ_for_upkeep;

/// Fields of a web `City` that the economy turn writes and that `PlayableCity` does not keep.
/// Absent value = the founding value of the web `foundCityAt` (`cities.ts:1384-1407`).
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct PlayableCityGrowth {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub food_buffer: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub growth_fraction: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub hunger_fraction: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub unpaid_turns: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub ration_level: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub ration_migrated: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub development_percent: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub wealth_level: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub wealth_pool: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub wealth_immunity_turns: Option<f64>,
}

/// D6-105: Handel split in the save form (web `CityPodzialHandlu`, fields `procentPieniadz` / `procentNauka` /
/// `procentLuksus`, `cities.ts:21`). The save keeps values already normalized by the web.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayablePodzialHandlu {
    pub procent_pieniadz: f64,
    pub procent_nauka: f64,
    pub procent_luksus: f64,
}

impl From<PlayablePodzialHandlu> for CityPodzialHandlu {
    fn from(p: PlayablePodzialHandlu) -> Self {
        CityPodzialHandlu {
            procent_nauka: p.procent_nauka,
            procent_pieniadz: p.procent_pieniadz,
            procent_luksus: p.procent_luksus,
        }
    }
}

impl From<CityPodzialHandlu> for PlayablePodzialHandlu {
    fn from(p: CityPodzialHandlu) -> Self {
        PlayablePodzialHandlu {
            procent_pieniadz: p.procent_pieniadz,
            procent_nauka: p.procent_nauka,
            procent_luksus: p.procent_luksus,
        }
    }
}

/// D6-105: city local Handel split (web `City.podzialHandluOverride` + `City.podzialHandlu`).
/// No entry in the state = city without override, i.e. the empire split (`resolveCityPodzialHandlu`).
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayableCityPodzialHandlu {
    #[serde(rename = "override", default)]
    pub podzial_override: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub podzial: Option<PlayablePodzialHandlu>,
}

impl PlayableCityPodzialHandlu {
    /// Applies the saved split to the city. Override on without `podzial` gets the default Handel split
    /// (web `ensureCityPodzialDefaults`, `cities.ts:709-710`), not the empire split.
    pub(crate) fn apply_to(&self, city: &mut City) {
        city.podzial_handlu_override = Some(self.podzial_override);
        city.podzial_handlu = match (self.podzial_override, self.podzial) {
            (true, None) => Some(default_podzial_handlu()),
            (_, split) => split.map(CityPodzialHandlu::from),
        };
    }
}

impl PlayableCityGrowth {
    /// Copies the persisted values over the founding values of `city`.
    pub(crate) fn overlay(&self, city: &mut City) {
        if let Some(v) = self.food_buffer {
            city.magazyn_zywnosci = Some(FoodBuffer::Number(v));
        }
        if self.growth_fraction.is_some() {
            city.wzrost_ulamkowy = self.growth_fraction;
        }
        if self.unpaid_turns.is_some() {
            city.tury_bez_doplaty = self.unpaid_turns;
        }
        if self.ration_level.is_some() {
            city.poziom_racji = self.ration_level;
        }
        if self.ration_migrated.is_some() {
            city.ration_migrated_v114 = self.ration_migrated;
        }
        if self.development_percent.is_some() {
            city.procent_rozwoj = self.development_percent;
        }
        if let (Some(poziom), Some(pula)) = (self.wealth_level, self.wealth_pool) {
            city.wealth_state = Some(WealthState { poziom, pula });
        }
        if self.wealth_immunity_turns.is_some() {
            city.wealth_immunity_remaining = self.wealth_immunity_turns;
        }
    }

    /// Reads the values of `city` after the turn; `hunger` is kept by the growth step outside `City`.
    fn of(city: &City, hunger: Option<f64>) -> Self {
        let food_buffer = match city.magazyn_zywnosci {
            Some(FoodBuffer::Number(v)) => Some(v),
            Some(FoodBuffer::Legacy { aktualny }) => aktualny,
            _ => None,
        };
        Self {
            food_buffer,
            growth_fraction: city.wzrost_ulamkowy,
            hunger_fraction: hunger,
            unpaid_turns: city.tury_bez_doplaty,
            ration_level: city.poziom_racji,
            ration_migrated: city.ration_migrated_v114,
            development_percent: city.procent_rozwoj,
            wealth_level: city.wealth_state.map(|w| w.poziom),
            wealth_pool: city.wealth_state.map(|w| w.pula),
            wealth_immunity_turns: city.wealth_immunity_remaining,
        }
    }
}

/// Web `empireFoodStates` entry of one owner (`empire-food.ts`).
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct PlayableEmpireFood {
    pub state_stock: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub development_percent: Option<f64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub negative_stock_turns: Option<f64>,
}

#[derive(Default)]
struct ChangedCities(Vec<String>);

/// Collects the cities whose population changed (web `grownCityIdsForLiveRation`, `main.ts:39920`, `:39954`).
/// Worked tiles of the session cities are computed again on every tick (auto mode, no manual tiles), so the web
/// rebalance hook has nothing to do.
impl PopulationChangeHooks for ChangedCities {
    fn rebalance_workers_after_population_change(
        &mut self,
        _city: &mut GrowthCity,
        _pop_before: f64,
        _pop_after: f64,
        _exclude_hex_keys: Option<&BTreeSet<String>>,
    ) {
    }

    fn on_city_population_changed(&mut self, city_id: &str) {
        self.0.push(city_id.to_owned());
    }
}

/// Web `difficultyProductionMultForOwner` (`main.ts:9536`): only a major AI (`ai-difficulty-bonus.ts:18-22`);
/// the level of a copy of the player's city type is the city-state difficulty (`aiDiffLevelForOwner`, `:9517`).
fn production_multiplier(state: &PlayableState, owner: u64) -> f64 {
    let is_human = state
        .players
        .iter()
        .any(|p| p.id.get() == owner && p.is_human);
    let city_state = state.start_plan.as_ref().is_some_and(|plan| {
        plan.simplified_diplomacy_owners
            .iter()
            .chain(plan.typ_city_copy_owners.iter())
            .any(|o| o.get() == owner)
    });
    if is_human || city_state {
        return 1.0;
    }
    let level = crate::domain::ai_turn_core::difficulty_level(&state.params.difficulty);
    let fallback = match level {
        1 => 0.0,
        2 => 0.1,
        _ => 0.25,
    };
    let key = format!("trudnosc_poziom{level}_bonus_produkcja");
    1.0 + crate::domain::ai_turn_core::ai_param(&key, fallback).max(0.0)
}

fn pool_add(state: &mut PlayableState, owner: u64, gain: f64) {
    if gain > 0.0 {
        let pool = state
            .economy
            .praca_pool_by_owner
            .entry(owner)
            .or_insert(0.0);
        *pool = (*pool + gain).max(0.0);
    }
}

fn building_links() -> Vec<BuildingLinkRow> {
    yield_data()
        .buildings
        .iter()
        .map(|b| BuildingLinkRow {
            id: b.id.clone(),
            upgrade_from: b.upgrade_from.clone(),
            odblokowuje: None,
        })
        .collect()
}

/// Web per city production loop (`main.ts:39765-39800`): queue progress from `doBudynkow`, completion of a
/// building, imperial Work pool gain from `doPuli` (and the whole split when the queue is empty).
pub(crate) fn run_city_production(state: &mut PlayableState, tick: &SessionEconomyTick) {
    let links = building_links();
    let matrix = &yield_data().matrix;
    let order: Vec<_> = state.cities.iter().map(|c| (c.id, c.owner_id)).collect();
    for (city_id, owner) in order {
        let text = city_id.get().to_string();
        let Some(city_tick) = tick
            .outcome
            .tick
            .result
            .per_city
            .iter()
            .find(|t| t.city_id == text)
        else {
            continue;
        };
        let existing = state.city_prod_by_city.get(&city_id);
        let had_entry = existing.is_some();
        let prod = existing.map(CityProduction::from).unwrap_or_default();
        let owner_raw = owner.get();
        let mult = production_multiplier(state, owner_raw);
        let paused = prod.wstrzymana == Some(true);
        let queue_empty = prod.kolejka.is_empty();
        if !paused {
            let split = PracaSplitTick {
                do_budynkow: city_tick.do_budynkow * mult,
                do_puli: city_tick.do_puli * mult,
            };
            pool_add(
                state,
                owner_raw,
                praca_imperial_pool_gain(&split, queue_empty),
            );
        }
        let praca = if !queue_empty && !paused {
            city_tick.do_budynkow * mult
        } else {
            0.0
        };
        let bonus = state_owner_civ(state, owner).map_or(0.0, |civ| {
            civ_matrix_param(matrix, &civ, "prod_szybkosc_budynku_proc")
        });
        let result = advance_production(&prod, praca, bonus);
        let mut next = result.prod;
        if let Some(gain) = result.overflow_to_pool {
            pool_add(state, owner_raw, gain);
        }
        if let Some(done) = result.completed {
            if done.kind == ProductionKind::Budynek && !done.id.starts_with("wonder:") {
                let built = state
                    .stores
                    .buildings_by_city
                    .entry(city_id.get())
                    .or_default();
                let refs: Vec<&str> = built.iter().map(String::as_str).collect();
                *built = apply_completed_building_ids(&refs, &done.id, &links);
            } else {
                // Gap: units and wonders cannot be spawned by the session yet; the web puts a blocked item back
                // in front of the queue (`main.ts:4443-4456`), and the port does the same for these kinds.
                next = insert_at_front(&next, &done, done.koszt);
            }
        }
        if had_entry || next != CityProduction::default() {
            state.city_prod_by_city.insert(city_id, (&next).into());
        }
    }
}

/// Web `applyPostCentralPopulationGrowth` (`main.ts:39930`) with the central food result of this tick.
/// Order multipliers, happiness and citizen upkeep are gaps (the session has no city order state).
pub(crate) fn run_population_growth(state: &mut PlayableState, tick: &SessionEconomyTick) {
    let Some(empire_food) = &tick.outcome.empire_food else {
        return;
    };
    let data = yield_data();
    let difficulty_label =
        match crate::domain::ai_turn_core::difficulty_level(&state.params.difficulty) {
            1 => "easy",
            3 => "hard",
            _ => "normal",
        };
    let difficulty = game_difficulty_from_web(difficulty_label).unwrap_or(GameDifficulty::Normal);
    let econ_cfg = load_econ_params(&data.econ, difficulty_label);
    let ration_params = build_empire_food_params(&data.econ, difficulty).ration_params;
    let per_city: Vec<CityEconomyTick> = tick
        .outcome
        .tick
        .result
        .per_city
        .iter()
        .map(food_tick_of)
        .collect();
    let spichlerz: BTreeMap<String, SpichlerzCityBonusState> = per_city
        .iter()
        .map(|t| {
            (
                t.city_id.clone(),
                SpichlerzCityBonusState {
                    ceramika_active: t.spichlerz_ceramika.unwrap_or(false),
                    sol_active: t.spichlerz_sol.unwrap_or(false),
                    ma_spichlerz_pop: t.ma_spichlerz.unwrap_or(false),
                    ma_spichlerz_ii_pop: t.ma_spichlerz_ii.unwrap_or(false),
                },
            )
        })
        .collect();
    let owner_civ: BTreeMap<i64, String> = state
        .cities
        .iter()
        .filter_map(|c| {
            let owner = i64::try_from(c.owner_id.get()).ok()?;
            state_owner_civ(state, c.owner_id).map(|civ| (owner, civ))
        })
        .collect();
    let population_matrix: BTreeMap<_, _> = owner_civ
        .iter()
        .map(|(&o, civ)| {
            (
                o,
                resolve_population_matrix_for_civ_in(&data.matrix, Some(civ)),
            )
        })
        .collect();
    let built: BTreeMap<String, Vec<String>> = state
        .stores
        .buildings_by_city
        .iter()
        .map(|(id, b)| (id.to_string(), b.clone()))
        .collect();
    let eras: BTreeMap<i64, f64> = state
        .cities
        .iter()
        .filter_map(|c| {
            let owner = i64::try_from(c.owner_id.get()).ok()?;
            Some((
                owner,
                crate::domain::ai_turn_core::owner_epoch(state, c.owner_id),
            ))
        })
        .collect();
    let mut cities: Vec<GrowthCity> = tick
        .cities
        .iter()
        .map(|city| {
            let mut growth = GrowthCity::new(city.clone());
            let id = city.id.parse::<u64>().ok();
            // The web passes the live cities: the siege tick between the tick and the growth may have changed the
            // population and the owner of a city (`applyCapturePopulationLoss`).
            if let Some(live) = id.and_then(|id| state.cities.iter().find(|c| c.id.get() == id)) {
                growth.city.population = f64::from(live.population);
                growth.city.owner_id = i64::try_from(live.owner_id.get()).unwrap_or(-1);
            }
            growth.hunger_loss_ulamkowy = id
                .and_then(|id| state.economy.city_growth_by_city.get(&id))
                .and_then(|g| g.hunger_fraction);
            growth.manpower = id.and_then(|id| state.economy.manpower_by_city.get(&id).copied());
            growth
        })
        .collect();
    let mut econ = GrowthEconomy {
        per_city,
        growth: tick.outcome.tick.result.growth,
        starved: tick.outcome.tick.result.starved,
    };
    let mut rows = empire_food.ef.per_owner.clone();
    let opts = PostCentralGrowthOpts {
        pop_cap_params: PopCapParams {
            akwedukt_prog_ludnosci: econ_cfg.akwedukt_prog_ludnosci,
            spichlerz_prog_ludnosci: econ_cfg.spichlerz_prog_ludnosci,
            spichlerz_ii_prog_ludnosci: Some(econ_cfg.spichlerz_ii_prog_ludnosci),
            akwedukt_max_ludnosci: econ_cfg.akwedukt_max_ludnosci,
        },
        ration_params,
        owner_civ_by_owner_id: Some(&owner_civ),
        spichlerz_by_city: Some(&spichlerz),
        happiness_by_city_id: None,
        built_by_city: Some(&built),
        owner_era_by_owner: Some(&eras),
        difficulty: Some(difficulty),
        population_matrix_by_owner_id: Some(&population_matrix),
        civ_bonusy_by_owner: None,
        citizen_growth_pct_by_city_id: None,
        exclude_hex_keys_by_city: None,
    };
    let ext = PostCentralGrowthExt {
        pin_matrix: Some(&data.matrix),
        ..PostCentralGrowthExt::default()
    };
    let mut changed = ChangedCities::default();
    apply_post_central_population_growth_ext(
        &mut cities,
        &mut econ,
        &mut rows,
        &opts,
        &ext,
        &mut changed,
    );
    for growth in &cities {
        let Ok(id) = growth.city.id.parse::<u64>() else {
            continue;
        };
        if let Some(city) = state.cities.iter_mut().find(|c| c.id.get() == id) {
            if growth.city.population >= 0.0 && growth.city.population <= f64::from(u32::MAX) {
                // Web population is an integer (`hungerLossUlamkowy` carries the fraction).
                city.population = growth.city.population as u32;
            }
        }
        if let Some(manpower) = growth.manpower {
            state.economy.manpower_by_city.insert(id, manpower);
        }
        state.economy.city_growth_by_city.insert(
            id,
            PlayableCityGrowth::of(&growth.city, growth.hunger_loss_ulamkowy),
        );
    }
    // Web `main.ts:39959-39961`: after the whole growth loop, so that every population is final.
    apply_live_safe_rations(state, &changed.0, tick);
}

/// Web `applyLiveSafeRationForCity` (`main.ts:21803`) for every city whose population changed: a human city in
/// auto feeding mode gets its ration level lowered to `getMaxSafePoziomRacjiForPlayerCity` (`main.ts:21612`).
/// The web preview (`previewCityEconomy`) has the same food yields as a tick over the current state, which is not
/// written back here. Only the primary human seat, as in the web (`ownerId !== 0`).
fn apply_live_safe_rations(
    state: &mut PlayableState,
    changed: &[String],
    tick: &SessionEconomyTick,
) {
    let human = HUMAN_PLAYER_ID;
    let grown: Vec<u64> = changed
        .iter()
        .filter_map(|id| id.parse::<u64>().ok())
        .filter(|&id| {
            state
                .cities
                .iter()
                .any(|c| c.id.get() == id && c.owner_id == human)
        })
        .collect();
    let player_cities: BTreeSet<String> = state
        .cities
        .iter()
        .filter(|c| c.owner_id == human && !state.oblegane.contains(&c.id))
        .map(|c| c.id.get().to_string())
        .collect();
    if grown.is_empty() || player_cities.is_empty() {
        return;
    }
    let data = yield_data();
    let owner = super::state_owner_id(human);
    let difficulty_label =
        match crate::domain::ai_turn_core::difficulty_level(&state.params.difficulty) {
            1 => "easy",
            3 => "hard",
            _ => "normal",
        };
    let preview = run_session_economy_tick(state);
    let per_city: Vec<CityEconomyTick> = preview
        .outcome
        .tick
        .result
        .per_city
        .iter()
        .filter(|t| player_cities.contains(&t.city_id))
        .map(food_tick_of)
        .collect();
    let spichlerz: BTreeMap<String, SpichlerzCityBonusState> = per_city
        .iter()
        .map(|t| {
            (
                t.city_id.clone(),
                SpichlerzCityBonusState {
                    ceramika_active: t.spichlerz_ceramika.unwrap_or(false),
                    sol_active: t.spichlerz_sol.unwrap_or(false),
                    ma_spichlerz_pop: t.ma_spichlerz.unwrap_or(false),
                    ma_spichlerz_ii_pop: t.ma_spichlerz_ii.unwrap_or(false),
                },
            )
        })
        .collect();

    let econ_cfg = load_econ_params(&data.econ, difficulty_label);
    let pop_cap_params = PopCapParams {
        akwedukt_prog_ludnosci: econ_cfg.akwedukt_prog_ludnosci,
        spichlerz_prog_ludnosci: econ_cfg.spichlerz_prog_ludnosci,
        spichlerz_ii_prog_ludnosci: Some(econ_cfg.spichlerz_ii_prog_ludnosci),
        akwedukt_max_ludnosci: econ_cfg.akwedukt_max_ludnosci,
    };
    let civ = state_owner_civ(state, human);
    let pop_cap: BTreeMap<String, f64> = state
        .cities
        .iter()
        .filter(|c| player_cities.contains(&c.id.get().to_string()))
        .map(|c| {
            let built = state
                .stores
                .buildings_by_city
                .get(&c.id.get())
                .map(Vec::as_slice)
                .unwrap_or(&[]);
            let cap = city_population_cap(
                built.iter().any(|b| b == "akwedukt"),
                city_has_spichlerz_building(built),
                &pop_cap_params,
                resolve_population_cap_matrix_delta_in(&data.matrix, civ.as_deref()),
                built.iter().any(|b| b == "spichlerz_ii"),
            );
            (c.id.get().to_string(), cap)
        })
        .collect();

    // Web army cost of the safe level (`main.ts:21682-21712`); the Salt flag also holds the one of this turn's tick
    // (`spichlerzSolArmyBonusActive(0)`).
    let sol_cities: BTreeSet<String> = per_city
        .iter()
        .filter(|t| t.spichlerz_sol.unwrap_or(false))
        .map(|t| t.city_id.clone())
        .collect();
    let sol_army = !sol_cities.is_empty()
        || tick
            .outcome
            .tick
            .result
            .per_city
            .iter()
            .any(|t| t.owner_id == owner && t.spichlerz_sol);
    let raw = raw_econ_for_upkeep(Some(&data.econ));
    let army_cost = military_food_consumption_with_spichlerz(
        &preview.food_units,
        owner,
        &load_upkeep_params(&raw, difficulty_enum(difficulty_label)),
        &build_unit_food_table(&data.unit_rows),
        sol_army,
        &sol_cities,
    );
    let stock_before = state
        .economy
        .empire_food_by_owner
        .get(&human.get())
        .map_or(0.0, |f| f.state_stock);

    let mut cities: Vec<GrowthCity> = state
        .cities
        .iter()
        .map(|c| {
            let mut city = super::state_city(c);
            if let Some(growth) = state.economy.city_growth_by_city.get(&c.id.get()) {
                growth.overlay(&mut city);
            }
            GrowthCity::new(city)
        })
        .collect();
    let mut econ = GrowthEconomy {
        per_city,
        growth: 0.0,
        starved: 0.0,
    };
    for id in grown {
        let text = id.to_string();
        let Some(index) = cities.iter().position(|c| c.city.id == text) else {
            continue;
        };
        ensure_city_ration_defaults(&mut cities[index]);
        let level = get_city_ration_level(&cities[index].city);
        let auto =
            is_city_auto_wyzywienie_enabled(0, cities[index].city.auto_wyzywienie, false, &[0]);
        let max_safe = max_safe_poziom_racji_for_city(
            &MaxSafePoziomOpts {
                city_id: text,
                owner_id: owner,
                zapasy_przed: stock_before,
                spichlerz_by_city: Some(&spichlerz),
                koszt_armii: army_cost,
                pop_cap_by_city_id: Some(&pop_cap),
                human_owner_ids: vec![owner],
            },
            &mut cities,
            &mut econ,
        );
        if let Some(lowered) = apply_live_safe_ration_for_city(0, auto, level, max_safe) {
            cities[index].city.poziom_racji = Some(lowered);
            if let Some(entry) = state.economy.city_growth_by_city.get_mut(&id) {
                entry.ration_level = Some(lowered);
                // Without the flag a lowered level 1-3 would be read as a legacy one on the next turn.
                entry.ration_migrated = cities[index].city.ration_migrated_v114;
            }
        }
    }
}

/// Web Work upkeep of terrain improvements (`main.ts:39967-39985`), once per turn, after the production loop.
pub(crate) fn pay_praca_upkeep(state: &mut PlayableState, tick: &SessionEconomyTick) {
    for (&owner, &upkeep) in &tick.outcome.tick.result.praca_upkeep_by_owner {
        let Ok(owner) = u64::try_from(owner) else {
            continue;
        };
        if upkeep <= 0.0 {
            continue;
        }
        if let Some(pool) = state.economy.praca_pool_by_owner.get_mut(&owner) {
            *pool = (*pool - upkeep).max(0.0);
        } else if owner == HUMAN_PLAYER_ID.get() {
            state.economy.praca_pool_by_owner.insert(owner, 0.0);
        }
    }
}

#[cfg(test)]
mod podzial_handlu_stan_tests {
    //! D6-105: Handel split in the session state (`economy.owner_default_podzial_handlu`, `economy.city_podzial_handlu`)
    //! enters the economy turn 1:1 with web `resolveCityPodzialHandlu` (`empire-handel-split.ts:21`).
    use super::*;
    use crate::domain::playable::{PlayableGame, StartGameParams};
    use crate::domain::turn_economy_loop::{city_science_by_city, run_session_economy_tick};

    fn founded_state() -> PlayableState {
        PlayableGame::new_with_founded_start_city(StartGameParams::default())
            .expect("new game with founded start city")
            .state()
            .clone()
    }

    fn split(pieniadz: f64, nauka: f64, luksus: f64) -> PlayablePodzialHandlu {
        PlayablePodzialHandlu {
            procent_pieniadz: pieniadz,
            procent_nauka: nauka,
            procent_luksus: luksus,
        }
    }

    fn outcome(state: &PlayableState) -> crate::domain::turn_economy_wire::GameEconomyTickOutcome {
        run_session_economy_tick(state).outcome
    }

    fn city_id(state: &PlayableState) -> u64 {
        state.cities.first().expect("founded city").id.get()
    }

    #[test]
    fn owner_default_in_state_changes_the_economy_tick() {
        let base = founded_state();
        let mut changed = base.clone();
        changed
            .economy
            .owner_default_podzial_handlu
            .insert(HUMAN_PLAYER_ID.get(), split(10.0, 20.0, 70.0));
        assert_ne!(
            outcome(&base),
            outcome(&changed),
            "a changed empire split must reach the economy tick"
        );
    }

    #[test]
    fn local_override_beats_owner_default_and_flag_off_ignores_it() {
        let x = split(60.0, 20.0, 20.0);
        let y = split(10.0, 20.0, 70.0);
        let owner = HUMAN_PLAYER_ID.get();
        let city = city_id(&founded_state());

        // Guard (not vacuous): with the feature absent every equality below holds trivially, so Y must change the
        // tick on its own, and the override-on case must differ from the default tick (asserted after it).
        let base = outcome(&founded_state());
        let mut owner_y_guard = founded_state();
        owner_y_guard
            .economy
            .owner_default_podzial_handlu
            .insert(owner, y);
        assert_ne!(outcome(&owner_y_guard), base, "Y must change the tick");

        // Override on with Y over owner default X == owner default Y with no override.
        let mut local_on = founded_state();
        local_on
            .economy
            .owner_default_podzial_handlu
            .insert(owner, x);
        local_on.economy.city_podzial_handlu.insert(
            city,
            PlayableCityPodzialHandlu {
                podzial_override: true,
                podzial: Some(y),
            },
        );
        let mut owner_y = founded_state();
        owner_y
            .economy
            .owner_default_podzial_handlu
            .insert(owner, y);
        assert_eq!(outcome(&local_on), outcome(&owner_y));
        assert_ne!(outcome(&local_on), base, "override on must change the tick");

        // Override off with Y over owner default X == owner default X with no local entry.
        let mut local_off = founded_state();
        local_off
            .economy
            .owner_default_podzial_handlu
            .insert(owner, x);
        local_off.economy.city_podzial_handlu.insert(
            city,
            PlayableCityPodzialHandlu {
                podzial_override: false,
                podzial: Some(y),
            },
        );
        let mut owner_x = founded_state();
        owner_x
            .economy
            .owner_default_podzial_handlu
            .insert(owner, x);
        assert_eq!(outcome(&local_off), outcome(&owner_x));
    }

    /// K3 (load, save byte for byte, old saves) is in `tests/p6_ekonomia_session.rs`
    /// (`old_save_without_podzial_fields_*`): `save_json` / `load_json` are `cfg(not(test))`, not in unit tests.
    #[test]
    fn city_science_reader_uses_the_same_podzial_as_the_tick() {
        let owner = HUMAN_PLAYER_ID;
        let z = split(30.0, 50.0, 20.0);
        let base = city_science_by_city(&founded_state(), owner);

        let mut owner_z = founded_state();
        owner_z
            .economy
            .owner_default_podzial_handlu
            .insert(owner.get(), z);
        let by_owner = city_science_by_city(&owner_z, owner);
        assert_ne!(
            by_owner, base,
            "a changed empire split must reach the science reader"
        );

        let mut local_z = founded_state();
        local_z.economy.city_podzial_handlu.insert(
            city_id(&local_z),
            PlayableCityPodzialHandlu {
                podzial_override: true,
                podzial: Some(z),
            },
        );
        assert_eq!(
            city_science_by_city(&local_z, owner),
            by_owner,
            "city override Z over the default gives the same science as owner Z"
        );
    }
}
