//! R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224: contract of the static catalog (`GetStaticCatalog`, field
//! `staticCatalog`). Vectors from the web code at pin `07d2fbd72` are in `static_catalog_web_vectors.json`; they are written by
//! `static_catalog_gen_web_vectors.mjs` (the values are computed by the web code transpiled from the pin, not by a hand-made transcription).
//!
//! Scope of the tests (dispatch r2, criteria 2, 4, 5, 6):
//! * computed values and constants equal to the web vectors (`categoryOf`, diacritics, costs, technology labels, constants);
//! * data equal to the pin: FNV-1a hash of the canonical JSON (`buildings`, `wonders`, `powerParams`);
//! * data that differs from the web (`units`, `counters`, `tech`, `terrainImprovements`): the catalog carries all records and fields
//!   of the engine file without loss; the differences from the pin are compared record by record with an explicit list
//!   `KNOWN_STATIC_DATA_DIVERGENCES` (a named divergence may vanish; an unnamed record or field fails);
//! * gaps (`gaps`) are named and do not occur in the JSON; input errors are visible (never a silent placeholder);
//! * the query through the bridge: read only, no `StateChanged`, no session; the mock rejects it.

#![allow(dead_code)]

#[path = "../src/bridge.rs"]
mod bridge;

use bridge::{
    BridgeErrorCode, BridgeRequest, BridgeResult, CivEngineAdapter, EngineBridge, EngineCommand,
    MockEngineAdapter,
};
use civ_engine::data::buildings_tech::{BUILDINGS_JSON, TECH_JSON, WONDERS_JSON};
use civ_engine::data::terrain_map::TERRAIN_IMPROVEMENTS_JSON;
use civ_engine::data::units_combat::{COUNTERS_JSON, POWER_PARAMS_JSON, UNITS_JSON};
use civ_engine::domain::improvements::{
    scale_improvement_work_cost, scale_terrain_improvement_work_cost,
    terrain_improvement_construction_era_multiplier,
};
use civ_engine::domain::static_catalog_view::{
    diplomacy_number, handel_surowce_keys, normalize_for_match, power_hud_label_pl,
    prog_dominacji_power, research_queue_max, static_catalog_from_embedded,
    static_catalog_from_sources, tempo_gry, unit_category, StaticCatalogDto, StaticCatalogSources,
};
use civ_view_model::{validate_static_catalog_computed, KNOWN_STATIC_CATALOG_GAPS};
use serde_json::{json, Map, Value};
use std::collections::{BTreeMap, BTreeSet};

const VECTORS: &str = include_str!("static_catalog_web_vectors.json");

fn vectors() -> Value {
    serde_json::from_str(VECTORS).expect("static_catalog_web_vectors.json")
}

fn catalog() -> StaticCatalogDto {
    static_catalog_from_embedded().expect("embedded static catalog")
}

fn parse(text: &str) -> Value {
    serde_json::from_str(text).expect("embedded JSON")
}

/// Canonical JSON form: keys sorted, integers without a decimal part. The generator computes the same form.
fn canonical(value: &Value) -> String {
    match value {
        Value::Null => "null".to_owned(),
        Value::Bool(flag) => flag.to_string(),
        Value::Number(number) => canonical_number(number),
        Value::String(text) => serde_json::to_string(text).expect("string"),
        Value::Array(items) => format!(
            "[{}]",
            items.iter().map(canonical).collect::<Vec<_>>().join(",")
        ),
        Value::Object(map) => {
            let mut keys: Vec<&String> = map.keys().collect();
            keys.sort();
            let fields: Vec<String> = keys
                .iter()
                .map(|key| {
                    format!(
                        "{}:{}",
                        serde_json::to_string(key).expect("key"),
                        canonical(&map[*key])
                    )
                })
                .collect();
            format!("{{{}}}", fields.join(","))
        }
    }
}

fn canonical_number(number: &serde_json::Number) -> String {
    if let Some(int) = number.as_i64() {
        return int.to_string();
    }
    if let Some(int) = number.as_u64() {
        return int.to_string();
    }
    let float = number.as_f64().expect("finite number");
    if float.fract() == 0.0 && float.abs() < 9.0e15 {
        format!("{}", float as i64)
    } else {
        format!("{float}")
    }
}

/// FNV-1a 64 over the UTF-8 bytes, hex form with 16 characters (as in the generator).
fn fnv1a64(text: &str) -> String {
    let mut hash: u64 = 0xcbf2_9ce4_8422_2325;
    for byte in text.as_bytes() {
        hash ^= u64::from(*byte);
        hash = hash.wrapping_mul(0x0000_0100_0000_01b3);
    }
    format!("{hash:016x}")
}

fn string_list(value: &Value) -> Vec<String> {
    value
        .as_array()
        .expect("list")
        .iter()
        .map(|item| item.as_str().expect("string").to_owned())
        .collect()
}

