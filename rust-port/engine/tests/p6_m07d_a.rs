//! P6.M07D-A - `rivers_d::{prune, checks}` + pokrycie komorek (`rivers_d.rs`) wzgledem wektorow
//! z URUCHOMIONEGO weba (pin `07d2fbd72`). Wektory: `p6_m07d_vectors/web-rivers-d-a.json`
//! (generator w repo: `p6_m07d_vectors/gen_d_a_vectors.mjs`; 3 ziarna x 40 map 9x9 + mapa 168x120).
//! Format jak w `p6_m07c_b`: `maps[m] = {h: [q,r,kodTerenu,...], rz: [[indeks, obecna, kodKrawedzi]]}`,
//! `scenes[i]` = mapa + zaznaczone sciezki (`mk` = diff rzek wzgledem mapy), `cases[]` z polem `fn`.
//! Funkcje mutujace `hexes` porownywane takze po diffie rzek (`d`), a `pruneInvalidMediumRiverPaths`
//! po wejsciowej tablicy sciezek mutowanej w miejscu (`mut`). Kod krawedzi = cyfry (krawedz+1).

use std::collections::{BTreeMap, HashSet};

use civ_engine::domain::map_generator::Terrain;
use civ_engine::domain::mapgen::landsea::ocean_connected_water_keys;
use civ_engine::domain::mapgen::params::DensityTier;
use civ_engine::domain::mapgen::rivers_a::RiverCoord;
use civ_engine::domain::mapgen::rivers_d::checks::{
    check_no_river_rings, check_river_edge_continuity, check_tributary_junctions,
    count_river_outlets_to_sea, median_river_path_length, river_edge_marked_both,
    verify_river_network_connectivity, CheckResult,
};
use civ_engine::domain::mapgen::rivers_d::prune::{
    ensure_river_outlets, path_reaches_real_sea, prune_invalid_medium_river_paths,
    prune_invalid_short_river_paths, prune_orphan_river_paths, prune_rivers_not_reaching_real_sea,
    PrunedRivers,
};
use civ_engine::domain::mapgen::rivers_d::{
    cell_has_river_hex, is_sparse_main_coverage_cell, land_hexes_by_coverage_cell,
    river_coverage_cell_size, river_tributary_cell_size, RiverPathKind, MAIN_RIVER_GRID_STRIDE,
    SHORT_RIVER_MAX_DIST_FROM_MEDIUM,
};
use civ_engine::domain::mapgen::terrain_class::{HexRecord, TerrainHex};
use serde_json::{json, Value};

const WEB: &str = include_str!("p6_m07d_vectors/web-rivers-d-a.json");

type Snap = Vec<(String, i64, Vec<i64>)>;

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
        other => panic!("nieznany kod terenu {other}"),
    }
}

fn kind_of(s: &str) -> RiverPathKind {
    match s {
        "main" => RiverPathKind::Main,
        "medium" => RiverPathKind::Medium,
        "short" => RiverPathKind::Short,
        "tributary" => RiverPathKind::Tributary,
        other => panic!("nieznany rodzaj {other}"),
    }
}

fn decode_edges(code: u64) -> Vec<u8> {
    if code == 0 {
        return Vec::new();
    }
    code.to_string()
        .bytes()
        .map(|b| b - b'1')
        .collect::<Vec<u8>>()
}

struct MapDef {
    keys: Vec<String>,
    rec: HexRecord,
}

fn build_map(def: &Value) -> MapDef {
    let h: Vec<i64> = def["h"]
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
    for rz in def["rz"].as_array().unwrap() {
        let idx = rz[0].as_u64().unwrap() as usize;
        let th = rec.get_mut(&keys[idx]).unwrap();
        th.river_present = rz[1].as_i64().unwrap() != 0;
        th.river_edges = rz[2]
            .as_array()
            .unwrap()
            .iter()
            .map(|e| e.as_u64().unwrap() as u8)
            .collect();
    }
    MapDef { keys, rec }
}

fn apply_diff(def: &mut MapDef, d: &Value) {
    for e in d.as_array().unwrap() {
        let key = def.keys[e[0].as_u64().unwrap() as usize].clone();
        let th = def.rec.get_mut(&key).unwrap();
        th.river_present = e[1].as_i64().unwrap() != 0;
        th.river_edges = decode_edges(e[2].as_u64().unwrap());
    }
}

fn snapshot(def: &MapDef) -> Snap {
    def.keys
        .iter()
        .map(|k| {
            let th = def.rec.get(k).unwrap();
            (
                k.clone(),
                i64::from(th.river_present),
                th.river_edges.iter().map(|&e| i64::from(e)).collect(),
            )
        })
        .collect()
}

