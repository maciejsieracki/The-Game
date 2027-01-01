//! D4 new-game wizard limits (ZADANIA-DZIALOW item 28: LIMITY-KREATORA).
//!
//! Engine tests: the data in `data/new-game-limits.json` matches `agregat-pomiar.csv`, the limit
//! table computed by the engine matches the generator's table, the 0.90 margin holds for every
//! offered pair (Malenki and Maly, continents and islands, land share 20..80), menus outside the
//! measurement are unchanged, and values above the limit are lowered. Rule:
//! `src/domain/new_game_limits.rs`.

use std::collections::{BTreeMap, BTreeSet};

use civ_engine::domain::map_generator::WorldType;
use civ_engine::domain::mapgen::params;
use civ_engine::domain::new_game_limits as limits;

const CSV: &str = include_str!("p6_d4_civ_capacity_data/agregat-pomiar.csv");
const LIMITS_JSON: &str = include_str!("../data/new-game-limits.json");

/// Threshold from the owner's decision (2026-12-24, "margin"): independent of the engine constant,
/// so that a mutation of the threshold in the engine is visible.
const SHARE_THRESHOLD_DECISION: f64 = 0.90;
const MEASURED_SIZES: [&str; 2] = ["Malenki", "Mały"]; // i18n-allow: game data labels of the map-size menu
const OUTSIDE_SIZES: [&str; 4] = ["Standardowy", "Duży", "Ogromny", "Super Huge"]; // i18n-allow: game data labels of the map-size menu
const ALL_SIZES: [&str; 6] = [
    "Malenki",
    "Mały", // i18n-allow: game data label of the map-size menu
    "Standardowy",
    "Duży", // i18n-allow: game data label of the map-size menu
    "Ogromny",
    "Super Huge",
];
const MEASURED_WORLDS: [(WorldType, &str); 2] = [
    (WorldType::Continents, "kontynenty"), // i18n-allow: game data label (measurement key)
    (WorldType::Islands, "wyspy"),         // i18n-allow: game data label (measurement key)
];

/// Epochs the wizard offers (rule 7: one limit table serves all of them).
const WIZARD_EPOCHS: [&str; 3] = ["kamien", "braz", "zelazo"]; // i18n-allow: game data epoch ids

type Cell = (String, String, i64, i64, i64);

/// Measured cells from the CSV (gen = 2, Malenki and Maly): key (size, world type, land, k, c) -> share_fits.
fn csv_cells() -> BTreeMap<Cell, f64> {
    let mut lines = CSV.lines();
    let header: Vec<&str> = lines.next().expect("CSV has a header").split(',').collect();
    let col = |name: &str| header.iter().position(|h| *h == name).expect("CSV column");
    let (size, typ, land, k, c, gen, share) = (
        col("size"),
        col("typ"),
        col("land"),
        col("k_req"),
        col("c_req"),
        col("gen"),
        col("share_fits"),
    );
    let mut cells = BTreeMap::new();
    for line in lines {
        let f: Vec<&str> = line.split(',').collect();
        if f[gen] != "2" || !MEASURED_SIZES.contains(&f[size]) {
            continue;
        }
        let key = (
            f[size].to_owned(),
            f[typ].to_owned(),
            f[land].parse().expect("land"),
            f[k].parse().expect("k_req"),
            f[c].parse().expect("c_req"),
        );
        let value: f64 = f[share].parse().expect("share_fits");
        assert!(
            cells.insert(key.clone(), value).is_none(),
            "duplicate measurement row: {key:?}"
        );
    }
    cells
}

/// Rule 4, written independently of the engine: the share of the measured pair with k' >= k and c' >= c that is
/// nearest (sum of distances, tie: smaller k', then smaller c') in the same size, world type and land share.
fn nearest_measured_share(cells: &BTreeMap<Cell, f64>, key: &Cell) -> Option<f64> {
    let (size, world_type, land, k, c) = key;
    cells
        .iter()
        .filter(|((s, t, l, kk, cc), _)| {
            s == size && t == world_type && l == land && kk >= k && cc >= c
        })
        .min_by_key(|((_, _, _, kk, cc), _)| ((kk - k) + (cc - c), *kk, *cc))
        .map(|(_, share)| *share)
}

