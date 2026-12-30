//! R-CLAUDE-TURA-AI-D-A-20261221: AI purchase of units for gold and completion of the AI recruitment queue.
//!
//! Web source (pin `07d2fbd72`, `gra/src/main.ts`):
//! - AI `build` command, unit branch (`:42687-42800`): `shouldAIPurchaseUnit({treasury, goldCost: item.koszt,
//!   hasManpower: canAffordUnitManpowerEmpire(...), ...aiPurchaseReserveInputs})` then
//!   `purchaseRecruitmentUnit(cityId, candId, item.koszt, ownerId)`. A unit never returns to the Work queue
//!   (P-REKRUTACJA-JEDNOSTEK-TYLKO-SKARBIEC-Q1=B).
//! - `purchaseRecruitmentUnit` (`:4600+`): treasury >= cost, own city, not under siege, stack limit incl. the
//!   city's recruitment queue, no siege engines, 1-Super-unit limit, naval units need water, empire Manpower,
//!   state stock (`pickUnitRecruitHint`); then deducts Manpower, gold and stock and appends the unit to
//!   `cityProd[city].rekrutacja`.
//! - Recruitment completion (ECONOMY phase, `:39800-39870`): per city, `advanceRecruitmentGated(...,
//!   costAlreadyPaid = true)` limited by `min(unitRecruitmentCapacityPerTurn, stackFreeSlots)`, blocked while
//!   the city is under siege or the stack is full; the unit appears on the city hex with full movement.
//!
//! ## Deviations and known gaps (documented, not hidden)
//! - Gold source: the port has no city economy tick, so `economy.ai_treasury_by_owner` is only fed by the
//!   save/setter paths. Without gold no purchase happens; the mechanics below are exercised by tests with a
//!   seeded treasury. The same holds for `aiPurchaseReserveInputs` (web returns `{}` while
//!   `aiGoldIncomeByOwner` has no entry): the reserve rule is inactive, the gate is price + Manpower.
//! - Manpower is not part of the session city; it lives in `economy.manpower_by_city` (absent = web
//!   `undefined` = full pool). A pool is written only when a purchase or a recruitment touches the owner.
//! - `isBuildAllowed` (availability re-check) is skipped: the planner chose the item from the same state in
//!   the same phase. Naval units are refused (the planner treats `cityHasCoastOrRiver` as false too).
//! - `mergeCompletedAiRecruitment` (auto-merge on the birth hex) and the `isGeneral` flag are not ported.
//! - The `stockPaid` bookkeeping on the spawned unit (web `main.ts` ~39870) is not ported: the port keeps no
//!   per-unit paid-stock record, so a unit disbanded later gets no stock refund.
//! - Unit data: `data/units.json` is the byte copy of the web pin `07d2fbd72` (REPIN-DATA-JEDNOSTKI D6). The
//!   pin moved `Konnica` (cavalry) and `Jeździec chiński` (Chinese horse rider) from the Bronze to the Iron era
//!   (base price 11 / 14, scaled x4 in the table `unit-gold-costs.json`); the price LOGIC (markers incl. the
//!   Zulu Impi recruitment discount, pace, difficulty) matches the pin code
//!   (`tests/p6_tura_ai_d.rs::gold_price_matches_web_vectors`, vectors built on the embedded unit data).
//! - `unit_replace_defs::production_replace_defs_for_civ` (replace-unit table, other topic) still passes only the
//!   two F-04 markers and so lacks the Zulu Impi recruitment marker; this module builds the full marker set
//!   itself (`owner_cost_markers`).

use std::collections::{BTreeMap, BTreeSet};
use std::sync::OnceLock;

