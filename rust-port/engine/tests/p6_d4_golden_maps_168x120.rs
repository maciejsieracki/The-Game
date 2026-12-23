//! D4 golden maps, 168x120 (Standardowy). Method and serialisation: `p6_d4_golden_maps_vectors/golden.rs`.

#[path = "p6_d4_golden_maps_vectors/golden.rs"]
mod golden;

use golden::check;

const WEB: &str = include_str!("p6_d4_golden_maps_vectors/web-d4-168x120.json");

#[test]
fn p6_d4_168x120_seed_17() {
    check(WEB, (168, 120), 0);
}

#[test]
fn p6_d4_168x120_seed_4711() {
    check(WEB, (168, 120), 1);
}

#[test]
fn p6_d4_168x120_seed_86420() {
    check(WEB, (168, 120), 2);
}

#[test]
fn p6_d4_168x120_seed_314159() {
    check(WEB, (168, 120), 3);
}

#[test]
fn p6_d4_168x120_seed_765432() {
    check(WEB, (168, 120), 4);
}
