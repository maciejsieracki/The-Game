//! P6.M07C-B - `rivers_c::{tributary, medium, trib_trace}` i zaleznosci `rivers_d` wzgledem
//! wektorow z URUCHOMIONEGO weba (pin `07d2fbd72`). Wektory: `p6_m07c_vectors/web-rivers-c-b.json`
//! (generator w repo: `p6_m07c_vectors/gen_c_b_vectors.mjs`; 3 ziarna x 40 map 9x9 + mapa 168x120).
//! Format: `maps[m] = {h: [q,r,kodTerenu,...], rz: [[indeks, obecna, kodKrawedzi]]}`, `scenes[i]`
//! = mapa + zaznaczone sciezki (`mk` = diff rzek wzgledem mapy), `cases[]` z polem `fn`.
//! Kod krawedzi = cyfry (krawedz+1) w kolejnosci wstawiania (0 = brak). Wartosci `rl` to
//! uint32 generatora PRNG (web `rand()` = `u32 / 2^32`); strona Rust zuzywa dokladnie ten log.

use std::collections::{BTreeMap, HashMap, HashSet};

use civ_engine::domain::map_generator::Terrain;
use civ_engine::domain::mapgen::landsea::ocean_connected_water_keys;
use civ_engine::domain::mapgen::relief::continent_center_square;
use civ_engine::domain::mapgen::rivers_a::fields::build_sea_distance_field;
use civ_engine::domain::mapgen::rivers_a::grow::RiverHexSpatialIndex;
use civ_engine::domain::mapgen::rivers_a::RiverCoord;
use civ_engine::domain::mapgen::rivers_c::medium::{
    build_medium_route_target_keys, finalize_medium_path, finalize_short_path,
    generate_medium_tributaries_from_main_rivers, trace_medium_river, MediumGenCtx,
};
use civ_engine::domain::mapgen::rivers_c::trib_trace::{
    a_star_river_to_target, add_tributaries_for_main_river, clear_river_marks,
    find_tributary_source, is_too_close_to_river_source, strip_river_marks_from_open_sea,
    trace_tributary, tributary_count_for_length,
};
use civ_engine::domain::mapgen::rivers_c::tributary::{
    collect_medium_tributary_grow_candidates, coords_from_keys, finalize_tributary_path,
    grow_medium_tributary_from_main, medium_ends_orphan_on_flat_land,
    medium_path_end_has_river_junction, network_downstream_neighbor, MediumTributaryGrowOpts,
};
use civ_engine::domain::mapgen::rivers_d::{
    build_ocean_reachable_river_hex_keys, collect_path_hex_keys_for_kinds, collect_river_hex_keys,
    collect_river_path_hex_keys, RiverPathKind,
};
use civ_engine::domain::mapgen::terrain_class::{HexRecord, TerrainHex};
use serde_json::{json, Value};

const WEB: &str = include_str!("p6_m07c_vectors/web-rivers-c-b.json");
const U32: f64 = 4_294_967_296.0;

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

fn opt_flat(p: Option<Vec<RiverCoord>>) -> Value {
    p.map_or(Value::Null, |g| flat_out(&g))
}

fn key_set(v: &Value) -> HashSet<String> {
    v.as_array()
        .unwrap()
        .iter()
        .map(|k| k.as_str().unwrap().to_string())
        .collect()
}

fn sorted(s: &HashSet<String>) -> Value {
    let mut v: Vec<&String> = s.iter().collect();
    v.sort();
    json!(v)
}

fn pt(v: &Value) -> RiverCoord {
    RiverCoord::new(v[0].as_i64().unwrap(), v[1].as_i64().unwrap())
}

fn dir(v: &Value) -> (i64, i64) {
    (v[0].as_i64().unwrap(), v[1].as_i64().unwrap())
}

struct Scene {
    def: MapDef,
    m: usize,
    paths: Vec<Vec<RiverCoord>>,
    kinds: Vec<RiverPathKind>,
}

/// Sekwencja `rand()` odtwarzana z logu uint32.
struct RandLog<'a> {
    log: &'a [Value],
    i: usize,
}

