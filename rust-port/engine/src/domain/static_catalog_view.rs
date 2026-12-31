//! R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224: static catalog for the front (`GetStaticCatalog`).
//!
//! The front reads game data and constants from `StaticCatalogDto` (`src-tauri/frontend-v2/src/viewmodel/types.ts`). This module
//! assembles them from the engine's files:
//! * game data as raw JSON (`units`, `buildings`, `tech`, `terrainImprovements`, `wonders`, `counters`,
//!   `powerParams`) — unchanged, as in the file; differences from the web at pin `07d2fbd72` are D6 work (not here);
//! * computed values (`unitCategory`, `unitCategoryNameOnly`, `techTerrainUnlockLabels`,
//!   `terrainImprovementWorkCost`) — ports of web functions whose values equal the pin (vectors:
//!   `tests/static_catalog_web_vectors.json`);
//! * constants and labels that the engine knows (`constants.*`, `labels.powerHudLabelPl`).
//!
//! Fields read by the panels that are not here are in `gaps` (`civ_view_model::KNOWN_STATIC_CATALOG_GAPS`).
//!
//! Every function that reads JSON takes it as an argument (tests pass mutated inputs); production
//! calls [`static_catalog_from_embedded`] with the files embedded by `include_str!`.

use std::collections::BTreeMap;

use civ_view_model::{
    validate_static_catalog_computed, MapGenPhaseLabelsDto, StaticCatalogComputedDto,
    StaticCatalogConstantsDto, StaticCatalogLabelsDto, KNOWN_STATIC_CATALOG_GAPS,
};
use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::data::buildings_tech::{BUILDINGS_JSON, TECH_JSON, WONDERS_JSON};
use crate::data::derived::{
    UlepszeniaBudowaFile, PLAYER_STATE_PARAMS_JSON, ULEPSZENIA_BUDOWA_JSON,
};
use crate::data::terrain_map::TERRAIN_IMPROVEMENTS_JSON;
use crate::data::units_combat::{COUNTERS_JSON, POWER_PARAMS_JSON, UNITS_JSON};
use crate::domain::improvements::{scale_terrain_improvement_work_cost, ImprovementCatalog};

/// Response of `GetStaticCatalog` (key `staticCatalog` in `BridgeResponse`).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StaticCatalogDto {
    /// Raw `buildings.json` (list of records).
    pub buildings: Value,
    /// Raw `units.json` (list of records; differs from the web, D6 data).
    pub units: Value,
    /// Raw `tech.json` (object with the field `technologie`; differs from the web, D6 data).
    pub tech: Value,
    /// Raw `terrain-improvements.json` (keyed object; differs from the web, D6 data).
    pub terrain_improvements: Value,
    /// Raw `wonders.json` (object).
    pub wonders: Value,
    /// Raw `counters.json` (list of records; differs from the web, D6 data).
    pub counters: Value,
    /// Raw `power-params.json` (object).
    pub power_params: Value,
    /// Computed values: `unitCategory`, `unitCategoryNameOnly`, `techTerrainUnlockLabels`,
    /// `terrainImprovementWorkCost` (fields flattened in the JSON).
    #[serde(flatten)]
    pub computed: StaticCatalogComputedDto,
    /// Constants supplied by the engine.
    pub constants: StaticCatalogConstantsDto,
    /// Labels supplied by the engine.
    pub labels: StaticCatalogLabelsDto,
    /// Gaps: exactly [`KNOWN_STATIC_CATALOG_GAPS`], in this order.
    pub gaps: Vec<String>,
}

/// One input of the catalog: JSON sources. Production: [`StaticCatalogSources::embedded`].
#[derive(Debug, Clone, Copy)]
pub struct StaticCatalogSources<'a> {
    pub units_json: &'a str,
    pub buildings_json: &'a str,
    pub tech_json: &'a str,
    pub terrain_improvements_json: &'a str,
    pub wonders_json: &'a str,
    pub counters_json: &'a str,
    pub power_params_json: &'a str,
    pub econ_params_json: &'a str,
    pub player_state_params_json: &'a str,
    pub diplomacy_json: &'a str,
    pub e_start_params_json: &'a str,
    pub ulepszenia_budowa_json: &'a str,
}

