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
//! ## Jawne odstepstwa (NIE parytet; czesc B albo brak danych w stanie sesji)
//! 1. Wojna i walka: brak `engageableEnemyUnits/Cities` - `canEngageOwner` = false (pokoj), wiec brak `attack`,
//!    marszu na miasta, obrony domu, kampanii wodza, zakupu jednostek (`build` jednostki jest tylko planowany),
//!    badan i dyplomacji. `underThreat` (promien `ekspansja_zagroz_zasieg`) JEST liczony.
//! 2. `canAfford`/`itemCost`/zapasy surowcow, `territoryNodes` (miasta przygraniczne, ulepszenia, forty),
//!    `powerRank`, kompozycja armii (`civType`), profil cywilizacji (`civAiProfile`: premie panelu = 0,
//!    `ekspansywnosc` = 0, `sklonnoscDoPodboju` = 2) - brak w stanie sesji; web testowany z tymi polami niezdefiniowanymi.
//! 3. Wioski, rzeki i zloza: stan sesji ich nie ma (`findNearestVillage` = brak, `rzeka` = false).
//! 4. Epoka wlasciciela = 1 dla `availableProduction` i `civEra` (stan sesji nie sledzi epoki per wlasciciel).
//! 5. Generalowie (`isGeneral`) nie istnieja w stanie: zbiorka zawsze do stolicy.
//! 6. Liczba wolnych miast-panstw (`countFreeIndependentCityStates`): wlasciciele miast spoza `state.players`.

use std::collections::{HashMap, HashSet};
use std::sync::OnceLock;

use serde_json::Value;

use crate::data::buildings_tech::parse_buildings;
use crate::data::terrain_map::parse_terrain_yields;
use crate::data::units_combat::parse_units;
use crate::domain::ai_move_range::farthest_step_within_budget;
use crate::domain::ai_turn::AiCommand;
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
use crate::domain::{CityId, PlayerId};

const SCOUT_TYPE_ID: &str = "Zwiadowca";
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
fn ai_param(key: &str, fallback: f64) -> f64 {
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
        CoreData {
            building_rows,
            unit_rows,
            buildings: buildings
                .iter()
                .map(|b| (b.id.clone(), b.grupa.clone(), b.koszt_budowy as f64))
                .collect(),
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
fn is_civilian(unit: &RuchJednostka) -> bool {
    matches!(unit.category.as_str(), "osadnik" | "robotnik" | "zwiadowca")
        || matches!(
            unit.type_id.as_deref(),
            Some("Zwiadowca" | "Osadnik" | "Robotnik")
        )
}

/// Web `isScoutUnit` (`ai.ts:1304`).
fn is_scout(unit: &RuchJednostka) -> bool {
    unit.type_id.as_deref() == Some(SCOUT_TYPE_ID) || unit.category == "zwiadowca"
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
}

fn difficulty_level(label: &str) -> u8 {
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
    fn new(state: &'a PlayableState, owner: PlayerId) -> Self {
        let raw = i64::try_from(owner.get()).expect("PlayerId miesci sie w i64");
        Self {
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
            epoch: 1.0,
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
        let economy = 100.0 + diff_prod_bonus;
        let military = 100.0;
        let science = 100.0;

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
        Some(available[0].0.clone())
    }

    // ------------------------------------------------------------------ zakladanie

    fn local_expansion_phase(&self, my: &[&CCity]) -> bool {
        if my.is_empty() {
            return false;
        }
        let min_pop = self.colonization_min_pop();
        let ready = my.iter().any(|c| c.pop >= min_pop);
        let aggressive = 1 <= AI_COLONIZATION_AGGRESSIVE_ERA_MAX && ready;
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
        // Web `aiTreasuryPracaForFounding`: Praca - max(0, 10 - ekspansywnosc * 2), ekspansywnosc = 0.
        let treasury = self.praca - 10.0;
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

    /// Web `hexCityScore` (bez rzek, zloz i polarnych).
    fn hex_city_score(&self, terrain: PlayableTerrain, q: i32, r: i32, enemy: &[&CCity]) -> f64 {
        let label = match terrain {
            PlayableTerrain::Hills => "Wzgórza",
            _ => "Równina",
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
        let mut best_score = f64::NEG_INFINITY;
        let mut best: Option<(i32, i32)> = None;
        for tile in &self.state.map.tiles {
            if tile.terrain == PlayableTerrain::Water {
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
            let score = self.hex_city_score(tile.terrain, q, r, enemy);
            if score < min_score {
                continue;
            }
            if score > best_score {
                best_score = score;
                best = Some((q, r));
            }
        }
        best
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
        let occ = build_move_occupancy(&self.units, unit.owner_id, &[unit.id.as_str()]);
        let mut blocked = occ.blocked.clone();
        let mut end_blocked = end_blocked_keys(&occ);
        if allow_friendly
            && self
                .units
                .iter()
                .any(|u| u.owner_id == unit.owner_id && u.id != unit.id && (u.q, u.r) == (dq, dr))
        {
            blocked.remove(&(dq, dr));
            end_blocked.remove(&(dq, dr));
        }
        let path: Vec<Klucz> = compute_path(
            unit,
            &self.mapa,
            f64::from(dq),
            f64::from(dr),
            &blocked,
            None,
        );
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

    fn plan_units(&self, my: &[&CCity], out: &mut Vec<AiCommand>) {
        let my_units = self.my_units();
        let local = self.local_expansion_phase(my);
        // `isVillageExploreRacePhase`: myCities < 3 (nie defensiveCopy).
        let village_race = local || my.len() < 3;
        let mut deferred: HashSet<String> = HashSet::new();

        // Zbiorka armii w pokoju (ARMY_CONSOLIDATION_ENABLED = true).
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
        if let Some(rally) = capital {
            let candidates: Vec<&RuchJednostka> = my_units
                .iter()
                .copied()
                .filter(|u| {
                    u.ruch_left > 0.0
                        && !is_civilian(u)
                        && !u.in_garnizon
                        && u.oblega_city_id.as_deref().is_none_or(str::is_empty)
                        && u.embarked != Some(true)
                        && u.category != "galera"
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
            // Patrol przy wlasnym miescie (pomijany w wyscigu o wioski), potem idle fallback.
            if !village_race && !my.is_empty() {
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
    let ctx = Ctx::new(state, owner);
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
    commands
}