#[test]
fn category_of_matches_web_pin_for_every_vector() {
    let vectors = vectors();
    let entries = vectors["categoryOf"].as_array().expect("categoryOf");
    assert!(entries.len() >= 124, "vector count {}", entries.len());
    for entry in entries {
        let name = entry["name"].as_str().expect("name");
        let role = entry["role"].as_str().expect("role");
        let is_super = entry["isSuper"].as_bool().expect("isSuper");
        let typ = entry["typ"].as_str();
        let expected = entry["expected"].as_str().expect("expected");
        assert_eq!(
            unit_category(name, role, is_super, typ),
            expected,
            "categoryOf({name:?}, {role:?}, {is_super}, {typ:?})"
        );
    }
}

#[test]
fn category_of_name_only_matches_web_pin_for_every_unit_name() {
    let vectors = vectors();
    let entries = vectors["categoryOfNameOnly"]
        .as_array()
        .expect("categoryOfNameOnly");
    assert_eq!(entries.len(), 75);
    for entry in entries {
        let name = entry["name"].as_str().expect("name");
        assert_eq!(
            unit_category(name, "", false, None),
            entry["expected"].as_str().expect("expected"),
            "categoryOf({name:?}, '', false, undefined)"
        );
    }
}

#[test]
fn diacritic_table_matches_web_nfd_normalization() {
    let vectors = vectors();
    for entry in vectors["diacritics"].as_array().expect("diacritics") {
        let cp = u32::try_from(entry["cp"].as_u64().expect("cp")).expect("cp");
        let ch = char::from_u32(cp).expect("char");
        let base = entry["base"].as_str().expect("base").to_lowercase();
        assert_eq!(normalize_for_match(&ch.to_string()), base, "U+{cp:04X}");
    }
    assert_eq!(normalize_for_match("Ł"), "l"); // i18n-allow: test input for the Polish letter normalization
    assert_eq!(normalize_for_match("ł"), "l"); // i18n-allow: test input for the Polish letter normalization
    assert_eq!(normalize_for_match("Łucznik Żółty"), "lucznik zolty"); // i18n-allow: test input for the Polish letter normalization
}

#[test]
fn unit_data_text_stays_inside_the_normalization_table_range() {
    // Letters outside U+00C0..U+017F could have an NFD decomposition that the table does not know.
    for row in parse(UNITS_JSON).as_array().expect("units") {
        for field in ["Jednostka", "Rola (linia)", "Typ"] {
            let Some(text) = row.get(field).and_then(Value::as_str) else {
                continue;
            };
            for ch in text.chars() {
                if ch.is_ascii() {
                    continue;
                }
                let in_range = ('\u{00C0}'..='\u{017F}').contains(&ch);
                assert!(
                    in_range || !ch.is_alphabetic(),
                    "unit text {text:?} has letter {ch:?} outside the normalization table"
                );
            }
        }
    }
}

#[test]
fn scale_and_era_multipliers_match_web_pin() {
    let vectors = vectors();
    for entry in vectors["scaleImprovementWorkCost"]
        .as_array()
        .expect("scale")
    {
        let base = entry["base"].as_f64().expect("base");
        assert_eq!(
            scale_improvement_work_cost(base),
            entry["expected"].as_f64().expect("expected"),
            "base {base}"
        );
    }
    for entry in vectors["constructionEraMultiplier"]
        .as_array()
        .expect("era")
    {
        let era = entry["era"].as_f64();
        assert_eq!(
            terrain_improvement_construction_era_multiplier(era),
            entry["expected"].as_f64().expect("expected"),
            "era {era:?}"
        );
    }
    for entry in vectors["scaleTerrainImprovementWorkCost"]
        .as_array()
        .expect("terrain cost")
    {
        let base = entry["base"].as_f64().expect("base");
        let era = entry["era"].as_f64();
        assert_eq!(
            scale_terrain_improvement_work_cost(base, era),
            entry["expected"].as_f64().expect("expected"),
            "base {base}, era {era:?}"
        );
    }
}

#[test]
fn tech_terrain_unlock_labels_match_web_pin_and_cover_every_tech() {
    let vectors = vectors();
    let computed = catalog().computed;
    for entry in vectors["techUnlockLabels"].as_array().expect("tech labels") {
        let tech = entry["tech"].as_str().expect("tech");
        let expected = string_list(&entry["expected"]);
        let actual = computed
            .tech_terrain_unlock_labels
            .get(tech)
            .cloned()
            .unwrap_or_default();
        assert_eq!(actual, expected, "techTerrainUnlockLabels[{tech:?}]");
    }
    let techs = parse(TECH_JSON);
    for row in techs["technologie"].as_array().expect("technologie") {
        let name = row["Technologia"].as_str().expect("Technologia");
        assert!(
            computed.tech_terrain_unlock_labels.contains_key(name),
            "missing key for tech {name:?}"
        );
    }
}

#[test]
fn terrain_improvement_work_cost_matches_web_pin_for_every_key() {
    let vectors = vectors();
    let expected = vectors["terrainWorkCost"]
        .as_object()
        .expect("terrainWorkCost");
    let actual = catalog().computed.terrain_improvement_work_cost;
    let expected_keys: Vec<&String> = expected.keys().collect();
    let actual_keys: Vec<&String> = actual.keys().collect();
    assert_eq!(actual_keys, expected_keys, "keys with numeric koszt_praca");
    for (key, value) in expected {
        assert_eq!(
            actual[key],
            value.as_f64().expect("cost"),
            "terrainImprovementWorkCost[{key:?}]"
        );
    }
}