impl StaticCatalogSources<'static> {
    /// Files embedded in the engine (same content as the rest of the engine).
    pub fn embedded() -> Self {
        Self {
            units_json: UNITS_JSON,
            buildings_json: BUILDINGS_JSON,
            tech_json: TECH_JSON,
            terrain_improvements_json: TERRAIN_IMPROVEMENTS_JSON,
            wonders_json: WONDERS_JSON,
            counters_json: COUNTERS_JSON,
            power_params_json: POWER_PARAMS_JSON,
            econ_params_json: include_str!("../../data/econ-params.json"),
            player_state_params_json: PLAYER_STATE_PARAMS_JSON,
            diplomacy_json: include_str!("../../data/diplomacy.json"),
            e_start_params_json: include_str!("../../data/e-start-params.json"),
            ulepszenia_budowa_json: ULEPSZENIA_BUDOWA_JSON,
        }
    }
}

/// Catalog from the files embedded in the engine.
pub fn static_catalog_from_embedded() -> Result<StaticCatalogDto, String> {
    static_catalog_from_sources(&StaticCatalogSources::embedded())
}

/// Builds the catalog from the sources. An error means the input breaks the contract (returned as text for `engine_rejected`).
pub fn static_catalog_from_sources(
    sources: &StaticCatalogSources<'_>,
) -> Result<StaticCatalogDto, String> {
    let units = parse_json("units.json", sources.units_json)?;
    let buildings = parse_json("buildings.json", sources.buildings_json)?;
    let tech = parse_json("tech.json", sources.tech_json)?;
    let terrain = parse_json(
        "terrain-improvements.json",
        sources.terrain_improvements_json,
    )?;
    let wonders = parse_json("wonders.json", sources.wonders_json)?;
    let counters = parse_json("counters.json", sources.counters_json)?;
    let power_params = parse_json("power-params.json", sources.power_params_json)?;
    let econ = parse_json("econ-params.json", sources.econ_params_json)?;
    let player_state = parse_json("player-state-params.json", sources.player_state_params_json)?;
    let diplomacy = parse_json("diplomacy.json", sources.diplomacy_json)?;
    let e_start = parse_json("e-start-params.json", sources.e_start_params_json)?;

    let unit_rows = unit_rows(&units)?;
    let power_hud_label = power_hud_label_pl(&power_params);
    let computed = StaticCatalogComputedDto {
        unit_category: unit_rows
            .iter()
            .map(|row| {
                (
                    row.name.clone(),
                    unit_category(&row.name, &row.role, row.is_super, row.typ.as_deref())
                        .to_owned(),
                )
            })
            .collect(),
        unit_category_name_only: unit_rows
            .iter()
            .map(|row| {
                (
                    row.name.clone(),
                    unit_category(&row.name, "", false, None).to_owned(),
                )
            })
            .collect(),
        tech_terrain_unlock_labels: tech_terrain_unlock_labels(
            sources.terrain_improvements_json,
            &terrain,
            &tech_names(&tech)?,
            sources.ulepszenia_budowa_json,
        )?,
        terrain_improvement_work_cost: terrain_improvement_work_costs(
            sources.terrain_improvements_json,
        )?,
    };
    validate_static_catalog_computed(&computed)
        .map_err(|error| format!("{}: {}", error.field, error.rule))?;

    let tempo_gry_value = tempo_gry(&tech)?;
    Ok(StaticCatalogDto {
        buildings,
        units,
        tech,
        terrain_improvements: terrain,
        wonders,
        counters,
        power_params,
        computed,
        constants: StaticCatalogConstantsDto {
            handel_surowce_keys: handel_surowce_keys(&econ)?,
            research_queue_max: research_queue_max(&player_state)?,
            map_gen_phase_total: MAP_GEN_PHASE_TOTAL,
            map_gen_phase_labels: map_gen_phase_labels(),
            max_procent_nauka: 60.0,
            min_podzial_pracy_budynki_percent: 50.0,
            max_podzial_pracy_budynki_percent: 100.0,
            max_procent_puli_imperium: 100.0 - 50.0,
            max_ulepszenia_praca_auto_percent: 100.0,
            handel_pct_step: 10.0,
            wyzywienie_min: 0.0,
            wyzywienie_max: 6.0,
            wyzywienie_step: 0.5,
            citizen_upkeep_rate_per_citizen: 1.0,
            barbarian_cooperation_default_duration_turns: 10.0,
            prog_dominacji_power: prog_dominacji_power(&e_start),
            tempo_gry: tempo_gry_value,
            zywnosc_na_pn: diplomacy_number(
                &diplomacy,
                &["wartosc_katalog", "pn_zywnosc", "jednostki_na_pn"],
            )?,
            prog_dar_relacja: diplomacy_number(&diplomacy, &["pn_relacja", "prog_dar_relacja"])?,
            handel_zaufanie_per_tura: diplomacy_number(
                &diplomacy,
                &["pn_relacja", "dobra_wola_zaufanie_per_tura"],
            )?,
            audience_multi_own_action_ids: vec!["14".to_owned()],
            miasto_akcje_dozwolone: vec!["pokoj".to_owned(), "wasal".to_owned()],
        },
        labels: pin_text_labels(power_hud_label),
        gaps: KNOWN_STATIC_CATALOG_GAPS
            .iter()
            .map(|gap| (*gap).to_owned())
            .collect(),
    })
}

