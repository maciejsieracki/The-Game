//! R-CLAUDE-TURA-AI-A-20261221 (runda 2, Obrona): port `decideAITurnCore` z pinu `07d2fbd72`
//! (`gra/src/game/ai.ts:3819`) w zakresie czesci A: budowa, ruch, zalozenie miasta, koniec tury.
//!
//! Zastepuje uproszczonego planiste v0.1 (`ai_turn.rs`) w fazie AI `advance_turn`. Planista dziala
//! bezposrednio na `PlayableState` i zwraca liste [`AiCommand`] w kolejnosci weba:
//! (1b) zakladanie miast -> (2) `build` per miasto -> (4) zbiorka armii / zwiadowcy / patrol / idle -> `endTurn`.
//!
//! ## Co jest portem 1:1
//! - `chooseCityProduction` (`ai.ts:1934`): kandydaci wczesnej/srodkowej fazy, punktacja budynkow po grupie
//!   (`GROUP_BUILDING_BASE`), premie Koszar / Biblioteki / Akademii / Spichlerza, mnozniki `majorEarly`,
//!   kara L3, filtr `isProductionAllowed` (z `availableProduction`), promocja najnowszej jednostki tego samego
//!   `Typ`, stabilne sortowanie malejaco po score; priorytet Zwiadowcy (`computeEarlyScoutProductionScore`);
//! - `isLocalExpansionPhase`, `planCityFounding`, `findCityFoundingHex`, `hexCityScore` (`ai.ts:1331`, `:3176`,
//!   `:5814`, `:1449`), limit zalozen na ture (`aiMaxFoundingPerTurn`);
//! - zbiorka armii w pokoju (`ARMY_CONSOLIDATION_ENABLED = true`): `pickRallyCity`, `assignRallyTargets`
//!   (`army-consolidation.ts`), `planScoutExploreStep`, patrol, `applyIdleFallback`;
//! - `firstStep` = trasa (`computePath`) + `farthestStepWithinBudget`: cel `Move` to najdalszy heks trasy w budzecie
//!   ruchu (wykonawca przechodzi trase do wyczerpania budzetu w jednej komendzie).
//!
//! ## War (R-CLAUDE-TURA-AI-D-B2-20261222, B2a)
//! `engageableEnemyUnits/Cities` = owners in relation `wojna`: adjacent attack, march on cities, home defense
//! (4b2), flank units, wartime concentration and front merge ([`crate::domain::ai_war_rules`]), then the two
//! `decideAITurn` overlays (`overlays`): `applyHomeWarPriorities` ([`crate::domain::ai_home_war`]) and
//! `applyArmySeeksEnemyArmy` ([`crate::domain::ai_army_seeks_army`]).
//! R-CLAUDE-TURA-AI-D-B3-20261222: `atWarWithCiv` = some other city owner is at war; recapture and lost-city
//! rules require diplomatic contact (`hasContactWith`; the session has no contact discovery yet, so without
//! imported contacts every civilization is known) and read the city founder (`founded_by_city`). Sieges of
//! walled cities run after the AI loop ([`crate::domain::ai_auto_siege`]).
//!
//! ## Jawne odstepstwa (NIE parytet; brak danych w stanie sesji albo czesc B2b)
//! 1. Brak mgly AI (`visibleHexes`), wiosek, `rememberedTargets`, barbarzyncow, miast-panstw AI
//!    (`decideDefensiveCopyTurn`), wojen wymuszonych epoki (`forcedWar`) i celow klastra.
//! 2. B2b (nieprzeportowane): all-in na stolice (`warAllInCapital.ts`, wlaczony w grze przez `main.ts`),
//!    kampania wodza, forty, ulepszenia, dyplomacja AI (`decideAIDiplomacy`), szturm obronionego miasta po
//!    oblezeniu (bitwa bez udzialu gracza), wykonanie prosb o przemarsz.
//! 3. `canAfford`/`itemCost`/zapasy surowcow, kompozycja armii (`civType`) - czesciowo brak w stanie sesji.
//!    `civAiProfile`, `powerRank`, `powerOfOwner`, `marchGuard`, `territoryNodes` i pamiec obrony domu niesie
//!    [`AiTurnOpts`] (`ai_turn_profile.rs`/`ai_march_guard.rs`): `decide_ai_turn_core`/`decide_ai_turn_session` =
//!    opcje nieobecne (premie panelu = 0, `ekspansywnosc` = 0, `sklonnoscDoPodboju` = 2, brak straznika,
//!    terytorium = promien miast, brak histerezy); faza AI sesji przekazuje je przez `*_with`.
//! 4. Wioski, rzeki i zloza: stan sesji ich nie ma (`findNearestVillage` = brak, `rzeka` = false).
//! 5. Epoka wlasciciela = 1 dla `availableProduction` i `civEra` (stan sesji nie sledzi epoki per wlasciciel).
//! 6. Generalowie (`isGeneral`), transport morski (`seaRaider`, `embarked`) nie istnieja w stanie.
//! 7. Liczba wolnych miast-panstw (`countFreeIndependentCityStates`): wlasciciele miast spoza `state.players`.

use std::collections::{BTreeMap, HashMap, HashSet};
use std::sync::OnceLock;

use serde_json::Value;

use crate::data::buildings_tech::parse_buildings;
use crate::data::terrain_map::parse_terrain_yields;
use crate::data::units_combat::parse_units;
use crate::domain::ai_move_range::farthest_step_within_budget;
use crate::domain::ai_turn::AiCommand;
use crate::domain::ai_turn_profile::{
    power_goal_founding_interval, production_score_boosts, treasury_praca_for_founding, AiTurnOpts,
};
use crate::domain::ai_war_rules::{
    assign_home_defenders, cluster_units_by_proximity, eligible_for_concentration,
    home_defender_pool, is_flanking_unit, is_home_defense_threat, nearest_unit,
    plan_army_concentration, plan_army_front_merge, CONCENTRATION_RADIUS,
};
use crate::domain::army_consolidation::{
    army_consolidation_home_group_size, ARMY_CONSOLIDATION_ENABLED,
};
use crate::domain::building_costs::p6_7b::{
    can_afford_building_stock, scale_cost_by_epoch, unit_stock_cost, BuildingStockSource,
    EpochInput, StockRecord, UnitStockCostSource,
};
use crate::domain::diplomacy::is_relation_at_war;
use crate::domain::pathfinding::ruch_jednostek::{
    build_move_occupancy, compute_path, compute_reachable_occ, end_blocked_keys, hex_distance,
    terrain_move_cost, Klucz, RuchJednostka, RuchMapa,
};
use crate::domain::playable::{PlayableState, PlayableTerrain};
use crate::domain::playable_movement::{ruch_jednostki_from_state, ruch_mapa_from_state};
use crate::domain::production_units::{
    available_production, newest_available_same_type_unit, AvailabilityContext, BuildingAvailRow,
    BuildingCostRow, CityProduction, ProductionAvailabilityCtx, UnitCostRow, UnitReplaceRow,
    UnitRow,
};
use crate::domain::territory::{is_in_territory, CityNode};
use crate::domain::turn_war_epoch::{empire_epoch_for_owner, game_start_era, owner_era_facts};
use crate::domain::{CityId, PlayerId};

mod overlays;

const SCOUT_TYPE_ID: &str = "Zwiadowca";
/// Web `AI_FRONT_DETECTION_VICINITY_HEX` (also the default radius of `isEnemyNearOwnTerritory`).
const FRONT_DETECTION_VICINITY_HEX: i64 = 8;
const AI_EARLY_SCOUT_TARGET: usize = 2;
const AI_EARLY_SCOUT_REPEAT_PENALTY: f64 = 80.0;
const AI_LOCAL_PHASE_MAX_TURN: u32 = 20;
const AI_MAJOR_EARLY_MAX_TURN: u32 = 40;
const AI_MAJOR_EARLY_MAX_TURN_L1: u32 = 25;
const AI_MAJOR_EARLY_MAX_AVG_POP: f64 = 5.0;
const AI_MAJOR_EARLY_MAX_BUILDINGS_AVG: f64 = 4.0;
const AI_MAJOR_EARLY_ECON_BUILDING_MULT: f64 = 0.70;
const AI_L3_PEACE_WARRIOR_SCORE_PENALTY: f64 = 40.0;
const AI_THREAT_MAJOR_UNIT_SCORE_BASE: f64 = 300.0;
const AI_THREAT_MAJOR_DEV_BOOST: f64 = 120.0;
/// Web `AI_MAJOR_WALL_THREAT_BONUS` (`ai.ts:1728`) i `MAJOR_FORTIFICATION_IDS` (`ai.ts:1725`).
const AI_MAJOR_WALL_THREAT_BONUS: f64 = 180.0;
const MAJOR_FORTIFICATION_IDS: [&str; 4] = ["mury", "mury_kamienne", "fort", "baszta"];
const AI_MAJOR_GRANARY_PRIORITY_BONUS_WEAK: f64 = 8.0;
const AI_MAJOR_GRANARY_PRIORITY_BONUS_STRONG: f64 = 110.0;
const AI_COLONIZATION_AGGRESSIVE_ERA_MAX: u32 = 3;
const AI_COLONIZATION_SURGE_MAX_PER_TURN: usize = 2;
const AI_COLONIZATION_SOURCE_MIN_POP: u32 = 5;
const AI_COLONIZATION_SOURCE_MIN_POP_L3: u32 = 4;
const AI_FOUNDING_SOURCE_MIN_POP: u32 = 3;
const GROUP_BUILDING_DEFAULT: f64 = 50.0;
const GROUP_BUILDING_COST_WEIGHT: f64 = 0.3;
fn ai_params_json() -> &'static Value {
    static PARAMS: OnceLock<Value> = OnceLock::new();
    PARAMS.get_or_init(|| {
        serde_json::from_str(include_str!("../../data/ai-params.json"))
            .expect("embedded ai-params.json must parse")
    })
}

