//! P6.M07D-B - `rivers_d::{grid, coast_gap}` wzgledem wektorow z URUCHOMIONEGO weba (pin `07d2fbd72`).
//! Wektory: `p6_m07d_vectors/web-rivers-d-b.json` (generator w repo: `gen_d_b_vectors.mjs`; 3 ziarna:
//! mapy 9x9 + 6 "kontynentow" 30x22 na ziarno, dodatkowo mapy 168x120 i 76x52).
//! Format: `maps[m] = {w, h, h_: [q,r,kodTerenu,...], rz: [[indeks, obecna, krawedzie]]}`, `scenes[i]` = mapa +
//! diff rzek (`mk`) + sciezki/rodzaje, `cases[]` z polem `fn`. Klucze "q,r" w wynikach to indeksy na liscie
//! heksow mapy (liczba) albo tekst (klucze spoza mapy); `mass = null` = caly lad w kolejnosci mapy.
//! `rand()` = mulberry32 z ziarna przypadku; licznik wywolan (`rc`) musi sie zgadzac z webem.

use std::cell::Cell;
use std::collections::{HashMap, HashSet};
use std::rc::Rc;

use civ_engine::domain::map_generator::Terrain;
use civ_engine::domain::mapgen::landsea::ocean_connected_water_keys;
use civ_engine::domain::mapgen::relief::{compute_land_mass_centroid, continent_center_square};
use civ_engine::domain::mapgen::rivers_a::grow::RiverHexSpatialIndex;
use civ_engine::domain::mapgen::rivers_a::{
    build_open_ocean_distance_field, build_sea_distance_field, RiverCoord,
};
use civ_engine::domain::mapgen::rivers_d::coast_gap::{
    build_coastal_adjacency, coastal_mouth_distances, collect_mass_coastal_land_keys,
    collect_mass_ocean_coastal_land_keys, covered_coastal_keys_from_main_rivers,
    farthest_uncovered_coastal_hexes, largest_coastal_component, river_trace_budget_for_sea_dist,
    top_up_main_river_coast_mouth_gaps, top_up_main_river_coast_mouth_gaps_once,
    worst_coastal_mouth_gap, worst_main_river_coast_mouth_gap_on_mass, OrderedKeySet,
};
use civ_engine::domain::mapgen::rivers_d::grid::{
    build_grid_route_candidates, cell_has_river_source_in_cell, is_path_too_close_to_river_hexes,
    path_has_valid_river_outlet, pick_geographic_longest_route, pick_phase2_route,
    rank_network_junction_candidates, GridPlaceMode, GridRouteCandidate, GridRouteKind,
    GridSeaBufferOpts, GridSourcePlaceCtx, GridTraceBase,
};
use civ_engine::domain::mapgen::rivers_d::RiverPathKind;
use civ_engine::domain::mapgen::terrain_class::{HexRecord, TerrainHex};
use serde_json::{json, Value};

const WEB: &str = include_str!("p6_m07d_vectors/web-rivers-d-b.json");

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
    code.to_string().bytes().map(|b| b - b'1').collect()
}