use crate::data::civilizations::{parse_civ_matrix, CivMatrixFile};
use crate::data::units_combat::{parse_units, UnitRecord};
use crate::domain::ai_turn_core::owner_epoch;
use crate::domain::ai_zakup_jednostki::{should_ai_purchase_unit, AiPurchaseInput};
use crate::domain::building_costs::p6_7b::{
    can_afford_building_stock, deduct_building_stock_cost_across_cities, unit_stock_cost,
    EpochInput, StockCitySource, StockRecord, UnitStockCostSource,
};
use crate::domain::building_costs::repin_b2::{
    civ_production_cost_markers, CostMarker, MarkerValue, PARAM_REKRUTACJA_WALKA,
};
use crate::domain::city_capture_apply::PlayableCityProduction;
use crate::domain::civ_matrix::{civ_matrix_param, resolve_row};
use crate::domain::playable::{
    base_type_id, replace_difficulty_of, MovementPoints, PlayableReplaceUnit, PlayableState,
    PlayableUnit, PlayableUnitKind,
};
use crate::domain::production_queue::unit_recruitment_capacity_per_turn;
use crate::domain::production_units::{
    advance_recruitment_gated, enqueue_recruitment, CityProduction, ProductionItem, ProductionKind,
    UNIT_POPULATION_COST,
};
use crate::domain::recruitment::army_merge::UnitCostPace;
use crate::domain::recruitment::manpower::{
    can_afford_unit_manpower_empire, civ_manpower_matrix_mults, try_deduct_unit_spawn_costs_empire,
    ManpowerCity,
};
use crate::domain::save_migrations::ARMY_STACK_LIMIT;
use crate::domain::start_found::{
    apply_ruch_swiata_pace, city_state_difficulty, difficulty_of_override,
};
use crate::domain::types::Difficulty;
use crate::domain::unit_replace_cost::{replace_money_cost, ReplaceCostContext};
use crate::domain::unit_replace_defs::production_base_gold;
use crate::domain::{CityId, PlayerId, UnitId};

/// Why the AI did not buy (state untouched), in the order of the web checks.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PurchaseDecline {
    /// Web `if (!city) continue`: the city is missing or belongs to another owner.
    NotOwnCity,
    /// Web `unitProductionItem` returned `null` (unknown unit) or the gold table lacks the unit.
    UnknownUnit,
    /// `shouldAIPurchaseUnit` said no (treasury below the price or no Manpower).
    Gate,
    /// Web `isCityUnderSiege`: a besieged city does not recruit.
    UnderSiege,
    /// Web `hexHasRoomFor(..., queuedHere + 1)`: the army stack limit would be exceeded.
    StackLimit,
    /// Siege engines have a separate build path.
    SiegeEngine,
    /// Web `superUnitLimitViolation`: the Super unit is already alive or queued.
    SuperUnitLimit,
    /// Naval unit without water access (the port plans with `cityHasCoastOrRiver = false`).
    NavalNoWater,
    /// Web `canAffordUnitManpowerEmpire` / `tryDeductUnitSpawnCostsEmpire` failed.
    Manpower,
    /// Web `pickUnitRecruitHint`: the state stock does not cover the unit's resource cost.
    Stock,
}

/// Result of one purchase attempt.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PurchaseOutcome {
    Purchased,
    Declined(PurchaseDecline),
}

fn civ_matrix() -> Option<&'static CivMatrixFile> {
    static MATRIX: OnceLock<Option<CivMatrixFile>> = OnceLock::new();
    MATRIX.get_or_init(|| parse_civ_matrix().ok()).as_ref()
}

fn unit_records() -> &'static [UnitRecord] {
    static UNITS: OnceLock<Vec<UnitRecord>> = OnceLock::new();
    UNITS.get_or_init(|| parse_units().expect("embedded units.json must parse"))
}

fn unit_record(id: &str) -> Option<&'static UnitRecord> {
    unit_records().iter().find(|u| u.jednostka == id)
}

/// Web `unitStockCost(def)` source fields (same mapping as the replace-unit table).
pub(crate) fn stock_source_of(record: &UnitRecord) -> UnitStockCostSource {
    UnitStockCostSource {
        jednostka: Some(record.jednostka.clone()),
        typ: Some(record.typ.clone()),
        epoka: EpochInput::Text(record.epoka.clone()),
        surowiec: record.surowiec.clone(),
        surowiec_ilosc: Some(record.surowiec_ilosc as f64),
    }
}

fn civ_key_of(state: &PlayableState, owner: PlayerId) -> &str {
    state
        .players
        .iter()
        .find(|p| p.id == owner)
        .map_or("", |p| p.civilization.as_str())
}