/// Web `eStartProgDominacjiPower()` (`gra/src/data/e-start-params-loader.ts:137` @ pin): value from the range (0, 1),
/// otherwise the default 0.5 (that is the web rule, not a silent placeholder).
pub fn prog_dominacji_power(e_start: &Value) -> f64 {
    e_start
        .get("zwyciestwo")
        .and_then(|block| block.get("prog_dominacji_power"))
        .and_then(Value::as_f64)
        .filter(|value| *value > 0.0 && *value < 1.0)
        .unwrap_or(0.5)
}

/// Number from `diplomacy.json` under the path `path` (strict: missing or non-number is an error, not a default value).
pub fn diplomacy_number(diplomacy: &Value, path: &[&str]) -> Result<f64, String> {
    let mut node = diplomacy;
    for key in path {
        node = node.get(*key).ok_or_else(|| {
            format!(
                "get_static_catalog: diplomacy.json has no {}",
                path.join(".")
            )
        })?;
    }
    node.as_f64().ok_or_else(|| {
        format!(
            "get_static_catalog: diplomacy.json has no {}",
            path.join(".")
        )
    })
}

/// Web `TEMPO_GRY` (`gra/src/game/tech-tempo.ts:22` @ pin): three tempos from `tech.json` `tempo_gry` (without `_` fields).
pub fn tempo_gry(tech: &Value) -> Result<BTreeMap<String, f64>, String> {
    let block = tech
        .get("tempo_gry")
        .and_then(Value::as_object)
        .ok_or_else(|| "get_static_catalog: tech.json has no tempo_gry".to_owned())?;
    ["szybka", "standardowa", "dluga"]
        .iter()
        .map(|key| {
            block
                .get(*key)
                .and_then(Value::as_f64)
                .map(|value| ((*key).to_owned(), value))
                .ok_or_else(|| format!("get_static_catalog: tech.json tempo_gry has no {key}"))
        })
        .collect()
}

/// Label texts from the web code at pin `07d2fbd72` (1:1; vectors: `tests/static_catalog_web_vectors.json`, field `labelsExtra`).
fn pin_text_labels(power_hud_label_pl: String) -> StaticCatalogLabelsDto {
    StaticCatalogLabelsDto {
        power_hud_label_pl,
        podzial_pracy_pula_lbl: "Ulepszenia (pula)".to_owned(),
        podzial_pracy_pula_pelna: "Ulepszenia (pula imperium)".to_owned(),
        podzial_pracy_pula_tip: "Pula Pracy imperium — budżet ulepszeń terenu; z tej samej puli finansowane są też cuda na mapie, zakładanie miast, wycinka lasu i utrzymanie ulepszeń surowcowych.".to_owned(), // i18n-allow: game UI label of the web pin (Polish text is game data)
        traktat_handlowy_label: "Traktat handlowy".to_owned(),
        resource_access_trade_withdrawn_reason: "Handel dostępem do surowców nieaktualny — wycofany po polityce terytorialnej (SUROW-TERYT)".to_owned(), // i18n-allow: game UI label of the web pin (Polish text is game data)
        resource_key_labels: BTreeMap::from([
            ("drewno".to_owned(), "Drewno".to_owned()),
            ("kamien".to_owned(), "Kamień".to_owned()), // i18n-allow: resource label of the web pin (Polish game data)
            ("glina".to_owned(), "Glina".to_owned()),
            ("ruda".to_owned(), "Ruda miedzi".to_owned()),
            ("sol".to_owned(), "Sól".to_owned()), // i18n-allow: resource label of the web pin (Polish game data)
            ("zelazo".to_owned(), "Żelazo".to_owned()), // i18n-allow: resource label of the web pin (Polish game data)
            ("braz".to_owned(), "Brąz".to_owned()), // i18n-allow: resource label of the web pin (Polish game data)
            ("cegla".to_owned(), "Cegła".to_owned()), // i18n-allow: resource label of the web pin (Polish game data)
            ("ceramika".to_owned(), "Ceramika".to_owned()),
            ("kon".to_owned(), "Koń".to_owned()), // i18n-allow: resource label of the web pin (Polish game data)
            ("owce".to_owned(), "Owce".to_owned()),
            ("lama".to_owned(), "Lama".to_owned()),
            ("trzoda".to_owned(), "Trzoda".to_owned()),
            ("wegiel".to_owned(), "Węgiel".to_owned()), // i18n-allow: resource label of the web pin (Polish game data)
            ("zloto".to_owned(), "Złoto".to_owned()), // i18n-allow: resource label of the web pin (Polish game data)
        ]),
        stock_resource_labels: BTreeMap::from([
            ("drewno".to_owned(), "Drewno".to_owned()),
            ("kamien".to_owned(), "Kamień".to_owned()), // i18n-allow: resource label of the web pin (Polish game data)
            ("glina".to_owned(), "Glina".to_owned()),
            ("ruda".to_owned(), "Ruda".to_owned()),
            ("ruda_zelaza".to_owned(), "Ruda żelaza".to_owned()), // i18n-allow: resource label of the web pin (Polish game data)
            ("ruda_cyny".to_owned(), "Ruda cyny".to_owned()),
            ("cegla".to_owned(), "Cegła".to_owned()), // i18n-allow: resource label of the web pin (Polish game data)
            ("ceramika".to_owned(), "Ceramika".to_owned()),
            ("braz".to_owned(), "Brąz".to_owned()), // i18n-allow: resource label of the web pin (Polish game data)
            ("zelazo".to_owned(), "Żelazo".to_owned()), // i18n-allow: resource label of the web pin (Polish game data)
            ("stal".to_owned(), "Stal".to_owned()),
            ("sol".to_owned(), "Sól".to_owned()), // i18n-allow: resource label of the web pin (Polish game data)
            ("zloto".to_owned(), "Złoto (surowiec)".to_owned()), // i18n-allow: resource label of the web pin (Polish game data)
            ("wegiel".to_owned(), "Węgiel".to_owned()), // i18n-allow: resource label of the web pin (Polish game data)
            ("kon".to_owned(), "Koń".to_owned()), // i18n-allow: resource label of the web pin (Polish game data)
        ]),
        danina_genitive: "podatku".to_owned(),
    }
}

