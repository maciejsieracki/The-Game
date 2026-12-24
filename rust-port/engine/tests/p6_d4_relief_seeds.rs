//! R-CLAUDE-D4-RELIEF-SEEDY: the port map equals the web map (pin 07d2fbd72: every part hex by hex and
//! the full hash) for the seeds reported as divergent in relief, and for every configuration of the
//! sweep that was divergent before the deposit sync fix (`DepositMeta::sync_deleted`, position 6).
//!
//! Reported: Malenki/wyspy/555001/40% land/relief high, Standardowy/wyspy/1/20% land. Position 24
//! configurations (medium density, 30% land) are included as well.
//! Vectors: `p6_d4_relief_seeds_vectors/web-relief-seeds.json`, from the RUNNING web code by
//! `p6_d4_relief_seeds_vectors/gen_relief_seeds.mjs` (usage in its header). Serialisation and hashes:
//! `p6_d4_golden_maps_vectors/golden.rs`, copied to `p6_d4_relief_seeds_vectors/canon.rs`.
//!
//! Malenki/kontynenty/1548 at 80% land, medium density (round 2, previously open): the web `mulberry32`
//! keeps its state as a JS double, so after 2^53 additions (call 4917759 for this seed) its stream stops
//! being the exact 32-bit one. `generate.rs` (`WebMulberry32`) reproduces the double state. Vector: the
//! last case of `web-relief-seeds.json` (runs/.../wektor-web-malenki-kontynenty-1548-l80.json).

#[path = "p6_d4_relief_seeds_vectors/canon.rs"]
mod canon;
#[allow(dead_code)]
#[path = "p6_d4_golden_maps_vectors/golden.rs"]
mod golden;

use civ_engine::domain::mapgen::generate::GenRng;
use golden::{cases, PIN};
use serde_json::Value;

const VECTORS: &str = include_str!("p6_d4_relief_seeds_vectors/web-relief-seeds.json");

/// The web vector of the case `name` (names are unique in the vector file).
fn case(name: &str) -> Value {
    let found: Vec<Value> = cases(VECTORS)
        .into_iter()
        .filter(|c| c["name"].as_str() == Some(name))
        .collect();
    assert_eq!(found.len(), 1, "case {name}: exactly one vector");
    found.into_iter().next().expect("one case")
}

/// The port map of the case equals the web map in every part and in the full hash.
fn assert_equal_to_web(name: &str) {
    let vector = case(name);
    let started = std::time::Instant::now();
    let world = canon::port_world(&vector);
    eprintln!(
        "p6_d4_relief_seeds {name}: {} ms",
        started.elapsed().as_millis()
    );
    let differing = canon::differing_parts(&vector, &world);
    assert!(
        differing.is_empty(),
        "{name}: map differs from the web in: {}",
        differing.join(", ")
    );
}

macro_rules! web_case {
    ($($test:ident => $name:literal,)+) => {
        $(
            #[test]
            fn $test() {
                assert_equal_to_web($name);
            }
        )+
    };
}

web_case! {
    // Reported seeds (position 11 report; 555001 relief high, 1 land 20%).
    p6_d4_relief_seed_555001_malenki_wyspy_40_land_relief_high => "malenki-wyspy-555001-l40-relief-high",
    p6_d4_relief_seed_1_standardowy_wyspy_20_land => "standardowy-wyspy-1-l20",
    // Position 24 configurations.
    p6_d4_relief_seed_42_malenki_wyspy_30_land => "malenki-wyspy-42-l30",
    p6_d4_relief_seed_808_maly_wyspy_30_land => "maly-wyspy-808-l30",
    p6_d4_relief_seed_4242_maly_ziemia_30_land => "maly-ziemia-4242-l30",
    p6_d4_relief_seed_1234_standardowy_kontynenty_30_land => "standardowy-kontynenty-1234-l30",
    // Sweep configurations divergent before the deposit sync fix (pre-fix proxy: sync off).
    p6_d4_relief_sweep_malenki_ziemia_3055_l20_low => "sweep-malenki-ziemia-3055-l20-rlow",
    p6_d4_relief_sweep_malenki_wyspy_1274_l40_high => "sweep-malenki-wyspy-1274-l40-rhigh",
    p6_d4_relief_sweep_malenki_wyspy_1822_l30_low => "sweep-malenki-wyspy-1822-l30-rlow",
    p6_d4_relief_sweep_malenki_pangea_2233_l80_low => "sweep-malenki-pangea-2233-l80-rlow",
    p6_d4_relief_sweep_maly_wyspy_7110_l20_medium => "sweep-maly-wyspy-7110-l20-rmedium",
    p6_d4_relief_sweep_maly_ziemia_7321_l30_high => "sweep-maly-ziemia-7321-l30-rhigh",
    p6_d4_relief_sweep_maly_wyspy_7954_l80_high => "sweep-maly-wyspy-7954-l80-rhigh",
    p6_d4_relief_sweep_maly_pangea_8587_l40_high => "sweep-maly-pangea-8587-l40-rhigh",
    p6_d4_relief_sweep_maly_wyspy_8798_l60_low => "sweep-maly-wyspy-8798-l60-rlow",
    p6_d4_relief_sweep_maly_wyspy_5422_l40_high => "sweep-maly-wyspy-5422-l40-rhigh",
    p6_d4_relief_sweep_maly_kontynenty_9220_l20_high => "sweep-maly-kontynenty-9220-l20-rhigh",
    p6_d4_relief_sweep_maly_kontynenty_6688_l60_high => "sweep-maly-kontynenty-6688-l60-rhigh",
    p6_d4_relief_sweep_malenki_kontynenty_2096_l60_high => "sweep-malenki-kontynenty-2096-l60-rhigh",
    // Round 2: the last divergent map of round 1. Divergence came from the web mulberry32 double state (see generate.rs).
    p6_d4_relief_sweep_malenki_kontynenty_1548_l80_medium => "sweep-malenki-kontynenty-1548-l80-rmedium",
}

