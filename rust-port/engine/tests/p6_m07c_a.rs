//! P6.M07C-A - `rivers_c::{path, wrap, perp}` wzgledem wektorow z URUCHOMIONEGO weba (pin
//! `07d2fbd72`). Wektory: `p6_m07c_vectors/web-rivers-c-a.json` (generator w repo:
//! `p6_m07c_vectors/gen_c_a_vectors.mjs`; 3 ziarna x 40 map + mapa 168x120).

use std::collections::{BTreeMap, HashSet};

use civ_engine::domain::map_generator::Terrain;
use civ_engine::domain::mapgen::relief::continent_center_square;
use civ_engine::domain::mapgen::rivers_a::RiverCoord;
use civ_engine::domain::mapgen::rivers_c::path::{
    append_junction_downstream_hex, finalize_main_river_path, mark_river_path,
    path_touches_main_network, river_segment_edge_marks, sync_river_edge_bonus_hexes,
    tributary_touches_ocean_reachable, trim_river_path_rings,
};
use civ_engine::domain::mapgen::rivers_c::perp::{
    local_main_flow_dir_at, main_flow_dir_index, perpendicular_hex_directions,
    pick_perp_dir_toward_land_center,
};
use civ_engine::domain::mapgen::rivers_c::wrap::{
    is_hex_wrap_triplet, is_medium_join_target_hex, river_path_has_branch_hex_wrap,
    river_path_has_join_hex_wrap, trim_medium_branch_hex_wrap, trim_medium_join_hex_wrap,
};
use civ_engine::domain::mapgen::terrain_class::{HexRecord, Nakladka, TerrainHex};
use serde_json::{json, Value};

const WEB: &str = include_str!("p6_m07c_vectors/web-rivers-c-a.json");

fn terrain_of(key: &str) -> Terrain {
    match key {
        "morze" => Terrain::Sea,
        "plytkie_morze" => Terrain::ShallowSea,
        "laka" => Terrain::Grassland,
        "rownina" => Terrain::Plains,
        "pustynia" => Terrain::Desert,
        "wzgorza" => Terrain::Hills,
        "gory" => Terrain::Mountains,
        "polarny" => Terrain::Polar,
        other => panic!("nieznany teren {other}"),
    }
}

fn build_map(list: &[Value]) -> HexRecord {
    let mut rec = HexRecord::new();
    for h in list {
        let mut th = TerrainHex::new(
            h["q"].as_i64().unwrap(),
            h["r"].as_i64().unwrap(),
            terrain_of(h["t"].as_str().unwrap()),
        );
        th.overlay = Nakladka::from_key(h["n"].as_str().unwrap()).expect("nakladka");
        th.has_deposit = h["z"].as_bool().unwrap();
        if let Some(rz) = h["rz"].as_object() {
            th.river_present = rz["obecna"].as_bool().unwrap();
            th.river_edges = rz["krawedzie"]
                .as_array()
                .unwrap()
                .iter()
                .map(|e| e.as_u64().unwrap() as u8)
                .collect();
        }
        rec.insert(h["k"].as_str().unwrap().to_string(), th);
    }
    rec
}

fn snapshot(rec: &HexRecord, list: &[Value]) -> Vec<(String, i64, Vec<i64>)> {
    list.iter()
        .map(|h| {
            let k = h["k"].as_str().unwrap().to_string();
            match rec.get(&k) {
                Some(th) => (
                    k,
                    i64::from(th.river_present),
                    th.river_edges.iter().map(|&e| i64::from(e)).collect(),
                ),
                None => (k, 0, Vec::new()),
            }
        })
        .collect()
}

