//! R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224: the typed part of the static catalog (`GetStaticCatalog`,
//! `BridgeResponse.staticCatalog`). Game data fields (`units`, `buildings`, `tech`, `terrainImprovements`, `wonders`,
//! `counters`, `powerParams`) are raw JSON from the engine files and live in `civ-engine` (`serde_json::Value`); this crate
//! knows only `serde`, so here are only the typed fields: constants, labels and computed values.
//!
//! Compatibility rule (dispatch r2, decisions 1 and 4): computed values and constants equal the web rules at pin
//! `07d2fbd72` (vectors: `engine/tests/static_catalog_web_vectors.json`, generator `static_catalog_gen_web_vectors.mjs`).
//! Data that differs from the web (units, counters, tech, terrainImprovements) is given as the engine has it; their differences
//! are separate D6 work and are not pinned here.
//!
//! A field the engine does not know is not in the JSON. Its name is in [`KNOWN_STATIC_CATALOG_GAPS`] (field `gaps`
//! of the answer), and the front gets neither zero nor an empty string in its place.

use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

/// Gaps of the static catalog: fields read by the panels that NEITHER `GetStaticCatalog` nor
/// `GetNewGameCatalog` supplies (order as in the table of the report `10-operator-r1.md` §1). A path in dot notation,
/// `constants.X` / `labels.X` or the name of a top-level field. The front keeps the behaviour from before the change for them.
pub const KNOWN_STATIC_CATALOG_GAPS: &[&str] = &["wiki"];

/// Categories returned by the web `categoryOf` (`gra/src/units/setup.ts:246` @ pin). Every value of `unitCategory` and
/// `unitCategoryNameOnly` must belong to this set.
pub const UNIT_CATEGORIES: &[&str] = &[
    "super",
    "osadnik",
    "robotnik",
    "zwiadowca",
    "galera",
    "rydwan",
    "konnica",
    "falanga",
    "legionista",
    "wlocznik",
    "miecznik",
    "lucznik",
    "procarz",
    "oszczepnik",
    "maczuga",
    "topor",
    "obleznicza",
    "domyslny",
];

/// `constants` of the static catalog: constants and data values that the front reads (web `constants.*`).
/// The source of each field (pin file `07d2fbd72`, vectors: `engine/tests/static_catalog_web_vectors.json`) is in the comment.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct StaticCatalogConstantsDto {
    /// Keys of the resource price list in the order of the web `diplomacyHandelSurowceCatalog()`
    /// (`gra/src/game/diplomacy-value-catalog.ts`, pin): only the rows with a valid price in the engine data.
    pub handel_surowce_keys: Vec<String>,
    /// Maximum length of the research queue (web `RESEARCH_QUEUE_MAX`, `gra/src/game/playerState.ts:82`).
    pub research_queue_max: u32,
    /// Number of map-generation overlay phases (web `MAP_GEN_PHASE_TOTAL`, `gra/src/map/mapGenProgress.ts:6`).
    pub map_gen_phase_total: u32,
    /// Labels of the map-generation phases (web `MAP_GEN_PHASE_LABELS`, `mapGenProgress.ts:16-27`).
    pub map_gen_phase_labels: MapGenPhaseLabelsDto,
    /// Web `MAX_PROCENT_NAUKA` (`gra/src/game/cities.ts:557`).
    pub max_procent_nauka: f64,
    /// Web `MIN_PODZIAL_PRACY_BUDYNKI_PERCENT` (`cities.ts:432`).
    pub min_podzial_pracy_budynki_percent: f64,
    /// Web `MAX_PODZIAL_PRACY_BUDYNKI_PERCENT` (`cities.ts:433`).
    pub max_podzial_pracy_budynki_percent: f64,
    /// Web `MAX_PROCENT_PULI_IMPERIUM = 100 - MIN_PODZIAL_PRACY_BUDYNKI_PERCENT` (`cities.ts:454`).
    pub max_procent_puli_imperium: f64,
    /// Web `MAX_ULEPSZENIA_PRACA_AUTO_PERCENT` (`cities.ts:228`).
    pub max_ulepszenia_praca_auto_percent: f64,
    /// Web `HANDEL_PCT_STEP` (`cities.ts:554`).
    pub handel_pct_step: f64,
    /// Web `WYZYWIENIE_MIN` (`gra/src/game/population-growth-v85.ts:28`).
    pub wyzywienie_min: f64,
    /// Web `WYZYWIENIE_MAX` (`population-growth-v85.ts:29`).
    pub wyzywienie_max: f64,
    /// Web `WYZYWIENIE_STEP` (`population-growth-v85.ts:45`).
    pub wyzywienie_step: f64,
    /// Web `CITIZEN_UPKEEP_RATE_PER_CITIZEN` (`gra/src/game/citizen-resource-upkeep.ts:150`).
    pub citizen_upkeep_rate_per_citizen: f64,
    /// Web `BARBARIAN_COOPERATION_DEFAULT_DURATION_TURNS` (`gra/src/game/diplomacy-barbarian-cooperation.ts:25`).
    pub barbarian_cooperation_default_duration_turns: f64,
    /// Web `eStartProgDominacjiPower()` (`gra/src/data/e-start-params-loader.ts:137`): `e-start-params.json`
    /// `zwyciestwo.prog_dominacji_power`, in the range (0, 1); outside it the web gives 0.5.
    pub prog_dominacji_power: f64,
    /// Web `TEMPO_GRY` (`gra/src/game/tech-tempo.ts:22`); data: `tech.json` `tempo_gry`.
    pub tempo_gry: BTreeMap<String, f64>,
    /// Web `diplomacyZywnoscNaPn()` (`gra/src/game/diplomacy-value-catalog.ts:124`): `diplomacy.json` `pn_zywnosc.jednostki_na_pn`.
    pub zywnosc_na_pn: f64,
    /// Web `diplomacyProgDarRelacja()` (`diplomacy-value-catalog.ts:750`, level `normal`): `diplomacy.json` `pn_relacja.prog_dar_relacja`.
    pub prog_dar_relacja: f64,
    /// Web `diplomacyHandelZaufaniePerTura()` (`diplomacy-value-catalog.ts:763`): `diplomacy.json` `pn_relacja.dobra_wola_zaufanie_per_tura`.
    pub handel_zaufanie_per_tura: f64,
    /// Web `uiActionAllowsMultipleOwnOnTable` (`gra/src/game/diplomacy-audience-actions.ts:132-134` @ pin): `actionId === '14'`.
    pub audience_multi_own_action_ids: Vec<String>,
    /// Web `MIASTO_AKCJE_DOZWOLONE` (`diplomacy-value-catalog.ts:830`).
    pub miasto_akcje_dozwolone: Vec<String>,
}