/// Web `getAiParam(data, key, fallback)`.
pub(crate) fn ai_param(key: &str, fallback: f64) -> f64 {
    ai_params_json()
        .get(key)
        .and_then(|entry| entry.get("wartosc"))
        .and_then(Value::as_f64)
        .unwrap_or(fallback)
}

fn group_base(grupa: &str) -> f64 {
    match grupa {
        "Zdrowie" => 150.0,
        "Produkcja surowców" => 140.0,
        "Żywność" => 130.0,
        "Handel i pieniądz" => 120.0,
        "Prawo i administracja" => 110.0,
        "Wojsko i obrona" => 90.0,
        "Nauka i kultura" => 80.0,
        "Wiara" => 70.0,
        _ => GROUP_BUILDING_DEFAULT,
    }
}

/// Dane statyczne: wiersze `availableProduction`, grupy i koszty budynkow, wiersze jednostek.
struct CoreData {
    building_rows: Vec<BuildingAvailRow>,
    unit_rows: Vec<UnitReplaceRow>,
    /// Kolejnosc `data.buildings`: (id, grupa, kosztBudowy).
    buildings: Vec<(String, String, f64)>,
    /// Web `buildingStockCost(def)` per id budynku (FALA2 + mnoznik ery wejscia).
    building_stock: HashMap<String, StockRecord>,
    /// Web `unitStockCost(def)` per nazwa jednostki.
    unit_stock: HashMap<String, StockRecord>,
    /// Web `Object.keys(unitStockCost) + Object.keys(unitRecruitUpkeepReserve)` w kolejnosci wstawiania JS.
    unit_deficit_keys: HashMap<String, Vec<String>>,
}

/// Web `stripDiacriticsLower` dla nazw surowcow z `units.json` (Drewno, Brąz, Żelazo): NFD usuwa ogonki
/// i kropki; `ł` nie ma rozkladu NFD, wiec zostaje (jak w JS).
fn strip_diacritics_lower(text: &str) -> String {
    text.trim()
        .chars()
        .map(|c| match c {
            'ą' | 'Ą' => 'a',
            'ć' | 'Ć' => 'c',
            'ę' | 'Ę' => 'e',
            'ń' | 'Ń' => 'n',
            'ó' | 'Ó' => 'o',
            'ś' | 'Ś' => 's',
            'ź' | 'Ź' | 'ż' | 'Ż' => 'z',
            other => other,
        })
        .collect::<String>()
        .to_lowercase()
}

fn non_empty(text: &str) -> Option<String> {
    let trimmed = text.trim();
    if trimmed.is_empty() {
        None
    } else {
        Some(text.to_owned())
    }
}

fn core_data() -> &'static CoreData {
    static DATA: OnceLock<CoreData> = OnceLock::new();
    DATA.get_or_init(|| {
        let buildings = parse_buildings().expect("embedded buildings.json must parse");
        let building_rows = buildings
            .iter()
            .map(|b| BuildingAvailRow {
                cost: BuildingCostRow {
                    id: b.id.clone(),
                    nazwa: b.nazwa.clone(),
                    koszt_budowy: b.koszt_budowy as f64,
                    przyrost_kosztu: b.przyrost_kosztu as f64,
                    epoka_wejscia: Some(b.epoka_wejscia as f64),
                    lokalizacja: b.lokalizacja.clone(),
                },
                upgrade_from: b.upgrade_from.as_deref().and_then(non_empty),
                suppressed: b.suppressed,
                tech_unlock: non_empty(&b.tech_unlock),
                wymagany_surowiec: b.wymagany_surowiec.as_deref().and_then(non_empty),
                odblokowuje: b.odblokowuje.as_deref().and_then(non_empty),
            })
            .collect();
        let unit_rows = parse_units()
            .expect("embedded units.json must parse")
            .iter()
            .map(|u| UnitReplaceRow {
                cost: UnitCostRow {
                    jednostka: u.jednostka.clone(),
                    epoka: Some(u.epoka.clone()),
                    pieniadz_koszt: Some(u.pieniadz_koszt as f64),
                    super_jednostka: Some(u.super_jednostka.clone()),
                    rola: Some(u.rola_linia.clone()),
                    surowiec: u.surowiec.clone(),
                },
                typ: Some(u.typ.clone()),
                nacja: Some(u.nacja.clone()),
                tech: Some(u.tech.clone()),
                w_zamian_za: Some(u.w_zamian_za.clone()),
                zastap_specjalnie: Some(u.zastap_specjalnie.clone()),
            })
            .collect();
        let building_stock = buildings
            .iter()
            .map(|b| {
                let raw = b.koszt_surowce.as_ref().map(|k| {
                    let mut map: std::collections::BTreeMap<String, Option<f64>> =
                        std::collections::BTreeMap::new();
                    for (key, value) in [
                        ("drewno", k.drewno),
                        ("kamien", k.kamien),
                        ("cegla", k.cegla),
                    ] {
                        if let Some(v) = value {
                            map.insert(key.to_owned(), Some(v as f64));
                        }
                    }
                    map
                });
                let source = BuildingStockSource {
                    epoka_wejscia: Some(b.epoka_wejscia as f64),
                    koszt_surowce: raw,
                };
                (
                    b.id.clone(),
                    crate::domain::building_costs::p6_7b::building_stock_cost(Some(&source)),
                )
            })
            .collect();
        let units = parse_units().expect("embedded units.json must parse");
        let mut unit_stock = HashMap::new();
        let mut unit_deficit_keys = HashMap::new();
        for u in &units {
            let epoch = EpochInput::Text(u.epoka.clone());
            let source = UnitStockCostSource {
                jednostka: Some(u.jednostka.clone()),
                typ: Some(u.typ.clone()),
                epoka: epoch.clone(),
                surowiec: u.surowiec.clone(),
                surowiec_ilosc: Some(u.surowiec_ilosc as f64),
            };
            let cost = unit_stock_cost(Some(&source));
            // Kolejnosc kluczy JS: najpierw surowiec jednostki, potem `kon` (jezdne).
            let mut keys: Vec<String> = Vec::new();
            if let Some(name) = u.surowiec.as_deref() {
                let key = strip_diacritics_lower(name);
                if cost.contains_key(&key) && !keys.contains(&key) {
                    keys.push(key);
                }
            }
            for key in cost.keys() {
                if !keys.contains(key) {
                    keys.push(key.clone());
                }
            }
            // `unitRecruitUpkeepReserve` (1 tura) = `unitResourceUpkeep`: klucz z nazwy surowca utrzymania.
            if let Some(name) = u.utrzymanie_surowiec.as_deref() {
                let trimmed = name.trim();
                if !trimmed.is_empty()
                    && trimmed != "-"
                    && u.utrzymanie_surowiec_ilosc > 0
                    && scale_cost_by_epoch(u.utrzymanie_surowiec_ilosc as f64, &epoch) > 0.0
                {
                    let key = strip_diacritics_lower(trimmed);
                    if !key.is_empty() && !keys.contains(&key) {
                        keys.push(key);
                    }
                }
            }
            unit_stock.insert(u.jednostka.clone(), cost);
            unit_deficit_keys.insert(u.jednostka.clone(), keys);
        }
        CoreData {
            building_rows,
            unit_rows,
            buildings: buildings
                .iter()
                .map(|b| (b.id.clone(), b.grupa.clone(), b.koszt_budowy as f64))
                .collect(),
            building_stock,
            unit_stock,
            unit_deficit_keys,
        }
    })
}

/// Wiersze `data.units` (`Jednostka`, `Typ`, `Epoka`) dla `newestAvailableSameTypeUnit`.
fn unit_rows_flat() -> &'static Vec<(String, String, String)> {
    static ROWS: OnceLock<Vec<(String, String, String)>> = OnceLock::new();
    ROWS.get_or_init(|| {
        parse_units()
            .expect("embedded units.json must parse")
            .iter()
            .map(|u| (u.jednostka.clone(), u.typ.clone(), u.epoka.clone()))
            .collect()
    })
}

/// Web `isCivilianUnit` (`units/setup.ts:203`).
pub(crate) fn is_civilian(unit: &RuchJednostka) -> bool {
    matches!(unit.category.as_str(), "osadnik" | "robotnik" | "zwiadowca")
        || matches!(
            unit.type_id.as_deref(),
            Some("Zwiadowca" | "Osadnik" | "Robotnik")
        )
}

/// Web `isScoutUnit` (`ai.ts:1304`).
pub(crate) fn is_scout(unit: &RuchJednostka) -> bool {
    unit.type_id.as_deref() == Some(SCOUT_TYPE_ID) || unit.category == "zwiadowca"
}

/// Inputs of the wartime army muster (concentration and front merge).
struct WarMuster<'a> {
    my: &'a [&'a CCity],
    my_units: &'a [&'a RuchJednostka],
    enemy_units: &'a [&'a RuchJednostka],
    defenders: &'a BTreeMap<String, &'a RuchJednostka>,
    excluded: &'a HashSet<String>,
}

#[derive(Debug, Clone)]
struct CCity {
    id: u64,
    owner: i64,
    q: i32,
    r: i32,
    pop: u32,
}

