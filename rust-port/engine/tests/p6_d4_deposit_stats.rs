//! R-CLAUDE-D4-ZLOZA-ROZKLAD: the deposit distribution of the port equals the web (pin 07d2fbd72) at the
//! wizard defaults, for all four world types and the three resource densities.
//!
//! Compared per map: the count of every deposit by terrain, separately for `hex.zloze` and for the overlay
//! (`hex.nakladka`), the `zlozeMinEra` distribution, the coverage of the fair-play deposit grid, deposits on
//! water and outside their terrain rule, and the hashes of the whole map (equal counts alone do not prove
//! equal maps).
//! Vectors: `p6_d4_deposit_stats_vectors/web-deposit-stats.json`, from the RUNNING web code by
//! `gen_deposit_stats.mjs` with `configs.json` (usage in its header). Never paste port values there.

#[path = "p6_d4_relief_seeds_vectors/canon.rs"]
mod canon;
#[allow(dead_code)]
#[path = "p6_d4_golden_maps_vectors/golden.rs"]
mod golden;
#[path = "p6_d4_deposit_stats_vectors/stats.rs"]
mod stats;

use std::collections::BTreeSet;

use civ_engine::domain::mapgen::params::DensityTier;
use golden::{cases, text};
use serde_json::Value;

const VECTORS: &str = include_str!("p6_d4_deposit_stats_vectors/web-deposit-stats.json");

/// Every vector map of the world type: statistics first (they name the deposit and the terrain), then hashes.
fn check_world_type(typ: &str) {
    let mut failures = Vec::new();
    for case in cases(VECTORS).iter().filter(|c| text(c, "typ") == typ) {
        let name = text(case, "name");
        let started = std::time::Instant::now();
        let world = canon::port_world(case);
        eprintln!(
            "p6_d4_deposit_stats {name}: {} ms",
            started.elapsed().as_millis()
        );
        let relief = text(&case["genOpts"]["worldDensity"], "relief");
        let port = stats::deposit_stats(
            &world,
            &canon::canonical_parts(&world),
            DensityTier::from_key(relief).expect("relief tier"),
        );
        for line in stats::differing_stats(&port, &case["stats"]) {
            failures.push(format!("{name}: {line}"));
        }
        for part in canon::differing_parts(case, &world) {
            failures.push(format!("{name}: map part {part}"));
        }
    }
    assert!(
        failures.is_empty(),
        "deposits differ from the web:\n{}",
        failures.join("\n")
    );
}

#[test]
fn p6_d4_deposit_stats_kontynenty() {
    check_world_type("kontynenty");
}

#[test]
fn p6_d4_deposit_stats_pangea() {
    check_world_type("pangea");
}

#[test]
fn p6_d4_deposit_stats_wyspy() {
    check_world_type("wyspy");
}

#[test]
fn p6_d4_deposit_stats_ziemia() {
    check_world_type("ziemia");
}

/// The vectors cover what the topic promises; the web itself keeps deposits off the water and on the terrain
/// its rules allow (exception for Earth below).
#[test]
fn p6_d4_deposit_stats_vectors_cover_types_seeds_and_densities() {
    let file: Value = serde_json::from_str(VECTORS).expect("vectors json");
    assert_eq!(file["notMeasured"].as_array().expect("list").len(), 0);
    let all = cases(VECTORS);
    assert_eq!(all.len(), 16, "vector cases");
    for typ in ["kontynenty", "pangea", "wyspy", "ziemia"] {
        let of_type: Vec<&Value> = all.iter().filter(|c| text(c, "typ") == typ).collect();
        let seeds: BTreeSet<u64> = of_type
            .iter()
            .map(|c| c["seed"].as_u64().expect("seed"))
            .collect();
        let tiers: BTreeSet<&str> = of_type
            .iter()
            .map(|c| text(&c["genOpts"]["worldDensity"], "resources"))
            .collect();
        assert!(seeds.len() >= 2, "{typ}: seeds {seeds:?}");
        assert_eq!(tiers, BTreeSet::from(["high", "low", "medium"]), "{typ}");
    }
    for case in &all {
        let name = text(case, "name");
        assert_eq!(case["stats"]["onWater"], 0, "{name}: deposits on water");
        // Earth only: after `placeDeposits` the web still removes rivers (`ensureRiverOutlets`) and changes the
        // coast, and keeps the clay and the salt placed there. Other types and other deposits: none.
        let off_rule = case["stats"]["offRule"].as_object().expect("offRule");
        for key in off_rule.keys() {
            assert!(
                text(case, "typ") == "ziemia"
                    && (key.starts_with("glina@") || key.starts_with("sol@")),
                "{name}: {key} outside its terrain rule"
            );
        }
    }
}
