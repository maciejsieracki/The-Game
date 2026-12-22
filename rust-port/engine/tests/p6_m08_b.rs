//! P6.M08-B - `rivers_e2::topup::top_up_river_grid_coverage` against vectors from the RUN web code (pin `07d2fbd72`,
//! gen-helpers.ts :11935-:12079). Owner topic: R-RUSTPORT-P6-M08-ZLOZA-LAS-FAIRPLAY-Q1 (realisation
//! R-CLAUDE-MAPGEN-M08-B-20261221).
//!
//! Vectors: `p6_m08_b_vectors/web-m08-b.json` (generator in repo: `gen_m08_b_vectors.mjs`; 2 seeds x 3 world types x
//! 40x30 and 64x44 synthetic maps x 3 variants) and `web-m08-b-big.json` (two 168x120 maps). Each case: optional base
//! `generateRivers` (`basePhase`, seed `seed ^ 0x55aa`), then `topUpRiverGridCoverage(hexes, w, h, paths, kinds, rand,
//! tier, 4, maxLen ?? 40, riverParams?)` with `rand` = mulberry32(`seed`); compared: result paths / kinds, the river mark
//! diff `d` against the state before the top-up, the `rand()` call count `rc` and the returned `placed`. Targeted cases
//! (`tg` T1/T4/T5/T6) kill the constant mutations `masses >= 5`, default `maxLen = 40`, the `passPlaced === 0` break and
//! the `pass === 0` medium condition (each selected so that the mutated web code gives a different result).

use std::cell::Cell;
use std::rc::Rc;

use civ_engine::domain::map_generator::Terrain;
use civ_engine::domain::mapgen::params::{resolve_river_map_params, DensityTier, RiverGenPhase};
use civ_engine::domain::mapgen::rivers_a::RiverCoord;
use civ_engine::domain::mapgen::rivers_d::RiverPathKind;
use civ_engine::domain::mapgen::rivers_e2::generate::{generate_rivers, GenerateRiversOpts};
use civ_engine::domain::mapgen::rivers_e2::topup::{top_up_river_grid_coverage, TopUpOpts};
use civ_engine::domain::mapgen::terrain_class::{HexRecord, TerrainHex};
use serde_json::{json, Value};

const WEB: &str = include_str!("p6_m08_b_vectors/web-m08-b.json");
const WEB_BIG: &str = include_str!("p6_m08_b_vectors/web-m08-b-big.json");

fn terrain_of(code: i64) -> Terrain {
    match code {
        0 => Terrain::Sea,
        1 => Terrain::ShallowSea,
        2 => Terrain::Grassland,
        3 => Terrain::Plains,
        4 => Terrain::Desert,
        5 => Terrain::Hills,
        6 => Terrain::Mountains,
        7 => Terrain::Polar,
        other => panic!("unknown terrain code {other}"),
    }
}

fn kind_str(k: RiverPathKind) -> &'static str {
    match k {
        RiverPathKind::Main => "main",
        RiverPathKind::Medium => "medium",
        RiverPathKind::Short => "short",
        RiverPathKind::Tributary => "tributary",
    }
}

fn tier_of(s: &str) -> DensityTier {
    match s {
        "low" => DensityTier::Low,
        "medium" => DensityTier::Medium,
        "high" => DensityTier::High,
        other => panic!("unknown tier {other}"),
    }
}

fn phase_of(s: &str) -> RiverGenPhase {
    match s {
        "main" => RiverGenPhase::Main,
        "main+medium" => RiverGenPhase::MainMedium,
        "all" => RiverGenPhase::All,
        other => panic!("unknown phase {other}"),
    }
}

struct MapDef {
    w: i64,
    h: i64,
    keys: Vec<String>,
    rec: HexRecord,
}

fn build_map(def: &Value) -> MapDef {
    let h: Vec<i64> = def["h_"]
        .as_array()
        .unwrap()
        .iter()
        .map(|x| x.as_i64().unwrap())
        .collect();
    let mut rec = HexRecord::new();
    let mut keys = Vec::new();
    for c in h.chunks(3) {
        let key = format!("{},{}", c[0], c[1]);
        rec.insert(key.clone(), TerrainHex::new(c[0], c[1], terrain_of(c[2])));
        keys.push(key);
    }
    MapDef {
        w: def["w"].as_i64().unwrap(),
        h: def["h"].as_i64().unwrap(),
        keys,
        rec,
    }
}

type Snap = Vec<(i64, Vec<i64>)>;

fn snapshot(keys: &[String], rec: &HexRecord) -> Snap {
    keys.iter()
        .map(|k| {
            let th = rec.get(k).unwrap();
            (
                i64::from(th.river_present),
                th.river_edges.iter().map(|&e| i64::from(e)).collect(),
            )
        })
        .collect()
}

fn pack_diff(before: &Snap, after: &Snap) -> Value {
    let mut out = Vec::new();
    for (i, (b, a)) in before.iter().zip(after.iter()).enumerate() {
        if b != a {
            let code: u64 = if a.1.is_empty() {
                0
            } else {
                a.1.iter()
                    .map(|e| (e + 1).to_string())
                    .collect::<String>()
                    .parse()
                    .unwrap()
            };
            out.push(json!([i, a.0, code]));
        }
    }
    Value::Array(out)
}