fn parse_json(source: &str, text: &str) -> Result<Value, String> {
    serde_json::from_str(text)
        .map_err(|error| format!("get_static_catalog: invalid {source}: {error}"))
}

/// One row of `units.json` with the fields needed by `categoryOf`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct UnitRow {
    pub name: String,
    pub role: String,
    pub is_super: bool,
    pub typ: Option<String>,
}

/// Unit rows in file order. A row without `Jednostka` is an error (web: key `undefined`).
pub fn unit_rows(units: &Value) -> Result<Vec<UnitRow>, String> {
    let rows = units
        .as_array()
        .ok_or_else(|| "get_static_catalog: units.json is not a list".to_owned())?;
    rows.iter()
        .map(|row| {
            let name = row
                .get("Jednostka")
                .and_then(Value::as_str)
                .ok_or_else(|| "get_static_catalog: units.json row without Jednostka".to_owned())?;
            Ok(UnitRow {
                name: name.to_owned(),
                role: row
                    .get("Rola (linia)")
                    .and_then(Value::as_str)
                    .unwrap_or("")
                    .to_owned(),
                is_super: row.get("Super-jednostka").and_then(Value::as_str) == Some("TAK"),
                typ: row.get("Typ").and_then(Value::as_str).map(str::to_owned),
            })
        })
        .collect()
}

/// Web `normalizeForMatch` (`gra/src/units/setup.ts:230` @ pin): NFD, removal of combining marks, the letter with stroke mapped to `l`, lower case.
pub fn normalize_for_match(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    for ch in text.chars() {
        if ('\u{0300}'..='\u{036f}').contains(&ch) {
            continue;
        }
        if ch == '\u{141}' || ch == '\u{142}' {
            out.push('l');
            continue;
        }
        match diacritic_base(ch) {
            Some(base) => out.push(base),
            None => out.push(ch),
        }
    }
    out.to_lowercase()
}