/// Web `effectiveGameDifficultyForOwner` (`main.ts:9557` -> `effectiveGameDifficultyForOwnerPure`,
/// `effective-difficulty-for-owner.ts:8`): only a city-state TYPE COPY owner (`typCityCopyOwnerIds`) has the
/// city-state difficulty (`_menuCityStateDifficulty`); every other owner, a simplified-diplomacy owner
/// included, uses the game difficulty. Type copies are excluded from `ai_owner_list`, so in practice every
/// buying owner pays by the game difficulty; the branch is kept for parity (and the override).
pub(crate) fn owner_difficulty(state: &PlayableState, owner: PlayerId) -> Difficulty {
    let game = replace_difficulty_of(&state.params.difficulty).unwrap_or(Difficulty::Normal);
    let is_city_state = state
        .start_plan
        .as_ref()
        .is_some_and(|plan| plan.typ_city_copy_owners.contains(&owner));
    if is_city_state {
        city_state_difficulty(
            game,
            difficulty_of_override(
                state
                    .params
                    .advanced
                    .city_state_difficulty_override
                    .as_deref(),
            ),
        )
    } else {
        game
    }
}

/// Web `civManpowerMultsForOwner(owner)` = `civManpowerMatrixMults(civKey)`: `(mp_max_proc, mp_koszt_jednostki_proc)`
/// multipliers from the civ matrix (neutral 1.0 without a matrix row; both fields are 0 for all 15 civs at the
/// pin, so today the result is (1, 1), but the matrix path is kept so a repin cannot drift silently).
fn owner_manpower_mults(state: &PlayableState, owner: PlayerId) -> (f64, f64) {
    let mults =
        civ_manpower_matrix_mults(None, civ_matrix().map(|m| (m, civ_key_of(state, owner))));
    (mults.max_mult, mults.cost_mult)
}

/// Web `civBonusyForOwnerId(owner)` restricted to the markers the price functions read
/// (`main.ts:9842`): `civMatrixBonusyForCivKey` (`civ-bonuses.ts:284`) contributes the recruitment marker
/// `walka_koszt_rekrutacji_proc` (`realizuje = 'ekonomia'`; target `Impi` for the Zulu row, `jednostki`
/// otherwise; present only when the value is not 0), followed by `civProductionCostBonusyForCivKey`
/// (the two F-04 markers). A civ without a matrix row has no markers (web `civKeyForOwnerId` = '').
fn owner_cost_markers(matrix: &CivMatrixFile, civ_key: &str) -> Vec<CostMarker<'static>> {
    let Some(row) = resolve_row(matrix, civ_key) else {
        return Vec::new();
    };
    let mut markers = Vec::new();
    let recruitment = civ_matrix_param(matrix, civ_key, PARAM_REKRUTACJA_WALKA);
    if recruitment != 0.0 {
        markers.push(CostMarker {
            cel: Some(if row.ikona_id == "zulusi" {
                "Impi"
            } else {
                "jednostki"
            }),
            wartosc: MarkerValue::Number(recruitment),
            realizuje: Some("ekonomia"),
            matrix_param_id: Some(PARAM_REKRUTACJA_WALKA),
        });
    }
    markers.extend(civ_production_cost_markers(matrix, civ_key));
    markers
}

/// Web `unitProductionItem(...).koszt` for the owner: gold price of the unit (era base from the derived
/// gold table, civ markers incl. the Zulu Impi recruitment discount, unit-cost pace, owner difficulty).
/// `None` = unknown unit. Compared with the web code in `tests/p6_tura_ai_d.rs`
/// (`gold_price_matches_web_vectors`, vectors `unit_price.json`).
pub fn unit_gold_cost(state: &PlayableState, owner: PlayerId, unit_id: &str) -> Option<f64> {
    unit_record(unit_id)?;
    let base = production_base_gold(unit_id)?;
    let markers = civ_matrix()
        .map(|matrix| owner_cost_markers(matrix, civ_key_of(state, owner)))
        .unwrap_or_default();
    Some(replace_money_cost(
        base,
        unit_id,
        &ReplaceCostContext {
            markers: &markers,
            pace: Some(UnitCostPace::Key(&state.params.advanced.unit_cost_pace)),
            owner_id: i64::try_from(owner.get()).ok()?,
            difficulty: owner_difficulty(state, owner),
        },
    ))
}

/// Gold of the owner (web `ownerTreasury`): AI treasuries live in `economy.ai_treasury_by_owner`.
pub(crate) fn owner_treasury(state: &PlayableState, owner: PlayerId) -> f64 {
    state
        .economy
        .ai_treasury_by_owner
        .get(&owner.get())
        .copied()
        .unwrap_or(0.0)
}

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