/// Diff w tej samej postaci co wektory (`packDiff`): [indeks, obecna, kodKrawedzi].
fn pack_diff(def: &MapDef, before: &Snap, after: &Snap) -> Value {
    let mut out = Vec::new();
    for (i, (b, a)) in before.iter().zip(after.iter()).enumerate() {
        if b != a {
            let code: u64 = if a.2.is_empty() {
                0
            } else {
                a.2.iter()
                    .map(|e| (e + 1).to_string())
                    .collect::<String>()
                    .parse()
                    .unwrap()
            };
            out.push(json!([i, a.1, code]));
        }
    }
    let _ = def;
    Value::Array(out)
}

fn pairs(v: &Value) -> Vec<RiverCoord> {
    let flat: Vec<i64> = v
        .as_array()
        .expect("lista")
        .iter()
        .map(|x| x.as_i64().unwrap())
        .collect();
    assert_eq!(flat.len() % 2, 0);
    flat.chunks(2)
        .map(|c| RiverCoord::new(c[0], c[1]))
        .collect()
}

fn flat_out(path: &[RiverCoord]) -> Value {
    Value::Array(path.iter().flat_map(|p| [json!(p.q), json!(p.r)]).collect())
}

fn key_set(v: &Value) -> HashSet<String> {
    v.as_array()
        .unwrap()
        .iter()
        .map(|k| k.as_str().unwrap().to_string())
        .collect()
}

fn pt(v: &Value) -> RiverCoord {
    RiverCoord::new(v[0].as_i64().unwrap(), v[1].as_i64().unwrap())
}

struct Scene {
    def: MapDef,
    m: usize,
    paths: Vec<Vec<RiverCoord>>,
    kinds: Vec<RiverPathKind>,
}

fn kind_str(k: RiverPathKind) -> &'static str {
    match k {
        RiverPathKind::Main => "main",
        RiverPathKind::Medium => "medium",
        RiverPathKind::Short => "short",
        RiverPathKind::Tributary => "tributary",
    }
}

fn out_json(res: &PrunedRivers) -> Value {
    json!({
        "p": res.0.iter().map(|p| flat_out(p)).collect::<Vec<_>>(),
        "k": res.1.iter().map(|k| kind_str(*k)).collect::<Vec<_>>(),
    })
}

fn check_json(c: &CheckResult) -> Value {
    json!({
        "ok": c.ok,
        "violations": c.violations,
        "firstFail": c.first_fail.clone().map_or(Value::Null, Value::from),
    })
}

fn tier_of(s: &str) -> DensityTier {
    match s {
        "low" => DensityTier::Low,
        "medium" => DensityTier::Medium,
        "high" => DensityTier::High,
        other => panic!("nieznany tier {other}"),
    }
}

fn cells_json(cells: &[(String, Vec<(i64, i64)>)]) -> Value {
    Value::Array(
        cells
            .iter()
            .map(|(k, land)| {
                json!([
                    k,
                    land.iter().map(|&(q, r)| json!([q, r])).collect::<Vec<_>>()
                ])
            })
            .collect(),
    )
}

