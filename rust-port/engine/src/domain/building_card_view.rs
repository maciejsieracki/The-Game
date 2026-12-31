//! R-CLAUDE-R3D-D3-KARTA-BUDYNKU-DTO-20261231: building card values (web `buildingAdapter.ts` at pin `07d2fbd72`,
//! `gra/src/ui/entityCards/buildingAdapter.ts`) computed by the engine for one building and city/session state.
//!
//! This module has NO second copy of the rules. It composes the existing engine functions, each with its own web module:
//! * `buildingEffectAtLevel`, `buildingUpkeep`, `buildingResourceUpkeep`, `readBuildingResourceUpkeepRatio`:
//!   `turn_economy::economy_upkeep_p2` (`game/economy-upkeep.ts`);
//! * `buildingHappinessAtLevel`: `economy_yield::building_happiness_at_level` (`game/economy.ts`);
//! * `itemCost`, `buildingWorkCost`, `buildingStockCost`, `stockResourceLabel`: `production_units::item_cost`,
//!   `building_costs::p6_7b` (`game/production.ts`, `game/building-stock-cost.ts`);
//! * `mnoznikRoleForBuildingId`, `cumulativeMnoznikForBuildingId`: `combat::unit_building_bonuses`;
//! * `buildingStructuralDefenseBonusLine`: `production_units` (values from `miasto-params.json`).
//!
//! Static data (`buildings.json`, `miasto-params.json`, `econ-params.json`) is embedded (`include_str!`) and parsed
//! once. Inputs besides the catalog: display level, owner, pace and difficulty (from the session state).
//! Every field of the web card is carried by the engine; `gaps` is empty (the civ bonuses come from the owner's civilization,
//! see [`building_card_rules_for_state`]).

use std::collections::BTreeMap;
use std::sync::OnceLock;

use civ_view_model::{
    BuildingCardRulesDto, OrderedNumberListMap, OrderedNumberMap, OrderedStringMap,
};
use serde_json::Value;

use crate::data::buildings_tech::{parse_buildings, Building, Efekty};
use crate::data::economy_society::{parse_miasto_params, MiastoParams};
use crate::domain::building_costs::p6_7b::{
    building_stock_cost, stock_resource_label, BuildingStockSource, PaceInput,
};
use crate::domain::building_costs::repin_b2::{
    building_work_cost_web, civ_production_cost_markers, CostMarker,
};
use crate::domain::civ_matrix::load_civ_matrix;
use crate::domain::combat::unit_building_bonuses::{
    cumulative_mnoznik_for_building_id, mnoznik_role_for_building_id, MnoznikBuildingLookup,
    MnoznikRole,
};
use crate::domain::diplo_list_view::civ_key_of;
use crate::domain::economy_yield::building_happiness_at_level;
use crate::domain::playable::{replace_difficulty_of, PlayableState};
use crate::domain::production_units::{
    building_structural_defense_bonus_line, item_cost, structural_defense_param_key,
    BuildingCostRow, ProductionData, ProductionKind,
};
use crate::domain::turn_economy::economy_upkeep_p2::{
    building_effect_at_level, building_resource_upkeep, building_upkeep,
    read_building_resource_upkeep_ratio, BuildingRecord,
};
use crate::domain::turn_economy_upkeep::raw_econ_for_upkeep;
use crate::domain::types::Difficulty;
use crate::domain::PlayerId;

/// Yield keys in `BuildingDef.baza` order (web `YIELD_BRAND`, without `mnoznik`).
const YIELD_KEYS: [&str; 7] = [
    "praca",
    "pieniadz",
    "zywnosc",
    "nauka",
    "kultura",
    "zadowolenie",
    "obrona",
];

/// Input of the building card query (besides the embedded data).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct BuildingCardQuery<'a> {
    /// Id budynku z `buildings.json`.
    pub building_id: &'a str,
    /// Web `displayLevel` (`buildingUiDisplayLevel(def, city)`, host).
    pub display_level: u32,
    /// Web `hasCity`: `true` when the card concerns a real city (affects the upkeep level).
    pub has_city: bool,
    /// Web `ownerId` (the city owner, for the difficulty multiplier).
    pub owner_id: i64,
}

/// Error of the building card query.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum BuildingCardError {
    /// No building with this id in `buildings.json`.
    UnknownBuilding(String),
    /// Difficulty or pace outside the known set (inconsistent session state).
    UnknownSetting(String),
    /// An embedded data file does not parse (build error).
    Data(String),
}

impl std::fmt::Display for BuildingCardError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::UnknownBuilding(id) => write!(f, "unknown building {id}"),
            Self::UnknownSetting(what) => write!(f, "unknown setting: {what}"),
            Self::Data(what) => write!(f, "embedded data: {what}"),
        }
    }
}