#[test]
fn constants_and_labels_match_web_pin() {
    let vectors = vectors();
    let catalog = catalog();
    let constants = &catalog.constants;
    assert_eq!(
        u64::from(constants.research_queue_max),
        vectors["researchQueueMax"]
            .as_u64()
            .expect("researchQueueMax")
    );
    assert_eq!(
        u64::from(constants.map_gen_phase_total),
        vectors["mapGenPhaseTotal"]
            .as_u64()
            .expect("mapGenPhaseTotal")
    );
    assert_eq!(
        constants.handel_surowce_keys,
        string_list(&vectors["handelSurowceKeys"])
    );
    assert_eq!(
        catalog.labels.power_hud_label_pl,
        vectors["powerHudLabelPl"]
            .as_str()
            .expect("powerHudLabelPl")
    );

    // Phase labels: values and key order as in the web (`MAP_GEN_PHASE_LABELS`).
    let text = serde_json::to_string(&constants.map_gen_phase_labels).expect("labels json");
    let mut last = 0usize;
    for pair in vectors["mapGenPhaseLabels"].as_array().expect("labels") {
        let camel = pair[0].as_str().expect("key");
        let value = pair[1].as_str().expect("value");
        let position = text
            .find(&format!("\"{camel}\":"))
            .unwrap_or_else(|| panic!("key {camel}"));
        assert!(position >= last, "key order differs at {camel}");
        last = position;
        assert!(
            text.contains(&format!(
                "\"{camel}\":{}",
                serde_json::to_string(value).expect("value")
            )),
            "value of {camel}"
        );
    }

    // Constants and values from the data that the front reads (`constantsExtra`, pin `07d2fbd72`).
    let extra = &vectors["constantsExtra"];
    let numbers = [
        ("maxProcentNauka", constants.max_procent_nauka),
        (
            "minPodzialPracyBudynkiPercent",
            constants.min_podzial_pracy_budynki_percent,
        ),
        (
            "maxPodzialPracyBudynkiPercent",
            constants.max_podzial_pracy_budynki_percent,
        ),
        (
            "maxProcentPuliImperium",
            constants.max_procent_puli_imperium,
        ),
        (
            "maxUlepszeniaPracaAutoPercent",
            constants.max_ulepszenia_praca_auto_percent,
        ),
        ("handelPctStep", constants.handel_pct_step),
        ("wyzywienieMin", constants.wyzywienie_min),
        ("wyzywienieMax", constants.wyzywienie_max),
        ("wyzywienieStep", constants.wyzywienie_step),
        (
            "citizenUpkeepRatePerCitizen",
            constants.citizen_upkeep_rate_per_citizen,
        ),
        (
            "barbarianCooperationDefaultDurationTurns",
            constants.barbarian_cooperation_default_duration_turns,
        ),
        ("progDominacjiPower", constants.prog_dominacji_power),
        ("zywnoscNaPn", constants.zywnosc_na_pn),
        ("progDarRelacja", constants.prog_dar_relacja),
        ("handelZaufaniePerTura", constants.handel_zaufanie_per_tura),
    ];
    for (name, actual) in numbers {
        assert_eq!(
            actual,
            extra[name]
                .as_f64()
                .unwrap_or_else(|| panic!("vector {name}")),
            "constants.{name}"
        );
    }
    let tempo: BTreeMap<String, f64> = extra["tempoGry"]
        .as_object()
        .expect("tempoGry")
        .iter()
        .map(|(key, value)| (key.clone(), value.as_f64().expect("tempo")))
        .collect();
    assert_eq!(constants.tempo_gry, tempo, "constants.tempoGry");
    assert_eq!(
        constants.audience_multi_own_action_ids,
        string_list(&extra["audienceMultiOwnActionIds"])
    );
    assert_eq!(
        constants.miasto_akcje_dozwolone,
        string_list(&extra["miastoAkcjeDozwolone"])
    );

    // Label texts and the resource map (`labelsExtra`, pin `07d2fbd72`).
    let labels_extra = &vectors["labelsExtra"];
    let labels = &catalog.labels;
    let texts = [
        ("podzialPracyPulaLbl", &labels.podzial_pracy_pula_lbl),
        ("podzialPracyPulaPelna", &labels.podzial_pracy_pula_pelna),
        ("podzialPracyPulaTip", &labels.podzial_pracy_pula_tip),
        ("traktatHandlowyLabel", &labels.traktat_handlowy_label),
        (
            "resourceAccessTradeWithdrawnReason",
            &labels.resource_access_trade_withdrawn_reason,
        ),
        ("daninaGenitive", &labels.danina_genitive),
    ];
    for (name, actual) in texts {
        assert_eq!(
            actual,
            labels_extra[name].as_str().expect("text"),
            "labels.{name}"
        );
    }
    let maps = [
        ("resourceKeyLabels", &labels.resource_key_labels),
        ("stockResourceLabels", &labels.stock_resource_labels),
    ];
    for (name, actual) in maps {
        let expected: BTreeMap<String, String> = labels_extra[name]
            .as_object()
            .expect("map")
            .iter()
            .map(|(key, value)| (key.clone(), value.as_str().expect("text").to_owned()))
            .collect();
        assert_eq!(actual, &expected, "labels.{name}");
    }
}
#[test]
fn equal_data_files_hash_to_the_pin() {
    let vectors = vectors();
    let catalog = catalog();
    let hashes = vectors["pinHashes"].as_object().expect("pinHashes");
    let sources = [
        ("buildings.json", &catalog.buildings),
        ("wonders.json", &catalog.wonders),
        ("power-params.json", &catalog.power_params),
    ];
    for (file, value) in sources {
        let expected = hashes[file].as_str().expect("hash");
        assert_eq!(
            fnv1a64(&canonical(value)),
            expected,
            "{file} differs from the pin"
        );
    }
}

