//! Minimal, deterministic end-to-end game slice used by the Tauri shell.
//!
//! This module intentionally stops at the first playable loop: create a map and
//! a human start, select one unit, move it to a legal adjacent hex, and advance
//! the turn through the canonical event queue.  Larger game systems remain
//! separate domains and are not pulled into this vertical slice.

use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};
use std::{error::Error, fmt};

use super::ai_diplomacy_turn::{pair_key, PairKey};
use super::ai_home_war::HomeWarMemory;
use super::ai_turn_profile::{objective_power_by_owner, peaceful_archetype_for_owner};
use super::brake_inputs::peace_locked_set;
use super::brake_power::{objective_power_for_owner, ObjectivePowerRaw};
use super::brake_war_effects::{
    apply_alliance_obligations_on_war, apply_brake_war_declaration,
    sync_brake_at_war_from_relations, war_partners, write_pair_meta, AllianceFacts, JoinedWar,
    KEY_AGGRESSOR_FLAG, KEY_CASUS_BELLI,
};
use super::building_costs::p6_7b::{
    credit_owner_resource_stock, load_throughput, StockCity, StockRecord,
};
use super::credibility::CredibilityRegistry;
use super::diplomacy::RelationStatus;
use super::diplomacy_aggressor::AggressorEngineState;
use super::diplomacy_player_war::declare_war_by_player;
use super::diplomacy_truce_flow::TruceDiplomacy;
use super::economy_city_terrain::js_number_from_str;
use super::eliminacja::read_eliminated;
use super::game_end_view::GameEndStats;
use super::improvement_build::{
    compute_improvement_build_impact, create_improvement_build_api,
    get_improvement_forest_block_hint, get_improvement_meta, hex_key, is_improvement_tech_unlocked,
    is_livestock_allowed, strip_improvements_when_forest_removed,
};
use super::improvements::{HexClearingState, PendingImprovementEntry, PendingImprovementsTurn};
use super::map_snapshot::RiverPoint;
use super::mapgen::cluster_mass::{start_reveal_radius_for_difficulty, StartDifficulty};
use super::negotiation_prune::{prune_invalid, prune_tribute_between, NegotiationWorld};
use super::pathfinding::ruch_jednostek::Klucz;
use super::pathfinding::ruch_jednostek::MoveOccupancy;
use super::playable_movement::{
    klucz_of, occupied_for_move, plan_march_to, stack_limit_block_message, PlayableMoveModel,
    MARCH_FOREIGN_CITY_HINT, MARCH_NO_ROUTE_HINT,
};
use super::player::is_awaiting_first_player_city;
use super::player_war_session::{refresh_discovered, PlayerWarError, PlayerWarRefusal};
use super::render_frame::{build_terrain, improvement_build_state, ImprovementTurnKeys};
#[cfg(not(test))]
use super::save_load::{
    SaveSnapshot, SavedHexClearing, SavedPendingImprovement, SavedPlayableSession,
};
use super::siege_battle_apply::{self, ActiveSiegeBattle, SiegeBattleError, SiegeBattlePayload};
use super::start_position::Overlay;
use super::terrain::visibility::fog_view::ExploredByHuman;
use super::turn_economy::economy_upkeep_p1::{
    load_owner_storage_params, owner_resource_capacity_per_type, Difficulty as UpkeepDifficulty,
};
use super::turn_economy_advance::raw_econ_for_storage;
use super::turn_economy_resources::apply_stolarnia_drewno_map_inflow;
use super::turn_war_dipl_steps::apply_dipl_deltas_to_state;
use super::turn_war_dipl_steps::{read_inbox, read_pair_meta, KEY_INBOX};
use super::turn_war_epoch::{empire_epoch_for_owner, game_start_era, owner_era_facts};
use super::turn_war_inputs::{
    build_war_inputs, power_raw_for_owner, production_config, start_epoch_number,
};
use super::turn_war_inputs::{rust_owner_id, web_owner_id, HUMAN_OWNER_ID};
use super::turn_war_pipeline::{
    run_war_turn, WarTurnConfig, WarTurnContext, WarTurnError, WarTurnInputs,
};
use super::types::Difficulty;
use super::unit_replace::{UnitReplaceFail, UnitReplaceResult, UnitReplaceTarget};
use super::unit_replace_cost::ReplaceUnitProgress;
use super::unit_replace_defs::production_replace_defs_for_civ;
use super::unit_replace_wiring::{replace_unit_wired, ReplaceCity, ReplaceUnitDef};
use super::victory::{
    check_victory, power_share, victory_mode_from_web, victory_mode_sanitized, VictoryInput,
    VictoryResult, DEFAULT_VICTORY_MODE, OSTATNIA_EPOKA_GRY_V1,
};
use super::war_turn_state::WarTurnState;
use super::{events::*, CityId, OwnerRef, PlayerId, PositionDto, UnitId};
use serde_json::{Map, Value};

mod first_city;
mod found_city;

pub const PLAYABLE_STATE_VERSION: u16 = 1;
const DEFAULT_SEED: u32 = 42;
pub(crate) const HUMAN_PLAYER_ID: PlayerId = PlayerId::new(1);
const CAPITAL_ID: u64 = 1;
const STARTING_UNIT_ID: u64 = 1;

/// World-generation density controls collected by the web-parity wizard.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct PlayableWorldDensity {
    pub resources: String,
    pub rivers: String,
    pub desert: String,
    pub forest: String,
    pub relief: String,
}

impl Default for PlayableWorldDensity {
    fn default() -> Self {
        Self {
            resources: "medium".to_owned(),
            rivers: "medium".to_owned(),
            desert: "medium".to_owned(),
            forest: "medium".to_owned(),
            relief: "medium".to_owned(),
        }
    }
}

/// Advanced parameters carried by the web-parity wizard.
///
/// The first slice stores these values in the versioned start DTO so a later
/// generator can consume them without changing the bridge shape.  Values not
/// executed by the slice are explicitly marked in `unsupported_features`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct PlayableAdvancedParams {
    pub barbarians_level: String,
    pub battle_always_manual: bool,
    /// Web `advanced.victoryMode` (main.ts:43479). `null` and non-string values are read as missing (web `??`),
    /// see [`victory_mode_or_default`]; an unknown string is sanitized at the decision (`victory_mode_sanitized`).
    #[serde(deserialize_with = "victory_mode_or_default")]
    pub victory_mode: String,
    /// Web `advanced.buildingCostPace`. The wizard sends a migrated object (newGameFlow.ts:378-390), so a missing,
    /// `null` or unknown value is `normalny`, see [`building_cost_pace_or_default`].
    #[serde(
        default = "default_pace",
        deserialize_with = "building_cost_pace_or_default"
    )]
    pub building_cost_pace: String,
    /// Web `advanced.kosztJednostekPace` (newGameFlow.ts:378-390), see [`unit_cost_pace_or_default`].
    #[serde(
        rename = "kosztJednostekPace",
        default = "default_pace",
        deserialize_with = "unit_cost_pace_or_default"
    )]
    pub unit_cost_pace: String,
    /// Web `advanced.wzrostLudnosciPace` (newGameFlow.ts:378-390), see [`population_growth_pace_or_default`].
    #[serde(
        rename = "wzrostLudnosciPace",
        default = "default_pace",
        deserialize_with = "population_growth_pace_or_default"
    )]
    pub population_growth_pace: String,
    /// Web `advanced.ruchSwiataPace` (newGameFlow.ts:378-390), see [`world_movement_pace_or_default`].
    #[serde(
        rename = "ruchSwiataPace",
        default = "default_pace",
        deserialize_with = "world_movement_pace_or_default"
    )]
    pub world_movement_pace: String,
    pub land_fraction_percent: u8,
    pub land_fraction_custom: bool,
    pub city_state_difficulty_override: Option<String>,
    pub city_limit_base: u16,
}

/// Used when `advanced` is absent (web `params.advanced` undefined): the `??` fallbacks of main.ts:44499-44502.
impl Default for PlayableAdvancedParams {
    fn default() -> Self {
        Self {
            barbarians_level: "normalny".to_owned(),
            battle_always_manual: false,
            victory_mode: "moc_i_dominacja".to_owned(),
            building_cost_pace: "niski".to_owned(),
            unit_cost_pace: "niski".to_owned(),
            population_growth_pace: "wysoki".to_owned(),
            world_movement_pace: "krotki".to_owned(),
            land_fraction_percent: 30,
            land_fraction_custom: false,
            city_state_difficulty_override: None,
            city_limit_base: 10,
        }
    }
}

/// Reads a web string option with `??` semantics: a string is kept, while `null` and any other non-string
/// value give `default`. A missing key takes the struct default through `#[serde(default)]`, which is the same value.
fn string_or_default<'de, D>(deserializer: D, default: &str) -> Result<String, D::Error>
where
    D: serde::Deserializer<'de>,
{
    Ok(match serde_json::Value::deserialize(deserializer)? {
        serde_json::Value::String(text) => text,
        _ => default.to_owned(),
    })
}

/// Web `victoryMode` (main.ts:43479, `?? 'moc_i_dominacja'`): `null` and non-string values give the default mode.
fn victory_mode_or_default<'de, D>(deserializer: D) -> Result<String, D::Error>
where
    D: serde::Deserializer<'de>,
{
    string_or_default(deserializer, DEFAULT_VICTORY_MODE)
}

/// Allowed web values of each pace field (web `migrateAdvanced`, newGameFlow.ts:378-390).
const BUILDING_COST_PACES: &[&str] = &["niski", "normalny", "wysoki"];
const UNIT_COST_PACES: &[&str] = &["niski", "normalny", "wysoki"];
const POPULATION_GROWTH_PACES: &[&str] = &["wysoki", "normalny", "wolny"];
const WORLD_MOVEMENT_PACES: &[&str] = &["krotki", "normalny", "dlugi"];

/// Web `DEFAULT_ADVANCED` pace (newGameFlow.ts:257-272): the value `migrateAdvanced` resets an unknown pace to.
fn default_pace() -> String {
    "normalny".to_owned()
}

/// Keeps `value` when it is one of `allowed`, otherwise gives the web default pace.
fn pace_or_default(value: &str, allowed: &[&str]) -> String {
    if allowed.contains(&value) {
        value.to_owned()
    } else {
        default_pace()
    }
}

/// Web `migrateAdvanced` (newGameFlow.ts:378-390): a pace is kept only when it is a web value, so `null`,
/// a non-string and an unknown string all give the default pace.
fn web_pace<'de, D>(deserializer: D, allowed: &[&str]) -> Result<String, D::Error>
where
    D: serde::Deserializer<'de>,
{
    Ok(match serde_json::Value::deserialize(deserializer)? {
        serde_json::Value::String(text) => pace_or_default(&text, allowed),
        _ => default_pace(),
    })
}

fn building_cost_pace_or_default<'de, D>(deserializer: D) -> Result<String, D::Error>
where
    D: serde::Deserializer<'de>,
{
    web_pace(deserializer, BUILDING_COST_PACES)
}

fn unit_cost_pace_or_default<'de, D>(deserializer: D) -> Result<String, D::Error>
where
    D: serde::Deserializer<'de>,
{
    web_pace(deserializer, UNIT_COST_PACES)
}

fn population_growth_pace_or_default<'de, D>(deserializer: D) -> Result<String, D::Error>
where
    D: serde::Deserializer<'de>,
{
    web_pace(deserializer, POPULATION_GROWTH_PACES)
}

fn world_movement_pace_or_default<'de, D>(deserializer: D) -> Result<String, D::Error>
where
    D: serde::Deserializer<'de>,
{
    web_pace(deserializer, WORLD_MOVEMENT_PACES)
}

/// Web `cityStatesCount` (main.ts:44438): a truthy value is read with JS `Number()` and clamped by
/// `clampMiastaPanstwaCount`. A falsy value (`null`, `false`, `0`, `""`) is missing and gives 0. The clamped
/// count is stored, so 0 keeps meaning "missing" and no JSON number can fail deserialization.
fn city_states_count_or_zero<'de, D>(deserializer: D) -> Result<u16, D::Error>
where
    D: serde::Deserializer<'de>,
{
    let number = match serde_json::Value::deserialize(deserializer)? {
        serde_json::Value::Null | serde_json::Value::Bool(false) => return Ok(0),
        serde_json::Value::Bool(true) => 1.0,
        serde_json::Value::Number(number) => {
            let value = number.as_f64().unwrap_or(f64::NAN);
            if value == 0.0 {
                return Ok(0);
            }
            value
        }
        serde_json::Value::String(text) if text.is_empty() => return Ok(0),
        serde_json::Value::String(text) => js_number_from_str(&text),
        // Arrays and objects are truthy; their JS `Number()` is not modelled (the wizard never sends them).
        serde_json::Value::Array(_) | serde_json::Value::Object(_) => f64::NAN,
    };
    Ok(clamp_city_states(number))
}

/// Web `params.civTypesCount || default` (main.ts:44429): a falsy value is missing and gives 0, resolved in
/// `normalized`. A truthy value reaches the generator and the cluster plan without a clamp. Both read it as
/// JS `Number(value)`; a count above `u16::MAX` is saturated: the cluster plan caps it by the civ pool, and a
/// large finite village target already takes every free site.
/// With a value below 1 or `NaN` the web cluster plan throws and the game does not start: an error here.
/// Fractions, arrays and objects are not modelled (the wizard never sends them): an error as well.
/// Not modelled either (the wizard sends a finite count, newGameFlow.ts:2177): a count that makes the web
/// village target infinite (`Infinity`, or a finite value such as 1e308 that overflows the product). Web
/// `placeVillages` then falls back to land / 140; the port starts with the saturated count and more villages.
fn civ_types_count_or_zero<'de, D>(deserializer: D) -> Result<u16, D::Error>
where
    D: serde::Deserializer<'de>,
{
    let value = serde_json::Value::deserialize(deserializer)?;
    let number = match &value {
        serde_json::Value::Null | serde_json::Value::Bool(false) => return Ok(0),
        serde_json::Value::Bool(true) => 1.0,
        serde_json::Value::Number(number) => match number.as_f64().unwrap_or(f64::NAN) {
            // Matches -0 too (falsy in JS).
            0.0 => return Ok(0),
            other => other,
        },
        serde_json::Value::String(text) if text.is_empty() => return Ok(0),
        serde_json::Value::String(text) => js_number_from_str(text),
        serde_json::Value::Array(_) | serde_json::Value::Object(_) => f64::NAN,
    };
    let capped = number.min(f64::from(u16::MAX));
    if number.is_nan() || number < 1.0 || capped.fract() != 0.0 {
        return Err(<D::Error as serde::de::Error>::custom(format!(
            "civTypesCount must be a positive whole number, got {value}"
        )));
    }
    Ok(capped as u16)
}

/// Web `parseInt(String(rivals), 10)` (main.ts:44440), read when `cityStatesCount` is falsy. A result of 0 or NaN
/// is falsy in web and gives 0 (missing). Arrays and objects are not modelled (the wizard never sends them).
fn rivals_or_zero<'de, D>(deserializer: D) -> Result<u16, D::Error>
where
    D: serde::Deserializer<'de>,
{
    let parsed = match serde_json::Value::deserialize(deserializer)? {
        serde_json::Value::Number(number) => {
            js_parse_int_of_number(number.as_f64().unwrap_or(f64::NAN))
        }
        serde_json::Value::String(text) => js_parse_int_of_text(&text),
        _ => f64::NAN,
    };
    if parsed.is_nan() || parsed == 0.0 {
        return Ok(0);
    }
    Ok(clamp_city_states(parsed))
}

/// Web `clampMiastaPanstwaCount(raw)` (newGameMapDefaults.ts:539): floor, minimum 1, maximum 9. A non-finite
/// value gives the minimum.
fn clamp_city_states(raw: f64) -> u16 {
    let clamped = super::mapgen::params::clamp_miasta_panstwa_count(raw, false);
    u16::try_from(clamped).unwrap_or(u16::MAX)
}

/// JS `parseInt(text, 10)`: leading whitespace, an optional sign and decimal digits. No digits give NaN.
fn js_parse_int_of_text(text: &str) -> f64 {
    let trimmed = text.trim_start();
    let (sign, unsigned) = match trimmed.as_bytes().first().copied() {
        Some(b'-') => (-1.0, &trimmed[1..]),
        Some(b'+') => (1.0, &trimmed[1..]),
        _ => (1.0, trimmed),
    };
    let digits = unsigned.bytes().take_while(u8::is_ascii_digit).count();
    if digits == 0 {
        return f64::NAN;
    }
    sign * unsigned[..digits].parse::<f64>().unwrap_or(f64::NAN)
}

/// JS `parseInt(String(number), 10)` for a JSON number. The decimal form is truncated. The exponent form JS uses
/// for |n| >= 1e21 or 0 < |n| < 1e-6 starts with its first significant digit.
fn js_parse_int_of_number(number: f64) -> f64 {
    if !number.is_finite() {
        return f64::NAN;
    }
    let magnitude = number.abs();
    if magnitude != 0.0 && !(1e-6..1e21).contains(&magnitude) {
        let leading = format!("{magnitude:e}")
            .chars()
            .next()
            .and_then(|digit| digit.to_digit(10))
            .map_or(0.0, f64::from);
        return if number < 0.0 { -leading } else { leading };
    }
    number.trunc()
}

/// Web `params.advanced ? { ...params.advanced } : undefined` (main.ts:44503): `null` or a non-object gives the
/// default advanced options. An object is read field by field, so the field rules above still apply.
fn advanced_or_default<'de, D>(deserializer: D) -> Result<PlayableAdvancedParams, D::Error>
where
    D: serde::Deserializer<'de>,
{
    match serde_json::Value::deserialize(deserializer)? {
        object @ serde_json::Value::Object(_) => {
            serde_json::from_value(object).map_err(<D::Error as serde::de::Error>::custom)
        }
        _ => Ok(PlayableAdvancedParams::default()),
    }
}

/// Parameters collected by the web-parity new-game wizard.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct StartGameParams {
    pub civ_id: String,
    pub civ_name: String,
    pub epoch: String,
    pub epoch_id: String,
    pub difficulty: String,
    pub map_size: String,
    /// Web alias `rivals` (main.ts:44440), read by [`rivals_or_zero`]: the parsed count, clamped; 0 means missing.
    /// The resolved count is set in `normalized`.
    #[serde(default, deserialize_with = "rivals_or_zero")]
    pub rivals: u16,
    pub speed: String,
    pub world_type: String,
    /// Canonical engine key matching the web DTO's `typSwiata` field.
    #[serde(rename = "typSwiata")]
    pub world_type_id: String,
    pub seed: u32,
    pub map_quality_label: String,
    pub map_quality: String,
    pub render_quality_label: String,
    pub render_quality: String,
    pub map_detail_quality_label: String,
    pub map_detail_quality: String,
    /// Web `civTypesCount`, read by [`civ_types_count_or_zero`]: 0 means falsy (missing), so `normalized`
    /// takes the default of the map size.
    #[serde(default, deserialize_with = "civ_types_count_or_zero")]
    pub civ_types_count: u16,
    /// Web `cityStatesCount`, read by [`city_states_count_or_zero`]: the clamped count; 0 means falsy (missing),
    /// so `normalized` falls back to `rivals`.
    #[serde(default, deserialize_with = "city_states_count_or_zero")]
    pub city_states_count: u16,
    pub world_density: PlayableWorldDensity,
    pub world_density_labels: PlayableWorldDensity,
    pub land_fraction_percent: u8,
    /// Web `params.advanced` (main.ts:44503): `null` or a non-object gives the default options, see [`advanced_or_default`].
    #[serde(default, deserialize_with = "advanced_or_default")]
    pub advanced: PlayableAdvancedParams,
    pub selected_ai_civ_ids: Vec<String>,
    pub village_rewards_enabled: bool,
    /// `mapQuality`/`renderQuality`/`mapDetailQuality` sa prezentacyjne: silnik je tylko przechowuje
    /// (sesja + zapis, web `main.ts:37473-37475`), bez wplywu na rozgrywke.
    /// Feature-level status prevents unsupported wizard values being silently
    /// presented as implemented gameplay.
    pub unsupported_features: Vec<String>,
}

/// Domyslna liczba miast-panstw dla etykiety rozmiaru mapy (web `defaultMiastaPanstwaFromMapLabel`,
/// `newGameMapDefaults.ts:689`): jedyne zrodlo defaultu `city_states_count` w silniku.
pub fn default_city_states_count(map_size_label: &str) -> u16 {
    u16::try_from(
        super::mapgen::params::default_miasta_panstwa_from_map_label(map_size_label).max(0),
    )
    .unwrap_or(u16::MAX)
}

/// Domyslna liczba typow cywilizacji dla etykiety rozmiaru mapy i epoki startu (web `defaultCivTypesFromMapLabel`,
/// `newGameMapDefaults.ts:712`, bez rosteru): jedyne zrodlo defaultu `civ_types_count` w silniku.
pub fn default_civ_types_count(map_size_label: &str, epoch_id: &str) -> u16 {
    u16::try_from(
        super::mapgen::params::default_civ_types_from_map_label(
            map_size_label,
            Some(epoch_id),
            None,
        )
        .max(1),
    )
    .unwrap_or(u16::MAX)
}

impl Default for StartGameParams {
    fn default() -> Self {
        Self {
            civ_id: "rzymianie".to_owned(),
            civ_name: "Rzymianie".to_owned(),
            epoch: "Epoka Kamienia".to_owned(),
            epoch_id: "kamien".to_owned(),
            difficulty: "Normalny".to_owned(),
            map_size: "Standardowy".to_owned(),
            rivals: 6,
            speed: "Normalna".to_owned(),
            world_type: "Kontynenty".to_owned(),
            world_type_id: "kontynenty".to_owned(),
            seed: DEFAULT_SEED,
            map_quality_label: "Średnia".to_owned(),
            map_quality: "medium".to_owned(),
            render_quality_label: "Średnia".to_owned(),
            render_quality: "medium".to_owned(),
            map_detail_quality_label: "Średnia".to_owned(),
            map_detail_quality: "medium".to_owned(),
            // Jedno zrodlo defaultow (Q27): te same funkcje, z ktorych kreator dostaje `default*FromMapLabel`
            // (web `newGameMapDefaults.ts:689` i `:712`), dla domyslnego rozmiaru mapy i epoki.
            civ_types_count: default_civ_types_count("Standardowy", "kamien"),
            city_states_count: default_city_states_count("Standardowy"),
            world_density: PlayableWorldDensity::default(),
            world_density_labels: PlayableWorldDensity {
                resources: "Normalnie".to_owned(),
                rivers: "Normalnie".to_owned(),
                desert: "Normalnie".to_owned(),
                forest: "Normalnie".to_owned(),
                relief: "Normalnie".to_owned(),
            },
            land_fraction_percent: 30,
            advanced: PlayableAdvancedParams::default(),
            selected_ai_civ_ids: Vec::new(),
            village_rewards_enabled: true,
            unsupported_features: vec![
                "rivals:NOT_IMPLEMENTED".to_owned(),
                "speed:NOT_IMPLEMENTED".to_owned(),
                "worldType:NOT_IMPLEMENTED".to_owned(),
                "typSwiata:NOT_IMPLEMENTED".to_owned(),
                "advanced:NOT_IMPLEMENTED".to_owned(),
                "villageRewardsEnabled:NOT_IMPLEMENTED".to_owned(),
            ],
        }
    }
}

impl StartGameParams {
    fn normalized(self) -> Self {
        let city_states_count = self.resolved_city_states_count();
        let civ_types_count = self.resolved_civ_types_count();
        let advanced = self.normalized_advanced();
        Self {
            seed: if self.seed == 0 {
                DEFAULT_SEED
            } else {
                self.seed
            },
            // Web `_menuRivals = _menuCityStates` (main.ts:44441): the alias carries the resolved count.
            // `rivals` was already read with web rules by its deserializer; this only copies the resolved count.
            rivals: city_states_count,
            city_states_count,
            civ_types_count,
            advanced,
            ..self
        }
    }

    /// Web `_menuMapSize = params.mapSize || 'Standardowy'` (main.ts:44428).
    fn map_size_or_default(&self) -> &str {
        if self.map_size.is_empty() {
            "Standardowy"
        } else {
            self.map_size.as_str()
        }
    }

    /// Web `_menuCivTypesCount` (main.ts:44429): `civTypesCount || defaultCivTypesFromMapLabel(mapSize)`; the
    /// web passes no epoch here, so the default is the one of the Stone Age for every start epoch.
    fn resolved_civ_types_count(&self) -> u16 {
        if self.civ_types_count != 0 {
            self.civ_types_count
        } else {
            default_civ_types_count(self.map_size_or_default(), "kamien")
        }
    }

    /// Web sanitizer of the advanced options (`migrateAdvanced`, newGameFlow.ts:349-390): a `victoryMode`
    /// outside the three web modes (or a legacy value) becomes the default `moc_i_dominacja`, and each pace
    /// outside its web values becomes `normalny`.
    fn normalized_advanced(&self) -> PlayableAdvancedParams {
        let mut advanced = self.advanced.clone();
        if victory_mode_from_web(&advanced.victory_mode).is_none() {
            advanced.victory_mode = DEFAULT_VICTORY_MODE.to_owned();
        }
        advanced.building_cost_pace =
            pace_or_default(&advanced.building_cost_pace, BUILDING_COST_PACES);
        advanced.unit_cost_pace = pace_or_default(&advanced.unit_cost_pace, UNIT_COST_PACES);
        advanced.population_growth_pace =
            pace_or_default(&advanced.population_growth_pace, POPULATION_GROWTH_PACES);
        advanced.world_movement_pace =
            pace_or_default(&advanced.world_movement_pace, WORLD_MOVEMENT_PACES);
        advanced
    }

    /// Web `_menuCityStates` (main.ts:44436-44442): `cityStatesCount || parseInt(rivals) || default(mapSize)`,
    /// then the generator clamp. `cityStateDifficultyOverride === 'off'` forces 0 regardless of the others.
    fn resolved_city_states_count(&self) -> u16 {
        if self.advanced.city_state_difficulty_override.as_deref() == Some("off") {
            return 0;
        }
        let raw = if self.city_states_count != 0 {
            self.city_states_count
        } else if self.rivals != 0 {
            self.rivals
        } else {
            default_city_states_count(self.map_size_or_default())
        };
        clamp_city_states(f64::from(raw))
    }

    fn validate(&self) -> Result<(), PlayableError> {
        if self.civ_id.trim().is_empty() {
            return Err(PlayableError::InvalidStartParams(
                "civId must not be empty".to_owned(),
            ));
        }
        if self.civ_name.trim().is_empty() {
            return Err(PlayableError::InvalidStartParams(
                "civName must not be empty".to_owned(),
            ));
        }
        if self.epoch_id.trim().is_empty() {
            return Err(PlayableError::InvalidStartParams(
                "epochId must not be empty".to_owned(),
            ));
        }
        if self.world_type_id.trim().is_empty() {
            return Err(PlayableError::InvalidStartParams(
                "typSwiata must not be empty".to_owned(),
            ));
        }
        if self.land_fraction_percent > 100 {
            return Err(PlayableError::InvalidStartParams(
                "landFractionPercent must be between 0 and 100".to_owned(),
            ));
        }
        Ok(())
    }
}

/// Base terrain of a session hex: the eight web `TerenBazowy` values (pin `07d2fbd72`, `types/hex.ts:15-27`).
/// The forest is an overlay ([`PlayableTile::forest`]), not a terrain. `Water` is the deep sea (`Morze`); it
/// keeps the name used by older saves.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum PlayableTerrain {
    Grassland,
    Plains,
    Hills,
    Mountains,
    Desert,
    Polar,
    ShallowWater,
    Water,
}

impl PlayableTerrain {
    pub const ALL: [Self; 8] = [
        Self::Grassland,
        Self::Plains,
        Self::Hills,
        Self::Mountains,
        Self::Desert,
        Self::Polar,
        Self::ShallowWater,
        Self::Water,
    ];

    /// Web `isWaterTerrain` (`units/setup.ts:664`).
    pub const fn is_water(self) -> bool {
        matches!(self, Self::Water | Self::ShallowWater)
    }

    /// Web `terrainMoveCost` is finite for a hex without a river (`units/setup.ts:639`,
    /// `terrain-movement.json`): mountains, polar and water block land units.
    pub const fn is_passable(self) -> bool {
        !self.is_water() && !matches!(self, Self::Mountains | Self::Polar)
    }

    /// Terrain rule of web `mapHexPassableForUnit` (`main.ts:33769`) and `canFoundCity`
    /// (`game/cities.ts:1288-1293`): only water and mountains are closed, polar is open.
    pub const fn is_open_land(self) -> bool {
        !self.is_water() && !matches!(self, Self::Mountains)
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", from = "SavedPlayableTile")]
pub struct PlayableTile {
    pub position: PositionDto,
    pub terrain: PlayableTerrain,
    /// Web `hex.nakladka === Nakladka.Las`. Skipped on save when absent.
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    pub forest: bool,
    pub passable: bool,
}

/// Saved form of [`PlayableTile`]. Saves made before R-CLAUDE-D4-TERENY-8-20261223 hold the forest as the
/// terrain `"Forest"`; it loads as plains with the forest overlay.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct SavedPlayableTile {
    position: PositionDto,
    terrain: super::types::SavedTerrain<PlayableTerrain>,
    #[serde(default)]
    forest: bool,
    passable: bool,
}

impl From<SavedPlayableTile> for PlayableTile {
    fn from(saved: SavedPlayableTile) -> Self {
        let (terrain, forest) = saved.terrain.split(PlayableTerrain::Plains, saved.forest);
        Self {
            position: saved.position,
            terrain,
            forest,
            passable: saved.passable,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayableMap {
    pub width: u16,
    pub height: u16,
    pub tiles: Vec<PlayableTile>,
    /// P6-STAN-ULEPSZENIA: warstwy ulepszen terenu (web `hex.ulepszenie` / `hex.ulepszenia`) dla heksow,
    /// ktore je maja. Brak wpisu = heks bez pol ulepszen. Pusta lista jest pomijana w zapisie, wiec zapisy
    /// sprzed zmiany laduja sie i zapisuja bajt w bajt.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub improvements: Vec<PlayableHexImprovement>,
    /// R-CLAUDE-MAPGEN-D2-A-20261222: generator rivers, villages and deposits (web `GameMap.riverPaths`,
    /// `riverPathKinds`, `hex.rzeka`, `hex.wioska`, `hex.zloze`, `hex.zlozeMinEra`; pin `07d2fbd72`
    /// `types/map.ts`). Empty features are skipped on save, so older saves load with no rivers.
    #[serde(default, skip_serializing_if = "PlayableMapFeatures::is_empty")]
    pub features: PlayableMapFeatures,
}

/// Map-level generator output kept in the session state (web `GameMap` fields outside the terrain).
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayableMapFeatures {
    /// Web `map.riverPaths`: river courses as `{q, r}` hex chains.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub river_paths: Vec<Vec<RiverPoint>>,
    /// Web `map.riverPathKinds` (`'main' | 'medium' | 'short' | 'tributary'`), 1:1 with `river_paths`;
    /// `None` = field absent (web `undefined`).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub river_path_kinds: Option<Vec<String>>,
    /// Sparse per-hex fields; only hexes with a river, a village or a deposit are listed.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub hexes: Vec<PlayableHexFeatures>,
}

impl PlayableMapFeatures {
    pub fn is_empty(&self) -> bool {
        self.river_paths.is_empty() && self.river_path_kinds.is_none() && self.hexes.is_empty()
    }
}

/// Generator fields of one hex (web `hex.rzeka`, `hex.wioska`, `hex.zloze`, `hex.zlozeMinEra` and the
/// deposit kinds of `hex.nakladka`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayableHexFeatures {
    pub position: PositionDto,
    /// Web `rzeka.obecna`.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub river: bool,
    /// Web `rzeka.krawedzie`.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub river_edges: Vec<u8>,
    /// Web `wioska.istnieje`.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub village: bool,
    /// Web `wioska.ludnosc` (the generator writes `1`).
    #[serde(default, skip_serializing_if = "is_zero_u32")]
    pub village_population: u32,
    /// Web `hex.zloze` (deposit id stored in the `zloze` field; overlay deposits are in `overlay_deposit`).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub deposit: Option<String>,
    /// Deposit the web keeps in the hex overlay instead of `zloze` (`hex.nakladka`, e.g. `zloze_gliny` or
    /// `zloze_konia`; `applyDepositToHex`, `gen-helpers.ts:12329-12346`). The forest is the other overlay
    /// value and lives in [`PlayableTile::forest`]. Saves made before
    /// R-CLAUDE-D4-ZLOZA-NAKLADKA-STAN-20261231 load without it.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub overlay_deposit: Option<String>,
    /// Web `hex.zlozeMinEra` (era index, `None` = `== null`).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub deposit_min_era: Option<i32>,
}

fn is_zero_u32(value: &u32) -> bool {
    *value == 0
}

/// P6-STAN-ULEPSZENIA: pola ulepszen jednego heksa (lustro `BuildHex.ulepszenie` / `BuildHex.ulepszenia`).
/// Lista zamiast mapy: klucz JSON nie moze byc krotka `(q, r)`. `None` = pole nieobecne (jak web undefined/null).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayableHexImprovement {
    pub position: PositionDto,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub ulepszenie: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub ulepszenia: Option<Vec<String>>,
}

/// P6-STAN-ULEPSZENIA: rodzaj fortu w stanie (web `FortImprovementType`, `fort-territory.ts:30`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum PlayableFortKind {
    Fort,
    Posterunek,
}

/// P6-STAN-ULEPSZENIA: fort lub posterunek (web `FortNode`, `fort-territory.ts`). Wezel zakladajacy terytorium
/// i wspolna granice; `contested_useless = Some(true)` = wezel bezuzyteczny (web odfiltrowuje go z wezlow).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayableFort {
    pub q: i32,
    pub r: i32,
    pub owner_id: PlayerId,
    pub kind: PlayableFortKind,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub contested_useless: Option<bool>,
    /// Web `builtAtTurn` (fort-territory.ts `FortNode`): tura budowy; z `seq` tworzy `order` wezla terytorium.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub built_at_turn: Option<i64>,
    /// Web `seq` (fort-territory.ts `FortNode`): kolejnosc budowy. Brak = wezel bez `order` (rozstrzyga odleglosc).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub seq: Option<i64>,
}

impl PlayableMap {
    pub fn tile(&self, position: PositionDto) -> Option<&PlayableTile> {
        if !self.contains(position) {
            return None;
        }
        let index = usize::from(position.y()) * usize::from(self.width) + usize::from(position.x());
        self.tiles.get(index)
    }

    /// Web `clearForestUnderCity` (`city-hex-clear.ts:56`): a city hex never keeps its forest. As in web
    /// `enforceNoForestUnderCities` (`main.ts:16193`), improvements that need the forest go with it.
    pub(crate) fn clear_forest_under_city(&mut self, position: PositionDto) {
        if !self.tile(position).is_some_and(|tile| tile.forest) {
            return;
        }
        let index = usize::from(position.y()) * usize::from(self.width) + usize::from(position.x());
        self.tiles[index].forest = false;
        self.strip_forest_improvements(position);
    }

    /// Web `stripForestDependentImprovements` (`main.ts:16994`) with `syncHexUlepszenieFields` (`:16275`).
    fn strip_forest_improvements(&mut self, position: PositionDto) {
        let Some(index) = self
            .improvements
            .iter()
            .position(|entry| entry.position == position)
        else {
            return;
        };
        let entry = &mut self.improvements[index];
        let layers = entry.ulepszenia.as_deref().unwrap_or_default();
        let kept = super::improvement_build::strip_improvements_when_forest_removed(layers);
        if kept.len() == layers.len() {
            return;
        }
        let Some(top) = kept.last() else {
            self.improvements.remove(index);
            return;
        };
        // Web `improvementKeyToUlepszenie` (`main.ts:16261`); any other top layer leaves the field as it is.
        let value = match top.as_str() {
            "farma" | "irygacja" | "droga" | "pastwisko" => Some(top.as_str()),
            "kopalnia_zelaza" => Some("kopalnia"),
            "bydlo" | "owce" | "lama" => Some("pastwisko"),
            _ => None,
        };
        if let Some(value) = value {
            entry.ulepszenie = Some(value.to_owned());
        }
        entry.ulepszenia = Some(kept);
    }

    pub const fn contains(&self, position: PositionDto) -> bool {
        position.x() < self.width && position.y() < self.height
    }

    fn empty() -> Self {
        Self {
            width: 0,
            height: 0,
            tiles: Vec::new(),
            improvements: Vec::new(),
            features: PlayableMapFeatures::default(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayablePlayer {
    pub id: PlayerId,
    pub name: String,
    pub civilization: String,
    pub is_human: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayableCity {
    pub id: CityId,
    pub owner_id: PlayerId,
    pub name: String,
    pub position: PositionDto,
    pub is_capital: bool,
    /// Populacja miasta (web `City.population`). Zapis sprzed W8 r6 klocek 2 nie ma pola: domyslnie
    /// `FOUNDING_CITY_POPULATION` (1 = populacja zalozonego miasta, dotychczasowe zalozenie producentow).
    /// D6-104: the growth step of `advance_turn` changes it (`turn_economy_session::run_population_growth`).
    #[serde(default = "default_city_population")]
    pub population: u32,
    /// Skumulowana kultura miasta (web `kultura_skumulowana`); domyslnie 0 (zapis sprzed zmiany).
    /// Nie rosnie miedzy turami (brak symulacji Economy, znana luka).
    #[serde(default)]
    pub culture: u32,
}

/// Populacja nowo zalozonego miasta (web: miasto startuje z `population` 1).
pub const FOUNDING_CITY_POPULATION: u32 = 1;

fn default_city_population() -> u32 {
    FOUNDING_CITY_POPULATION
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum PlayableUnitKind {
    Warrior,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayableUnit {
    pub id: UnitId,
    pub owner_id: PlayerId,
    pub kind: PlayableUnitKind,
    pub position: PositionDto,
    /// Web `ruchLeft` (`number`, `RuntimeUnit`, `setup.ts:40`); P4-1H Q6: `f64` w [`MovementPoints`].
    pub movement: MovementPoints,
    /// Web `ruch` (`number`); P4-1H Q6: `f64` w [`MovementPoints`].
    pub movement_max: MovementPoints,
    pub selected: bool,
}

/// P4-1H Q6 (`R-RUSTPORT-P4-1H-MOVE-Q6`, errata 1 z Q4): punkty ruchu jednostki jako `f64` (web
/// `ruch` / `ruchLeft` to `number`; koszty drog sa ulamkowe: 1/3, 2/3, 0,2 - `road-movement.ts`).
///
/// Cienka obwoluta `f64` (wartosc: [`MovementPoints::get`]) zamiast golego `f64`, bo:
/// - `PlayableState` derywuje `Eq` (bridge derywuje `Eq` nad stanem): jak `PlayableReplaceEconomy`,
///   `Eq` jest reczny przy niezmienniku "tylko skonczone wartosci" (zrodla: `u8` ze startu, JSON - bez
///   NaN/Inf - oraz `max(0, pula - koszt)` z kosztem odcinka, ktory nigdy nie jest `Infinity`, bo
///   `truncatePathToBudget` nie wpuszcza heksa o koszcie `Infinity`);
/// - zapis/odczyt JSON pozostaje bajt w bajt: calkowita wartosc serializuje sie jak dawne `u8` (`1`,
///   nie `1.0`; tak tez `JSON.stringify` weba), ulamkowa jako liczba zmiennoprzecinkowa; odczyt
///   przyjmuje obie formy;
/// - istniejace wolania `f64::from(unit.movement)` (np. `war_world_view.rs`) zostaja bez zmian.
#[derive(Debug, Clone, Copy, Default, PartialEq, PartialOrd)]
pub struct MovementPoints(f64);

impl MovementPoints {
    pub const ZERO: Self = Self(0.0);

    /// Niezmiennik typu (podstawa recznego `Eq`): tylko skonczone wartosci. Pilnowany w buildach
    /// debug/test (`debug_assert!`); w release brak kosztu (obrona Q6, zarzut 4 Evaluatora).
    pub const fn new(value: f64) -> Self {
        debug_assert!(
            value.is_finite(),
            "MovementPoints: wartosc nieskonczona lub NaN"
        );
        Self(value)
    }

    pub const fn get(self) -> f64 {
        self.0
    }
}

/// Niezmiennik: tylko skonczone wartosci (patrz typ), wiec `==` jest zwrotne.
impl Eq for MovementPoints {}

impl From<u8> for MovementPoints {
    fn from(value: u8) -> Self {
        Self(f64::from(value))
    }
}

impl From<f64> for MovementPoints {
    fn from(value: f64) -> Self {
        Self::new(value)
    }
}

impl From<MovementPoints> for f64 {
    fn from(value: MovementPoints) -> Self {
        value.0
    }
}

/// Porownanie z literalem calkowitym (web `u.ruchLeft === 0`); dawne asercje `movement == 1` na `u8`.
impl PartialEq<i32> for MovementPoints {
    fn eq(&self, other: &i32) -> bool {
        self.0 == f64::from(*other)
    }
}

/// Najwieksza liczba calkowita dokladnie reprezentowana w `f64` (`Number.MAX_SAFE_INTEGER` + 1).
const MOVEMENT_EXACT_INT_LIMIT: f64 = 9_007_199_254_740_992.0;

impl Serialize for MovementPoints {
    fn serialize<S: serde::Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        let value = self.0;
        if value.is_finite() && value.fract() == 0.0 && value.abs() <= MOVEMENT_EXACT_INT_LIMIT {
            // Calkowita wartosc jak dawne `u8` / web `JSON.stringify` (`-0` -> `0`).
            #[allow(clippy::cast_possible_truncation)]
            let int = value as i64;
            if int >= 0 {
                serializer.serialize_u64(int.unsigned_abs())
            } else {
                serializer.serialize_i64(int)
            }
        } else {
            serializer.serialize_f64(value)
        }
    }
}

impl<'de> Deserialize<'de> for MovementPoints {
    fn deserialize<D: serde::Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        f64::deserialize(deserializer).map(Self)
    }
}

/// P6-UNIT-REPLACE-L3 etap 2: stan jednostki potrzebny do zamiany (web: pola `unit`).
/// Trzymany obok `PlayableUnit` (nie w nim), zeby nie lamac literalow tej struktury w testach.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct PlayableReplaceUnit {
    /// Typ units.json; `None` = typ startowy (`base_type_id`).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub type_id: Option<String>,
    /// Kategoria modelu po zamianie (web: `unit.category`); `None` = jeszcze nie zamieniana.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub category: Option<String>,
    /// HP; `None` = brak pola (web `unit.hp ?? oldMaxHp`).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub hp: Option<f64>,
    /// Maks. HP; `None` = brak pola.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub hp_max: Option<f64>,
    /// Zamiana uzyta w biezacej turze (web: `replaceUsedThisTurn`).
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    pub replace_used_this_turn: bool,
    /// Postep jednostki: web `battlesSurvived` (wejscie bonusu weterana do HP zamiany). Pomijane,
    /// gdy brak lub 0, wiec zapisy sprzed zmiany nie zmieniaja sie.
    #[serde(skip_serializing_if = "is_zero_opt_f64")]
    pub battles_survived: Option<f64>,
    /// Postep jednostki: web `parametryBonusProc` (wejscie bonusu parametrow do HP zamiany). Pomijane,
    /// gdy brak lub 0.
    #[serde(skip_serializing_if = "is_zero_opt_f64")]
    pub parametry_bonus_proc: Option<f64>,
}

/// P6-UNIT-REPLACE-L3 etap 2: ekonomia potrzebna do zamiany jednostek (web: skarbiec gracza,
/// `city.surowce`, stan jednostek). Domyslna = zachowanie sprzed etapu 2; pole jest pomijane
/// w DTO i zapisie, gdy jest domyslne, wiec zapisy sprzed zmiany ladują sie i zapisuja bajt w bajt.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct PlayableReplaceEconomy {
    /// Skarbiec gracza ludzkiego (Pieniadz).
    #[serde(skip_serializing_if = "is_zero_f64")]
    pub treasury: f64,
    /// Pula surowcow miast (klucz: id miasta).
    #[serde(skip_serializing_if = "BTreeMap::is_empty")]
    pub city_stock: BTreeMap<u64, StockRecord>,
    /// Stan zamiany jednostek (klucz: id jednostki); brak wpisu = stan domyslny.
    #[serde(skip_serializing_if = "BTreeMap::is_empty")]
    pub units: BTreeMap<u64, PlayableReplaceUnit>,
    /// P6-WIRE-WAR-R7K7-C: skarbce AI (web `aiSkarbiecByOwner`), klucz: id wlasciciela AI. Gracz ludzki NIE
    /// wpisuje sie tu (jego skarbiec to `treasury`); `set_owner_treasury` to wymusza. Brak wpisu = producent
    /// nieobecny (blad przy uzyciu w handlu/danince), NIE zero.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub ai_treasury_by_owner: BTreeMap<u64, f64>,
    /// P6-WIRE-WAR-R7K7-C: pule Pracy wlascicieli (web `ownerPracaPool`), klucz: id wlasciciela (takze
    /// gracza). Brak wpisu = producent nieobecny (blad przy uzyciu), NIE zero.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub praca_pool_by_owner: BTreeMap<u64, f64>,
    /// R-CLAUDE-TURA-AI-D-A-20261221: pula Nauki AI (web `aiNaukaPoolByOwner`, `main.ts:10304`), klucz: id
    /// wlasciciela AI. Brak wpisu = 0 (web `?? 0`). Zasila ja faza AI (`ai_turn_research`).
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub ai_science_pool_by_owner: BTreeMap<u64, f64>,
    /// `R-CLAUDE-D6-BADANIA-GRACZA-20261224`: research state of each human seat (pool, current tech, target, queue);
    /// the researched set stays in `stores.researched_techs_by_owner`. Empty entries are not stored.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub human_research_by_owner: BTreeMap<u64, super::player_research::HumanResearchState>,
    /// R-CLAUDE-TURA-AI-D-A-20261221: Manpower miast (web `City.manpower`), klucz: id miasta. Brak wpisu =
    /// web `manpower === undefined` = pelny limit (`city_manpower_current`). Zmienia sie tylko przy zakupie
    /// jednostki (`ai_turn_purchase`).
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub manpower_by_city: BTreeMap<u64, f64>,
    /// D6-104: economy values of a web `City` (growth fraction, rations, wealth) that `PlayableCity` does not keep.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub city_growth_by_city: BTreeMap<u64, super::turn_economy_loop::session::PlayableCityGrowth>,
    /// D6-104: web `empireFoodStates`, keyed by owner id.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub empire_food_by_owner: BTreeMap<u64, super::turn_economy_loop::session::PlayableEmpireFood>,
    /// D6-105: web `ownerDefaultPodzialHandlu` (empire Handel split), keyed by owner id. No entry =
    /// the defaults from `init_owner_default_podzial_handlu` / `ai_seed_podzial_handlu` (saves made before the change).
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub owner_default_podzial_handlu:
        BTreeMap<u64, super::turn_economy_loop::session::PlayablePodzialHandlu>,
    /// D6-105: local Handel split of cities (web `City.podzialHandluOverride` / `City.podzialHandlu`), keyed by
    /// city id. No entry = city without override.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub city_podzial_handlu:
        BTreeMap<u64, super::turn_economy_loop::session::PlayableCityPodzialHandlu>,
}

impl PlayableReplaceEconomy {
    pub fn is_default(&self) -> bool {
        *self == Self::default()
    }
}

/// R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223: mapa `id budynku -> zbankowana Praca` (web `postepBudynkowUsuniete`)
/// jako pole stanu. `Eq` jak w `PlayableCityProduction` (wartosci Pracy sa zawsze skonczone: `dequeue` zapisuje
/// tylko skonczone dodatnie postepy).
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
#[serde(transparent)]
pub struct PlayableBankedBuildingProgress(pub BTreeMap<String, f64>);

impl Eq for PlayableBankedBuildingProgress {}

/// `Eq` jest wymagany przez `PlayableState` (bridge.rs derywuje `Eq` nad `EngineState`).
/// Ekonomia przyjmuje tylko skonczone liczby: ustawiaja ja `set_*` (odrzucaja NaN/Inf),
/// JSON ich nie niesie, a adapter odejmuje tylko skonczone kwoty, wiec `==` jest zwrotne.
impl Eq for PlayableReplaceEconomy {}

fn is_zero_f64(value: &f64) -> bool {
    *value == 0.0
}

/// Pole postepu pomijane w zapisie, gdy brak (`None`) albo zerowe (liczone jak brak w web).
fn is_zero_opt_f64(value: &Option<f64>) -> bool {
    value.is_none_or(|v| v == 0.0)
}

/// Etykieta trudnosci stanu (`StartGameParams.difficulty`, domyslnie "Normalny") -> `Difficulty`.
/// Mapa 1:1 z web `main.ts:44372-44374` (`'Łatwy': 'easy'`, `'Normalny': 'normal'`, `'Trudny': 'hard'`)
/// oraz klucze `_menuDifficulty` (`easy` / `normal` / `hard`). Nieznana etykieta = blad.
pub(crate) fn replace_difficulty_of(label: &str) -> Result<Difficulty, PlayableError> {
    match label {
        "Normalny" | "normal" => Ok(Difficulty::Normal),
        "Łatwy" | "easy" => Ok(Difficulty::Easy),
        "Trudny" | "hard" => Ok(Difficulty::Hard),
        other => Err(PlayableError::ReplaceDifficultyUnknown(other.to_owned())),
    }
}

/// Typ startowy jednostki (units.json) dla `PlayableUnitKind`.
pub(crate) const fn base_type_id(kind: PlayableUnitKind) -> &'static str {
    match kind {
        PlayableUnitKind::Warrior => "Wojownik",
    }
}

/// The state DTO sent to the Tauri frontend after every command.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayableState {
    pub state_version: u16,
    pub session_id: String,
    pub params: StartGameParams,
    pub map: PlayableMap,
    pub players: Vec<PlayablePlayer>,
    pub cities: Vec<PlayableCity>,
    pub units: Vec<PlayableUnit>,
    pub selected_unit_id: Option<u64>,
    pub turn: u32,
    pub phase: TurnPhase,
    pub last_advanced_phases: Vec<TurnPhase>,
    pub status: String,
    /// P6-WIRE-WAR-STATE (D1=B): stan wojny tury; pusty => pole pomijane w DTO i zapisie.
    #[serde(default, skip_serializing_if = "WarTurnState::is_default")]
    pub war: WarTurnState,
    /// P6-WIRE-WAR-STORES (W8 r6 klocek 3): magazyny budynkow, badan i religii miast; pusty => pole
    /// pomijane w DTO i zapisie (zapis sprzed zmiany ladowany przez `#[serde(default)]`).
    #[serde(default, skip_serializing_if = "PlayableStores::is_default")]
    pub stores: PlayableStores,
    /// P6-UNIT-REPLACE-L3 etap 2: ekonomia zamiany jednostek; pusta => pole pomijane.
    #[serde(default, skip_serializing_if = "PlayableReplaceEconomy::is_default")]
    pub economy: PlayableReplaceEconomy,
    /// P6-STAN-ULEPSZENIA: forty i posterunki (wezly zakladajace terytorium i wspolna granice); pusta => pole
    /// pomijane w DTO i zapisie (zapis sprzed zmiany laduje sie przez `#[serde(default)]`).
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub forts: Vec<PlayableFort>,
    /// P6-ZWYCIESTWO-WIRING: flaga `graczKiedysMialMiasto` (pin main.ts:43472, per-owner set
    /// `playerEverOwnedCityByOwner` dla fotela 1). Pin NIE zapisuje tej flagi (gra/src/game/save.ts nie
    /// zawiera nazwy pola), wiec `#[serde(skip)]` jest zgodne z pinem i nie zmienia JSON (golden).
    /// Po wczytaniu flaga = `false`, a efektywna wartosc przy ocenie = `flaga || gracz ma miasto`,
    /// co odpowiada odtworzeniu ze miast z pinu (main.ts:46368-46370).
    #[serde(skip)]
    pub gracz_kiedys_mial_miasto: bool,
    /// R-RUSTPORT-P4-364-AWAITING-SEAT-R1 (D-AS-1): web `playerEverOwnedCityByOwner` (pin
    /// `main.ts:3042`, `Set<number>` per fotel) dla wlascicieli INNYCH niz fotel glowny
    /// `HUMAN_PLAYER_ID` (web `HUMAN_OWNER_PRIMARY`). Wpis fotela glownego to
    /// [`Self::gracz_kiedys_mial_miasto`] (pin czyta go jako `playerEverOwnedCityByOwner.has(
    /// HUMAN_OWNER_PRIMARY)`, `main.ts:34022`, `:43472`), wiec jeden fakt nie ma dwoch zrodel (D-AS-2,
    /// raport `01-operator-r1.md`). Odczyt i zapis wylacznie przez [`Self::ever_owned_city`] /
    /// [`Self::record_ever_owned_city`]; pelny zbior pinu: [`Self::player_ever_owned_city_by_owner`].
    /// Pin NIE zapisuje zbioru (odtwarza go przy wczytaniu ze miast, `main.ts:46368-46370`), wiec pole nie
    /// jest serializowane (`skip_serializing`: JSON stanu i zapisu bez zmian), a `default` laduje zapisy i
    /// stany sprzed zmiany.
    #[serde(default, skip_serializing)]
    pub player_ever_owned_city: BTreeSet<PlayerId>,
    /// P6-ZWYCIESTWO-WIRING: wynik konca gry (pin `gameOver`). `#[serde(skip)]`: pin nie zapisuje
    /// `gameOver` i resetuje go do `false` przy wczytaniu (main.ts:47333), wiec po wczytaniu gra trwa.
    #[serde(skip)]
    pub koniec_gry: Option<VictoryResult>,
    /// D3-75 KONIEC-GRY-DTO: end-of-game screen data (turn, Power share, era, civilization) saved together with
    /// `koniec_gry` in the Victory phase. `#[serde(skip)]` like `koniec_gry`; cleared the same way.
    #[serde(skip)]
    pub koniec_gry_stats: Option<super::game_end_view::GameEndStats>,
    /// R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224: field battle waiting for resolution (web pre-battle window,
    /// `openPlayerMapUnitAttackCore`, `main.ts:33404-33560`). Set by a march segment with attack
    /// ([`crate::domain::field_battle::open_field_battle`]). The web does not save the pre-battle window, so the field
    /// is skipped in the save ([`PlayableGame::save_snapshot`]) and in the JSON when empty.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub field_battle: Option<crate::domain::field_battle::PlayableFieldBattle>,
    /// R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224 (DEC-5): counter of resolved field battles; the battle seed
    /// (`seeded_rng`) depends on it, so it is in the state and in the save. Zero = field omitted from the JSON.
    #[serde(
        default,
        skip_serializing_if = "crate::domain::field_battle::field_battles_resolved_is_zero"
    )]
    pub field_battles_resolved: u32,
    /// P4-1J: plany marszu, web `plannedMarches` (`main.ts:31004`, `Map<unitId, PlannedMarchDest>`).
    /// Kolejnosc wektora = kolejnosc web `Map` (iterowana np. `main.ts:31063`, `:31324`); jeden wpis na
    /// jednostke. Zapis/odczyt: `save_load` (`SavedPlannedMarch`, web `plannedMarchesToSave` /
    /// `plannedMarchesFromSave`). Pusty => pole pomijane w DTO i zapisie.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub planned_marches: Vec<PlayablePlannedMarch>,
    /// P4-1J: web `marchAttackTargets` (`main.ts:31016`, jednostka -> wroga jednostka). Web go NIE
    /// zapisuje: po wczytaniu odbudowuje z `attackUnitId` planow (`main.ts:46279`, `:46284-46286`).
    /// Czytany tylko po kluczu (`main.ts:25782`, `:25795`), wiec kolejnosc mapy nie ma znaczenia.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub march_attack_targets: BTreeMap<UnitId, UnitId>,
    /// P4-1J: web `marchStopNotified` (`main.ts:31007`): ostatni powiadomiony powod zatrzymania
    /// marszu. Web go NIE zapisuje i czysci przy wczytaniu (`main.ts:46273`).
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub march_stop_notified: BTreeMap<UnitId, PlayableMarchStopReason>,
    /// P4-1J: web `marchStopDetail` (`main.ts:31009`): etykieta wstrzymania trasy dla panelu
    /// jednostki (`main.ts:25737`). Web jej NIE zapisuje i czysci przy wczytaniu (`main.ts:46274`).
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub march_stop_detail: BTreeMap<UnitId, String>,
    /// P4-1H Q4: web `movedByPlayerThisTurn` (`main.ts:31010-31014`, `Set<string>`): jednostki gracza,
    /// ktore w biezacej turze dostaly rozkaz ruchu (`markPlayerMovedUnit`, `main.ts:31026-31028`,
    /// wolane z `planMarchTo` `:31284`). Czyszczone przy odnowieniu ruchu na starcie tury
    /// (`main.ts:38144`), przy nowej grze (`:45066`) i przy wczytaniu (`:46280`). Web go NIE zapisuje
    /// (brak w `save.ts`); pusty => pole pomijane w DTO, wiec stan bez pola jest bajt w bajt jak dawniej.
    /// Web czyta tylko `has` / `add` / `clear` / `size`, wiec kolejnosc zbioru nie ma znaczenia.
    #[serde(default, skip_serializing_if = "BTreeSet::is_empty")]
    pub moved_by_player_this_turn: BTreeSet<UnitId>,
    /// P4-1F3: web `City.oblegane` (`game/cities.ts:858` @ `07d2fbd72`, `boolean?`): miasta oblegane.
    /// Trzymane obok `PlayableCity` (nie w niej), jak `PlayableReplaceUnit`, zeby nie lamac literalow
    /// tej struktury. Brak id = `oblegane` falsy (web `undefined`/`false`). Czyta je producent
    /// `overlays_view::siege_views` (web `refreshSiegeMarkers`, `main.ts:17492-17530`). Pusty => pole
    /// pomijane w DTO i zapisie (stan sprzed zmiany bajt w bajt).
    #[serde(default, skip_serializing_if = "BTreeSet::is_empty")]
    pub oblegane: BTreeSet<CityId>,
    /// #354 (D-ZMA-3): web `City.capturedFromOwnerId` (`game/cities.ts`, zapis w `applyCapturePopulationLoss`
    /// `cities.ts:1235-1260` przy KAZDYM zdobyciu): poprzedni wlasciciel zdobytego miasta. Czyta go ta sama funkcja
    /// (odzyskanie miasta = brak straty ludnosci). Trzymane obok `PlayableCity` (jak `oblegane`), zeby nie lamac
    /// literalow tej struktury. Brak id = web `undefined`. Pusty => pole pomijane w DTO i zapisie.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub captured_from_owner_by_city: BTreeMap<CityId, PlayerId>,
    /// Web `City.foundedBy` (`game/cities.ts`): the civilization that founded the city, kept across captures.
    /// Written when a city is founded and stamped on capture (web `stampCityFounderOnCapture`). A missing entry
    /// with a capture record means "founder unknown" (web `foundedByOwner === false`); a missing entry without
    /// one means the current owner founded it. Side map like `captured_from_owner_by_city`; old saves load empty.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub founded_by_city: BTreeMap<CityId, PlayerId>,
    /// #354 część B: pola miasta pisane przez web `applyPostCaptureLawOnCapture` (`post-capture-law.ts:62-82`,
    /// wołane z P9 `post-battle-map.ts:573`): `postCaptureLawTurnsRemaining`, `wasRebellionReconquest`. Brak wpisu =
    /// pola nieobecne (web `undefined`). Pusty => pole pomijane w DTO i zapisie.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub post_capture_law_by_city:
        BTreeMap<CityId, crate::domain::city_capture_apply::PlayablePostCaptureLaw>,
    /// #354 część B: web `civChronicleByOwner` (`main.ts:2268`, `ChronicleMap`), klucz = id właściciela w stanie
    /// (gracz = 1, D-ZMA-5). Pisane przez `noteCityCapture` (`main.ts:36047`). Pusty => pole pomijane.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub civ_chronicle_by_owner:
        BTreeMap<u64, crate::domain::city_capture_apply::PlayableCivChronicle>,
    /// #354 część B: web `cityProd` (`main.ts:3448`, `Map<cityId, CityProduction>`). Brak wpisu = web
    /// `cityProd.get(id)` undefined. Przy zdobyciu przepisywane wg `main.ts:36134-36184`. Pusty => pole pomijane.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub city_prod_by_city:
        BTreeMap<CityId, crate::domain::city_capture_apply::PlayableCityProduction>,
    /// R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223: web `city.postepBudynkowUsuniete` (`game/cities.ts`) dla miast
    /// gracza: klucz = id miasta, wartosc = mapa id budynku -> zbankowana Praca (`bankRemovedBuildingProgress`).
    /// Brak wpisu = web `{}`. Pusta mapa nie jest zapisywana, wiec stan bez usuniec nie zmienia zapisu.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub postep_budynkow_usuniete_by_city: BTreeMap<CityId, PlayableBankedBuildingProgress>,
    /// #354 część B (obrona r1, Z1): web `warEventLog` (`main.ts`, karty panelu WYDARZENIA) oraz
    /// `cityCaptureEventDetails` / `civElimEventDetails` pisane przez `recordCityCaptureEvent` (`main.ts:10650`,
    /// wołane z `applyCityCaptureToMap` `:36249` i z `runCapitalCapturePlunder`) i `recordCivElimEvent` (`:10583`).
    /// Logika zapisu: [`crate::domain::siege_capture_events::CaptureEventStore`]. Pusty => pole pomijane.
    #[serde(
        default,
        skip_serializing_if = "crate::domain::city_capture_apply::PlayableCaptureEvents::is_default"
    )]
    pub capture_events: crate::domain::city_capture_apply::PlayableCaptureEvents,
    /// P4-1F3: web `City.siegeMachines.ready` (`game/cities.ts:884`, `game/siegeMachines.ts:6-26`):
    /// gotowe machiny miasta w kolejnosci tablicy. Brak wpisu = web `city.siegeMachines?.ready ?? []`
    /// (`render/siegeCampSync.ts:7-12`). Kolejka i postep budowy (`queue`, `buildProgress`) nie naleza
    /// do tego tematu. Pusty => pole pomijane w DTO i zapisie.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub siege_machines_ready: BTreeMap<CityId, Vec<PlayableSiegeMachineKind>>,
    /// Web `city.militiaRegenAtTurn` (`cities.ts:882`): the turn from which the city militia defends again.
    /// Set when the whole militia has fallen in an assault. Empty => the field is skipped in the DTO and the save.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub militia_regen_at_turn: BTreeMap<CityId, u32>,
    /// P4-1F3: web `placedWorldWonders` (`main.ts:4025`, `PlacedWonder[]` bez `ruin`), kolejnosc
    /// tablicy. `ruin` liczy producent `overlays_view::wonder_views` (web `placedWonderSnapshot`,
    /// `main.ts:4205-4210`). Pusty => pole pomijane w DTO i zapisie.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub placed_world_wonders: Vec<PlayablePlacedWonder>,
    /// R-RUSTPORT-P6-KAPITULACJA-Q1: pola web `City` czytane/pisane przez tick oblężenia i `resolveSiegeSurrender`
    /// (`oblegajacyOwnerId`, `siegeCapitulationPending`, `siegeStarveStartMaxHp`, `magazynZywnosci`; pin
    /// `main.ts:17634-17893`, `:38808-38870`). Brak wpisu = wszystkie pola nieobecne (web `undefined`). Pusty => pole
    /// pomijane w DTO i zapisie (stan sprzed zmiany bajt w bajt).
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub siege_city: BTreeMap<CityId, crate::domain::siege_surrender::PlayableCitySiege>,
    /// R-RUSTPORT-P6-KAPITULACJA-Q1: web `RuntimeUnit.oblegaCityId` (jednostka oblegająca miasto; czyta go
    /// `planSurrenderEntry`, `siege-enter-city.ts:62`, kasuje `endMapSiege`, `main.ts:17890-17892`). Pusty => pole
    /// pomijane.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub oblega_city_by_unit: BTreeMap<UnitId, CityId>,
    /// R-CLAUDE-SESJA-AI-A-20261220: plan startu sesji z kreatora (web `applyClusterStartPlan`,
    /// `main.ts:10842-11001`): heks pierwszego miasta gracza, rejestr AI (id w przestrzeni portu: AI od 2),
    /// kolejki miast do spawnu po zalozeniu pierwszego miasta. `None` = sesja bez planu (fixture testowy,
    /// zapis sprzed zmiany) - pole pomijane w DTO i zapisie, wiec stan bez pola jest bajt w bajt jak dawniej.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub start_plan: Option<PlayableStartPlan>,
    /// R-CLAUDE-PM-DISPLAYNAME-A-20261221: derived display labels of the non-human owners (web `ownerDiploLabel`,
    /// `main.ts:10500-10538`; city-state = `"<city> · <civilization> · miasto-państwo"`), see
    /// `playable_owner_labels.rs`. Refreshed on session start, load and first-city founding. Empty => omitted
    /// in the DTO and the save; a save without the field gets it computed on load (migration).
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub owner_labels: Vec<super::playable_owner_labels::PlayableOwnerLabel>,
}

/// Wpis rejestru AI planu startu (web `aiOwnerCivMap` + `ownerDisplayName`, `main.ts:10936-10943`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayableAiOwner {
    pub owner_id: PlayerId,
    /// Typ cywilizacji wlasciciela (`ikonaId`, web `aiOwnerCivMap`).
    pub civ_id: String,
    /// Etykieta wyswietlana (web `ownerDisplayName`).
    pub display_name: String,
}

/// Miasto AI/miasto-panstwo do zalozenia po pierwszym miescie gracza (web `pendingForeignSpawnCities`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayableSpawnCity {
    pub owner_id: PlayerId,
    pub position: PositionDto,
    pub name: String,
}

/// Grupa obcego typu klastra (web `foreignTypeClusters`); `owner_ids[i]` stoi na `positions[i]`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayableForeignCluster {
    pub typ: String,
    pub owner_ids: Vec<PlayerId>,
    pub positions: Vec<PositionDto>,
}

/// Plan startu sesji (web `ClusterStartPlan` bez `placement` i bez pol drugiego fotela hot-seat, ktorych
/// port nie obsluguje). Wszystkie id wlascicieli w przestrzeni portu (czlowiek = 1, AI od 2).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayableStartPlan {
    /// Web `playerStartHex`: heks, na ktorym gracz zaklada pierwsze miasto.
    pub player_start_hex: PositionDto,
    /// Web `playerStartCityName`.
    pub player_start_city_name: String,
    /// Rejestr AI w kolejnosci wstawiania (web `aiOwnerCivMap`/`ownerDisplayName`).
    pub ai_owners: Vec<PlayableAiOwner>,
    /// Web `spawnCities`/`pendingForeignSpawnCities`: miasta obcych klastrow do zalozenia.
    pub spawn_cities: Vec<PlayableSpawnCity>,
    /// Web `foreignTypeClusters`.
    pub foreign_type_clusters: Vec<PlayableForeignCluster>,
    /// Web `simplifiedDiplomacyOwners` (miasta-panstwa tego samego typu).
    pub simplified_diplomacy_owners: Vec<PlayerId>,
    /// Web `foreignTypeOwners`.
    pub foreign_type_owners: Vec<PlayerId>,
    /// Web `typCityCopyOwners` (miasta-kopie, profil `kopia_typu_obronna`).
    pub typ_city_copy_owners: Vec<PlayerId>,
    /// Web `clusterCapitalOwnerIds`.
    pub cluster_capital_owner_ids: Vec<PlayerId>,
    /// Web `pendingSameTypeRivalCount` / `pendingSameTypeRivalHexes` / `pendingSameTypeRivalOwnerIds`:
    /// miasta-panstwa gracza, spawnowane po zalozeniu jego pierwszego miasta.
    pub pending_same_type_rivals: u32,
    pub pending_same_type_rival_hexes: Vec<PositionDto>,
    pub pending_same_type_rival_owner_ids: Vec<PlayerId>,
    /// R-CLAUDE-SESJA-MAPA-A-20261222: generator the session map came from
    /// (`playable_map_gen::SESSION_MAP_GENERATOR_*`). Saves made before the switch lack the field and
    /// load as `0` (legacy core), so founding the first city regenerates the map they were started on.
    #[serde(default)]
    pub map_generator: u8,
    /// Deviation from the web (owner decision 2026-12-23): requested civilisations that have no capital
    /// on the map, counted when the first city is founded; absent in the JSON while 0 (also before that).
    #[serde(default, skip_serializing_if = "is_zero_u32")]
    pub unplaced_civilizations: u32,
}

fn position_of_hex(hex: super::hex::HexCoord) -> PositionDto {
    PositionDto::new(
        u16::try_from(hex.q).unwrap_or_default(),
        u16::try_from(hex.r).unwrap_or_default(),
    )
}

impl PlayableStartPlan {
    /// Plan startu sesji z wyniku `buildClusterStartPlan` (id juz w przestrzeni portu). Bez wyniku
    /// (generator klastrow nie dal planu) plan ma tylko heks startu gracza i pusty rejestr AI.
    pub fn from_cluster_plan(
        fallback_start: PositionDto,
        plan: Option<&super::start_position::ClusterStartPlan>,
    ) -> Self {
        let Some(plan) = plan else {
            return Self {
                player_start_hex: fallback_start,
                player_start_city_name: String::new(),
                ai_owners: Vec::new(),
                spawn_cities: Vec::new(),
                foreign_type_clusters: Vec::new(),
                simplified_diplomacy_owners: Vec::new(),
                foreign_type_owners: Vec::new(),
                typ_city_copy_owners: Vec::new(),
                cluster_capital_owner_ids: Vec::new(),
                pending_same_type_rivals: 0,
                pending_same_type_rival_hexes: Vec::new(),
                pending_same_type_rival_owner_ids: Vec::new(),
                map_generator: super::playable_map_gen::SESSION_MAP_GENERATOR_CURRENT,
                unplaced_civilizations: 0,
            };
        };
        let ai_owners = plan
            .ai_owner_civ_map
            .iter()
            .map(|(owner_id, civ_id)| PlayableAiOwner {
                owner_id: *owner_id,
                civ_id: civ_id.clone(),
                display_name: plan
                    .owner_display_name
                    .iter()
                    .find(|(id, _)| id == owner_id)
                    .map(|(_, label)| label.clone())
                    .unwrap_or_default(),
            })
            .collect();
        Self {
            player_start_hex: position_of_hex(plan.player_start_hex),
            player_start_city_name: plan.player_start_city_name.clone(),
            ai_owners,
            spawn_cities: plan
                .spawn_cities
                .iter()
                .map(|(hex, owner_id, name)| PlayableSpawnCity {
                    owner_id: *owner_id,
                    position: position_of_hex(*hex),
                    name: name.clone(),
                })
                .collect(),
            foreign_type_clusters: plan
                .foreign_type_clusters
                .iter()
                .map(|group| PlayableForeignCluster {
                    typ: group.typ.clone(),
                    owner_ids: group.owner_ids.clone(),
                    positions: group
                        .positions
                        .iter()
                        .copied()
                        .map(position_of_hex)
                        .collect(),
                })
                .collect(),
            simplified_diplomacy_owners: plan.simplified_diplomacy_owners.clone(),
            foreign_type_owners: plan.foreign_type_owners.clone(),
            typ_city_copy_owners: plan.typ_city_copy_owners.clone(),
            cluster_capital_owner_ids: plan.cluster_capital_owner_ids.clone(),
            pending_same_type_rivals: plan.pending_same_type_rivals,
            pending_same_type_rival_hexes: plan
                .pending_same_type_rival_hexes
                .iter()
                .copied()
                .map(position_of_hex)
                .collect(),
            pending_same_type_rival_owner_ids: plan.pending_same_type_rival_owner_ids.clone(),
            map_generator: super::playable_map_gen::SESSION_MAP_GENERATOR_CURRENT,
            unplaced_civilizations: 0,
        }
    }
}

/// P4-1F3: web `SiegeMachineKind` (`game/siegeMachines.ts:6`); forma serde = napisy weba.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum PlayableSiegeMachineKind {
    /// `'taran'`.
    Taran,
    /// `'wieza'`.
    Wieza,
}

/// P4-1F3: jeden postawiony cud, web `PlacedWonder` (`render/wonderRenderer.ts:12-19`) bez `ruin`
/// (web nie trzyma `ruin` w `placedWorldWonders`; dopisuje go `placedWonderSnapshot`). Nazwy pol = web
/// (`wonderId`, `q`, `r`, `ownerId`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayablePlacedWonder {
    pub wonder_id: String,
    pub q: i32,
    pub r: i32,
    pub owner_id: PlayerId,
}

/// P4-1J: jeden plan marszu, web `PlannedMarchDest` (`planned-march.ts:16-23`) z kluczem mapy
/// `plannedMarches` jako `unit_id`. Wspolrzedne jak `PlayableFort` (`q` = `position.x`, `r` =
/// `position.y`). `general_target_id` (web `generalTargetId`, `planned-march.ts:22`) zapisuje i
/// odczytuje ten sam pin; kontrakt `P4-1-RENDER-DTO-CONTRACT.md` §8 go nie wymienia (DTO widoku).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayablePlannedMarch {
    pub unit_id: UnitId,
    pub dest_q: i32,
    pub dest_r: i32,
    /// Web `attackUnitId`: marsz, a po dotarciu atak na te jednostke (`main.ts:29572`).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub attack_unit_id: Option<UnitId>,
    /// Web `generalTargetId` (`planned-march.ts:22`): id zywego generala, za ktorym podaza marsz.
    /// `None` = brak pola; pusty napis nie wchodzi tu (filtrowany przy odczycie, jak w webie).
    /// Przeliczanie celu na pozycje generala (`syncGeneralMarchTargets`) nie nalezy do tej warstwy.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub general_target_id: Option<String>,
}

/// P4-1J: web `MarchStopReason` (`planned-march.ts:35`); forma serde = napisy weba.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PlayableMarchStopReason {
    Obstacle,
    NoPath,
    NoMovement,
    BlockedCity,
    Fog,
}

/// P6-WIRE-WAR-STORES: minimalne magazyny stanu potrzebne producentom `infra` / `tech` / `religia`
/// skladnikow mocy. Klucze to surowe id (`CityId` / `PlayerId` jako `u64`). `PlayableState` NIE symuluje
/// ekonomii ani badan, wiec magazyny zmieniaja sie wylacznie przez zapis / budowe stanu (znana luka):
/// PUSTY magazyn to REALNY stan pusty (miasto bez budynkow, wlasciciel bez zbadanych technologii), nie
/// brak danych. Dane juz wyprowadzalne ze stanu NIE sa duplikowane: religia panstwowa wlasciciela to
/// religia jego cywilizacji (web `ownerReligionForOwnerId`, main.ts:5535), liczona z `players`.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayableStores {
    /// Web `cityBuilt` (id miasta -> `blt`, lista id budynkow; `blt.length` zasila `infra`).
    #[serde(default)]
    pub buildings_by_city: BTreeMap<u64, Vec<String>>,
    /// Web `ownerResearchedTechs(owner)` (czlowiek) / `aiResearchDone.get(owner)` (AI): zbior zbadanych technologii.
    #[serde(default)]
    pub researched_techs_by_owner: BTreeMap<u64, BTreeSet<String>>,
    /// Web `cityRelig` (id miasta -> religia -> wyznawcy). Brak wpisu = web `cityRelig.get` undefined:
    /// stan miasta wyprowadza `resolveCityReligionState` (religia cywilizacji wlasciciela x populacja).
    #[serde(default)]
    pub religion_by_city: BTreeMap<u64, BTreeMap<String, u32>>,
    /// Web `aiBadanaByOwner` (main.ts:34917): technologia wybrana do badania przez AI (R-CLAUDE-TURA-AI-C).
    /// Brak puli Nauki w stanie - AI wybiera, ale nie konczy badania (zob. `ai_turn_research.rs`).
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub ai_research_current_by_owner: BTreeMap<u64, String>,
    /// Hysteresis of the AI home war (web module memory in `ai-war-home-defense.ts`, per owner), written by the
    /// AI phase. The web does not save it; the port keeps it here so that loading a save does not change the
    /// next AI decision (R-CLAUDE-TURA-AI-D-B2, see `ai_home_war`).
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub ai_home_war_memory_by_owner: BTreeMap<u64, HomeWarMemory>,
}

impl PlayableStores {
    pub fn is_default(&self) -> bool {
        *self == Self::default()
    }
}

impl PlayableState {
    /// P6-ZWYCIESTWO-WIRING: odtworzenie flagi `graczKiedysMialMiasto` ze miast po wczytaniu zapisu
    /// (pin main.ts:46368-46370: `playerEverOwnedCityByOwner` = fotele z miastem). Wywolywac po
    /// deserializacji, PRZED pierwsza tura; bez tego flaga po wczytaniu = false (pole nie jest w zapisie).
    /// R-RUSTPORT-P4-SAVE-LOAD-BRIDGE-Q1 (U1): wolana z produkcyjnej sciezki wczytania
    /// [`PlayableGame::from_save_snapshot`]; test `wczytany_zapis_odtwarza_flage_ze_miast_przed_utrata` opisuje kontrakt.
    pub fn odtworz_flage_zwyciestwa_ze_miast(&mut self) {
        self.gracz_kiedys_mial_miasto = self.gracz_kiedys_mial_miasto
            || self
                .cities
                .iter()
                .any(|city| city.owner_id == HUMAN_PLAYER_ID);
        // R-RUSTPORT-P4-364-AWAITING-SEAT-R1: pozostale fotele ludzkie z zapisu (pin `saved.humanOwnerIds`,
        // `main.ts:46369-46370`).
        let seats: Vec<PlayerId> = self
            .players
            .iter()
            .filter(|p| p.is_human && p.id != HUMAN_PLAYER_ID)
            .map(|p| p.id)
            .collect();
        for seat in seats {
            if self.cities.iter().any(|city| city.owner_id == seat) {
                self.record_ever_owned_city(seat);
            }
        }
    }

    /// R-RUSTPORT-P4-364-AWAITING-SEAT-R1: web `playerEverOwnedCityByOwner.has(owner)` (`main.ts:12883`).
    /// Fotel glowny czyta [`Self::gracz_kiedys_mial_miasto`], pozostali wlasciciele
    /// [`Self::player_ever_owned_city`] (D-AS-2).
    #[must_use]
    pub fn ever_owned_city(&self, owner: PlayerId) -> bool {
        if owner == HUMAN_PLAYER_ID {
            self.gracz_kiedys_mial_miasto
        } else {
            self.player_ever_owned_city.contains(&owner)
        }
    }

    /// R-RUSTPORT-P4-364-AWAITING-SEAT-R1: web `playerEverOwnedCityByOwner.add(owner)` (miejsca zapisu
    /// pinu: zalozenie `main.ts:16508`, kapitulacja `:17816`, zdobycie `:36218`, nowa gra `:45646`).
    pub fn record_ever_owned_city(&mut self, owner: PlayerId) {
        if owner == HUMAN_PLAYER_ID {
            self.gracz_kiedys_mial_miasto = true;
        } else {
            self.player_ever_owned_city.insert(owner);
        }
    }

    /// Drops the side records of a unit that leaves `units`. On the web `hp` and `oblegaCityId` are fields of the
    /// unit object and die with it; here they are side maps keyed by id, and ids are reused (highest + 1), so a
    /// later unit would inherit them. Call it wherever a unit dies or is removed.
    pub(crate) fn drop_unit_records(&mut self, unit_id: u64) {
        self.economy.units.remove(&unit_id);
        self.oblega_city_by_unit.remove(&UnitId::new(unit_id));
    }

    /// Web `enforceNoForestUnderCities` (`main.ts:16193`), called after a load (`:16210`) and at the turn
    /// boundary (`:38173`).
    pub(crate) fn clear_forest_under_cities(&mut self) {
        for city in &self.cities {
            self.map.clear_forest_under_city(city.position);
        }
    }

    /// Web `foundCity` (`cities.ts`): a new city records its founder (`foundedBy`).
    pub fn record_city_founder(&mut self, city: CityId, owner: PlayerId) {
        self.founded_by_city.insert(city, owner);
    }

    /// Web `city.foundedBy` / `city.foundedByOwner` of a session city, in the form the capture and
    /// home-war rules read: `(founded_by, founded_by_owner)`. A capture record without a founder is web
    /// `foundedByOwner === false` (founder unknown).
    #[must_use]
    pub fn city_founder_fields(&self, city: CityId) -> (Option<PlayerId>, Option<bool>) {
        let founder = self.founded_by_city.get(&city).copied();
        let by_owner = (founder.is_none() && self.captured_from_owner_by_city.contains_key(&city))
            .then_some(false);
        (founder, by_owner)
    }

    /// R-RUSTPORT-P4-364-AWAITING-SEAT-R1: caly zbior pinu `playerEverOwnedCityByOwner` (fotel glowny z
    /// flagi + pozostali), np. jako argument `dto_bridge::*` (D-BR-1).
    #[must_use]
    pub fn player_ever_owned_city_by_owner(&self) -> BTreeSet<PlayerId> {
        let mut all = self.player_ever_owned_city.clone();
        if self.gracz_kiedys_mial_miasto {
            all.insert(HUMAN_PLAYER_ID);
        }
        all
    }

    /// R-CLAUDE-SESJA-AI-C-A-20261221 (D1/D2): rejestr AI planu startu -> `players`. Web nie ma rekordow
    /// graczy AI (rejestry per ownerId: `aiOwnerCivMap`, `ownerDisplayName`, `main.ts:10936-10943`), a silnik
    /// portu wymaga wpisu w `players` dla kazdego wlasciciela (`UnknownOwner`, `turn_war_inputs.rs:519-545`,
    /// `city_view.rs:280-289`). Idempotentne: dopisuje brakujacych (kolejnosc planu), aktualizuje nazwe i
    /// cywilizacje wpisow nie-ludzkich, nie rusza czlowieka. Zrodlem prawdy silnika jest `players`;
    /// `start_plan.ai_owners` zostaje rejestrem planu dla frontu.
    pub fn sync_ai_players_from_plan(&mut self) {
        let Some(plan) = self.start_plan.as_ref() else {
            return;
        };
        for entry in &plan.ai_owners {
            match self.players.iter_mut().find(|p| p.id == entry.owner_id) {
                Some(existing) if existing.is_human => {}
                Some(existing) => {
                    existing.name.clone_from(&entry.display_name);
                    existing.civilization.clone_from(&entry.civ_id);
                }
                None => self.players.push(PlayablePlayer {
                    id: entry.owner_id,
                    name: entry.display_name.clone(),
                    civilization: entry.civ_id.clone(),
                    is_human: false,
                }),
            }
        }
        self.refresh_owner_labels();
    }

    /// R-RUSTPORT-P4-364-AWAITING-SEAT-R1: web `isAwaitingFirstPlayerCity(ownerId)` (`main.ts:12882-12884`,
    /// `first-player-city.ts:14-20`) dla DOWOLNEGO fotela: `!playerEverOwnedCityByOwner.has(ownerId)` i
    /// zadne miasto stanu nie nalezy do `ownerId`.
    #[must_use]
    pub fn is_awaiting_first_city(&self, owner: PlayerId) -> bool {
        is_awaiting_first_player_city(
            self.ever_owned_city(owner),
            self.cities
                .iter()
                .map(|city| OwnerRef::Player(city.owner_id)),
            owner,
        )
    }

    /// Adapter zdarzenia "wygrana bitwy" dla akumulatora mocy (R-RUSTPORT-P6-POWER-AKUMULATORY-WIRING-Q1).
    /// Deleguje do `WarTurnState::record_battle_win` (web main.ts:34487-34490). BRAK wolajacego w produkcji:
    /// petla walki Rust (`combat::resolve_combat`) nie ma produkcyjnego wywolania - patrz raport.
    pub fn power_record_battle_win(&mut self, winner_owner_id: i64, enemy_field_m: f64) {
        self.war.record_battle_win(winner_owner_id, enemy_field_m);
    }

    /// Adapter zdarzenia "zdobycie stolicy / obozu barbarzyncow" dla akumulatora mocy
    /// (web main.ts:35669-35675). Deleguje do `WarTurnState::record_capture_power_gain`.
    /// BRAK wolajacego w produkcji: `apply_transfer_with_effects` nie jest wolany poza testami.
    pub fn power_record_city_capture(
        &mut self,
        new_owner_id: i64,
        lost_power: f64,
        barb_captor: bool,
    ) {
        self.war
            .record_capture_power_gain(new_owner_id, lost_power, barb_captor);
    }

    /// Adapter eliminacji wlasciciela dla akumulatorow mocy (web main.ts:35399, :35410).
    /// Deleguje do `WarTurnState::clear_power_accumulators_for_owner`. BRAK wolajacego w produkcji.
    pub fn power_clear_eliminated_owner(&mut self, owner_id: i64) {
        self.war.clear_power_accumulators_for_owner(owner_id);
    }

    /// P4-1H (`R-RUSTPORT-P4-1H-CANCEL-Q2`): 1:1 z galezia `unitId !== undefined` web
    /// `clearPlannedMarch(unitId, force)` (`gra/src/main.ts:31051-31056` @ `07d2fbd72`):
    /// - `!force` i plan jednostki ma `attackUnitId` -> brak zmian (`:31052`, `return`);
    /// - w pozostalych przypadkach usuwa wpis jednostki z `plannedMarches`, `marchAttackTargets`,
    ///   `marchStopNotified`, `marchStopDetail` (`:31053-31056`); brak wpisu = `Map.delete` bez efektu.
    ///
    /// Kolejnosc pozostalych planow zachowana (web `Map.delete`). Nie zmienia `status`: web nie
    /// pokazuje tu hintu (hint „Zatrzymano” nalezy do `stopPlannedMarchForSelected`, poza zakresem).
    /// Czyszczenie trasy w rendererze (`:31071-31073`) to efekt UI, poza stanem. Walidacja jednostki
    /// (istnienie, wlasciciel) nalezy do `PlayableGame::cancel_planned_march`.
    ///
    /// Wskazowka dla przyszlych wywolan wewnatrz silnika (rozwiazanie jednostki, nowy rozkaz,
    /// `tryLaunchMarchAttack`; web `main.ts:25920/25946/26013/26060/26085` @ `07d2fbd72`): wolac TE
    /// funkcje bezposrednio, PRZED usunieciem jednostki z `units`. Komenda
    /// `PlayableGame::cancel_planned_march` zwraca `UnitNotFound` dla jednostki, ktorej juz nie ma,
    /// wiec osierocony plan nie zostalby przez nia wyczyszczony (web `Map.delete` by go usunal).
    pub fn clear_planned_march_for_unit(&mut self, unit_id: UnitId, force: bool) {
        if !force
            && self
                .planned_marches
                .iter()
                .any(|plan| plan.unit_id == unit_id && plan.attack_unit_id.is_some())
        {
            return;
        }
        self.planned_marches.retain(|plan| plan.unit_id != unit_id);
        self.march_attack_targets.remove(&unit_id);
        self.march_stop_notified.remove(&unit_id);
        self.march_stop_detail.remove(&unit_id);
    }
}

impl PlayableState {
    /// P4-1H Q4: web `markPlayerMovedUnit(unitId)` (`main.ts:31026-31028`): `movedByPlayerThisTurn.add`.
    pub fn mark_player_moved_unit(&mut self, unit_id: UnitId) {
        self.moved_by_player_this_turn.insert(unit_id);
    }

    /// P4-1H Q4: web `movedByPlayerThisTurn.has(unitId)` (`main.ts:31566`, `:31696`, `:31702`).
    pub fn is_moved_by_player_this_turn(&self, unit_id: UnitId) -> bool {
        self.moved_by_player_this_turn.contains(&unit_id)
    }

    /// P4-1H Q4: wejscia modelu ruchu weba (`RuchMapa`, `RuchJednostka`, `CityHexRef`) z tego stanu;
    /// adapter: [`super::playable_movement`].
    pub fn move_model(&self) -> PlayableMoveModel {
        PlayableMoveModel::from_state(self)
    }

    /// P4-1H Q4: web `occupiedForMove(moverOwnerId, ...exceptIds)` (`main.ts:14578-14584`) na tym
    /// stanie; adapter: [`super::playable_movement::occupied_for_move`].
    pub fn occupied_for_move(
        &self,
        mover_owner_id: PlayerId,
        except_ids: &[UnitId],
    ) -> MoveOccupancy {
        let owner = i64::try_from(mover_owner_id.get()).expect("PlayerId miesci sie w i64");
        occupied_for_move(self, owner, except_ids)
    }

    /// Empty state used only by the deterministic bridge mock.
    pub fn empty() -> Self {
        Self {
            state_version: PLAYABLE_STATE_VERSION,
            session_id: "mock".to_owned(),
            params: StartGameParams::default(),
            map: PlayableMap::empty(),
            players: Vec::new(),
            cities: Vec::new(),
            units: Vec::new(),
            selected_unit_id: None,
            turn: 1,
            phase: TurnPhase::PlayerActions,
            last_advanced_phases: Vec::new(),
            status: "Brak aktywnej sesji.".to_owned(),
            war: WarTurnState::default(),
            stores: PlayableStores::default(),
            economy: PlayableReplaceEconomy::default(),
            forts: Vec::new(),
            gracz_kiedys_mial_miasto: false,
            player_ever_owned_city: BTreeSet::new(),
            koniec_gry: None,
            koniec_gry_stats: None,
            planned_marches: Vec::new(),
            march_attack_targets: BTreeMap::new(),
            field_battle: None,
            field_battles_resolved: 0,
            march_stop_notified: BTreeMap::new(),
            march_stop_detail: BTreeMap::new(),
            moved_by_player_this_turn: BTreeSet::new(),
            oblegane: BTreeSet::new(),
            captured_from_owner_by_city: BTreeMap::new(),
            founded_by_city: BTreeMap::new(),
            post_capture_law_by_city: BTreeMap::new(),
            civ_chronicle_by_owner: BTreeMap::new(),
            city_prod_by_city: BTreeMap::new(),
            postep_budynkow_usuniete_by_city: BTreeMap::new(),
            capture_events: crate::domain::city_capture_apply::PlayableCaptureEvents::default(),
            siege_machines_ready: BTreeMap::new(),
            militia_regen_at_turn: BTreeMap::new(),
            placed_world_wonders: Vec::new(),
            siege_city: BTreeMap::new(),
            oblega_city_by_unit: BTreeMap::new(),
            start_plan: None,
            owner_labels: Vec::new(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum PlayableError {
    InvalidStartParams(String),
    /// `R-CLAUDE-D6-BADANIA-GRACZA-20261224`: refusal of a research command or a research data failure.
    HumanResearch(super::player_research::HumanResearchError),
    UnitNotFound(u64),
    UnitNotOwned(u64),
    UnitNotSelected(u64),
    /// P4-1H Q6: web `planMarchTo` `plan.fullPath.length === 0` (`main.ts:31267-31270`): hint
    /// „Marsz przerwany: brak trasy do celu”. Obejmuje cel poza mapa (`computePath`: `!map.hexes.has`
    /// -> `[]`) i cel = pozycja jednostki (`planPathTurns` -> `fullPath: []`).
    MarchNoRoute,
    /// P4-1H Q6: web `!attackTarget && !canOccupyHexForUnit(u, destQ, destR)` (`main.ts:31271-31277`).
    MarchForeignCity,
    /// P4-1H Q6: web `!attackTarget && !canJoinStackAt(units, stack, destQ, destR, armyStackLimit())`
    /// (`main.ts:31279-31282`); `limit` = `armyStackLimit()` = 500.
    MarchStackLimit {
        limit: i64,
    },
    /// R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223: miasto o tym id nie istnieje.
    ProductionCityNotFound(u64),
    /// Miasto istnieje, ale nie nalezy do gracza ludzkiego (web: `city.ownerId !== ME()`).
    ProductionCityNotOwned(u64),
    /// Pozycja jednostki nie wchodzi do kolejki Pracy (web `addItem` `jednostka` -> return; `enqueue` `kind!=='budynek'`).
    ProductionUnitNotBuildable {
        city_id: u64,
        id: String,
    },
    /// Pozycja spoza `availableProduction` miasta: brak technologii/epoki/lokalizacji/prerekwizytu, juz zbudowana,
    /// juz w kolejce albo zablokowana przez silniejszy mur (listy wylicza silnik, klient nie podaje kosztu).
    ProductionItemNotAllowed {
        city_id: u64,
        id: String,
    },
    /// Brak surowcow w puli panstwa na koszt budynku (web `canAffordBuildingStock` w `addItem`).
    ProductionInsufficientStock {
        city_id: u64,
        id: String,
    },
    /// Indeks poza kolejka miasta (web: `kolejka[index]` = `undefined`).
    ProductionQueueIndexOutOfRange {
        city_id: u64,
        index: u64,
    },
    TurnPhaseQueueIncomplete {
        expected: usize,
        actual: usize,
    },
    DuplicatePlayer(u64),
    WarTurn(String),
    /// P6-UNIT-REPLACE-L3: brak miasta gracza (pula surowcow zamiany).
    NoCityForReplace,
    /// P6-UNIT-REPLACE-L3: skarbiec/pula z wartoscia NaN lub nieskonczona (odrzucane).
    NonFiniteEconomy,
    /// P6-WIRE-WAR-R7K7-C: skarbiec gracza ludzkiego zapisuje sie w `economy.treasury`, nie w mapie AI.
    EconomyOwnerIsHuman(u64),
    /// P6-UNIT-REPLACE-L3-KOSZT: etykieta trudnosci stanu bez odpowiednika `Difficulty` (odrzucane, nie zgadywane).
    ReplaceDifficultyUnknown(String),
    /// P6-UNIT-REPLACE-L3: zamiana odrzucona przez reguly pinu (koszt, magazyn, blokada, uzycie).
    UnitReplaceRejected {
        reason: UnitReplaceFail,
        detail: Option<String>,
    },
    /// P6-ZWYCIESTWO-WIRING: koniec tury odrzucony po zakonczeniu gry (pin main.ts:37997, :38043, :43827).
    GameAlreadyOver(VictoryResult),
    /// P6-ZWYCIESTWO-WIRING: wejscie warunkow zwyciestwa (moc, epoka) nie da sie zbudowac ze stanu.
    VictoryCheck(String),
    /// R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223 (K3, r2): cap magazynu wycinki (drewno) nie do wyliczenia ze stanu
    /// (np. epoka wlasciciela bez wpisu); odrzucane, bez zgadywania zera ani braku limitu.
    ResourceCapUnknown(String),
    /// R-RUSTPORT-P6-K5LOOP-WIRING-B-Q1 (D-WIRB-2): komenda mapy w trakcie bitwy oblezniczej (pin: scena zaslania mape,
    /// `main.ts:36940-37024`); stan bez zmian.
    SiegeBattleInProgress {
        city_id: u64,
    },
    /// R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224: map command during a field battle (the pre-battle window is modal,
    /// web `showPreBattle`); stan bez zmian.
    FieldBattleInProgress {
        attacker_unit_id: u64,
        defender_unit_id: u64,
    },
    /// Resolution or cancel of the field battle without an open session.
    NoFieldBattle,
    /// Web `withPlayerWarConsent` (`main.ts:33397`, `:13266-13281`): an attack on another owner without war. The engine
    /// refuses before changing the state (declaring war is the `declare_war` command, a separate item).
    WarConsentRequired {
        defender_owner_id: u64,
    },
    /// Web `planMarchTo` (`main.ts:31248-31251`): attack target hidden by fog at order time -> the web shows a hint
    /// and returns false, so the order is rejected and no plan is created (K1, defense round 1).
    AttackTargetHidden {
        target_unit_id: u64,
    },
    /// A field battle the port does not yet reproduce (city or improvement on the battle hex): the session stays open.
    FieldBattleUnsupported(String),
    /// R-CLAUDE-SESJA-AI-B-20261220: komenda "zaloz pierwsze miasto" odrzucona (brak planu startu, miasto
    /// juz zalozone albo `canFoundCity` mowi nie - web `showHintMessage('Nie można założyć: ' + powod)`).
    FirstCityRejected(String),
    /// R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231 (D6-115, K2): refusal to found a later city of the human player (web
    /// `canFoundPlayerCityAt` / `evaluateFoundCityAffordance` / `tryFoundPlayerCityAt`). `code` = machine code
    /// (`out_of_map`, `sea`, `mountains`, `too_close`, `outside_territory`, `city_limit`,
    /// `first_city_start_reveal_denied`, `first_city_missing`, `no_start_plan`, `no_work`, `no_source_city`,
    /// `refused`); `reason` = reason text as in the web.
    FoundCityRejected {
        code: &'static str,
        reason: String,
    },
    /// R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223: odmowa budowy/cofniecia ulepszenia (web toast / bramka).
    ImprovementRejected(String),
}

impl fmt::Display for PlayableError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::InvalidStartParams(message) => {
                write!(formatter, "invalid start params: {message}")
            }
            Self::HumanResearch(error) => write!(formatter, "research: {error}"),
            Self::UnitNotFound(id) => write!(formatter, "unit {id} does not exist"),
            Self::UnitNotOwned(id) => {
                write!(formatter, "unit {id} is not owned by the human player")
            }
            Self::UnitNotSelected(id) => write!(formatter, "select unit {id} before moving it"),
            Self::MarchNoRoute => formatter.write_str(MARCH_NO_ROUTE_HINT),
            Self::MarchForeignCity => formatter.write_str(MARCH_FOREIGN_CITY_HINT),
            Self::MarchStackLimit { limit } => {
                formatter.write_str(&stack_limit_block_message(*limit))
            }
            Self::ProductionCityNotFound(id) => write!(formatter, "city {id} does not exist"),
            Self::ProductionCityNotOwned(id) => {
                write!(formatter, "city {id} is not owned by the human player")
            }
            Self::ProductionUnitNotBuildable { city_id, id } => write!(
                formatter,
                "unit {id} cannot be queued in the building queue of city {city_id}"
            ),
            Self::ProductionItemNotAllowed { city_id, id } => write!(
                formatter,
                "building {id} is not allowed in city {city_id} (not available, built or already queued)"
            ),
            Self::ProductionInsufficientStock { city_id, id } => write!(
                formatter,
                "building {id} in city {city_id} lacks stock in the state pool"
            ),
            Self::ProductionQueueIndexOutOfRange { city_id, index } => write!(
                formatter,
                "production queue index {index} is out of range in city {city_id}"
            ),
            Self::TurnPhaseQueueIncomplete { expected, actual } => write!(
                formatter,
                "turn phase queue resolved {actual} phases; expected {expected}"
            ),
            Self::DuplicatePlayer(id) => write!(formatter, "player {id} already exists"),
            Self::WarTurn(message) => write!(formatter, "war turn: {message}"),
            Self::NonFiniteEconomy => {
                formatter.write_str("economy value must be finite (no NaN or infinity)")
            }
            Self::EconomyOwnerIsHuman(id) => write!(
                formatter,
                "owner {id} is the human player; use the human treasury field instead"
            ),
            Self::NoCityForReplace => {
                formatter.write_str("unit replacement needs a city owned by the human player")
            }
            Self::ResourceCapUnknown(message) => {
                write!(formatter, "wycinka: cap magazynu nieznany: {message}")
            }
            Self::ReplaceDifficultyUnknown(label) => {
                write!(
                    formatter,
                    "unit replacement: unknown difficulty label {label:?}"
                )
            }
            Self::UnitReplaceRejected { reason, detail } => match detail {
                Some(detail) => write!(
                    formatter,
                    "unit replacement rejected: {reason:?} ({detail})"
                ),
                None => write!(formatter, "unit replacement rejected: {reason:?}"),
            },
            Self::GameAlreadyOver(result) => {
                write!(formatter, "game is over: {:?}", result.rodzaj)
            }
            Self::VictoryCheck(message) => write!(formatter, "victory check: {message}"),
            Self::SiegeBattleInProgress { city_id } => {
                write!(formatter, "siege battle in progress (city {city_id})")
            }
            Self::FirstCityRejected(reason) => {
                write!(formatter, "Nie można założyć pierwszego miasta: {reason}")
            }
            Self::FoundCityRejected { code, reason } => {
                write!(formatter, "{reason} [{code}]")
            }
            Self::FieldBattleInProgress {
                attacker_unit_id,
                defender_unit_id,
            } => write!(
                formatter,
                "field battle in progress (attacker {attacker_unit_id}, defender {defender_unit_id})"
            ),
            Self::NoFieldBattle => write!(formatter, "no field battle is pending"),
            Self::WarConsentRequired { defender_owner_id } => write!(
                formatter,
                "war consent required (defender owner {defender_owner_id})"
            ),
            Self::AttackTargetHidden { target_unit_id } => write!(
                formatter,
                "attack target {target_unit_id} is hidden by fog"
            ),
            Self::FieldBattleUnsupported(reason) => {
                write!(formatter, "field battle unsupported: {reason}")
            }
            Self::ImprovementRejected(reason) => {
                write!(formatter, "Ulepszenie odrzucone: {reason}")
            }
        }
    }
}

impl Error for PlayableError {}

/// R-RUSTPORT-P4-364-BRIDGE-LAYERS-R2 (D-364-2): stan mgly SESJI - wejscia `refreshFog`
/// (`main.ts:13475-13513`), ktorych [`PlayableState`] nie niesie (Z-FOG-1). Zyje w [`PlayableGame`],
/// NIE w `PlayableState`: nie wchodzi do DTO stanu, zapisu, snapshotu ani replay (determinizm tury
/// bez zmian). Inicjalizacja przy `CreateSession` = web nowa gra (`seedStartingFog`, `main.ts:12868-12873`).
#[derive(Debug, Clone, PartialEq)]
pub struct PlayableFogSession {
    /// Web `ME()` = `humanSeats.activeHumanOwnerId` (`main.ts:13729-13731`); bez hot-seat = fotel glowny
    /// `HUMAN_OWNER_PRIMARY` (tu `HUMAN_PLAYER_ID`).
    pub active_seat: PlayerId,
    /// Web `fogOn` (`main.ts:12801`, `seedStartingFog` `:12870`): `true`. Przelacznik F to dev-UI.
    pub fog_on: bool,
    /// Web `revealAllLand` (`main.ts:12803`, `:12871`): `false`. Przelacznik M to dev-UI.
    pub reveal_all_land: bool,
    /// Web `playerStartHexByOwner` (`main.ts:3025-3027`): fotel glowny -> heks startu. Pionowy wycinek
    /// zaklada stolice gracza przy starcie, wiec heks startu = pozycja stolicy fotela glownego (jak
    /// `cluster_compute` `player_start_hex: cap_pos`); brak stolicy = brak wpisu (web `null`).
    pub player_start_hex_by_owner: BTreeMap<PlayerId, Klucz>,
    /// Web `startRevealRadius = startRevealRadiusForDifficulty(diff)` (`main.ts:3033`, `:44370-44381`,
    /// `startScoring.ts:17-23`); nieznana etykieta trudnosci -> `'normal'` (web `?? 'normal'`).
    pub start_reveal_radius: f64,
    /// Web `exploredByHuman` (`main.ts:13759`): po nowej grze wpis fotela glownego = pusty zbior
    /// (`explored.clear()`, `:12872`). Kumulowany przez kazde zapytanie warstw (`refreshFog` -> `addExplored`).
    pub explored_by_human: ExploredByHuman,
}

impl PlayableFogSession {
    /// Stan mgly nowej sesji dla `state` (web `seedStartingFog` + `startRevealRadius` z trudnosci).
    #[must_use]
    pub fn for_new_game(state: &PlayableState) -> Self {
        let diff = match state.params.difficulty.as_str() {
            "Łatwy" | "easy" => StartDifficulty::Easy,
            "Trudny" | "hard" => StartDifficulty::Hard,
            _ => StartDifficulty::Normal,
        };
        // Promien to mala liczba calkowita z danych (5 / 8 / 10) - JS `number`.
        #[allow(clippy::cast_precision_loss)]
        let start_reveal_radius = start_reveal_radius_for_difficulty(diff) as f64;
        // Web `playerStartHex` (`main.ts:10875`, `:12886-12895`): przed zalozeniem pierwszego miasta promien
        // odkrycia dotyczy heksu startu z planu.
        let player_start_hex_by_owner = Self::start_anchor_of(state);
        let mut explored_by_human = ExploredByHuman::new();
        explored_by_human.insert(HUMAN_PLAYER_ID, BTreeSet::new());
        Self {
            active_seat: HUMAN_PLAYER_ID,
            fog_on: true,
            reveal_all_land: false,
            player_start_hex_by_owner,
            start_reveal_radius,
            explored_by_human,
        }
    }

    /// Fog start anchor (web `playerStartHexByOwner`): the main seat capital, before it the start hex of the plan.
    fn start_anchor_of(state: &PlayableState) -> BTreeMap<PlayerId, Klucz> {
        state
            .cities
            .iter()
            .find(|c| c.owner_id == HUMAN_PLAYER_ID && c.is_capital)
            .map(|c| c.position)
            .or_else(|| state.start_plan.as_ref().map(|plan| plan.player_start_hex))
            .map(|position| (HUMAN_PLAYER_ID, klucz_of(position)))
            .into_iter()
            .collect()
    }

    /// Refreshes ONLY the fog start anchor after the cities change (R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231, D6-115).
    /// Exploration (`explored_by_human`), `fog_on`, `reveal_all_land` and `active_seat` stay: rebuilding the whole
    /// session with [`PlayableFogSession::for_new_game`] erased the explored map at every founding, and web
    /// `refreshFog` (`main.ts:13475`) does not reset exploration.
    pub fn refresh_start_anchor(&mut self, state: &PlayableState) {
        self.player_start_hex_by_owner = Self::start_anchor_of(state);
    }

    /// R-RUSTPORT-P4-364-FOG-SAVE-R1 (D-FS-3): eksploracja z wczytanego zapisu, web `main.ts:46393-46411`:
    /// mapa eksploracji = wpisy zapisu (kazdy fotel osobno), fotel glowny ma ZAWSZE wpis (brak w zapisie =
    /// pusty zbior, web `if (!exploredByHuman.has(HUMAN_OWNER_PRIMARY))`), `revealAllLand = false`. Web
    /// mutuje istniejacy `explored` fotela glownego (alias zmiennej modulu); w Rust aliasu nie ma, wiec
    /// zbior jest po prostu ustawiany.
    pub fn restore_explored_by_human(&mut self, saved: ExploredByHuman) {
        self.explored_by_human = saved;
        self.explored_by_human.entry(HUMAN_PLAYER_ID).or_default();
        self.reveal_all_land = false;
    }

    /// R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101: web `toggleDevFogFull` (`main.ts:13577-13588`, pin 07d2fbd72,
    /// F key). `fogOn = !fogOn`; turning the fog off also clears `revealAllLand`. Web `refreshFog` and the toast are
    /// UI; the fog state lives only in this session (not in the save; the web does not save it either).
    pub fn toggle_dev_fog_full(&mut self) {
        self.fog_on = !self.fog_on;
        if !self.fog_on {
            self.reveal_all_land = false;
        }
    }

    /// R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101: web `toggleDevRevealAllLand` (`main.ts:13592-13603`, M key).
    /// `revealAllLand = !revealAllLand`; turning the land reveal on forces `fogOn = true`.
    pub fn toggle_dev_reveal_all_land(&mut self) {
        self.reveal_all_land = !self.reveal_all_land;
        if self.reveal_all_land {
            self.fog_on = true;
        }
    }
}

/// Mutable first-slice game with a deterministic phase queue.
#[derive(Debug, Clone)]
pub struct PlayableGame {
    state: PlayableState,
    phase_queue: EventQueue<TurnEvent>,
    /// R-RUSTPORT-P4-364-BRIDGE-LAYERS-R2: stan mgly sesji (poza `PlayableState`).
    fog: PlayableFogSession,
    /// R-RUSTPORT-P6-K5LOOP-WIRING-B-Q1 (D-WIRB-1): trwajaca bitwa obleznicza (poza `PlayableState`, poza zapisem).
    siege_battle: Option<ActiveSiegeBattle>,
    /// D-WIR-5: licznik bitew oblezniczych sesji (numer bitwy w ziarnie RNG `SessionRolls::derive`).
    siege_battles_started: u32,
    /// R-RUSTPORT-P6-KAPITULACJA-Q1: raport ostatniego ticka oblezenia (faza Economy), poza `PlayableState`.
    last_siege_tick: crate::domain::siege_surrender::SiegeTickReport,
    /// R-CLAUDE-TURA-AI-A-20261221: raport ostatniej fazy AI (`advance_turn`); nie jest czescia zapisu.
    last_ai_phase: crate::domain::ai_turn_exec::AiPhaseReport,
    /// R-CLAUDE-R3D-RUCH-SCIEZKA-20261223: ostatni wykonany odcinek ruchu gracza (`movePath`
    /// animacji okna); poza `PlayableState`, poza zapisem.
    last_player_move: Option<PlayerMoveRecord>,
    /// R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223: wpisy budowy ulepszen biezacej tury (web
    /// `pendingImprovementsTurn`); poza `PlayableState`. Zapisywane w `SavedPlayableSession` (K4).
    pending_improvements: PendingImprovementsTurn,
    /// R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223 (K3): wycinki w toku, web `hexClearingStates` (Map
    /// hexKey -> stan, kolejnosc wstawienia). Poza `PlayableState`; zapisywane w `SavedPlayableSession` (K4).
    hex_clearing: Vec<(String, HexClearingState)>,
}

/// R-CLAUDE-R3D-RUCH-SCIEZKA-20261223: argumenty web `startAnimatedMove(u, movePath, ...)`
/// (`main.ts:31373-31424`, wywolanie `:31542`) wykonanego odcinka `MoveUnit`: start i `movePath`
/// (heksy po starcie, cel ostatni). `seq` rosnie z kazdym odcinkiem, wiec okno odroznia nowy ruch
/// od juz zanimowanego.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct PlayerMoveRecord {
    /// Numer odcinka w sesji (od 1).
    pub seq: u64,
    /// Jednostka wydajaca rozkaz.
    pub unit_id: u64,
    /// Heks startu (`u.q`, `u.r` przed ruchem).
    pub from: PositionDto,
    /// `movePath`: heksy po starcie, cel ostatni (niepusta).
    pub path: Vec<PositionDto>,
}

impl PlayableGame {
    /// Nowa sesja: mapa z przeniesionego generatora (`generate_map`) - wymiary z rozmiaru menu, typ swiata
    /// i seed jak web `generujSwiat` (patrz `playable_map_gen`).
    pub fn new(params: StartGameParams) -> Result<Self, PlayableError> {
        Self::new_with_entropy(params, super::playable_map_gen::fresh_entropy())
    }

    /// Jak [`PlayableGame::new`], ale z jawnym zrodlem entropii dla seeda 0 (web `Math.random()`,
    /// `main.ts:44944`); wylosowany seed trafia do `params.seed` stanu sesji. Seed != 0 jest deterministyczny.
    pub fn new_with_entropy(
        mut params: StartGameParams,
        entropy: u64,
    ) -> Result<Self, PlayableError> {
        if params.seed == 0 {
            params.seed = super::playable_map_gen::random_session_seed(entropy);
        }
        // Validate the wizard input first. `rivals` and `cityStatesCount` have no upper guard in web: they are clamped.
        params.validate()?;
        let params = params.normalized();
        // R-CLAUDE-SESJA-AI-A-20261220: start jak web (pin `07d2fbd72`, `doStartGame` -> `applyClusterStartPlan`):
        // plan klastra liczony z parametrow kreatora; sesja BEZ stolicy i BEZ jednostek gracza.
        let plan = super::playable_map_gen::generate_session_map_with_clusters(
            &params.map_size,
            &params.world_type_id,
            params.seed,
            &super::playable_map_gen::SessionClusterSpec {
                player_civ_id: &params.civ_id,
                epoch_id: &params.epoch_id,
                civ_types_count: params.civ_types_count,
                city_states_count: params.city_states_count,
                selected_ai_civ_ids: &params.selected_ai_civ_ids,
                gen_opts: &super::playable_map_gen::session_web_gen_options(&params),
            },
        )?;
        let mut game = Self::from_params_and_plan(params, plan)?;
        // D6-52 (r2, A2): web new game = refreshFog, then snapshot
        // (`main.ts:11008-11009`). Tu: odkrycie bez formalnego kontaktu (patrz `init_diplomatic_discovery`).
        game.init_diplomatic_discovery()?;
        Ok(game)
    }

    /// Scenariusz testowy: stan webu TUZ PO zalozeniu pierwszego miasta gracza na `start_plan.player_start_hex`
    /// (web `main.ts:16479-16499`): stolica gracza i jedna jednostka na przejezdnym sasiadzie. Bez spawnu
    /// rywali i miast-panstw (to czesc B: komenda zalozenia miasta). Produkcyjna `new` NIE zaklada stolicy ani
    /// jednostek - ta metoda istnieje dla testow i scenariuszy, ktore potrzebuja gotowego miasta gracza na mapie
    /// z generatora.
    pub fn new_with_founded_start_city(params: StartGameParams) -> Result<Self, PlayableError> {
        let mut game = Self::new(params)?;
        game.found_start_city_for_scenario()?;
        Ok(game)
    }

    fn found_start_city_for_scenario(&mut self) -> Result<(), PlayableError> {
        let Some(start) = self
            .state
            .start_plan
            .as_ref()
            .map(|plan| plan.player_start_hex)
        else {
            return Err(PlayableError::InvalidStartParams(
                "sesja bez planu startu nie ma heksu pierwszego miasta".to_owned(),
            ));
        };
        let unit_position =
            super::playable_map_gen::first_passable_neighbor(&self.state.map, start)
                .unwrap_or(start);
        self.state
            .record_city_founder(CityId::new(CAPITAL_ID), HUMAN_PLAYER_ID);
        self.state.cities.push(PlayableCity {
            id: CityId::new(CAPITAL_ID),
            owner_id: HUMAN_PLAYER_ID,
            name: capital_name(&self.state.params),
            position: start,
            is_capital: true,
            population: FOUNDING_CITY_POPULATION,
            culture: 0,
        });
        self.state.map.clear_forest_under_city(start);
        self.state.units.push(PlayableUnit {
            id: UnitId::new(STARTING_UNIT_ID),
            owner_id: HUMAN_PLAYER_ID,
            kind: PlayableUnitKind::Warrior,
            position: unit_position,
            movement: MovementPoints::from(1_u8),
            movement_max: MovementPoints::from(1_u8),
            selected: false,
        });
        self.state.gracz_kiedys_mial_miasto = true;
        self.state.status = format!(
            "Sesja {} · {} · mapa {}. Wybierz jednostkę.",
            self.state.params.civ_name, self.state.params.epoch, self.state.params.map_size
        );
        self.fog = PlayableFogSession::for_new_game(&self.state);
        Ok(())
    }

    /// Skrot testowy: sesja na fixture 8x5 (`fixture_session_map`) z seedem z `params`.
    pub fn new_with_fixture_map(params: StartGameParams) -> Result<Self, PlayableError> {
        let plan = super::playable_map_gen::fixture_session_map(&params.map_size, params.seed);
        Self::new_with_session_map(params, plan)
    }

    /// Nowa sesja na jawnie zadanej mapie (fixture testowy `fixture_session_map`); reszta startu jak
    /// w [`PlayableGame::new`].
    pub fn new_with_session_map(
        params: StartGameParams,
        plan: super::playable_map_gen::SessionMapPlan,
    ) -> Result<Self, PlayableError> {
        params.validate()?;
        let params = params.normalized();
        Self::from_params_and_plan(params, plan)
    }

    fn from_params_and_plan(
        params: StartGameParams,
        plan: super::playable_map_gen::SessionMapPlan,
    ) -> Result<Self, PlayableError> {
        let map = plan.map;
        let players = vec![PlayablePlayer {
            id: HUMAN_PLAYER_ID,
            name: params.civ_name.clone(),
            civilization: params.civ_id.clone(),
            is_human: true,
        }];
        // Start jak web (`web_start`): gracz NIE ma miasta ani jednostek (`units/setup.ts:476-480`) - pierwsze
        // miasto zaklada sam na `start_plan.player_start_hex`. Fixture testowy zachowuje dawna stolice i
        // jednostke.
        let (cities, units) = if plan.web_start {
            (Vec::new(), Vec::new())
        } else {
            (
                vec![PlayableCity {
                    id: CityId::new(CAPITAL_ID),
                    owner_id: HUMAN_PLAYER_ID,
                    name: capital_name(&params),
                    position: plan.capital,
                    is_capital: true,
                    population: FOUNDING_CITY_POPULATION,
                    culture: 0,
                }],
                vec![PlayableUnit {
                    id: UnitId::new(STARTING_UNIT_ID),
                    owner_id: HUMAN_PLAYER_ID,
                    kind: PlayableUnitKind::Warrior,
                    position: plan.unit,
                    movement: MovementPoints::from(1_u8),
                    movement_max: MovementPoints::from(1_u8),
                    selected: false,
                }],
            )
        };
        let start_plan = plan.web_start.then(|| {
            PlayableStartPlan::from_cluster_plan(plan.capital, plan.cluster_start.as_ref())
        });
        // Relacje startowe (web `main.ts:10980-11001`): czlowiek <-> AI, potem pary major <-> major.
        let mut war = WarTurnState::default();
        if let Some(cluster) = &plan.cluster_start {
            let difficulty =
                replace_difficulty_of(&params.difficulty).unwrap_or(Difficulty::Normal);
            super::start_diplomacy::apply_start_relations(
                &mut war.diplomacy,
                HUMAN_PLAYER_ID,
                &params.civ_id,
                cluster,
                difficulty,
            );
        }
        // P6-ZWYCIESTWO-WIRING: flaga startowa = miasto gracza zalozone przy starcie (pin main.ts:16508 /
        // nowa gra main.ts:45645-45646 dodaja fotel do zbioru miast). Nie jest sztywnym `true`.
        let gracz_kiedys_mial_miasto = cities.iter().any(|city| city.owner_id == HUMAN_PLAYER_ID);
        // `R-CLAUDE-D6-BADANIA-GRACZA-20261224`: technologies of the earlier epochs at the start (web `newGame`, main.ts:44933).
        let starting_researched =
            super::player_research::starting_researched_techs(&params.epoch_id)?;
        let mut starting_stores = PlayableStores::default();
        if !starting_researched.is_empty() {
            starting_stores
                .researched_techs_by_owner
                .insert(HUMAN_OWNER_ID.unsigned_abs(), starting_researched);
        }
        // D4-43 (web `setupAiOwnerEpoch`, main.ts:2582-2586): AI owners of the start registry get the same
        // early-epoch techs. Owners founded later (rivals, city-states) get theirs in `first_city`.
        // The grant runs only for a web start (`plan.web_start`): a non-web start has no `start_plan`, so
        // this grant has no AI owners to cover and adds no AI techs.
        let start_ai_owner_ids: Vec<PlayerId> = start_plan
            .as_ref()
            .map(|start| start.ai_owners.iter().map(|entry| entry.owner_id).collect())
            .unwrap_or_default();
        super::player_research::grant_ai_owner_start_techs(
            &mut starting_stores,
            &start_ai_owner_ids,
            &params.epoch_id,
        )?;
        let status = if plan.web_start {
            format!(
                "Sesja {} · {} · mapa {}. Załóż pierwsze miasto.",
                params.civ_name, params.epoch, params.map_size
            )
        } else {
            format!(
                "Sesja {} · {} · mapa {}. Wybierz jednostkę.",
                params.civ_name, params.epoch, params.map_size
            )
        };
        let mut state = PlayableState {
            state_version: PLAYABLE_STATE_VERSION,
            session_id: format!("{}-{}", params.civ_id, params.seed),
            params,
            map,
            players,
            cities,
            units,
            selected_unit_id: None,
            turn: 1,
            phase: TurnPhase::PlayerActions,
            last_advanced_phases: Vec::new(),
            status,
            war,
            stores: starting_stores,
            economy: PlayableReplaceEconomy::default(),
            forts: Vec::new(),
            gracz_kiedys_mial_miasto,
            // Pin `main.ts:45645-45646`: `clear()` + fotel glowny (wpis fotela glownego = flaga wyzej).
            player_ever_owned_city: BTreeSet::new(),
            koniec_gry: None,
            koniec_gry_stats: None,
            planned_marches: Vec::new(),
            march_attack_targets: BTreeMap::new(),
            field_battle: None,
            field_battles_resolved: 0,
            march_stop_notified: BTreeMap::new(),
            march_stop_detail: BTreeMap::new(),
            moved_by_player_this_turn: BTreeSet::new(),
            oblegane: BTreeSet::new(),
            captured_from_owner_by_city: BTreeMap::new(),
            founded_by_city: BTreeMap::new(),
            post_capture_law_by_city: BTreeMap::new(),
            civ_chronicle_by_owner: BTreeMap::new(),
            city_prod_by_city: BTreeMap::new(),
            postep_budynkow_usuniete_by_city: BTreeMap::new(),
            capture_events: crate::domain::city_capture_apply::PlayableCaptureEvents::default(),
            siege_machines_ready: BTreeMap::new(),
            militia_regen_at_turn: BTreeMap::new(),
            placed_world_wonders: Vec::new(),
            siege_city: BTreeMap::new(),
            oblega_city_by_unit: BTreeMap::new(),
            start_plan,
            owner_labels: Vec::new(),
        };
        state.sync_ai_players_from_plan();
        // R-RUSTPORT-P4-364-BRIDGE-LAYERS-R2: nowa gra = swieza mgla sesji (`seedStartingFog`).
        let fog = PlayableFogSession::for_new_game(&state);
        let mut game = Self {
            state,
            phase_queue: EventQueue::new(),
            fog,
            siege_battle: None,
            siege_battles_started: 0,
            last_siege_tick: crate::domain::siege_surrender::SiegeTickReport::default(),
            last_ai_phase: crate::domain::ai_turn_exec::AiPhaseReport::default(),
            last_player_move: None,
            pending_improvements: PendingImprovementsTurn::new(),
            hex_clearing: Vec::new(),
        };
        game.enqueue_turn_phases(1);
        Ok(game)
    }

    /// P4-1H Q6: gra z gotowego stanu (scenariusz startowy/testowy, jak `set_human_treasury`; brak
    /// komendy w UI i brak produkcyjnej sciezki wczytania). Kolejka faz = swieza kolejka biezacej tury
    /// (`enqueue_turn_phases(state.turn)`), tak jak po `new` i po `advance_turn`.
    ///
    /// UWAGA (K3/K4, runda 2): ta funkcja NIE przenosi wycinek w toku (`hex_clearing`) ani wpisow biezacej tury
    /// (`pending_improvements`); oba pola startuja puste, wiec `state.clone()` z gry, ktora je ma, je gubi.
    /// Gdy scenariusz ma je zachowac, uzyj `save_json` / `load_json` (zapis niesie `hexClearingStates` i
    /// `pendingImprovementsTurn`).
    pub fn from_state(state: PlayableState) -> Self {
        let turn = state.turn;
        let fog = PlayableFogSession::for_new_game(&state);
        let mut game = Self {
            state,
            phase_queue: EventQueue::new(),
            fog,
            siege_battle: None,
            siege_battles_started: 0,
            last_siege_tick: crate::domain::siege_surrender::SiegeTickReport::default(),
            last_ai_phase: crate::domain::ai_turn_exec::AiPhaseReport::default(),
            last_player_move: None,
            pending_improvements: PendingImprovementsTurn::new(),
            hex_clearing: Vec::new(),
        };
        game.enqueue_turn_phases(turn);
        game
    }

    pub fn state(&self) -> &PlayableState {
        &self.state
    }

    /// USTAW-SZYBKOSC-A: stan gracza (badania) nowej sesji z tempem `params.speed` (web `main.ts:44498`).
    /// Tempo jest wyprowadzane ze stanu sesji (`params.speed` jest zapisywane), wiec nie ma osobnego
    /// pola ani zmiany formatu zapisu. Zakres A: tylko tempo kosztu badan (`tempo_gry`); pace budynkow,
    /// jednostek i wzrostu (czesc B) pozostaja z tabeli poczatkowej.
    pub fn human_player_state(&self) -> Result<super::player::PlayerState, serde_json::Error> {
        Ok(super::player::PlayerRules::load()?
            .create_player_state_for_speed(&self.state.params.speed))
    }

    /// R-RUSTPORT-P4-364-BRIDGE-LAYERS-R2: stan mgly sesji (odczyt).
    pub fn fog_session(&self) -> &PlayableFogSession {
        &self.fog
    }

    /// R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101: command `toggle_dev_fog_full` (web F, `toggleDevFogFull`).
    pub fn toggle_dev_fog_full(&mut self) {
        self.fog.toggle_dev_fog_full();
    }

    /// R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101: command `toggle_dev_reveal_all_land` (web M, `toggleDevRevealAllLand`).
    pub fn toggle_dev_reveal_all_land(&mut self) {
        self.fog.toggle_dev_reveal_all_land();
    }

    /// R-RUSTPORT-P4-364-BRIDGE-LAYERS-R2: stan gry (odczyt) i stan mgly sesji (zapis) naraz - zapytanie
    /// warstw renderera dopisuje eksploracje (`refreshFog`), nie zmieniajac `PlayableState`.
    pub fn fog_session_parts(&mut self) -> (&PlayableState, &mut PlayableFogSession) {
        (&self.state, &mut self.fog)
    }

    pub fn pending_phase_count(&self) -> usize {
        self.phase_queue.len()
    }

    pub fn add_player(&mut self, id: u64, name: String) -> Result<(), PlayableError> {
        // D-WIRB-2 (obrona r1, U1): w trakcie bitwy stan gry = migawka startu bitwy.
        self.ensure_no_siege_battle()?;
        // R-CLAUDE-D6-MARSZ-ATAK-BITWA (round 1 defence, K5): the pre-battle window is modal (`showPreBattle`).
        self.ensure_no_field_battle()?;
        if self
            .state
            .players
            .iter()
            .any(|player| player.id.get() == id)
        {
            return Err(PlayableError::DuplicatePlayer(id));
        }
        self.state.players.push(PlayablePlayer {
            id: PlayerId::new(id),
            civilization: format!("player-{id}"),
            name,
            is_human: false,
        });
        self.state.status = "Dodano gracza testowego.".to_owned();
        Ok(())
    }

    pub fn select_unit(&mut self, unit_id: u64) -> Result<(), PlayableError> {
        // D-WIRB-2 (obrona r1, U1): scena zaslania mape (`main.ts:36940-37024`), zaznaczenie niedostepne.
        self.ensure_no_siege_battle()?;
        self.ensure_no_field_battle()?;
        let unit = self
            .state
            .units
            .iter()
            .find(|unit| unit.id.get() == unit_id)
            .ok_or(PlayableError::UnitNotFound(unit_id))?;
        if unit.owner_id != HUMAN_PLAYER_ID {
            return Err(PlayableError::UnitNotOwned(unit_id));
        }
        for candidate in &mut self.state.units {
            candidate.selected = candidate.id.get() == unit_id;
        }
        self.state.selected_unit_id = Some(unit_id);
        self.state.status = format!("Wybrano jednostkę {}. Kliknij sąsiedni heks.", unit_id);
        Ok(())
    }

    /// R-CLAUDE-R3D-ZAZNACZENIE-B: web `clearPlayerUnitSelection(force = false)`
    /// (`main.ts:7090-7106` @ `07d2fbd72`): `clearPlannedMarch(selectedId, false)` (a
    /// march-then-attack order survives), then `selectedId = null`. No selection: no change.
    pub fn clear_selection(&mut self) {
        // The pre-battle window is modal (`showPreBattle`): map clicks do not arrive, so nothing changes.
        if self.state.field_battle.is_some() {
            return;
        }
        let Some(selected) = self.state.selected_unit_id else {
            return;
        };
        if let Some(id) = self
            .state
            .units
            .iter()
            .find(|unit| unit.id.get() == selected)
            .map(|unit| unit.id)
        {
            self.state.clear_planned_march_for_unit(id, false);
        }
        for unit in &mut self.state.units {
            unit.selected = false;
        }
        self.state.selected_unit_id = None;
    }

    /// R-CLAUDE-D6-ROZWIAZANIE-JEDNOSTKI-20261231: web `disbandPlayerUnit` (`main.ts:7327-7388`) for a human unit.
    /// Refuses an unknown unit (`UnitNotFound`) or a foreign one (`UnitNotOwned`) and leaves the state unchanged.
    /// Deliberate divergence from web (no guard there): during an active siege battle the disband is refused with
    /// `SiegeBattleInProgress`; the guard and its test live in `domain::unit_disband`.
    pub fn disband_unit(&mut self, unit_id: u64) -> Result<(), PlayableError> {
        crate::domain::unit_disband::refuse_during_siege_battle(self.siege_battle.as_ref())?;
        crate::domain::unit_disband::disband_player_unit(&mut self.state, unit_id)
    }

    /// Komenda `move_unit { unit_id, destination }` bez jawnego celu ataku; patrz
    /// [`PlayableGame::move_unit_with_attack`].
    pub fn move_unit(
        &mut self,
        unit_id: u64,
        destination: PositionDto,
    ) -> Result<(), PlayableError> {
        self.move_unit_with_attack(unit_id, destination, None)
    }

    /// P4-1H Q6 (`R-RUSTPORT-P4-1H-MOVE-Q6`, #252): komenda `move_unit { unit_id, destination,
    /// attack_unit_id? }` = web `planMarchTo(destQ, destR, attackUnitId?)` (`main.ts:31213-31298` @
    /// `07d2fbd72`) + pierwszy segment `executeMarchSegmentForUnit` (`main.ts:31477-31544`) ze skutkami
    /// konca animacji w zakresie stanu (`main.ts:44100-44111`, `:44180-44194`). Logika:
    /// [`super::playable_movement::plan_march_to`]. Cel moze byc dowolnie daleko (brak reguly
    /// "tylko sasiad"); trasa z `planPathTurns`.
    ///
    /// Bramki komendy przed `planMarchTo` (jak dotad): jednostka istnieje (`UnitNotFound`), nalezy do
    /// gracza (`UnitNotOwned`, web `!isMe(u.ownerId)` `:31228`), jest zaznaczona (`UnitNotSelected`,
    /// web `units.find(x => x.id === selectedId)` `:31227`). Odrzucony rozkaz nie zmienia stanu.
    pub fn move_unit_with_attack(
        &mut self,
        unit_id: u64,
        destination: PositionDto,
        attack_unit_id: Option<u64>,
    ) -> Result<(), PlayableError> {
        self.ensure_no_siege_battle()?;
        self.ensure_no_field_battle()?;
        let unit = self
            .state
            .units
            .iter()
            .find(|unit| unit.id.get() == unit_id)
            .ok_or(PlayableError::UnitNotFound(unit_id))?;
        if unit.owner_id != HUMAN_PLAYER_ID {
            return Err(PlayableError::UnitNotOwned(unit_id));
        }
        if self.state.selected_unit_id != Some(unit_id) {
            return Err(PlayableError::UnitNotSelected(unit_id));
        }
        let id = unit.id;
        let from = unit.position;
        let outcome = plan_march_to(
            &mut self.state,
            id,
            destination,
            attack_unit_id.map(UnitId::new),
            &self.fog,
        )?;
        if let super::playable_movement::MarchOrderOutcome::Segment(
            super::playable_movement::MarchSegmentOutcome::Moved { path, .. },
        ) = outcome
        {
            let seq = self.last_player_move.as_ref().map_or(1, |m| m.seq + 1);
            self.last_player_move = Some(PlayerMoveRecord {
                seq,
                unit_id,
                from,
                path,
            });
        }
        // D6-52: web `refreshFog` after a move (`updateDiplomaticDiscovery`).
        self.refresh_diplomatic_discovery()?;
        Ok(())
    }

    /// R-CLAUDE-R3D-RUCH-SCIEZKA-20261223: ostatni wykonany odcinek `MoveUnit` (`movePath` web
    /// `startAnimatedMove`), `None` przed pierwszym ruchem sesji.
    pub fn last_player_move(&self) -> Option<&PlayerMoveRecord> {
        self.last_player_move.as_ref()
    }

    /// R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224: gate for map commands while the field pre-battle window is open (modal, web `showPreBattle`).
    pub fn ensure_no_field_battle(&self) -> Result<(), PlayableError> {
        match &self.state.field_battle {
            Some(b) => Err(PlayableError::FieldBattleInProgress {
                attacker_unit_id: b.attacker_unit_id.get(),
                defender_unit_id: b.defender_unit_id.get(),
            }),
            None => Ok(()),
        }
    }

    /// R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224: `cancel_field_battle` command (web `onCancel` of the pre-battle window).
    pub fn cancel_field_battle(&mut self) -> Result<(), PlayableError> {
        crate::domain::field_battle::cancel_field_battle(&mut self.state)
    }

    /// R-CLAUDE-D6-MARSZ-ATAK-BITWA-20261224: `resolve_field_battle_auto` command (web `onAuto` ->
    /// `doMapAutoResolve`, `main.ts:33558`). Logika: [`crate::domain::field_battle::resolve_field_battle_auto`].
    pub fn resolve_field_battle_auto(
        &mut self,
    ) -> Result<crate::domain::field_battle::FieldBattleOutcome, PlayableError> {
        crate::domain::field_battle::resolve_field_battle_auto(&mut self.state)
    }

    /// State of the field battle in progress (`None` = no pre-battle window).
    pub fn field_battle(&self) -> Option<&crate::domain::field_battle::PlayableFieldBattle> {
        self.state.field_battle.as_ref()
    }

    /// D-WIRB-2: bramka komend mapy w trakcie bitwy oblezniczej.
    fn ensure_no_siege_battle(&self) -> Result<(), PlayableError> {
        match &self.siege_battle {
            Some(b) => Err(PlayableError::SiegeBattleInProgress { city_id: b.city_id }),
            None => Ok(()),
        }
    }

    /// R-RUSTPORT-P6-KAPITULACJA-Q1: raport ostatniego ticka oblezenia (`advance_turn`, faza Economy).
    pub fn last_siege_tick(&self) -> &crate::domain::siege_surrender::SiegeTickReport {
        &self.last_siege_tick
    }

    /// R-CLAUDE-TURA-AI-A-20261221: raport ostatniej fazy AI (komendy planisty i wynik wykonawcy).
    pub fn last_ai_phase(&self) -> &crate::domain::ai_turn_exec::AiPhaseReport {
        &self.last_ai_phase
    }

    /// R-RUSTPORT-P6-K5LOOP-WIRING-B-Q1: trwajaca bitwa obleznicza (odczyt).
    pub fn siege_battle(&self) -> Option<&ActiveSiegeBattle> {
        self.siege_battle.as_ref()
    }

    /// Komenda `StartSiegeStorm { city_id, unit_id }`: web `launchSiegeStormFromMap` -> `onBattlefield` -> `new
    /// BattleScene` -> `bs.play` (`main.ts:36799-37019`). Stan gry bez zmian (machiny zuzywa wynik, `:37023`).
    pub fn start_siege_storm(
        &mut self,
        city_id: u64,
        unit_id: u64,
    ) -> Result<SiegeBattlePayload, SiegeBattleError> {
        if let Some(b) = &self.siege_battle {
            return Err(SiegeBattleError::BattleInProgress { city_id: b.city_id });
        }
        let index = self.siege_battles_started.wrapping_add(1);
        match siege_battle_apply::prepare_storm_start(&self.state, city_id, unit_id, index)? {
            siege_battle_apply::StormStart::Battle(mut battle) => {
                let payload = siege_battle_apply::start_payload(&mut battle)?;
                self.siege_battles_started = index;
                self.siege_battle = Some(*battle);
                Ok(payload)
            }
            // Pin `main.ts:36830-36834`: no defenders and the capture gates pass, so the city is taken without a battle.
            // The capture runs on a copy of the state: a skipped or failed capture changes nothing.
            siege_battle_apply::StormStart::CaptureWithoutBattle(plan) => {
                let capture =
                    crate::domain::city_capture_apply::apply_capture_without_battle_on_copy(
                        &mut self.state,
                        &self.fog,
                        &plan,
                    )?;
                Ok(SiegeBattlePayload::captured_without_battle(
                    city_id, capture,
                ))
            }
        }
    }

    /// Komenda `StepSiegeBattle { wall_ms }`: krok czasu rzeczywistego (D-WIR-3).
    pub fn step_siege_battle(
        &mut self,
        wall_ms: f64,
    ) -> Result<SiegeBattlePayload, SiegeBattleError> {
        let battle = self
            .siege_battle
            .as_mut()
            .ok_or(SiegeBattleError::NoActiveBattle)?;
        siege_battle_apply::step(battle, wall_ms)
    }

    /// R-RUSTPORT-P4-407-FQ-SPEED-BRIDGE-Q1: komenda `SetSiegeBattleSpeed { idx, clamp }` = `_setSpeedIdx(idx, { clamp })`
    /// (`battleScene.ts:9518-9527`) trwającej bitwy ([`siege_battle_apply::set_speed`]); stan gry bez zmian (D-407-2:
    /// prędkość żyje w sesji bitwy, nie w stanie ani w zapisie). Bez bitwy (także po `Finish`/`Abort`): `NoActiveBattle`.
    pub fn set_siege_battle_speed(
        &mut self,
        idx: i64,
        clamp: bool,
    ) -> Result<SiegeBattlePayload, SiegeBattleError> {
        let battle = self
            .siege_battle
            .as_mut()
            .ok_or(SiegeBattleError::NoActiveBattle)?;
        siege_battle_apply::set_speed(battle, idx, clamp)
    }

    /// Komenda `SkipSiegeBattle`: przewijanie do wyniku (`skip()`, `battleScene.ts:3680-3707`).
    pub fn skip_siege_battle(&mut self) -> Result<SiegeBattlePayload, SiegeBattleError> {
        let battle = self
            .siege_battle
            .as_mut()
            .ok_or(SiegeBattleError::NoActiveBattle)?;
        siege_battle_apply::skip(battle)
    }

    /// Komenda `FinishSiegeBattle`: wynik sceny zastosowany do stanu (`consumeReadyMachines` + `finishSiegeStormBattle`
    /// bez zdobycia, D-WIRB-3). D-WIRB-8 (obrona r1, Z6): `NotFinished` = bitwa trwa (stan i bitwa bez zmian, dostepne
    /// `Skip`); kazdy inny blad (sciezka nieportowana, `LoopUnsupported`, blad zastosowania) ZAMYKA bitwe bez zmiany
    /// stanu i zwraca `Aborted`, wiec komendy mapy nie zostaja zablokowane na zawsze.
    pub fn finish_siege_battle(&mut self) -> Result<SiegeBattlePayload, SiegeBattleError> {
        let battle = self
            .siege_battle
            .as_ref()
            .ok_or(SiegeBattleError::NoActiveBattle)?;
        let mut next = self.state.clone();
        match siege_battle_apply::finish(&mut next, battle) {
            Ok(payload) => {
                // D6-52 (r2, K4): capturing a city changes the vision and
                // the owner of the city; web `refreshMapAfterCityCapture` (`main.ts:36280`) -> `refreshFog` -> contacts.
                if let Err(error) = refresh_discovered(&mut next, &self.fog, true) {
                    return Err(SiegeBattleError::Producer(error));
                }
                self.state = next;
                // Zdobycie miasta w szturmie zmienia wlasciciela: etykiety wlascicieli (obrona r2).
                self.state.refresh_owner_labels();
                self.siege_battle = None;
                Ok(payload)
            }
            Err(
                e @ SiegeBattleError::Session(
                    super::siege_battle_session::SessionError::NotFinished,
                ),
            ) => Err(e),
            Err(e) => {
                let city_id = battle.city_id;
                self.siege_battle = None;
                Err(SiegeBattleError::Aborted {
                    city_id,
                    reason: e.to_string(),
                })
            }
        }
    }

    /// R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223: odczyt (bez zmian stanu): id budynkow, ktore gracz moze dodac do
    /// kolejki miasta `city_id` (web lista `buildableProduction` z reguly `availableProduction`, bez kosztu).
    /// Pozycje zablokowane brakiem surowca etykietowego sa pomijane (jak walidacja webu bez
    /// `showResourceGatedBuildings`); widok webu pokazuje je wyszarzone. Kolejnosc jak w `available_production`.
    pub fn player_buildable_building_ids(
        &self,
        city_id: u64,
    ) -> Result<Vec<String>, PlayableError> {
        crate::domain::player_production::player_buildable_building_ids(&self.state, city_id)
    }

    /// R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223: dodaje budynek `id` do kolejki budowy miasta gracza
    /// (web `addItem`). Pozycje dozwolone wylicza silnik; odmowa nie zmienia stanu.
    pub fn enqueue_city_production(
        &mut self,
        city_id: u64,
        item_kind: crate::domain::city_capture_apply::PlayableProductionKind,
        id: &str,
    ) -> Result<(), PlayableError> {
        self.ensure_no_siege_battle()?;
        self.ensure_no_field_battle()?;
        crate::domain::player_production::enqueue_player_production(
            &mut self.state,
            city_id,
            item_kind,
            id,
        )
    }

    /// R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223: usuwa pozycje `index` z kolejki miasta gracza (web `cancelQueueItem`).
    pub fn remove_city_production(
        &mut self,
        city_id: u64,
        index: u64,
    ) -> Result<(), PlayableError> {
        self.ensure_no_siege_battle()?;
        self.ensure_no_field_battle()?;
        crate::domain::player_production::remove_player_production(&mut self.state, city_id, index)
    }

    /// R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223: przenosi pozycje `index` na poczatek kolejki (web `promoteToFront`).
    pub fn promote_city_production(
        &mut self,
        city_id: u64,
        index: u64,
    ) -> Result<(), PlayableError> {
        self.ensure_no_siege_battle()?;
        self.ensure_no_field_battle()?;
        crate::domain::player_production::promote_player_production(&mut self.state, city_id, index)
    }

    /// R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223: wstrzymuje (`paused = true`) albo wznawia produkcje miasta gracza
    /// (web `setPaused`); postep i kolejka bez zmian.
    pub fn set_city_production_paused(
        &mut self,
        city_id: u64,
        paused: bool,
    ) -> Result<(), PlayableError> {
        self.ensure_no_siege_battle()?;
        self.ensure_no_field_battle()?;
        crate::domain::player_production::set_player_production_paused(
            &mut self.state,
            city_id,
            paused,
        )
    }

    /// P4-1H (`R-RUSTPORT-P4-1H-CANCEL-Q2`): komenda `cancel_planned_march { unit_id, force }`,
    /// web `clearPlannedMarch(unitId, force)` z podanym `unitId` (`main.ts:31051-31056`); logika w
    /// `PlayableState::clear_planned_march_for_unit`. Brak planu -> `Ok(())` bez zmian (idempotencja).
    /// Nieznana jednostka -> `UnitNotFound`, obca -> `UnitNotOwned` (decyzja techniczna,
    /// `REJESTR-RUST.md` 15.11, spojnie z `move_unit`; web tej sciezki nie ma). Bledy nie zmieniaja stanu.
    /// Nie wymaga zaznaczenia jednostki: web wola to takze dla jednostek z petli HUD (`:25920` i dalej).
    pub fn cancel_planned_march(&mut self, unit_id: u64, force: bool) -> Result<(), PlayableError> {
        self.ensure_no_siege_battle()?;
        self.ensure_no_field_battle()?;
        let unit = self
            .state
            .units
            .iter()
            .find(|unit| unit.id.get() == unit_id)
            .ok_or(PlayableError::UnitNotFound(unit_id))?;
        if unit.owner_id != HUMAN_PLAYER_ID {
            return Err(PlayableError::UnitNotOwned(unit_id));
        }
        let id = unit.id;
        self.state.clear_planned_march_for_unit(id, force);
        Ok(())
    }

    /// R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (scenariusz testowy, jak `set_human_treasury`; brak komendy w UI):
    /// ustawia zbior zbadanych technologii gracza ludzkiego (web `ownerResearchedTechs`). Bez tego w nowej grze
    /// w stolicy dostepny jest tylko `palac`. Z trzech budynkow epoki 1 bez technologii (`palac`, `dom_starszyzny`,
    /// `garnizon`; web `gra/data/buildings.json`, pin 07d2fbd72: `techUnlock` `-`) `dom_starszyzny` i `garnizon`
    /// maja `lokalizacja` `region` i w stolicy odpadaja. Logika: `player_production`.
    pub fn set_human_researched_techs_for_scenario(&mut self, techs: &[&str]) {
        crate::domain::player_production::set_human_researched_techs_for_scenario(
            &mut self.state,
            techs,
        );
    }

    /// R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (scenariusz testowy): ustawia liste zbudowanych budynkow miasta
    /// (web `cityBuilt`, `stores.buildings_by_city`) miasta gracza. Logika: `player_production`.
    pub fn set_city_built_buildings_for_scenario(
        &mut self,
        city_id: u64,
        buildings: &[&str],
    ) -> Result<(), PlayableError> {
        crate::domain::player_production::set_city_built_buildings_for_scenario(
            &mut self.state,
            city_id,
            buildings,
        )
    }

    /// R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (scenariusz testowy): ustawia zapas surowcow miasta gracza
    /// (`economy.city_stock`, klucze jak w `buildings.json`: `drewno`, `kamien`, `cegla`). Logika: `player_production`.
    pub fn set_city_stock_for_scenario(
        &mut self,
        city_id: u64,
        stock: &[(&str, f64)],
    ) -> Result<(), PlayableError> {
        crate::domain::player_production::set_city_stock_for_scenario(
            &mut self.state,
            city_id,
            stock,
        )
    }

    /// R-CLAUDE-D6-PRODUKCJA-KOLEJKA-GRACZA-20261223 (scenariusz testowy, jak `set_human_treasury`; brak komendy w UI):
    /// ustawia `postep` (aktywna Prace frontu) miasta gracza. Produkcja gracza nie ma jeszcze fazy postepu (D6-17),
    /// wiec bez tego ustawienia zadna komenda kolejki nie moze zbankowac Pracy. Logika: `player_production`.
    pub fn set_city_production_front_progress_for_scenario(
        &mut self,
        city_id: u64,
        postep: f64,
    ) -> Result<(), PlayableError> {
        crate::domain::player_production::set_city_production_front_progress_for_scenario(
            &mut self.state,
            city_id,
            postep,
        )
    }

    /// R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231 (test scenario, like `set_city_stock_for_scenario`): sets the city
    /// population (web `City.population`) so a test can have a source city for the population cost.
    /// No city with this id = `ProductionCityNotFound`.
    pub fn set_city_population_for_scenario(
        &mut self,
        city_id: u64,
        population: u32,
    ) -> Result<(), PlayableError> {
        let city = self
            .state
            .cities
            .iter_mut()
            .find(|city| city.id.get() == city_id)
            .ok_or(PlayableError::ProductionCityNotFound(city_id))?;
        city.population = population;
        Ok(())
    }

    /// Ustawia skarbiec gracza ludzkiego (scenariusz startowy/testowy; brak komendy w UI).
    /// Wartosci NaN i nieskonczone sa odrzucane (patrz `impl Eq` dla ekonomii).
    pub fn set_human_treasury(&mut self, value: f64) -> Result<(), PlayableError> {
        self.ensure_no_field_battle()?;
        if !value.is_finite() {
            return Err(PlayableError::NonFiniteEconomy);
        }
        self.state.economy.treasury = value;
        Ok(())
    }

    /// P6-WIRE-WAR-R7K7-C: ustawia skarbiec AI (scenariusz startowy/testowy; producent `ownerTreasury`).
    /// Wartosci NaN i nieskonczone sa odrzucane; gracz ludzki jest odrzucany (ma wlasne pole).
    pub fn set_owner_treasury(&mut self, owner: u64, value: f64) -> Result<(), PlayableError> {
        self.ensure_no_field_battle()?;
        if self.is_human_owner(owner) {
            return Err(PlayableError::EconomyOwnerIsHuman(owner));
        }
        if !value.is_finite() {
            return Err(PlayableError::NonFiniteEconomy);
        }
        self.state.economy.ai_treasury_by_owner.insert(owner, value);
        Ok(())
    }

    /// `R-CLAUDE-D6-BADANIA-GRACZA-20261224`: command `set_research_target` (web `selectPlayerResearchSlug`, main.ts:8578).
    /// Refused (state unchanged) when the tech is unknown, researched, or not available (prerequisites, gates).
    pub fn set_research_target(&mut self, tech_id: &str) -> Result<(), PlayableError> {
        self.ensure_no_siege_battle()?;
        super::player_research::set_target(&mut self.state, tech_id)
    }

    /// `R-CLAUDE-D6-BADANIA-GRACZA-20261224`: command `enqueue_research_target` (web `enqueueOrSetPlayerResearchSlug`).
    pub fn enqueue_research_target(&mut self, tech_id: &str) -> Result<(), PlayableError> {
        self.ensure_no_siege_battle()?;
        super::player_research::enqueue(&mut self.state, tech_id)
    }

    /// `R-CLAUDE-D6-BADANIA-GRACZA-20261224`: command `dequeue_research_target` (web `dequeuePlayerResearchSlug`).
    pub fn dequeue_research_target(&mut self, tech_id: &str) -> Result<(), PlayableError> {
        self.ensure_no_siege_battle()?;
        super::player_research::dequeue(&mut self.state, tech_id)
    }

    /// `R-CLAUDE-D6-BADANIA-GRACZA-20261224`: command `reorder_research_plan` (web `reorderPlayerResearchQueue`).
    pub fn reorder_research_plan(
        &mut self,
        from_index: u64,
        to_index: u64,
    ) -> Result<(), PlayableError> {
        self.ensure_no_siege_battle()?;
        super::player_research::reorder(&mut self.state, from_index, to_index)
    }

    /// `R-CLAUDE-D6-BADANIA-GRACZA-20261224`: read-only research view of the human seat.
    pub fn human_research_view(
        &self,
    ) -> Result<super::player_research::HumanResearchView, PlayableError> {
        super::player_research::view(&self.state)
    }

    /// `R-CLAUDE-D6-BADANIA-GRACZA-20261224`: read-only answer of `get_human_research` (criterion K2).
    pub fn human_research_dto(
        &self,
    ) -> Result<super::player_research::HumanResearchDto, PlayableError> {
        super::player_research::dto(&self.state)
    }

    /// `R-CLAUDE-D6-BADANIA-GRACZA-20261224`: scenario setter for tests; puts the pool value directly (not produced
    /// by a turn). Tests that use it must say so.
    pub fn set_human_research_pool_for_scenario(&mut self, value: f64) {
        super::player_research::set_pool_for_scenario(&mut self.state, value);
    }

    /// P6-WIRE-WAR-R7K7-C: ustawia pule Pracy wlasciciela (takze gracza ludzkiego; `ownerPracaPool`).
    /// Wartosci NaN i nieskonczone sa odrzucane.
    pub fn set_owner_praca_pool(&mut self, owner: u64, value: f64) -> Result<(), PlayableError> {
        self.ensure_no_field_battle()?;
        if !value.is_finite() {
            return Err(PlayableError::NonFiniteEconomy);
        }
        self.state.economy.praca_pool_by_owner.insert(owner, value);
        Ok(())
    }

    fn is_human_owner(&self, owner: u64) -> bool {
        self.state
            .players
            .iter()
            .any(|p| p.is_human && p.id.get() == owner)
    }

    /// Ustawia pule surowcow stolicy gracza ludzkiego (scenariusz startowy/testowy).
    /// Wartosci NaN i nieskonczone sa odrzucane.
    pub fn set_capital_stock(&mut self, stock: StockRecord) -> Result<(), PlayableError> {
        self.ensure_no_field_battle()?;
        let city_id = self
            .capital_id_of_human()
            .ok_or(PlayableError::NoCityForReplace)?;
        if !stock.values().all(|amount| amount.is_finite()) {
            return Err(PlayableError::NonFiniteEconomy);
        }
        self.state.economy.city_stock.insert(city_id, stock);
        Ok(())
    }

    /// Ustawia stan zamiany jednostki (HP, typ, postep `battlesSurvived`/`parametryBonusProc`) dla
    /// scenariusza startowego/testowego, jak `set_human_treasury`. Jednostka musi istniec; wartosci
    /// NaN i nieskonczone sa odrzucane. Nie jest to zapis z bitwy: stan postepu ustawia wywolujacy.
    pub fn set_replace_unit_state(
        &mut self,
        unit_id: u64,
        state: PlayableReplaceUnit,
    ) -> Result<(), PlayableError> {
        if !self.state.units.iter().any(|unit| unit.id.get() == unit_id) {
            return Err(PlayableError::UnitNotFound(unit_id));
        }
        let finite = [
            state.hp,
            state.hp_max,
            state.battles_survived,
            state.parametry_bonus_proc,
        ]
        .into_iter()
        .flatten()
        .all(f64::is_finite);
        if !finite {
            return Err(PlayableError::NonFiniteEconomy);
        }
        self.state.economy.units.insert(unit_id, state);
        Ok(())
    }

    fn capital_id_of_human(&self) -> Option<u64> {
        self.state
            .cities
            .iter()
            .find(|city| city.owner_id == HUMAN_PLAYER_ID && city.is_capital)
            .map(|city| city.id.get())
    }

    /// P6-UNIT-REPLACE-L3 etap 2: komenda gracza "Zastap" przez adapter `replace_unit_wired`.
    /// Pieniadz z skarbca gracza, surowce z puli stolicy (jedyne miasto gracza w tym wycinku).
    /// `defs` = tabela definicji jednostek; `gate` = blokada z reguly pinu (np. limit super-jednostek).
    /// Odrzucenie zwraca `UnitReplaceRejected` i nie zmienia stanu.
    /// Zrodlem `defs` jest produkcyjna tabela `unit_replace_defs::production_replace_defs`
    /// (units.json + kategoria `categoryOf`, P6-UNIT-REPLACE-L3-DEFS).
    pub fn replace_unit(
        &mut self,
        unit_id: u64,
        new_type_id: &str,
        gate: Option<String>,
    ) -> Result<(), PlayableError> {
        let defs = self.replace_defs()?;
        self.replace_unit_with_defs(unit_id, new_type_id, &defs, gate)
    }

    /// Produkcyjna tabela definicji dla stanu gracza (P6-UNIT-REPLACE-L3-KOSZT). Zalozenia stanu
    /// jawnie: wlasciciel gracza = `params.civ_id` (macierz cywilizacji), tempo kosztu =
    /// `params.advanced.unit_cost_pace` (web `kosztJednostekPace`), trudnosc = etykieta
    /// `params.difficulty` (web `_menuDifficulty`; nieznana etykieta = blad, nie domyslna).
    fn replace_defs(&self) -> Result<BTreeMap<String, ReplaceUnitDef>, PlayableError> {
        let difficulty = replace_difficulty_of(&self.state.params.difficulty)?;
        Ok(production_replace_defs_for_civ(
            &self.state.params.civ_id,
            &self.state.params.advanced.unit_cost_pace,
            difficulty,
        ))
    }

    /// Wariant z jawnie podana tabela `defs` (wstrzykniecie w testach i scenariuszach L3).
    /// Logika identyczna z `replace_unit`; jedyna roznica to zrodlo definicji.
    pub fn replace_unit_with_defs(
        &mut self,
        unit_id: u64,
        new_type_id: &str,
        defs: &BTreeMap<String, ReplaceUnitDef>,
        gate: Option<String>,
    ) -> Result<(), PlayableError> {
        let unit_index = self
            .state
            .units
            .iter()
            .position(|unit| unit.id.get() == unit_id)
            .ok_or(PlayableError::UnitNotFound(unit_id))?;
        let unit = &self.state.units[unit_index];
        if unit.owner_id != HUMAN_PLAYER_ID {
            return Err(PlayableError::UnitNotOwned(unit_id));
        }
        let city_id = self
            .capital_id_of_human()
            .ok_or(PlayableError::NoCityForReplace)?;
        let replace_state = self
            .state
            .economy
            .units
            .get(&unit_id)
            .cloned()
            .unwrap_or_default();
        let mut target = UnitReplaceTarget {
            type_id: replace_state
                .type_id
                .clone()
                .unwrap_or_else(|| base_type_id(unit.kind).to_owned()),
            category: replace_state.category.clone(),
            hp: replace_state.hp,
            hp_max: replace_state.hp_max,
            ruch_left: f64::from(unit.movement),
            replace_used_this_turn: replace_state.replace_used_this_turn,
        };
        let mut city = ReplaceCity {
            treasury: self.state.economy.treasury,
            pool: self
                .state
                .economy
                .city_stock
                .get(&city_id)
                .cloned()
                .unwrap_or_default(),
        };
        // Postep zamienianej jednostki (web `u.battlesSurvived`, `u.parametryBonusProc`) wchodzi do HP
        // (`newMaxHp` i `oldMaxHp` z tej samej jednostki). Brak pola = 0, jak w web.
        let progress = ReplaceUnitProgress {
            parametry_bonus_proc: replace_state.parametry_bonus_proc,
            battles_survived: replace_state.battles_survived,
        };
        // Tryb gracza: bez synchronizacji hpMax (ta galaz nalezy do AI w web).
        match replace_unit_wired(
            &mut target,
            new_type_id,
            defs,
            &mut city,
            gate,
            false,
            progress,
        ) {
            UnitReplaceResult::Ok { .. } => {
                self.state.economy.treasury = city.treasury;
                self.state.economy.city_stock.insert(city_id, city.pool);
                self.state.economy.units.insert(
                    unit_id,
                    PlayableReplaceUnit {
                        type_id: Some(target.type_id),
                        category: target.category,
                        hp: target.hp,
                        hp_max: target.hp_max,
                        replace_used_this_turn: target.replace_used_this_turn,
                        // Postep nie zmienia sie przy zamianie (tylko model i odczyt; zapis = inne tematy).
                        battles_survived: replace_state.battles_survived,
                        parametry_bonus_proc: replace_state.parametry_bonus_proc,
                    },
                );
                // Adapter zeruje ruch_left (web: zamiana zuzywa ruch).
                self.state.units[unit_index].movement = MovementPoints::new(target.ruch_left);
                self.state.status = format!("Jednostka {unit_id} zamieniona na {new_type_id}.");
                Ok(())
            }
            UnitReplaceResult::Fail { reason, detail, .. } => {
                Err(PlayableError::UnitReplaceRejected { reason, detail })
            }
        }
    }

    pub fn advance_turn(&mut self) -> Result<(), PlayableError> {
        self.ensure_no_siege_battle()?;
        self.ensure_no_field_battle()?;
        // P6-ZWYCIESTWO-WIRING: po koncu gry koniec tury jest odrzucany zanim cokolwiek sie zmieni (pin main.ts:37997).
        if let Some(result) = self.state.koniec_gry {
            return Err(PlayableError::GameAlreadyOver(result));
        }
        let current_turn = self.state.turn;
        // Migawka przed przejsciem tury: blad fazy wojny cofa kolejke i stan wojny (brak polowicznego zuzycia).
        let queue_before = self.phase_queue.clone();
        let war_before = self.state.war.clone();
        // P6-WIRE-R7K7C (zarzut obrony r1): migawka ekonomii cofa przyrosty skarbcow/pul Pracy zastosowane przez
        // faze Diplomacy, gdy tura nie zostanie zaliczona (kolejka niekompletna).
        let economy_before = self.state.economy.clone();
        // D6-104: web keeps the human treasuries apart from `aiSkarbiecByOwner`, so an entry of a seat that is human
        // now (it was AI before) is not read by the web and is dropped here.
        let humans: Vec<u64> = self
            .state
            .players
            .iter()
            .filter(|p| p.is_human)
            .map(|p| p.id.get())
            .collect();
        for owner in humans {
            self.state.economy.ai_treasury_by_owner.remove(&owner);
        }
        // R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223 (K3): tick wycinek zmienia mape (las) i stan wycinek;
        // niekompletna kolejka faz cofa tez te zmiany.
        let map_before = self.state.map.clone();
        let clearing_before = self.hex_clearing.clone();
        // Migawka pol zwyciestwa: niekompletna kolejka faz (blad przejscia tury) cofa tez koniec gry i flage.
        // Sam blad sprawdzenia zwyciestwa nie cofa tury (semantyka pina, zob. faza Victory nizej).
        let koniec_before = self.state.koniec_gry;
        let koniec_stats_before = self.state.koniec_gry_stats.clone();
        let flag_before = self.state.gracz_kiedys_mial_miasto;
        let ever_owned_before = self.state.player_ever_owned_city.clone();
        // R-CLAUDE-TURA-AI-A-20261221: faza AI zmienia jednostki, miasta i kolejki Pracy; niekompletna kolejka
        // faz cofa tez te zmiany (brak polowicznego przejscia tury).
        let units_before = self.state.units.clone();
        let cities_before = self.state.cities.clone();
        let city_prod_before = self.state.city_prod_by_city.clone();
        // `R-CLAUDE-D6-BADANIA-GRACZA-20261224` (K7): the human research step writes the researched set; an incomplete
        // turn (or a failed step) restores it. The research pool and plan live in `economy`, restored by `economy_before`.
        let researched_before = self.state.stores.researched_techs_by_owner.clone();
        // D6-104: production completes buildings in the Ai phase; an incomplete turn restores them.
        let buildings_before = self.state.stores.buildings_by_city.clone();
        // D6-104: the tick of the Economy phase, consumed by production and growth after the research step.
        let mut city_turn = None;
        let mut phases = Vec::with_capacity(PHASE_COUNT);
        while let Some(entry) = self.phase_queue.peek_next() {
            if entry.turn() != current_turn {
                break;
            }
            let entry = self
                .phase_queue
                .pop_next()
                .expect("peeked event remains in queue");
            if entry.phase() == TurnPhase::Diplomacy {
                if let Err(error) = self.run_diplomacy_war_phase() {
                    self.phase_queue = queue_before;
                    self.state.war = war_before;
                    self.state.economy = economy_before;
                    return Err(error);
                }
            }
            // R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223 (K3): tick wycinek na fazie Economy (web `main.ts:38710`).
            if entry.phase() == TurnPhase::Economy {
                // R-CLAUDE-D6-TURA-EKONOMIA-20261231 (stage B1): the city economy tick runs before the hex clearings
                // (web `main.ts:38356` before `:38710`) and its banking writes the treasuries and city stock. This step
                // cannot fail; an error in the clearing step below restores the economy (snapshot `economy_before`).
                city_turn = Some(self.run_city_economy_phase());
                // Blad wejscia capu magazynu (etykieta trudnosci) zanim cokolwiek zmieni wycinki: cofa to samo co blad fazy
                // dyplomacji (kolejka, wojna, ekonomia), tura nie jest zaliczona.
                if let Err(error) = self.tick_hex_clearing() {
                    self.phase_queue = queue_before;
                    self.state.war = war_before;
                    self.state.economy = economy_before;
                    return Err(error);
                }
            }
            // R-RUSTPORT-P6-KAPITULACJA-Q1: blok N3 „TURA OBLEZENIA” (pin main.ts:38808-38872, `runWorldEndTurn`, po
            // ticku ekonomii) na fazie `SIEGE_TICK_PHASE` (= Economy): glod garnizonu, flaga kapitulacji,
            // `resolveSiegeSurrender`. Obrona r1 (Z4, D-KAP-3 r2): semantyka bledu jak w pinie — blok N3 jest w
            // `try { ... } catch (errSiege) { console.error('[Oblezenie] Blad atrycji:', errSiege) }`, wiec blad
            // kapitulacji jest logowany, petla miast konczy sie na nim, a tura TRWA (bez cofania tury i stanu).
            if entry.phase() == crate::domain::siege_surrender::SIEGE_TICK_PHASE {
                let report = crate::domain::siege_surrender::run_siege_turn(&mut self.state);
                if let Some((city, error)) = &report.error {
                    eprintln!("[Oblezenie] Blad atrycji (miasto {}): {error}", city.get());
                }
                self.last_siege_tick = report;
            }
            // D6-104: web banks the treasuries after the siege tick.
            if entry.phase() == TurnPhase::Economy {
                if let Some(tick) = city_turn.as_ref() {
                    self.bank_city_economy(tick);
                }
            }
            // P6-ZWYCIESTWO-WIRING: sprawdzenie zwyciestwa/porazki gracza na fazie Victory (pin main.ts:43441-43483).
            // Semantyka bledu jak w pinie: blad sprawdzenia jest logowany (pin: console.error w catch) i tura
            // trwa dalej; NIE cofa tury ani stanu wojny. Flaga i koniec gry zostaja nietkniete.
            if entry.phase() == TurnPhase::Victory {
                match self.evaluate_victory() {
                    Ok((flag, result, stats)) => {
                        self.state.gracz_kiedys_mial_miasto = flag;
                        // R-RUSTPORT-P4-364-AWAITING-SEAT-R1: ten sam punkt synchronizacji co flaga dla
                        // pozostalych wlascicieli (pin dopisuje przy zalozeniu/zdobyciu miasta; Rust nie ma
                        // produkcyjnej sciezki zalozenia, wiec wpis = wlasciciel ma miasto na koniec tury).
                        let owners: Vec<PlayerId> =
                            self.state.cities.iter().map(|c| c.owner_id).collect();
                        for owner in owners {
                            self.state.record_ever_owned_city(owner);
                        }
                        if self.state.koniec_gry.is_none() {
                            self.state.koniec_gry = result;
                            self.state.koniec_gry_stats = stats;
                        }
                    }
                    Err(error) => {
                        eprintln!("[Victory] Blad sprawdzania warunkow zwyciestwa: {error}");
                    }
                }
            }
            // R-CLAUDE-TURA-AI-A-20261221: tura AI (web `runWorldEndTurn`, faza AI `main.ts:40305-43050`):
            // adapter stanu -> planista -> wykonawca (budowa, ruch, zalozenie miasta, koniec tury).
            // Zakres i odstepstwa od weba: naglowek `ai_turn_exec.rs` (czesc B: atak, marsz, zakup, badania).
            if entry.phase() == TurnPhase::Ai {
                // Order of the end-of-turn research as in the web (`runWorldEndTurn`): the AI research selection
                // (main.ts:38990), then the human research step (`researchStep` on the human seat, main.ts:39013),
                // then the AI phase with recruitment and actions (main.ts:39800 and onward).
                // `R-CLAUDE-D6-BADANIA-GRACZA-20261224`: the AI research step was moved out of `run_ai_phase_session`
                // to make this order explicit. The AI research step writes the AI pools and the AI research state
                // (`stores`), so on a failed human step the AI research changes are rolled back with the rest.
                let stores_before_ai = self.state.stores.clone();
                let researched_ai =
                    crate::domain::ai_turn_exec::run_ai_phase_research(&mut self.state);
                if let Err(error) = crate::domain::player_research::run_turn_step(&mut self.state) {
                    // R-CLAUDE-D6-BADANIA-GRACZA-20261224 (round 3, F2): a failed human step rolls back the same snapshots
                    // as an incomplete phase queue (below). The phases before this one (Diplomacy, the Economy tick of the
                    // hex clearings and the siege tick) have already changed the map, the clearings, the cities and the
                    // units, so restoring only the queue, war, economy and stores is not enough. The AI research writes
                    // `stores` (`ai_research_current_by_owner`), so the whole `stores` snapshot is restored here.
                    self.phase_queue = queue_before;
                    self.state.war = war_before;
                    self.state.economy = economy_before;
                    self.state.stores = stores_before_ai;
                    self.state.koniec_gry = koniec_before;
                    self.state.koniec_gry_stats = koniec_stats_before.clone();
                    self.state.gracz_kiedys_mial_miasto = flag_before;
                    self.state.player_ever_owned_city = ever_owned_before;
                    self.state.units = units_before;
                    self.state.cities = cities_before;
                    self.state.city_prod_by_city = city_prod_before;
                    self.state.map = map_before;
                    self.hex_clearing = clearing_before;
                    return Err(error);
                }
                // D6-104: web order after the research step: per city production (`main.ts:39765`), population
                // growth (`:39930`), Work upkeep (`:39967`), all before the AI actions of the next turn.
                if let Some(tick) = city_turn.take() {
                    use crate::domain::turn_economy_loop::session;
                    session::run_city_production(&mut self.state, &tick);
                    session::run_population_growth(&mut self.state, &tick);
                    session::pay_praca_upkeep(&mut self.state, &tick);
                }
                self.last_ai_phase = crate::domain::ai_turn_exec::run_ai_phase_after_research(
                    &mut self.state,
                    researched_ai,
                );
                // Web `finalizeCityFounding` (`main.ts:16172`): miasto zalozone w fazie AI konczy wycinke na heksie.
                self.end_clearings_under_cities();
            }
            // P6-UNIT-REPLACE-L3 (kryterium 3c): PUNKT PODPIECIA AI-zamiany jednostek (`ai_replace_*`)
            // na fazie TurnPhase::Ai. Galaz celowo nie wykonuje nic: stan ekonomii zamiany (skarbiec,
            // pule miast, stan jednostek) jest juz w PlayableState.economy (etap 2), ale brakuje
            // definicji jednostek (produkcyjne zrodlo ReplaceUnitDef) i limitu udzialu AI; atrapa bylaby
            // falszywym dowodem wiringu. Decyzja zakresu: zob. runs/R-RUSTPORT-P6-UNIT-REPLACE-L3-Q1.
            phases.push(entry.phase());
        }
        if phases.len() != PHASE_COUNT {
            self.state.koniec_gry = koniec_before;
            self.state.koniec_gry_stats = koniec_stats_before;
            self.state.gracz_kiedys_mial_miasto = flag_before;
            self.state.player_ever_owned_city = ever_owned_before;
            self.state.economy = economy_before;
            self.state.stores.researched_techs_by_owner = researched_before;
            self.state.stores.buildings_by_city = buildings_before;
            self.state.units = units_before;
            self.state.cities = cities_before;
            self.state.city_prod_by_city = city_prod_before;
            self.state.map = map_before;
            self.hex_clearing = clearing_before;
            return Err(PlayableError::TurnPhaseQueueIncomplete {
                expected: PHASE_COUNT,
                actual: phases.len(),
            });
        }
        self.state.turn = self.state.turn.saturating_add(1);
        self.state.phase = TurnPhase::PlayerActions;
        self.state.last_advanced_phases = phases;
        self.state.selected_unit_id = None;
        // P4-1H Q4: web `movedByPlayerThisTurn.clear()` tuz przed odnowieniem ruchu (`main.ts:38144-38146`).
        self.state.moved_by_player_this_turn.clear();
        self.state.clear_forest_under_cities();
        for unit in &mut self.state.units {
            unit.selected = false;
            unit.movement = unit.movement_max;
        }
        // Web `main.ts:38141-38147`: `healInconsistentUnits` drops the lock of a siege that is over, then units
        // locked on a siege keep zero movement.
        let besieged = &self.state.oblegane;
        self.state
            .oblega_city_by_unit
            .retain(|_, city| besieged.contains(city));
        for unit in &mut self.state.units {
            if self.state.oblega_city_by_unit.contains_key(&unit.id) {
                unit.movement = MovementPoints::new(0.0);
            }
        }
        for replace_state in self.state.economy.units.values_mut() {
            replace_state.replace_used_this_turn = false;
        }
        // R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223: koniec tury zatwierdza wpisy budowy (web `commitTurn`, main.ts:38207).
        self.commit_improvement_turn();
        self.enqueue_turn_phases(self.state.turn);
        self.state.status = format!("Tura {} rozpoczęta.", self.state.turn);
        // D6-52: web `refreshFog` at end of turn (`main.ts:13475-13479`).
        self.refresh_diplomatic_discovery()?;
        // R-CLAUDE-PM-DISPLAYNAME-A (obrona r2): faza AI zaklada miasta, a zdobycie zmienia wlasciciela;
        // web liczy `ownerDiploLabel` przy kazdym odczycie, wiec cache etykiet odswiezamy po przejsciu tury.
        self.state.refresh_owner_labels();
        Ok(())
    }

    /// D6-52: refresh of the persistent contacts of the active seat
    /// (web `refreshFog` -> `updateDiplomaticDiscovery`, `main.ts:22528`). Zwraca `true` przy nowym kontakcie.
    pub fn refresh_diplomatic_discovery(&mut self) -> Result<bool, PlayableError> {
        refresh_discovered(&mut self.state, &self.fog, true).map_err(PlayableError::WarTurn)
    }

    /// D6-52 (r2, A2/A6): refresh BEFORE the start and load snapshot
    /// (web `refreshFog` przed `initDiplomaticContactSnapshot`, `main.ts:11008-11009` i `:46152-46153`). Odkrycie
    /// zapisuje sie do `diplomaticallyDiscoveredOwners`, ale NIE tworzy formalnego kontaktu (`tracking` jeszcze
    /// nie gotowe w webie, `checkNewDiplomaticContacts` wraca wczesnie).
    pub fn init_diplomatic_discovery(&mut self) -> Result<bool, PlayableError> {
        refresh_discovered(&mut self.state, &self.fog, false).map_err(PlayableError::WarTurn)
    }

    /// D6-52: command `declare_war` (web `playerDeclareWarOnOwner`,
    /// pin `07d2fbd72`, `main.ts:13152-13186`). Refusals (peace, no contact) come before any state change;
    /// bledy argumentow tez bez zmiany stanu (migawka cofana przy kazdym bledzie).
    pub fn declare_war(&mut self, declarer: u64, target: u64) -> Result<(), PlayerWarError> {
        let me = self.fog.active_seat;
        if declarer != me.get() {
            return Err(PlayerWarError::Rejected(format!(
                "declarer {declarer} nie jest aktywnym fotelem {} (web ME())",
                me.get()
            )));
        }
        let target_id = PlayerId::new(target);
        if target_id == me {
            return Err(PlayerWarError::Rejected(
                "cel wypowiedzenia jest wypowiadajacym".to_owned(),
            ));
        }
        match self.state.players.iter().find(|p| p.id == target_id) {
            None => {
                return Err(PlayerWarError::Rejected(format!(
                    "nieznany wlasciciel {target} (barbarzynca nie istnieje w PlayableState)"
                )))
            }
            Some(player) if player.is_human => {
                return Err(PlayerWarError::Rejected(format!(
                    "owner {target} is a player seat; declaration between seats is out of scope"
                )))
            }
            Some(_) => {}
        }
        // Pair already at war: explicit refusal before the snapshot, no state change (K5, round 3 item 1).
        if self
            .state
            .war
            .diplomacy
            .relation(me, target_id)
            .is_some_and(|r| r.status == RelationStatus::War)
        {
            return Err(PlayerWarError::Refused(PlayerWarRefusal::AlreadyAtWar));
        }
        // No contact refresh before the refusal check (r2, defence objection 7): web `playerDeclareWarOnOwner`
        // (main.ts:13152-13165) checks `getDiplomaticContacts()`, i.e. the set saved by the last `refreshFog`.
        // Contacts from the current vision are added at the moments listed (move, founding and capture of a city, end of
        // turn, load, start), not at the declaration itself. The snapshot restores the state on every refusal.
        let snapshot = self.state.clone();
        let result = self.declare_war_steps(me, target_id);
        if result.is_err() {
            self.state = snapshot;
        }
        result
    }

    /// Web steps of `playerDeclareWarOnOwner` after argument validation. Order as in the pin:
    /// odmowa pokoju, odmowa kontaktu, (a) kara i odwet, (b) zerwanie umow, (b') obowiazki sojusznikow,
    /// (c) relacja wojny, (d) przyczyna i flaga agresora, pruneTribute, karta wydarzenia, pruneInvalid.
    /// Kroki (a)-(d) wykonuje wylacznie [`declare_war_by_player`] (`diplomacy_player_war.rs`); tu tylko
    /// zapis zwrotny stanu wojny i krok (b') przez `after_treaties`.
    /// Pominiete wzgledem pina (poza zakresem, opisane w raporcie): `updateDiplomacyAudience`/`updateDiplomacyPanel`,
    /// hinty i UI (`showHintMessage` przy pruneInvalid, komunikat wypowiedzenia).
    fn declare_war_steps(&mut self, me: PlayerId, target: PlayerId) -> Result<(), PlayerWarError> {
        let turn = f64::from(self.state.turn);
        let to_rejected = |error: String| PlayerWarError::Rejected(error);
        let inputs = build_war_inputs(&self.state, &self.state.war)
            .map_err(|error| to_rejected(error.to_string()))?;
        let config =
            production_config(&self.state).map_err(|error| to_rejected(error.to_string()))?;
        let facts = Self::alliance_facts(&self.state, &inputs, &config, turn)
            .map_err(|error| to_rejected(error.to_string()))?;

        // Refusals: web checks peace first (main.ts:13153), then contact (main.ts:13158-13165).
        let (me_i, target_i) = (me.get() as i64, target.get() as i64);
        if facts.peace_locked.contains(&pair_key(me_i, target_i)) {
            return Err(PlayerWarError::Refused(PlayerWarRefusal::PeaceLocked));
        }
        if !inputs.contacts.contains(&target_i) {
            return Err(PlayerWarError::Refused(PlayerWarRefusal::NoContact));
        }

        let before_meta =
            read_pair_meta(&self.state.war).map_err(|e| to_rejected(e.to_string()))?;
        let before_inbox = read_inbox(&self.state.war).map_err(|e| to_rejected(e.to_string()))?;
        let mut td = TruceDiplomacy::new();
        td.diplomacy = self.state.war.diplomacy.clone();
        td.pair_meta = before_meta.clone();
        td.humans = inputs
            .human_ids
            .iter()
            .map(|&h| PlayerId::new(h as u64))
            .collect();
        td.inbox = before_inbox;
        td.turn = turn;
        let mut cred = CredibilityRegistry::from_meta(&self.state.war.opaque)
            .map_err(|e| to_rejected(e.to_string()))?;
        let cred_before = cred.clone();
        let difficulty = inputs.dipl.difficulty;
        let mut aggressor_meta = Map::new();
        for key in [KEY_AGGRESSOR_FLAG, KEY_CASUS_BELLI] {
            if let Some(v) = self.state.war.opaque.get(key) {
                aggressor_meta.insert(key.to_owned(), v.clone());
            }
        }
        let mut aggressor = AggressorEngineState::from_save_meta(&Value::Object(aggressor_meta));

        // Kroki (a)-(d) w `declare_war_by_player`. Krok (b') dostaje zapis zwrotny (a)-(b) i wykonuje
        // obowiazki sojusznikow na stanie wojny PRZED zmiana relacji (c).
        let state = &mut self.state;
        let facts_ref = &facts;
        let inputs_ref = &inputs;
        declare_war_by_player(
            &mut td,
            &mut cred,
            &mut aggressor,
            difficulty,
            me,
            target,
            false,
            turn,
            |td, cred| -> Result<(), PlayerWarError> {
                state.war.diplomacy = td.diplomacy.clone();
                for (pair, meta) in &td.pair_meta {
                    if before_meta.get(pair) != Some(meta) {
                        write_pair_meta(&mut state.war, *pair, meta.clone())
                            .map_err(|e| to_rejected(e.to_string()))?;
                    }
                }
                let kept: BTreeSet<String> = td.inbox.iter().map(|o| o.id.clone()).collect();
                if let Some(Value::Array(rows)) = state.war.opaque.get_mut(KEY_INBOX) {
                    rows.retain(|r| {
                        r.get("id")
                            .and_then(Value::as_str)
                            .is_some_and(|id| kept.contains(id))
                    });
                }
                cred.store_changes(&cred_before, &mut state.war.opaque);
                // (b') web `applyAllianceObligationsOnWar(ME, owner)` (main.ts:13170): PRZED zmiana relacji.
                let report = apply_alliance_obligations_on_war(
                    &mut state.war,
                    facts_ref,
                    me_i,
                    target_i,
                    turn,
                )
                .map_err(|e| to_rejected(e.to_string()))?;
                for join in &report.joined {
                    record_join_war_card(&mut *state, inputs_ref, join);
                }
                td.diplomacy = state.war.diplomacy.clone();
                Ok(())
            },
        )?;

        // Zapis zwrotny (c) i (d): relacja, sync hamulca, flaga agresora i przyczyna.
        self.state.war.diplomacy = td.diplomacy;
        sync_brake_at_war_from_relations(&mut self.state.war);
        let saved = aggressor.to_save_meta();
        for key in [KEY_AGGRESSOR_FLAG, KEY_CASUS_BELLI] {
            if let Some(v) = saved.get(key) {
                self.state.war.opaque.insert(key.to_owned(), v.clone());
            }
        }

        // Web `pruneTributeNegotiationsBetween(ME, owner)` (main.ts:13179). The negotiation table holds WEB ids,
        // so both owners are converted from Rust numbering here.
        prune_tribute_between(
            &mut self.state.war.opaque,
            web_owner_id(me_i),
            web_owner_id(target_i),
        )
        .map_err(to_rejected)?;
        // Karta wydarzenia (web `recordWarDeclarationEvent(ME, owner)`, main.ts:13180, bez powodu).
        let at_war_with_me = war_partners(&self.state.war, me_i);
        record_war_card(
            &mut self.state,
            &inputs,
            me_i,
            target_i,
            &at_war_with_me,
            None,
        );
        // Web `pruneInvalidNegotiations()` (main.ts:13181). Hinty (`showHintMessage`) poza zakresem portu.
        let diplomacy = self.state.war.diplomacy.clone();
        let city_states: BTreeSet<i64> = self
            .state
            .start_plan
            .as_ref()
            .map(|plan| {
                plan.simplified_diplomacy_owners
                    .iter()
                    .chain(plan.typ_city_copy_owners.iter())
                    .map(|p| p.get() as i64)
                    .collect()
            })
            .unwrap_or_default();
        // The closures below receive WEB ids (the entries of the negotiation table). This is the single place
        // where they are converted to Rust numbering (`rust_owner_id`), for war relations, city-states and eliminations.
        // Web `getDiploRelation(...).status === 'wojna'`; no entry = neutral (not war).
        let is_at_war = |a: i64, b: i64| match (
            u64::try_from(rust_owner_id(a)),
            u64::try_from(rust_owner_id(b)),
        ) {
            (Ok(a), Ok(b)) => diplomacy
                .relation(PlayerId::new(a), PlayerId::new(b))
                .is_some_and(|r| r.status == RelationStatus::War),
            _ => false,
        };
        let is_city_state = |owner: i64| city_states.contains(&rust_owner_id(owner));
        // Web `eliminatedOwners`: the persistent set from the save (`eliminacja.rs` returns Rust ids). As in web,
        // an eliminated owner stays in `state.players`.
        let eliminated = read_eliminated(&self.state.war.opaque).map_err(to_rejected)?;
        let is_eliminated = |owner: i64| eliminated.contains(&rust_owner_id(owner));
        prune_invalid(
            &mut self.state.war.opaque,
            &NegotiationWorld {
                turn,
                is_eliminated: &is_eliminated,
                is_at_war: &is_at_war,
                is_city_state: &is_city_state,
            },
        )
        .map_err(to_rejected)?;
        Ok(())
    }

    /// P6-WIRE-WAR-PIPELINE: jedyne wywolanie `run_war_turn` (faza Diplomacy).
    /// R-CLAUDE-D6-WOJNA-HAMULEC-20261223: deklaracje hamulca stosuja skutki webu (relacja War, traktaty,
    /// wojnaOdTury, przyczyna hamulec) przez `brake_war_effects`; `at_war` hamulca jest odtwarzany z relacji.
    fn run_diplomacy_war_phase(&mut self) -> Result<(), PlayableError> {
        sync_brake_at_war_from_relations(&mut self.state.war);
        let inputs = build_war_inputs(&self.state, &self.state.war)
            .map_err(|error| PlayableError::WarTurn(error.to_string()))?;
        let config = production_config(&self.state)
            .map_err(|error| PlayableError::WarTurn(error.to_string()))?;
        let turn = f64::from(self.state.turn);
        let mut ctx = WarTurnContext {
            war: &mut self.state.war,
            turn,
            inputs: &inputs,
            config: &config,
        };
        let report =
            run_war_turn(&mut ctx).map_err(|error| PlayableError::WarTurn(error.to_string()))?;
        // Fakty sojuszy liczone tylko przy faktycznej deklaracji (bez par brak wejsc mocy i blokad).
        if !report.declarations.is_empty() {
            let facts = Self::alliance_facts(&self.state, &inputs, &config, turn)
                .map_err(|error| PlayableError::WarTurn(error.to_string()))?;
            // Web `processDiploCrisisQueue` po kazdej parze: skutki (kroki 1-5), potem karta `recordWarDeclarationEvent`.
            // Karta idzie po kazdej parze, bo jej podtytul liczy wrogow z relacja `wojna` juz po tej deklaracji.
            for declaration in &report.declarations {
                let effects = apply_brake_war_declaration(
                    &mut self.state.war,
                    &facts,
                    declaration.declarer,
                    declaration.victim,
                    turn,
                )
                .map_err(|error| PlayableError::WarTurn(error.to_string()))?;
                // Web `joinAllyToWar` zapisuje karte dolaczenia w trakcie skutkow pary; karta hamulca idzie po nich
                // (`unshift`), wiec zostaje nad nimi.
                for join in &effects.joined {
                    record_join_war_card(&mut self.state, &inputs, join);
                }
                record_brake_war_card(
                    &mut self.state,
                    &inputs,
                    declaration.declarer,
                    declaration.victim,
                );
            }
        }
        // P6-WIRE-R7K7C (#106): przyrosty skarbcow i pul Pracy z krokow D1-D7 (raport `dipl`) stosowane do
        // stanu gry, jak web `ownerTreasury`/`setOwnerPracaPool` w pinie. Blad = zero zmian w ekonomii
        // (walidacja przed zapisem); migawka wojny cofa `advance_turn` przy bledzie tej fazy.
        apply_dipl_deltas_to_state(
            &mut self.state,
            &report.dipl.treasury_deltas,
            &report.dipl.praca_deltas,
        )
        .map_err(|error| PlayableError::WarTurn(error.to_string()))?;
        Ok(())
    }

    /// Fakty sojuszy dla skutkow hamulca (web: `objectivePowerForOwner`, `peacefulArchetypeForOwner`,
    /// `isPeaceLockedBetween`, `empireEpochForOwner`, `isHuman`). Moc i blokady liczone raz na poczatku fazy;
    /// web przelicza je w trakcie kolejki (zakres odstepstwa w raporcie).
    fn alliance_facts(
        state: &PlayableState,
        inputs: &WarTurnInputs,
        config: &WarTurnConfig,
        turn: f64,
    ) -> Result<AllianceFacts, WarTurnError> {
        let power = objective_power_by_owner(state)
            .ok_or_else(|| WarTurnError::DiplStep("moc obiektywna niedostepna".to_owned()))?;
        let mut owner_ids: BTreeSet<i64> = inputs.owner_facts.keys().copied().collect();
        owner_ids.extend(inputs.human_ids.iter().copied());
        owner_ids.insert(inputs.me_id);
        let ids: Vec<i64> = owner_ids.iter().copied().collect();
        let mut pairs: Vec<PairKey> = Vec::new();
        for (i, &a) in ids.iter().enumerate() {
            for &b in &ids[i + 1..] {
                pairs.push(pair_key(a, b));
            }
        }
        let epochs = inputs.epochs.clone();
        // Brak wejsc blokad (`peace_locks` = None) tylko bez miast AI, a wtedy nie ma deklaracji: zbior pusty.
        let peace_locked = match inputs.peace_locks.as_ref() {
            Some(locks) => peace_locked_set(
                &pairs,
                &locks.forced_era_locks,
                |o| epochs.get(&o).copied().unwrap_or(0.0) as i64,
                &locks.meta_by_pair,
                turn,
            ),
            None => BTreeSet::new(),
        };
        let peaceful = state
            .players
            .iter()
            .filter(|p| p.id.get() as i64 != inputs.me_id)
            .filter(|p| peaceful_archetype_for_owner(state, p.id))
            .map(|p| p.id.get() as i64)
            .collect();
        Ok(AllianceFacts {
            me_id: inputs.me_id,
            human_ids: inputs.human_ids.iter().copied().collect(),
            barbarians: inputs
                .owner_facts
                .iter()
                .filter(|(_, f)| f.is_barbarian)
                .map(|(id, _)| *id)
                .collect(),
            multiwar_enabled: config.multiwar_enabled,
            epochs,
            power,
            peaceful,
            peace_locked,
        })
    }

    /// P6-ZWYCIESTWO-WIRING: warunki zwyciestwa/porazki gracza (pin main.ts:43441-43483, gracz = fotel czlowieka).
    /// Zwraca nowa flage `graczKiedysMialMiasto` (zapisana wczesniejsza albo miasto gracza teraz) i wynik.
    /// Rakieta nigdy nie jest ustawiana (parytet z pinem), wiec nauka pozostaje nieosiagalna przy
    /// `NAUKA_WYMAGA_RAKIETY`; `wszystkieTechZbadane` przekazywane jako false (bez wplywu na wynik).
    fn evaluate_victory(
        &self,
    ) -> Result<(bool, Option<VictoryResult>, Option<GameEndStats>), PlayableError> {
        let state = &self.state;
        let gracz = HUMAN_PLAYER_ID.get() as i64;
        let (powers, era) = victory_power_inputs(state)?;
        let potega = *powers.get(&gracz).ok_or_else(|| {
            PlayableError::VictoryCheck("brak mocy gracza w wejsciu warunkow".to_owned())
        })?;
        let potegi: Vec<f64> = powers.values().copied().collect();
        let input = VictoryTurnInput {
            city_owner_ids: state
                .cities
                .iter()
                .map(|c| c.owner_id.get() as i64)
                .collect(),
            gracz,
            flaga_zapisana: state.gracz_kiedys_mial_miasto,
            potega_gracza: potega,
            potegi_wszystkich: potegi.clone(),
            gracz_era: era,
            ostatnia_epoka: OSTATNIA_EPOKA_GRY_V1,
        };
        let (flag, result) =
            victory_turn_decision_for_mode(&input, &state.params.advanced.victory_mode);
        // D3-75: end-of-game screen data at the moment of the decision. The web increments `turn` BEFORE the victory
        // check (gra/src/main.ts:38156 `turn++`, then checkVictory and buildVictoryScreenData({ turn }) at main.ts:43486-43493),
        // so the shown turn is the number after the increment. Here `state.turn` is incremented only at the end of
        // advance_turn (after the Victory phase), hence `+ 1` to match the web value.
        let stats = result.map(|_| GameEndStats {
            tura: state.turn.saturating_add(1),
            udzial_mocy: power_share(potega, &potegi),
            // The human era is derived from the start era, not read from state (KNOWN_GAPS[0] in turn_war_epoch.rs),
            // so no era is stored here and the DTO names `epoka` as a gap. `era` still feeds the victory check above.
            epoka: None,
            cywilizacja: state
                .players
                .iter()
                .find(|player| player.is_human)
                .map(|player| player.civilization.clone())
                .unwrap_or_default(),
        });
        Ok((flag, result, stats))
    }

    fn enqueue_turn_phases(&mut self, turn: u32) {
        for phase in TurnPhase::all() {
            self.phase_queue
                .enqueue(turn, *phase, event_for_phase(turn, *phase));
        }
    }
}

/// R-RUSTPORT-P4-SAVE-LOAD-BRIDGE-Q1: blad zapisu albo wczytania sesji [`PlayableGame`].
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum PlayableSaveError {
    /// Zapis w trakcie bitwy oblezniczej (stan bitwy `SiegeLoop`/`ProdBody` nie jest zapisywany; dlug DL-SLB-1).
    SiegeBattleInProgress { city_id: u64 },
    /// Stan nie daje poprawnego `GameStateDto` (rzut stanu do formatu zapisu).
    Projection(String),
    /// Tekst zapisu odrzucony przez produkcyjny loader `zapis_loader::load_save_snapshot`.
    Load(String),
    /// Zapis bez ciala sesji (`playable`): np. zapis samego `GameStateDto` sprzed tego tematu.
    MissingPlayableSession,
    /// Serializacja zapisu do JSON nie powiodla sie.
    Serialize(String),
}

impl fmt::Display for PlayableSaveError {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::SiegeBattleInProgress { city_id } => write!(
                formatter,
                "save_game: bitwa obleznicza miasta {city_id} trwa (zapis w trakcie bitwy nie jest obslugiwany)"
            ),
            Self::Projection(error) => write!(formatter, "save_game: stan nie daje zapisu: {error}"),
            Self::Load(error) => write!(formatter, "load_game: {error}"),
            Self::MissingPlayableSession => {
                formatter.write_str("load_game: zapis nie ma ciala sesji (klucz `playable`)")
            }
            Self::Serialize(error) => write!(formatter, "save_game: serializacja: {error}"),
        }
    }
}

impl Error for PlayableSaveError {}

/// R-RUSTPORT-P4-SAVE-LOAD-BRIDGE-Q1: jawne pominiecia i zmiany przy wczytaniu sesji (nic nie jest ciche).
#[cfg(not(test))]
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct PlayableLoadReport {
    /// Migracje przy wczytaniu (`SaveSnapshot::migrate_on_load`, web `main.ts:46566-46573`).
    pub migration: super::save_migrations::LoadMigrationReport,
    /// Pominiecia planow marszu (`restore_playable_planned_marches`).
    pub planned_marches: super::save_load::PlannedMarchRestoreReport,
    /// Pominiecia oblezen i cudow (`restore_playable_siege_wonders`).
    pub siege_wonders: super::save_load::SiegeWonderRestoreReport,
}

/// R-RUSTPORT-P4-SAVE-LOAD-BRIDGE-Q1 (D-SLB-2): rzut [`PlayableState`] na `GameStateDto` - wymagany, walidowany
/// stan formatu zapisu v2 i nosnik migracji przy wczytaniu. Cywilizacje = gracze stanu plus kazdy inny wlasciciel
/// miasta/jednostki (rosnaco po id; nazwa gracza albo `owner-<id>`), miasta i jednostki w kolejnosci stanu, wojna
/// z `state.war`.
pub fn playable_state_projection(
    state: &PlayableState,
) -> Result<super::GameStateDto, PlayableSaveError> {
    use super::{
        CityDto, CivilizationDto, MapDto, TerrainDto, TileDto, TurnDto, UnitDto, UnitKindDto,
    };
    fn err(error: &dyn fmt::Display) -> PlayableSaveError {
        PlayableSaveError::Projection(error.to_string())
    }
    let tiles = state
        .map
        .tiles
        .iter()
        .map(|tile| {
            let terrain = match tile.terrain {
                PlayableTerrain::Grassland => TerrainDto::Grassland,
                PlayableTerrain::Plains => TerrainDto::Plains,
                PlayableTerrain::Hills => TerrainDto::Hills,
                PlayableTerrain::Mountains => TerrainDto::Mountains,
                PlayableTerrain::Desert => TerrainDto::Desert,
                PlayableTerrain::Polar => TerrainDto::Polar,
                PlayableTerrain::ShallowWater => TerrainDto::ShallowWater,
                PlayableTerrain::Water => TerrainDto::Water,
            };
            TileDto::new(tile.position, terrain).with_forest(tile.forest)
        })
        .collect();
    let map = MapDto::new(state.map.width, state.map.height, tiles).map_err(|e| err(&e))?;
    let mut owners: BTreeSet<PlayerId> = state.players.iter().map(|p| p.id).collect();
    owners.extend(state.cities.iter().map(|c| c.owner_id));
    owners.extend(state.units.iter().map(|u| u.owner_id));
    let mut civilizations = Vec::with_capacity(owners.len());
    for owner in owners {
        let name = state
            .players
            .iter()
            .find(|p| p.id == owner && !p.name.trim().is_empty())
            .map_or_else(|| format!("owner-{}", owner.get()), |p| p.name.clone());
        let cities = state
            .cities
            .iter()
            .filter(|c| c.owner_id == owner)
            .map(|c| c.id)
            .collect();
        let units = state
            .units
            .iter()
            .filter(|u| u.owner_id == owner)
            .map(|u| u.id)
            .collect();
        civilizations.push(CivilizationDto::new(owner, name, cities, units).map_err(|e| err(&e))?);
    }
    let cities = state
        .cities
        .iter()
        .map(|c| CityDto::new(c.id, c.owner_id, c.name.clone(), c.position, c.population))
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| err(&e))?;
    let units = state
        .units
        .iter()
        .map(|u| {
            let kind = match u.kind {
                PlayableUnitKind::Warrior => UnitKindDto::Warrior,
            };
            UnitDto::new(u.id, u.owner_id, kind, u.position)
        })
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| err(&e))?;
    let turn = TurnDto::new(state.turn).map_err(|e| err(&e))?;
    let projection =
        super::GameStateDto::new(map, civilizations, cities, units, turn).map_err(|e| err(&e))?;
    Ok(projection.with_war_turn_state(state.war.clone()))
}

// `cfg(not(test))`: `save_load` i `zapis_loader` sa w `domain/mod.rs` bramkowane `#[cfg(not(test))]` (testy
// integracyjne laduja je przez `#[path]`), wiec sciezka zapisu sesji istnieje tylko w budowie nie-testowej.
#[cfg(not(test))]
impl PlayableGame {
    /// R-RUSTPORT-P4-SAVE-LOAD-BRIDGE-Q1: zapis sesji, web `buildSaveGameSnapshot` (`main.ts:37171-37460` @ `07d2fbd72`).
    /// Klucze w formacie weba wypelniaja istniejace `with_playable_*` (U1): `plannedMarches`/`autoMarch`
    /// (`:37244`), `citySiege` + `meta.placedWorldWonders` (`:37450`), `exploredByHuman` (`:37229-37239`),
    /// `activeHumanOwnerId` (`:37242`, U5); reszta stanu w ciele `playable` (D-SLB-1). Kolejka faz = `event_queue`
    /// snapshotu; `rng` = `Rng::from_seed(params.seed)` (web `seed: _gameSeed`, `:37236`).
    /// Zapis w trakcie bitwy oblezniczej jest odrzucany (DL-SLB-1).
    pub fn save_snapshot(&self) -> Result<SaveSnapshot, PlayableSaveError> {
        if let Some(battle) = &self.siege_battle {
            return Err(PlayableSaveError::SiegeBattleInProgress {
                city_id: battle.city_id,
            });
        }
        let projection = playable_state_projection(&self.state)?;
        let war = projection.war_turn_state().clone();
        let mut body = self.state.clone();
        body.war = WarTurnState::default();
        body.planned_marches.clear();
        body.march_attack_targets.clear();
        // Web: a save made from the window stores the state after the plan was cleared; the window itself is not saved.
        body.field_battle = None;
        body.march_stop_notified.clear();
        body.march_stop_detail.clear();
        body.moved_by_player_this_turn.clear();
        body.oblegane.clear();
        body.siege_machines_ready.clear();
        body.placed_world_wonders.clear();
        body.capture_events = crate::domain::city_capture_apply::PlayableCaptureEvents::default();
        body.selected_unit_id = None;
        for unit in &mut body.units {
            unit.selected = false;
        }
        Ok(SaveSnapshot::new(
            projection,
            self.phase_queue.clone(),
            super::Rng::from_seed(self.state.params.seed),
        )
        .with_war_turn_state(war)
        .with_playable_planned_marches(&self.state)
        .with_playable_siege_wonders(&self.state)
        .with_playable_explored_by_human(&self.fog)
        .with_active_human_owner_id(Some(self.fog.active_seat.get()))
        .with_playable_session(Some(SavedPlayableSession {
            state: body,
            siege_battles_started: self.siege_battles_started,
            pending_improvements_turn: self
                .pending_improvements
                .to_save()
                .into_iter()
                .map(|e| SavedPendingImprovement {
                    hex_key: e.hex_key,
                    key: e.key,
                    koszt_praca: e.koszt_praca,
                    action: e.action,
                })
                .collect(),
            hex_clearing_states: self
                .hex_clearing
                .iter()
                .map(|(hk, st)| {
                    (
                        hk.clone(),
                        SavedHexClearing {
                            q: st.q,
                            r: st.r,
                            turns_left: st.turns_left,
                            praca_per_turn: st.praca_per_turn,
                            owner_id: st.owner_id,
                        },
                    )
                })
                .collect(),
        })))
    }

    /// R-RUSTPORT-P4-SAVE-LOAD-BRIDGE-Q1: [`Self::save_snapshot`] jako tekst JSON (komenda mostu `SaveGame`).
    pub fn save_json(&self) -> Result<String, PlayableSaveError> {
        let snapshot = self.save_snapshot()?;
        serde_json::to_string(&snapshot).map_err(|e| PlayableSaveError::Serialize(e.to_string()))
    }

    /// R-RUSTPORT-P4-SAVE-LOAD-BRIDGE-Q1: wczytanie z tekstu wylacznie produkcyjnym loaderem
    /// `zapis_loader::load_save_snapshot` (migracje w srodku), potem [`Self::from_save_snapshot`].
    pub fn load_json(text: &str) -> Result<(Self, PlayableLoadReport), PlayableSaveError> {
        let (snapshot, migration) = super::zapis_loader::load_save_snapshot(text)
            .map_err(|e| PlayableSaveError::Load(e.to_string()))?;
        Self::from_save_snapshot(&snapshot, migration)
    }

    /// R-RUSTPORT-P4-SAVE-LOAD-BRIDGE-Q1: odtworzenie sesji z ZMIGROWANEGO snapshotu, kolejnosc jak web
    /// `restoreGameFromSave` (`main.ts:46225-47400`): stan z ciala `playable`, wojna z `state.war` snapshotu,
    /// pozycje jednostek przeniesionych przez migracje stosu (`migration.moved_units`, `:46566-46573`), plany
    /// marszu (`:46272-46287`), oblezenia i cuda (`:46459-46461`), wyczyszczenie pol niezapisywanych (zaznaczenie
    /// `selectedId = null` `:47328`, koniec gry `gameOver = false` `:47333`, dziennik zdarzen), flaga miast z miast
    /// (`:46368-46370`), mgla (`:46385-46411`) i aktywny fotel (`:46379-46382`, U5). Bitwa obleznicza nie trwa.
    pub fn from_save_snapshot(
        snapshot: &SaveSnapshot,
        migration: super::save_migrations::LoadMigrationReport,
    ) -> Result<(Self, PlayableLoadReport), PlayableSaveError> {
        let body = snapshot
            .playable_session()
            .ok_or(PlayableSaveError::MissingPlayableSession)?;
        let mut state = body.state.clone();
        state.war = snapshot.war_turn_state().clone();
        // D6-52 (r2, A6): contact migration as web on load.
        crate::domain::player_war_session::migrate_contacts_on_load(&mut state.war.opaque)
            .map_err(|error| PlayableSaveError::Load(format!("kontakty: {error}")))?;
        // R-CLAUDE-SESJA-AI-C-A-20261221: zapis sprzed zmiany ma 1 gracza + AI tylko w planie.
        state.sync_ai_players_from_plan();
        state.clear_forest_under_cities();
        for id in &migration.moved_units {
            let moved = snapshot.state().units().iter().find(|u| u.id() == *id);
            let unit = state.units.iter_mut().find(|u| u.id == *id);
            if let (Some(moved), Some(unit)) = (moved, unit) {
                unit.position = moved.position();
            }
        }
        let planned_marches = snapshot.restore_planned_marches(&mut state, HUMAN_PLAYER_ID);
        let siege_wonders = snapshot.restore_siege_wonders(&mut state);
        state.capture_events = crate::domain::city_capture_apply::PlayableCaptureEvents::default();
        state.selected_unit_id = None;
        for unit in &mut state.units {
            unit.selected = false;
        }
        state.koniec_gry = None;
        state.koniec_gry_stats = None;
        state.gracz_kiedys_mial_miasto = false;
        state.player_ever_owned_city.clear();
        state.odtworz_flage_zwyciestwa_ze_miast();
        let mut fog = PlayableFogSession::for_new_game(&state);
        snapshot.restore_explored_by_human(&mut fog);
        fog.active_seat = snapshot
            .active_human_owner_id()
            .map_or(HUMAN_PLAYER_ID, PlayerId::new);
        let mut game = Self {
            state,
            phase_queue: snapshot.event_queue().clone(),
            fog,
            siege_battle: None,
            siege_battles_started: body.siege_battles_started,
            last_siege_tick: crate::domain::siege_surrender::SiegeTickReport::default(),
            last_ai_phase: crate::domain::ai_turn_exec::AiPhaseReport::default(),
            last_player_move: None,
            pending_improvements: PendingImprovementsTurn::from_save(Some(
                &body
                    .pending_improvements_turn
                    .iter()
                    .map(|row| PendingImprovementEntry {
                        hex_key: row.hex_key.clone(),
                        key: row.key.clone(),
                        koszt_praca: row.koszt_praca,
                        action: row.action.clone(),
                    })
                    .collect::<Vec<_>>(),
            )),
            hex_clearing: body
                .hex_clearing_states
                .iter()
                .map(|(hk, st)| {
                    (
                        hk.clone(),
                        HexClearingState {
                            q: st.q,
                            r: st.r,
                            turns_left: st.turns_left,
                            praca_per_turn: st.praca_per_turn,
                            owner_id: st.owner_id,
                        },
                    )
                })
                .collect(),
        };
        // D6-52 (r2, A2/A6): web `refreshFog` after load, then snapshot
        // (`main.ts:46152-46153`): odkrycie bez formalnego kontaktu (`init_diplomatic_discovery`). Migracja kontaktow
        // (`main.ts:46820-46867`) is above. Web also changes the discovered set with this refresh (`updateDiplomaticDiscovery`,
        // `main.ts:22528`). Conflict with `p4_save_load_bridge::stan_wojny_jest_w_state_war_snapshotu_a_nie_w_ciele`: see the report.
        game.init_diplomatic_discovery()
            .map_err(|error| PlayableSaveError::Load(format!("kontakty po wczytaniu: {error}")))?;
        Ok((
            game,
            PlayableLoadReport {
                migration,
                planned_marches,
                siege_wonders,
            },
        ))
    }
}

/// P6-ZWYCIESTWO-WIRING: wejscie decyzji po turze (pin main.ts:43441-43483). `gracz` = fotel czlowieka.
#[derive(Debug, Clone, PartialEq)]
pub struct VictoryTurnInput {
    /// Wlasciciele miast (ta sama kolejnosc co `cities`).
    pub city_owner_ids: Vec<i64>,
    pub gracz: i64,
    /// Zapamietana flaga `graczKiedysMialMiasto` przed ocena (pin: Set `playerEverOwnedCityByOwner`).
    pub flaga_zapisana: bool,
    pub potega_gracza: f64,
    pub potegi_wszystkich: Vec<f64>,
    pub gracz_era: i64,
    pub ostatnia_epoka: i64,
}

/// P6-ZWYCIESTWO-WIRING: decyzja warunkow zwyciestwa/porazki po turze. Zwraca (nowa flaga, wynik `checkVictory`).
/// Nowa flaga = zapamietana albo gracz ma miasto teraz (pin: `Set.has` po dopisaniu miasta przy zalozeniu).
/// Pin (main.ts:43479): `_menuAdvanced?.victoryMode ?? 'moc_i_dominacja'`. Brak menu w Rust (UI poza zakresem),
/// wiec ta funkcja zawsze uzywa domyslnego trybu pina (sesja: [`victory_turn_decision_for_mode`]).
/// Rakieta zawsze false (pin nigdzie nie ustawia `rakietaWystrzelona`), wiec nauka pozostaje nieosiagalna przy `NAUKA_WYMAGA_RAKIETY`. `wszystkieTechZbadane` = false bez wplywu na wynik.
pub fn victory_turn_decision(input: &VictoryTurnInput) -> (bool, Option<VictoryResult>) {
    victory_turn_decision_for_mode(input, "moc_i_dominacja")
}

/// Same decision as [`victory_turn_decision`], with the mode taken from `params.advanced.victory_mode`
/// (web `_menuAdvanced?.victoryMode ?? 'moc_i_dominacja'`, main.ts:43479). A value outside the three web modes
/// is sanitized to the default first ([`victory_mode_sanitized`], web `migrateAdvanced`), so a save that carries
/// one still behaves like the web default; defeat applies in every mode.
///
/// Science (`nauka`) is not reachable from this input, in any mode: `wszystkie_tech_zbadane` and
/// `rakieta_wystrzelona` are fixed to `false` (the pin never sets `rakietaWystrzelona`), so the mode changes
/// only the dominance outcome here. The science branch itself is covered at predicate level in
/// `tests/p6_victory.rs` (Nauka with `MocIDominacja` and `rakieta_wystrzelona = true`).
pub fn victory_turn_decision_for_mode(
    input: &VictoryTurnInput,
    victory_mode: &str,
) -> (bool, Option<VictoryResult>) {
    let flag = input.flaga_zapisana || input.city_owner_ids.contains(&input.gracz);
    let victory_input = VictoryInput {
        city_owner_ids: input.city_owner_ids.clone(),
        gracz: input.gracz,
        victory_mode: Some(victory_mode_sanitized(victory_mode)),
        potega_gracza: Some(input.potega_gracza),
        potegi_wszystkich: Some(input.potegi_wszystkich.clone()),
        gracz_era: Some(input.gracz_era),
        ostatnia_epoka: Some(input.ostatnia_epoka),
        wszystkie_tech_zbadane: Some(false),
        rakieta_wystrzelona: Some(false),
        epoka_koncowa: None,
        nauka_ukonczona: None,
        gracz_kiedys_mial_miasto: Some(flag),
    };
    (flag, check_victory(&victory_input))
}

/// P6-ZWYCIESTWO-WIRING: moc (`objectivePowerForOwner`) wszystkich wlascicieli i epoka gracza do warunkow
/// zwyciestwa. Zrodlo: te same producenty co faza wojny (`build_war_inputs`); gdy nie ma miasta AI, wejscia
/// wojny nie zbieraja mocy, wiec moc liczy sie wylacznie dla gracza z epoka startu (jak `DerivedFromStartEra`).
fn victory_power_inputs(state: &PlayableState) -> Result<(BTreeMap<i64, f64>, i64), PlayableError> {
    let to_error = |message: String| PlayableError::VictoryCheck(message);
    let human = HUMAN_PLAYER_ID.get() as i64;
    let inputs = build_war_inputs(state, &state.war).map_err(|e| to_error(e.to_string()))?;
    let config = production_config(state).map_err(|e| to_error(e.to_string()))?;
    let start_epoch =
        start_epoch_number(&state.params.epoch_id).map_err(|e| to_error(e.to_string()))?;
    let (mut raws, epoch) = if inputs.power_raw.is_empty() {
        (BTreeMap::new(), start_epoch)
    } else {
        (
            inputs.power_raw.clone(),
            inputs.epochs.get(&human).copied().unwrap_or(start_epoch),
        )
    };
    if let std::collections::btree_map::Entry::Vacant(slot) = raws.entry(human) {
        let raw: ObjectivePowerRaw =
            power_raw_for_owner(state, human, epoch).map_err(|e| to_error(e.to_string()))?;
        slot.insert(raw);
    }
    let mut powers = BTreeMap::new();
    for (id, raw) in &raws {
        let value = objective_power_for_owner(
            raw,
            &config.power.coeffs,
            config.power.battle,
            &config.power.military,
        )
        .map_err(|e| to_error(format!("moc wlasciciela {id}: {e:?}")))?;
        powers.insert(*id, value);
    }
    Ok((powers, epoch as i64))
}

fn capital_name(params: &StartGameParams) -> String {
    if params.civ_id == "rzymianie" {
        "Roma".to_owned()
    } else {
        format!("Stolica {}", params.civ_name)
    }
}

fn event_for_phase(turn: u32, phase: TurnPhase) -> TurnEvent {
    match phase {
        TurnPhase::StartTurn => TurnEvent::TurnStarted(turn),
        TurnPhase::PlayerActions => TurnEvent::PlayerTurnEnded(turn),
        TurnPhase::Diplomacy => TurnEvent::DiplomacyTick,
        TurnPhase::Economy => TurnEvent::EconomyTick,
        TurnPhase::Production => TurnEvent::ProductionTick,
        TurnPhase::Ai => TurnEvent::AiTurn(turn),
        TurnPhase::Barbarians => TurnEvent::BarbariansTick,
        TurnPhase::Victory => TurnEvent::VictoryCheck,
        TurnPhase::EndTurn => TurnEvent::TurnEnded(turn),
    }
}

// ---------------------------------------------------------------------------------------------
// R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223 (etap 1, K1-K2): budowa i cofniecie ulepszen
// terenu. Web: `applyBuildRequest` (`main.ts:16637`), `commitBuildRequest` (`main.ts:16735`),
// `undoPendingBuildRequest` (`main.ts:16548`), `syncHexUlepszenieFields` (`main.ts:16273`),
// `improvementKeyToUlepszenie` (`main.ts:16261`) @ `07d2fbd72`.
// ---------------------------------------------------------------------------------------------

/// Web `improvementKeyToUlepszenie` (`main.ts:16261-16272`): klucz warstwy -> `ulepszenie` heksa
/// (`None` = web `Ulepszenie.Brak`, czyli pole heksa nie zmienia sie).
fn improvement_key_to_ulepszenie(key: &str) -> Option<&'static str> {
    match key {
        "farma" => Some("farma"),
        "irygacja" => Some("irygacja"),
        "kopalnia_zelaza" => Some("kopalnia"),
        "droga" => Some("droga"),
        "pastwisko" | "bydlo" | "owce" | "lama" => Some("pastwisko"),
        _ => None,
    }
}

/// Wlasciciel gracza ludzkiego jako klucz puli Pracy (`economy.praca_pool_by_owner`).
fn build_praca_owner() -> u64 {
    HUMAN_OWNER_ID.unsigned_abs()
}

/// Akcja wpisu wycinki (web `req.action === 'wycinka'`, `main.ts:16651`).
const WYCINKA_ACTION: &str = "wycinka";

/// Dane wycinki ulepszenia (`wycinka.praca_per_tura`, `wycinka.tury`) z `terrain-improvements.json`
/// (web `freshClearingState`, `game/improvement-tech.ts:165`, `pracaPerTura` / `tury`).
fn clearing_yield(key: &str) -> Option<(i64, i64)> {
    static RAW: std::sync::OnceLock<serde_json::Value> = std::sync::OnceLock::new();
    let raw = RAW.get_or_init(|| {
        serde_json::from_str(crate::data::terrain_map::TERRAIN_IMPROVEMENTS_JSON)
            .expect("terrain-improvements.json")
    });
    let wycinka = raw.get(key)?.get("wycinka")?;
    Some((
        wycinka.get("praca_per_tura")?.as_i64()?,
        wycinka.get("tury")?.as_i64()?,
    ))
}

/// Parametry `econ-params.json` potrzebne do progu Stolarni (web `loadThroughput`, `main.ts:38717`).
fn econ_params_raw() -> &'static serde_json::Value {
    static RAW: std::sync::OnceLock<serde_json::Value> = std::sync::OnceLock::new();
    RAW.get_or_init(|| {
        serde_json::from_str(include_str!("../../data/econ-params.json")).expect("econ-params.json")
    })
}

impl PlayableGame {
    /// Web `applyBuildRequest` (`main.ts:16637`): klik na heks z aktywnym ulepszeniem. Wpis tej samej
    /// tury (`pendingImprovementsTurn`) oznacza cofniecie, inaczej budowa. Odmowa nie zmienia stanu.
    pub fn build_improvement(&mut self, key: &str, q: i32, r: i32) -> Result<(), PlayableError> {
        self.ensure_no_field_battle()?;
        if self.pending_improvements.has(&hex_key(q, r), key) {
            return self.undo_improvement(key, q, r);
        }
        self.commit_improvement_build(key, q, r)
    }

    /// Web `undoPendingBuildRequest` (`main.ts:16548`): cofniecie wpisu tej tury. Po `advance_turn`
    /// wpisy sa zatwierdzone, wiec cofniecie jest odrzucane (brak wpisu). Praca wraca tylko, gdy
    /// ulepszenie (warstwa albo stan wycinki) jeszcze istnieje.
    pub fn undo_improvement(&mut self, key: &str, q: i32, r: i32) -> Result<(), PlayableError> {
        self.ensure_no_field_battle()?;
        let hk = hex_key(q, r);
        let entry = self
            .pending_improvements
            .get(&hk, key)
            .cloned()
            .ok_or_else(|| {
                PlayableError::ImprovementRejected(
                    "brak tego ulepszenia w biezacej turze, nic do cofniecia".to_owned(),
                )
            })?;
        let still_exists = if entry.action == WYCINKA_ACTION {
            // Web `:16550-16557`: galaz wycinki - stan usuwany, `stillExists` = stan istnial.
            self.remove_hex_clearing(&hk).is_some()
        } else {
            let position = PositionDto::new(q as u16, r as u16);
            let prev = self.hex_layers(position);
            // Web: `stillExists` liczone PRZED mutacja.
            let still_exists = prev.iter().any(|item| item == key);
            let remaining: Vec<String> = prev.into_iter().filter(|item| item != key).collect();
            self.set_hex_layers(position, remaining.clone());
            self.sync_hex_ulepszenie(position, &remaining);
            still_exists
        };
        if still_exists && entry.koszt_praca > 0.0 {
            self.add_praca(entry.koszt_praca);
        }
        self.pending_improvements.remove(&hk, key);
        Ok(())
    }

    /// Web `commitBuildRequest` (`main.ts:16735`) po bramkach `applyBuildRequest`: bramka terytorium
    /// (`assertPlayerTerritoryForBuild`, `:16607`), galaz wycinki (`:16651-16685`), technologia, zgodnosc
    /// cywilizacji, pula Pracy, wplyw na warstwy (`computeImprovementBuildImpact`), potem mutacja.
    fn commit_improvement_build(&mut self, key: &str, q: i32, r: i32) -> Result<(), PlayableError> {
        let hk = hex_key(q, r);
        let tile_index = self
            .tile_index_at(q, r)
            .ok_or_else(|| PlayableError::ImprovementRejected("heks poza mapa".to_owned()))?;
        let position = self.state.map.tiles[tile_index].position;
        let feature = self
            .state
            .map
            .features
            .hexes
            .iter()
            .find(|f| f.position == position);
        let (terrain, overlay) = build_terrain(&self.state.map.tiles[tile_index], feature);
        let turn_keys = self.improvement_turn_keys();
        let (build_state, civ_arch) = improvement_build_state(&self.state, &turn_keys)
            .map_err(|error| PlayableError::ImprovementRejected(error.to_string()))?;
        // ODROCZONE (decyzja w raporcie): rejestracja wezla fort/posterunek i koszt 50 koni stadniny.
        if matches!(key, "fort" | "posterunek" | "stadnina") {
            return Err(PlayableError::ImprovementRejected(format!(
                "{key}: rejestracja wezla lub koszt koni jest w kolejnym etapie"
            )));
        }
        let api = create_improvement_build_api(&build_state, Some(key));
        if let Some(reason) = api.territory_block_reason(q, r) {
            return Err(PlayableError::ImprovementRejected(reason.to_owned()));
        }
        let is_clearing = get_improvement_meta(key).is_some_and(|meta| meta.typ == "wycinka");
        if is_clearing {
            // Web `applyBuildRequest`, galaz wycinki (`main.ts:16651-16685`): przed technologia i cywilizacja.
            if overlay != Overlay::Las {
                return Err(PlayableError::ImprovementRejected(
                    "wycinka wymaga lasu na tym heksie".to_owned(),
                ));
            }
            let req = api.create_build_request(key, q, r).ok_or_else(|| {
                PlayableError::ImprovementRejected(
                    "nie mozna tu postawic tego ulepszenia".to_owned(),
                )
            })?;
            if self.hex_clearing.iter().any(|(k, _)| k == &hk) {
                return Err(PlayableError::ImprovementRejected(
                    "ten las jest juz w wycince".to_owned(),
                ));
            }
            let pool = self.praca_pool();
            if req.koszt_praca > 0.0 && pool < req.koszt_praca {
                return Err(PlayableError::ImprovementRejected(format!(
                    "Za malo Pracy na wycinke: potrzeba {} P, masz {} P",
                    req.koszt_praca,
                    pool.floor()
                )));
            }
            let (praca_per_tura, tury) = clearing_yield(key).ok_or_else(|| {
                PlayableError::ImprovementRejected(
                    "brak danych wycinki dla tego ulepszenia".to_owned(),
                )
            })?;
            // Mutacja dopiero po wszystkich bramkach (web `freshClearingState`, `:16672`).
            if req.koszt_praca > 0.0 {
                self.add_praca(-req.koszt_praca);
            }
            self.hex_clearing.push((
                hk.clone(),
                HexClearingState {
                    q,
                    r,
                    turns_left: tury,
                    praca_per_turn: praca_per_tura,
                    owner_id: HUMAN_OWNER_ID,
                },
            ));
            self.pending_improvements.add(PendingImprovementEntry {
                hex_key: hk,
                key: key.to_owned(),
                koszt_praca: req.koszt_praca,
                action: req.action,
            });
            return Ok(());
        }
        if !is_improvement_tech_unlocked(key, &self.researched_techs_for_build()) {
            return Err(PlayableError::ImprovementRejected(
                "Wymaga technologii".to_owned(),
            ));
        }
        let era = build_state.player_era.unwrap_or(0.0);
        if !is_livestock_allowed(Some(&civ_arch), key, era) {
            return Err(PlayableError::ImprovementRejected(
                "To ulepszenie niedostepne dla twojej cywilizacji".to_owned(),
            ));
        }
        let req = api.create_build_request(key, q, r).ok_or_else(|| {
            PlayableError::ImprovementRejected("nie mozna tu postawic tego ulepszenia".to_owned())
        })?;
        let pool = self.praca_pool();
        if pool < req.koszt_praca {
            return Err(PlayableError::ImprovementRejected(format!(
                "Za malo Pracy: potrzeba {} P, masz {} P",
                req.koszt_praca,
                pool.floor()
            )));
        }
        let prev = self.hex_layers(position);
        let impact =
            compute_improvement_build_impact(key, terrain, overlay, &prev).ok_or_else(|| {
                PlayableError::ImprovementRejected(if overlay == Overlay::Las {
                    get_improvement_forest_block_hint(key)
                } else {
                    "ulepszenie niedostepne na tym terenie".to_owned()
                })
            })?;
        let kept: Vec<String> = prev
            .into_iter()
            .filter(|item| !impact.removed_improvements.contains(item))
            .collect();
        // ODCHYLENIE od webu (decyzja w raporcie): web pobiera Prace przed `if (prev.includes(req.key)) return;`
        // (`main.ts:16790-16797`); tu odmowa przed mutacja, zgodnie z kryterium K1 (odmowa nie zmienia stanu).
        if kept.iter().any(|item| item == key) {
            return Err(PlayableError::ImprovementRejected(
                "ulepszenie juz stoi na tym heksie".to_owned(),
            ));
        }
        // Wszystkie bramki przeszly - od tego miejsca mutacja (brak odmowy po czesciowej zmianie).
        // Web `main.ts:16799`: only the overlay goes, the terrain stays.
        if impact.removes_forest {
            self.state.map.tiles[tile_index].forest = false;
        }
        let mut next = kept;
        next.push(key.to_owned());
        self.set_hex_layers(position, next.clone());
        self.sync_hex_ulepszenie(position, &next);
        self.add_praca(-req.koszt_praca);
        self.pending_improvements.add(PendingImprovementEntry {
            hex_key: hk,
            key: key.to_owned(),
            koszt_praca: req.koszt_praca,
            action: req.action,
        });
        Ok(())
    }

    /// Zatwierdzenie wpisow tury (web `pendingImprovementsTurn.commitTurn()`, `main.ts:38207`).
    pub(crate) fn commit_improvement_turn(&mut self) {
        self.pending_improvements.commit_turn();
    }

    /// Wejscia K6 dla renderera i budowy: klucze wycinek w toku i wpisy biezacej tury (web
    /// `hexClearingStates`, `pendingImprovementsTurn.getUndoKeySet`).
    pub(crate) fn improvement_turn_keys(&self) -> ImprovementTurnKeys {
        ImprovementTurnKeys {
            clearing_hex_keys: self.hex_clearing.iter().map(|(k, _)| k.clone()).collect(),
            pending_undo_keys: self.pending_improvements.undo_key_set(),
        }
    }

    /// R-CLAUDE-D6-TURA-EKONOMIA-20261231 (D6-104): web `advanceCityEconomy` (`main.ts:38356`) with the central food
    /// block (`:38569`) in the Economy phase. Writes the city stock and the central food states before the hex
    /// clearings (`:38710`); the treasuries are banked after the siege tick (`bank_city_economy`). Science is not
    /// banked here: it belongs to `ai_turn_research` / `player_research`. The returned tick drives banking,
    /// production and growth later in the turn.
    fn run_city_economy_phase(&mut self) -> crate::domain::turn_economy_loop::SessionEconomyTick {
        let tick = crate::domain::turn_economy_loop::run_session_economy_tick(&self.state);
        for city in &tick.cities {
            if let (Ok(id), Some(stock)) = (city.id.parse::<u64>(), &city.surowce) {
                self.state.economy.city_stock.insert(id, stock.clone());
            }
        }
        for (owner, food) in &tick.empire_food_states {
            self.state
                .economy
                .empire_food_by_owner
                .insert(*owner, food.clone());
        }
        tick
    }

    /// Web banking of the treasuries (human `main.ts:38897-38905`, AI `:38950-38978`), after the siege tick
    /// (`:38808-38872`). The human sum was taken before the siege (`playerEcon`); the AI owners are those that own a
    /// city now (`aiOwnerIds`, `:38950`), and a missing AI treasury reads as 0 (web `?? 0`, `:38958`).
    fn bank_city_economy(&mut self, tick: &crate::domain::turn_economy_loop::SessionEconomyTick) {
        for bank in &tick.outcome.banks {
            let Ok(owner) = u64::try_from(bank.owner_id) else {
                continue;
            };
            if bank.is_human && owner == HUMAN_PLAYER_ID.get() {
                self.state.economy.treasury = bank.apply_treasury(self.state.economy.treasury);
            } else if !bank.is_human && self.state.cities.iter().any(|c| c.owner_id.get() == owner)
            {
                let treasury = self
                    .state
                    .economy
                    .ai_treasury_by_owner
                    .entry(owner)
                    .or_insert(0.0);
                *treasury = bank.apply_treasury(*treasury);
            }
        }
    }

    /// Web tick wycinek w turze (`main.ts:38710-38755`, faza Economy): wlasciciel-czlowiek dostaje plon
    /// (DREWNO przez `creditOwnerResourceStock`, nie Prace), a po wyczerpaniu tur heks traci wycinke i las
    /// (`finalizeHexClearing`, `main.ts:17008-17017`). Ten sam porzadek co web: `tickHexClearing` przed wpisem.
    fn tick_hex_clearing(&mut self) -> Result<(), PlayableError> {
        if self.hex_clearing.is_empty() {
            return Ok(());
        }
        // Cap magazynu liczony przed jakakolwiek zmiana wycinek (blad wejscia nie zostawia polowicznego ticku).
        let cap = self.human_resource_cap()?;
        let mut index = 0;
        while index < self.hex_clearing.len() {
            let owner = self.hex_clearing[index].1.owner_id;
            if owner != HUMAN_OWNER_ID {
                index += 1;
                continue;
            }
            // Web `tickHexClearing` (`game/improvement-tech.ts:176`).
            let (grant, expired) = {
                let st = &mut self.hex_clearing[index].1;
                if st.turns_left <= 0 {
                    (0, true)
                } else {
                    let grant = st.praca_per_turn;
                    st.turns_left -= 1;
                    (grant, st.turns_left <= 0)
                }
            };
            if grant > 0 {
                let credit = self.wood_inflow(grant as f64);
                self.credit_wood(owner, credit, cap);
            }
            if expired {
                let (_, st) = self.hex_clearing.remove(index);
                self.finalize_hex_clearing(st.q, st.r);
            } else {
                index += 1;
            }
        }
        Ok(())
    }

    /// Web `ownerResourceCap(cities, cityBuilt, humanOwnerId, data, _menuDifficulty, empireEpochForOwner(humanOwnerId))`
    /// (`main.ts:38742-38747`): cap per typ surowca panstwa gracza. Wejscia: liczba Magazynow gracza (`stores`),
    /// trudnosc z etykiety stanu (nieznana = blad), epoka czlowieka z `owner_era_facts` (`PlayableState` nie sledzi
    /// awansu epoki czlowieka, wiec epoka startu; ta sama zasada co `owner_era` w budowie, zob. raport).
    fn human_resource_cap(&self) -> Result<f64, PlayableError> {
        let owner = PlayerId::new(HUMAN_OWNER_ID.unsigned_abs());
        let magazyn_count = self
            .state
            .cities
            .iter()
            .filter(|city| city.owner_id == owner)
            .filter(|city| {
                self.state
                    .stores
                    .buildings_by_city
                    .get(&city.id.get())
                    .is_some_and(|built| built.iter().any(|name| name == "magazyn"))
            })
            .count() as f64;
        let difficulty =
            match replace_difficulty_of(&self.state.params.difficulty).map_err(|_| {
                PlayableError::ResourceCapUnknown(format!(
                    "etykieta trudnosci {:?} bez odpowiednika",
                    self.state.params.difficulty
                ))
            })? {
                Difficulty::Easy => UpkeepDifficulty::Easy,
                Difficulty::Normal => UpkeepDifficulty::Normal,
                Difficulty::Hard => UpkeepDifficulty::Hard,
            };
        let facts = owner_era_facts(&self.state);
        let era = empire_epoch_for_owner(
            HUMAN_OWNER_ID,
            &facts,
            game_start_era(&self.state.params.epoch_id),
        )
        .map_err(|error| PlayableError::ResourceCapUnknown(error.to_string()))?
        .0;
        let params =
            load_owner_storage_params(&raw_econ_for_storage(Some(econ_params_raw())), difficulty);
        Ok(owner_resource_capacity_per_type(
            magazyn_count,
            &params,
            era,
        ))
    }

    /// Web `applyStolarniaDrewnoMapInflow` (`main.ts:38717-38741`): plon wyrebu z progiem Stolarni czlowieka.
    fn wood_inflow(&self, base: f64) -> f64 {
        let owner = PlayerId::new(HUMAN_OWNER_ID.unsigned_abs());
        let stolarnia_count = self
            .state
            .cities
            .iter()
            .filter(|city| city.owner_id == owner)
            .filter(|city| {
                self.state
                    .stores
                    .buildings_by_city
                    .get(&city.id.get())
                    .is_some_and(|built| built.iter().any(|name| name == "stolarnia"))
            })
            .count() as f64;
        let bonus = load_throughput(
            econ_params_raw(),
            "budynek_stolarnia_bonus_drewna_civ",
            &self.state.params.difficulty,
            0.10,
        );
        apply_stolarnia_drewno_map_inflow(base, stolarnia_count, bonus)
    }

    /// Web `creditOwnerResourceStock(cities, ownerId, 'drewno', credit, cap)` (`building_costs.rs`):
    /// kredyt trafia do miasta wlasciciela o najmniejszym zapasie drewna; `cap` = `human_resource_cap`
    /// (web `drewnoCap`, `main.ts:38742-38747`), suma drewna wlasciciela nie przekracza go.
    fn credit_wood(&mut self, owner: i64, amount: f64, cap: f64) {
        let owner_player = PlayerId::new(owner.unsigned_abs());
        let mut cities: Vec<StockCity> = self
            .state
            .cities
            .iter()
            .filter(|city| city.owner_id == owner_player)
            .map(|city| StockCity {
                id: city.id.get().to_string(),
                owner_id: owner,
                surowce: self.state.economy.city_stock.get(&city.id.get()).cloned(),
            })
            .collect();
        credit_owner_resource_stock(&mut cities, owner, "drewno", amount, Some(cap));
        for city in cities {
            if let (Some(stock), Ok(id)) = (city.surowce, city.id.parse::<u64>()) {
                self.state.economy.city_stock.insert(id, stock);
            }
        }
    }

    /// Web `finalizeHexClearing` (`main.ts:17008-17017`): the forest goes from the hex, with the
    /// improvements that need it (`stripImprovementsWhenForestRemoved`). Only the overlay goes
    /// (`hex.nakladka = Nakladka.Brak`); the terrain under the forest stays.
    fn finalize_hex_clearing(&mut self, q: i32, r: i32) {
        let position = PositionDto::new(q as u16, r as u16);
        if let Some(index) = self.tile_index_at(q, r) {
            self.state.map.tiles[index].forest = false;
        }
        let layers = self.hex_layers(position);
        let next = strip_improvements_when_forest_removed(&layers);
        if next.len() != layers.len() {
            self.set_hex_layers(position, next.clone());
            self.sync_hex_ulepszenie(position, &next);
        }
    }

    /// Web `finalizeCityFounding` (`main.ts:16172-16173`) i `enforceNoForestUnderCities` (`:16199-16200`).
    /// A city on a hex being cleared ends the clearing early, with no Work refund. The forest under every city
    /// goes in `PlayableMap::clear_forest_under_city` (web `clearForestUnderCity`, `game/city-hex-clear.ts`).
    fn end_clearings_under_cities(&mut self) {
        let under_city: Vec<(String, i32, i32)> = self
            .hex_clearing
            .iter()
            .filter(|(_, st)| {
                self.state.cities.iter().any(|city| {
                    i32::from(city.position.x()) == st.q && i32::from(city.position.y()) == st.r
                })
            })
            .map(|(hk, st)| (hk.clone(), st.q, st.r))
            .collect();
        for (hk, q, r) in under_city {
            self.remove_hex_clearing(&hk);
            self.finalize_hex_clearing(q, r);
        }
    }

    fn remove_hex_clearing(&mut self, hk: &str) -> Option<HexClearingState> {
        let index = self.hex_clearing.iter().position(|(k, _)| k == hk)?;
        Some(self.hex_clearing.remove(index).1)
    }

    fn tile_index_at(&self, q: i32, r: i32) -> Option<usize> {
        self.state
            .map
            .tiles
            .iter()
            .position(|tile| i32::from(tile.position.x()) == q && i32::from(tile.position.y()) == r)
    }

    fn researched_techs_for_build(&self) -> BTreeSet<String> {
        self.state
            .stores
            .researched_techs_by_owner
            .get(&HUMAN_OWNER_ID.unsigned_abs())
            .cloned()
            .unwrap_or_default()
    }

    fn praca_pool(&self) -> f64 {
        self.state
            .economy
            .praca_pool_by_owner
            .get(&build_praca_owner())
            .copied()
            .unwrap_or(0.0)
    }

    fn add_praca(&mut self, delta: f64) {
        let next = self.praca_pool() + delta;
        self.state
            .economy
            .praca_pool_by_owner
            .insert(build_praca_owner(), next);
    }

    /// Warstwy gracza na heksie (web `placedImprovements.get(hexKey) ?? []`).
    fn hex_layers(&self, position: PositionDto) -> Vec<String> {
        self.state
            .map
            .improvements
            .iter()
            .find(|entry| entry.position == position)
            .and_then(|entry| entry.ulepszenia.clone())
            .unwrap_or_default()
    }

    /// Web `syncHexUlepszenieFields` (`main.ts:16273-16285`): pole `ulepszenie` heksa = mapowanie OSTATNIEJ
    /// warstwy. Mapowanie Brak nie nadpisuje pola; pusta lista usuwa wpis heksa (`set_hex_layers`).
    fn sync_hex_ulepszenie(&mut self, position: PositionDto, layers: &[String]) {
        if let Some(last) = layers.last() {
            if let Some(ulepszenie) = improvement_key_to_ulepszenie(last) {
                self.set_hex_ulepszenie(position, ulepszenie);
            }
        }
    }

    /// Web `syncHexUlepszenieFields` (`main.ts:16273`): pusta lista usuwa wpis heksa.
    fn set_hex_layers(&mut self, position: PositionDto, layers: Vec<String>) {
        let improvements = &mut self.state.map.improvements;
        if layers.is_empty() {
            improvements.retain(|entry| entry.position != position);
            return;
        }
        match improvements
            .iter_mut()
            .find(|entry| entry.position == position)
        {
            Some(entry) => entry.ulepszenia = Some(layers),
            None => improvements.push(PlayableHexImprovement {
                position,
                ulepszenie: None,
                ulepszenia: Some(layers),
            }),
        }
    }

    fn set_hex_ulepszenie(&mut self, position: PositionDto, ulepszenie: &str) {
        if let Some(entry) = self
            .state
            .map
            .improvements
            .iter_mut()
            .find(|entry| entry.position == position)
        {
            entry.ulepszenie = Some(ulepszenie.to_owned());
        }
    }
}

/// R-CLAUDE-D6-WOJNA-HAMULEC-20261223 (runda 4, K2): web `recordWarDeclarationEvent(declarer, victim,
/// 'Wojna z progu zaufania')` (`processDiploCrisisQueue`, main.ts:11716) po skutkach pary. Karta trafia do
/// `capture_events.war_event_log`; pary bez gracza i z barbarzynca pomija magazyn (jak web).
/// Etykiety wlascicieli w konwencji `owner{idWebu}` (D-ZMB-7, jak karty zdobycia miasta).
fn record_brake_war_card(
    state: &mut PlayableState,
    inputs: &WarTurnInputs,
    declarer: i64,
    victim: i64,
) {
    // Web `enemyNames`: wrogowie gracza w relacji `wojna` (stan po tej deklaracji, tak jak przy wpisie karty).
    let at_war_with_me = war_partners(&state.war, inputs.me_id);
    record_war_card(
        state,
        inputs,
        declarer,
        victim,
        &at_war_with_me,
        Some("Wojna z progu zaufania"),
    );
}

/// Karta dolaczenia sojusznika (web `joinAllyToWar` -> `recordWarDeclarationEvent(ally, mustDeclareWarOn)`,
/// main.ts:23817, bez powodu). Karta powstaje tylko, gdy wymuszajacy jest graczem (web `isMe`).
/// Wrogowie gracza liczeni w chwili dolaczenia (`JoinedWar::at_war_with_me`), jak w webie.
fn record_join_war_card(state: &mut PlayableState, inputs: &WarTurnInputs, join: &JoinedWar) {
    if join.must != inputs.me_id {
        return;
    }
    record_war_card(
        state,
        inputs,
        join.ally,
        join.must,
        &join.at_war_with_me,
        None,
    );
}

/// Wspolne wpisy kart wojny (web `recordWarDeclarationEvent`): etykiety `owner{idWebu}` (D-ZMB-7), karta tylko
/// dla par z graczem i bez barbarzyncow, deduplikacja po id i podtytul w domenie `CaptureEventStore`.
fn record_war_card(
    state: &mut PlayableState,
    inputs: &WarTurnInputs,
    declarer: i64,
    victim: i64,
    at_war_with_me: &[i64],
    reason_label: Option<&str>,
) {
    use crate::domain::siege_capture_events::WarDeclarationArgs;

    let me = inputs.me_id;
    let barbarian_involved = [declarer, victim]
        .iter()
        .any(|id| inputs.owner_facts.get(id).is_some_and(|f| f.is_barbarian));
    let enemy = if declarer == me { victim } else { declarer };
    // Web `enemyNames`: tylko wrogowie z kontaktem (`inputs.contacts`).
    let other_enemy_labels: Vec<String> = at_war_with_me
        .iter()
        .copied()
        .filter(|o| inputs.contacts.contains(o))
        .map(war_card_owner_label)
        .collect();
    let mut store = state.capture_events.to_store(i64::from(state.turn));
    store.record_war_declaration_event(&WarDeclarationArgs {
        declarer: web_owner_id(declarer),
        victim: web_owner_id(victim),
        barbarian_involved,
        enemy_label: &war_card_owner_label(enemy),
        other_enemy_labels: &other_enemy_labels,
        reason_label,
    });
    state.capture_events =
        crate::domain::city_capture_apply::PlayableCaptureEvents::from_store(&store);
}

/// Etykieta wlasciciela w kartach wojny: `owner{idWebu}` (konwencja D-ZMB-7).
fn war_card_owner_label(id: i64) -> String {
    format!("owner{}", web_owner_id(id))
}

#[cfg(test)]
mod war_pipeline_advance_tests {
    use super::*;

    /// Gracz AI z miastem = para fazy Diplomacy z produkcyjnymi wejsciami (W8 r4).
    fn game_with_ai_city() -> PlayableGame {
        let mut game = PlayableGame::new(StartGameParams {
            seed: 11,
            ..StartGameParams::default()
        })
        .expect("scenario");
        // Wlasciciel 2 jest juz AI z planu startu (SESJA-AI-C-A: `players` z `start_plan.ai_owners`).
        assert!(game
            .state
            .players
            .iter()
            .any(|p| p.id == PlayerId::new(2) && !p.is_human));
        game.state.cities.push(PlayableCity {
            id: CityId::new(900),
            owner_id: PlayerId::new(2),
            name: "AI-city".to_owned(),
            position: PositionDto::new(5, 5),
            is_capital: true,
            population: FOUNDING_CITY_POPULATION,
            culture: 0,
        });
        game
    }

    #[test]
    fn advance_turn_with_ai_city_passes_three_turns_after_stores() {
        // r6 klocek 3 (WIRE-WAR-STORES): infra/tech/religia maja producentow z `PlayableStores` (puste
        // magazyny = realny stan pusty), wiec ostatnie blokery `advance_turn` z AI z miastami znikaja.
        // Zamiana oczekiwania z r6 klocek 2 (`PowerComponentsMissing` z "infra") na przejscie 3 tur.
        let mut game = game_with_ai_city();
        for expected in 2..=4 {
            game.advance_turn().expect("advance_turn z AI z miastami");
            assert_eq!(game.state().turn, expected);
        }
    }

    #[test]
    fn failing_war_phase_restores_queue_turn_and_war_state() {
        // Zepsuty zapis blokad pokoju (nie tablica) = jawny blad producenta, stan wraca.
        let mut game = game_with_ai_city();
        game.state.war.opaque.insert(
            "forcedEraPeaceUntilNextEraByPairKey".to_owned(),
            serde_json::json!("zepsute"),
        );
        let queue_len = game.pending_phase_count();
        let turn = game.state().turn;
        let before = game.state().war.clone();
        let err = game.advance_turn().expect_err("zly zapis blokad -> blad");
        assert!(matches!(err, PlayableError::WarTurn(_)), "{err:?}");
        assert_eq!(game.pending_phase_count(), queue_len, "kolejka cofnieta");
        assert_eq!(game.state().turn, turn, "tura sie nie zwieksza");
        assert_eq!(game.state().war, before, "stan wojny bez zmian");
        assert!(game.state().last_advanced_phases.is_empty());
    }

    #[test]
    fn repeated_advance_after_failure_fails_the_same_way_not_with_queue_incomplete() {
        let mut game = game_with_ai_city();
        game.state.war.opaque.insert(
            "forcedEraPeaceUntilNextEraByPairKey".to_owned(),
            serde_json::json!("zepsute"),
        );
        let first = game.advance_turn().expect_err("blad 1");
        let second = game.advance_turn().expect_err("blad 2");
        assert_eq!(first, second);
        assert!(!matches!(
            second,
            PlayableError::TurnPhaseQueueIncomplete { .. }
        ));
    }
}

#[cfg(test)]
mod awaiting_seat_rollback_tests {
    //! R-RUSTPORT-P4-364-AWAITING-SEAT-R1 (obrona r1, zarzut N3 Evaluatora): niekompletna kolejka faz
    //! (`TurnPhaseQueueIncomplete`) cofa wpisy `player_ever_owned_city` dopisane w fazie Victory, tak jak
    //! cofa flage `gracz_kiedys_mial_miasto` (migawka `ever_owned_before`).
    use super::*;
    use crate::domain::events::EventQueue;

    fn game_with_owner2_city() -> PlayableGame {
        let mut game = PlayableGame::new(StartGameParams {
            seed: 11,
            ..StartGameParams::default()
        })
        .expect("scenario");
        // Wlasciciel 2 jest juz AI z planu startu (SESJA-AI-C-A: `players` z `start_plan.ai_owners`).
        assert!(game
            .state
            .players
            .iter()
            .any(|p| p.id == PlayerId::new(2) && !p.is_human));
        game.state.cities.push(PlayableCity {
            id: CityId::new(900),
            owner_id: PlayerId::new(2),
            name: "miasto-2".to_owned(),
            position: PositionDto::new(5, 5),
            is_capital: true,
            population: FOUNDING_CITY_POPULATION,
            culture: 0,
        });
        game
    }

    #[test]
    fn pelna_kolejka_zapisuje_wpis_wlasciciela_2() {
        // Kontrola pozytywna: ta sama gra z pelna kolejka dopisuje wpis w fazie Victory.
        let mut game = game_with_owner2_city();
        assert!(!game.state().ever_owned_city(PlayerId::new(2)));
        game.advance_turn().expect("koniec tury");
        assert!(game.state().ever_owned_city(PlayerId::new(2)));
    }

    #[test]
    fn niekompletna_kolejka_cofa_wpis_zbioru_z_fazy_victory() {
        let mut game = game_with_owner2_city();
        let turn = game.state().turn;
        // Kolejka bez fazy AI: Victory (ostatnia) wykona sie i dopisze wlasciciela 2, a potem
        // `advance_turn` odrzuci niekompletna kolejke i musi cofnac zbior.
        game.phase_queue = EventQueue::new();
        for phase in TurnPhase::all() {
            if *phase != TurnPhase::Ai {
                game.phase_queue
                    .enqueue(turn, *phase, event_for_phase(turn, *phase));
            }
        }
        let err = game
            .advance_turn()
            .expect_err("niekompletna kolejka -> blad");
        assert!(
            matches!(err, PlayableError::TurnPhaseQueueIncomplete { .. }),
            "{err:?}"
        );
        assert!(
            game.state().player_ever_owned_city.is_empty(),
            "wpis z fazy Victory cofniety: {:?}",
            game.state().player_ever_owned_city
        );
        assert_eq!(game.state().turn, turn, "tura sie nie zwieksza");
    }
}

#[cfg(test)]
mod replace_difficulty_label_tests {
    use super::*;

    /// Kazda etykieta stanu z web (`main.ts:44372-44374`) i klucz `_menuDifficulty` ma wlasne mapowanie.
    #[test]
    fn kazda_etykieta_trudnosci_ma_mapowanie() {
        assert_eq!(replace_difficulty_of("Normalny"), Ok(Difficulty::Normal));
        assert_eq!(replace_difficulty_of("normal"), Ok(Difficulty::Normal));
        assert_eq!(replace_difficulty_of("Łatwy"), Ok(Difficulty::Easy));
        assert_eq!(replace_difficulty_of("easy"), Ok(Difficulty::Easy));
        assert_eq!(replace_difficulty_of("Trudny"), Ok(Difficulty::Hard));
        assert_eq!(replace_difficulty_of("hard"), Ok(Difficulty::Hard));
    }

    #[test]
    fn nieznana_etykieta_trudnosci_jest_bledem() {
        assert_eq!(
            replace_difficulty_of("Koszmar"),
            Err(PlayableError::ReplaceDifficultyUnknown(
                "Koszmar".to_owned()
            ))
        );
    }
}

#[cfg(test)]
mod unit_replace_error_tests {
    use super::*;
    use crate::domain::unit_replace_wiring::ReplaceUnitDef;

    fn defs() -> BTreeMap<String, ReplaceUnitDef> {
        let mut table = BTreeMap::new();
        table.insert(
            "Wojownik".to_owned(),
            ReplaceUnitDef {
                category: "Wrecz".to_owned(),
                money_cost: 2.0,
                stock_source: None,
                max_hp: 10.0,
            },
        );
        table.insert(
            "Wlocznik".to_owned(),
            ReplaceUnitDef {
                category: "Wrecz".to_owned(),
                money_cost: 4.0,
                stock_source: None,
                max_hp: 14.0,
            },
        );
        table
    }

    fn game_with_treasury() -> PlayableGame {
        let mut game = PlayableGame::new_with_founded_start_city(StartGameParams {
            seed: 7,
            ..StartGameParams::default()
        })
        .expect("scenariusz startowy");
        game.set_human_treasury(100.0).expect("skarbiec");
        game
    }

    /// Jednostka gracza ludzkiego z wycinka startowego.
    fn human_unit_id(game: &PlayableGame) -> u64 {
        game.state()
            .units
            .iter()
            .find(|unit| unit.owner_id == HUMAN_PLAYER_ID)
            .map(|unit| unit.id.get())
            .expect("jednostka gracza")
    }

    #[test]
    fn nieistniejaca_jednostka_daje_unit_not_found() {
        let mut game = game_with_treasury();
        let before = game.state().clone();
        assert_eq!(
            game.replace_unit_with_defs(999_999, "Wlocznik", &defs(), None),
            Err(PlayableError::UnitNotFound(999_999))
        );
        assert_eq!(game.state(), &before, "brak mutacji");
    }

    #[test]
    fn jednostka_innego_gracza_daje_unit_not_owned() {
        let mut game = game_with_treasury();
        // Wlasciciel 2 jest juz AI z planu startu (SESJA-AI-C-A: `players` z `start_plan.ai_owners`).
        assert!(game
            .state
            .players
            .iter()
            .any(|p| p.id == PlayerId::new(2) && !p.is_human));
        game.state.units.push(PlayableUnit {
            id: UnitId::new(900),
            owner_id: PlayerId::new(2),
            kind: PlayableUnitKind::Warrior,
            position: PositionDto::new(5, 5),
            movement: MovementPoints::from(2_u8),
            movement_max: MovementPoints::from(2_u8),
            selected: false,
        });
        let before = game.state().clone();
        assert_eq!(
            game.replace_unit_with_defs(900, "Wlocznik", &defs(), None),
            Err(PlayableError::UnitNotOwned(900))
        );
        assert_eq!(game.state(), &before, "brak mutacji");
    }

    #[test]
    fn brak_miasta_gracza_daje_no_city_for_replace() {
        let mut game = game_with_treasury();
        let unit = human_unit_id(&game);
        game.state
            .cities
            .retain(|city| city.owner_id != HUMAN_PLAYER_ID);
        let before = game.state().clone();
        assert_eq!(
            game.replace_unit_with_defs(unit, "Wlocznik", &defs(), None),
            Err(PlayableError::NoCityForReplace)
        );
        assert_eq!(game.state(), &before, "brak mutacji");
    }

    #[test]
    fn miasto_gracza_bez_stolicy_daje_no_city_for_replace() {
        let mut game = game_with_treasury();
        for city in &mut game.state.cities {
            if city.owner_id == HUMAN_PLAYER_ID {
                city.is_capital = false;
            }
        }
        let unit = human_unit_id(&game);
        assert_eq!(
            game.replace_unit_with_defs(unit, "Wlocznik", &defs(), None),
            Err(PlayableError::NoCityForReplace)
        );
        assert_eq!(
            game.set_capital_stock(StockRecord::from([("drewno".to_owned(), 5.0)])),
            Err(PlayableError::NoCityForReplace)
        );
        assert!(
            game.state().economy.city_stock.is_empty(),
            "brak puli bez stolicy"
        );
    }

    #[test]
    fn set_capital_stock_odrzuca_nieskonczone_wartosci() {
        let mut game = game_with_treasury();
        assert_eq!(
            game.set_capital_stock(StockRecord::from([("drewno".to_owned(), f64::NAN)])),
            Err(PlayableError::NonFiniteEconomy)
        );
        assert!(game.state().economy.city_stock.is_empty(), "stan bez zmian");
    }

    /// P6-ZWYCIESTWO-WIRING (kryterium 1, pin main.ts:34018-34025 / checkDefeat): gracz, ktory mial miasto
    /// i stracil wszystkie, przegrywa na fazie Victory. Test w module, bo wymaga ustawienia stanu miast.
    #[test]
    fn przegrana_po_utracie_wszystkich_miast_konczy_gre() {
        let mut game = PlayableGame::new_with_founded_start_city(StartGameParams {
            epoch_id: "kamien".to_owned(),
            ..StartGameParams::default()
        })
        .expect("nowa gra");
        game.advance_turn().expect("tura z miastem");
        assert!(game.state.gracz_kiedys_mial_miasto);
        assert_eq!(game.state.koniec_gry, None, "kamien: brak dominacji");
        game.state
            .cities
            .retain(|city| city.owner_id != HUMAN_PLAYER_ID);
        game.advance_turn().expect("tura po eliminacji");
        let result = game.state.koniec_gry.expect("przegrana po eliminacji");
        assert_eq!(
            result.rodzaj,
            crate::domain::victory::VictoryKind::Przegrana
        );
    }

    /// D3-75 KONIEC-GRY-DTO (pin main.ts:43488-43494, victoryScreen.ts:79-83): a defeat saves the screen data at the moment
    /// of the decision (turn as shown by the web, i.e. after `turn++` at main.ts:38156; era; civilization), and the DTO
    /// reads them. No end = no DTO.
    #[test]
    fn game_end_dto_defeat_carries_screen_data() {
        let mut game = PlayableGame::new_with_founded_start_city(StartGameParams {
            epoch_id: "kamien".to_owned(),
            ..StartGameParams::default()
        })
        .expect("nowa gra");
        assert_eq!(
            crate::domain::game_end_view::game_end_dto(&game.state),
            None
        );
        game.advance_turn().expect("turn with a city");
        game.state
            .cities
            .retain(|city| city.owner_id != HUMAN_PLAYER_ID);
        game.advance_turn().expect("turn after elimination");
        let dto = crate::domain::game_end_view::game_end_dto(&game.state).expect("koniec gry");
        assert_eq!(dto.rodzaj, civ_view_model::GameEndKind::Przegrana);
        // Game starts at turn 1; two advance_turn calls, the defeat is decided in the second one (state.turn == 2 then).
        // The web shows turn 3 there (turn++ runs before the victory check, main.ts:38156 and 43486-43493).
        assert_eq!(dto.tura, Some(3), "web turn after turn++ at the decision");
        assert_eq!(dto.udzial_mocy, None, "share only for dominacja");
        assert_eq!(
            dto.epoka, None,
            "era is not tracked: a named gap, not the start era"
        );
        assert!(
            dto.gaps.contains(&"epoka".to_owned()),
            "epoka named in gaps"
        );
        assert_eq!(civ_view_model::validate_game_end(&dto), Ok(()));
        let stats = game
            .state
            .koniec_gry_stats
            .clone()
            .expect("stats at end of game");
        assert_eq!(stats.tura, 3);
        assert_eq!(stats.epoka, None);
    }

    /// D3-75: mapping of dominacja and of the named gaps (pin victoryScreen.ts:208-283): the share only for dominacja,
    /// and a missing civilization or an era outside the table give gaps, not zeros.
    #[test]
    fn game_end_dto_dominacja_and_gaps() {
        use crate::domain::game_end_view::{game_end_dto, GameEndStats};
        use crate::domain::victory::{VictoryKind, VictoryResult};
        let mut game = kamien_game();
        game.state.koniec_gry = Some(VictoryResult {
            winner: 1,
            rodzaj: VictoryKind::Dominacja,
        });
        game.state.koniec_gry_stats = Some(GameEndStats {
            tura: 40,
            udzial_mocy: 0.61,
            epoka: Some(3),
            cywilizacja: "Rzym".to_owned(),
        });
        let dto = game_end_dto(&game.state).expect("dominacja");
        assert_eq!(dto.rodzaj, civ_view_model::GameEndKind::Dominacja);
        assert_eq!(dto.udzial_mocy, Some(0.61));
        assert_eq!(dto.epoka.as_deref(), Some("Żelazo")); // i18n-allow: game era label from the web table
        assert!(dto.gaps.is_empty());
        assert_eq!(civ_view_model::validate_game_end(&dto), Ok(()));

        game.state.koniec_gry_stats = Some(GameEndStats {
            tura: 40,
            udzial_mocy: 0.61,
            epoka: Some(9),
            cywilizacja: "  ".to_owned(),
        });
        let dto = game_end_dto(&game.state).expect("dominacja z lukami");
        assert_eq!(dto.epoka.as_deref(), Some("Epoka 9"));
        assert_eq!(dto.cywilizacja, None);
        assert_eq!(dto.gaps, vec!["cywilizacja".to_owned()]);
        assert_eq!(civ_view_model::validate_game_end(&dto), Ok(()));

        game.state.koniec_gry_stats = None;
        let dto = game_end_dto(&game.state).expect("koniec bez statystyk");
        assert_eq!(dto.tura, None);
        assert_eq!(dto.udzial_mocy, None, "no stats: share is not zero");
        assert_eq!(
            dto.gaps,
            vec![
                "tura".to_owned(),
                "udzialMocy".to_owned(),
                "epoka".to_owned(),
                "cywilizacja".to_owned()
            ]
        );
        assert_eq!(civ_view_model::validate_game_end(&dto), Ok(()));
    }

    fn kamien_game() -> PlayableGame {
        PlayableGame::new_with_founded_start_city(StartGameParams {
            epoch_id: "kamien".to_owned(),
            ..StartGameParams::default()
        })
        .expect("nowa gra")
    }

    /// Pin checkDefeat z flaga `false` (`graczKiedysMialMiasto` = false): utrata miast nie przegrywa.
    #[test]
    fn bez_zapamietanego_miasta_utrata_miast_nie_daje_przegranej() {
        let mut game = kamien_game();
        game.state.cities.clear();
        game.state.gracz_kiedys_mial_miasto = false;
        game.advance_turn().expect("koniec tury");
        assert_eq!(game.state.koniec_gry, None);
        assert!(!game.state.gracz_kiedys_mial_miasto);
    }

    /// Wczytanie zapisu bez flagi (pin jej nie zapisuje): flaga = false po deserializacji; odtworzenie ze
    /// miast (pin main.ts:46368-46370) przed utrata miasta daje przegrana na fazie Victory.
    #[test]
    fn wczytany_zapis_odtwarza_flage_ze_miast_przed_utrata() {
        let game = kamien_game();
        let json = serde_json::to_string(&game.state).expect("zapis");
        let mut loaded: PlayableState = serde_json::from_str(&json).expect("wczytanie");
        assert!(
            !loaded.gracz_kiedys_mial_miasto,
            "po wczytaniu flaga = false"
        );
        assert_eq!(loaded.koniec_gry, None);
        loaded.odtworz_flage_zwyciestwa_ze_miast();
        assert!(loaded.gracz_kiedys_mial_miasto, "stolica w zapisie");
        loaded
            .cities
            .retain(|city| city.owner_id != HUMAN_PLAYER_ID);
        let mut resumed = PlayableGame {
            state: loaded,
            phase_queue: game.phase_queue.clone(),
            fog: game.fog.clone(),
            siege_battle: None,
            siege_battles_started: 0,
            last_siege_tick: crate::domain::siege_surrender::SiegeTickReport::default(),
            last_ai_phase: crate::domain::ai_turn_exec::AiPhaseReport::default(),
            last_player_move: None,
            pending_improvements: PendingImprovementsTurn::new(),
            hex_clearing: Vec::new(),
        };
        resumed.advance_turn().expect("tura po wczytaniu");
        let result = resumed.state.koniec_gry.expect("przegrana po wczytaniu");
        assert_eq!(
            result.rodzaj,
            crate::domain::victory::VictoryKind::Przegrana
        );
    }
    /// P6-ZWYCIESTWO-WIRING (r3, semantyka pina main.ts:43441-43483): blad sprawdzenia zwyciestwa jest logowany
    /// (pin: console.error w catch) i tura trwa; blad NIE cofa tury. Wymuszenie bledu: nieznana epoka startu,
    /// ktora `victory_power_inputs` odrzuca.
    #[test]
    fn blad_sprawdzenia_zwyciestwa_nie_cofa_tury() {
        let mut game = kamien_game();
        game.state.params.epoch_id = "nieznana-epoka".to_owned();
        assert!(
            game.evaluate_victory().is_err(),
            "scenariusz: blad sprawdzenia"
        );
        let turn_before = game.state.turn;
        game.advance_turn()
            .expect("tura przechodzi mimo bledu sprawdzenia zwyciestwa");
        assert_eq!(game.state.turn, turn_before + 1);
        assert_eq!(game.state.koniec_gry, None, "blad nie ustawia konca gry");
    }
}

/// P4-1H (`R-RUSTPORT-P4-1H-CANCEL-Q2`): komenda gry z planami w stanie i obca jednostka; stanu
/// `PlayableGame` nie da sie zbudowac z zewnatrz modulu, wiec te przypadki sa tutaj, a wektory
/// czystej logiki w `tests/p4_1h_cancel_planned_march.rs`.
#[cfg(test)]
mod cancel_planned_march_game_tests {
    use super::*;

    const FOREIGN_UNIT: u64 = 900;

    fn plan(unit: u64, attack: Option<u64>) -> PlayablePlannedMarch {
        PlayablePlannedMarch {
            unit_id: UnitId::new(unit),
            dest_q: 4,
            dest_r: 2,
            attack_unit_id: attack.map(UnitId::new),
            general_target_id: None,
        }
    }

    fn game_with_plan(attack: Option<u64>) -> PlayableGame {
        let mut game = PlayableGame::new_with_founded_start_city(StartGameParams::default())
            .expect("scenariusz");
        let mut foreign = game.state.units[0].clone();
        foreign.id = UnitId::new(FOREIGN_UNIT);
        foreign.owner_id = PlayerId::new(2);
        game.state.units.push(foreign);
        let own = UnitId::new(STARTING_UNIT_ID);
        game.state
            .planned_marches
            .push(plan(STARTING_UNIT_ID, attack));
        game.state.planned_marches.push(plan(FOREIGN_UNIT, None));
        if let Some(target) = attack {
            game.state
                .march_attack_targets
                .insert(own, UnitId::new(target));
        }
        game.state
            .march_stop_notified
            .insert(own, PlayableMarchStopReason::Obstacle);
        game.state
            .march_stop_detail
            .insert(own, "Wstrzymano: przeszkoda".to_owned());
        game
    }

    fn has_own_entries(state: &PlayableState) -> bool {
        let own = UnitId::new(STARTING_UNIT_ID);
        state.planned_marches.iter().any(|p| p.unit_id == own)
            || state.march_attack_targets.contains_key(&own)
            || state.march_stop_notified.contains_key(&own)
            || state.march_stop_detail.contains_key(&own)
    }

    #[test]
    fn attack_plan_survives_without_force_and_is_cleared_with_force() {
        let mut game = game_with_plan(Some(FOREIGN_UNIT));
        let before = game.state.clone();
        game.cancel_planned_march(STARTING_UNIT_ID, false)
            .expect("wlasna jednostka");
        assert_eq!(game.state, before, "web main.ts:31052 return");
        game.cancel_planned_march(STARTING_UNIT_ID, true)
            .expect("wlasna jednostka");
        assert!(!has_own_entries(&game.state));
        assert_eq!(game.state.planned_marches, vec![plan(FOREIGN_UNIT, None)]);
    }

    #[test]
    fn plain_plan_is_cleared_without_force() {
        let mut game = game_with_plan(None);
        game.cancel_planned_march(STARTING_UNIT_ID, false)
            .expect("wlasna jednostka");
        assert!(!has_own_entries(&game.state));
        let after = game.state.clone();
        game.cancel_planned_march(STARTING_UNIT_ID, false)
            .expect("drugie wywolanie = Map.delete bez efektu");
        assert_eq!(game.state, after);
    }

    #[test]
    fn foreign_and_unknown_units_are_rejected_without_changes() {
        for force in [false, true] {
            let mut game = game_with_plan(Some(FOREIGN_UNIT));
            let before = game.state.clone();
            assert_eq!(
                game.cancel_planned_march(FOREIGN_UNIT, force),
                Err(PlayableError::UnitNotOwned(FOREIGN_UNIT))
            );
            assert_eq!(
                game.cancel_planned_march(424_242, force),
                Err(PlayableError::UnitNotFound(424_242))
            );
            assert_eq!(game.state, before);
        }
    }
}

#[cfg(test)]
mod r7k7c_rollback_tests {
    //! P6-WIRE-R7K7C (zarzut 6, runda 2): cofniecie salda skarbca po bledzie kolejki faz.
    //! Faza Diplomacy zdazy zastosowac przyrost (danina AI 2 -> gracz 1), a potem kolejka okazuje sie
    //! niekompletna (`phases.len() != PHASE_COUNT`). Migawka `economy_before` musi cofnac skarbiec i skarbiec AI.
    use super::*;
    use crate::domain::diplomacy::{ActiveDeal, TreatyEconomy, TreatyKind};
    use crate::domain::events::EventQueue;
    use crate::domain::PlayerId;

    fn tribute_game() -> PlayableGame {
        let game = PlayableGame::new(StartGameParams {
            seed: 11,
            ..StartGameParams::default()
        })
        .expect("scenario");
        // Wlasciciel 2 jest juz AI z planu startu (SESJA-AI-C-A: `players` z `start_plan.ai_owners`).
        assert!(game
            .state
            .players
            .iter()
            .any(|p| p.id == PlayerId::new(2) && !p.is_human));
        let mut deal = ActiveDeal::new(
            TreatyKind::Vassalization,
            PlayerId::new(2),
            PlayerId::new(1),
            1,
            None,
        );
        deal.id = "danina".to_owned();
        deal.economy = Some(TreatyEconomy {
            payer_owner_id: PlayerId::new(2),
            receiver_owner_id: PlayerId::new(1),
            money_per_turn: 40.0,
        });
        let mut state = game.state().clone();
        state.economy.treasury = 10.0;
        state.economy.ai_treasury_by_owner.insert(2, 100.0);
        state.war.diplomacy.add_deal(deal);
        PlayableGame::from_state(state)
    }

    #[test]
    fn niekompletna_kolejka_cofa_przyrost_skarbca_z_fazy_dyplomacji() {
        let mut game = tribute_game();
        let turn = game.state().turn;
        // Kolejka bez fazy AI: Diplomacy zastosuje platnosc, a `advance_turn` odrzuci niekompletna kolejke.
        game.phase_queue = EventQueue::new();
        for phase in TurnPhase::all() {
            if *phase != TurnPhase::Ai {
                game.phase_queue
                    .enqueue(turn, *phase, event_for_phase(turn, *phase));
            }
        }
        let err = game
            .advance_turn()
            .expect_err("niekompletna kolejka -> blad");
        assert!(
            matches!(err, PlayableError::TurnPhaseQueueIncomplete { .. }),
            "{err:?}"
        );
        // Bez cofniecia byloby 50 (gracz) i 60 (AI): przyrost z Diplomacy musi zostac cofniety.
        assert_eq!(
            game.state().economy.treasury,
            10.0,
            "skarbiec gracza cofniety"
        );
        assert_eq!(
            game.state().economy.ai_treasury_by_owner.get(&2).copied(),
            Some(100.0),
            "skarbiec AI cofniety"
        );
        assert_eq!(game.state().turn, turn, "tura sie nie zwieksza");
    }
}

#[cfg(test)]
mod siege_battle_exit_tests {
    //! R-RUSTPORT-P6-K5LOOP-WIRING-B-Q1 obrona r1 (Z6, D-WIRB-8): `FinishSiegeBattle` jest zawsze wyjsciem z bitwy.
    //! Blad zastosowania wyniku (tu: miasto usuniete ze stanu gry poza komendami — jedyny sposob, by w tescie wywolac
    //! blad po koncu bitwy bez sciezki nieportowanej) zamyka bitwe bez zmiany stanu i odblokowuje komendy mapy.
    use super::*;
    use crate::domain::diplomacy::{CivilizationPair, Relation, RelationStatus};
    use crate::domain::siege_battle_session::SessionError;
    use crate::domain::{CityId, PlayerId, UnitId};

    const CITY: u64 = 900;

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
                type_id: Some("Wojownik".to_owned()),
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
            t.forest = false;
            t.passable = true;
        }
        st.units.clear();
        st.economy.units.clear();
        st.players.push(PlayablePlayer {
            id: PlayerId::new(101),
            name: "wrog".into(),
            civilization: "rzymianie".into(),
            is_human: false,
        });
        st.war.diplomacy.set_relation(
            CivilizationPair::new(PlayerId::new(1), PlayerId::new(101)),
            Relation::new(50.0, 50.0, RelationStatus::War),
        );
        st.cities.push(PlayableCity {
            id: CityId::new(CITY),
            owner_id: PlayerId::new(101),
            name: "Twierdza".into(),
            position: PositionDto::new(4, 3),
            is_capital: false,
            population: 3,
            culture: 0,
        });
        st.stores
            .buildings_by_city
            .insert(CITY, vec!["palisada".to_owned()]);
        st.oblegane.insert(CityId::new(CITY));
        for i in 0..5 {
            add_unit(&mut st, 7001 + i, 1, (5, 3));
        }
        add_unit(&mut st, 8001, 101, (4, 3));
        PlayableGame::from_state(st)
    }

    #[test]
    fn finish_z_bledem_zamyka_bitwe_bez_zmiany_stanu() {
        let mut g = storm_game();
        g.start_siege_storm(CITY, 7001).expect("start");
        // Przed koncem: `NotFinished` nie zamyka bitwy.
        assert_eq!(
            g.finish_siege_battle(),
            Err(SiegeBattleError::Session(SessionError::NotFinished))
        );
        assert!(g.siege_battle().is_some());
        g.skip_siege_battle().expect("skip");
        g.state.cities.retain(|c| c.id.get() != CITY);
        let before = g.state.clone();
        let e = g.finish_siege_battle().expect_err("blad zastosowania");
        assert!(
            matches!(e, SiegeBattleError::Aborted { city_id: CITY, .. }),
            "{e:?}"
        );
        assert!(g.siege_battle().is_none(), "bitwa zamknieta");
        assert_eq!(g.state, before, "stan bez zmian");
        assert!(!matches!(
            g.advance_turn(),
            Err(PlayableError::SiegeBattleInProgress { .. })
        ));
        assert_eq!(
            g.finish_siege_battle(),
            Err(SiegeBattleError::NoActiveBattle)
        );
    }
}

#[cfg(test)]
mod owner_labels_refresh_tests {
    //! R-CLAUDE-PM-DISPLAYNAME-A (obrona r2): etykiety wlascicieli sa odswiezane po `advance_turn`
    //! (AI zaklada miasta, miasta zmieniaja wlasciciela), nie tylko przy starcie/wczytaniu/pierwszym miescie.
    use super::*;

    fn founded() -> PlayableGame {
        let mut game = PlayableGame::new(StartGameParams {
            seed: 11,
            ..StartGameParams::default()
        })
        .expect("sesja");
        game.found_first_city(None).expect("pierwsze miasto");
        game
    }

    #[test]
    fn advance_turn_refreshes_labels_after_city_state_city_appears() {
        let mut game = founded();
        let owner = game
            .state
            .owner_labels
            .iter()
            .find(|l| l.is_city_state)
            .map(|l| l.owner_id)
            .expect("miasto-panstwo");
        // Miasto-panstwo traci miasto (stan sprzed zalozenia przez AI): etykieta bez nazwy miasta.
        let template = game
            .state
            .cities
            .iter()
            .find(|c| c.owner_id == owner)
            .expect("miasto PM")
            .clone();
        game.state.cities.retain(|c| c.owner_id != owner);
        game.state.refresh_owner_labels();
        let stale = game
            .state
            .owner_labels
            .iter()
            .find(|l| l.owner_id == owner)
            .expect("etykieta")
            .label
            .clone();
        assert!(!stale.contains("Zalozone przez AI"), "{stale}");
        // Miasto pojawia sie miedzy odswiezeniami (jak zalozenie AI / zdobycie): cache jest nieaktualny.
        let mut founded_city = template;
        founded_city.name = "Zalozone przez AI".to_owned();
        game.state.cities.push(founded_city);
        game.advance_turn().expect("tura");
        let label = game
            .state
            .owner_labels
            .iter()
            .find(|l| l.owner_id == owner)
            .expect("etykieta po turze")
            .label
            .clone();
        assert!(
            label.starts_with("Zalozone przez AI"),
            "etykieta po turze: {label}"
        );
        assert_eq!(game.state.owner_labels, game.state.compute_owner_labels());
    }
}

#[cfg(test)]
mod clearing_city_tests {
    use super::*;

    /// Galaz `ResourceCapUnknown` w `human_resource_cap` (nieznana etykieta trudnosci). Przez `advance_turn` jest
    /// zaslonieta przez faze wojny (`run_diplomacy_war_phase`, ta sama mapa etykiet przez `game_difficulty_of`),
    /// wiec galaz sprawdzana jest bezposrednio. Stan nie jest zmieniany (`&self`).
    #[test]
    fn k3_nieznana_trudnosc_daje_resource_cap_unknown() {
        let base = PlayableGame::new_with_founded_start_city(StartGameParams {
            seed: 7,
            ..StartGameParams::default()
        })
        .expect("scenariusz: sesja z miastem gracza");
        let mut state = base.state.clone();
        state.params.difficulty = "Koszmar".to_owned();
        let broken = PlayableGame::from_state(state);
        assert!(
            matches!(
                broken.human_resource_cap(),
                Err(PlayableError::ResourceCapUnknown(_))
            ),
            "cap magazynu przy nieznanej trudnosci musi byc bledem ResourceCapUnknown"
        );
    }

    /// Web `finalizeCityFounding` (`main.ts:16172-16173`): miasto na heksie wycinki konczy wycinke bez zwrotu Pracy
    /// i las znika. Przypadek to zalozenie miasta w FAZIE AI (web `foundCityAt`, `main.ts:42551`; Rust
    /// `exec_found_city`, `ai_turn_exec.rs`). Kolejnosc weba: tick wycinek (`main.ts:38710`) idzie PRZED faza AI
    /// (`runWorldEndTurn`, `main.ts:40305+`), wiec w turze zalozenia tick jeszcze widzi wycinke i daje jej plon jednej
    /// tury. Zwrotu Pracy nie ma: asercja `praca_pool == pool_after_start` dotyczy wlasnie braku zwrotu, a asercja
    /// drewna dotyczy kolejnosci AI wzgledem ticku (plon tury przed zakonczeniem), nie zakladania przed tickiem.
    /// Rust: `CANONICAL_PHASE_ORDER` ma Economy przed Ai, wiec miasto dolozone przed `advance_turn` (zapis stanu,
    /// bo planista AI nie jest wywolywany z testu) odpowiada zalozeniu w fazie AI; tick Economy nie patrzy na miasta,
    /// wiec daje ten sam plon co web. Zalozenie miasta PRZED tickiem (pierwsze miasto gracza, `found_first_city`,
    /// `first_city.rs:146`) konczy wycinke od razu i plonu nie daje; to inny przypadek, nie ten test.
    /// Test idzie przez komendy i `advance_turn`: wycinka startuje `build_improvement`, a zakonczenie wykonuje hook
    /// fazy AI (`end_clearings_under_cities` po `run_ai_phase_session`), nie wywolanie funkcji z testu.
    /// Ograniczenie danych: pin ma `wyrab.wycinka.tury = 1`, a faza Economy (tick wycinek) idzie przed faza AI tej
    /// samej tury (`CANONICAL_PHASE_ORDER`), wiec przy danych pinu wycinka konczy sie w Economy i hook AI nie ma
    /// czego zakonczyc. Dlatego przypadek ustawia `turns_left = 2` WPROST (jedyny zapis stanu wycinki w tym tescie,
    /// synthetyczny, jak w tescie ponizej): tick Economy daje plon jednej tury i zostawia 1 ture, a zakonczenie
    /// pochodzi z hooka AI.
    #[test]
    fn zalozenie_miasta_na_wycince_konczy_ja_bez_zwrotu_pracy() {
        let mut game = PlayableGame::new_with_founded_start_city(StartGameParams {
            seed: 7,
            ..StartGameParams::default()
        })
        .expect("scenariusz: sesja z miastem gracza");
        let capital = game
            .state
            .cities
            .iter()
            .find(|city| city.owner_id == PlayerId::new(HUMAN_OWNER_ID.unsigned_abs()))
            .cloned()
            .expect("miasto gracza");
        let (cq, cr) = (
            i32::from(capital.position.x()),
            i32::from(capital.position.y()),
        );
        let target = game
            .state
            .map
            .tiles
            .iter()
            .map(|t| (i32::from(t.position.x()), i32::from(t.position.y())))
            .find(|&(q, r)| (q, r) != (cq, cr) && (q - cq).abs() <= 1 && (r - cr).abs() <= 1)
            .expect("heks obok stolicy");
        let index = game
            .tile_index_at(target.0, target.1)
            .expect("indeks heksu");
        game.state.map.tiles[index].terrain = PlayableTerrain::Grassland;
        game.state.map.tiles[index].forest = true;
        game.set_owner_praca_pool(HUMAN_OWNER_ID.unsigned_abs(), 1_000.0)
            .expect("pula");
        game.build_improvement("wyrab", target.0, target.1)
            .expect("start wycinki");
        let pool_after_start = game.praca_pool();
        let hk = hex_key(target.0, target.1);
        game.hex_clearing
            .iter_mut()
            .find(|entry| entry.0 == hk)
            .expect("wycinka po starcie")
            .1
            .turns_left = 2;
        let per_turn = game
            .hex_clearing
            .iter()
            .find(|entry| entry.0 == hk)
            .expect("wycinka po starcie")
            .1
            .praca_per_turn as f64;
        let one_turn_wood = game.wood_inflow(per_turn);
        let wood_before: f64 = game
            .state
            .economy
            .city_stock
            .values()
            .filter_map(|stock| stock.get("drewno"))
            .sum();

        let mut founded = capital.clone();
        founded.id = CityId::new(9_999);
        founded.is_capital = false;
        founded.position = PositionDto::new(target.0 as u16, target.1 as u16);
        game.state.cities.push(founded);
        // Web `tickEmpireResourcePipeline` credits the logistic resources (wood included) of every city into
        // `city.surowce` on each `advanceCityEconomy` (`turn-economy.ts:1764-1800`, called from `:2619` inside
        // `advanceCityEconomy`, `:2353`). The Economy-phase tick adds that credit on top of the clearing yield, so the
        // expectation is the clearing yield plus the tick credit, both measured on the pre-turn state.
        let wood_in_stock = |stock: Option<&BTreeMap<String, f64>>| {
            stock.and_then(|s| s.get("drewno")).copied().unwrap_or(0.0)
        };
        let tick_wood_credit: f64 =
            crate::domain::turn_economy_loop::run_session_economy_tick(&game.state)
                .cities
                .iter()
                .map(|city| {
                    let id: u64 = city.id.parse().expect("numeric city id");
                    wood_in_stock(city.surowce.as_ref())
                        - wood_in_stock(game.state.economy.city_stock.get(&id))
                })
                .sum();
        // Web per city production (`main.ts:39765-39779`): a city with an empty queue puts its whole Work into the
        // imperial pool, so the turn adds that gain (and pays the improvement upkeep, `:39967`); a refund of the
        // clearing cost would come on top of it.
        let tick = crate::domain::turn_economy_loop::run_session_economy_tick(&game.state);
        let human = HUMAN_OWNER_ID;
        let city_work: f64 = tick
            .outcome
            .tick
            .result
            .per_city
            .iter()
            .filter(|city| city.owner_id == human)
            .map(|city| city.do_budynkow + city.do_puli)
            .sum();
        let upkeep = tick
            .outcome
            .tick
            .result
            .praca_upkeep_by_owner
            .get(&human)
            .copied()
            .unwrap_or(0.0);

        game.advance_turn().expect("koniec tury");

        assert!(
            game.hex_clearing.is_empty(),
            "faza AI nie zakonczyla wycinki pod miastem"
        );
        assert_eq!(
            game.praca_pool(),
            (pool_after_start + city_work - upkeep).max(0.0),
            "miasto nie moze zwracac Pracy"
        );
        let tile = &game.state.map.tiles[index];
        assert_eq!(
            (tile.terrain, tile.forest),
            (PlayableTerrain::Grassland, false)
        );
        let wood_after: f64 = game
            .state
            .economy
            .city_stock
            .values()
            .filter_map(|stock| stock.get("drewno"))
            .sum();
        assert!(
            (wood_after - wood_before - one_turn_wood - tick_wood_credit).abs() < 1e-9,
            "this turn adds one clearing yield and the Economy tick credit, and no second clearing yield"
        );
    }
    /// Web `tickHexClearing` (`game/improvement-tech.ts:176`) dla stanu z `turnsLeft: 3` (przypadek syntetyczny
    /// wektorow weba: dane pinu maja `tury: 1`, wiec wiele tur sprawdza sie tylko na tym przypadku). Test bialej
    /// skrzynki: stan wlozony do `hex_clearing`, bo komenda nie da tury > 1 przy danych pinu. Sprawdzane sa
    /// plony kolejnych tick-ow z wektora i znikniecie lasu po wygasnieciu.
    #[test]
    fn tick_wycinki_trzy_tury_zgodny_z_wektorem_weba() {
        let doc: serde_json::Value = serde_json::from_str(include_str!(
            "../../tests/p6_ulepszenia_budowa_vectors/clearing.json"
        ))
        .expect("wektory weba");
        let case = doc["przypadki"]
            .as_array()
            .expect("przypadki")
            .iter()
            .find(|case| case["key"] == "_syntetyczny_3_tury")
            .expect("przypadek syntetyczny");
        let grants: Vec<f64> = case["grants"]
            .as_array()
            .expect("plony")
            .iter()
            .map(|v| v.as_f64().expect("liczba"))
            .collect();
        let mut game = PlayableGame::new_with_founded_start_city(StartGameParams {
            seed: 7,
            ..StartGameParams::default()
        })
        .expect("scenariusz: sesja z miastem gracza");
        let capital = game
            .state
            .cities
            .iter()
            .find(|city| city.owner_id == PlayerId::new(HUMAN_OWNER_ID.unsigned_abs()))
            .expect("miasto gracza")
            .position;
        let (cq, cr) = (i32::from(capital.x()), i32::from(capital.y()));
        let index = game.tile_index_at(cq, cr).expect("heks stolicy");
        game.state.map.tiles[index].terrain = PlayableTerrain::Grassland;
        game.state.map.tiles[index].forest = true;
        game.hex_clearing.push((
            hex_key(cq, cr),
            HexClearingState {
                q: cq,
                r: cr,
                turns_left: 3,
                praca_per_turn: 20,
                owner_id: HUMAN_OWNER_ID,
            },
        ));
        let mut previous = 0.0;
        for grant in &grants {
            game.tick_hex_clearing().expect("tick wycinki");
            let wood: f64 = game
                .state
                .economy
                .city_stock
                .values()
                .filter_map(|stock| stock.get("drewno"))
                .sum();
            assert!(
                (wood - previous - grant).abs() < 1e-9,
                "plon tury {grant} nie zgadza sie"
            );
            previous = wood;
        }
        assert!(
            game.hex_clearing.is_empty(),
            "wycinka po trzech turach nie wygasla"
        );
        let tile = &game.state.map.tiles[index];
        assert_eq!(
            (tile.terrain, tile.forest),
            (PlayableTerrain::Grassland, false)
        );
    }
}

#[cfg(test)]
mod brake_war_advance_tests {
    //! R-CLAUDE-D6-WOJNA-HAMULEC-20261223: skutki wojny z hamulca przez `advance_turn` (bez recznego wpisu War).
    //! Kryzys wprowadzany przez stan relacji (niska ufnosc), nie przez wpis wojny; wojne ustawia dopiero hamulec.
    use super::*;
    use crate::domain::credibility::{CredibilityEvent, CredibilityRegistry};
    use crate::domain::diplomacy::{
        ActiveDeal, CivilizationPair, Relation, RelationStatus, TreatyKind,
    };

    const HUMAN: u64 = 1;
    const AI: u64 = 2;

    fn pair() -> CivilizationPair {
        CivilizationPair::new(PlayerId::new(HUMAN), PlayerId::new(AI))
    }

    /// Gracz + AI z miastem (para fazy Diplomacy), relacja w kryzysie (ufnosc ponizej progu hamulca).
    fn crisis_game() -> PlayableGame {
        let mut game = PlayableGame::new(StartGameParams {
            seed: 11,
            ..StartGameParams::default()
        })
        .expect("scenario");
        game.state.cities.push(PlayableCity {
            id: CityId::new(900),
            owner_id: PlayerId::new(AI),
            name: "AI-city".to_owned(),
            position: PositionDto::new(5, 5),
            is_capital: true,
            population: FOUNDING_CITY_POPULATION,
            culture: 0,
        });
        game.state.war.diplomacy.set_relation(
            pair(),
            Relation::new(-100.0, -100.0, RelationStatus::Neutral),
        );
        game
    }

    /// Scenariusz od tury 40 (web `DELAY_INTER_CIV_WARS_UNTIL_TURN`): wojny miedzy graczem a AI sa otwarte dopiero
    /// po R1, wiec kryzys startuje po 39 turach zwyklej gry. Relacja w kryzysie ustawiona po tych turach.
    fn crisis_game_at_40() -> PlayableGame {
        let mut game = PlayableGame::new(StartGameParams {
            seed: 11,
            ..StartGameParams::default()
        })
        .expect("scenario");
        game.state.cities.push(PlayableCity {
            id: CityId::new(900),
            owner_id: PlayerId::new(AI),
            name: "AI-city".to_owned(),
            position: PositionDto::new(5, 5),
            is_capital: true,
            population: FOUNDING_CITY_POPULATION,
            culture: 0,
        });
        for _ in 0..39 {
            game.advance_turn().expect("tura przed kryzysem");
        }
        game.state.war.diplomacy.set_relation(
            pair(),
            Relation::new(-100.0, -100.0, RelationStatus::Neutral),
        );
        game
    }

    fn relation_status(game: &PlayableGame) -> RelationStatus {
        game.state()
            .war
            .diplomacy
            .relation(PlayerId::new(HUMAN), PlayerId::new(AI))
            .map(|r| r.status)
            .expect("relacja pary")
    }

    /// Prowadzi tury az do wojny pary (limit 20). Zwraca ture, w ktorej relacja stala sie `War`.
    fn advance_until_war(game: &mut PlayableGame) -> u32 {
        for _ in 0..20 {
            game.advance_turn().expect("tura przechodzi");
            if relation_status(game) == RelationStatus::War {
                return game.state().turn - 1;
            }
        }
        panic!("hamulec nie wypowiedzial wojny w 20 turach");
    }

    #[test]
    fn bramka_r1_blokuje_wojne_przed_tura_40() {
        let mut game = crisis_game();
        for _ in 0..30 {
            game.advance_turn().expect("tura przechodzi");
        }
        assert!(game.state().turn < 40);
        assert_ne!(
            relation_status(&game),
            RelationStatus::War,
            "R1: przed tura 40 brak wojny"
        );
        assert!(game.state().war.brake_phase.at_war.is_empty());
        assert!(
            !game.state().war.brake_phase.counters.is_empty(),
            "para czeka w kolejce"
        );
    }

    #[test]
    fn hamulec_war_sets_relation_war_and_at_war_through_advance_turn() {
        let mut game = crisis_game_at_40();
        let declared_in = advance_until_war(&mut game);
        assert_eq!(relation_status(&game), RelationStatus::War);
        assert!(game
            .state()
            .war
            .brake_phase
            .at_war
            .contains(&(HUMAN as i64, AI as i64)));
        assert!(
            game.state().war.brake_phase.counters.is_empty(),
            "licznik kryzysu skasowany po wojnie"
        );
        assert!(declared_in >= 1);
    }

    #[test]
    fn hamulec_war_sets_pair_meta_and_breaks_treaty_without_aggressor_flag() {
        let mut game = crisis_game_at_40();
        game.state.war.diplomacy.deals.push(ActiveDeal::new(
            TreatyKind::Nap,
            PlayerId::new(HUMAN),
            PlayerId::new(AI),
            0,
            None,
        ));
        let przed =
            CredibilityRegistry::from_meta(&game.state().war.opaque).expect("rejestr przed wojna");
        let declared_in = advance_until_war(&mut game);
        let war = &game.state().war;
        assert!(
            war.diplomacy.deals.iter().all(|d| d.parties != pair()),
            "traktat pary zerwany wojna"
        );
        let meta = crate::domain::turn_war_dipl_steps::read_pair_meta(war)
            .expect("meta par czytelne")
            .remove(&pair())
            .expect("meta pary zapisana");
        assert_eq!(meta.wojna_od_tury, Some(f64::from(declared_in)));
        assert_eq!(meta.n1_zastosowany, Some(false));
        // web `breakTreatiesOnWar(..., {bezKary: true})`: zerwanie NAP przez hamulec nie karze zadnej strony.
        // Sprawdzane sa tylko zdarzenia dopisane po zerwaniu/wojnie: rejestr przed wojna zawiera juz nagrode
        // `WieloletniPokoj` (tura 30, obie strony), ktora nie ma nic wspolnego z zerwaniem NAP.
        let rejestr = CredibilityRegistry::from_meta(&war.opaque).expect("rejestr czytelny");
        for owner in [HUMAN as i64, AI as i64] {
            let przed_n = przed.events_of(owner).len();
            let nowe = rejestr.events_of(owner).get(przed_n..).unwrap_or(&[]);
            assert!(
                nowe.iter()
                    .all(|e| e.sign != crate::domain::credibility::EventSign::Penalty),
                "bezKary: zerwanie NAP przez hamulec nie karze wlasciciela {owner}: {nowe:?}"
            );
        }
        let flags = war
            .opaque
            .get("aggressorFlagUntilByOwner")
            .and_then(|v| v.as_object());
        assert!(
            flags.is_none_or(|m| !m.contains_key("1") && !m.contains_key("2")),
            "wojna z hamulca nie nadaje flagi agresora"
        );
    }

    #[test]
    fn at_war_pair_is_not_declared_again_and_peace_clears_at_war() {
        let mut game = crisis_game_at_40();
        advance_until_war(&mut game);
        let before = game.state().war.diplomacy.clone();
        for _ in 0..5 {
            game.advance_turn().expect("tura w wojnie");
        }
        assert_eq!(relation_status(&game), RelationStatus::War);
        assert!(game.state().war.brake_phase.counters.is_empty());
        assert_eq!(
            game.state().war.diplomacy.relations.len(),
            before.relations.len()
        );

        game.state
            .war
            .diplomacy
            .set_relation(pair(), Relation::new(0.0, 0.0, RelationStatus::Peace));
        game.advance_turn().expect("tura po pokoju");
        assert!(
            !game
                .state()
                .war
                .brake_phase
                .at_war
                .contains(&(HUMAN as i64, AI as i64)),
            "pokoj zdejmuje pare z at_war (jeden stan wojny)"
        );
    }

    /// K2 (web `recordWarDeclarationEvent(declarer, victim, 'Wojna z progu zaufania')`, main.ts:11716): wojna z hamulca
    /// z udzialem gracza dopisuje karte `war-<tura>-<declarer>-<victim>` z id webowymi (gracz = 0, AI = 1).
    /// Deklaruje AI (gracz nie wypowiada automatycznie), wiec id to `war-<tura>-1-0`.
    #[test]
    fn hamulec_war_z_graczem_dopisuje_karte_zdarzenia_z_powodem_progu() {
        let mut game = crisis_game_at_40();
        let declared_in = advance_until_war(&mut game);
        let karty: Vec<_> = game
            .state()
            .capture_events
            .war_event_log
            .iter()
            .filter(|e| e.id.starts_with("war-"))
            .collect();
        assert_eq!(karty.len(), 1, "jedna karta wojny z hamulca: {karty:?}");
        let karta = karty[0];
        assert_eq!(karta.id, format!("war-{declared_in}-1-0"));
        assert_eq!(karta.turn_created, i64::from(declared_in));
        assert_eq!(karta.kind, "enemy");
        assert!(!karta.negative, "web: wpis bez pola negative");
        assert!(
            karta.title.starts_with("Wojna z progu zaufania \u{2014} "),
            "powod 'Wojna z progu zaufania' przed tytulem: {}",
            karta.title
        );
    }

    /// Web `recordWarDeclarationEvent`: para bez gracza i para z barbarzynca nie dostaja karty; powtorka tej samej
    /// pary w tej turze nie dubluje karty; podtytul tylko przy wiecej niz jednym wrogu (sortowany).
    #[test]
    fn karta_wojny_pomija_pary_bez_gracza_i_deduplikuje() {
        use crate::domain::siege_capture_events::{CaptureEventStore, WarDeclarationArgs};
        let mut store = CaptureEventStore {
            turn: 40,
            ..CaptureEventStore::default()
        };
        fn args<'a>(
            declarer: i64,
            victim: i64,
            barbarian_involved: bool,
            enemy_label: &'a str,
            other_enemy_labels: &'a [String],
        ) -> WarDeclarationArgs<'a> {
            WarDeclarationArgs {
                declarer,
                victim,
                barbarian_involved,
                enemy_label,
                other_enemy_labels,
                reason_label: Some("Wojna z progu zaufania"),
            }
        }
        let brak: Vec<String> = Vec::new();
        store.record_war_declaration_event(&args(1, 2, false, "owner1", &brak));
        assert!(
            store.war_event_log.is_empty(),
            "para AI-AI bez gracza: brak karty"
        );
        store.record_war_declaration_event(&args(1, 0, true, "owner1", &brak));
        assert!(
            store.war_event_log.is_empty(),
            "para z barbarzynca: brak karty"
        );
        store.record_war_declaration_event(&args(1, 0, false, "owner1", &brak));
        store.record_war_declaration_event(&args(1, 0, false, "owner1", &brak));
        assert_eq!(
            store.war_event_log.len(),
            1,
            "powtorka pary w turze nie dubluje karty"
        );
        assert_eq!(
            store.war_event_log[0].subtitle, "",
            "jeden wrog: bez podtytulu"
        );
        let inni = vec!["owner3".to_owned()];
        store.record_war_declaration_event(&args(4, 0, false, "owner4", &inni));
        assert_eq!(store.war_event_log.len(), 2);
        assert_eq!(
            store.war_event_log[0].subtitle,
            "W stanie wojny z: owner3, owner4"
        );
        assert_eq!(
            store.war_event_log[0].title,
            "Wojna z progu zaufania \u{2014} owner4 wypowiedziało wojnę"
        );
    }

    #[test]
    fn hamulec_declaration_run_is_deterministic_across_two_sessions() {
        let mut first = crisis_game_at_40();
        let mut second = crisis_game_at_40();
        let a = advance_until_war(&mut first);
        let b = advance_until_war(&mut second);
        assert_eq!(a, b);
        assert_eq!(first.state().war, second.state().war);
    }

    const ALLY: u64 = 3;

    fn add_city(game: &mut PlayableGame, id: u64, owner: u64, x: u16, y: u16) {
        game.state.cities.push(PlayableCity {
            id: CityId::new(id),
            owner_id: PlayerId::new(owner),
            name: format!("city-{id}"),
            position: PositionDto::new(x, y),
            is_capital: false,
            population: FOUNDING_CITY_POPULATION,
            culture: 0,
        });
    }

    /// Crisis HUMAN-AI plus a third owner ALLY (own city) with an alliance to the declaring AI.
    /// `ally_trust` = trust of ALLY toward the AI (the requesting ally for the honor rule).
    fn alliance_game(ally_trust: f64) -> PlayableGame {
        let mut game = crisis_game_at_40();
        add_city(&mut game, 902, ALLY, 9, 9);
        let ally_pair = |o: u64| CivilizationPair::new(PlayerId::new(ALLY), PlayerId::new(o));
        game.state.war.diplomacy.set_relation(
            ally_pair(HUMAN),
            Relation::new(100.0, 100.0, RelationStatus::Neutral),
        );
        game.state.war.diplomacy.set_relation(
            ally_pair(AI),
            Relation::new(ally_trust, 100.0, RelationStatus::Neutral),
        );
        game.state.war.diplomacy.deals.push(ActiveDeal::new(
            TreatyKind::FullAlliance,
            PlayerId::new(AI),
            PlayerId::new(ALLY),
            0,
            None,
        ));
        game
    }

    fn ally_relation(game: &PlayableGame, a: u64, b: u64) -> Option<RelationStatus> {
        game.state()
            .war
            .diplomacy
            .relation(PlayerId::new(a), PlayerId::new(b))
            .map(|r| r.status)
    }

    /// Wartosc pierwszego zdarzenia danego typu w rejestrze wiarygodnosci wlasciciela (`None` = brak).
    fn credibility_value(game: &PlayableGame, owner: i64, typ: CredibilityEvent) -> Option<f64> {
        CredibilityRegistry::from_meta(&game.state().war.opaque)
            .expect("rejestr wiarygodnosci czytelny")
            .events_of(owner)
            .iter()
            .find(|e| e.typ == typ)
            .map(|e| e.original_value)
    }

    #[test]
    fn sojusznik_ai_dolacza_do_wojny_przez_advance_turn() {
        let mut game = alliance_game(50.0);
        advance_until_war(&mut game);
        assert_eq!(
            ally_relation(&game, ALLY, HUMAN),
            Some(RelationStatus::War),
            "sojusznik AI wszedl w wojne z celem obowiazku"
        );
        assert!(game
            .state()
            .war
            .brake_phase
            .at_war
            .contains(&(HUMAN as i64, ALLY as i64)));
        assert!(
            game.state()
                .war
                .diplomacy
                .deals
                .iter()
                .any(|d| d.parties == CivilizationPair::new(PlayerId::new(AI), PlayerId::new(ALLY))),
            "web breakTreatiesOnWar(ally, cel): sojusz dolaczajacego z deklarujacym zostaje"
        );
        assert_eq!(
            credibility_value(
                &game,
                ALLY as i64,
                CredibilityEvent::PomocSojusznikowiRealna
            ),
            Some(20.0),
            "P5 pomoc sojusznikowi realna (+20), bez N2 (obrona sojuszu)"
        );
        assert_eq!(
            credibility_value(&game, ALLY as i64, CredibilityEvent::ZlamaniePaktuSojusz),
            None,
            "obrona sojuszu: brak N2"
        );
    }

    /// Obrona r4 (zarzut 1, K2): dolaczenie sojusznika AI do wojny z graczem zapisuje karte
    /// `war-<tura>-<sojusznik web>-0` (web `joinAllyToWar` -> `recordWarDeclarationEvent(ally, gracz)`, main.ts:23817),
    /// a karta hamulca tej pary (`war-<tura>-1-0`) lezy nad nia (web `unshift` po `applyAllianceObligationsOnWar`).
    #[test]
    fn sojusznik_dolaczajacy_do_wojny_z_graczem_dopisuje_karte_przed_karta_hamulca() {
        let mut game = alliance_game(50.0);
        let tura = advance_until_war(&mut game);
        assert_eq!(
            ally_relation(&game, ALLY, HUMAN),
            Some(RelationStatus::War),
            "sojusznik AI wszedl w wojne z graczem"
        );
        let karty: Vec<&str> = game
            .state()
            .capture_events
            .war_event_log
            .iter()
            .filter(|e| e.id.starts_with("war-"))
            .map(|e| e.id.as_str())
            .collect();
        assert_eq!(
            karty,
            vec![format!("war-{tura}-1-0"), format!("war-{tura}-2-0")],
            "kolejnosc web: karta hamulca (AI 1 -> gracz 0) przed karta dolaczenia (sojusznik 2 -> gracz 0)"
        );
        let dolaczenie = game
            .state()
            .capture_events
            .war_event_log
            .iter()
            .find(|e| e.id == format!("war-{tura}-2-0"))
            .expect("karta dolaczenia");
        assert_eq!(dolaczenie.title, "owner2 wypowiedziało wojnę");
        assert!(
            !dolaczenie.title.contains("progu"),
            "joinAllyToWar: bez powodu 'Wojna z progu zaufania'"
        );
        assert_eq!(dolaczenie.kind, "enemy");
        assert!(!dolaczenie.negative, "web: wpis bez pola negative");
    }

    #[test]
    fn sojusznik_ai_odmawia_i_traktat_zostaje_zerwany() {
        let mut game = alliance_game(0.0);
        advance_until_war(&mut game);
        assert_ne!(
            ally_relation(&game, ALLY, HUMAN),
            Some(RelationStatus::War),
            "sojusznik z zaufaniem ponizej progu odmawia"
        );
        assert!(
            game.state()
                .war
                .diplomacy
                .deals
                .iter()
                .all(|d| d.parties != CivilizationPair::new(PlayerId::new(AI), PlayerId::new(ALLY))),
            "traktat sojuszu zerwany odmowa (treatiesBrokenByRefusal)"
        );
        assert_eq!(
            credibility_value(&game, ALLY as i64, CredibilityEvent::OdmowaObowiazkuSojuszu),
            Some(-15.0),
            "N4 odmowa obowiazku sojuszu"
        );
        let meta = crate::domain::turn_war_dipl_steps::read_pair_meta(&game.state().war)
            .expect("meta czytelna")
            .remove(&CivilizationPair::new(
                PlayerId::new(ALLY),
                PlayerId::new(AI),
            ))
            .expect("meta pary odmawiajacego");
        let typ = crate::domain::diplomacy_player_war::read_przewinienie(&meta)
            .map(|p| p.typ)
            .expect("ostatnie przewinienie zapisane");
        assert_eq!(typ, "odmowa_obowiazku_sojuszu");
    }

    #[test]
    fn sojusznik_z_inna_wojna_nie_dolacza_r2() {
        let mut game = alliance_game(50.0);
        // ALLY juz walczy z innym wlascicielem (poza zbiorem graczy): odmowa z progu liczby wojen.
        game.state.war.diplomacy.set_relation(
            CivilizationPair::new(PlayerId::new(ALLY), PlayerId::new(904)),
            Relation::new(0.0, 0.0, RelationStatus::War),
        );
        advance_until_war(&mut game);
        assert_ne!(ally_relation(&game, ALLY, HUMAN), Some(RelationStatus::War));
        assert_eq!(
            credibility_value(&game, ALLY as i64, CredibilityEvent::OdmowaObowiazkuSojuszu),
            Some(-15.0)
        );
    }

    /// Prowadzi tury az do wojny pary `a`-`b` (limit 20 tur). Zwraca ture wypowiedzenia.
    fn advance_pair_until_war(game: &mut PlayableGame, a: u64, b: u64) -> u32 {
        for _ in 0..20 {
            game.advance_turn().expect("tura przechodzi");
            if ally_relation(game, a, b) == Some(RelationStatus::War) {
                return game.state().turn - 1;
            }
        }
        panic!("hamulec nie wypowiedzial wojny pary w 20 turach");
    }

    const VICTIM: u64 = 4;

    /// Cel wojny `VICTIM` i trzy strony sojuszy: AI (A) ma pelny sojusz z graczem i z ALLY. Kryzys A-VICTIM
    /// (relacja ponizej progu), wiec wojna wybucha miedzy A a VICTIM. Gracz jest obowiazanym sojusznikiem
    /// (sojusz z A), a ALLY z zaufaniem `ally_trust` do A odmawia (N4), o ile honor nie przechodzi progu.
    fn player_ally_game(ally_trust: f64) -> PlayableGame {
        let mut game = PlayableGame::new(StartGameParams {
            seed: 11,
            ..StartGameParams::default()
        })
        .expect("scenario");
        add_city(&mut game, 900, AI, 5, 5);
        add_city(&mut game, 902, ALLY, 9, 9);
        add_city(&mut game, 904, VICTIM, 13, 13);
        for _ in 0..39 {
            game.advance_turn().expect("tura przed kryzysem");
        }
        let pair = |a: u64, b: u64| CivilizationPair::new(PlayerId::new(a), PlayerId::new(b));
        game.state.war.diplomacy.set_relation(
            pair(AI, VICTIM),
            Relation::new(-100.0, -100.0, RelationStatus::Neutral),
        );
        game.state.war.diplomacy.set_relation(
            pair(HUMAN, AI),
            Relation::new(100.0, 100.0, RelationStatus::Neutral),
        );
        game.state.war.diplomacy.set_relation(
            pair(ALLY, AI),
            Relation::new(ally_trust, 100.0, RelationStatus::Neutral),
        );
        game.state.war.diplomacy.deals.push(ActiveDeal::new(
            TreatyKind::FullAlliance,
            PlayerId::new(AI),
            PlayerId::new(HUMAN),
            0,
            None,
        ));
        game.state.war.diplomacy.deals.push(ActiveDeal::new(
            TreatyKind::FullAlliance,
            PlayerId::new(AI),
            PlayerId::new(ALLY),
            0,
            None,
        ));
        game
    }

    /// Regresja: obecnosc gracza-sojusznika (obowiazek wobec wojny A-VICTIM) nie moze zgubic odmowy AI-sojusznika.
    /// Przed poprawka `pending_player` pomijalo finalizacje odmow, wiec N4 i zerwanie traktatu ALLY nie zapisywaly sie.
    #[test]
    fn gracz_sojusznik_nie_gubi_odmowy_ai_sojusznika_przez_advance_turn() {
        let mut game = player_ally_game(0.0);
        advance_pair_until_war(&mut game, AI, VICTIM);
        assert_eq!(
            ally_relation(&game, AI, VICTIM),
            Some(RelationStatus::War),
            "wojna A-VICTIM z hamulca"
        );
        assert_ne!(
            ally_relation(&game, ALLY, VICTIM),
            Some(RelationStatus::War),
            "ALLY z zaufaniem ponizej 20 odmawia wejscia do wojny"
        );
        assert_ne!(
            ally_relation(&game, HUMAN, VICTIM),
            Some(RelationStatus::War),
            "gracz nie dolacza automatycznie (wezwanie, nie wojna)"
        );
        assert_eq!(
            credibility_value(&game, ALLY as i64, CredibilityEvent::OdmowaObowiazkuSojuszu),
            Some(-15.0),
            "N4 odmowy ALLY zapisane mimo obecnosci gracza-sojusznika"
        );
        assert_eq!(
            credibility_value(
                &game,
                HUMAN as i64,
                CredibilityEvent::OdmowaObowiazkuSojuszu
            ),
            None,
            "gracz nie dostaje N4 (web: isMe -> continue)"
        );
        assert!(
            game.state().war.diplomacy.deals.iter().all(|d| d.parties
                != CivilizationPair::new(PlayerId::new(AI), PlayerId::new(ALLY))),
            "traktat AI-ALLY zerwany odmowa (treatiesBrokenByRefusal)"
        );
    }

    #[test]
    fn gracz_silniejszy_nigdy_nie_wypowiada_automatycznie() {
        let mut game = crisis_game_at_40();
        // Gracz ma wiecej miast niz AI: silniejsza strona to gracz, wiec hamulec nie wypowiada wojny.
        // (AI rosnie w sile w trakcie gry: 181 -> 341, wiec gracz potrzebuje wyraznej przewagi, np. 12 miast.)
        for i in 0..12u16 {
            add_city(&mut game, 800 + u64::from(i), HUMAN, 1 + i, 1 + i);
        }
        for _ in 0..20 {
            game.advance_turn().expect("tura przechodzi");
        }
        assert_ne!(relation_status(&game), RelationStatus::War);
        assert!(game.state().war.brake_phase.at_war.is_empty());
        assert!(
            !game.state().war.brake_phase.counters.is_empty(),
            "para zostaje w kolejce bez deklaracji"
        );
    }

    #[test]
    fn blokada_pokoju_nie_pozwala_na_wojne_z_hamulca() {
        let mut game = crisis_game_at_40();
        let meta = crate::domain::diplomacy_truce::PairMetaWeb {
            peace_until_turn: Some(1000.0),
            ..Default::default()
        };
        crate::domain::brake_war_effects::write_pair_meta(&mut game.state.war, pair(), meta)
            .expect("meta pokoju");
        for _ in 0..20 {
            game.advance_turn().expect("tura przechodzi");
        }
        assert_ne!(relation_status(&game), RelationStatus::War);
        assert!(game.state().war.brake_phase.at_war.is_empty());
    }

    #[test]
    fn bramka_r2_blokuje_wojne_z_hamulca_przy_wielu_wojnach_napastnika() {
        let mut game = crisis_game_at_40();
        for other in [910_u64, 911] {
            game.state.war.diplomacy.set_relation(
                CivilizationPair::new(PlayerId::new(AI), PlayerId::new(other)),
                Relation::new(0.0, 0.0, RelationStatus::War),
            );
        }
        for _ in 0..20 {
            game.advance_turn().expect("tura przechodzi");
        }
        assert_ne!(relation_status(&game), RelationStatus::War, "R2 blokuje");
        assert!(!game
            .state()
            .war
            .brake_phase
            .at_war
            .contains(&(HUMAN as i64, AI as i64)));
    }

    /// Kontrola dla R2: ten sam kryzys bez dodatkowych wojen napastnika konczy sie wojna z hamulca.
    #[test]
    fn bramka_r2_kontrola_bez_wojen_napastnika_wojna_wybucha() {
        let mut game = crisis_game_at_40();
        advance_until_war(&mut game);
        assert_eq!(relation_status(&game), RelationStatus::War);
    }

    /// Obrona r4 (zarzut 5, regula dispatchu): skutki wojny z hamulca przez `advance_turn`, a nie przez
    /// bezposrednie wywolanie. Web `processDiploCrisisQueue` nie wola `chargeWarDeclarationCredibility`, wiec tura
    /// wojny nie dopisuje kary i nie zmienia licznika "bez wojny" (P4, `wiarygodnoscOstatniaWojnaTuraByOwner`).
    /// Rejestr przed wojna ma naturalne wpisy (np. `WieloletniPokoj`), wiec kary szukamy w zdarzeniach dopisanych
    /// w turze wojny.
    #[test]
    fn wojna_z_hamulca_nie_zmienia_rejestru_wiarygodnosci() {
        use crate::domain::credibility::EventSign;
        let mut game = crisis_game_at_40();
        let mut przed_wojna = None;
        for _ in 0..20 {
            let przed = CredibilityRegistry::from_meta(&game.state().war.opaque)
                .expect("rejestr przed tura");
            game.advance_turn().expect("tura przechodzi");
            if relation_status(&game) == RelationStatus::War {
                przed_wojna = Some(przed);
                break;
            }
        }
        let przed = przed_wojna.expect("hamulec wypowiedzial wojne w 20 turach");
        let po =
            CredibilityRegistry::from_meta(&game.state().war.opaque).expect("rejestr po wojnie");
        for owner in [HUMAN as i64, AI as i64] {
            let przed_n = przed.events_of(owner).len();
            let nowe = po.events_of(owner).get(przed_n..).unwrap_or(&[]);
            assert!(
                nowe.iter().all(|e| e.sign != EventSign::Penalty),
                "wojna z hamulca nie karze wlasciciela {owner}: {nowe:?}"
            );
        }
        assert_eq!(
            po.last_war_turn, przed.last_war_turn,
            "licznik 'bez wojny' (P4) nie jest zerowany przez hamulec (web: brak chargeWarDeclarationCredibility)"
        );
        assert_eq!(
            relation_status(&game),
            RelationStatus::War,
            "relacja obu stron = War"
        );
    }
}

#[cfg(test)]
mod research_turn_tests {
    //! `R-CLAUDE-D6-BADANIA-GRACZA-20261224` (criteria K5 and K7): the human research step of the turn is part of the
    //! turn transaction, and it does not depend on the order of the AI research step.
    use super::*;
    use crate::domain::events::EventQueue;

    fn human_pool(game: &PlayableGame) -> f64 {
        game.human_research_view().expect("research view").pool
    }

    fn human_researched(game: &PlayableGame) -> Option<std::collections::BTreeSet<String>> {
        game.state()
            .stores
            .researched_techs_by_owner
            .get(&HUMAN_OWNER_ID.unsigned_abs())
            .cloned()
    }

    /// A session with the first city, the first available tech as target and a pool that pays for it exactly.
    fn scenario_with_funded_target() -> (PlayableGame, String) {
        let mut game = PlayableGame::new_with_founded_start_city(StartGameParams {
            seed: 7,
            ..StartGameParams::default()
        })
        .expect("scenario: session with the first city");
        let view = game.human_research_view().expect("research view");
        let tech = view.available[0].clone();
        game.set_research_target(&tech).expect("target");
        let cost = game
            .human_research_view()
            .expect("research view")
            .target_cost;
        // Scenario value, not produced by a turn: the pool covers the target and a half.
        game.set_human_research_pool_for_scenario(f64::from(cost) + 0.5);
        (game, tech)
    }

    #[test]
    fn complete_turn_spends_the_exact_cost_and_records_the_tech() {
        let (mut game, tech) = scenario_with_funded_target();
        let cost = f64::from(game.human_research_view().expect("view").target_cost);
        // The founded city adds its Science to the pool before the research step (web `main.ts:38900`,
        // `hState.nauka += hEcon.nauka`, then `researchStep` at `main.ts:39013`).
        let income = crate::domain::ai_turn_research::city_economy_science(
            game.state(),
            PlayerId::new(HUMAN_OWNER_ID.unsigned_abs()),
        );
        assert!(income > 0.0);
        game.advance_turn().expect("turn");
        assert!(human_researched(&game).is_some_and(|set| set.contains(&tech)));
        assert_eq!(human_pool(&game), 0.5 + income, "exactly the cost is spent");
        assert!(cost > 0.0);
    }

    #[test]
    fn incomplete_turn_rolls_back_the_human_research_step() {
        let (mut game, tech) = scenario_with_funded_target();
        let turn = game.state().turn;
        // The research step runs in the AI phase; the victory phase is missing, so the phase queue is incomplete
        // after the step ran. The step must be rolled back with the rest of the turn.
        let missing = TurnPhase::Victory;
        assert!(missing.order_index() > TurnPhase::Ai.order_index());
        game.phase_queue = EventQueue::new();
        for phase in TurnPhase::all() {
            if *phase != missing {
                game.phase_queue
                    .enqueue(turn, *phase, event_for_phase(turn, *phase));
            }
        }
        let pool_before = human_pool(&game);
        let researched_before = human_researched(&game);
        let current_before = game.human_research_view().expect("view").target_id;

        let error = game.advance_turn().expect_err("incomplete phase queue");
        assert!(
            matches!(error, PlayableError::TurnPhaseQueueIncomplete { .. }),
            "{error:?}"
        );
        assert_eq!(game.state().turn, turn, "the turn does not advance");
        assert_eq!(human_pool(&game), pool_before, "pool restored");
        assert_eq!(
            human_researched(&game),
            researched_before,
            "researched set restored"
        );
        assert!(!human_researched(&game).is_some_and(|set| set.contains(&tech)));
        assert_eq!(
            game.human_research_view().expect("view").target_id,
            current_before
        );
    }

    #[test]
    fn failed_human_step_rolls_back_the_whole_turn() {
        // F2 (round 3): the Economy phase ticks a hex clearing (turns_left) before the AI phase, where the human step
        // fails. The failed step must restore the whole turn: the same snapshot set as an incomplete phase queue.
        let (mut game, tech) = scenario_with_funded_target();
        game.hex_clearing.push((
            "1,1".to_owned(),
            HexClearingState {
                q: 1,
                r: 1,
                turns_left: 3,
                praca_per_turn: 1,
                owner_id: HUMAN_OWNER_ID,
            },
        ));
        let before = game.state().clone();
        let clearing_before = game.hex_clearing.clone();

        crate::domain::player_research::FORCE_STEP_ERROR.with(|flag| flag.set(true));
        let result = game.advance_turn();
        crate::domain::player_research::FORCE_STEP_ERROR.with(|flag| flag.set(false));

        let error = result.expect_err("forced human step error");
        assert!(
            matches!(error, PlayableError::HumanResearch(_)),
            "{error:?}"
        );
        assert_eq!(
            game.hex_clearing, clearing_before,
            "clearing timers restored"
        );
        assert_eq!(game.state(), &before, "whole state restored");
        assert!(!human_researched(&game).is_some_and(|set| set.contains(&tech)));
    }

    #[test]
    fn human_and_ai_research_steps_commute_in_the_turn() {
        let (game, tech) = scenario_with_funded_target();
        let mut state = game.state().clone();
        // AI science: scenario value for the first AI owner, so the AI research step has work to do too.
        let ai_owner = state
            .players
            .iter()
            .find(|player| !player.is_human)
            .map(|player| player.id.get())
            .expect("an AI owner in the start plan");
        // The AI research selection works for owners with a city, so the scenario gives the AI owner one.
        state.cities.push(PlayableCity {
            id: CityId::new(900),
            owner_id: PlayerId::new(ai_owner),
            name: "ai-city".to_owned(),
            position: PositionDto::new(5, 5),
            is_capital: true,
            population: FOUNDING_CITY_POPULATION,
            culture: 0,
        });
        state
            .economy
            .ai_science_pool_by_owner
            .insert(ai_owner, 5_000.0);
        let ai_before = state
            .stores
            .researched_techs_by_owner
            .get(&ai_owner)
            .cloned();

        // Order of `advance_turn` (web order): the AI research selection, the human research step, then the AI phase.
        let mut web_order = state.clone();
        let researched = crate::domain::ai_turn_exec::run_ai_phase_research(&mut web_order);
        crate::domain::player_research::run_turn_step(&mut web_order).expect("human step");
        crate::domain::ai_turn_exec::run_ai_phase_after_research(&mut web_order, researched);
        // The order before this change: the human research step first, then the whole AI phase.
        let mut human_first = state.clone();
        crate::domain::player_research::run_turn_step(&mut human_first).expect("human step");
        crate::domain::ai_turn_exec::run_ai_phase_session(&mut human_first);
        // Reversed order: the whole AI phase, then the human research step.
        let mut ai_first = state.clone();
        crate::domain::ai_turn_exec::run_ai_phase_session(&mut ai_first);
        crate::domain::player_research::run_turn_step(&mut ai_first).expect("human step");

        assert!(web_order
            .stores
            .researched_techs_by_owner
            .get(&HUMAN_OWNER_ID.unsigned_abs())
            .is_some_and(|set| set.contains(&tech)));
        assert_ne!(
            web_order
                .stores
                .researched_techs_by_owner
                .get(&ai_owner)
                .cloned(),
            ai_before,
            "the AI research step did work in this scenario"
        );
        assert!(
            researched > 0,
            "the AI research count is reported to the AI phase"
        );
        let web_json = serde_json::to_string(&web_order).expect("state json");
        assert_eq!(
            web_json,
            serde_json::to_string(&human_first).expect("state json"),
            "the web order and the former human-first order give the same turn"
        );
        assert_eq!(
            web_json,
            serde_json::to_string(&ai_first).expect("state json"),
            "the web order and the reversed order give the same turn"
        );
    }
}
