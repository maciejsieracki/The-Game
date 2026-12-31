//! D4 golden maps, large sizes: large 240x168, huge 336x238, super huge 672x476, 4 world types each
//! (R-CLAUDE-D4-DUZE-MAPY-SEEDY-20261230). Same method and serialisation as the smaller golden maps
//! (`p6_d4_golden_maps_vectors/golden.rs`). The hashes in `p6_d4_golden_large_vectors/web-d4-*.json`
//! come from the RUNNING web code @07d2fbd72 (`gen_d4_golden_large.mjs`, usage in its header);
//! a combination whose web map could not be computed carries `notComputed` with the reason.
//!
//! Full large maps take minutes each, so the default series checks only the vectors and the maps
//! listed in `FAST`. The rest runs by hand, from `rust-port/engine` (`suite_gNN` = the group which
//! holds this file, see `tests/suites/README.md`):
//!
//! ```text
//! P6_D4_LARGE=all cargo test --release --locked --test suite_gNN p6_d4_golden_large:: -- --nocapture
//! ```
//!
//! `P6_D4_LARGE=<substring of the tag>` (e.g. `240x168` or `336x238-pangea`) runs a part of the maps.
//! Measured time of `all` on a loaded 4-core machine, release build: about 80 minutes (single maps
//! from 20 s to 16 minutes), plus the release build. The default series takes about 35 s here.

use std::io::Write as _;

#[path = "p6_d4_golden_maps_vectors/golden.rs"]
mod golden;

use golden::{cases, check, text, SEEDS};

const ENV: &str = "P6_D4_LARGE";

const TYPES: [&str; 4] = ["kontynenty", "pangea", "wyspy", "ziemia"];

/// (width, height, web vectors); case `i` of a file is world type `TYPES[i]` with seed `SEEDS[i]`.
const SIZES: [(u32, u32, &str); 3] = [
    (
        240,
        168,
        include_str!("p6_d4_golden_large_vectors/web-d4-240x168.json"),
    ),
    (
        336,
        238,
        include_str!("p6_d4_golden_large_vectors/web-d4-336x238.json"),
    ),
    (
        672,
        476,
        include_str!("p6_d4_golden_large_vectors/web-d4-672x476.json"),
    ),
];

/// Maps of the default series: (index in `SIZES`, index in `TYPES`).
const FAST: [(usize, usize); 1] = [(0, 1)];

fn tag(size: usize, typ: usize) -> String {
    let (width, height, _) = SIZES[size];
    format!("{width}x{height}-{}", TYPES[typ])
}

/// Written to the process stderr directly: libtest captures `eprintln!` of a passing test.
fn announce(line: &str) {
    writeln!(std::io::stderr(), "p6_d4_golden_large: {line}").expect("stderr");
}

/// Reason why the web map of a case does not exist, `None` for a computed case.
fn not_computed(size: usize, typ: usize) -> Option<String> {
    cases(SIZES[size].2)[typ]
        .get("notComputed")
        .map(|reason| reason.as_str().expect("notComputed: string").to_owned())
}

#[test]
fn p6_d4_large_vectors_cover_every_size_and_world_type() {
    let mut computed = 0;
    for (size, &(width, height, src)) in SIZES.iter().enumerate() {
        let all = cases(src);
        assert_eq!(all.len(), TYPES.len(), "{width}x{height}: cases");
        for (typ, case) in all.iter().enumerate() {
            let tag = tag(size, typ);
            assert_eq!(text(case, "typ"), TYPES[typ], "{tag}: typ");
            assert_eq!(case["seed"], SEEDS[typ], "{tag}: seed");
            assert_eq!(case["width"], width, "{tag}: width");
            assert_eq!(case["height"], height, "{tag}: height");
            if let Some(reason) = not_computed(size, typ) {
                assert!(!reason.trim().is_empty(), "{tag}: empty reason");
                announce(&format!("NO WEB VECTOR for {tag}: {reason}"));
                continue;
            }
            computed += 1;
            assert_eq!(text(case, "full").len(), 16, "{tag}: full hash");
            assert_eq!(
                case["parts"].as_object().expect("parts").len(),
                9,
                "{tag}: parts"
            );
            assert_eq!(
                case["counts"]["hexes"],
                u64::from(width) * u64::from(height),
                "{tag}: hexes"
            );
        }
    }
    assert!(computed > 0, "no computed large map at all");
}

#[test]
fn p6_d4_large_fast_maps_match_web() {
    for (size, typ) in FAST {
        let (width, height, src) = SIZES[size];
        check(src, (width, height), typ);
    }
}

#[test]
fn p6_d4_large_full_maps_match_web() {
    let filter = std::env::var(ENV).unwrap_or_default();
    let mut selected = Vec::new();
    let mut skipped = Vec::new();
    for size in 0..SIZES.len() {
        for typ in 0..TYPES.len() {
            if not_computed(size, typ).is_some() {
                continue;
            }
            if !filter.is_empty() && (filter == "all" || tag(size, typ).contains(&filter)) {
                selected.push((size, typ));
            } else if !FAST.contains(&(size, typ)) {
                skipped.push(tag(size, typ));
            }
        }
    }
    assert!(
        filter.is_empty() || !selected.is_empty(),
        "{ENV}={filter} selects no map"
    );
    if !skipped.is_empty() {
        announce(&format!(
            "NOT CHECKED here (set {ENV}=all, see the header of p6_d4_golden_large.rs): {}",
            skipped.join(", ")
        ));
    }
    let mut failed = Vec::new();
    for (size, typ) in selected {
        let (width, height, src) = SIZES[size];
        // One differing map must not hide the result of the following ones.
        if std::panic::catch_unwind(|| check(src, (width, height), typ)).is_err() {
            failed.push(tag(size, typ));
        } else {
            announce(&format!("checked {}", tag(size, typ)));
        }
    }
    assert!(
        failed.is_empty(),
        "maps differ from the web: {}",
        failed.join(", ")
    );
}