#[test]
fn different_data_files_are_carried_without_loss() {
    let catalog = catalog();
    assert_eq!(
        catalog.units,
        parse(UNITS_JSON),
        "units: every record and field"
    );
    assert_eq!(
        catalog.counters,
        parse(COUNTERS_JSON),
        "counters: every record and field"
    );
    assert_eq!(
        catalog.tech,
        parse(TECH_JSON),
        "tech: every record and field"
    );
    assert_eq!(
        catalog.terrain_improvements,
        parse(TERRAIN_IMPROVEMENTS_JSON),
        "terrain improvements"
    );
    assert_eq!(catalog.buildings, parse(BUILDINGS_JSON));
    assert_eq!(catalog.wonders, parse(WONDERS_JSON));
    assert_eq!(catalog.power_params, parse(POWER_PARAMS_JSON));
}

/// Known differences between engine data and the web pin `07d2fbd72` (`units`, `counters`, `tech`,
/// `terrainImprovements`), record by record (Final Control r3, finding A; pin-vs-engine table in the run report
/// `22-operator-r4.md`). An entry is: file, record key, and the fields that differ from the pin. The two special
/// field names are: record missing in the engine / missing in the pin.
///
/// The list names the differences that exist now; `units.json` is byte-identical to the pin and has none. A named
/// difference may vanish once the data is synced with the pin (its entry is then removed, the test stays green), but
/// a record or field the list does not name fails the test. The data is not changed in this topic; syncing it with
/// the pin is a separate topic decided by the orchestrator. The catalog serves engine values, not pin values.
const KNOWN_STATIC_DATA_DIVERGENCES: &[(&str, &str, &[&str])] = &[
    (
        "counters.json",
        "Falangite|Spearman|Atak",
        &["<rekord brak w silniku>"],
    ),
    ("tech.json", "Astronomia", &["id"]),
    ("tech.json", "Brązownictwo", &["id"]), // i18n-allow: game data name of the web pin (Polish text)
    ("tech.json", "Budownictwo", &["Odblokowuje budynek", "id"]),
    ("tech.json", "Drogi brukowane", &["id"]),
    ("tech.json", "Filozofia", &["id"]),
    ("tech.json", "Garncarstwo", &["id"]),
    ("tech.json", "Gospodarka wodna", &["id"]),
    ("tech.json", "Handel", &["id"]),
    ("tech.json", "Hutnictwo żelaza", &["id"]), // i18n-allow: game data name of the web pin (Polish text)
    ("tech.json", "Inżynieria", &["id"]), // i18n-allow: game data name of the web pin (Polish text)
    ("tech.json", "Jeździectwo", &["Odblokowuje budynek", "id"]), // i18n-allow: game data name of the web pin (Polish text)
    ("tech.json", "Kodeks", &["id"]),
    ("tech.json", "Koło", &["id"]), // i18n-allow: game data name of the web pin (Polish text)
    ("tech.json", "Matematyka", &["id"]),
    ("tech.json", "Medycyna", &["id"]),
    ("tech.json", "Mistycyzm", &["id"]),
    ("tech.json", "Murarstwo", &["Odblokowuje budynek", "id"]),
    (
        "tech.json",
        "Oblężnictwo", // i18n-allow: game data name of the web pin (Polish text)
        &["Odblokowuje budynek", "Uwagi", "id"],
    ),
    ("tech.json", "Obróbka drewna", &["id"]), // i18n-allow: game data name of the web pin (Polish text)
    ("tech.json", "Obróbka żelaza", &["id"]), // i18n-allow: game data name of the web pin (Polish text)
    ("tech.json", "Oswojenie zwierząt", &["id"]), // i18n-allow: game data name of the web pin (Polish text)
    ("tech.json", "Pismo", &["id"]),
    ("tech.json", "Prawo", &["id"]),
    ("tech.json", "Religia", &["id"]),
    ("tech.json", "Rolnictwo", &["id"]),
    (
        "tech.json",
        "Sztuka wojenna",
        &["Odblokowuje budynek", "id"],
    ),
    ("tech.json", "Waluta", &["id"]),
    ("tech.json", "Wojskowość", &["id"]), // i18n-allow: game data name of the web pin (Polish text)
    ("tech.json", "Wymiana", &["id"]),
    ("tech.json", "Łowiectwo", &["id"]), // i18n-allow: game data name of the web pin (Polish text)
    ("tech.json", "Łucznictwo", &["id"]), // i18n-allow: game data name of the web pin (Polish text)
    ("tech.json", "Żegluga", &["id"]),   // i18n-allow: game data name of the web pin (Polish text)
    ("terrain-improvements.json", "droga", &["uwagi", "warunek"]),
    (
        "terrain-improvements.json",
        "droga_brukowana",
        &["uwagi", "warunek"],
    ),
    (
        "terrain-improvements.json",
        "glinianka",
        &["zastosowanie_surowca"],
    ),
    (
        "terrain-improvements.json",
        "kamieniolom",
        &["zastosowanie_surowca"],
    ),
    (
        "terrain-improvements.json",
        "kopalnia_cyny",
        &["zastosowanie_surowca"],
    ),
    (
        "terrain-improvements.json",
        "kopalnia_miedzi",
        &["zastosowanie_surowca"],
    ),
    (
        "terrain-improvements.json",
        "kopalnia_zelaza",
        &["zastosowanie_surowca"],
    ),
    (
        "terrain-improvements.json",
        "kopalnia_zlota",
        &["surowiecOdblokowany_uwaga", "zastosowanie_surowca"],
    ),
    ("terrain-improvements.json", "lodzie_rybackie", &["bonus"]),
    ("terrain-improvements.json", "stadnina", &["warunek"]),
    (
        "terrain-improvements.json",
        "tartak",
        &["zastosowanie_surowca"],
    ),
    (
        "terrain-improvements.json",
        "warzelnia_soli",
        &["zastosowanie_surowca"],
    ),
];