/// ASCII base of a letter with a diacritic according to NFD (U+00C0..U+017F). The table is generated from
/// `tests/static_catalog_web_vectors.json` (field `diacritics`, generator `static_catalog_gen_web_vectors.mjs`).
fn diacritic_base(ch: char) -> Option<char> {
    const TABLE: &[(char, char)] = &[
        ('\u{00C0}', 'A'),
        ('\u{00C1}', 'A'),
        ('\u{00C2}', 'A'),
        ('\u{00C3}', 'A'),
        ('\u{00C4}', 'A'),
        ('\u{00C5}', 'A'),
        ('\u{00C7}', 'C'),
        ('\u{00C8}', 'E'),
        ('\u{00C9}', 'E'),
        ('\u{00CA}', 'E'),
        ('\u{00CB}', 'E'),
        ('\u{00CC}', 'I'),
        ('\u{00CD}', 'I'),
        ('\u{00CE}', 'I'),
        ('\u{00CF}', 'I'),
        ('\u{00D1}', 'N'),
        ('\u{00D2}', 'O'),
        ('\u{00D3}', 'O'),
        ('\u{00D4}', 'O'),
        ('\u{00D5}', 'O'),
        ('\u{00D6}', 'O'),
        ('\u{00D9}', 'U'),
        ('\u{00DA}', 'U'),
        ('\u{00DB}', 'U'),
        ('\u{00DC}', 'U'),
        ('\u{00DD}', 'Y'),
        ('\u{00E0}', 'a'),
        ('\u{00E1}', 'a'),
        ('\u{00E2}', 'a'),
        ('\u{00E3}', 'a'),
        ('\u{00E4}', 'a'),
        ('\u{00E5}', 'a'),
        ('\u{00E7}', 'c'),
        ('\u{00E8}', 'e'),
        ('\u{00E9}', 'e'),
        ('\u{00EA}', 'e'),
        ('\u{00EB}', 'e'),
        ('\u{00EC}', 'i'),
        ('\u{00ED}', 'i'),
        ('\u{00EE}', 'i'),
        ('\u{00EF}', 'i'),
        ('\u{00F1}', 'n'),
        ('\u{00F2}', 'o'),
        ('\u{00F3}', 'o'),
        ('\u{00F4}', 'o'),
        ('\u{00F5}', 'o'),
        ('\u{00F6}', 'o'),
        ('\u{00F9}', 'u'),
        ('\u{00FA}', 'u'),
        ('\u{00FB}', 'u'),
        ('\u{00FC}', 'u'),
        ('\u{00FD}', 'y'),
        ('\u{00FF}', 'y'),
        ('\u{0100}', 'A'),
        ('\u{0101}', 'a'),
        ('\u{0102}', 'A'),
        ('\u{0103}', 'a'),
        ('\u{0104}', 'A'),
        ('\u{0105}', 'a'),
        ('\u{0106}', 'C'),
        ('\u{0107}', 'c'),
        ('\u{0108}', 'C'),
        ('\u{0109}', 'c'),
        ('\u{010A}', 'C'),
        ('\u{010B}', 'c'),
        ('\u{010C}', 'C'),
        ('\u{010D}', 'c'),
        ('\u{010E}', 'D'),
        ('\u{010F}', 'd'),
        ('\u{0112}', 'E'),
        ('\u{0113}', 'e'),
        ('\u{0114}', 'E'),
        ('\u{0115}', 'e'),
        ('\u{0116}', 'E'),
        ('\u{0117}', 'e'),
        ('\u{0118}', 'E'),
        ('\u{0119}', 'e'),
        ('\u{011A}', 'E'),
        ('\u{011B}', 'e'),
        ('\u{011C}', 'G'),
        ('\u{011D}', 'g'),
        ('\u{011E}', 'G'),
        ('\u{011F}', 'g'),
        ('\u{0120}', 'G'),
        ('\u{0121}', 'g'),
        ('\u{0122}', 'G'),
        ('\u{0123}', 'g'),
        ('\u{0124}', 'H'),
        ('\u{0125}', 'h'),
        ('\u{0128}', 'I'),
        ('\u{0129}', 'i'),
        ('\u{012A}', 'I'),
        ('\u{012B}', 'i'),
        ('\u{012C}', 'I'),
        ('\u{012D}', 'i'),
        ('\u{012E}', 'I'),
        ('\u{012F}', 'i'),
        ('\u{0130}', 'I'),
        ('\u{0134}', 'J'),
        ('\u{0135}', 'j'),
        ('\u{0136}', 'K'),
        ('\u{0137}', 'k'),
        ('\u{0139}', 'L'),
        ('\u{013A}', 'l'),
        ('\u{013B}', 'L'),
        ('\u{013C}', 'l'),
        ('\u{013D}', 'L'),
        ('\u{013E}', 'l'),
        ('\u{0143}', 'N'),
        ('\u{0144}', 'n'),
        ('\u{0145}', 'N'),
        ('\u{0146}', 'n'),
        ('\u{0147}', 'N'),
        ('\u{0148}', 'n'),
        ('\u{014C}', 'O'),
        ('\u{014D}', 'o'),
        ('\u{014E}', 'O'),
        ('\u{014F}', 'o'),
        ('\u{0150}', 'O'),
        ('\u{0151}', 'o'),
        ('\u{0154}', 'R'),
        ('\u{0155}', 'r'),
        ('\u{0156}', 'R'),
        ('\u{0157}', 'r'),
        ('\u{0158}', 'R'),
        ('\u{0159}', 'r'),
        ('\u{015A}', 'S'),
        ('\u{015B}', 's'),
        ('\u{015C}', 'S'),
        ('\u{015D}', 's'),
        ('\u{015E}', 'S'),
        ('\u{015F}', 's'),
        ('\u{0160}', 'S'),
        ('\u{0161}', 's'),
        ('\u{0162}', 'T'),
        ('\u{0163}', 't'),
        ('\u{0164}', 'T'),
        ('\u{0165}', 't'),
        ('\u{0168}', 'U'),
        ('\u{0169}', 'u'),
        ('\u{016A}', 'U'),
        ('\u{016B}', 'u'),
        ('\u{016C}', 'U'),
        ('\u{016D}', 'u'),
        ('\u{016E}', 'U'),
        ('\u{016F}', 'u'),
        ('\u{0170}', 'U'),
        ('\u{0171}', 'u'),
        ('\u{0172}', 'U'),
        ('\u{0173}', 'u'),
        ('\u{0174}', 'W'),
        ('\u{0175}', 'w'),
        ('\u{0176}', 'Y'),
        ('\u{0177}', 'y'),
        ('\u{0178}', 'Y'),
        ('\u{0179}', 'Z'),
        ('\u{017A}', 'z'),
        ('\u{017B}', 'Z'),
        ('\u{017C}', 'z'),
        ('\u{017D}', 'Z'),
        ('\u{017E}', 'z'),
    ];
    TABLE
        .iter()
        .find(|(from, _)| *from == ch)
        .map(|(_, base)| *base)
}