/// Dane wbudowane, parsowane raz.
struct Embedded {
    buildings: Vec<Building>,
    production: ProductionData,
    lookups: Vec<MnoznikBuildingLookup>,
    city_params: MiastoParams,
    econ: Value,
}

fn embedded() -> Result<&'static Embedded, BuildingCardError> {
    static DATA: OnceLock<Result<Embedded, String>> = OnceLock::new();
    DATA.get_or_init(|| {
        let buildings = parse_buildings().map_err(|e| format!("buildings.json: {e}"))?;
        let city_params = parse_miasto_params().map_err(|e| format!("miasto-params.json: {e}"))?;
        let econ: Value = serde_json::from_str(include_str!("../../data/econ-params.json"))
            .map_err(|e| format!("econ-params.json: {e}"))?;
        let production = ProductionData {
            buildings: buildings.iter().map(cost_row).collect(),
            units: Vec::new(),
        };
        let lookups = buildings
            .iter()
            .map(|b| MnoznikBuildingLookup {
                id: b.id.clone(),
                baza_mnoznik: Some(b.baza.mnoznik as f64),
                upgrade_from: b.upgrade_from.clone(),
            })
            .collect();
        Ok(Embedded {
            buildings,
            production,
            lookups,
            city_params,
            econ,
        })
    })
    .as_ref()
    .map_err(|e| BuildingCardError::Data(e.clone()))
}

fn cost_row(b: &Building) -> BuildingCostRow {
    BuildingCostRow {
        id: b.id.clone(),
        nazwa: b.nazwa.clone(),
        koszt_budowy: b.koszt_budowy as f64,
        przyrost_kosztu: b.przyrost_kosztu as f64,
        epoka_wejscia: Some(b.epoka_wejscia as f64),
        lokalizacja: None,
    }
}

fn efekt(e: &Efekty, key: &str) -> f64 {
    let v = match key {
        "praca" => e.praca,
        "pieniadz" => e.pieniadz,
        "zywnosc" => e.zywnosc,
        "nauka" => e.nauka,
        "kultura" => e.kultura,
        "zadowolenie" => e.zadowolenie,
        _ => e.obrona,
    };
    v as f64
}

/// Session difficulty label (the Polish UI label or the key `normal`/`easy`/`hard`) -> `Difficulty`,
/// through the same mapping as the rest of the engine (`replace_difficulty_of`). An unknown value is an error, not a guess.
fn difficulty_of(label: &str) -> Result<Difficulty, BuildingCardError> {
    replace_difficulty_of(label)
        .map_err(|_| BuildingCardError::UnknownSetting(format!("difficulty {label}")))
}

/// `miasto-params.json` value for the structural defence key (web `buildingStructuralDefenseBonusLine` reads it from that file).
fn structural_raw_value(city_params: &MiastoParams, building_id: &str) -> Option<f64> {
    let key = structural_defense_param_key(building_id)?;
    let wartosc = match key {
        "bonus_obrona_palisada_proc" => city_params.bonus_obrona_palisada_proc.wartosc,
        "bonus_obrona_mur_proc" => city_params.bonus_obrona_mur_proc.wartosc,
        "bonus_obrona_mur_kamienny_proc" => city_params.bonus_obrona_mur_kamienny_proc.wartosc,
        "bonus_obrona_cytadela_proc" => city_params.bonus_obrona_cytadela_proc.wartosc,
        _ => city_params.bonus_obrona_baszta_proc.wartosc,
    };
    Some(wartosc as f64)
}

/// Key order across several resource fields (web: key order of the data objects), without duplicates.
fn ordered_keys(sources: &[Vec<String>]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for keys in sources {
        for key in keys {
            if !out.contains(key) {
                out.push(key.clone());
            }
        }
    }
    out
}

/// Keys of the `koszt_surowce` field in the struct field order, i.e. the data order (`drewno, kamien, cegla`).
fn koszt_keys(b: &Building) -> Vec<String> {
    let Some(k) = b.koszt_surowce.as_ref() else {
        return Vec::new();
    };
    [
        ("drewno", k.drewno),
        ("kamien", k.kamien),
        ("cegla", k.cegla),
    ]
    .into_iter()
    .filter(|(_, v)| v.is_some())
    .map(|(key, _)| key.to_owned())
    .collect()
}

/// Klucze pola `utrzymanie_surowce` (`ceramika`).
fn utrzymanie_keys(b: &Building) -> Vec<String> {
    match b.utrzymanie_surowce.as_ref() {
        Some(u) if u.ceramika.is_some() => vec!["ceramika".to_owned()],
        _ => Vec::new(),
    }
}