const MISSING_IN_ENGINE: &str = "<rekord brak w silniku>";
const MISSING_IN_PIN: &str = "<rekord brak w pinie>";

type Divergence = (String, String, Vec<String>);

fn text_of(value: &Value) -> &str {
    value.as_str().expect("text value")
}

/// Records of a list keyed by name. A duplicate key is an input error, not a silent overwrite.
fn keyed(
    list: &[Value],
    key_of: impl Fn(&Map<String, Value>) -> String,
) -> BTreeMap<String, Map<String, Value>> {
    let mut records = BTreeMap::new();
    for row in list {
        let object = row.as_object().expect("record object").clone();
        let key = key_of(&object);
        assert!(
            records.insert(key.clone(), object).is_none(),
            "duplicate record {key:?}"
        );
    }
    records
}

/// Fields of an object outside the records (e.g. `technologie` in `tech.json`, `_meta` in
/// `terrain-improvements.json`), in canonical form: numbers compare by value (JS also sees `91` and `91.0` as one number).
fn non_record_fields(object: &Map<String, Value>, is_record: impl Fn(&str) -> bool) -> String {
    let fields: Map<String, Value> = object
        .iter()
        .filter(|(name, _)| !is_record(name.as_str()))
        .map(|(name, value)| (name.clone(), value.clone()))
        .collect();
    canonical(&Value::Object(fields))
}

/// Compares two record sets: a record present on one side only, or differing fields (presence counts as a difference).
fn record_divergences(
    file: &str,
    pin: &BTreeMap<String, Map<String, Value>>,
    engine: &BTreeMap<String, Map<String, Value>>,
) -> Vec<Divergence> {
    let keys: BTreeSet<&String> = pin.keys().chain(engine.keys()).collect();
    let mut found = Vec::new();
    for key in keys {
        let fields: Vec<String> = match (pin.get(key), engine.get(key)) {
            (Some(pin_record), Some(engine_record)) => {
                let names: BTreeSet<&String> =
                    pin_record.keys().chain(engine_record.keys()).collect();
                names
                    .into_iter()
                    .filter(|name| {
                        pin_record.get(name.as_str()).map(canonical)
                            != engine_record.get(name.as_str()).map(canonical)
                    })
                    .cloned()
                    .collect()
            }
            (Some(_), None) => vec![MISSING_IN_ENGINE.to_owned()],
            (None, Some(_)) => vec![MISSING_IN_PIN.to_owned()],
            (None, None) => continue,
        };
        if !fields.is_empty() {
            found.push((file.to_owned(), key.clone(), fields));
        }
    }
    found
}

/// Canonical form of a divergence list: fields and entries sorted, so the comparison ignores order.
fn normalized(list: Vec<Divergence>) -> Vec<Divergence> {
    let mut list: Vec<Divergence> = list
        .into_iter()
        .map(|(file, key, mut fields)| {
            fields.sort();
            (file, key, fields)
        })
        .collect();
    list.sort();
    list
}

