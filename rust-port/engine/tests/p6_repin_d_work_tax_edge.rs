//! REPIN-EKONOMIA-D1, wektory brzegowe (odpowiedz na zarzut R2: w `web-vectors.json` brak -0, 1e300, 2^53).
//!
//! Wektory: `tests/p6_repin_d_work_tax_vectors/web-vectors-edge.json`, generowane URUCHOMIENIEM
//! `gra/src/game/work-tax.ts` z pinu `91dc998a` (node 22.22, `--experimental-strip-types`);
//! generator: `dyspozycje/autobot/runs/R-RUSTPORT-REPIN-EKONOMIA-D-Q1/logs/gen-vectors-edge.mts`.
//!
//! Liczby zapisane jako `{"f": String(x)}` (`-0` jako `"-0"`). Porownanie BIT-W-BIT (`to_bits`),
//! wiec znak zera jest sprawdzany; NaN porownywany jako NaN.

use civ_engine::domain::work_tax::{
    convert_work_pool_to_tax, serialize_pending_work_tax, tax_for_work_amount,
};
use serde_json::Value;
use std::hint::black_box;

const EDGE_VECTORS: &str = include_str!("p6_repin_d_work_tax_vectors/web-vectors-edge.json");

fn edge() -> Value {
    serde_json::from_str(EDGE_VECTORS).expect("edge vectors parse")
}

/// Dekodowanie liczby brzegowej: `{"f": "<String(x)>"}` -> f64 (Rust parsuje tekst JS bez straty).
fn ef(v: &Value) -> f64 {
    let s = v["f"].as_str().expect("tagged number");
    s.parse::<f64>()
        .unwrap_or_else(|_| panic!("unparsable edge number {s}"))
}

fn same(got: f64, exp: f64) -> bool {
    (got.is_nan() && exp.is_nan()) || got.to_bits() == exp.to_bits()
}

#[test]
fn edge_tax_for_work_amount_bitexact() {
    let w = edge();
    let cases = w["tax"].as_array().unwrap();
    assert_eq!(cases.len(), 484);
    for c in cases {
        let got = tax_for_work_amount(ef(&c["w"]), ef(&c["r"]));
        let exp = ef(&c["out"]);
        assert!(
            same(got, exp),
            "w={} r={} got={got:?} exp={exp:?}",
            c["w"],
            c["r"]
        );
    }
}

#[test]
fn edge_convert_work_pool_to_tax_bitexact() {
    let w = edge();
    let cases = w["convert"].as_array().unwrap();
    assert_eq!(cases.len(), 1024);
    for c in cases {
        let got = convert_work_pool_to_tax(
            ef(&c["pool"]),
            ef(&c["req"]),
            ef(&c["rate"]),
            c["enabled"].as_bool().unwrap(),
        );
        let exp = &c["out"];
        assert!(same(got.work_remaining, ef(&exp["workRemaining"])), "{c}");
        assert!(same(got.work_spent, ef(&exp["workSpent"])), "{c}");
        assert!(same(got.tax_gained, ef(&exp["taxGained"])), "{c}");
    }
}

#[test]
fn edge_serialize_pending_work_tax_bitexact() {
    let w = edge();
    let cases = w["serialize"].as_array().unwrap();
    assert_eq!(cases.len(), 22);
    for c in cases {
        let pending: Vec<(f64, f64)> = c["pending"]
            .as_array()
            .unwrap()
            .iter()
            .map(|p| (ef(&p[0]), ef(&p[1])))
            .collect();
        let exp: Vec<(f64, f64)> = c["out"]
            .as_array()
            .unwrap()
            .iter()
            .map(|p| (ef(&p[0]), ef(&p[1])))
            .collect();
        let got = serialize_pending_work_tax(&pending);
        assert_eq!(got.len(), exp.len(), "{c}");
        for (g, e) in got.iter().zip(exp.iter()) {
            assert!(same(g.0, e.0) && same(g.1, e.1), "{c}");
        }
    }
}

/// `Math.max(0, -0)` is `+0` in JS, while the zero sign of `f64::max` depends on the compiler.
/// Collects every mismatch, so a failure lists all affected inputs instead of only the first one.
#[test]
fn negative_zero_inputs_give_positive_zero() {
    let positive_zero = 0.0_f64.to_bits();
    let mut bad: Vec<String> = Vec::new();
    // `black_box` keeps the inputs opaque, so the runtime code path is tested, not constant folding.
    let mut check = |label: String, got: f64| {
        if got.to_bits() != positive_zero {
            bad.push(format!("{label} -> {got:?}"));
        }
    };
    let others = [-0.0_f64, 0.0, 0.5, 1.0, 7.0, 1e300, -0.5, -1e300];
    for other in others {
        for (work, rate) in [(-0.0_f64, other), (other, -0.0_f64)] {
            let got = tax_for_work_amount(black_box(work), black_box(rate));
            check(format!("tax({work:?}, {rate:?})"), got);
        }
        for enabled in [true, false] {
            // Empty pool: nothing can remain, be spent or be gained.
            let c = convert_work_pool_to_tax(
                black_box(-0.0),
                black_box(other),
                black_box(1.0),
                black_box(enabled),
            );
            let label = format!("convert(-0.0, {other:?}, 1.0, {enabled})");
            check(format!("{label}.work_remaining"), c.work_remaining);
            check(format!("{label}.work_spent"), c.work_spent);
            check(format!("{label}.tax_gained"), c.tax_gained);
            // Non-empty pool with a `-0.0` request or rate: nothing is spent or gained.
            for (request, rate) in [(-0.0_f64, 1.0_f64), (5.0, -0.0)] {
                let c = convert_work_pool_to_tax(
                    black_box(other),
                    black_box(request),
                    black_box(rate),
                    black_box(enabled),
                );
                let label = format!("convert({other:?}, {request:?}, {rate:?}, {enabled})");
                check(format!("{label}.work_spent"), c.work_spent);
                check(format!("{label}.tax_gained"), c.tax_gained);
            }
        }
    }
    assert!(bad.is_empty(), "{} mismatches: {bad:#?}", bad.len());
}
