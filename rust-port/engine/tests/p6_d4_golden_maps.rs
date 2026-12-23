//! D4 golden maps, 76x52 (Malenki) and the coverage of the whole vector set; 108x74 and 168x120 are in
//! `p6_d4_golden_maps_108x74.rs` and `p6_d4_golden_maps_168x120.rs` (split by size: run time).
//! Method and serialisation: `p6_d4_golden_maps_vectors/golden.rs`.

#[path = "p6_d4_golden_maps_vectors/golden.rs"]
mod golden;

use std::collections::HashSet;

use golden::{cases, check, fnv1a64, text, SEEDS};

const TYPES: [&str; 4] = ["kontynenty", "pangea", "wyspy", "ziemia"];

const WEB_76X52: &str = include_str!("p6_d4_golden_maps_vectors/web-d4-76x52.json");
const WEB_108X74: &str = include_str!("p6_d4_golden_maps_vectors/web-d4-108x74.json");
const WEB_168X120: &str = include_str!("p6_d4_golden_maps_vectors/web-d4-168x120.json");

#[test]
fn p6_d4_vectors_cover_5_seeds_and_every_world_type_per_size() {
    assert_eq!(fnv1a64("foobar"), "85944171f73967e8");
    let mut fulls = HashSet::new();
    for (src, size) in [
        (WEB_76X52, "Malenki"),
        (WEB_108X74, "Mały"),
        (WEB_168X120, "Standardowy"),
    ] {
        let all = cases(src);
        let seeds: Vec<u64> = all.iter().map(|c| c["seed"].as_u64().unwrap()).collect();
        assert_eq!(seeds, SEEDS, "{size}");
        let types: HashSet<&str> = all.iter().map(|c| text(c, "typ")).collect();
        assert_eq!(types, HashSet::from(TYPES), "{size}");
        for c in &all {
            assert_eq!(text(&c["genOpts"], "mapSizeMenuLabel"), size);
            fulls.insert(text(c, "full").to_owned());
        }
    }
    assert_eq!(fulls.len(), 15, "15 distinct maps");
}

#[test]
fn p6_d4_76x52_seed_17() {
    check(WEB_76X52, (76, 52), 0);
}

#[test]
fn p6_d4_76x52_seed_4711() {
    check(WEB_76X52, (76, 52), 1);
}

#[test]
fn p6_d4_76x52_seed_86420() {
    check(WEB_76X52, (76, 52), 2);
}

#[test]
fn p6_d4_76x52_seed_314159() {
    check(WEB_76X52, (76, 52), 3);
}

#[test]
fn p6_d4_76x52_seed_765432() {
    check(WEB_76X52, (76, 52), 4);
}