impl<'a> RandLog<'a> {
    fn new(v: &'a Value) -> Self {
        Self {
            log: v.as_array().unwrap(),
            i: 0,
        }
    }
    fn next(&mut self) -> f64 {
        let v = self
            .log
            .get(self.i)
            .unwrap_or_else(|| panic!("rand() wolane wiecej razy niz w webie ({})", self.i))
            .as_f64()
            .unwrap();
        self.i += 1;
        v / U32
    }
    fn assert_done(&self, what: &str) {
        assert_eq!(self.i, self.log.len(), "{what}: liczba wywolan rand()");
    }
}

#[test]
fn rivers_c_b_vectors_match_web() {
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

    for c in root["cases"].as_array().unwrap() {
        let f = c["fn"].as_str().unwrap().to_string();
        *counts.entry(f.clone()).or_default() += 1;
        match f.as_str() {
            "ndn" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let ap = if c["ap"].is_null() {
                    None
                } else {
                    Some(pt(&c["ap"]))
                };
                let paths = if c["up"].as_bool().unwrap() {
                    Some(sc.paths.as_slice())
                } else {
                    None
                };
                let got = network_downstream_neighbor(&sc.def.rec, pt(&c["j"]), ap, paths);
                let got_json = got.map_or(Value::Null, |p| json!([p.q, p.r]));
                assert_eq!(got_json, c["out"], "ndn {c}");
                if !c["out"].is_null() {
                    *nontrivial.entry("ndn_some").or_default() += 1;
                }
            }
            "fin_trib" | "fin_short" | "fin_medium" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let ocean = ocean_of(&sc, &c["ocean"]);
                let (w, h) = dims(sc.m);
                let p = pairs(&c["p"]);
                let got = match f.as_str() {
                    "fin_trib" => {
                        finalize_tributary_path(&sc.def.rec, &p, &sc.paths, &sc.kinds, w, h, &ocean)
                    }
                    "fin_short" => {
                        finalize_short_path(&sc.def.rec, &p, &sc.paths, &sc.kinds, w, h, &ocean)
                    }
                    _ => finalize_medium_path(&sc.def.rec, &p, &sc.paths, &sc.kinds, w, h, &ocean),
                };
                assert_eq!(opt_flat(got), c["out"], "{f} {c}");
                if !c["out"].is_null() {
                    *nontrivial
                        .entry(if f == "fin_trib" {
                            "fin_trib_some"
                        } else if f == "fin_short" {
                            "fin_short_some"
                        } else {
                            "fin_medium_some"
                        })
                        .or_default() += 1;
                }
            }
            "reach" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let ocean = ocean_of(&sc, &c["ocean"]);
                let (w, h) = dims(sc.m);
                let has = c["hasOcean"].as_bool().unwrap();
                let got = build_ocean_reachable_river_hex_keys(
                    &sc.def.rec,
                    &sc.paths,
                    &sc.kinds,
                    w,
                    h,
                    if has { Some(&ocean) } else { None },
                );
                assert_eq!(sorted(&got), c["out"], "reach {c}");
                let allowed: Vec<RiverPathKind> = c["allowed"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .map(|k| kind_of(k.as_str().unwrap()))
                    .collect();
                let ck = collect_path_hex_keys_for_kinds(&sc.paths, &sc.kinds, &allowed);
                assert_eq!(sorted(&ck), c["ckeys"], "collect kinds {c}");
                assert_eq!(
                    sorted(&collect_river_path_hex_keys(&sc.paths)),
                    c["pkeys"],
                    "collect path keys"
                );
                assert_eq!(
                    sorted(&collect_river_hex_keys(&sc.def.rec)),
                    c["rhex"],
                    "collect river hex keys"
                );
                if !got.is_empty() {
                    *nontrivial.entry("reach_some").or_default() += 1;
                }
            }
            "route" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let ocean = ocean_of(&sc, &c["ocean"]);
                let (w, h) = dims(sc.m);
                let got =
                    build_medium_route_target_keys(&sc.def.rec, &sc.paths, &sc.kinds, w, h, &ocean);
                assert_eq!(sorted(&got), c["out"], "route {c}");
            }
            "junction" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let mut hp: HashMap<String, HashSet<usize>> = HashMap::new();
                for (pi, pp) in sc.paths.iter().enumerate() {
                    for p in pp {
                        hp.entry(format!("{},{}", p.q, p.r)).or_default().insert(pi);
                    }
                }
                let mut other = collect_river_path_hex_keys(&sc.paths);
                other.extend(key_set(&c["extra"]));
                let end = pt(&c["e"]);
                let pi = c["pi"].as_u64().unwrap() as usize;
                assert_eq!(
                    medium_path_end_has_river_junction(end, pi, &hp, &sc.def.rec),
                    c["j"].as_bool().unwrap(),
                    "junction {c}"
                );
                assert_eq!(
                    medium_ends_orphan_on_flat_land(
                        &sc.def.rec,
                        end,
                        pi,
                        &hp,
                        &other,
                        c["sep"].as_i64().unwrap()
                    ),
                    c["orphan"].as_bool().unwrap(),
                    "orphan {c}"
                );
            }
            "grow_cands" | "grow" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let main_keys = coords_from_keys(&collect_path_hex_keys_for_kinds(
                    &sc.paths,
                    &sc.kinds,
                    &[RiverPathKind::Main],
                ));
                let block = collect_river_path_hex_keys(&sc.paths);
                let parent: HashSet<RiverCoord> = sc.paths[0].iter().copied().collect();
                let sep_idx_on = c["sepIdx"].as_bool().unwrap();
                let sep_index = if sep_idx_on {
                    Some(RiverHexSpatialIndex::from_keys(
                        block.iter().map(String::as_str),
                    ))
                } else {
                    None
                };
                let square = c["sq"].as_u64().and_then(|s| {
                    continent_center_square(&sc.def.rec, &sc.def.keys, Some(s as f64))
                });
                let sep = c["sep"].as_i64().unwrap();
                let min_net = c["minNet"].as_u64().unwrap() as usize;
                let mut rl = RandLog::new(&c["rl"]);
                let mut rand = || rl.next();
                if f == "grow_cands" {
                    let centroid = if c["c"].is_null() {
                        None
                    } else {
                        Some((c["c"][0].as_f64().unwrap(), c["c"][1].as_f64().unwrap()))
                    };
                    let wp = pairs(&c["wp"]);
                    let sep_block: HashSet<String> = block
                        .iter()
                        .filter(|k| {
                            let (q, r) = k.split_once(',').unwrap();
                            !parent
                                .contains(&RiverCoord::new(q.parse().unwrap(), r.parse().unwrap()))
                        })
                        .cloned()
                        .collect();
                    let start_key = format!("{},{}", wp[0].q, wp[0].r);
                    let opts = MediumTributaryGrowOpts {
                        hexes: &sc.def.rec,
                        path: &wp,
                        cur: *wp.last().unwrap(),
                        start_key: &start_key,
                        preferred_dir: dir(&c["pdir"]),
                        block_river_keys: &block,
                        sep_block_keys: &sep_block,
                        sep_index: sep_index.as_ref(),
                        min_path_sep: sep,
                        main_keys: &main_keys,
                        min_net_len: min_net,
                        land_centroid: centroid,
                        land_center_square: square.as_ref(),
                    };
                    let got = collect_medium_tributary_grow_candidates(&opts, &mut rand);
                    // Wyniki jako tekst (web `String(score)`), parsowane dokladnie przez `str::parse`.
                    let want = c["out"].as_array().unwrap();
                    assert_eq!(got.len(), want.len(), "grow_cands liczba {c}");
                    for (g, w) in got.iter().zip(want.iter()) {
                        let ws: f64 = w[2].as_str().unwrap().parse().unwrap();
                        assert_eq!(
                            (g.q, g.r, g.junction),
                            (
                                w[0].as_i64().unwrap(),
                                w[1].as_i64().unwrap(),
                                w[3].as_bool().unwrap()
                            ),
                            "grow_cands krok {c}"
                        );
                        assert_eq!(g.score.to_bits(), ws.to_bits(), "grow_cands score {c}");
                    }
                    if got.iter().any(|g| g.junction) {
                        *nontrivial.entry("grow_cands_junction").or_default() += 1;
                    }
                    rl.assert_done("grow_cands");
                } else {
                    let s0 = pt(&c["s"]);
                    let sea = if c["sea"].as_bool().unwrap() {
                        Some(build_sea_distance_field(&sc.def.rec))
                    } else {
                        None
                    };
                    let got = grow_medium_tributary_from_main(
                        &sc.def.rec,
                        s0.q,
                        s0.r,
                        dir(&c["dir"]),
                        c["maxLen"].as_u64().unwrap() as usize,
                        &block,
                        sep,
                        &mut rand,
                        &main_keys,
                        sea.as_ref(),
                        min_net,
                        square.as_ref(),
                        if c["parentOn"].as_bool().unwrap() {
                            Some(&parent)
                        } else {
                            None
                        },
                        sep_index.as_ref(),
                    );
                    assert_eq!(flat_out(&got), c["out"], "grow {c}");
                    if got.len() >= 3 {
                        *nontrivial.entry("grow_ge3").or_default() += 1;
                    }
                    // koniec na rzece (junction): granica `>=` w wyborze junction (netto == minNet)
                    let last = *got.last().unwrap();
                    let last_key = format!("{},{}", last.q, last.r);
                    if got.len() >= 2 && block.contains(&last_key) {
                        if !main_keys.contains(&last) {
                            *nontrivial.entry("grow_junction_end").or_default() += 1;
                        }
                        if got.iter().filter(|p| !main_keys.contains(p)).count() == min_net {
                            *nontrivial.entry("grow_junction_net_eq").or_default() += 1;
                        }
                    }
                    rl.assert_done("grow");
                }
            }
            "astar" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let s = pt(&c["s"]);
                let t = pt(&c["t"]);
                let got = a_star_river_to_target(
                    &sc.def.rec,
                    s.q,
                    s.r,
                    t.q,
                    t.r,
                    c["maxLen"].as_u64().unwrap() as usize,
                    &format!("{},{}", s.q, s.r),
                    c["relief"].as_bool().unwrap(),
                );
                assert_eq!(flat_out(&got), c["out"], "astar {c}");
                if got.len() >= 3 {
                    *nontrivial.entry("astar_ge3").or_default() += 1;
                }
            }
            "trace_medium" | "trace_trib" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let s = pt(&c["s"]);
                let t = pt(&c["t"]);
                let sd = build_sea_distance_field(&sc.def.rec);
                let mut rl = RandLog::new(&c["rl"]);
                let mut rand = || rl.next();
                let max_len = c["maxLen"].as_u64().unwrap() as usize;
                let got = if f == "trace_medium" {
                    trace_medium_river(
                        &sc.def.rec,
                        s.q,
                        s.r,
                        t.q,
                        t.r,
                        max_len,
                        &sd,
                        &mut rand,
                        c["minLen"].as_u64().unwrap() as usize,
                    )
                } else {
                    trace_tributary(&sc.def.rec, s.q, s.r, t.q, t.r, max_len, &sd, &mut rand, 3)
                };
                assert_eq!(flat_out(&got), c["out"], "{f} {c}");
                rl.assert_done(&f);
                if !got.is_empty() {
                    *nontrivial.entry("trace_some").or_default() += 1;
                }
            }
            "find_src" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let j = pt(&c["j"]);
                let main_keys: HashSet<String> = sc.paths[0]
                    .iter()
                    .map(|p| format!("{},{}", p.q, p.r))
                    .collect();
                let used = key_set(&c["used"]);
                let mut rl = RandLog::new(&c["rl"]);
                let mut rand = || rl.next();
                let got = find_tributary_source(
                    &sc.def.rec,
                    j,
                    &main_keys,
                    &used,
                    &mut rand,
                    c["lo"].as_i64().unwrap(),
                    c["hi"].as_i64().unwrap(),
                );
                let got_json = got.map_or(Value::Null, |g| json!([g.0, g.1]));
                assert_eq!(got_json, c["out"], "find_src {c}");
                rl.assert_done("find_src");
            }
            "gen_medium" => {
                let mut sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let (w, h) = dims(sc.m);
                let ocean = ocean_connected_water_keys(&sc.def.rec, w, h);
                let before = snapshot(&sc.def);
                let sd = build_sea_distance_field(&sc.def.rec);
                let mass = key_set(&c["mass"]);
                let square = c["sq"].as_u64().and_then(|s| {
                    continent_center_square(&sc.def.rec, &sc.def.keys, Some(s as f64))
                });
                let mut rl = RandLog::new(&c["rl"]);
                let mut rand = || rl.next();
                let cache = if c["cache"].as_bool().unwrap() {
                    Some(collect_path_hex_keys_for_kinds(
                        &sc.paths,
                        &sc.kinds,
                        &[RiverPathKind::Main],
                    ))
                } else {
                    None
                };
                let used_init = if c["usedInit"].is_null() {
                    None
                } else {
                    Some(key_set(&c["usedInit"]))
                };
                let mut pushes: Vec<Value> = Vec::new();
                let mut push = |hexes: &mut HexRecord,
                                paths: &mut Vec<Vec<RiverCoord>>,
                                kinds: &mut Vec<RiverPathKind>,
                                path: &[RiverCoord],
                                sq: i64,
                                sr: i64|
                 -> bool {
                    let fin = finalize_medium_path(hexes, path, paths, kinds, w, h, &ocean);
                    pushes.push(json!([sq, sr, i64::from(fin.is_some())]));
                    let Some(fin) = fin else {
                        return false;
                    };
                    paths.push(fin.clone());
                    kinds.push(RiverPathKind::Medium);
                    civ_engine::domain::mapgen::rivers_c::path::mark_river_path(hexes, &fin);
                    true
                };
                let m = sc.m;
                let _ = m;
                let (placed, used) = {
                    let mut ctx = MediumGenCtx {
                        hexes: &mut sc.def.rec,
                        width: w,
                        height: h,
                        river_paths: &mut sc.paths,
                        river_kinds: &mut sc.kinds,
                        sea_dist: &sd,
                        rand: &mut rand,
                        push_medium: Some(&mut push),
                        large_map_perf: c["large"].as_bool().unwrap(),
                        main_keys_cache: cache,
                        river_sep_index: None,
                        used_medium_spawn_keys: used_init,
                        mass_center_square: square.as_ref(),
                    };
                    let placed = generate_medium_tributaries_from_main_rivers(
                        &mut ctx,
                        &mass,
                        c["maxLen"].as_u64().unwrap() as usize,
                        c["sep"].as_i64().unwrap(),
                    );
                    (placed, ctx.used_medium_spawn_keys.clone().unwrap())
                };
                assert_eq!(placed as u64, c["placed"].as_u64().unwrap(), "placed {c}");
                assert_eq!(Value::Array(pushes), c["pushes"], "pushes");
                let out_paths: Vec<Value> = sc.paths.iter().map(|p| flat_out(p)).collect();
                assert_eq!(Value::Array(out_paths), c["outPaths"], "outPaths");
                let out_kinds: Vec<&str> = sc.kinds.iter().map(|k| kind_name(*k)).collect();
                assert_eq!(json!(out_kinds), c["outKinds"], "outKinds");
                let after = snapshot(&sc.def);
                assert_eq!(pack_diff(&sc.def, &before, &after), c["d"], "diff");
                assert_eq!(sorted(&used), c["used"], "used");
                rl.assert_done("gen_medium");
                *nontrivial.entry("gen_placed").or_default() += placed;
            }
            "add_trib" => {
                let mut sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let (w, h) = dims(sc.m);
                let ocean = ocean_of(&sc, &c["ocean"]);
                let before = snapshot(&sc.def);
                let sd = build_sea_distance_field(&sc.def.rec);
                let mut used = key_set(&c["usedInit"]);
                let mut rl = RandLog::new(&c["rl"]);
                let mut rand = || rl.next();
                let main_path = sc.paths[0].clone();
                add_tributaries_for_main_river(
                    &mut sc.def.rec,
                    &main_path,
                    &sd,
                    &mut rand,
                    c["maxLen"].as_u64().unwrap() as usize,
                    &mut sc.paths,
                    &mut sc.kinds,
                    &mut used,
                    c["minSep"].as_f64().unwrap(),
                    w,
                    h,
                    &ocean,
                    c["scale"].as_f64().unwrap(),
                    c["rmin"].as_i64().unwrap(),
                    c["rmax"].as_i64().unwrap(),
                );
                let out_paths: Vec<Value> = sc.paths.iter().map(|p| flat_out(p)).collect();
                assert_eq!(Value::Array(out_paths), c["outPaths"], "outPaths {c}");
                let out_kinds: Vec<&str> = sc.kinds.iter().map(|k| kind_name(*k)).collect();
                assert_eq!(json!(out_kinds), c["outKinds"], "outKinds");
                let after = snapshot(&sc.def);
                assert_eq!(pack_diff(&sc.def, &before, &after), c["d"], "diff");
                assert_eq!(sorted(&used), c["used"], "used");
                rl.assert_done("add_trib");
                *nontrivial.entry("add_new").or_default() += sc.paths.len().saturating_sub(1);
            }
            "strip" | "clear" => {
                let m = c["m"].as_u64().unwrap() as usize;
                let mut def = build_map(&map_defs[m]);
                apply_diff(&mut def, &c["st"]);
                let before = snapshot(&def);
                if f == "strip" {
                    let n = strip_river_marks_from_open_sea(&mut def.rec);
                    assert_eq!(n as u64, c["n"].as_u64().unwrap(), "strip n");
                } else {
                    clear_river_marks(&mut def.rec);
                }
                let after = snapshot(&def);
                assert_eq!(pack_diff(&def, &before, &after), c["d"], "{f} diff");
            }
            "trib_count" => {
                let got = tributary_count_for_length(
                    c["len"].as_u64().unwrap() as usize,
                    c["scale"].as_f64().unwrap(),
                );
                assert_eq!(got, c["out"].as_i64().unwrap(), "trib_count {c}");
            }
            "too_close" => {
                let got = is_too_close_to_river_source(
                    c["q"].as_i64().unwrap(),
                    c["r"].as_i64().unwrap(),
                    &key_set(&c["used"]),
                    c["sep"].as_f64().unwrap(),
                );
                assert_eq!(got, c["out"].as_bool().unwrap(), "too_close {c}");
            }
            other => panic!("nieznana funkcja {other}"),
        }
    }
    eprintln!("counts {counts:?} nontrivial {nontrivial:?}");
    for (name, min) in [
        ("ndn", 500),
        ("fin_trib", 900),
        ("fin_short", 900),
        ("fin_medium", 900),
        ("reach", 500),
        ("route", 500),
        ("junction", 900),
        ("grow_cands", 700),
        ("grow", 700),
        ("astar", 500),
        ("trace_medium", 500),
        ("trace_trib", 500),
        ("find_src", 500),
        ("gen_medium", 400),
        ("add_trib", 500),
        ("strip", 150),
        ("clear", 150),
        ("trib_count", 300),
        ("too_close", 300),
    ] {
        assert!(counts.get(name).copied().unwrap_or(0) >= min, "{name}");
    }
    for (name, min) in [
        ("ndn_some", 400),
        ("fin_trib_some", 500),
        ("fin_short_some", 25),
        ("fin_medium_some", 25),
        ("reach_some", 400),
        ("grow_ge3", 300),
        ("grow_junction_end", 15),
        ("grow_junction_net_eq", 4),
        ("astar_ge3", 100),
        ("trace_some", 200),
        ("gen_placed", 200),
        ("add_new", 250),
    ] {
        assert!(
            nontrivial.get(name).copied().unwrap_or(0) >= min,
            "nietrywialne {name}"
        );
    }
}

fn kind_name(k: RiverPathKind) -> &'static str {
    match k {
        RiverPathKind::Main => "main",
        RiverPathKind::Medium => "medium",
        RiverPathKind::Short => "short",
        RiverPathKind::Tributary => "tributary",
    }
}