#[test]
fn p6_d4_relief_seeds_vectors_are_pinned_and_cover_the_reported_seeds() {
    let all = cases(VECTORS);
    let names: Vec<&str> = all
        .iter()
        .map(|c| c["name"].as_str().expect("name"))
        .collect();
    assert_eq!(names.len(), 20, "vector cases");
    for reported in [
        "malenki-wyspy-555001-l40-relief-high",
        "standardowy-wyspy-1-l20",
    ] {
        assert!(
            names.contains(&reported),
            "reported case {reported} is in the vectors"
        );
    }
    let file: Value = serde_json::from_str(VECTORS).expect("vectors json");
    assert_eq!(file["pin"].as_str(), Some(PIN));
}

// Round 3 (R-CLAUDE-D4-RELIEF-SEEDY-20261223): the rand streams of the two generator markers around the
// web double-state divergence of seed 1548 (call 4917759, numbered from 1). Marker 2 (`GenRng::new`) must
// follow the web; marker 1 (`GenRng::new_exact`) must keep the exact 32-bit stream of before round 2.
// No whole map is generated here; the values are in `p6_d4_relief_seeds_vectors/rand-1548-window.txt`.

const SEED_1548: u32 = 1548;
const DIVERGENT_CALL_1548: u64 = 4_917_759;

/// `(call, web text, exact u32 text)` for calls 4917700..=4917800 of seed 1548, as printed in the evidence
/// (17 decimal places, `{:.17}`). The text is compared, not the parsed `f64`: 17 decimal places hold only
/// 16 significant digits below 0.1, so parsing would not restore the bits.
fn rand_window_1548() -> Vec<(u64, String, String)> {
    const WINDOW: &str = include_str!("p6_d4_relief_seeds_vectors/rand-1548-window.txt");
    WINDOW
        .lines()
        .filter(|line| !line.starts_with('#'))
        .map(|line| {
            let mut cols = line.split_whitespace();
            let call: u64 = cols.next().expect("call").parse().expect("call number");
            let web = cols.next().expect("web").to_owned();
            let exact = cols.next().expect("exact").to_owned();
            (call, web, exact)
        })
        .collect()
}

/// Draws the stream up to each call of the window and compares that call, printed with 17 decimal places,
/// with the expected column.
fn check_window_1548(mut rng: GenRng, expected: fn(&(u64, String, String)) -> &str, stream: &str) {
    let mut drawn = 0u64;
    let window = rand_window_1548();
    assert_eq!(window.len(), 101, "window 4917700..=4917800");
    for row in &window {
        let call = row.0;
        while drawn + 1 < call {
            rng.next_f64();
            drawn += 1;
        }
        let value = rng.next_f64();
        drawn += 1;
        assert_eq!(rng.calls(), call, "{stream}: calls counter at {call}");
        assert_eq!(
            format!("{value:.17}"),
            expected(row),
            "{stream} stream, call {call}"
        );
    }
}

#[test]
fn rand_web_stream_1548_matches_the_web_around_call_4917759() {
    check_window_1548(GenRng::new(SEED_1548), |row| row.1.as_str(), "web");
}

#[test]
fn rand_exact_stream_1548_matches_the_marker_1_stream_around_call_4917759() {
    check_window_1548(GenRng::new_exact(SEED_1548), |row| row.2.as_str(), "exact");
}

/// Both streams agree on every call before 4917759 and first differ exactly there (the 100 calls after
/// it are also drawn, so the split is checked on both sides of the threshold).
#[test]
fn rand_streams_of_seed_1548_agree_before_call_4917759_and_split_at_it() {
    let mut web = GenRng::new(SEED_1548);
    let mut exact = GenRng::new_exact(SEED_1548);
    let mut first_difference = None;
    for call in 1..=DIVERGENT_CALL_1548 + 100 {
        let (a, b) = (web.next_f64(), exact.next_f64());
        if a.to_bits() != b.to_bits() && first_difference.is_none() {
            first_difference = Some(call);
        }
    }
    assert_eq!(first_difference, Some(DIVERGENT_CALL_1548));
    assert_eq!(web.calls(), exact.calls());
}