/// Kontekst jednej decyzji (jeden wlasciciel AI).
struct Ctx<'a> {
    state: &'a PlayableState,
    owner: i64,
    owner_id: PlayerId,
    units: Vec<RuchJednostka>,
    mapa: RuchMapa,
    cities: Vec<CCity>,
    turn: u32,
    /// Web `poziomTrudnosci` (1..=3) z etykiety trudnosci sesji.
    level: u8,
    praca: f64,
    /// Web `opts.canAfford` podane (`main.ts:41124`): bramka budzetowa surowcow panstwa w `chooseCityProduction`.
    can_afford_gate: bool,
    /// Web `empireEpochForOwner(owner)` (numer epoki: kamien 1, braz 2, zelazo 3).
    epoch: f64,
    /// Wlasciciele, z ktorymi ten AI jest w stanie `wojna` (web `canEngageOwner`).
    war_owners: Vec<i64>,
    /// Web `opts.atWarWithCiv` (`atWarWithCivFor`, `main.ts:35014`): at war with a civilization that still has
    /// a city (barbarians and eliminated owners have none).
    at_war_with_civ: bool,
    /// R-CLAUDE-TURA-AI-D-B (B1): web `civAiProfile` / `powerRank` / `powerOfOwner` / `marchGuard`; `Default` = absent.
    opts: &'a AiTurnOpts,
}

/// Web `empireEpochForOwner(owner)` jak w [`Ctx::new`]: epoka wlasciciela dla bramek zakupu/rekrutacji
/// (R-CLAUDE-TURA-AI-D-A-20261221). Przy bledzie faktow = epoka startu gry.
pub(crate) fn owner_epoch(state: &PlayableState, owner: PlayerId) -> f64 {
    let raw = i64::try_from(owner.get()).expect("PlayerId miesci sie w i64");
    let facts = owner_era_facts(state);
    empire_epoch_for_owner(raw, &facts, game_start_era(&state.params.epoch_id))
        .map_or_else(|_| game_start_era(&state.params.epoch_id), |(era, _)| era)
}

pub(crate) fn difficulty_level(label: &str) -> u8 {
    match label {
        "Łatwy" | "easy" => 1,
        "Trudny" | "hard" => 3,
        _ => 2,
    }
}

/// Sufit populacji bez Spichlerza (`AI_POP_CAP_NO_GRANARY_BY_DIFFICULTY`).
fn pop_cap_no_granary(level: u8) -> u32 {
    match level {
        1 => 6,
        3 => 4,
        _ => 5,
    }
}

fn dist(aq: i32, ar: i32, bq: i32, br: i32) -> i64 {
    hex_distance(aq, ar, bq, br)
}

impl<'a> Ctx<'a> {
    fn new(
        state: &'a PlayableState,
        owner: PlayerId,
        can_afford_gate: bool,
        opts: &'a AiTurnOpts,
    ) -> Self {
        let raw = i64::try_from(owner.get()).expect("PlayerId miesci sie w i64");
        let facts = owner_era_facts(state);
        let epoch = empire_epoch_for_owner(raw, &facts, game_start_era(&state.params.epoch_id))
            .map_or_else(|_| game_start_era(&state.params.epoch_id), |(era, _)| era);
        let mut war_owners: Vec<i64> = Vec::new();
        for player in &state.players {
            if player.id == owner {
                continue;
            }
            let at_war = state
                .war
                .diplomacy
                .relation(owner, player.id)
                .is_some_and(is_relation_at_war);
            if at_war {
                war_owners.push(i64::try_from(player.id.get()).expect("PlayerId miesci sie w i64"));
            }
        }
        let at_war_with_civ = state.cities.iter().any(|city| {
            city.owner_id != owner
                && state
                    .war
                    .diplomacy
                    .relation(owner, city.owner_id)
                    .is_some_and(is_relation_at_war)
        });
        Self {
            can_afford_gate,
            epoch,
            war_owners,
            at_war_with_civ,
            opts,
            state,
            owner: raw,
            owner_id: owner,
            units: ruch_jednostki_from_state(state),
            mapa: ruch_mapa_from_state(state),
            cities: state
                .cities
                .iter()
                .map(|city| CCity {
                    id: city.id.get(),
                    owner: i64::try_from(city.owner_id.get()).expect("PlayerId miesci sie w i64"),
                    q: i32::from(city.position.x()),
                    r: i32::from(city.position.y()),
                    pop: city.population,
                })
                .collect(),
            turn: state.turn,
            level: difficulty_level(&state.params.difficulty),
            praca: state
                .economy
                .praca_pool_by_owner
                .get(&owner.get())
                .copied()
                .unwrap_or(0.0),
        }
    }

    /// Web `opts.civAiProfile?.ekspansywnosc ?? 0`.
    fn expansiveness(&self) -> f64 {
        self.opts.civ_profile.map_or(0.0, |p| p.expansiveness)
    }

    /// Web `opts.civAiProfile?.sklonnoscDoPodboju ?? 2`.
    fn conquest_inclination(&self) -> f64 {
        self.opts
            .civ_profile
            .map_or(2.0, |p| p.conquest_inclination)
    }

    /// Web `currentTurn % interval === 0 && (opts.powerRank ?? 1) > 1` (the Rust turn is always defined).
    fn power_goal_turn(&self, interval: u32) -> bool {
        interval > 0 && self.turn.is_multiple_of(interval) && self.opts.power_rank.unwrap_or(1) > 1
    }

    fn my_cities(&self) -> Vec<&CCity> {
        self.cities
            .iter()
            .filter(|c| c.owner == self.owner)
            .collect()
    }

    fn my_units(&self) -> Vec<&RuchJednostka> {
        self.units
            .iter()
            .filter(|u| u.owner_id == self.owner)
            .collect()
    }

    fn built_of(&self, city_id: u64) -> Vec<String> {
        self.state
            .stores
            .buildings_by_city
            .get(&city_id)
            .cloned()
            .unwrap_or_default()
    }

    fn scouts_of_owner(&self) -> usize {
        self.units
            .iter()
            .filter(|u| u.owner_id == self.owner && is_scout(u))
            .count()
    }

    fn colonization_min_pop(&self) -> u32 {
        if self.level == 3 {
            AI_COLONIZATION_SOURCE_MIN_POP_L3
        } else {
            AI_COLONIZATION_SOURCE_MIN_POP
        }
    }

    /// Web `countFreeIndependentCityStates`: wlasciciele miast spoza `state.players`.
    fn free_city_states(&self) -> usize {
        let mut owners: Vec<i64> = Vec::new();
        for city in &self.cities {
            let is_player = self
                .state
                .players
                .iter()
                .any(|p| i64::try_from(p.id.get()).ok() == Some(city.owner));
            if !is_player && city.owner > 0 && !owners.contains(&city.owner) {
                owners.push(city.owner);
            }
        }
        owners.len()
    }

    // ---------------------------------------------------------------- produkcja

    /// Zbior id (id budynku, nazwa, nazwa jednostki) dozwolonych w miescie (`availableProduction`).
    fn allowed_set(&self, city_id: u64) -> HashSet<String> {
        let built_owned = self.built_of(city_id);
        let built: Vec<&str> = built_owned.iter().map(String::as_str).collect();
        let techs_owned: Vec<String> = self
            .state
            .stores
            .researched_techs_by_owner
            .get(&self.owner_id.get())
            .map(|set| set.iter().cloned().collect())
            .unwrap_or_default();
        let techs: Vec<&str> = techs_owned.iter().map(String::as_str).collect();
        let queue = self
            .state
            .city_prod_by_city
            .get(&CityId::new(city_id))
            .map(CityProduction::from)
            .unwrap_or_default()
            .kolejka;
        let is_capital = self
            .state
            .cities
            .iter()
            .find(|c| c.id.get() == city_id)
            .map(|c| c.is_capital);
        let data = core_data();
        let ctx = ProductionAvailabilityCtx {
            epoch: self.epoch,
            building_level: f64::NAN,
            built_building_ids: &built,
            production_queue: &queue,
            unlocked_techs: &techs,
            civ_key: None,
            civ_unit_nacja: None,
            city_has_coast_or_river: false,
            city_has_river: false,
            show_stock_gated_units: true,
            show_resource_gated_buildings: true,
            alive_unit_type_names: &[],
            empire_built_ids: None,
            cost: AvailabilityContext {
                is_capital,
                ..Default::default()
            },
        };
        let mut out = HashSet::new();
        for item in available_production(&data.building_rows, &data.unit_rows, &ctx) {
            out.insert(item.id.clone());
            out.insert(item.nazwa.clone());
        }
        out
    }

    /// Web `ownerResourceStockAll(cities, owner)`: suma `City.surowce` miast wlasciciela (wartosci skonczone).
    fn owner_pool(&self) -> StockRecord {
        let mut pool = StockRecord::new();
        for city in self.cities.iter().filter(|c| c.owner == self.owner) {
            let Some(stock) = self.state.economy.city_stock.get(&city.id) else {
                continue;
            };
            for (key, value) in stock {
                if value.is_finite() {
                    *pool.entry(key.clone()).or_insert(0.0) += *value;
                }
            }
        }
        pool
    }

    /// Web `opts.canAfford(cityId, id)` (`main.ts:41124`): budynek -> `buildingStockCost`, jednostka ->
    /// `canAffordUnitRecruitFull` (= `unitStockCost`); nieznana pozycja = stac.
    fn can_afford_item(&self, pool: &StockRecord, id: &str) -> bool {
        let data = core_data();
        if let Some(cost) = data.building_stock.get(id) {
            return cost.is_empty() || can_afford_building_stock(Some(pool), cost);
        }
        match data.unit_stock.get(id) {
            Some(cost) => can_afford_building_stock(Some(pool), cost),
            None => true,
        }
    }

