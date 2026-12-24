//! R-CLAUDE-D4-KONTYNENTY-WYSPY-20261224: extreme land shares and world densities give the web map.
//!
//! Vectors come from the RUNNING web (pin `07d2fbd72`), see
//! `p6_d4_land_modes_vectors/gen_land_modes.mjs`:
//! - `web-resolve-land.json` = `resolveLandFraction` and `resolveWorldGenNumbers`
//!   (`newGameMapDefaults.ts:479,497`),
//! - `web-land-modes.json` = full maps: every world type at the wizard ends (20 / 80%) and the generator
//!   limits (15 / 85%), both ends of every `worldDensity` axis, all axes at once.
//!
//! The full measured list is in the run directory of the topic.

use civ_engine::domain::map_generator::WorldType;
use civ_engine::domain::mapgen::params::{
    land_fraction_percent_opts, resolve_land_fraction, resolve_world_gen_numbers, DensityTier,
    WorldGenOptions, WorldGenerationPreset,
};
use serde_json::{json, Value};

#[path = "p6_d4_land_modes_vectors/compare.rs"]
mod compare;

const PIN: &str = "07d2fbd72f758705f8e1d59cc4968027ffbafe75";
const RESOLVE: &str = include_str!("p6_d4_land_modes_vectors/web-resolve-land.json");
const MAPS: &str = include_str!("p6_d4_land_modes_vectors/web-land-modes.json");
const TYPES: [&str; 4] = ["kontynenty", "pangea", "wyspy", "ziemia"];
const AXES: [&str; 5] = ["resources", "rivers", "desert", "forest", "relief"];

fn vectors(text: &str) -> Value {
    let file: Value = serde_json::from_str(text).expect("vectors json");
    assert_eq!(file["pin"], PIN);
    file
}

fn cases() -> Vec<Value> {
    vectors(MAPS)["cases"].as_array().expect("cases").clone()
}

fn world_type(key: &str) -> WorldType {
    match key {
        "kontynenty" => WorldType::Continents,
        "pangea" => WorldType::Pangea,
        "wyspy" => WorldType::Islands,
        "ziemia" => WorldType::Earth,
        other => panic!("world type {other}"),
    }
}

/// JavaScript `String(number)` back to the exact float (the vectors keep these numbers as strings,
/// because `serde_json` may miss the last bit of a JSON number).
fn js_number(text: &str) -> f64 {
    text.parse().expect("number")
}

#[test]
fn resolve_land_fraction_equals_web() {
    let file = vectors(RESOLVE);
    let opts: Vec<i64> = serde_json::from_value(file["percentOpts"].clone()).expect("opts");
    assert_eq!(land_fraction_percent_opts(), opts);

    let rows = file["rows"].as_array().expect("rows");
    assert_eq!(rows.len(), 4 * 24);
    for row in rows {
        let input = &row["input"];
        let land_fraction = match input.as_str() {
            Some("noOptions") => None,
            Some(number) => Some(js_number(number)),
            None => None,
        };
        let options = (input != "noOptions").then(|| WorldGenOptions {
            land_fraction,
            ..WorldGenOptions::default()
        });
        let typ = world_type(row["typ"].as_str().expect("typ"));
        let expected = js_number(row["expected"].as_str().expect("expected"));
        let ours = resolve_land_fraction(options.as_ref(), typ);
        assert_eq!(ours.to_bits(), expected.to_bits(), "{row}: port {ours}");
    }
}

/// The generator numbers of every density tier. For the desert axis this is the only sensitive check:
/// the web repaints flat land with climate bands after the desert threshold was used
/// (`applyClimateBandsToHexes`, `gen-helpers.ts:3380`), so measured maps do not depend on that tier.
#[test]
fn density_numbers_equal_web() {
    let file = vectors(RESOLVE);
    let rows = file["numbers"].as_array().expect("numbers");
    assert_eq!(rows.len(), 2 * 6 * 2);
    for row in rows {
        let tier = |axis: &str| {
            DensityTier::from_key(row["worldDensity"][axis].as_str().expect("tier")).expect("tier")
        };
        let n = resolve_world_gen_numbers(Some(&WorldGenOptions {
            world_density: Some(WorldGenerationPreset {
                resources: tier("resources"),
                rivers: tier("rivers"),
                desert: tier("desert"),
                forest: tier("forest"),
                relief: tier("relief"),
            }),
            map_size_menu_label: row["mapSizeMenuLabel"].as_str().map(str::to_owned),
            ..WorldGenOptions::default()
        }));
        let floats = [
            ("resourceMult", n.resource_mult),
            ("resourceBaseline", n.resource_baseline),
            ("desertThreshold", n.desert_threshold),
            ("forestThreshold", n.forest_threshold),
            ("mountainThreshold", n.mountain_threshold),
            ("highlandThreshold", n.highland_threshold),
        ];
        let web = &row["expected"];
        for (field, ours) in floats {
            let expected = js_number(web[field].as_str().expect("number"));
            assert_eq!(ours.to_bits(), expected.to_bits(), "{field}: {row}");
        }
        assert_eq!(json!(n.max_rivers.to_string()), web["maxRivers"], "{row}");
        let trace = n.river_trace;
        assert_eq!(
            json!({ "minLen": trace.min_len, "maxLen": trace.max_len, "margin": trace.margin }),
            web["riverTrace"],
            "{row}"
        );
    }
}

/// The vector file really holds the extremes the maps tests claim to check.
#[test]
fn vectors_cover_every_extreme() {
    let all = cases();
    let has = |test: &dyn Fn(&Value) -> bool| all.iter().any(|c| test(&c["genOpts"]));
    for typ in TYPES {
        for land in [0.15, 0.2, 0.8, 0.85] {
            assert!(
                all.iter().any(
                    |c| c["params"]["typSwiata"] == typ && c["genOpts"]["landFraction"] == land
                ),
                "{typ} {land}"
            );
        }
    }
    for tier in ["low", "high"] {
        for axis in AXES {
            assert!(
                has(&|o| AXES.iter().all(|a| {
                    let expected = if *a == axis { tier } else { "medium" };
                    o["worldDensity"][*a] == expected
                })),
                "only {axis} {tier}"
            );
        }
        assert!(
            has(&|o| AXES.iter().all(|a| o["worldDensity"][*a] == tier)),
            "all {tier}"
        );
    }
}

/// Compares all maps of one world type; every world type is its own test, so they run in parallel.
fn check(typ: &str) {
    let mut failures = Vec::new();
    let mut checked = 0;
    for case in cases().iter().filter(|c| c["params"]["typSwiata"] == typ) {
        checked += 1;
        for difference in compare::differences(case) {
            failures.push(format!("{}: {difference}", case["name"]));
        }
    }
    assert!(checked >= 4, "{typ}: {checked} cases");
    assert!(
        failures.is_empty(),
        "differs from web:\n{}",
        failures.join("\n")
    );
}

#[test]
fn continents_maps_match_web() {
    check("kontynenty");
}

#[test]
fn pangea_maps_match_web() {
    check("pangea");
}

#[test]
fn islands_maps_match_web() {
    check("wyspy");
}

#[test]
fn earth_maps_match_web() {
    check("ziemia");
}