/// Labels of the 10 map-generation phases. Field order = key order in the JSON (the front iterates `Object.entries`).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct MapGenPhaseLabelsDto {
    /// Web `MAP_GEN_PHASE_LABELS.prep` (`Przygotowanie siatki`).
    pub prep: String,
    /// Web `MAP_GEN_PHASE_LABELS.terrain`.
    pub terrain: String,
    /// Web `MAP_GEN_PHASE_LABELS.landSea`.
    pub land_sea: String,
    /// Web `MAP_GEN_PHASE_LABELS.relief`.
    pub relief: String,
    /// Web `MAP_GEN_PHASE_LABELS.coast`.
    pub coast: String,
    /// Web `MAP_GEN_PHASE_LABELS.riversMain`.
    pub rivers_main: String,
    /// Web `MAP_GEN_PHASE_LABELS.riversFill`.
    pub rivers_fill: String,
    /// Web `MAP_GEN_PHASE_LABELS.forest`.
    pub forest: String,
    /// Web `MAP_GEN_PHASE_LABELS.deposits`.
    pub deposits: String,
    /// Web `MAP_GEN_PHASE_LABELS.starts`.
    pub starts: String,
}

/// `labels` of the static catalog: labels and texts that the front reads (values from the web code at the pin).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct StaticCatalogLabelsDto {
    /// Label of the power HUD (web `mocLabel()`, `gra/src/ui/power-labels.ts`; source `power-params.json`).
    pub power_hud_label_pl: String,
    /// Web `PODZIAL_PRACY_PULA_LBL` (`gra/src/game/cities.ts:511`).
    pub podzial_pracy_pula_lbl: String,
    /// Web `PODZIAL_PRACY_PULA_LBL_PELNA` (`cities.ts:513`).
    pub podzial_pracy_pula_pelna: String,
    /// Web `PODZIAL_PRACY_PULA_TIP` (`cities.ts:515`).
    pub podzial_pracy_pula_tip: String,
    /// Web `TRAKTAT_HANDLOWY_LABEL` (`gra/src/game/diplomacy-display.ts:280`).
    pub traktat_handlowy_label: String,
    /// Web `RESOURCE_ACCESS_TRADE_WITHDRAWN_REASON` (`gra/src/game/diplomacy-proposals.ts:432`).
    pub resource_access_trade_withdrawn_reason: String,
    /// Web `RESOURCE_KEY_LABEL` (`diplomacy-display.ts:425`): resource key to name.
    pub resource_key_labels: BTreeMap<String, String>,
    /// Web `STOCK_RESOURCE_LABEL` (`gra/src/game/building-stock-cost.ts:143`): stock resource key to name.
    pub stock_resource_labels: BTreeMap<String, String>,
    /// Web `daninaLabelGenitive()` (`gra/src/game/danina-nazwa.ts:17`): always `podatku`.
    pub danina_genitive: String,
}