/// Web `categoryOf(name, role, isSuper, typ)` (`gra/src/units/setup.ts:246` @ pin), ported branch by branch.
/// The order of the checks matters (e.g. `falanga` before the general `wlocznik`), as in the web.
pub fn unit_category(name: &str, role: &str, is_super: bool, typ: Option<&str>) -> &'static str {
    if is_super {
        return "super";
    }
    let n = normalize_for_match(name);
    let r = normalize_for_match(role);
    let has = |keys: &[&str]| keys.iter().any(|kw| n.contains(kw) || r.contains(kw));

    // Civilian support units first (so they never collapse to 'domyslny').
    if n.contains("osadnik") || r.contains("osadnik") {
        return "osadnik";
    }
    if n.contains("robotnik")
        || n.contains("worker")
        || n.contains("budown")
        || r.contains("robotnik")
    {
        return "robotnik";
    }
    if n.contains("zwiadowca")
        || n.contains("scout")
        || n.contains("zwiad")
        || r.contains("zwiadowca")
    {
        return "zwiadowca";
    }
    // Naval.
    if n.contains("galera")
        || n.contains("galley")
        || n.contains("okret")
        || n.contains("statek")
        || r.contains("morsk")
        || r.contains("naval")
    {
        return "galera";
    }
    // Mounted / chariots.
    if n.contains("rydwan")
        || n.contains("chariot")
        || r.contains("rydwan")
        || r.contains("chariot")
    {
        return "rydwan";
    }
    if has(&[
        "konnic", "jezdz", "jazd", "kawaler", "rycerz", "cavalry", "horse",
    ]) {
        return "konnica";
    }
    // Greek phalanx -> distinct 'falanga' BEFORE the generic spearman check.
    if n.contains("falanga") || n.contains("hoplit") || n.contains("phalanx") {
        return "falanga";
    }
    // Roman legionary -> distinct 'legionista' BEFORE the generic swordsman check.
    if n.contains("legionist") || n.contains("hastati") || n.contains("legion") {
        return "legionista";
    }
    if has(&["wloczn", "pikinier", "spear", "impi"]) {
        return "wlocznik";
    }
    if has(&["miecz", "sword", "gladi", "khopesh"]) {
        return "miecznik";
    }
    if has(&["luczn", "archer", "kusznik", "crossbow"]) {
        return "lucznik";
    }
    if has(&["procarz", "sling"]) {
        return "procarz";
    }
    if has(&["oszczep", "javelin", "atlatl", "estolic"]) {
        return "oszczepnik";
    }
    if has(&["maczug", "chaska", "club", "mace", "champi"]) {
        return "maczuga";
    }
    if has(&["topor", "axe"]) {
        return "topor";
    }
    // Siege machines (by name or by the siege role of the web data).
    if has(&[
        "taran",
        "katapult",
        "oblezn",
        "siege",
        "battering",
        "trebuchet",
    ]) {
        return "obleznicza";
    }
    // Tyrrhenian Warrior (Sea Peoples): explicit exception read from the units.json remarks column (TOPOR/tasak).
    if n.contains("tyrren") {
        return "topor";
    }
    // units.json "Typ" fallback (Offensive is intentionally excluded, as in web).
    if let Some(typ) = typ {
        match normalize_for_match(typ).as_str() {
            "swordsman" => return "miecznik",
            "spearman" => return "wlocznik",
            "falangite" => return "falanga",
            "mount" => return "konnica",
            "distance" => return "lucznik",
            "slinger" => return "procarz",
            "naval" => return "galera",
            "siege" => return "obleznicza",
            _ => {}
        }
    }
    "domyslny"
}