#[test]
fn rivers_d_a_vectors_match_web() {
    let root: Value = serde_json::from_str(WEB).expect("parse");
    let rect_w = root["rect"]["w"].as_i64().unwrap();
    let rect_h = root["rect"]["h"].as_i64().unwrap();
    let big_idx = root["big"]["index"].as_u64().unwrap() as usize;
    let big_w = root["big"]["w"].as_i64().unwrap();
    let big_h = root["big"]["h"].as_i64().unwrap();
    let map_defs: &Vec<Value> = root["maps"].as_array().unwrap();
    let scenes_json: &Vec<Value> = root["scenes"].as_array().unwrap();
    let dims = |m: usize| {
        if m == big_idx {
            (big_w, big_h)
        } else {
            (rect_w, rect_h)
        }
    };
    let make_scene = |si: usize| -> Scene {
        let sj = &scenes_json[si];
        let m = sj["m"].as_u64().unwrap() as usize;
        let mut def = build_map(&map_defs[m]);
        apply_diff(&mut def, &sj["mk"]);
        Scene {
            def,
            m,
            paths: sj["paths"].as_array().unwrap().iter().map(pairs).collect(),
            kinds: sj["kinds"]
                .as_array()
                .unwrap()
                .iter()
                .map(|k| kind_of(k.as_str().unwrap()))
                .collect(),
        }
    };
    let ocean_of = |sc: &Scene, v: &Value| -> HashSet<String> {
        if v.is_string() {
            let (w, h) = dims(sc.m);
            ocean_connected_water_keys(&sc.def.rec, w, h)
        } else {
            key_set(v)
        }
    };
    let mut counts = BTreeMap::<String, usize>::new();
    let mut nontrivial = BTreeMap::<&str, usize>::new();
    let mut bump = |k: &'static str| *nontrivial.entry(k).or_default() += 1;

    for c in root["cases"].as_array().unwrap() {
        let f = c["fn"].as_str().unwrap().to_string();
        *counts.entry(f.clone()).or_default() += 1;
        match f.as_str() {
            "orphan" | "not_reach" | "ensure" | "short" | "medium" => {
                let mut sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let (w, h) = dims(sc.m);
                let before = snapshot(&sc.def);
                let in_n = sc.paths.len();
                let (res, mutated) = match f.as_str() {
                    "orphan" => (
                        prune_orphan_river_paths(&mut sc.def.rec, &sc.paths, &sc.kinds, w, h),
                        None,
                    ),
                    "not_reach" => (
                        prune_rivers_not_reaching_real_sea(
                            &mut sc.def.rec,
                            &sc.paths,
                            &sc.kinds,
                            w,
                            h,
                        ),
                        None,
                    ),
                    "ensure" => (
                        ensure_river_outlets(&mut sc.def.rec, &sc.paths, &sc.kinds, w, h),
                        None,
                    ),
                    "short" => {
                        let oc = ocean_of(&sc, &c["ocean"]);
                        (
                            prune_invalid_short_river_paths(
                                &mut sc.def.rec,
                                &sc.paths,
                                &sc.kinds,
                                w,
                                h,
                                &oc,
                            ),
                            None,
                        )
                    }
                    _ => {
                        let oc = if c["ocean"].is_null() {
                            None
                        } else {
                            Some(ocean_of(&sc, &c["ocean"]))
                        };
                        let mut paths = sc.paths.clone();
                        let res = prune_invalid_medium_river_paths(
                            &mut sc.def.rec,
                            &mut paths,
                            &sc.kinds,
                            w,
                            h,
                            oc.as_ref(),
                        );
                        (res, Some(paths))
                    }
                };
                assert_eq!(out_json(&res), c["out"], "{f} out {c}");
                let after = snapshot(&sc.def);
                assert_eq!(pack_diff(&sc.def, &before, &after), c["d"], "{f} diff {c}");
                if let Some(paths) = mutated {
                    assert_eq!(
                        Value::Array(paths.iter().map(|p| flat_out(p)).collect()),
                        c["mut"],
                        "{f} mut {c}"
                    );
                    if paths.iter().zip(&sc.paths).any(|(a, b)| a.len() != b.len()) {
                        bump("medium_trimmed");
                    }
                    let kept = res
                        .1
                        .iter()
                        .filter(|k| **k == RiverPathKind::Medium)
                        .count();
                    if kept > 0 {
                        bump("medium_kept_case");
                    }
                    if res.0.len() < in_n {
                        bump("medium_dropped_case");
                    }
                }
                if res.0.len() < in_n {
                    match f.as_str() {
                        "orphan" => bump("orphan_dropped"),
                        "not_reach" => bump("not_reach_dropped"),
                        "ensure" => bump("ensure_dropped"),
                        "short" => bump("short_dropped"),
                        _ => {}
                    }
                } else if f == "short" && sc.kinds.contains(&RiverPathKind::Short) {
                    bump("short_none_dropped");
                }
            }
            "reach_sea" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let (w, h) = dims(sc.m);
                let path = pairs(&c["p"]);
                let goal = if c["ocean"].is_null() {
                    None
                } else {
                    Some(ocean_of(&sc, &c["ocean"]))
                };
                let d = if c["dims"].as_bool().unwrap() {
                    Some((w, h))
                } else {
                    None
                };
                let got = path_reaches_real_sea(&sc.def.rec, &path, d, goal.as_ref());
                assert_eq!(json!(got), c["out"], "reach_sea {c}");
                bump(if got {
                    "reach_sea_true"
                } else {
                    "reach_sea_false"
                });
            }
            "checks" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let (w, h) = dims(sc.m);
                let rec = &sc.def.rec;
                let ec = check_river_edge_continuity(&sc.paths, rec);
                assert_eq!(check_json(&ec), c["ec"], "ec {c}");
                let d = if c["dims"].as_bool().unwrap() {
                    Some((w, h))
                } else {
                    None
                };
                let tj = check_tributary_junctions(&sc.paths, &sc.kinds, rec, d);
                assert_eq!(check_json(&tj), c["tj"], "tj {c}");
                let nr = check_no_river_rings(rec, &sc.paths);
                assert_eq!(check_json(&nr), c["nr"], "nr {c}");
                let oc = count_river_outlets_to_sea(rec, &sc.paths, &sc.kinds, w, h);
                assert_eq!(json!(oc), c["oc"], "oc {c}");
                let vc = verify_river_network_connectivity(rec, &sc.paths, &sc.kinds, w, h);
                assert_eq!(
                    json!({
                        "connected": vc.connected,
                        "orphanCount": vc.orphan_count,
                        "riverHexCount": vc.river_hex_count,
                    }),
                    c["vc"],
                    "vc {c}"
                );
                let med = [
                    median_river_path_length(&sc.paths, None, false),
                    median_river_path_length(&sc.paths, Some(&sc.kinds), false),
                    median_river_path_length(&sc.paths, Some(&sc.kinds), true),
                    median_river_path_length(&sc.paths, None, true),
                ];
                let want: Vec<f64> = c["med"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .map(|v| v.as_f64().unwrap())
                    .collect();
                assert_eq!(med.to_vec(), want, "med {c}");
                bump(if ec.ok { "ec_ok" } else { "ec_fail" });
                bump(if tj.ok { "tj_ok" } else { "tj_fail" });
                bump(if nr.ok { "nr_ok" } else { "nr_fail" });
                bump(if vc.connected { "vc_conn" } else { "vc_disc" });
            }
            "edge_both" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let got = river_edge_marked_both(&sc.def.rec, pt(&c["a"]), pt(&c["b"]));
                assert_eq!(json!(got), c["out"], "edge_both {c}");
                if got {
                    bump("edge_both_true");
                }
            }
            "cells" => {
                let keys: Vec<String> = c["keys"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .map(|k| k.as_str().unwrap().to_string())
                    .collect();
                let got = land_hexes_by_coverage_cell(&keys, c["cs"].as_i64().unwrap());
                assert_eq!(cells_json(&got), c["out"], "cells {c}");
                bump("cells");
            }
            "sparse" => {
                let land: Vec<(i64, i64)> = c["land"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .map(|v| (v[0].as_i64().unwrap(), v[1].as_i64().unwrap()))
                    .collect();
                let got = is_sparse_main_coverage_cell(
                    &land,
                    c["cs"].as_i64().unwrap(),
                    c["stride"].as_i64().unwrap(),
                );
                assert_eq!(json!(got), c["out"], "sparse {c}");
                bump(if got { "sparse_true" } else { "sparse_false" });
            }
            "cell_has" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let land: Vec<(i64, i64)> = c["land"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .map(|v| (v[0].as_i64().unwrap(), v[1].as_i64().unwrap()))
                    .collect();
                let got = cell_has_river_hex(&land, &sc.def.rec);
                assert_eq!(json!(got), c["out"], "cell_has {c}");
                bump(if got {
                    "cell_has_true"
                } else {
                    "cell_has_false"
                });
            }
            "cell_size" => {
                let tier = tier_of(c["tier"].as_str().unwrap());
                let d = if c["dims"].is_null() {
                    None
                } else {
                    Some((
                        c["dims"][0].as_i64().unwrap(),
                        c["dims"][1].as_i64().unwrap(),
                    ))
                };
                assert_eq!(
                    json!(river_coverage_cell_size(tier, d)),
                    c["cov"],
                    "cov {c}"
                );
                assert_eq!(
                    json!(river_tributary_cell_size(tier, d)),
                    c["trib"],
                    "trib {c}"
                );
            }
            "consts" => {
                assert_eq!(json!(SHORT_RIVER_MAX_DIST_FROM_MEDIUM), c["short"]);
                assert_eq!(json!(MAIN_RIVER_GRID_STRIDE), c["stride"]);
            }
            other => panic!("nieznana funkcja {other}"),
        }
    }

    eprintln!("counts: {counts:?}\nnontrivial: {nontrivial:?}");
    let total: usize = counts.values().sum();
    assert!(total >= 8000, "za malo przypadkow: {total}");
    let min = |k: &str, n: usize| {
        let v = nontrivial.get(k).copied().unwrap_or(0);
        assert!(v >= n, "nietrywialnosc {k}: {v} < {n}");
    };
    min("orphan_dropped", 100);
    min("not_reach_dropped", 50);
    min("ensure_dropped", 100);
    min("short_dropped", 100);
    min("short_none_dropped", 50);
    min("medium_kept_case", 200);
    min("medium_dropped_case", 200);
    min("medium_trimmed", 100);
    min("reach_sea_true", 50);
    min("reach_sea_false", 30);
    min("ec_ok", 50);
    min("ec_fail", 30);
    min("tj_ok", 50);
    min("tj_fail", 20);
    min("nr_ok", 20);
    min("nr_fail", 20);
    min("vc_conn", 20);
    min("vc_disc", 20);
    min("edge_both_true", 20);
    min("cells", 100);
    min("sparse_true", 50);
    min("sparse_false", 50);
    min("cell_has_true", 30);
    min("cell_has_false", 30);
    let _ = Terrain::Sea;
}