#[test]
fn engine_data_matches_the_pin_record_by_record_except_the_named_divergences() {
    let vectors = vectors();
    let pin = &vectors["pinData"];
    let catalog = catalog();

    let pin_tech = pin["tech.json"].as_object().expect("pin tech object");
    let engine_tech = catalog.tech.as_object().expect("engine tech object");
    assert_eq!(
        non_record_fields(pin_tech, |name| name == "technologie"),
        non_record_fields(engine_tech, |name| name == "technologie"),
        "tech.json: top-level fields other than technologie"
    );
    let pin_terrain = pin["terrain-improvements.json"]
        .as_object()
        .expect("pin terrain object");
    let engine_terrain = catalog
        .terrain_improvements
        .as_object()
        .expect("engine terrain object");
    assert_eq!(
        non_record_fields(pin_terrain, |name| !name.starts_with('_')),
        non_record_fields(engine_terrain, |name| !name.starts_with('_')),
        "terrain-improvements.json: _-prefixed top-level fields"
    );

    let unit_key = |object: &Map<String, Value>| text_of(&object["Jednostka"]).to_owned();
    let counter_key = |object: &Map<String, Value>| {
        format!(
            "{}|{}|{}",
            text_of(&object["Typ atakujący"]), // i18n-allow: JSON key of the game data (counters.json column name)
            text_of(&object["Cel (typ)"]),
            text_of(&object["Rodzaj (Atak/Obrona)"])
        )
    };
    let tech_key = |object: &Map<String, Value>| text_of(&object["Technologia"]).to_owned();

    let mut actual: Vec<Divergence> = Vec::new();
    actual.extend(record_divergences(
        "units.json",
        &keyed(pin["units.json"].as_array().expect("pin units"), unit_key),
        &keyed(catalog.units.as_array().expect("engine units"), unit_key),
    ));
    actual.extend(record_divergences(
        "counters.json",
        &keyed(
            pin["counters.json"].as_array().expect("pin counters"),
            counter_key,
        ),
        &keyed(
            catalog.counters.as_array().expect("engine counters"),
            counter_key,
        ),
    ));
    actual.extend(record_divergences(
        "tech.json",
        &keyed(
            pin_tech["technologie"].as_array().expect("pin technologie"),
            tech_key,
        ),
        &keyed(
            engine_tech["technologie"]
                .as_array()
                .expect("engine technologie"),
            tech_key,
        ),
    ));
    let terrain_records = |object: &Map<String, Value>| -> BTreeMap<String, Map<String, Value>> {
        object
            .iter()
            .filter(|(name, _)| !name.starts_with('_'))
            .map(|(name, record)| {
                (
                    name.clone(),
                    record.as_object().expect("terrain record").clone(),
                )
            })
            .collect()
    };
    actual.extend(record_divergences(
        "terrain-improvements.json",
        &terrain_records(pin_terrain),
        &terrain_records(engine_terrain),
    ));

    let expected: Vec<Divergence> = KNOWN_STATIC_DATA_DIVERGENCES
        .iter()
        .map(|(file, key, fields)| {
            (
                (*file).to_owned(),
                (*key).to_owned(),
                fields.iter().map(|field| (*field).to_owned()).collect(),
            )
        })
        .collect();
    let actual = normalized(actual);
    let expected = normalized(expected);
    // A named divergence may shrink or vanish once the data is synced to the pin (D6): that is allowed.
    // Failing are a record the list does not name, and a field the list does not name for its record.
    let unexpected: Vec<&Divergence> = actual
        .iter()
        .filter(|(file, key, fields)| {
            !expected
                .iter()
                .any(|(known_file, known_key, known_fields)| {
                    known_file == file
                        && known_key == key
                        && fields.iter().all(|field| known_fields.contains(field))
                })
        })
        .collect();
    assert!(
        unexpected.is_empty(),
        "nowe rozbieznosci pin vs silnik (nienazwane w KNOWN_STATIC_DATA_DIVERGENCES): {unexpected:#?}"
    );
}

#[test]
fn known_static_data_divergences_name_each_record_once() {
    let mut names: Vec<(&str, &str)> = KNOWN_STATIC_DATA_DIVERGENCES
        .iter()
        .map(|(file, key, _)| (*file, *key))
        .collect();
    let count = names.len();
    names.sort_unstable();
    names.dedup();
    assert_eq!(names.len(), count, "a record is listed twice");
}

#[test]
fn computed_values_are_exactly_the_engine_records() {
    let catalog = catalog();
    let units = catalog.units.as_array().expect("units");
    let names: Vec<&str> = units
        .iter()
        .map(|row| row["Jednostka"].as_str().expect("name"))
        .collect();
    assert_eq!(catalog.computed.unit_category.len(), names.len());
    assert_eq!(catalog.computed.unit_category_name_only.len(), names.len());
    for name in names {
        assert!(
            catalog.computed.unit_category.contains_key(name),
            "unitCategory {name:?}"
        );
    }
    assert!(validate_static_catalog_computed(&catalog.computed).is_ok());
}

