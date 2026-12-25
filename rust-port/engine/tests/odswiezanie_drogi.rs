//! R-CLAUDE-R3D-D3-ODSWIEZANIE-SUPER-HUGE-20261224: the linear `collect_road_keys` gives the result of
//! the old version.

use std::time::Instant;

use civ_engine::domain::improvements::HexLike;
use civ_engine::domain::roads::{collect_road_keys, hex_has_road};

/// The version before the change (`roads.rs` @ e94f98f97): a linear search for a repeated key, with a copy of
/// `js_array_index`.
fn collect_road_keys_before(entries: &[(String, HexLike)]) -> Vec<String> {
    let js_array_index = |key: &str| -> Option<u32> {
        let value: u32 = key.parse().ok()?;
        (value.to_string() == key && value != u32::MAX).then_some(value)
    };
    let mut slots: Vec<(&str, &HexLike)> = Vec::new();
    for (key, hex) in entries {
        match slots.iter_mut().find(|(existing, _)| existing == key) {
            Some(slot) => slot.1 = hex,
            None => slots.push((key, hex)),
        }
    }
    let mut indexed: Vec<_> = slots
        .iter()
        .filter_map(|(key, hex)| js_array_index(key).map(|index| (index, *key, *hex)))
        .collect();
    indexed.sort_by_key(|(index, _, _)| *index);
    let others = slots
        .iter()
        .filter(|(key, _)| js_array_index(key).is_none())
        .copied();
    indexed
        .into_iter()
        .map(|(_, key, hex)| (key, hex))
        .chain(others)
        .filter(|(_, hex)| hex_has_road(hex))
        .map(|(key, _)| key.to_owned())
        .collect()
}

/// xorshift: repeatable data without a dependency.
struct Rng(u64);

impl Rng {
    fn below(&mut self, n: u64) -> u64 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        self.0 % n
    }
}

fn hex(road: bool) -> HexLike {
    HexLike {
        ulepszenie: None,
        ulepszenia: road.then(|| vec!["farma".to_owned(), "droga".to_owned()]),
        nakladka: None,
        zloze: None,
    }
}

#[test]
fn result_and_order_match_the_old_version_on_random_data() {
    let mut rng = Rng(0x9E37_79B9_7F4A_7C15);
    let edge = [
        "0",
        "00",
        "01",
        "",
        "4294967294",
        "4294967295",
        "4294967296",
        "-1",
        "1.0",
        " 1",
    ];
    let (mut repeated, mut reordered, mut lost_road) = (0, 0, 0);
    for _ in 0..400 {
        let n = rng.below(60);
        let entries: Vec<(String, HexLike)> = (0..n)
            .map(|_| {
                let key = match rng.below(4) {
                    0 => rng.below(20).to_string(),
                    1 => edge[rng.below(edge.len() as u64) as usize].to_owned(),
                    _ => format!("{},{}", rng.below(6), rng.below(6)),
                };
                (key, hex(rng.below(2) == 0))
            })
            .collect();
        let got = collect_road_keys(&entries);
        assert_eq!(got, collect_road_keys_before(&entries), "{entries:?}");
        // The data really contain the cases in question.
        let first = |key: &str| {
            entries
                .iter()
                .position(|(k, _)| k == key)
                .expect("input key")
        };
        let last = |key: &str| {
            entries
                .iter()
                .rposition(|(k, _)| k == key)
                .expect("input key")
        };
        repeated += usize::from(got.iter().any(|key| first(key) != last(key)));
        reordered += usize::from(got.windows(2).any(|pair| first(&pair[0]) > first(&pair[1])));
        lost_road += usize::from(
            entries
                .iter()
                .any(|(key, h)| hex_has_road(h) && !got.contains(key)),
        );
    }
    assert!(repeated > 50 && reordered > 50 && lost_road > 50);
}

/// The yardstick is the old version on the same data, timed in turns with the new one, so the load of the machine
/// affects both. With 20 000 roads it is over a hundred times slower; a quadratic new version would give about 1.
#[test]
fn cost_is_not_quadratic() {
    let entries: Vec<(String, HexLike)> = (0..20_000)
        .map(|i| (format!("{},{}", i % 672, i / 672), hex(true)))
        .collect();
    let time = |collect: fn(&[(String, HexLike)]) -> Vec<String>| {
        let started = Instant::now();
        assert_eq!(collect(&entries).len(), entries.len());
        started.elapsed().as_secs_f64()
    };
    let (mut before, mut now) = (f64::INFINITY, f64::INFINITY);
    for _ in 0..3 {
        now = now.min(time(collect_road_keys));
        before = before.min(time(collect_road_keys_before));
    }
    let gain = before / now;
    eprintln!(
        "20 000 roads: {:.2} ms -> {:.2} ms",
        before * 1e3,
        now * 1e3
    );
    assert!(gain > 8.0, "the old version is only {gain:.1}x slower");
}