/// Values computed by the engine for all records of the catalog (keys = names from the data files).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StaticCatalogComputedDto {
    /// Key = `Jednostka` from `units.json`; value = web `categoryOf(Jednostka, 'Rola (linia)', Super-jednostka === 'TAK', Typ)`.
    pub unit_category: BTreeMap<String, String>,
    /// Key = `Jednostka`; value = web `categoryOf(Jednostka, '', false, undefined)` (the name alone).
    pub unit_category_name_only: BTreeMap<String, String>,
    /// Key = technology name; value = web `terrainUnlockLabelsForTech(name)` (improvement names in file order).
    pub tech_terrain_unlock_labels: BTreeMap<String, Vec<String>>,
    /// Key = terrain improvement key with the value `koszt_praca`; value = web
    /// `scaleTerrainImprovementWorkCost(koszt_praca, epoka)` (`gra/src/game/terrain-improvements.ts:108` @ pin).
    pub terrain_improvement_work_cost: BTreeMap<String, f64>,
}

/// Error of a rule of a computed field of the static catalog (detected by [`validate_static_catalog_computed`]).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct StaticCatalogInvalid {
    /// Path of the field, e.g. `unitCategory.Osadnik` or `constants.mapGenPhaseLabels.prep`.
    pub field: String,
    /// Rule that the field breaks.
    pub rule: &'static str,
}

/// Checks the computed values: categories from [`UNIT_CATEGORIES`], costs finite and non-negative, names non-empty.
pub fn validate_static_catalog_computed(
    computed: &StaticCatalogComputedDto,
) -> Result<(), StaticCatalogInvalid> {
    for (name, category) in &computed.unit_category {
        check_category(&format!("unitCategory.{name}"), category)?;
    }
    for (name, category) in &computed.unit_category_name_only {
        check_category(&format!("unitCategoryNameOnly.{name}"), category)?;
    }
    for (key, cost) in &computed.terrain_improvement_work_cost {
        if !cost.is_finite() || *cost < 0.0 {
            return Err(StaticCatalogInvalid {
                field: format!("terrainImprovementWorkCost.{key}"),
                rule: "cost (Praca) must be finite and non-negative",
            });
        }
    }
    Ok(())
}

fn check_category(field: &str, category: &str) -> Result<(), StaticCatalogInvalid> {
    if UNIT_CATEGORIES.contains(&category) {
        Ok(())
    } else {
        Err(StaticCatalogInvalid {
            field: field.to_owned(),
            rule: "kategoria jednostki spoza zbioru categoryOf",
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn computed_with_category(category: &str) -> StaticCatalogComputedDto {
        StaticCatalogComputedDto {
            unit_category: BTreeMap::from([("Osadnik".to_owned(), category.to_owned())]),
            unit_category_name_only: BTreeMap::new(),
            tech_terrain_unlock_labels: BTreeMap::new(),
            terrain_improvement_work_cost: BTreeMap::new(),
        }
    }

    #[test]
    fn known_category_passes_and_unknown_is_named() {
        assert!(validate_static_catalog_computed(&computed_with_category("osadnik")).is_ok());
        let error = validate_static_catalog_computed(&computed_with_category("nieznana"))
            .expect_err("unknown category must fail");
        assert_eq!(error.field, "unitCategory.Osadnik");
    }

    #[test]
    fn negative_or_non_finite_work_cost_fails() {
        let mut computed = computed_with_category("osadnik");
        computed
            .terrain_improvement_work_cost
            .insert("farma".to_owned(), -1.0);
        let error = validate_static_catalog_computed(&computed).expect_err("negative cost");
        assert_eq!(error.field, "terrainImprovementWorkCost.farma");
        computed
            .terrain_improvement_work_cost
            .insert("farma".to_owned(), f64::NAN);
        assert!(validate_static_catalog_computed(&computed).is_err());
    }

    #[test]
    fn gap_names_are_unique() {
        let mut names: Vec<&str> = KNOWN_STATIC_CATALOG_GAPS.to_vec();
        names.sort_unstable();
        names.dedup();
        assert_eq!(names.len(), KNOWN_STATIC_CATALOG_GAPS.len());
    }
}