    /// Web `boostCandidatesForResourceDeficits` (`ai.ts:2750`).
    fn boost_for_deficits(
        candidates: &mut Vec<(String, f64)>,
        deficit_keys: &[String],
        built: &[String],
        economy: f64,
    ) {
        for key in deficit_keys {
            let ids: &[&str] = match key.as_str() {
                "drewno" => &["stolarnia"],
                "glina" => &["garncarnia", "cegielnia"],
                "kamien" => &["kamieniarski"],
                "ruda" => &["kuznia"],
                "cegla" => &["cegielnia"],
                "braz" => &["odlewnia_brazu"],
                "zelazo" => &["odlewnia_zelaza"],
                "stal" => &["wielka_odlewnia"],
                "ceramika" => &["garncarnia"],
                _ => &[],
            };
            for id in ids {
                if built.iter().any(|b| b == id) {
                    continue;
                }
                if let Some(entry) = candidates.iter_mut().find(|c| c.0 == *id) {
                    entry.1 += 85.0;
                } else {
                    candidates.push(((*id).to_owned(), 200.0 + economy));
                }
            }
        }
    }

    /// Web `ai.ts:2335-2377`: priorytet konwerterow (cegla/braz/zelazo/stal) przed konsumentami, gdy brak
    /// konwertera i brak zapasu.
    fn converter_priority(
        &self,
        candidates: &mut Vec<(String, f64)>,
        built: &[String],
        pool: &StockRecord,
    ) {
        let data = core_data();
        let pairs: [(&str, &str, &[&str]); 4] = [
            ("cegla", "cegielnia", &[]),
            (
                "braz",
                "odlewnia_brazu",
                &["odlewnia_brazu", "odlewnia_zelaza", "wielka_odlewnia"],
            ),
            (
                "zelazo",
                "odlewnia_zelaza",
                &["odlewnia_zelaza", "wielka_odlewnia"],
            ),
            ("stal", "wielka_odlewnia", &["wielka_odlewnia"]),
        ];
        for (resource, converter, alternatives) in pairs {
            if alternatives.iter().any(|id| built.iter().any(|b| b == id)) {
                continue;
            }
            let Some(consumer_idx) = candidates.iter().position(|c| {
                c.0 != converter
                    && data
                        .building_stock
                        .get(&c.0)
                        .and_then(|cost| cost.get(resource))
                        .is_some_and(|amount| *amount > 0.0)
            }) else {
                continue;
            };
            let consumer_id = candidates[consumer_idx].0.clone();
            let consumer_score = candidates[consumer_idx].1;
            if self.can_afford_item(pool, &consumer_id) {
                continue;
            }
            if let Some(entry) = candidates.iter_mut().find(|c| c.0 == converter) {
                entry.1 = entry.1.max(consumer_score + 1.0);
            } else {
                candidates.push((converter.to_owned(), consumer_score + 1.0));
            }
            candidates[consumer_idx].1 = consumer_score - 1.0;
        }
    }

    /// Web `collectMilitaryRecruitStockDeficits` + `expandRecruitResourceKeys` (`ai.ts:2741-2790`).
    fn recruit_stock_deficits(
        &self,
        candidates: &[(String, f64)],
        allowed: &HashSet<String>,
        pool: &StockRecord,
        building_ids: &HashSet<&str>,
    ) -> Vec<String> {
        let data = core_data();
        let mut keys: Vec<String> = Vec::new();
        for (id, _) in candidates {
            if building_ids.contains(id.as_str()) || is_civilian_name(id) {
                continue;
            }
            if !allowed.contains(id) {
                continue;
            }
            if self.can_afford_item(pool, id) {
                continue;
            }
            if let Some(unit_keys) = data.unit_deficit_keys.get(id) {
                for key in unit_keys {
                    if !keys.contains(key) {
                        keys.push(key.clone());
                    }
                }
            }
        }
        let mut expanded: Vec<String> = Vec::new();
        for key in keys {
            if !expanded.contains(&key) {
                expanded.push(key.clone());
            }
            let upstream: &[&str] = match key.as_str() {
                "braz" => &["ruda", "ruda_cyny"],
                "zelazo" => &["ruda_zelaza"],
                "cegla" => &["glina", "drewno"],
                _ => &[],
            };
            for up in upstream {
                if !expanded.iter().any(|e| e == up) {
                    expanded.push((*up).to_owned());
                }
            }
        }
        expanded
    }

    /// Web `computeMajorAiEarlyGame`.
    fn major_early(&self, my: &[&CCity], avg_built: f64) -> bool {
        // L1 oraz L3 z bonusowym miastem startowym (R-AI-TRUDNOSC P2-Q2=A): limit 25 tur.
        let l3_bonus_city =
            self.level == 3 && ai_param("trudnosc_poziom3_startowe_miasta", 1.0) >= 1.0;
        let max_turn = if self.level == 1 || l3_bonus_city {
            AI_MAJOR_EARLY_MAX_TURN_L1
        } else {
            AI_MAJOR_EARLY_MAX_TURN
        };
        if self.turn <= max_turn {
            return true;
        }
        if my.is_empty() {
            return false;
        }
        let avg_pop = my.iter().map(|c| f64::from(c.pop)).sum::<f64>() / my.len() as f64;
        avg_pop < AI_MAJOR_EARLY_MAX_AVG_POP || avg_built < AI_MAJOR_EARLY_MAX_BUILDINGS_AVG
    }