fn land_values() -> Vec<i64> {
    (20..=80).step_by(10).collect()
}

fn ints(opts: &[String]) -> Vec<i64> {
    opts.iter()
        .map(|o| o.parse().expect("integer in the menu"))
        .collect()
}

#[test]
fn d4_limits_json_measurement_matches_csv() {
    let csv = csv_cells();
    let json: serde_json::Value = serde_json::from_str(LIMITS_JSON).expect("json");
    let mut from_json = BTreeMap::new();
    for row in json["measurement"].as_array().expect("measurement") {
        let key = (
            row["size"].as_str().unwrap().to_owned(),
            row["world_type"].as_str().unwrap().to_owned(),
            row["land"].as_i64().unwrap(),
            row["k"].as_i64().unwrap(),
            row["c"].as_i64().unwrap(),
        );
        from_json.insert(key, row["share"].as_f64().unwrap());
    }
    assert_eq!(
        csv.len(),
        1008,
        "measurement: 2 sizes x 2 world types x 7 land shares x 36 pairs"
    );
    assert_eq!(
        from_json, csv,
        "data/new-game-limits.json diverged from agregat-pomiar.csv"
    );
    assert_eq!(
        limits::measurement().len(),
        csv.len(),
        "the engine reads the full measurement"
    );
}

#[test]
fn d4_limits_table_matches_generator() {
    let json: serde_json::Value = serde_json::from_str(LIMITS_JSON).expect("json");
    let rows = json["table"].as_array().expect("table");
    assert_eq!(rows.len(), 28, "2 sizes x 2 world types x 7 land shares");
    for row in rows {
        let size = row["size"].as_str().unwrap();
        let world = if row["world_type"] == "kontynenty" {
            // i18n-allow: game data label (measurement key)
            WorldType::Continents
        } else {
            WorldType::Islands
        };
        let land = row["land"].as_i64().unwrap();
        let expected_civ = row["civ_max"].as_i64();
        assert_eq!(
            limits::civ_types_max(size, world, land),
            expected_civ,
            "civ_max {size} {world:?} {land}"
        );
        for (k, cs) in row["city_states_max"].as_object().unwrap() {
            let k: i64 = k.parse().unwrap();
            assert_eq!(
                limits::city_states_max(size, world, land, k),
                cs.as_i64(),
                "city_states_max {size} {world:?} {land} k={k}"
            );
        }
    }
}

#[test]
fn d4_limits_every_offered_pair_has_margin() {
    let cells = csv_cells();
    let mut checked = 0;
    let mut outside = Vec::new();
    let mut unmeasured = BTreeSet::new();
    for size in MEASURED_SIZES {
        for (world, world_type) in MEASURED_WORLDS {
            for land in land_values() {
                let civ_cap = limits::civ_types_max(size, world, land);
                for epoch in WIZARD_EPOCHS {
                    let civ_menu = params::civ_types_menu_for_map_label_capped(
                        size,
                        Some(epoch),
                        None,
                        civ_cap,
                    );
                    for k in ints(&civ_menu.opts) {
                        let cs_cap = limits::city_states_max(size, world, land, k);
                        let cs_menu =
                            params::miasta_panstwa_menu_for_map_label_capped(size, cs_cap);
                        for c in ints(&cs_menu.opts) {
                            let key = (size.to_owned(), world_type.to_owned(), land, k, c);
                            let share = cells.get(&key).copied().unwrap_or_else(|| {
                                unmeasured.insert((size, k, c));
                                nearest_measured_share(&cells, &key).unwrap_or_else(|| {
                                    panic!("offered pair without a measurement or a substitute: {key:?}")
                                })
                            });
                            if share < SHARE_THRESHOLD_DECISION {
                                outside.push(format!("{epoch} {key:?} share={share}"));
                            }
                            checked += 1;
                        }
                    }
                }
            }
        }
    }
    assert!(
        outside.is_empty(),
        "offered pairs outside the margin: {outside:#?}"
    );
    assert!(checked > 0, "pairs were checked");
    // Offered pairs judged by rule 4 (no measurement of their own); they appear only from the bronze epoch on.
    assert_eq!(
        unmeasured.into_iter().collect::<Vec<_>>(),
        vec![("Malenki", 4, 5), ("Mały", 5, 6)], // i18n-allow: game data label of the map-size menu
        "the set of offered pairs that rest on rule 4 changed"
    );
}