#[test]
fn gaps_are_named_and_absent_from_the_json() {
    let catalog = catalog();
    assert_eq!(
        catalog.gaps,
        KNOWN_STATIC_CATALOG_GAPS
            .iter()
            .map(|gap| (*gap).to_owned())
            .collect::<Vec<_>>()
    );
    let wire = serde_json::to_value(&catalog).expect("wire");
    assert!(wire.get("wiki").is_none());
    for gap in KNOWN_STATIC_CATALOG_GAPS {
        if let Some(field) = gap.strip_prefix("constants.") {
            assert!(wire["constants"].get(field).is_none(), "gap {gap} present");
        } else if let Some(field) = gap.strip_prefix("labels.") {
            assert!(wire["labels"].get(field).is_none(), "gap {gap} present");
        } else {
            assert!(wire.get(*gap).is_none(), "gap {gap} present");
        }
    }
}

#[test]
fn wire_shape_is_flat_camel_case_with_the_declared_keys() {
    let wire = serde_json::to_value(catalog()).expect("wire");
    let mut top: Vec<&str> = wire
        .as_object()
        .expect("object")
        .keys()
        .map(String::as_str)
        .collect();
    top.sort_unstable();
    let mut expected = vec![
        "buildings",
        "constants",
        "counters",
        "gaps",
        "labels",
        "powerParams",
        "terrainImprovementWorkCost",
        "terrainImprovements",
        "tech",
        "techTerrainUnlockLabels",
        "unitCategory",
        "unitCategoryNameOnly",
        "units",
        "wonders",
    ];
    expected.sort_unstable();
    assert_eq!(top, expected);
    let mut constants: Vec<&str> = wire["constants"]
        .as_object()
        .expect("constants")
        .keys()
        .map(String::as_str)
        .collect();
    constants.sort_unstable();
    let mut expected_constants = vec![
        "audienceMultiOwnActionIds",
        "barbarianCooperationDefaultDurationTurns",
        "citizenUpkeepRatePerCitizen",
        "handelPctStep",
        "handelSurowceKeys",
        "handelZaufaniePerTura",
        "mapGenPhaseLabels",
        "mapGenPhaseTotal",
        "maxPodzialPracyBudynkiPercent",
        "maxProcentNauka",
        "maxProcentPuliImperium",
        "maxUlepszeniaPracaAutoPercent",
        "miastoAkcjeDozwolone",
        "minPodzialPracyBudynkiPercent",
        "progDarRelacja",
        "progDominacjiPower",
        "researchQueueMax",
        "tempoGry",
        "wyzywienieMax",
        "wyzywienieMin",
        "wyzywienieStep",
        "zywnoscNaPn",
    ];
    expected_constants.sort_unstable();
    assert_eq!(constants, expected_constants);
    let mut labels_keys: Vec<&str> = wire["labels"]
        .as_object()
        .expect("labels")
        .keys()
        .map(String::as_str)
        .collect();
    labels_keys.sort_unstable();
    assert_eq!(
        labels_keys,
        vec![
            "daninaGenitive",
            "podzialPracyPulaLbl",
            "podzialPracyPulaPelna",
            "podzialPracyPulaTip",
            "powerHudLabelPl",
            "resourceAccessTradeWithdrawnReason",
            "resourceKeyLabels",
            "stockResourceLabels",
            "traktatHandlowyLabel",
        ]
    );
    assert_eq!(wire["labels"]["powerHudLabelPl"], json!("Moc"));
}
#[test]
fn missing_or_invalid_input_is_a_named_error_not_a_silent_default() {
    let base = StaticCatalogSources::embedded();
    let units_without_name = r#"[{"Rola (linia)": "Wręcz"}]"#; // i18n-allow: test input: Polish unit role value of the game data
    let error = static_catalog_from_sources(&StaticCatalogSources {
        units_json: units_without_name,
        ..base
    })
    .expect_err("row without Jednostka");
    assert!(error.contains("Jednostka"), "{error}");

    let error = static_catalog_from_sources(&StaticCatalogSources {
        units_json: "{",
        ..base
    })
    .expect_err("invalid JSON");
    assert!(error.contains("units.json"), "{error}");

    let error = static_catalog_from_sources(&StaticCatalogSources {
        tech_json: r#"{"x": 1}"#,
        ..base
    })
    .expect_err("tech without technologie");
    assert!(error.contains("technologie"), "{error}");

    let error = static_catalog_from_sources(&StaticCatalogSources {
        player_state_params_json: r#"{"research_queue_max": -1}"#,
        ..base
    })
    .expect_err("negative research queue");
    assert!(error.contains("research_queue_max"), "{error}");
    let error = static_catalog_from_sources(&StaticCatalogSources {
        diplomacy_json: r#"{"wartosc_katalog": {"pn_zywnosc": {}}, "pn_relacja": {"prog_dar_relacja": 30, "dobra_wola_zaufanie_per_tura": 1}}"#,
        ..base
    })
    .expect_err("missing jednostki_na_pn");
    assert!(error.contains("jednostki_na_pn"), "{error}");

    let error = static_catalog_from_sources(&StaticCatalogSources {
        ulepszenia_budowa_json: "{",
        ..base
    })
    .expect_err("invalid ulepszenia-budowa.json");
    assert!(error.contains("ulepszenia-budowa.json"), "{error}");
}