    /// Web `chooseCityProduction` (major AI, tryb pokojowy; zob. odstepstwa w naglowku modulu).
    fn choose_city_production(&self, city: &CCity, my: &[&CCity]) -> Option<String> {
        let data = core_data();
        let built = self.built_of(city.id);
        let avg_built = my
            .iter()
            .map(|c| self.built_of(c.id).len() as f64)
            .sum::<f64>()
            / (my.len().max(1) as f64);
        let major_early = self.major_early(my, avg_built);
        let threat_range = ai_param("ekspansja_zagroz_zasieg", 7.0);
        let under_threat = self.units.iter().any(|u| {
            u.owner_id != self.owner && (dist(city.q, city.r, u.q, u.r) as f64) <= threat_range
        });
        let prod_key = format!("trudnosc_poziom{}_bonus_produkcja", self.level);
        let fallback_bonus = match self.level {
            1 => 0.0,
            2 => 0.1,
            _ => 0.25,
        };
        let diff_prod_bonus = (ai_param(&prod_key, fallback_bonus) * 200.0).round();
        // Web `ai.ts:1973-1980`: panel boosts (civAiProfile) and +40 economy every third turn while `powerRank > 1`.
        let panel = production_score_boosts(self.opts.civ_profile.as_ref());
        let power_goal = self.power_goal_turn(3) && !major_early;
        let economy = 100.0 + diff_prod_bonus + panel.economy + if power_goal { 40.0 } else { 0.0 };
        let military = 100.0 + panel.military;
        let science = 100.0 + panel.science;

        // (id, score)
        let mut candidates: Vec<(String, f64)> = Vec::new();
        let early_phase = my.len() < 3;
        let mut dev_boost = false;
        if under_threat {
            candidates.push((
                "Wojownik".to_owned(),
                AI_THREAT_MAJOR_UNIT_SCORE_BASE + military,
            ));
            candidates.push((
                "Łucznik".to_owned(),
                AI_THREAT_MAJOR_UNIT_SCORE_BASE + military - 15.0,
            ));
            dev_boost = true;
        }
        if early_phase {
            let scouts = self.scouts_of_owner();
            if scouts < AI_EARLY_SCOUT_TARGET {
                let mut score = 320.0 + economy;
                if scouts >= 1 {
                    score -= AI_EARLY_SCOUT_REPEAT_PENALTY;
                }
                candidates.push((SCOUT_TYPE_ID.to_owned(), score));
            }
            let guarded = self
                .units
                .iter()
                .any(|u| u.owner_id == self.owner && dist(u.q, u.r, city.q, city.r) <= 1);
            if !guarded {
                let score = if major_early {
                    110.0 + military * 0.5
                } else {
                    190.0 + military
                };
                candidates.push(("Wojownik".to_owned(), score));
            }
            if major_early {
                candidates.push(("Łucznik".to_owned(), 90.0 + military * 0.5));
            } else {
                candidates.push(("Łucznik".to_owned(), 180.0 + military));
            }
        } else {
            candidates.push(("Wojownik".to_owned(), 170.0 + military));
            candidates.push(("Łucznik".to_owned(), 165.0 + military));
        }

        // Kandydaci-budynki (collectAvailableBuildingCandidates) - po `availableProduction`.
        let allowed = self.allowed_set(city.id);
        let mut buildings: Vec<(String, f64)> = Vec::new();
        for (id, grupa, koszt) in &data.buildings {
            if built.iter().any(|b| b == id) {
                continue;
            }
            let row = data.building_rows.iter().find(|row| &row.cost.id == id);
            if let Some(row) = row {
                if let Some(upgrade) = &row.upgrade_from {
                    if !built.iter().any(|b| b == upgrade.trim()) {
                        continue;
                    }
                }
            }
            if !allowed.contains(id) {
                continue;
            }
            let bonus = match grupa.as_str() {
                "Wojsko i obrona" => military,
                "Nauka i kultura" => science,
                _ => economy,
            };
            buildings.push((
                id.clone(),
                group_base(grupa) + bonus - GROUP_BUILDING_COST_WEIGHT * koszt,
            ));
        }
        if dev_boost {
            for entry in &mut buildings {
                entry.1 += AI_THREAT_MAJOR_DEV_BOOST;
            }
        }
        // R-CLAUDE-TURA-AI-C: web `ai.ts:2132-2143` (major AI, R-AI-PRODUKCJA-Z-DOSTEPNYCH-BUDYNKOW-Q1 r2): miasto
        // zagrozone podbija score fortyfikacji (`MAJOR_FORTIFICATION_IDS`) o `AI_MAJOR_WALL_THREAT_BONUS`.
        // Bonus miasta przygranicznego (`isBorderCity`, wymaga `territoryNodes`) - luka D.
        if under_threat {
            for entry in &mut buildings {
                if MAJOR_FORTIFICATION_IDS.contains(&entry.0.as_str()) {
                    entry.1 += AI_MAJOR_WALL_THREAT_BONUS;
                }
            }
        }
        if !early_phase {
            if let Some(entry) = buildings.iter_mut().find(|e| e.0 == "koszary") {
                entry.1 += 110.0;
            }
        }
        if !major_early {
            for id in ["biblioteka", "akademia"] {
                if let Some(entry) = buildings.iter_mut().find(|e| e.0 == id) {
                    entry.1 += 90.0;
                }
            }
        }
        let granary_bonus = if built.iter().any(|b| b == "akwedukt") {
            0.0
        } else {
            let cap = if built.iter().any(|b| b == "spichlerz_ii") {
                12
            } else if built.iter().any(|b| b == "spichlerz") {
                8
            } else {
                pop_cap_no_granary(self.level)
            };
            if city.pop >= cap {
                AI_MAJOR_GRANARY_PRIORITY_BONUS_STRONG
            } else {
                AI_MAJOR_GRANARY_PRIORITY_BONUS_WEAK
            }
        };
        for id in ["spichlerz", "spichlerz_ii"] {
            if let Some(entry) = buildings.iter_mut().find(|e| e.0 == id) {
                entry.1 += granary_bonus;
            }
        }
        candidates.extend(buildings);

        let building_ids: HashSet<&str> = data.buildings.iter().map(|b| b.0.as_str()).collect();
        if major_early {
            for entry in &mut candidates {
                if entry.0 == "Wojownik" || entry.0 == "Łucznik" {
                    entry.1 = js_round(entry.1 * 0.65);
                } else if building_ids.contains(entry.0.as_str()) {
                    entry.1 = js_round(entry.1 * AI_MAJOR_EARLY_ECON_BUILDING_MULT);
                }
            }
        }
        if self.level == 3 && !under_threat {
            for entry in &mut candidates {
                if entry.0 == "Wojownik" {
                    entry.1 -= AI_L3_PEACE_WARRIOR_SCORE_PENALTY;
                }
            }
        }

        // Web `opts.canAfford` (ai.ts:2335-2377, 2380-2390): konwertery przed konsumentami i deficyty rekrutacji.
        let pool = self.owner_pool();
        if self.can_afford_gate {
            self.converter_priority(&mut candidates, &built, &pool);
            let gap = self.recruit_stock_deficits(&candidates, &allowed, &pool, &building_ids);
            if !gap.is_empty() {
                Self::boost_for_deficits(&mut candidates, &gap, &built, economy);
            }
        }

        // available = bez juz zbudowanych budynkow, tylko dozwolone
        let mut available: Vec<(String, f64)> = candidates
            .into_iter()
            .filter(|(id, _)| {
                !(building_ids.contains(id.as_str()) && built.iter().any(|b| b == id))
            })
            .filter(|(id, _)| allowed.contains(id))
            .collect();

        // Promocja najnowszej jednostki tego samego `Typ` (`newestAvailableSameTypeUnit`).
        let flat = unit_rows_flat();
        let unit_view: Vec<UnitRow<'_>> = flat
            .iter()
            .map(|(name, typ, epoka)| UnitRow {
                jednostka: name.as_str(),
                typ: Some(typ.as_str()),
                epoka: Some(epoka.as_str()),
            })
            .collect();
        let mut promoted: Vec<(String, f64)> = Vec::new();
        for entry in &mut available {
            if building_ids.contains(entry.0.as_str()) {
                continue;
            }
            if is_civilian_name(&entry.0) {
                continue;
            }
            let Some(source) = flat.iter().find(|(name, _, _)| *name == entry.0) else {
                continue;
            };
            let source_typ = source.1.trim();
            if source_typ.is_empty() {
                continue;
            }
            let line: Vec<&str> = flat
                .iter()
                .filter(|(_, typ, _)| typ.trim() == source_typ)
                .filter(|(name, _, _)| allowed.contains(name))
                .map(|(name, _, _)| name.as_str())
                .collect();
            if let Some(idx) = newest_available_same_type_unit(&entry.0, &line, &unit_view) {
                promoted.push((unit_view[idx].jednostka.to_owned(), entry.1 + 0.001));
                entry.1 -= 0.001;
            }
        }
        for entry in promoted {
            if !available.iter().any(|a| a.0 == entry.0) {
                available.push(entry);
            }
        }
        if available.is_empty() {
            return None;
        }
        // Sortowanie stabilne malejaco (JS `Array.prototype.sort`).
        available.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap_or(std::cmp::Ordering::Equal));
        if self.can_afford_gate {
            // Web ai.ts:2461-2465: najlepsza pozycja, na ktora stac panstwo; brak = oszczednosc (None).
            return available
                .into_iter()
                .find(|(id, _)| self.can_afford_item(&pool, id))
                .map(|(id, _)| id);
        }
        Some(available[0].0.clone())
    }

    // ------------------------------------------------------------------ zakladanie

    fn local_expansion_phase(&self, my: &[&CCity]) -> bool {
        if my.is_empty() {
            return false;
        }
        let min_pop = self.colonization_min_pop();
        let ready = my.iter().any(|c| c.pop >= min_pop);
        let aggressive = self.epoch <= f64::from(AI_COLONIZATION_AGGRESSIVE_ERA_MAX) && ready;
        if aggressive || (self.free_city_states() == 0 && ready) {
            return false;
        }
        if self.turn >= AI_LOCAL_PHASE_MAX_TURN {
            return false;
        }
        self.scouts_of_owner() < 1
    }

    fn founding_source_ok(&self, my: &[&CCity]) -> bool {
        let params = crate::data::economy_society::parse_miasto_params()
            .expect("embedded miasto-params.json must parse");
        let work_cost = params.zaloz_miasto_koszt_praca.wartosc as f64;
        let pop_cost = params.zaloz_miasto_koszt_ludnosci.wartosc as u32;
        // Web `aiTreasuryPracaForFounding`: Praca - max(0, 10 - ekspansywnosc * 2) (B1: profil civAiProfile).
        let treasury = treasury_praca_for_founding(self.praca, self.expansiveness());
        let cost = if my.is_empty() { 0.0 } else { work_cost };
        if treasury < cost {
            return false;
        }
        if my.is_empty() {
            return true;
        }
        let min_pop = (pop_cost + 1).max(AI_FOUNDING_SOURCE_MIN_POP);
        my.iter().any(|c| c.pop >= min_pop)
    }

    /// Web `hexCityScore` (bez rzek, zloz i premii lasu przy niedoborze drewna).
    fn hex_city_score(&self, terrain: PlayableTerrain, q: i32, r: i32, enemy: &[&CCity]) -> f64 {
        let label = match terrain {
            PlayableTerrain::Grassland => "Łąka", // i18n-allow: key of terrain-yields.json
            PlayableTerrain::Plains => "Równina", // i18n-allow: key of terrain-yields.json
            PlayableTerrain::Hills => "Wzgórza",  // i18n-allow: key of terrain-yields.json
            PlayableTerrain::Mountains => "Góry", // i18n-allow: key of terrain-yields.json
            PlayableTerrain::Desert => "Pustynia", // i18n-allow: key of terrain-yields.json
            PlayableTerrain::Polar => "Polarny",  // i18n-allow: key of terrain-yields.json
            PlayableTerrain::ShallowWater => "Wybrzeże", // i18n-allow: key of terrain-yields.json
            PlayableTerrain::Water => "Morze",    // i18n-allow: key of terrain-yields.json
        };
        let yields = parse_terrain_yields().expect("embedded terrain-yields.json must parse");
        let (food, work, trade) = yields
            .terrain_types
            .iter()
            .find(|t| t.teren == label)
            .map_or((0, 0, 0), |t| (t.zywnosc, t.praca, t.podatek));
        let mut yield_score = 0.0;
        if food >= 3 {
            yield_score += ai_param("ekspansja_heurystyka_zywnosc_pkt", 3.0);
        }
        if work >= 2 {
            yield_score += ai_param("ekspansja_heurystyka_praca_pkt", 2.0);
        }
        if trade >= 1 {
            yield_score += ai_param("ekspansja_heurystyka_handel_pkt", 1.0);
        }
        let mut score = yield_score * ai_param("ekspansja_waga_plonu_heksu", 1.0);
        let threshold = ai_param("ekspansja_zagroz_zasieg", 7.0);
        if enemy
            .iter()
            .any(|ec| (dist(q, r, ec.q, ec.r) as f64) < threshold)
        {
            score += ai_param("ekspansja_heurystyka_granica_kara", -3.0);
        }
        score
    }

    /// Web `aiPolarNeighbourhoodPenalty` (`ai.ts:5791`): full penalty for a polar hex within 1, half
    /// within 2. It changes the ranking only, not the `ekspansja_min_score_hex` threshold.
    fn polar_neighbourhood_penalty(&self, q: i32, r: i32, penalty: f64) -> f64 {
        if penalty <= 0.0 {
            return 0.0;
        }
        let mut nearest = i64::MAX;
        for dq in -2..=2 {
            for dr in -2..=2 {
                let (nq, nr) = (q + dq, r + dr);
                let d = dist(q, r, nq, nr);
                if d == 0 || d > 2 || d >= nearest {
                    continue;
                }
                let polar = u16::try_from(nq)
                    .ok()
                    .zip(u16::try_from(nr).ok())
                    .and_then(|(x, y)| self.state.map.tile(crate::domain::PositionDto::new(x, y)))
                    .is_some_and(|tile| tile.terrain == PlayableTerrain::Polar);
                if polar {
                    nearest = d;
                }
            }
        }
        match nearest {
            1 => penalty,
            2 => penalty / 2.0,
            _ => 0.0,
        }
    }

    /// Web `findCityFoundingHex`.
    fn find_city_founding_hex(
        &self,
        my: &[&CCity],
        enemy: &[&CCity],
        exclude: &[(i32, i32)],
    ) -> Option<(i32, i32)> {
        let min_dist = ai_param("ekspansja_min_dystans_miast", 5.0);
        let min_score = if my.is_empty() {
            f64::NEG_INFINITY
        } else {
            ai_param("ekspansja_min_score_hex", 3.0)
        };
        let nodes: Vec<CityNode> = my
            .iter()
            .map(|c| CityNode::city(c.q, c.r, f64::from(c.pop)))
            .collect();
        let expansion_scale = 1.0 + self.expansiveness() * 0.1;
        let power_goal = self.power_goal_turn(power_goal_founding_interval(self.expansiveness()));
        let mut best_score = f64::NEG_INFINITY;
        let mut best: Option<(i32, i32)> = None;
        // Web: a polar hex is only the last resort of an owner without any city.
        let polar_penalty = ai_param("ekspansja_kara_polarna_sasiedztwo", 8.0);
        let mut best_polar_score = f64::NEG_INFINITY;
        let mut best_polar: Option<(i32, i32)> = None;
        for tile in &self.state.map.tiles {
            if !tile.terrain.is_open_land() {
                continue;
            }
            let q = i32::from(tile.position.x());
            let r = i32::from(tile.position.y());
            if exclude.contains(&(q, r)) {
                continue;
            }
            if self
                .cities
                .iter()
                .any(|c| (dist(q, r, c.q, c.r) as f64) < min_dist)
            {
                continue;
            }
            if !my.is_empty() && !is_in_territory(q, r, &nodes) {
                continue;
            }
            // Web `ai.ts:5832-5874`: `hexCityScore * (1 + 0.1 * ekspansywnosc)` and `+25` on the power-goal turns.
            let mut score = self.hex_city_score(tile.terrain, q, r, enemy) * expansion_scale;
            if power_goal {
                score += 25.0;
            }
            if score < min_score {
                continue;
            }
            if tile.terrain == PlayableTerrain::Polar {
                if score > best_polar_score {
                    best_polar_score = score;
                    best_polar = Some((q, r));
                }
                continue;
            }
            let rank = score - self.polar_neighbourhood_penalty(q, r, polar_penalty);
            if rank > best_score {
                best_score = rank;
                best = Some((q, r));
            }
        }
        best.or(if my.is_empty() { best_polar } else { None })
    }

    /// Web `planCityFounding` + petla `aiMaxFoundingPerTurn`.
    fn plan_founding(&self, my: &[&CCity], out: &mut Vec<AiCommand>) {
        let max = if my.is_empty() {
            1
        } else if self.free_city_states() == 0 {
            AI_COLONIZATION_SURGE_MAX_PER_TURN
        } else {
            1
        };
        let mut exclude: Vec<(i32, i32)> = Vec::new();
        for _ in 0..max {
            if self.local_expansion_phase(my) || !self.founding_source_ok(my) {
                break;
            }
            let enemy: Vec<&CCity> = self
                .cities
                .iter()
                .filter(|c| c.owner != self.owner)
                .collect();
            let Some((q, r)) = self.find_city_founding_hex(my, &enemy, &exclude) else {
                break;
            };
            let min_city = i64::from(crate::domain::start_position::min_city_distance());
            if self.cities.iter().any(|c| dist(q, r, c.q, c.r) < min_city) {
                break;
            }
            out.push(AiCommand::FoundCityAt { q, r });
            exclude.push((q, r));
        }
    }

    // ----------------------------------------------------------------------- ruch

    /// Web `firstStep`: najdalszy heks trasy w budzecie ruchu (cel zajety przez wlasnych = dozwolony przy
    /// `allow_friendly`), a gdy brak - `path[0]`.
    fn first_step(
        &self,
        unit: &RuchJednostka,
        dq: i32,
        dr: i32,
        allow_friendly: bool,
    ) -> Option<(i32, i32)> {
        self.first_step_among(&self.units, unit, (dq, dr), allow_friendly)
    }

    /// [`Ctx::first_step`] against a given roster (the army-seeks-army overlay simulates earlier moves).
    fn first_step_among(
        &self,
        units: &[RuchJednostka],
        unit: &RuchJednostka,
        (dq, dr): (i32, i32),
        allow_friendly: bool,
    ) -> Option<(i32, i32)> {
        let occ = build_move_occupancy(units, unit.owner_id, &[unit.id.as_str()]);
        let mut blocked = occ.blocked.clone();
        let mut end_blocked = end_blocked_keys(&occ);
        if allow_friendly
            && units
                .iter()
                .any(|u| u.owner_id == unit.owner_id && u.id != unit.id && (u.q, u.r) == (dq, dr))
        {
            blocked.remove(&(dq, dr));
            end_blocked.remove(&(dq, dr));
        }
        // Web `marchPathFor` (`ai.ts:989`): a war unit marches through `guardedMarchPath` while the guard is
        // active (at war with a civilization); civilians keep the plain route.
        let path: Vec<Klucz> = match self.opts.march_guard.as_ref() {
            Some(guard) if !is_civilian(unit) => {
                guard.guarded_march_path(unit, &self.mapa, (dq, dr), &blocked)
            }
            _ => compute_path(
                unit,
                &self.mapa,
                f64::from(dq),
                f64::from(dr),
                &blocked,
                None,
            ),
        };
        if path.is_empty() {
            return None;
        }
        let path64: Vec<(i64, i64)> = path
            .iter()
            .map(|&(q, r)| (i64::from(q), i64::from(r)))
            .collect();
        let costs: HashMap<(i64, i64), f64> = path
            .iter()
            .filter_map(|&(q, r)| {
                self.mapa
                    .get((q, r))
                    .map(|hex| ((i64::from(q), i64::from(r)), terrain_move_cost(hex)))
            })
            .collect();
        let end64: HashSet<(i64, i64)> = end_blocked
            .iter()
            .map(|&(q, r)| (i64::from(q), i64::from(r)))
            .collect();
        let step = farthest_step_within_budget(&path64, unit.ruch_left, &costs, Some(&end64))
            .unwrap_or(path64[0]);
        Some((step.0 as i32, step.1 as i32))
    }

    fn nearest_city(&self, my: &[&CCity], unit: &RuchJednostka) -> Option<CCity> {
        let mut best: Option<&CCity> = None;
        let mut best_dist = i64::MAX;
        for city in my {
            let d = dist(unit.q, unit.r, city.q, city.r);
            if d < best_dist {
                best_dist = d;
                best = Some(city);
            }
        }
        best.cloned()
    }

    /// Web `planScoutExploreStep` (bez wiosek).
    fn scout_step(&self, unit: &RuchJednostka, my: &[&CCity]) -> Option<(i32, i32)> {
        let home = self.nearest_city(my, unit)?;
        let home_dist = dist(unit.q, unit.r, home.q, home.r);
        let occ = build_move_occupancy(&self.units, unit.owner_id, &[unit.id.as_str()]);
        let reachable = compute_reachable_occ(unit, &self.mapa, &occ, None, None);
        let mut best: Option<(i32, i32)> = None;
        let mut best_dist = home_dist;
        for key in reachable.iter() {
            if key == (unit.q, unit.r) {
                continue;
            }
            let d = dist(key.0, key.1, home.q, home.r);
            if d > best_dist {
                best_dist = d;
                best = Some(key);
            }
        }
        let (dq, dr) = best?;
        self.first_step(unit, dq, dr, false)
    }

    /// Web `applyIdleFallback`.
    fn idle_fallback(&self, unit: &RuchJednostka, my: &[&CCity]) -> Option<(i32, i32)> {
        if !my.is_empty() {
            let home = self.nearest_city(my, unit)?;
            if dist(unit.q, unit.r, home.q, home.r) > 1 {
                return self.first_step(unit, home.q, home.r, false);
            }
            return None;
        }
        let cq = i32::from(self.state.map.width / 2);
        let cr = i32::from(self.state.map.height / 2);
        if dist(unit.q, unit.r, cq, cr) > 1 {
            return self.first_step(unit, cq, cr, false);
        }
        None
    }

    /// Web `isEnemyNearOwnTerritory(q, r, myCities, map, 8)` (`ai.ts:3283`): wrog (miasto) w promieniu 8 heksow od
    /// obszaru terytorium wlasnych miast (heksy mapy w promieniu `radius + 8` od miasta, lub samo miasto w 8).
    fn enemy_near_own_territory(&self, q: i32, r: i32, my: &[&CCity]) -> bool {
        const MAX_DIST: i64 = FRONT_DETECTION_VICINITY_HEX;
        for city in my {
            let node = CityNode::city(city.q, city.r, f64::from(city.pop));
            let radius = crate::domain::terrain::city_territory_radius(&node) as i64;
            let reach = radius + MAX_DIST;
            for dq in -reach..=reach {
                for dr in (-reach).max(-dq - reach)..=reach.min(-dq + reach) {
                    let hq = city.q + dq as i32;
                    let hr = city.r + dr as i32;
                    if self.mapa.get((hq, hr)).is_none() {
                        continue;
                    }
                    if dist(q, r, hq, hr) <= MAX_DIST {
                        return true;
                    }
                }
            }
        }
        my.iter().any(|c| dist(q, r, c.q, c.r) <= MAX_DIST)
    }

    /// Web `targetCity` kroku 4c (`ai.ts:4478-4520`): wrogie miasta z promienia 8 od wlasnego terytorium (inaczej
    /// wszystkie angazowalne); wybor `-dist + celObranie * 100 / max(populacja, 1)` (brak `powerOfOwner`: populacja).
    fn march_target<'c>(
        &self,
        unit: &RuchJednostka,
        my: &[&CCity],
        enemy_cities: &[&'c CCity],
    ) -> Option<&'c CCity> {
        let near: Vec<&'c CCity> = enemy_cities
            .iter()
            .copied()
            .filter(|ec| self.enemy_near_own_territory(ec.q, ec.r, my))
            .collect();
        let pool: &[&'c CCity] = if near.is_empty() { enemy_cities } else { &near };
        let cel_obranie = ai_param(
            &format!("trudnosc_poziom{}_cel_obranie", self.level),
            match self.level {
                1 => 0.0,
                2 => 0.5,
                _ => 1.0,
            },
        );
        let mut best: Option<(&'c CCity, f64)> = None;
        for ec in pool {
            let distance = dist(unit.q, unit.r, ec.q, ec.r) as f64;
            // Web `ai.ts:4515`: `powerOfOwner ? powerOfOwner(ec.ownerId) : population`.
            let power = self
                .opts
                .power_of(ec.owner)
                .unwrap_or_else(|| f64::from(ec.pop));
            let conquest_bonus = if self.conquest_inclination() >= 4.0 {
                0.3
            } else {
                0.0
            };
            let weakness = (cel_obranie + conquest_bonus) * (100.0 / power.max(1.0));
            let score = -distance + weakness;
            if best.is_none_or(|(_, b)| score > b) {
                best = Some((ec, score));
            }
        }
        best.map(|(c, _)| c)
    }

    /// Web wartime concentration (`planArmyConcentration`, then `planArmyFrontMerge` over the rest):
    /// emits the muster moves and marks the units that must not receive any other order this turn.
    fn concentrate_for_war(
        &self,
        muster: &WarMuster<'_>,
        deferred: &mut HashSet<String>,
        out: &mut Vec<AiCommand>,
    ) {
        let concentration = plan_army_concentration(self.owner, muster.my_units, muster.excluded);
        if let Some(plan) = &concentration {
            deferred.extend(plan.deferred_unit_ids.iter().cloned());
            for unit_id in &plan.move_unit_ids {
                self.push_muster_move(muster.my_units, unit_id, plan.rally, out);
            }
        }
        let mut excluded = muster.excluded.clone();
        if let Some(plan) = &concentration {
            excluded.extend(plan.unit_ids.iter().cloned());
        }
        excluded.extend(
            muster
                .my_units
                .iter()
                .filter(|u| is_engaged(u, muster.enemy_units))
                .map(|u| u.id.clone()),
        );
        // Only barbarian threats (web `ownerId === 0`) already covered by a home defender are not a front.
        let covered: HashSet<&str> = muster
            .defenders
            .values()
            .filter(|t| t.owner_id == 0)
            .map(|t| t.id.as_str())
            .collect();
        let fronts = self.count_threat_fronts(muster, &covered);
        let preferred = concentration
            .as_ref()
            .map(|plan| (plan.rally.0, plan.rally.1, plan.unit_ids.len()));
        for order in plan_army_front_merge(
            self.owner,
            muster.my_units,
            &excluded,
            fronts.max(1),
            preferred,
        ) {
            self.push_muster_move(muster.my_units, &order.unit_id, order.toward, out);
            deferred.insert(order.unit_id);
        }
    }

    fn push_muster_move(
        &self,
        my_units: &[&RuchJednostka],
        unit_id: &str,
        toward: (i32, i32),
        out: &mut Vec<AiCommand>,
    ) {
        let Some(unit) = my_units.iter().find(|u| u.id == unit_id) else {
            return;
        };
        if let Some((q, r)) = self.first_step(unit, toward.0, toward.1, true) {
            out.push(AiCommand::Move {
                unit_id: unit.id.parse().unwrap_or_default(),
                to_q: q,
                to_r: r,
            });
        }
    }

    /// Web `countThreatFronts`: clusters of enemy units near own territory or an own unit.
    fn count_threat_fronts(&self, muster: &WarMuster<'_>, covered: &HashSet<&str>) -> usize {
        let nearby: Vec<&RuchJednostka> = muster
            .enemy_units
            .iter()
            .copied()
            .filter(|eu| !covered.contains(eu.id.as_str()))
            .filter(|eu| {
                self.enemy_near_own_territory(eu.q, eu.r, muster.my)
                    || muster
                        .my_units
                        .iter()
                        .any(|u| dist(eu.q, eu.r, u.q, u.r) <= FRONT_DETECTION_VICINITY_HEX)
            })
            .collect();
        cluster_units_by_proximity(&nearby, CONCENTRATION_RADIUS).len()
    }

    fn plan_units(&self, my: &[&CCity], out: &mut Vec<AiCommand>) {
        let my_units = self.my_units();
        let local = self.local_expansion_phase(my);
        // `isVillageExploreRacePhase`: myCities < 3 (nie defensiveCopy).
        let village_race = local || my.len() < 3;
        let mut deferred: HashSet<String> = HashSet::new();
        // Web `engageableEnemyUnits/Cities` (`aiCanEngageOwner`: relacja `wojna`) i `atWarWithCiv` (`main.ts:41042`).
        let at_war = self.at_war_with_civ;
        let enemy_units: Vec<&RuchJednostka> = self
            .units
            .iter()
            .filter(|u| u.owner_id != self.owner && self.war_owners.contains(&u.owner_id))
            .collect();
        let enemy_cities: Vec<&CCity> = self
            .cities
            .iter()
            .filter(|c| c.owner != self.owner && self.war_owners.contains(&c.owner))
            .collect();

        // Web `ai.ts` 4b2 (home defense), flank units and the wartime concentration / front merge.
        let city_hexes: Vec<(i32, i32)> = my.iter().map(|c| (c.q, c.r)).collect();
        let home_threats: Vec<&RuchJednostka> = enemy_units
            .iter()
            .copied()
            .filter(|eu| {
                my.iter()
                    .any(|c| is_home_defense_threat(eu.q, eu.r, c.q, c.r, c.pop))
            })
            .collect();
        let group_size = if ARMY_CONSOLIDATION_ENABLED {
            usize::try_from(army_consolidation_home_group_size()).unwrap_or(1)
        } else {
            1
        };
        let defenders = assign_home_defenders(
            &home_threats,
            &home_defender_pool(&my_units),
            &city_hexes,
            group_size,
        );
        let mut excluded: HashSet<String> = defenders.keys().cloned().collect();
        if !enemy_units.is_empty() || !enemy_cities.is_empty() {
            excluded.extend(
                my_units
                    .iter()
                    .filter(|u| is_flanking_unit(u))
                    .map(|u| u.id.clone()),
            );
        }
        // Web `consolidationPeace`: with the consolidation flag on, peace uses only the capital muster.
        if at_war || !ARMY_CONSOLIDATION_ENABLED {
            self.concentrate_for_war(
                &WarMuster {
                    my,
                    my_units: &my_units,
                    enemy_units: &enemy_units,
                    defenders: &defenders,
                    excluded: &excluded,
                },
                &mut deferred,
                out,
            );
        }

        // Zbiorka armii w pokoju (ARMY_CONSOLIDATION_ENABLED = true); w wojnie `consolidationPeace` = false.
        let capital = my
            .iter()
            .find(|c| {
                self.state
                    .cities
                    .iter()
                    .any(|sc| sc.id.get() == c.id && sc.is_capital)
            })
            .copied()
            .or_else(|| my.first().copied());
        if let Some(rally) = capital.filter(|_| !at_war) {
            let candidates: Vec<&RuchJednostka> = my_units
                .iter()
                .copied()
                .filter(|u| {
                    !excluded.contains(&u.id)
                        && !deferred.contains(&u.id)
                        && !is_engaged(u, &enemy_units)
                        && eligible_for_concentration(u, self.owner)
                })
                .collect();
            if !candidates.is_empty() {
                let candidate_ids: HashSet<&str> =
                    candidates.iter().map(|u| u.id.as_str()).collect();
                let mut occupancy: HashMap<(i32, i32), usize> = HashMap::new();
                for u in &my_units {
                    if candidate_ids.contains(u.id.as_str()) {
                        continue;
                    }
                    *occupancy.entry((u.q, u.r)).or_insert(0) += 1;
                }
                let mut ordered = candidates.clone();
                ordered.sort_by(|a, b| {
                    let da = dist(a.q, a.r, rally.q, rally.r);
                    let db = dist(b.q, b.r, rally.q, rally.r);
                    da.cmp(&db).then_with(|| js_str_cmp(&a.id, &b.id))
                });
                // `rallyCapacity` = kandydaci + stojacy na heksie zbiorki: kazdy dostaje stolice.
                for unit in ordered {
                    if unit.q == rally.q && unit.r == rally.r {
                        deferred.insert(unit.id.clone());
                        continue;
                    }
                    if let Some((q, r)) = self.first_step(unit, rally.q, rally.r, true) {
                        out.push(AiCommand::Move {
                            unit_id: unit.id.parse().unwrap_or_default(),
                            to_q: q,
                            to_r: r,
                        });
                        deferred.insert(unit.id.clone());
                    }
                }
            }
        }

        // Petla jednostek: zwiadowcy najpierw w wyscigu o wioski, potem `super`, reszta wg kolejnosci.
        let mut sorted = my_units.clone();
        sorted.sort_by_key(|u| {
            let scout_rank = if village_race && is_scout(u) { 0 } else { 1 };
            let super_rank = if u.category == "super" { 0 } else { 1 };
            // Web sortuje porownaniem dwuetapowym (scout -> super); klucz krotki jest rownowazny
            // (stabilne sortowanie, brak innych kryteriow).
            (scout_rank, super_rank)
        });
        // Web `handledThreatIds`: threats already attacked this turn.
        let mut handled_threats: HashSet<&str> = HashSet::new();
        for unit in sorted {
            if unit.ruch_left <= 0.0 || deferred.contains(&unit.id) {
                continue;
            }
            let id: u64 = unit.id.parse().unwrap_or_default();
            if is_scout(unit) {
                if let Some((q, r)) = self.scout_step(unit, my) {
                    out.push(AiCommand::Move {
                        unit_id: id,
                        to_q: q,
                        to_r: r,
                    });
                }
                continue;
            }
            // 4b: sasiedni wrog (relacja `wojna`) -> atak; sasiednie wrogie miasto -> wejscie (silnik zdobywa).
            if unit.embarked != Some(true) {
                if let Some(enemy) = enemy_units
                    .iter()
                    .find(|eu| dist(unit.q, unit.r, eu.q, eu.r) == 1)
                {
                    out.push(AiCommand::Attack {
                        unit_id: id,
                        target_unit_id: enemy.id.parse().unwrap_or_default(),
                    });
                    handled_threats.insert(enemy.id.as_str());
                    continue;
                }
            }
            if !is_civilian(unit) {
                if let Some(city) = enemy_cities
                    .iter()
                    .find(|ec| dist(unit.q, unit.r, ec.q, ec.r) == 1)
                {
                    out.push(AiCommand::Move {
                        unit_id: id,
                        to_q: city.q,
                        to_r: city.r,
                    });
                    continue;
                }
            }
            // 4b2: the assigned home defender closes on its threat unless another unit already attacked it.
            if let Some(threat) = defenders.get(&unit.id) {
                if !handled_threats.contains(threat.id.as_str()) {
                    if let Some((q, r)) = self.first_step(unit, threat.q, threat.r, false) {
                        out.push(AiCommand::Move {
                            unit_id: id,
                            to_q: q,
                            to_r: r,
                        });
                        continue;
                    }
                }
            }
            // Flank units close on the nearest enemy unit within their remaining movement.
            if is_flanking_unit(unit) {
                if let Some(enemy) = nearest_unit(unit.q, unit.r, &enemy_units) {
                    if dist(unit.q, unit.r, enemy.q, enemy.r) as f64 <= unit.ruch_left {
                        if let Some((q, r)) = self.first_step(unit, enemy.q, enemy.r, false) {
                            out.push(AiCommand::Move {
                                unit_id: id,
                                to_q: q,
                                to_r: r,
                            });
                            continue;
                        }
                    }
                }
            }
            // 4c: marsz na miasto wroga (`ai.ts:4478-4575`); bez wodzow i `rememberedTargets`.
            if let Some(target) = self.march_target(unit, my, &enemy_cities) {
                let nearest_enemy = enemy_units
                    .iter()
                    .min_by_key(|eu| dist(unit.q, unit.r, eu.q, eu.r));
                let dist_city = dist(unit.q, unit.r, target.q, target.r);
                let dist_unit =
                    nearest_enemy.map_or(i64::MAX, |eu| dist(unit.q, unit.r, eu.q, eu.r));
                if matches!(unit.category.as_str(), "lucznik" | "procarz" | "oszczepnik")
                    && dist_city <= 3
                    && !my.is_empty()
                {
                    let before = out.len();
                    if let Some(home) = self.nearest_city(my, unit) {
                        if dist(unit.q, unit.r, home.q, home.r) > 2 {
                            if let Some((q, r)) = self.first_step(unit, home.q, home.r, false) {
                                out.push(AiCommand::Move {
                                    unit_id: id,
                                    to_q: q,
                                    to_r: r,
                                });
                            }
                        }
                    }
                    if out.len() == before {
                        if let Some((q, r)) = self.idle_fallback(unit, my) {
                            out.push(AiCommand::Move {
                                unit_id: id,
                                to_q: q,
                                to_r: r,
                            });
                        }
                    }
                    continue;
                }
                if let Some(enemy) = nearest_enemy {
                    if dist_unit < dist_city && dist_unit <= 3 {
                        if let Some((q, r)) = self.first_step(unit, enemy.q, enemy.r, false) {
                            out.push(AiCommand::Move {
                                unit_id: id,
                                to_q: q,
                                to_r: r,
                            });
                            continue;
                        }
                    }
                }
                if let Some((q, r)) = self.first_step(unit, target.q, target.r, false) {
                    // Cywil nie wjezdza na heks obcego miasta (4b): tu tylko jednostki bojowe.
                    if !(q == target.q && r == target.r && is_civilian(unit)) {
                        out.push(AiCommand::Move {
                            unit_id: id,
                            to_q: q,
                            to_r: r,
                        });
                        continue;
                    }
                }
            }
            // Patrol przy wlasnym miescie (pomijany w wyscigu o wioski), potem idle fallback.
            // Web 4e: `!skipPatrol` (`sklonnoscDoPodboju >= 4` skips the patrol).
            let skip_patrol = self.conquest_inclination() >= 4.0;
            if !skip_patrol && !village_race && !my.is_empty() {
                if let Some(home) = self.nearest_city(my, unit) {
                    if dist(unit.q, unit.r, home.q, home.r) > 2 {
                        if let Some((q, r)) = self.first_step(unit, home.q, home.r, false) {
                            out.push(AiCommand::Move {
                                unit_id: id,
                                to_q: q,
                                to_r: r,
                            });
                            continue;
                        }
                    }
                }
            }
            if let Some((q, r)) = self.idle_fallback(unit, my) {
                out.push(AiCommand::Move {
                    unit_id: id,
                    to_q: q,
                    to_r: r,
                });
            }
        }
    }
}