#[test]
fn d4_limits_smallest_pair_always_has_margin() {
    let cells = csv_cells();
    for size in MEASURED_SIZES {
        let civ_min = *limits::offered_civ_opts(size).first().unwrap();
        let cs_min = *limits::reference_city_states_opts(size).first().unwrap();
        for (_, world_type) in MEASURED_WORLDS {
            for land in land_values() {
                let share = cells[&(
                    size.to_owned(),
                    world_type.to_owned(),
                    land,
                    civ_min,
                    cs_min,
                )];
                assert!(
                    share >= SHARE_THRESHOLD_DECISION,
                    "smallest pair outside the margin: {size} {world_type} {land} share={share}"
                );
            }
        }
    }
}

#[test]
fn d4_limits_outside_measurement_menu_unchanged() {
    for size in OUTSIDE_SIZES {
        for world in [WorldType::Continents, WorldType::Islands] {
            assert_eq!(limits::civ_types_max(size, world, 20), None, "{size}");
            assert_eq!(limits::city_states_max(size, world, 20, 8), None, "{size}");
        }
    }
    for size in ALL_SIZES {
        for world in [WorldType::Pangea, WorldType::Earth] {
            assert_eq!(limits::civ_types_max(size, world, 20), None, "{size}");
            assert_eq!(limits::city_states_max(size, world, 20, 8), None, "{size}");
            assert_eq!(limits::measured_scope(size, world), None, "{size}");
        }
    }
    let standard =
        params::civ_types_menu_for_map_label_capped("Standardowy", Some("kamien"), None, None); // i18n-allow: game data epoch id (stone)
    assert_eq!(standard.opts, vec!["4", "5", "7"]);
    let standard_cs = params::miasta_panstwa_menu_for_map_label_capped("Standardowy", None);
    assert_eq!(standard_cs.opts, vec!["5", "6", "7"]);
    let duzy = params::civ_types_menu_for_map_label_capped("Duży", Some("kamien"), None, None); // i18n-allow: game data label of the map-size menu
    assert_eq!(duzy.opts, vec!["5", "6", "8"]);
    let ogromny =
        params::civ_types_menu_for_map_label_capped("Ogromny", Some("kamien"), None, None);
    assert_eq!(ogromny.opts, vec!["6", "7", "8"]);
    // Super Huge: values of the base 0907b0eff menu (the uncapped triple repeats its default 8).
    let super_huge =
        params::civ_types_menu_for_map_label_capped("Super Huge", Some("kamien"), None, None);
    assert_eq!(super_huge.opts, vec!["7", "8", "8"]);
    let super_huge_cs = params::miasta_panstwa_menu_for_map_label_capped("Super Huge", None);
    assert_eq!(super_huge_cs.opts, vec!["8", "9", "9"]);
    assert_eq!(
        params::civ_types_menu_for_map_label("Standardowy", Some("kamien"), None),
        standard,
        "without a limit the menu is as in web"
    );
    // Pangea and Earth have no limit, so their menu is the no-limit menu of the size (the menu functions take no
    // world type). Literal values per size; the stone epoch is the measured one.
    for (size, civ_opts, cs_opts) in NO_LIMIT_MENUS {
        let civ = params::civ_types_menu_for_map_label_capped(size, Some("kamien"), None, None); // i18n-allow: game data epoch id (stone)
        assert_eq!(civ.opts, civ_opts.to_vec(), "civ menu of {size}");
        let cs = params::miasta_panstwa_menu_for_map_label_capped(size, None);
        assert_eq!(cs.opts, cs_opts.to_vec(), "city-states menu of {size}");
    }
}

