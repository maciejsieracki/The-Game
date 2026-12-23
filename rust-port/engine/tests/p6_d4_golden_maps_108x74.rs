//! D4 golden maps, 108x74 (Mały). Method and serialisation: `p6_d4_golden_maps_vectors/golden.rs`.

#[path = "p6_d4_golden_maps_vectors/golden.rs"]
mod golden;

use golden::check;

const WEB: &str = include_str!("p6_d4_golden_maps_vectors/web-d4-108x74.json");

#[test]
fn p6_d4_108x74_seed_17() {
    check(WEB, (108, 74), 0);
}

#[test]
fn p6_d4_108x74_seed_4711() {
    check(WEB, (108, 74), 1);
}

#[test]
fn p6_d4_108x74_seed_86420() {
    check(WEB, (108, 74), 2);
}

#[test]
fn p6_d4_108x74_seed_314159() {
    check(WEB, (108, 74), 3);
}

#[test]
fn p6_d4_108x74_seed_765432() {
    check(WEB, (108, 74), 4);
}