/// Web `isWithinAttackRange` against any engageable unit: adjacent, attacker not embarked.
fn is_engaged(unit: &RuchJednostka, enemies: &[&RuchJednostka]) -> bool {
    unit.embarked != Some(true)
        && enemies
            .iter()
            .any(|eu| dist(unit.q, unit.r, eu.q, eu.r) == 1)
}

fn is_civilian_name(name: &str) -> bool {
    matches!(name, "Zwiadowca" | "Osadnik" | "Robotnik")
}

/// JS `Math.round` (polowki w gore, takze dla wartosci ujemnych w kierunku +inf).
fn js_round(value: f64) -> f64 {
    (value + 0.5).floor()
}

/// Porownanie napisow jak JS `<` (kolejnosc jednostek kodu UTF-16; dla cyfr ASCII = bajtowa).
fn js_str_cmp(a: &str, b: &str) -> std::cmp::Ordering {
    a.encode_utf16().cmp(b.encode_utf16())
}

/// Web `decideAITurnCore` dla wlasciciela `owner` (czesc A): lista komend, ostatnia = `EndTurn`.
pub fn decide_ai_turn_core(state: &PlayableState, owner: PlayerId) -> Vec<AiCommand> {
    decide_with(state, owner, false, &AiTurnOpts::default())
}