/// No-limit menus per map size at the stone epoch: civilization types and city-states, as offered without a cap.
const NO_LIMIT_MENUS: [(&str, &[&str], &[&str]); 6] = [
    ("Malenki", &["2", "3", "5"], &["3", "4", "5"]), // i18n-allow: game data label of the map-size menu
    ("Mały", &["3", "4", "6"], &["4", "5", "6"]), // i18n-allow: game data label of the map-size menu
    ("Standardowy", &["4", "5", "7"], &["5", "6", "7"]),
    ("Duży", &["5", "6", "8"], &["6", "7", "8"]), // i18n-allow: game data label of the map-size menu
    ("Ogromny", &["6", "7", "8"], &["7", "8", "9"]),
    ("Super Huge", &["7", "8", "8"], &["8", "9", "9"]),
];

#[test]
fn d4_limits_value_over_cap_lowers_to_highest_allowed() {
    // Malenki stone menu with the limit 4: menu 2, 3, choice 5 -> 3, default 3 stays.
    let civ = params::civ_types_menu_for_map_label_capped("Malenki", Some("kamien"), None, Some(4)); // i18n-allow: game data epoch id (stone)
    assert_eq!(civ.opts, vec!["2", "3"]);
    assert_eq!(civ.domyslny, 1);
    assert_eq!(params::value_under_cap(5, &[2, 3], Some(4)), 3);
    assert_eq!(params::value_under_cap(3, &[2, 3], Some(4)), 3);
    // Maly stone menu 3, 4, 6 -> limit 5 removes 6, default 4 stays.
    let civ_maly =
        params::civ_types_menu_for_map_label_capped("Mały", Some("kamien"), None, Some(5)); // i18n-allow: game data label of the map-size menu
    assert_eq!(civ_maly.opts, vec!["3", "4"]);
    assert_eq!(civ_maly.domyslny, 1);
    // Malenki continents 20%, civ 5: city-states up to 2 -> the smallest (3) stays,
    // default 4 drops to 3.
    assert_eq!(
        limits::city_states_max("Malenki", WorldType::Continents, 20, 5),
        Some(2)
    );
    let cs = params::miasta_panstwa_menu_for_map_label_capped("Malenki", Some(2));
    assert_eq!(cs.opts, vec!["3"]);
    assert_eq!(cs.domyslny, 0);
    assert_eq!(
        cs.descs,
        vec![params::miasta_panstwa_menu_for_map_label("Malenki").descs[1].clone()]
    );
    assert_eq!(params::value_under_cap(4, &[3], Some(2)), 3);
}

#[test]
fn d4_limits_land_share_lowers_to_measured_value() {
    assert_eq!(limits::snap_land_percent(5), 20);
    assert_eq!(limits::snap_land_percent(25), 20);
    assert_eq!(limits::snap_land_percent(79), 70);
    assert_eq!(limits::snap_land_percent(95), 80);
    assert_eq!(
        limits::civ_types_max("Malenki", WorldType::Continents, 25),
        limits::civ_types_max("Malenki", WorldType::Continents, 20)
    );
}

#[test]
fn d4_limits_bronze_epoch_same_limits() {
    // One limit table for all epochs, computed over the civ counts of all of them: the count 4 (offered from
    // the bronze epoch) fails on Malenki continents 20%, and 7 fails on Maly.
    assert_eq!(
        limits::civ_types_max("Malenki", WorldType::Continents, 20),
        Some(3)
    );
    assert_eq!(
        limits::civ_types_max("Mały", WorldType::Continents, 20), // i18n-allow: game data label of the map-size menu
        Some(6)
    );
    // Bronze menu for Malenki: 3, 4, 6 -> limit 3 gives 3; Maly: 4, 5, 7 -> limit 6 gives 4, 5.
    let bronze =
        params::civ_types_menu_for_map_label_capped("Malenki", Some("braz"), None, Some(3)); // i18n-allow: game data epoch id (bronze)
    assert_eq!(bronze.opts, vec!["3"]);
    let bronze_maly =
        params::civ_types_menu_for_map_label_capped("Mały", Some("braz"), None, Some(6)); // i18n-allow: game data label of the map-size menu
    assert_eq!(bronze_maly.opts, vec!["4", "5"]);
}