/// Web `ownerResourceStockAll` + `deductBuildingStockCostAcrossCities` adapter over `economy.city_stock`.
struct StockCity {
    id: String,
    owner: i64,
    stock: Option<StockRecord>,
}

impl StockCitySource for StockCity {
    fn id(&self) -> &str {
        &self.id
    }
    fn owner_id(&self) -> i64 {
        self.owner
    }
    fn surowce(&self) -> Option<&StockRecord> {
        self.stock.as_ref()
    }
    fn surowce_mut(&mut self) -> &mut Option<StockRecord> {
        &mut self.stock
    }
}

fn stock_cities(state: &PlayableState) -> Vec<StockCity> {
    state
        .cities
        .iter()
        .map(|city| StockCity {
            id: city.id.get().to_string(),
            owner: i64::try_from(city.owner_id.get()).unwrap_or(i64::MAX),
            stock: state.economy.city_stock.get(&city.id.get()).cloned(),
        })
        .collect()
}

fn owner_stock_pool(cities: &[StockCity], owner: i64) -> StockRecord {
    let mut pool = StockRecord::new();
    for city in cities.iter().filter(|c| c.owner == owner) {
        for (key, value) in city.stock.iter().flatten() {
            if value.is_finite() {
                *pool.entry(key.clone()).or_insert(0.0) += *value;
            }
        }
    }
    pool
}

/// State stock of the owner, summed over its cities.
pub(crate) fn owner_stock(state: &PlayableState, owner: PlayerId) -> StockRecord {
    let owner_raw = i64::try_from(owner.get()).unwrap_or(i64::MAX);
    owner_stock_pool(&stock_cities(state), owner_raw)
}

/// Deduct `cost` from the owner's city stocks (web `deductBuildingStockCostAcrossCities`).
pub(crate) fn deduct_owner_stock(state: &mut PlayableState, owner: PlayerId, cost: &StockRecord) {
    if cost.is_empty() {
        return;
    }
    let owner_raw = i64::try_from(owner.get()).unwrap_or(i64::MAX);
    let mut cities = stock_cities(state);
    deduct_building_stock_cost_across_cities(&mut cities, owner_raw, cost);
    for city in cities.into_iter().filter(|c| c.owner == owner_raw) {
        if let (Some(stock), Ok(id)) = (city.stock, city.id.parse::<u64>()) {
            state.economy.city_stock.insert(id, stock);
        }
    }
}

/// Unit type of a session unit (`economy.units[id].type_id`, default = starting type).
fn unit_type_of<'a>(state: &'a PlayableState, unit: &'a PlayableUnit) -> &'a str {
    state
        .economy
        .units
        .get(&unit.id.get())
        .and_then(|u| u.type_id.as_deref())
        .unwrap_or_else(|| base_type_id(unit.kind))
}

/// Web `reservedUnitTypeNamesOfOwner`: unit types alive plus those paid in the owner's recruitment queues.
fn reserved_unit_types(state: &PlayableState, owner: PlayerId) -> BTreeSet<String> {
    let mut out: BTreeSet<String> = state
        .units
        .iter()
        .filter(|u| u.owner_id == owner)
        .map(|u| unit_type_of(state, u).to_owned())
        .collect();
    for city in state.cities.iter().filter(|c| c.owner_id == owner) {
        if let Some(queue) = state
            .city_prod_by_city
            .get(&city.id)
            .and_then(|p| p.rekrutacja.as_ref())
        {
            out.extend(queue.iter().map(|item| item.id.clone()));
        }
    }
    out
}

fn own_units_at(state: &PlayableState, owner: PlayerId, at: crate::domain::PositionDto) -> usize {
    state
        .units
        .iter()
        .filter(|u| u.owner_id == owner && u.position == at)
        .count()
}