struct MapDef {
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

fn pack_diff(before: &Snap, after: &Snap) -> Value {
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

fn kind_str(k: RiverPathKind) -> &'static str {
    match k {
        RiverPathKind::Main => "main",
        RiverPathKind::Medium => "medium",
        RiverPathKind::Short => "short",
        RiverPathKind::Tributary => "tributary",
    }
}

/// Klucz zakodowany w wektorach: indeks na liscie heksow mapy albo tekst.
fn dk(keys: &[String], v: &Value) -> String {
    match v.as_u64() {
        Some(i) => keys[i as usize].clone(),
        None => v.as_str().unwrap().to_string(),
    }
}

fn dks(keys: &[String], v: &Value) -> Vec<String> {
    v.as_array().unwrap().iter().map(|x| dk(keys, x)).collect()
}

/// mulberry32 z licznikiem wywolan.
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

struct Scene {
    def: MapDef,
    m: usize,
    paths: Vec<Vec<RiverCoord>>,
    kinds: Vec<RiverPathKind>,
}

fn default_land(def: &MapDef) -> Vec<String> {
    def.keys
        .iter()
        .filter(|k| !def.rec.get(k).unwrap().terrain.is_water())
        .cloned()
        .collect()
}

fn mass_of(def: &MapDef, v: &Value) -> Vec<String> {
    if v.is_null() {
        default_land(def)
    } else {
        dks(&def.keys, v)
    }
}

fn sorted_entries_str(m: &HashMap<String, Vec<String>>) -> Vec<(String, Vec<String>)> {
    let mut v: Vec<_> = m.iter().map(|(k, x)| (k.clone(), x.clone())).collect();
    v.sort();
    v
}

fn exp_adj(keys: &[String], v: &Value) -> Vec<(String, Vec<String>)> {
    v.as_array()
        .unwrap()
        .iter()
        .map(|e| (dk(keys, &e[0]), dks(keys, &e[1])))
        .collect()
}

fn exp_mouth(keys: &[String], v: &Value) -> Vec<(String, i64)> {
    v.as_array()
        .unwrap()
        .iter()
        .map(|e| (dk(keys, &e[0]), e[1].as_i64().unwrap()))
        .collect()
}

fn got_mouth(m: &HashMap<String, i64>) -> Vec<(String, i64)> {
    let mut v: Vec<_> = m.iter().map(|(k, d)| (k.clone(), *d)).collect();
    v.sort();
    v
}

fn sorted_set(s: &HashSet<String>) -> Vec<String> {
    let mut v: Vec<String> = s.iter().cloned().collect();
    v.sort();
    v
}

#[test]
fn rivers_d_b_vectors_match_web() {
    let root: Value = serde_json::from_str(WEB).expect("parse");
    let map_defs: &Vec<Value> = root["maps"].as_array().unwrap();
    let scenes_json: &Vec<Value> = root["scenes"].as_array().unwrap();
    let dims = |m: usize| {
        (
            map_defs[m]["w"].as_i64().unwrap(),
            map_defs[m]["h"].as_i64().unwrap(),
        )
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

    let mut nontrivial: std::collections::BTreeMap<&'static str, usize> = Default::default();
    let mut bump = |k: &'static str| *nontrivial.entry(k).or_default() += 1;
    let mut counts: std::collections::BTreeMap<String, usize> = Default::default();

    for c in root["cases"].as_array().unwrap() {
        let f = c["fn"].as_str().unwrap().to_string();
        *counts.entry(f.clone()).or_default() += 1;
        match f.as_str() {
            "rank" => {
                let m = c["m"].as_u64().unwrap() as usize;
                let def = build_map(&map_defs[m]);
                let mut sea = build_sea_distance_field(&def.rec);
                for k in dks(&def.keys, &c["drop"]) {
                    sea.remove(&k);
                }
                let keys: HashSet<String> = dks(&def.keys, &c["keys"]).into_iter().collect();
                let (mut rand, n) = counted(c["seed"].as_u64().unwrap() as u32);
                let s = c["s"].as_array().unwrap();
                let cap = c["cap"].as_u64().map_or(16, |v| v as usize);
                let out = rank_network_junction_candidates(
                    s[0].as_i64().unwrap(),
                    s[1].as_i64().unwrap(),
                    &keys,
                    &sea,
                    c["maxLen"].as_u64().unwrap() as usize,
                    &mut rand,
                    cap,
                );
                let exp = c["out"].as_array().unwrap();
                assert_eq!(out.len(), exp.len(), "rank: liczba kandydatow");
                for (g, e) in out.iter().zip(exp) {
                    assert_eq!(
                        (g.q, g.r, g.dist),
                        (
                            e[0].as_i64().unwrap(),
                            e[1].as_i64().unwrap(),
                            e[2].as_i64().unwrap()
                        )
                    );
                    let ws: f64 = e[3].as_str().unwrap().parse().unwrap();
                    assert_eq!(
                        g.score.to_bits(),
                        ws.to_bits(),
                        "rank: score {} vs {}",
                        g.score,
                        ws
                    );
                }
                assert_eq!(n.get() as u64, c["rc"].as_u64().unwrap(), "rank: rand()");
                if !out.is_empty() {
                    bump("rank_nonempty");
                }
            }
            "too_close" => {
                let path = pairs(&c["path"]);
                let keys: HashSet<String> = c["keys"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .map(|k| k.as_str().unwrap().to_string())
                    .collect();
                let idx = match c["mode"].as_u64().unwrap() {
                    1 => Some(RiverHexSpatialIndex::from_keys(
                        keys.iter().map(String::as_str),
                    )),
                    2 => Some(RiverHexSpatialIndex::default()),
                    _ => None,
                };
                let got = is_path_too_close_to_river_hexes(
                    &path,
                    &keys,
                    c["minSep"].as_i64().unwrap(),
                    idx.as_ref(),
                );
                assert_eq!(got, c["out"].as_bool().unwrap(), "too_close");
                bump(if got {
                    "too_close_true"
                } else {
                    "too_close_false"
                });
            }
            "cell_src" => {
                let cell: Vec<(i64, i64)> = c["cell"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .map(|p| (p[0].as_i64().unwrap(), p[1].as_i64().unwrap()))
                    .collect();
                let paths: Vec<Vec<RiverCoord>> =
                    c["paths"].as_array().unwrap().iter().map(pairs).collect();
                let got = cell_has_river_source_in_cell(&cell, &paths);
                assert_eq!(got, c["out"].as_bool().unwrap(), "cell_src");
                bump(if got {
                    "cell_src_true"
                } else {
                    "cell_src_false"
                });
            }
            "outlet" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let (w, h) = dims(sc.m);
                let path = pairs(&c["p"]);
                let got =
                    path_has_valid_river_outlet(&sc.def.rec, &path, &sc.paths, &sc.kinds, w, h);
                assert_eq!(got, c["out"].as_bool().unwrap(), "outlet");
                bump(if got { "outlet_true" } else { "outlet_false" });
            }
            "pick_routes" => {
                let cands: Vec<GridRouteCandidate> = c["cands"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .map(|e| GridRouteCandidate {
                        path: pairs(&e[0]),
                        kind: match e[1].as_str().unwrap() {
                            "main" => GridRouteKind::Main,
                            _ => GridRouteKind::Tributary,
                        },
                        len: e[2].as_u64().unwrap() as usize,
                    })
                    .collect();
                let idx_of = |r: Option<&GridRouteCandidate>| -> i64 {
                    r.map_or(-1, |x| {
                        cands.iter().position(|y| std::ptr::eq(x, y)).unwrap() as i64
                    })
                };
                let p2 = idx_of(pick_phase2_route(&cands));
                assert_eq!(p2, c["p2"].as_i64().unwrap(), "pickPhase2Route");
                let sd = c["sd"].as_f64().unwrap();
                let nd = match c["nd"].as_str() {
                    Some("inf") => f64::INFINITY,
                    _ => c["nd"].as_f64().unwrap(),
                };
                let geo = idx_of(pick_geographic_longest_route(&cands, sd, nd));
                assert_eq!(
                    geo,
                    c["geo"].as_i64().unwrap(),
                    "pickGeographicLongestRoute"
                );
                if p2 >= 0 {
                    bump("pick_p2_some");
                }
            }
            "cands" | "topup" | "topup_once" => {
                let mut sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let (w, h) = dims(sc.m);
                let o = &c["o"];
                let mass_keys: Vec<String> = match &c["mass"] {
                    Value::Array(_) => dks(&sc.def.keys, &c["mass"]),
                    _ => default_land(&sc.def),
                };
                let sea = build_sea_distance_field(&sc.def.rec);
                let ocean = ocean_connected_water_keys(&sc.def.rec, w, h);
                let open = build_open_ocean_distance_field(&sc.def.rec, w, h, Some(&ocean));
                let centroid = if o["centroid"].as_bool().unwrap() {
                    compute_land_mass_centroid(&sc.def.rec, &mass_keys)
                } else {
                    None
                };
                let square = o["square"]
                    .as_u64()
                    .and_then(|s| continent_center_square(&sc.def.rec, &mass_keys, Some(s as f64)));
                let (mut rand, n) = counted(o["seed"].as_u64().unwrap() as u32);
                let mut used: HashSet<String> = HashSet::new();
                let mut paths = sc.paths.clone();
                let mut kinds = sc.kinds.clone();
                let before = snapshot(&sc.def);
                let relief = o["relief"].as_bool();
                let cache: Option<HashSet<String>> = match c.get("cache") {
                    Some(v) if v.is_array() => Some(dks(&sc.def.keys, v).into_iter().collect()),
                    _ => None,
                };
                let mode = match o["mode"].as_str() {
                    None => None,
                    Some("auto") => Some(GridPlaceMode::Auto),
                    Some("main-only") => Some(GridPlaceMode::MainOnly),
                    Some("medium") => Some(GridPlaceMode::Medium),
                    Some("short") => Some(GridPlaceMode::Short),
                    Some(other) => panic!("tryb {other}"),
                };
                let target: Option<Vec<RiverPathKind>> = o["target"]
                    .as_array()
                    .map(|a| a.iter().map(|k| kind_of(k.as_str().unwrap())).collect());
                let keys_for_dec = sc.def.keys.clone();
                let mut ctx = GridSourcePlaceCtx {
                    hexes: &mut sc.def.rec,
                    width: w,
                    height: h,
                    river_paths: &mut paths,
                    river_kinds: &mut kinds,
                    used_sources: &mut used,
                    sea_dist: &sea,
                    open_ocean_dist: &open,
                    ocean_connected: &ocean,
                    rand: &mut rand,
                    min_len: o["minLen"].as_u64().unwrap() as usize,
                    max_len: o["maxLen"].as_u64().unwrap() as usize,
                    accept_len: o["acceptLen"].as_u64().unwrap() as usize,
                    source_sep: o["sourceSep"].as_f64().unwrap(),
                    trace_min_len: o["traceMinLen"].as_u64().unwrap() as usize,
                    trace_opts_base: GridTraceBase {
                        hard_meander_len: o["hardMeander"].as_u64().unwrap() as usize,
                        mouth_tail_len: o["mouthTail"].as_u64().unwrap() as usize,
                    },
                    sea_buffer_opts: GridSeaBufferOpts {
                        min_inland: o["sbInland"].as_i64().unwrap(),
                        mouth_tail: o["sbTail"].as_u64().unwrap() as usize,
                    },
                    relax_sea_buffer: o["relax"].as_bool(),
                    allow_relief_traversal: relief,
                    place_mode: mode,
                    target_river_kinds: target,
                    used_medium_spawn_keys: None,
                    pangea_single_mass: o["pangea"].as_bool().unwrap(),
                    large_map_perf: o["large"].as_bool().unwrap(),
                    main_keys_cache: cache,
                    river_sep_index: None,
                    mass_centroid: centroid,
                    mass_center_square: square.as_ref(),
                };
                if f == "cands" {
                    let s = c["s"].as_array().unwrap();
                    let mass_set: Option<HashSet<String>> = if c["mass"].is_null() {
                        None
                    } else {
                        Some(mass_keys.iter().cloned().collect())
                    };
                    let out = build_grid_route_candidates(
                        &mut ctx,
                        s[0].as_i64().unwrap(),
                        s[1].as_i64().unwrap(),
                        mass_set.as_ref(),
                    );
                    let exp = c["out"].as_array().unwrap();
                    assert_eq!(out.len(), exp.len(), "cands: liczba kandydatow");
                    for (g, e) in out.iter().zip(exp) {
                        assert_eq!(flat_out(&g.path), e[0], "cands: sciezka");
                        let k = match g.kind {
                            GridRouteKind::Main => "main",
                            GridRouteKind::Tributary => "tributary",
                        };
                        assert_eq!(k, e[1].as_str().unwrap(), "cands: rodzaj");
                        assert_eq!(g.len as u64, e[2].as_u64().unwrap(), "cands: len");
                        bump(if g.kind == GridRouteKind::Main {
                            "cands_main"
                        } else {
                            "cands_trib"
                        });
                    }
                    if out.len() == 2 {
                        bump("cands_both");
                    }
                    drop(ctx);
                    assert_eq!(n.get() as u64, c["rc"].as_u64().unwrap(), "cands: rand()");
                } else {
                    let mass = OrderedKeySet::from_keys(mass_keys.iter().cloned());
                    let mut sea_arg = sea.clone();
                    for k in dks(&keys_for_dec, &c["drop"]) {
                        sea_arg.remove(&k);
                    }
                    let max_gap = c["maxGap"].as_i64().unwrap();
                    let soft = c["soft"].as_u64().map(|v| v as usize);
                    let placed = if f == "topup_once" {
                        top_up_main_river_coast_mouth_gaps_once(
                            &mass, &sea_arg, &mut ctx, max_gap, soft,
                        )
                    } else {
                        top_up_main_river_coast_mouth_gaps(&mass, &sea_arg, &mut ctx, max_gap, soft)
                    };
                    assert_eq!(placed as u64, c["placed"].as_u64().unwrap(), "{f}: placed");
                    assert_eq!(
                        ctx.allow_relief_traversal, relief,
                        "{f}: allowRelief przywrocone"
                    );
                    let cache_out = ctx.main_keys_cache.as_ref().map(sorted_set);
                    drop(ctx);
                    assert_eq!(n.get() as u64, c["rc"].as_u64().unwrap(), "{f}: rand()");
                    let exp_paths: Vec<Vec<RiverCoord>> =
                        c["paths"].as_array().unwrap().iter().map(pairs).collect();
                    assert_eq!(paths, exp_paths, "{f}: sciezki");
                    let exp_kinds: Vec<&str> = c["kinds"]
                        .as_array()
                        .unwrap()
                        .iter()
                        .map(|k| k.as_str().unwrap())
                        .collect();
                    let got_kinds: Vec<&str> = kinds.iter().map(|k| kind_str(*k)).collect();
                    assert_eq!(got_kinds, exp_kinds, "{f}: rodzaje");
                    assert_eq!(
                        sorted_set(&used),
                        dks(&keys_for_dec, &c["used"]),
                        "{f}: usedSources"
                    );
                    let exp_cache = if c["cacheOut"].is_null() {
                        None
                    } else {
                        Some(dks(&keys_for_dec, &c["cacheOut"]))
                    };
                    assert_eq!(cache_out, exp_cache, "{f}: mainKeysCache");
                    let after = snapshot(&sc.def);
                    assert_eq!(pack_diff(&before, &after), c["d"], "{f}: diff rzek");
                    if placed > 0 {
                        bump(if f == "topup" {
                            "topup_placed"
                        } else {
                            "topup_once_placed"
                        });
                        if exp_cache.is_some() {
                            bump("topup_cache_placed");
                        }
                    }
                    if placed > 1 {
                        bump("topup_multi");
                    }
                }
            }
            "coast" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let (w, h) = dims(sc.m);
                let keys = &sc.def.keys;
                let mass = OrderedKeySet::from_keys(mass_of(&sc.def, &c["mass"]));
                let rec = &sc.def.rec;
                let ocean = ocean_connected_water_keys(rec, w, h);
                let sea = build_sea_distance_field(rec);
                let coast = collect_mass_coastal_land_keys(&mass, rec);
                assert_eq!(
                    coast.iter().cloned().collect::<Vec<_>>(),
                    dks(keys, &c["coast"]),
                    "coast"
                );
                let ocean_coast = collect_mass_ocean_coastal_land_keys(&mass, rec, &ocean);
                assert_eq!(
                    ocean_coast.iter().cloned().collect::<Vec<_>>(),
                    dks(keys, &c["oceanCoast"]),
                    "oceanCoast"
                );
                let adj = build_coastal_adjacency(&ocean_coast);
                assert_eq!(sorted_adj(&adj), exp_adj(keys, &c["adj"]), "adjacency");
                let largest = largest_coastal_component(&ocean_coast);
                assert_eq!(
                    largest.iter().cloned().collect::<Vec<_>>(),
                    dks(keys, &c["largest"]),
                    "largest"
                );
                let kinds = &sc.kinds;
                let covered =
                    covered_coastal_keys_from_main_rivers(&largest, &sc.paths, kinds, &mass, &sea);
                assert_eq!(sorted_set(&covered), dks(keys, &c["covered"]), "covered");
                let mouth = coastal_mouth_distances(&largest, &covered);
                assert_eq!(got_mouth(&mouth), exp_mouth(keys, &c["mouth"]), "mouthDist");
                let worst = worst_coastal_mouth_gap(&largest, &mouth);
                assert_eq!(worst, c["worst"].as_i64().unwrap(), "worstGap");
                let lim = c["lim"].as_u64().unwrap() as usize;
                assert_eq!(
                    farthest_uncovered_coastal_hexes(&largest, &mouth, lim),
                    dks(keys, &c["far"]),
                    "farthest"
                );
                assert_eq!(
                    farthest_uncovered_coastal_hexes(&largest, &mouth, 8),
                    dks(keys, &c["farDefault"]),
                    "farthest (limit 8)"
                );
                let gate = worst_main_river_coast_mouth_gap_on_mass(
                    &mass,
                    rec,
                    &sc.paths,
                    kinds,
                    &ocean,
                    c["maxAllowed"].as_i64().unwrap(),
                    if c["withSd"].as_bool().unwrap() {
                        Some(&sea)
                    } else {
                        None
                    },
                );
                assert_eq!(gate.ok, c["gate"]["ok"].as_bool().unwrap(), "gate.ok");
                assert_eq!(
                    gate.worst_gap,
                    c["gate"]["worstGap"].as_i64().unwrap(),
                    "gate.worstGap"
                );
                let covered2 = covered_coastal_keys_from_main_rivers(
                    &ocean_coast,
                    &sc.paths,
                    kinds,
                    &mass,
                    &sea,
                );
                assert_eq!(sorted_set(&covered2), dks(keys, &c["covered2"]), "covered2");
                let mouth2 = coastal_mouth_distances(&ocean_coast, &covered2);
                assert_eq!(
                    got_mouth(&mouth2),
                    exp_mouth(keys, &c["mouth2"]),
                    "mouthDist2"
                );
                assert_eq!(
                    worst_coastal_mouth_gap(&ocean_coast, &mouth2),
                    c["worst2"].as_i64().unwrap(),
                    "worstGap2"
                );
                // seaDist z nadpisaniami na ogonach tras (aktywuje filtry `pd > 2` / `pd > 3`)
                let mut sea_p = sea.clone();
                for e in c["over"].as_array().unwrap() {
                    sea_p.insert(dk(keys, &e[0]), e[1].as_i64().unwrap());
                }
                let covered3 = covered_coastal_keys_from_main_rivers(
                    &largest, &sc.paths, kinds, &mass, &sea_p,
                );
                assert_eq!(sorted_set(&covered3), dks(keys, &c["covered3"]), "covered3");
                if covered3 != covered {
                    bump("coast_covered_perturbed_differs");
                }
                if gate.ok {
                    bump("coast_gate_ok");
                } else {
                    bump("coast_gate_fail");
                }
                if largest.len() < ocean_coast.len() {
                    bump("coast_largest_smaller");
                }
                if coast.len() > ocean_coast.len() {
                    bump("coast_lake_excluded");
                }
                if !covered.is_empty() {
                    bump("coast_covered_some");
                }
            }
            "budget" => {
                let got = river_trace_budget_for_sea_dist(
                    c["sd"].as_i64().unwrap(),
                    c["minLen"].as_i64().unwrap(),
                    c["maxLen"].as_i64().unwrap(),
                    c["large"].as_bool().unwrap_or(false),
                );
                assert_eq!(
                    got,
                    c["out"].as_i64().unwrap(),
                    "riverTraceBudgetForSeaDist"
                );
                if c["sd"].as_i64().unwrap() >= 48 {
                    bump("budget_deep");
                }
            }
            other => panic!("nieznana funkcja {other}"),
        }
    }

    eprintln!("przypadki: {counts:?}");
    eprintln!("nietrywialne: {nontrivial:?}");
    let nt = |k: &str| nontrivial.get(k).copied().unwrap_or(0);
    assert!(
        nt("rank_nonempty") >= 100,
        "rank_nonempty {}",
        nt("rank_nonempty")
    );
    assert!(nt("too_close_true") >= 50 && nt("too_close_false") >= 50);
    assert!(nt("cell_src_true") >= 30 && nt("cell_src_false") >= 30);
    assert!(nt("outlet_true") >= 50 && nt("outlet_false") >= 20);
    assert!(nt("pick_p2_some") >= 100);
    assert!(nt("cands_main") >= 100, "cands_main {}", nt("cands_main"));
    assert!(nt("cands_trib") >= 100, "cands_trib {}", nt("cands_trib"));
    assert!(nt("cands_both") >= 30, "cands_both {}", nt("cands_both"));
    assert!(nt("coast_gate_ok") >= 20 && nt("coast_gate_fail") >= 50);
    assert!(nt("coast_largest_smaller") >= 30 && nt("coast_lake_excluded") >= 50);
    assert!(
        nt("topup_placed") >= 50,
        "topup_placed {}",
        nt("topup_placed")
    );
    assert!(
        nt("topup_once_placed") >= 50,
        "topup_once_placed {}",
        nt("topup_once_placed")
    );
    assert!(nt("topup_cache_placed") >= 50);
    assert!(nt("topup_multi") >= 50);
    assert!(nt("coast_covered_perturbed_differs") >= 20);
    assert!(nt("budget_deep") >= 10);
}

fn sorted_adj(m: &HashMap<String, Vec<String>>) -> Vec<(String, Vec<String>)> {
    sorted_entries_str(m)
}
