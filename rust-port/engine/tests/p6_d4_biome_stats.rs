//! R-CLAUDE-D4-BIOMY-KLIMAT: with the default wizard settings the port gives the biome, forest and
//! climate distribution of the web (pin 07d2fbd72): hexes of every terrain and forest hexes per
//! terrain, for the whole map and in 10 latitude bands, and the full map hash.
//!
//! Vectors: `p6_d4_biome_stats_vectors/web-biome-stats.json`, from the RUNNING web code by
//! `p6_d4_biome_stats_vectors/gen_biome_stats.mjs` (usage and column description in its header).
//! Never paste counts or hashes printed by this test there. Generator call and map hashes:
//! `p6_d4_relief_seeds_vectors/canon.rs`.

#[path = "p6_d4_relief_seeds_vectors/canon.rs"]
mod canon;
#[allow(dead_code)]
#[path = "p6_d4_golden_maps_vectors/golden.rs"]
mod golden;
#[path = "p6_d4_biome_stats_vectors/stats.rs"]
mod stats;

use std::collections::{BTreeMap, HashSet};

use golden::{cases, text};
use serde_json::{json, Value};

const VECTORS: &str = include_str!("p6_d4_biome_stats_vectors/web-biome-stats.json");

fn check(name: &str) {
    let all = cases(VECTORS);
    let case = all
        .iter()
        .find(|c| text(c, "name") == name)
        .unwrap_or_else(|| panic!("no vector {name}"));
    let height = usize::try_from(case["height"].as_u64().expect("height")).expect("usize");
    let started = std::time::Instant::now();
    let world = canon::port_world(case);
    eprintln!(
        "p6_d4_biome_stats {name}: {} ms",
        started.elapsed().as_millis()
    );
    let counts = stats::stat_differences(case, &stats::biome_stats(&world, height), height);
    let parts = canon::differing_parts(case, &world);
    assert!(
        counts.is_empty() && parts.is_empty(),
        "{name}: port differs from the web\ncounts:\n  {}\nmap parts: {}",
        counts.join("\n  "),
        parts.join(", ")
    );
}

macro_rules! web_case {
    ($($test:ident => $name:literal,)+) => {
        const TESTED: &[&str] = &[$($name),+];
        $(
            #[test]
            fn $test() {
                check($name);
            }
        )+
    };
}

web_case! {
    malenki_kontynenty_23057 => "Malenki-kontynenty-23057",
    malenki_kontynenty_246803 => "Malenki-kontynenty-246803",
    malenki_kontynenty_577721 => "Malenki-kontynenty-577721",
    maly_kontynenty_91807 => "Mały-kontynenty-91807",
    malenki_pangea_23057 => "Malenki-pangea-23057",
    malenki_pangea_246803 => "Malenki-pangea-246803",
    malenki_pangea_577721 => "Malenki-pangea-577721",
    maly_pangea_91807 => "Mały-pangea-91807",
    malenki_wyspy_23057 => "Malenki-wyspy-23057",
    malenki_wyspy_246803 => "Malenki-wyspy-246803",
    malenki_wyspy_577721 => "Malenki-wyspy-577721",
    maly_wyspy_91807 => "Mały-wyspy-91807",
    malenki_ziemia_23057 => "Malenki-ziemia-23057",
    malenki_ziemia_246803 => "Malenki-ziemia-246803",
    malenki_ziemia_577721 => "Malenki-ziemia-577721",
    maly_ziemia_91807 => "Mały-ziemia-91807",
}

/// Every vector has its test, every world type has at least 3 seeds, the settings are the wizard
/// defaults, and the web counts are complete (they add up to the map) and not degenerate.
#[test]
fn vectors_cover_every_world_type_with_the_wizard_defaults() {
    let file: Value = serde_json::from_str(VECTORS).expect("vectors json");
    assert_eq!(file["columns"], json!(stats::COLUMNS));
    let all = cases(VECTORS);
    let names: Vec<&str> = all.iter().map(|c| text(c, "name")).collect();
    assert_eq!(names, TESTED, "vectors and tests");

    let mut seeds: BTreeMap<&str, HashSet<u64>> = BTreeMap::new();
    let mut totals = [0_i64; stats::COLUMNS.len()];
    for case in &all {
        let name = text(case, "name");
        seeds
            .entry(text(case, "typ"))
            .or_default()
            .insert(case["seed"].as_u64().expect("seed"));
        // Default land share per world type: gen-helpers.ts:3254-3262 rounded to the wizard options
        // (newGameMapDefaults.ts:460-477).
        let land = match text(case, "typ") {
            "kontynenty" => 0.3,
            "pangea" => 0.6,
            "wyspy" => 0.5,
            _ => 0.2,
        };
        assert_eq!(case["genOpts"]["landFraction"], land, "{name}");
        let density = case["genOpts"]["worldDensity"].as_object().expect("tiers");
        assert!(density.values().all(|tier| tier == "medium"), "{name}");

        let mut sums = [0_i64; stats::COLUMNS.len()];
        for band in case["bands"].as_array().expect("bands") {
            for (sum, n) in sums.iter_mut().zip(band.as_array().expect("band")) {
                *sum += n.as_i64().expect("count");
            }
        }
        assert_eq!(case["total"], json!(sums), "{name}: bands add up");
        let size = case["width"].as_i64().expect("width") * case["height"].as_i64().expect("h");
        assert_eq!(sums[..8].iter().sum::<i64>(), size, "{name}: every hex");
        for (total, n) in totals.iter_mut().zip(sums) {
            *total += n;
        }
    }
    let types: Vec<&str> = seeds.keys().copied().collect();
    assert_eq!(types, ["kontynenty", "pangea", "wyspy", "ziemia"]);
    assert!(seeds.values().all(|s| s.len() >= 3), "3 seeds per type");
    for (column, total) in stats::COLUMNS.iter().zip(totals) {
        assert!(total > 0, "{column}: absent from every vector");
    }
}