/// Web `purchaseRecruitmentUnit` called by the AI `build` command for a unit (full gate chain + effects).
pub fn exec_ai_unit_purchase(
    state: &mut PlayableState,
    owner: PlayerId,
    city_id: CityId,
    unit_id: &str,
) -> PurchaseOutcome {
    use PurchaseDecline as D;
    let Some(city) = state
        .cities
        .iter()
        .find(|c| c.id == city_id && c.owner_id == owner)
    else {
        return PurchaseOutcome::Declined(D::NotOwnCity);
    };
    let city_position = city.position;
    let Some(record) = unit_record(unit_id) else {
        return PurchaseOutcome::Declined(D::UnknownUnit);
    };
    let Some(gold) = unit_gold_cost(state, owner, unit_id) else {
        return PurchaseOutcome::Declined(D::UnknownUnit);
    };
    let owner_raw = i64::try_from(owner.get()).unwrap_or(i64::MAX);
    let epoch = owner_epoch(state, owner);
    let (max_mult, cost_mult) = owner_manpower_mults(state, owner);
    let mut mp_cities = manpower_cities(state);
    let recruiting = mp_cities
        .iter()
        .find(|c| c.id == city_id.get().to_string())
        .cloned();
    let has_manpower = recruiting.as_ref().is_some_and(|rc| {
        can_afford_unit_manpower_empire(
            &mp_cities,
            owner_raw,
            rc,
            epoch,
            UNIT_POPULATION_COST,
            max_mult,
            Some(unit_id),
            cost_mult,
        )
    });
    // Web `shouldAIPurchaseUnit`; `aiPurchaseReserveInputs` = {} (no income entry in the port).
    let treasury = owner_treasury(state, owner);
    if !should_ai_purchase_unit(&AiPurchaseInput {
        treasury,
        gold_cost: gold,
        has_manpower,
        reserve: None,
        net_income_per_turn: None,
        upkeep_per_turn: None,
        unit_upkeep_per_turn: None,
    }) {
        return PurchaseOutcome::Declined(D::Gate);
    }
    // `purchaseRecruitmentUnit` gates, in web order.
    if treasury < gold {
        return PurchaseOutcome::Declined(D::Gate);
    }
    if state.oblegane.contains(&city_id) {
        return PurchaseOutcome::Declined(D::UnderSiege);
    }
    let queued_here = state
        .city_prod_by_city
        .get(&city_id)
        .and_then(|p| p.rekrutacja.as_ref())
        .map_or(0, Vec::len);
    let stack = i64::try_from(own_units_at(state, owner, city_position) + queued_here + 1)
        .unwrap_or(i64::MAX);
    if stack > ARMY_STACK_LIMIT {
        return PurchaseOutcome::Declined(D::StackLimit);
    }
    if record.typ.trim() == "Siege" {
        return PurchaseOutcome::Declined(D::SiegeEngine);
    }
    if record.super_jednostka == "TAK" && reserved_unit_types(state, owner).contains(unit_id) {
        return PurchaseOutcome::Declined(D::SuperUnitLimit);
    }
    if record.typ.trim() == "Naval" {
        return PurchaseOutcome::Declined(D::NavalNoWater);
    }
    if !has_manpower {
        return PurchaseOutcome::Declined(D::Manpower);
    }
    let stock_cost = unit_stock_cost(Some(&stock_source_of(record)));
    let stock_cities = stock_cities(state);
    if !can_afford_building_stock(
        Some(&owner_stock_pool(&stock_cities, owner_raw)),
        &stock_cost,
    ) {
        return PurchaseOutcome::Declined(D::Stock);
    }
    let deduction = try_deduct_unit_spawn_costs_empire(
        &mut mp_cities,
        &city_id.get().to_string(),
        owner_raw,
        epoch,
        UNIT_POPULATION_COST,
        max_mult,
        Some(unit_id),
        cost_mult,
    );
    if !deduction.ok {
        return PurchaseOutcome::Declined(D::Manpower);
    }
    // Effects: Manpower of every owner city touched by the deduction, treasury, state stock, queue.
    for mp in mp_cities.iter().filter(|c| c.owner_id == owner_raw) {
        if let (Some(value), Ok(id)) = (mp.manpower, mp.id.parse::<u64>()) {
            state.economy.manpower_by_city.insert(id, value);
        }
    }
    state
        .economy
        .ai_treasury_by_owner
        .insert(owner.get(), treasury - gold);
    deduct_owner_stock(state, owner, &stock_cost);
    let item = ProductionItem {
        kind: ProductionKind::Jednostka,
        id: unit_id.to_owned(),
        nazwa: unit_id.to_owned(),
        koszt: gold,
        postep: None,
        is_general: None,
    };
    let current: CityProduction = state
        .city_prod_by_city
        .get(&city_id)
        .map(CityProduction::from)
        .unwrap_or_default();
    let next = enqueue_recruitment(&current, &item);
    state
        .city_prod_by_city
        .insert(city_id, PlayableCityProduction::from(&next));
    PurchaseOutcome::Purchased
}