fn flat_out(path: &[RiverCoord]) -> Value {
    Value::Array(path.iter().flat_map(|p| [json!(p.q), json!(p.r)]).collect())
}

/// mulberry32 with a call counter.
fn counted(seed: u32) -> (impl FnMut() -> f64, Rc<Cell<usize>>) {
    let n = Rc::new(Cell::new(0usize));
    let n2 = Rc::clone(&n);
    let mut st = seed;
    (
        move || {
            n2.set(n2.get() + 1);
            st = st.wrapping_add(0x6d2b_79f5);
            let mut t = st;
            t = (t ^ (t >> 15)).wrapping_mul(t | 1);
            t ^= t.wrapping_add((t ^ (t >> 7)).wrapping_mul(t | 61));
            f64::from(t ^ (t >> 14)) / 4_294_967_296.0
        },
        n,
    )
}

fn seed_of(c: &Value) -> u32 {
    c["seed"].as_u64().unwrap() as u32
}

fn run_case(maps: &[Value], c: &Value) -> (Value, Value) {
    let mut map = build_map(&maps[c["m"].as_u64().unwrap() as usize]);
    let tier = tier_of(c["tier"].as_str().unwrap());
    let seed = seed_of(c);
    let mut paths = Vec::new();
    let mut kinds = Vec::new();
    if let Some(bp) = c["basePhase"].as_str() {
        let (mut r, _) = counted(seed ^ 0x55aa);
        let res = generate_rivers(
            &mut map.rec,
            map.w,
            map.h,
            &mut r,
            &GenerateRiversOpts {
                rivers_tier: Some(tier),
                phase: Some(phase_of(bp)),
                ..GenerateRiversOpts::default()
            },
        );
        paths = res.paths;
        kinds = res.kinds;
    }
    assert_eq!(
        paths.len() as u64,
        c["nBase"].as_u64().unwrap(),
        "base path count"
    );
    let base = snapshot(&map.keys, &map.rec);
    let river_params = c["paramsMaxLen"].as_i64().map(|ml| {
        let mut p = resolve_river_map_params(tier, map.w, map.h);
        p.max_len = ml;
        p
    });
    let (mut rand, n) = counted(seed);
    let placed = top_up_river_grid_coverage(
        &mut map.rec,
        map.w,
        map.h,
        &mut paths,
        &mut kinds,
        &mut rand,
        &TopUpOpts {
            rivers_tier: Some(tier),
            max_len: c["maxLen"].as_i64(),
            river_params,
        },
    );
    let ours = json!({
        "paths": paths.iter().map(|p| flat_out(p)).collect::<Vec<_>>(),
        "kinds": kinds.iter().map(|k| kind_str(*k)).collect::<Vec<_>>(),
        "d": pack_diff(&base, &snapshot(&map.keys, &map.rec)),
        "rc": n.get(),
        "placed": placed,
    });
    let web = json!({
        "paths": c["paths"], "kinds": c["kinds"], "d": c["d"], "rc": c["rc"], "placed": c["placed"],
    });
    (ours, web)
}

fn check_doc(doc: &Value) -> usize {
    let maps = doc["maps"].as_array().unwrap();
    let cases = doc["cases"].as_array().unwrap();
    for (i, c) in cases.iter().enumerate() {
        let (ours, web) = run_case(maps, c);
        assert!(
            ours == web,
            "case {i} ({} m={} seed={} tier={} base={}): rust != web\nrust: {}\nweb:  {}",
            c["fn"],
            c["m"],
            c["seed"],
            c["tier"],
            c["basePhase"],
            ours,
            web
        );
    }
    cases.len()
}

#[test]
fn p6_m08_b_vector_coverage() {
    let doc: Value = serde_json::from_str(WEB).unwrap();
    assert_eq!(doc["format"], "p6-m08-b-v1");
    assert_eq!(doc["pin"], "07d2fbd72");
    let cases = doc["cases"].as_array().unwrap();
    assert_eq!(cases.len(), 40);
    for tg in ["T1", "T4", "T5", "T6"] {
        assert!(
            cases.iter().any(|c| c["tg"] == tg),
            "missing targeted vector {tg}"
        );
    }
    let placed = cases
        .iter()
        .filter(|c| c["placed"].as_u64().unwrap() > 0)
        .count();
    assert!(placed >= 10, "too few cases that place rivers: {placed}");
    for bp in [
        Value::Null,
        json!("main"),
        json!("main+medium"),
        json!("all"),
    ] {
        assert!(
            cases.iter().any(|c| c["basePhase"] == bp),
            "missing basePhase {bp}"
        );
    }
    for t in ["pangea", "kontynenty", "wyspy"] {
        assert!(doc["maps"]
            .as_array()
            .unwrap()
            .iter()
            .any(|m| m["type"] == t));
    }
}

#[test]
fn p6_m08_b_top_up_matches_web() {
    let doc: Value = serde_json::from_str(WEB).unwrap();
    assert_eq!(check_doc(&doc), 40);
}

#[test]
fn p6_m08_b_big_maps_match_web() {
    let doc: Value = serde_json::from_str(WEB_BIG).unwrap();
    assert_eq!(check_doc(&doc), 2);
}