/// Names of technologies for which `techTerrainUnlockLabels` is computed: all from `tech.json`.
fn tech_names(tech: &Value) -> Result<Vec<String>, String> {
    let rows = tech
        .get("technologie")
        .and_then(Value::as_array)
        .ok_or_else(|| "get_static_catalog: tech.json has no technologie list".to_owned())?;
    rows.iter()
        .map(|row| {
            row.get("Technologia")
                .and_then(Value::as_str)
                .map(str::to_owned)
                .ok_or_else(|| "get_static_catalog: tech.json row without Technologia".to_owned())
        })
        .collect()
}

/// Web `normalizeTech` (`improvement-tech.ts:85` @ pin): `brak`→`None`, legacy aliases (`TECH_CANONICAL`).
/// Data (`brak_wymagania`, `kanoniczne`) come from the `ulepszenia-budowa.json` passed in the catalog sources.
fn normalize_tech(raw: Option<&str>, ulepszenia: &UlepszeniaBudowaFile) -> Option<String> {
    let tech = &ulepszenia.technologie;
    let raw = raw?;
    if raw.is_empty() || tech.brak_wymagania.iter().any(|item| item == raw) {
        return None;
    }
    Some(
        tech.kanoniczne
            .get(raw)
            .cloned()
            .unwrap_or_else(|| raw.to_owned()),
    )
}

/// Web `terrainUnlockLabelsForTech(techName)` (`improvement-tech.ts:129` @ pin) for each name from `techs`.
/// The result has a key for each technology (the list may be empty); the order of improvement names is the file order.
///
/// `ulepszenia_text` is `ulepszenia-budowa.json` (web `IMPROVEMENT_MULTI_TECH_REQ`, pin `improvement-tech.ts:46`).
pub fn tech_terrain_unlock_labels(
    terrain_text: &str,
    terrain_json: &Value,
    techs: &[String],
    ulepszenia_text: &str,
) -> Result<BTreeMap<String, Vec<String>>, String> {
    // The key order of the file needs `ImprovementCatalog` (it keeps the order); the field `tech` is read from `Value`.
    let catalog = ImprovementCatalog::from_json(terrain_text)
        .map_err(|error| format!("get_static_catalog: terrain catalog: {error}"))?;
    let ulepszenia: UlepszeniaBudowaFile = serde_json::from_str(ulepszenia_text)
        .map_err(|error| format!("get_static_catalog: ulepszenia-budowa.json: {error}"))?;
    let keys = catalog.keys();
    let multi = &ulepszenia.technologie.wiele_tech;
    // For each key: (name, required technologies); no requirements means no entry (web `requiredTechIds` = null).
    let mut requirements: Vec<(String, Vec<String>)> = Vec::new();
    for key in keys {
        let Some(row) = catalog.row(&key) else {
            continue;
        };
        let name = row.nazwa.clone().unwrap_or_else(|| key.clone());
        let raw_tech = terrain_json
            .get(&key)
            .and_then(|entry| entry.get("tech"))
            .and_then(Value::as_str);
        let required = match multi.get(&key) {
            Some(list) if !list.is_empty() => list.clone(),
            _ => match normalize_tech(raw_tech, &ulepszenia) {
                Some(tech) => vec![tech],
                None => continue,
            },
        };
        requirements.push((name, required));
    }
    Ok(techs
        .iter()
        .map(|tech| {
            let labels = requirements
                .iter()
                .filter(|(_, required)| required.iter().any(|item| item == tech))
                .map(|(name, _)| name.clone())
                .collect();
            (tech.clone(), labels)
        })
        .collect())
}

/// Web `scaleTerrainImprovementWorkCost(koszt_praca, epoka)` (`terrain-improvements.ts:108` @ pin) for each
/// improvement with a numeric `koszt_praca`. A missing `epoka` is 1 (the web default parameter).
pub fn terrain_improvement_work_costs(terrain_text: &str) -> Result<BTreeMap<String, f64>, String> {
    let catalog = ImprovementCatalog::from_json(terrain_text)
        .map_err(|error| format!("get_static_catalog: terrain catalog: {error}"))?;
    Ok(catalog
        .keys()
        .into_iter()
        .filter_map(|key| {
            let row = catalog.row(&key)?;
            let base = row.koszt_praca?;
            Some((key, scale_terrain_improvement_work_cost(base, row.epoka)))
        })
        .collect())
}