/// World movement of a freshly recruited unit: base `Ruch` of the type (default 2) scaled by the world pace.
pub(crate) fn recruited_unit_movement(unit_id: &str, pace: &str) -> f64 {
    let base = unit_record(unit_id).map_or(2.0, |u| u.ruch as f64);
    apply_ruch_swiata_pace(base, pace)
}

/// Recruitment completion for AI owners (web ECONOMY phase `:39800-39870`, before the AI loop): per owner
/// city, up to `min(capacity, free stack slots)` paid units leave the queue and appear on the city hex with
/// full movement. A besieged city or a full stack keeps the queue (the price stays paid). Returns the number
/// of units spawned.
pub fn complete_ai_recruitment(state: &mut PlayableState, owners: &[PlayerId]) -> usize {
    let mut spawned = 0;
    for &owner in owners {
        let epoch = owner_epoch(state, owner);
        let (max_mult, cost_mult) = owner_manpower_mults(state, owner);
        let speed_bonus = civ_matrix().map_or(0.0, |matrix| {
            civ_matrix_param(
                matrix,
                civ_key_of(state, owner),
                "prod_szybkosc_jednostki_proc",
            )
        });
        let city_list: Vec<(CityId, crate::domain::PositionDto, f64)> = state
            .cities
            .iter()
            .filter(|c| c.owner_id == owner)
            .map(|c| (c.id, c.position, f64::from(c.population)))
            .collect();
        for (city_id, position, population) in city_list {
            let Some(prod) = state.city_prod_by_city.get(&city_id) else {
                continue;
            };
            if prod.rekrutacja.as_ref().is_none_or(Vec::is_empty) {
                continue;
            }
            let stack_free = (ARMY_STACK_LIMIT
                - i64::try_from(own_units_at(state, owner, position)).unwrap_or(i64::MAX))
            .max(0);
            if state.oblegane.contains(&city_id) || stack_free <= 0 {
                continue;
            }
            let max_per_turn =
                unit_recruitment_capacity_per_turn(1.0, speed_bonus).min(stack_free as f64);
            let result = advance_recruitment_gated(
                &CityProduction::from(prod),
                (
                    population,
                    state.economy.manpower_by_city.get(&city_id.get()).copied(),
                ),
                epoch,
                max_per_turn,
                true,
                max_mult,
                cost_mult,
            );
            if result.completed.is_empty() {
                continue;
            }
            state
                .city_prod_by_city
                .insert(city_id, PlayableCityProduction::from(&result.prod));
            state
                .economy
                .manpower_by_city
                .insert(city_id.get(), result.manpower);
            for rec in result.completed {
                let id = UnitId::new(state.units.iter().map(|u| u.id.get()).max().unwrap_or(0) + 1);
                let ruch = MovementPoints::new(recruited_unit_movement(
                    &rec.id,
                    &state.params.advanced.world_movement_pace,
                ));
                state.units.push(PlayableUnit {
                    id,
                    owner_id: owner,
                    kind: PlayableUnitKind::Warrior,
                    position,
                    movement: ruch,
                    movement_max: ruch,
                    selected: false,
                });
                if rec.id != base_type_id(PlayableUnitKind::Warrior) {
                    state.economy.units.insert(
                        id.get(),
                        PlayableReplaceUnit {
                            type_id: Some(rec.id.clone()),
                            ..PlayableReplaceUnit::default()
                        },
                    );
                }
                spawned += 1;
            }
        }
    }
    spawned
}

/// Per-owner view for tests and diagnostics: units waiting in the owner's recruitment queues.
pub fn queued_recruits(state: &PlayableState, owner: PlayerId) -> BTreeMap<CityId, Vec<String>> {
    state
        .cities
        .iter()
        .filter(|c| c.owner_id == owner)
        .filter_map(|c| {
            let queue = state.city_prod_by_city.get(&c.id)?.rekrutacja.as_ref()?;
            Some((c.id, queue.iter().map(|i| i.id.clone()).collect()))
        })
        .collect()
}