/// Resources of the `koszt_surowce` field as a value map (order from [`koszt_keys`]).
fn koszt_map(b: &Building) -> Option<BTreeMap<String, Option<f64>>> {
    let k = b.koszt_surowce.as_ref()?;
    let mut out = BTreeMap::new();
    if let Some(v) = k.drewno {
        out.insert("drewno".to_owned(), Some(v as f64));
    }
    if let Some(v) = k.kamien {
        out.insert("kamien".to_owned(), Some(v as f64));
    }
    if let Some(v) = k.cegla {
        out.insert("cegla".to_owned(), Some(v as f64));
    }
    Some(out)
}

fn utrzymanie_surowce_map(b: &Building) -> Option<BTreeMap<String, Option<f64>>> {
    let u = b.utrzymanie_surowce.as_ref()?;
    let mut out = BTreeMap::new();
    if let Some(v) = u.ceramika {
        out.insert("ceramika".to_owned(), Some(v as f64));
    }
    Some(out)
}

fn record_of(b: &Building) -> BuildingRecord {
    BuildingRecord {
        id: b.id.clone(),
        utrzymanie: Some(b.utrzymanie as f64),
        przyrost_utrzymania: Some(b.przyrost_utrzymania as f64),
        epoka_wejscia: Some(b.epoka_wejscia as f64),
        koszt_surowce: koszt_map(b),
        utrzymanie_surowce: utrzymanie_surowce_map(b),
    }
}

/// Answer of `GetBuildingCardRules` for the building `query.building_id` in session state `state`
/// (difficulty and build-cost pace from `state.params`, like `cfg.getDifficulty`/`cfg.getBuildingCostPace` in the web).
///
/// # Errors
///
/// Unknown building, unknown difficulty or pace. A missing value is never silently zeroed.
pub fn building_card_rules_for_state(
    state: &PlayableState,
    query: BuildingCardQuery<'_>,
) -> Result<BuildingCardRulesDto, BuildingCardError> {
    // Web `civBonusyForOwnerId(ownerId)` (main.ts:9842): the civ key of the card's owner (`civKeyForOwnerId`).
    let owner = u64::try_from(query.owner_id).ok().map(PlayerId::new);
    let civ_key = owner.and_then(|id| civ_key_of(state, id));
    building_card_rules(
        query,
        civ_key.as_deref(),
        &state.params.difficulty,
        &state.params.advanced.building_cost_pace,
    )
}