/// Web `diplomacyHandelSurowceCatalog()` (`diplomacy-value-catalog.ts` @ pin): resource key to a price-list row
/// (`HANDEL_SUROWCE_CENA_ROW`, pin order), only when `handel_surowce[row].normal` is a finite number >= 0.
pub fn handel_surowce_keys(econ: &Value) -> Result<Vec<String>, String> {
    const HANDEL_SUROWCE_CENA_ROW: [(&str, &str); 15] = [
        ("drewno", "cena_drewno"),
        ("glina", "cena_glina"),
        ("kamien", "cena_kamien"),
        ("ruda", "cena_ruda"),
        ("ruda_zelaza", "cena_ruda_zelaza"),
        ("ruda_cyny", "cena_ruda_cyny"),
        ("cegla", "cena_cegla"),
        ("sol", "cena_sol"),
        ("kon", "cena_kon"),
        ("ceramika", "cena_ceramika"),
        ("braz", "cena_braz"),
        ("zelazo", "cena_zelazo"),
        ("stal", "cena_stal"),
        ("zloto", "cena_zloto"),
        ("wegiel", "cena_wegiel"),
    ];
    let surowce = econ
        .get("handel_surowce")
        .ok_or_else(|| "get_static_catalog: econ-params.json has no handel_surowce".to_owned())?;
    Ok(HANDEL_SUROWCE_CENA_ROW
        .iter()
        .filter(|(_, row)| {
            surowce
                .get(*row)
                .and_then(|value| value.get("normal"))
                .and_then(Value::as_f64)
                .is_some_and(|cena| cena.is_finite() && cena >= 0.0)
        })
        .map(|(key, _)| (*key).to_owned())
        .collect())
}

/// `constants.researchQueueMax` = `player-state-params.json` `research_queue_max` (web `RESEARCH_QUEUE_MAX`, pin 4).
pub fn research_queue_max(player_state: &Value) -> Result<u32, String> {
    let value = player_state
        .get("research_queue_max")
        .and_then(Value::as_u64)
        .ok_or_else(|| {
            "get_static_catalog: player-state-params.json has no research_queue_max".to_owned()
        })?;
    u32::try_from(value)
        .map_err(|_| "get_static_catalog: research_queue_max out of range".to_owned())
}

/// Web `MAP_GEN_PHASE_TOTAL` (`gra/src/map/mapGenProgress.ts:6` @ pin).
pub const MAP_GEN_PHASE_TOTAL: u32 = 10;

/// Web `MAP_GEN_PHASE_LABELS` (`mapGenProgress.ts:16-27` @ pin), 1:1, pin order.
pub fn map_gen_phase_labels() -> MapGenPhaseLabelsDto {
    MapGenPhaseLabelsDto {
        prep: "Przygotowanie siatki".to_owned(),
        terrain: "Klimat i teren bazowy".to_owned(),
        land_sea: "Ląd i ocean".to_owned(), // i18n-allow: map generation phase label of the web pin (Polish game text)
        relief: "Relief (góry i wzgórza)".to_owned(), // i18n-allow: map generation phase label of the web pin (Polish game text)
        coast: "Płytkie morze".to_owned(), // i18n-allow: map generation phase label of the web pin (Polish game text)
        rivers_main: "Rzeki — główne".to_owned(), // i18n-allow: map generation phase label of the web pin (Polish game text)
        rivers_fill: "Rzeki — uzupełnianie".to_owned(), // i18n-allow: map generation phase label of the web pin (Polish game text)
        forest: "Las i roślinność".to_owned(), // i18n-allow: map generation phase label of the web pin (Polish game text)
        deposits: "Złoża mineralne".to_owned(), // i18n-allow: map generation phase label of the web pin (Polish game text)
        starts: "Pozycje startowe".to_owned(),
    }
}

/// Web `mocLabel()` (`gra/src/ui/power-labels.ts` @ pin): `readStr(opcje.hud_etykieta.wartosc, 'Moc')` from
/// `power-params.json`; `readStr` trims and rejects an empty string (`power-options.ts:34` @ pin).
pub fn power_hud_label_pl(power_params: &Value) -> String {
    power_params
        .get("opcje")
        .and_then(|opcje| opcje.get("hud_etykieta"))
        .and_then(|label| label.get("wartosc"))
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|text| !text.is_empty())
        .unwrap_or("Moc")
        .to_owned()
}