fn diff_json(before: &[(String, i64, Vec<i64>)], after: &[(String, i64, Vec<i64>)]) -> Value {
    let mut out = Vec::new();
    for (b, a) in before.iter().zip(after.iter()) {
        if b != a {
            out.push(json!([a.0, a.1, a.2]));
        }
    }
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

fn coord_set(v: &Value) -> HashSet<RiverCoord> {
    v.as_array()
        .unwrap()
        .iter()
        .map(|k| {
            let s = k.as_str().unwrap();
            let (q, r) = s.split_once(',').unwrap();
            RiverCoord::new(q.parse().unwrap(), r.parse().unwrap())
        })
        .collect()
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

fn dir(v: &Value) -> (i64, i64) {
    (v[0].as_i64().unwrap(), v[1].as_i64().unwrap())
}

#[test]
fn rivers_c_a_vectors_match_web() {
    let root: Value = serde_json::from_str(WEB).expect("parse");
    let maps: Vec<Vec<Value>> = root["maps"]
        .as_array()
        .unwrap()
        .iter()
        .map(|m| m.as_array().unwrap().clone())
        .collect();
    let big_ocean = key_set(&root["big_ocean"]);
    let mut counts = BTreeMap::<String, usize>::new();
    // Zlicza przypadki "nietrywialne" (dowod, ze wektory ruszaja wynik).
    let mut nontrivial = BTreeMap::<&str, usize>::new();
    for c in root["cases"].as_array().unwrap() {
        let f = c["fn"].as_str().unwrap().to_string();
        *counts.entry(f.clone()).or_default() += 1;
        match f.as_str() {
            "sync" => {
                let list = &maps[c["m"].as_u64().unwrap() as usize];
                let mut rec = build_map(list);
                let before = snapshot(&rec, list);
                sync_river_edge_bonus_hexes(&mut rec, c["passes"].as_u64().unwrap() as usize);
                let got = diff_json(&before, &snapshot(&rec, list));
                assert_eq!(got, c["d"], "sync {c}");
            }
            "mark_path" => {
                let list = &maps[c["m"].as_u64().unwrap() as usize];
                let mut rec = build_map(list);
                let before = snapshot(&rec, list);
                mark_river_path(&mut rec, &pairs(&c["p"]));
                let got = diff_json(&before, &snapshot(&rec, list));
                assert_eq!(got, c["d"], "mark_path");
            }
            "seg_marks" => {
                let rec = build_map(&maps[c["m"].as_u64().unwrap() as usize]);
                let got = river_segment_edge_marks(&rec, pt(&c["a"]), pt(&c["b"]));
                let got_json = Value::Array(got.iter().map(|(k, e)| json!([k, e])).collect());
                assert_eq!(got_json, c["out"], "seg_marks {c}");
            }
            "trim_rings" => {
                let rec = build_map(&maps[c["m"].as_u64().unwrap() as usize]);
                let p = pairs(&c["p"]);
                let got = trim_river_path_rings(&rec, &p);
                assert_eq!(flat_out(&got), c["out"], "trim_rings {c}");
                if got.len() != p.len() {
                    *nontrivial.entry("trim_rings_cut").or_default() += 1;
                }
            }
            "finalize_main" => {
                let mi = c["m"].as_u64().unwrap() as usize;
                let rec = build_map(&maps[mi]);
                let (w, h, oc) = if c["ocean"].as_str() == Some("big") {
                    (
                        c["w"].as_i64().unwrap(),
                        c["h"].as_i64().unwrap(),
                        big_ocean.clone(),
                    )
                } else {
                    (9, 9, key_set(&c["ocean"]))
                };
                let got = finalize_main_river_path(&rec, &pairs(&c["p"]), w, h, &oc);
                let got_json = got.map_or(Value::Null, |g| flat_out(&g));
                assert_eq!(got_json, c["out"], "finalize_main {c}");
                if !c["out"].is_null() {
                    *nontrivial.entry("finalize_some").or_default() += 1;
                }
            }
            "append_junction" => {
                let down = if c["down"].is_null() {
                    None
                } else {
                    Some(pt(&c["down"]))
                };
                let got = append_junction_downstream_hex(&pairs(&c["p"]), down);
                assert_eq!(flat_out(&got), c["out"], "append_junction {c}");
            }
            "trib_touches" => {
                let got =
                    tributary_touches_ocean_reachable(&pairs(&c["p"]), &key_set(&c["reached"]));
                assert_eq!(got, c["out"].as_bool().unwrap(), "trib_touches {c}");
            }
            "touches_main" => {
                let got = path_touches_main_network(&pairs(&c["p"]), &coord_set(&c["main"]));
                assert_eq!(got, c["out"].as_bool().unwrap(), "touches_main {c}");
            }
            "join_target" => {
                let got = is_medium_join_target_hex(
                    c["q"].as_i64().unwrap(),
                    c["r"].as_i64().unwrap(),
                    &coord_set(&c["main"]),
                    &coord_set(&c["net"]),
                );
                assert_eq!(got, c["out"].as_bool().unwrap(), "join_target {c}");
            }
            "triplet" => {
                let got = is_hex_wrap_triplet(pt(&c["a"]), pt(&c["b"]), pt(&c["c"]));
                assert_eq!(got, c["out"].as_bool().unwrap(), "triplet {c}");
            }
            "wrap" => {
                let p = pairs(&c["p"]);
                let (ms, ns) = (coord_set(&c["main"]), coord_set(&c["net"]));
                assert_eq!(
                    river_path_has_join_hex_wrap(&p, &ms, &ns),
                    c["join"].as_bool().unwrap(),
                    "join {c}"
                );
                assert_eq!(
                    river_path_has_branch_hex_wrap(&p, &ms),
                    c["branch"].as_bool().unwrap(),
                    "branch {c}"
                );
                assert_eq!(
                    flat_out(&trim_medium_join_hex_wrap(&p, &ms, &ns)),
                    c["tjoin"],
                    "tjoin {c}"
                );
                assert_eq!(
                    flat_out(&trim_medium_branch_hex_wrap(&p, &ms)),
                    c["tbranch"],
                    "tbranch {c}"
                );
            }
            "flow_idx" => {
                let fd = dir(&c["fd"]);
                assert_eq!(
                    main_flow_dir_index(fd),
                    c["idx"].as_i64().unwrap(),
                    "idx {c}"
                );
                let perp: Vec<Value> = perpendicular_hex_directions(fd)
                    .iter()
                    .map(|d| json!([d.0, d.1]))
                    .collect();
                assert_eq!(Value::Array(perp), c["perp"], "perp {c}");
            }
            "local_flow" => {
                let got =
                    local_main_flow_dir_at(&pairs(&c["p"]), c["idx"].as_u64().unwrap() as usize);
                let got_json = got.map_or(Value::Null, |d| json!([d.0, d.1]));
                assert_eq!(got_json, c["out"], "local_flow {c}");
            }
            "pick_perp" => {
                let rec = build_map(&maps[c["m"].as_u64().unwrap() as usize]);
                let square = c["sq"].as_u64().and_then(|s| {
                    let keys: Vec<String> = rec.keys().cloned().collect();
                    continent_center_square(&rec, &keys, Some(s as f64))
                });
                let centroid = if c["c"].is_null() {
                    None
                } else {
                    Some((c["c"][0].as_f64().unwrap(), c["c"][1].as_f64().unwrap()))
                };
                let dirs: Vec<(i64, i64)> = c["dirs"].as_array().unwrap().iter().map(dir).collect();
                let got = pick_perp_dir_toward_land_center(
                    &dirs,
                    c["q"].as_i64().unwrap(),
                    c["r"].as_i64().unwrap(),
                    square.as_ref(),
                    centroid,
                    c["tog"].as_u64().unwrap() as usize,
                );
                assert_eq!(json!([got.0, got.1]), c["out"], "pick_perp {c}");
            }
            other => panic!("nieznana funkcja {other}"),
        }
    }
    eprintln!("counts {counts:?} nontrivial {nontrivial:?}");
    for (name, min) in [
        ("sync", 1500),
        ("mark_path", 1800),
        ("seg_marks", 2400),
        ("trim_rings", 3600),
        ("finalize_main", 1500),
        ("append_junction", 3600),
        ("wrap", 3600),
        ("triplet", 3000),
        ("pick_perp", 2400),
    ] {
        assert!(counts.get(name).copied().unwrap_or(0) >= min, "{name}");
    }
    assert!(nontrivial.get("trim_rings_cut").copied().unwrap_or(0) > 500);
    assert!(nontrivial.get("finalize_some").copied().unwrap_or(0) > 300);
}