/// The same answer with difficulty and pace passed explicitly (vector tests and the bridge).
///
/// # Errors
///
/// Patrz [`building_card_rules_for_state`].
pub fn building_card_rules(
    query: BuildingCardQuery<'_>,
    civ_key: Option<&str>,
    difficulty: &str,
    building_cost_pace: &str,
) -> Result<BuildingCardRulesDto, BuildingCardError> {
    let data = embedded()?;
    let b = data
        .buildings
        .iter()
        .find(|b| b.id == query.building_id)
        .ok_or_else(|| BuildingCardError::UnknownBuilding(query.building_id.to_owned()))?;
    let difficulty_cost = difficulty_of(difficulty)?;
    let difficulty_key = difficulty_cost.key();
    let level = f64::from(query.display_level);
    let upkeep_level = if query.has_city { level } else { 1.0 };

    // Yields at the display level and the level scale (web `formatYieldDetailValue`, `formatYieldScaleRow`).
    let maks = b.maks_poziom.max(0);
    let mut yield_at_display_level = Vec::new();
    let mut yield_scale = Vec::new();
    for key in YIELD_KEYS {
        let baza = efekt(&b.baza, key);
        let przyrost = efekt(&b.przyrost, key);
        yield_at_display_level.push((
            key.to_owned(),
            building_effect_at_level(baza, przyrost, level),
        ));
        let scale: Vec<f64> = (1..=maks)
            .map(|l| building_effect_at_level(baza, przyrost, l as f64))
            .collect();
        yield_scale.push((key.to_owned(), scale));
    }

    // Happiness (web `formatHappinessDetailValue`, `formatHappinessScaleRow`): from the engine, not `baza/przyrost`.
    let gives_happiness = b.daje_szczescie;
    let zad_baza = efekt(&b.baza, "zadowolenie");
    let zad_przyrost = efekt(&b.przyrost, "zadowolenie");
    let zadowolenie_at_display_level = gives_happiness
        .then(|| building_happiness_at_level(true, Some(zad_baza), zad_przyrost, level));
    let zadowolenie_scale: Vec<f64> = if gives_happiness && maks > 1 {
        let values: Vec<f64> = (1..=maks)
            .map(|l| building_happiness_at_level(true, Some(zad_baza), zad_przyrost, l as f64))
            .collect();
        if values.iter().all(|v| *v == values[0]) {
            Vec::new()
        } else {
            values
        }
    } else {
        Vec::new()
    };

    // Multiplier (web `mnoznikRoleForBuildingId`, `cumulativeMnoznikForBuildingId`).
    let mnoznik_role = mnoznik_role_for_building_id(query.building_id).map(|role| match role {
        MnoznikRole::Pancerz => "pancerz".to_owned(),
        MnoznikRole::Parametry => "parametry".to_owned(),
    });
    let cumulative_mnoznik =
        cumulative_mnoznik_for_building_id(query.building_id, Some(&data.lookups));

    let structural_defense_line = building_structural_defense_bonus_line(
        query.building_id,
        structural_raw_value(&data.city_params, query.building_id),
    );

    // Koszt pracy (web `buildingWorkCost(itemCost('budynek', id, …, 1), civBonusy, pace, owner, difficulty)`).
    let base_work = item_cost(
        ProductionKind::Budynek,
        query.building_id,
        &data.production,
        1.0,
    );
    // web `civBonusy` = `civBonusyForOwnerId(ownerId)`: matrix cost markers of the owner civ (empty without a civ).
    let civ_markers = civ_cost_markers_for(civ_key);
    let work_cost = building_work_cost_web(
        base_work,
        &civ_markers,
        Some(PaceInput::Key(building_cost_pace)),
        query.owner_id,
        difficulty_cost,
    );

    // Build cost in resources (web `buildingStockCost`) in `koszt_surowce` order.
    let koszt = koszt_map(b);
    let stock = building_stock_cost(Some(&BuildingStockSource {
        epoka_wejscia: Some(b.epoka_wejscia as f64),
        koszt_surowce: koszt.clone(),
    }));
    let stock_keys = ordered_keys(&[koszt_keys(b)]);
    let stock_cost: Vec<(String, f64)> = stock_keys
        .iter()
        .filter_map(|k| stock.get(k).map(|v| (k.clone(), *v)))
        .collect();

    // Utrzymanie (web `buildingUpkeep`, `buildingResourceUpkeep`, `readBuildingResourceUpkeepRatio`).
    let rec = record_of(b);
    let upkeep_gold = building_upkeep(&rec, upkeep_level, None);
    let raw_econ = raw_econ_for_upkeep(Some(&data.econ));
    let upkeep_difficulty = crate::domain::turn_economy_advance::difficulty_enum(difficulty_key);
    let ratio = read_building_resource_upkeep_ratio(&raw_econ, upkeep_difficulty);
    let upkeep_map = building_resource_upkeep(Some(&rec), upkeep_level, ratio);
    let upkeep_keys = ordered_keys(&[utrzymanie_keys(b), koszt_keys(b)]);
    let upkeep_resources: Vec<(String, f64)> = upkeep_keys
        .iter()
        .filter_map(|k| upkeep_map.get(k).map(|v| (k.clone(), *v)))
        .collect();

    // Resource labels (web `stockResourceLabel`) for the keys of both maps, without duplicates.
    let mut label_keys: Vec<String> = stock_cost.iter().map(|(k, _)| k.clone()).collect();
    for (k, _) in &upkeep_resources {
        if !label_keys.contains(k) {
            label_keys.push(k.clone());
        }
    }
    let resource_labels: Vec<(String, String)> = label_keys
        .into_iter()
        .map(|k| {
            let label = stock_resource_label(&k);
            (k, label)
        })
        .collect();

    Ok(BuildingCardRulesDto {
        yield_at_display_level: OrderedNumberMap(yield_at_display_level),
        yield_scale: OrderedNumberListMap(yield_scale),
        zadowolenie_at_display_level,
        zadowolenie_scale,
        mnoznik_role,
        cumulative_mnoznik,
        structural_defense_line,
        work_cost,
        stock_cost: OrderedNumberMap(stock_cost),
        upkeep_gold,
        upkeep_resources: OrderedNumberMap(upkeep_resources),
        resource_labels: OrderedStringMap(resource_labels),
        gaps: Vec::new(),
    })
}

/// Marker list of the civ bonuses read by `buildingWorkCost` (web `civProductionCostBonusyForCivKey`, production.ts:657).
/// The matrix combat entries of `civMatrixBonusyForCivKey` carry no `prod_koszt_*` parameter, so they never win
/// `civMatrixCostDiscount`; only the cost markers are passed. An empty or unknown key gives no markers (web `[]`).
fn civ_cost_markers_for(civ_key: Option<&str>) -> Vec<CostMarker<'static>> {
    match civ_key.filter(|k| !k.is_empty()) {
        Some(key) => civ_production_cost_markers(&load_civ_matrix().file, key),
        None => Vec::new(),
    }
}