/// Decyzja AI jak w grze: web przekazuje `canAfford` (`main.ts:41124`), wiec bramka budzetowa surowcow jest
/// wlaczona (zrodlo faktow: `economy.city_stock`). [`decide_ai_turn_core`] = harness bez `canAfford` (wektory A).
pub fn decide_ai_turn_session(state: &PlayableState, owner: PlayerId) -> Vec<AiCommand> {
    decide_with(state, owner, true, &AiTurnOpts::default())
}

/// Session decision with the B1 options (profile, power rank, power map, march guard) - web `main.ts:40941-41054`.
pub fn decide_ai_turn_session_with(
    state: &PlayableState,
    owner: PlayerId,
    opts: &AiTurnOpts,
) -> Vec<AiCommand> {
    decide_with(state, owner, true, opts)
}

/// Harness variant with the B1 options and without `canAfford` (web vectors of D-B).
pub fn decide_ai_turn_core_with(
    state: &PlayableState,
    owner: PlayerId,
    opts: &AiTurnOpts,
) -> Vec<AiCommand> {
    decide_with(state, owner, false, opts)
}

fn decide_with(
    state: &PlayableState,
    owner: PlayerId,
    can_afford_gate: bool,
    opts: &AiTurnOpts,
) -> Vec<AiCommand> {
    let ctx = Ctx::new(state, owner, can_afford_gate, opts);
    let my: Vec<&CCity> = ctx.my_cities();
    let mut commands: Vec<AiCommand> = Vec::new();
    ctx.plan_founding(&my, &mut commands);
    for city in &my {
        if let Some(item) = ctx.choose_city_production(city, &my) {
            commands.push(AiCommand::Build {
                city_id: CityId::new(city.id),
                building_id: item,
            });
        }
    }
    ctx.plan_units(&my, &mut commands);
    commands.push(AiCommand::EndTurn);
    // Web `decideAITurn` (`ai.ts:3479`): the two war overlays have the last word over unit orders.
    ctx.apply_home_war_priorities(&my, &mut commands);
    ctx.apply_army_seeks_army(&my, &mut commands);
    commands
}