#[test]
fn handel_surowce_keys_drop_rows_without_a_valid_price() {
    let econ = json!({"handel_surowce": {
        "cena_drewno": {"normal": 3},
        "cena_glina": {"normal": -1},
        "cena_kamien": {"normal": "7"},
        "cena_ruda": {},
    }});
    assert_eq!(
        handel_surowce_keys(&econ).expect("keys"),
        vec!["drewno".to_owned()]
    );
    assert!(handel_surowce_keys(&json!({})).is_err());
}

#[test]
fn research_queue_and_power_label_follow_their_source_rules() {
    assert_eq!(
        research_queue_max(&json!({"research_queue_max": 4})).expect("max"),
        4
    );
    assert!(research_queue_max(&json!({})).is_err());
    assert_eq!(
        power_hud_label_pl(&json!({"opcje": {"hud_etykieta": {"wartosc": "  Siła  "}}})), // i18n-allow: test input: Polish label of the game HUD
        "Siła" // i18n-allow: test input: Polish label of the game HUD
    );
    assert_eq!(
        power_hud_label_pl(&json!({"opcje": {"hud_etykieta": {"wartosc": "   "}}})),
        "Moc"
    );
    assert_eq!(power_hud_label_pl(&json!({})), "Moc");
}

#[test]
fn bridge_answers_get_static_catalog_as_a_read_only_query() {
    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    let dispatch = bridge
        .handle(BridgeRequest::new("sc-1", EngineCommand::GetStaticCatalog))
        .expect("static catalog");
    assert!(
        dispatch.events.is_empty(),
        "read-only query emits no StateChanged"
    );
    assert_eq!(dispatch.response.request_id, "sc-1");
    assert!(matches!(
        dispatch.response.result,
        BridgeResult::State { .. }
    ));
    assert!(dispatch.response.new_game_catalog.is_none());
    let catalog = dispatch
        .response
        .static_catalog
        .as_ref()
        .expect("staticCatalog");
    assert_eq!(catalog.gaps.len(), KNOWN_STATIC_CATALOG_GAPS.len());
    let wire = serde_json::to_value(&dispatch.response).expect("response json");
    assert!(wire.get("staticCatalog").is_some());
}

#[test]
fn other_commands_do_not_carry_the_static_catalog() {
    let mut bridge = EngineBridge::new(CivEngineAdapter::default());
    let dispatch = bridge
        .handle(BridgeRequest::new("st-1", EngineCommand::GetState))
        .expect("state");
    let wire = serde_json::to_value(&dispatch.response).expect("response json");
    assert!(wire.get("staticCatalog").is_none());
}

#[test]
fn mock_adapter_rejects_the_static_catalog() {
    let mut mock = EngineBridge::new(MockEngineAdapter::default());
    let error = mock
        .handle(BridgeRequest::new(
            "sc-mock",
            EngineCommand::GetStaticCatalog,
        ))
        .expect_err("mock adapter has no Rust catalog");
    assert_eq!(error.code, BridgeErrorCode::EngineRejected);
}

#[test]
fn command_round_trips_on_the_wire() {
    let command: EngineCommand =
        serde_json::from_value(json!({"kind": "get_static_catalog"})).expect("wire");
    assert_eq!(command, EngineCommand::GetStaticCatalog);
    assert_eq!(
        serde_json::to_value(&command).expect("json"),
        json!({"kind": "get_static_catalog"})
    );
}

/// A measurement, not a gate: size of the catalog JSON and build time (dispatch r2, criterion 3).
#[test]
fn measure_static_catalog_size_and_build_time() {
    let started = std::time::Instant::now();
    let catalog = static_catalog_from_embedded().expect("catalog");
    let build = started.elapsed();
    let bytes = serde_json::to_vec(&catalog).expect("json").len();
    let started = std::time::Instant::now();
    let _ = serde_json::to_vec(&catalog).expect("json");
    let encode = started.elapsed();
    eprintln!(
        "static_catalog bytes={bytes} build_us={} encode_us={}",
        build.as_micros(),
        encode.as_micros()
    );
    assert!(bytes > 400_000, "catalog unexpectedly small: {bytes}");
}

#[test]
fn data_derived_constants_follow_the_web_rules() {
    assert_eq!(
        prog_dominacji_power(&json!({"zwyciestwo": {"prog_dominacji_power": 0.25}})),
        0.25
    );
    assert_eq!(
        prog_dominacji_power(&json!({"zwyciestwo": {"prog_dominacji_power": 1.5}})),
        0.5
    );
    assert_eq!(prog_dominacji_power(&json!({})), 0.5);
    assert_eq!(
        diplomacy_number(&json!({"pn_relacja": {"x": 2}}), &["pn_relacja", "x"]).expect("x"),
        2.0
    );
    assert!(diplomacy_number(&json!({}), &["pn_relacja", "x"]).is_err());
    let tempo =
        tempo_gry(&json!({"tempo_gry": {"szybka": 1, "standardowa": 2, "dluga": 4, "_opis": "x"}}))
            .expect("tempo");
    assert_eq!(tempo.len(), 3);
    assert!(tempo_gry(&json!({"tempo_gry": {"szybka": 1}})).is_err());
}
