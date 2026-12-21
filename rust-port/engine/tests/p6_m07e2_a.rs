//! P6.M07E2-A - `rivers_e2` (dry lowland patches, forced river connections) against vectors from the RUN web
//! code (pin `07d2fbd72`, gen-helpers.ts :10532-:10970). Owner topic: R-RUSTPORT-P6-M07E2-RZEKI-E2-GENERATE-RIVERS-Q1
//! (realisation R-CLAUDE-MAPGEN-M07E2-A-20261221).
//! Vectors: `p6_m07e2_a_vectors/web-rivers-e2-a.json` (generator in repo: `gen_e2_a_vectors.mjs`; 3 seeds: 9x9 maps,
//! 30x22 "continent" maps and a 60x44 map per seed). Format as in M07E1: `maps[m] = {w, h, h_, rz}`, `scenes[i]` = map +
//! river diff + paths/kinds, `cases[]` with field `fn`; "q,r" keys in results are indices into the map hex list or text;
//! `mass = null` = whole land in map order. `rand()` = mulberry32 from the case seed; the call counter (`rc`) must match
//! the web. The `ctx.push*` closures are deterministic test functions (accept by `(len+sq+sr+off) % mod != 0`).

use std::cell::{Cell, RefCell};
use std::collections::HashSet;
use std::rc::Rc;

use civ_engine::domain::map_generator::Terrain;
use civ_engine::domain::mapgen::landsea::ocean_connected_water_keys;
use civ_engine::domain::mapgen::prims::hex_key;
use civ_engine::domain::mapgen::relief::{compute_land_mass_centroid, continent_center_square};
use civ_engine::domain::mapgen::rivers_a::{
    build_open_ocean_distance_field, build_sea_distance_field, RiverCoord,
};
use civ_engine::domain::mapgen::rivers_c::path::mark_river_path;
use civ_engine::domain::mapgen::rivers_d::grid::{
    GridPlaceMode, GridSeaBufferOpts, GridSourcePlaceCtx, GridTraceBase,
};
use civ_engine::domain::mapgen::rivers_d::RiverPathKind;
use civ_engine::domain::mapgen::rivers_e1::perf::RiverRoundProfile;
use civ_engine::domain::mapgen::rivers_e1::place::GridPushers;
use civ_engine::domain::mapgen::rivers_e2::{
    bfs_lowland_river_path, enforce_max_dry_lowland_patches, fill_dry_lowland_patches,
    find_all_oversized_dry_land_patches, find_largest_dry_lowland_patch, is_dry_land_without_river,
    is_dry_lowland_patch_hex, max_dry_lowland_patch_size, try_drain_dry_patch_from_relief,
    try_force_cell_river_connection, try_force_river_through_dry_patch,
};
use civ_engine::domain::mapgen::terrain_class::{HexRecord, TerrainHex};
use serde_json::{json, Value};

const WEB: &str = include_str!("p6_m07e2_a_vectors/web-rivers-e2-a.json");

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

fn sorted_set(s: &HashSet<String>) -> Vec<String> {
    let mut v: Vec<String> = s.iter().cloned().collect();
    v.sort();
    v
}

const PROFILES: [RiverRoundProfile; 4] = [
    RiverRoundProfile::Normal,
    RiverRoundProfile::LargeMap,
    RiverRoundProfile::HugeMass,
    RiverRoundProfile::Pangea,
];

fn i64s(v: &Value) -> Vec<i64> {
    v.as_array()
        .unwrap()
        .iter()
        .map(|x| x.as_i64().unwrap())
        .collect()
}

fn cell_pairs(v: &Value) -> Vec<(i64, i64)> {
    i64s(v).chunks(2).map(|c| (c[0], c[1])).collect()
}

struct CtxRun<R> {
    ret: R,
    paths: Vec<Vec<RiverCoord>>,
    kinds: Vec<RiverPathKind>,
    used: HashSet<String>,
    rand_calls: usize,
}

/// Buduje kontekst jak `webCtx` generatora (pola z `o`) i wykonuje `f`.
#[allow(clippy::too_many_arguments)]
fn run_ctx<R>(
    sc: &mut Scene,
    w: i64,
    h: i64,
    o: &Value,
    mass_keys: &[String],
    cache: Option<HashSet<String>>,
    used0: HashSet<String>,
    f: impl FnOnce(&mut GridSourcePlaceCtx<'_>) -> R,
) -> CtxRun<R> {
    let sea = build_sea_distance_field(&sc.def.rec);
    let ocean = ocean_connected_water_keys(&sc.def.rec, w, h);
    let open = build_open_ocean_distance_field(&sc.def.rec, w, h, Some(&ocean));
    let centroid = if o["centroid"].as_bool().unwrap() {
        compute_land_mass_centroid(&sc.def.rec, mass_keys)
    } else {
        None
    };
    let square = o["square"]
        .as_u64()
        .and_then(|s| continent_center_square(&sc.def.rec, mass_keys, Some(s as f64)));
    let (mut rand, n) = counted(o["seed"].as_u64().unwrap() as u32);
    let mut used = used0;
    let mut paths = sc.paths.clone();
    let mut kinds = sc.kinds.clone();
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
        allow_relief_traversal: o["relief"].as_bool(),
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
    let ret = f(&mut ctx);
    drop(ctx);
    CtxRun {
        ret,
        paths,
        kinds,
        used,
        rand_calls: n.get(),
    }
}

/// Odpowiednik testowego domkniecia `ctx.pushMain` z generatora (`installMainPusher`): odrzuca zbyt
/// bliskie (gdy jest cache), finalizuje, dopisuje `main`, znakuje, uzupelnia cache. Cache to
fn paths_json(paths: &[Vec<RiverCoord>]) -> Vec<Value> {
    paths.iter().map(|p| flat_out(p)).collect()
}

type PushLog = Rc<RefCell<Vec<Value>>>;

/// Counterpart of the generator's `specPusher`: logs the call, accepts when `mod == 0` or
/// `(len+sq+sr+off) % mod != 0` (kinds listed in `rej` are always rejected), appends the path with kind `kind`, marks it, records the source as used.
fn spec_pusher(
    kind: RiverPathKind,
    log: &PushLog,
    md: i64,
    off: i64,
    rejected: bool,
) -> impl FnMut(&mut GridSourcePlaceCtx<'_>, &[RiverCoord], i64, i64) -> bool {
    let log = Rc::clone(log);
    move |ctx, path, sq, sr| {
        let ok = !rejected && (md == 0 || (path.len() as i64 + sq + sr + off) % md != 0);
        log.borrow_mut().push(json!([
            kind_str(kind),
            flat_out(path),
            sq,
            sr,
            i64::from(ok)
        ]));
        if ok {
            ctx.river_paths.push(path.to_vec());
            ctx.river_kinds.push(kind);
            mark_river_path(ctx.hexes, path);
            ctx.used_sources.insert(hex_key(sq, sr));
        }
        ok
    }
}

type Scalars = (usize, f64, Option<bool>, Option<bool>);

fn scalars(ctx: &GridSourcePlaceCtx<'_>) -> Scalars {
    (
        ctx.accept_len,
        ctx.source_sep,
        ctx.relax_sea_buffer,
        ctx.allow_relief_traversal,
    )
}

/// Runs one `ctx` case: builds the ctx and pushers from the vector, calls `body`, then checks everything the
/// web recorded except `ret` (returned to the caller): rand() count, push log, paths, kinds, used sources, river
/// diff, and that the scalar ctx fields (`acceptLen`, `sourceSep`, `relaxSeaBuffer`, `allowReliefTraversal`)
/// are unchanged afterwards (the web copies the ctx, so the original is never modified).
fn run_common<R>(
    name: &str,
    c: &Value,
    sc: &mut Scene,
    w: i64,
    h: i64,
    body: impl FnOnce(
        &mut GridSourcePlaceCtx<'_>,
        &mut GridPushers<'_, '_>,
        &[String],
        &HashSet<String>,
    ) -> R,
) -> R {
    let keys = sc.def.keys.clone();
    let mass_keys = mass_of(&sc.def, &c["mass"]);
    let mass_set: HashSet<String> = mass_keys.iter().cloned().collect();
    let cache: Option<HashSet<String>> = c["cache"]
        .is_array()
        .then(|| dks(&keys, &c["cache"]).into_iter().collect());
    let used0: HashSet<String> = dks(&keys, &c["used0"]).into_iter().collect();
    let p = &c["p"];
    let md = p["mod"].as_i64().unwrap();
    let off = p["off"].as_i64().unwrap();
    let has_medium = p["hasMedium"].as_bool().unwrap();
    let has_short = p["hasShort"].as_bool().unwrap();
    let rej: Vec<&str> = p["rej"]
        .as_array()
        .unwrap()
        .iter()
        .map(|k| k.as_str().unwrap())
        .collect();
    let log: PushLog = Rc::new(RefCell::new(Vec::new()));
    let before = snapshot(&sc.def);
    let o = c["o"].clone();
    let run = run_ctx(sc, w, h, &o, &mass_keys, cache, used0, |ctx| {
        let mut p_main = spec_pusher(RiverPathKind::Main, &log, md, off, rej.contains(&"main"));
        let mut p_trib = spec_pusher(
            RiverPathKind::Tributary,
            &log,
            md,
            off,
            rej.contains(&"tributary"),
        );
        let mut p_med = spec_pusher(
            RiverPathKind::Medium,
            &log,
            md,
            off,
            rej.contains(&"medium"),
        );
        let mut p_short = spec_pusher(RiverPathKind::Short, &log, md, off, rej.contains(&"short"));
        let mut pushers = GridPushers {
            main: &mut p_main,
            tributary: &mut p_trib,
            medium: if has_medium { Some(&mut p_med) } else { None },
            short: if has_short { Some(&mut p_short) } else { None },
        };
        let snap = scalars(ctx);
        let r = body(ctx, &mut pushers, &mass_keys, &mass_set);
        assert_eq!(scalars(ctx), snap, "{name}: ctx scalars changed");
        r
    });
    assert_eq!(
        run.rand_calls as u64,
        c["rc"].as_u64().unwrap(),
        "{name}: rand()"
    );
    assert_eq!(
        Value::Array(log.borrow().clone()),
        c["log"],
        "{name}: push log"
    );
    assert_eq!(
        paths_json(&run.paths),
        *c["paths"].as_array().unwrap(),
        "{name}: paths"
    );
    let got_kinds: Vec<&str> = run.kinds.iter().map(|k| kind_str(*k)).collect();
    let exp_kinds: Vec<&str> = c["kinds"]
        .as_array()
        .unwrap()
        .iter()
        .map(|k| k.as_str().unwrap())
        .collect();
    assert_eq!(got_kinds, exp_kinds, "{name}: kinds");
    assert_eq!(
        sorted_set(&run.used),
        dks(&keys, &c["used"]),
        "{name}: used sources"
    );
    let after = snapshot(&sc.def);
    assert_eq!(pack_diff(&before, &after), c["d"], "{name}: river diff");
    run.ret
}

fn profile_of(s: &str) -> RiverRoundProfile {
    match s {
        "normal" => PROFILES[0],
        "large-map" => PROFILES[1],
        "huge-mass" => PROFILES[2],
        "pangea" => PROFILES[3],
        other => panic!("profile {other}"),
    }
}

fn bits(def: &MapDef, f: fn(Option<&TerrainHex>) -> bool) -> String {
    def.keys
        .iter()
        .map(|k| if f(def.rec.get(k)) { '1' } else { '0' })
        .collect()
}

#[test]
fn rivers_e2_a_vectors_match_web() {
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

    let mut counts: std::collections::BTreeMap<String, usize> = Default::default();
    for c in root["cases"].as_array().unwrap() {
        let f = c["fn"].as_str().unwrap().to_string();
        *counts.entry(f.clone()).or_default() += 1;
        match f.as_str() {
            "patches" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let mass = mass_of(&sc.def, &c["mass"]);
                assert_eq!(
                    bits(&sc.def, is_dry_land_without_river),
                    c["dry"].as_str().unwrap(),
                    "isDryLandWithoutRiver"
                );
                assert_eq!(
                    bits(&sc.def, is_dry_lowland_patch_hex),
                    c["low"].as_str().unwrap(),
                    "isDryLowlandPatchHex"
                );
                assert_eq!(
                    i64::from(is_dry_land_without_river(None)),
                    c["undef"].as_i64().unwrap(),
                    "isDryLandWithoutRiver(undefined)"
                );
                assert!(!is_dry_lowland_patch_hex(None));
                assert_eq!(
                    max_dry_lowland_patch_size(&mass, &sc.def.rec) as i64,
                    c["mx"].as_i64().unwrap(),
                    "maxDryLowlandPatchSize"
                );
                let max_hex = c["maxHex"].as_u64().unwrap() as usize;
                let over = find_all_oversized_dry_land_patches(&mass, &sc.def.rec, max_hex);
                let got: Vec<Value> = over
                    .iter()
                    .map(|comp| {
                        Value::Array(
                            comp.iter()
                                .flat_map(|&(q, r)| [json!(q), json!(r)])
                                .collect(),
                        )
                    })
                    .collect();
                assert_eq!(
                    got,
                    *c["over"].as_array().unwrap(),
                    "findAllOversizedDryLandPatches"
                );
                let largest = find_largest_dry_lowland_patch(&mass, &sc.def.rec);
                match (&largest, &c["largest"]) {
                    (None, Value::Null) => {}
                    (Some(l), v) => {
                        let flat: Vec<Value> =
                            l.iter().flat_map(|&(q, r)| [json!(q), json!(r)]).collect();
                        assert_eq!(Value::Array(flat), *v, "findLargestDryLowlandPatch");
                    }
                    (None, v) => panic!("findLargestDryLowlandPatch: web {v}, rust None"),
                }
            }
            "bfsl" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let mass_set: HashSet<String> = mass_of(&sc.def, &c["mass"]).into_iter().collect();
                let s = i64s(&c["s"]);
                let t = i64s(&c["t"]);
                let got = bfs_lowland_river_path(
                    &sc.def.rec,
                    s[0],
                    s[1],
                    t[0],
                    t[1],
                    &mass_set,
                    c["maxLen"].as_u64().unwrap() as usize,
                    c["allow"].as_bool().unwrap_or(false),
                );
                assert_eq!(flat_out(&got), c["path"], "bfsLowlandRiverPath");
            }
            "force" | "drain" | "through" | "fill" | "enforce" => {
                let mut sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let (w, h) = dims(sc.m);
                let comp = if c["comp"].is_array() {
                    cell_pairs(&c["comp"])
                } else {
                    Vec::new()
                };
                let ret: i64 = match f.as_str() {
                    "force" => run_common("force", c, &mut sc, w, h, |ctx, ps, _m, ms| {
                        i64::from(try_force_cell_river_connection(ctx, ps, &comp, ms))
                    }),
                    "drain" => run_common("drain", c, &mut sc, w, h, |ctx, ps, _m, ms| {
                        i64::from(try_drain_dry_patch_from_relief(ctx, ps, &comp, ms))
                    }),
                    "through" => run_common("through", c, &mut sc, w, h, |ctx, ps, _m, ms| {
                        i64::from(try_force_river_through_dry_patch(ctx, ps, &comp, ms))
                    }),
                    "fill" => run_common("fill", c, &mut sc, w, h, |ctx, ps, m, _ms| {
                        fill_dry_lowland_patches(
                            m,
                            ctx,
                            ps,
                            c["minPatch"].as_u64().unwrap() as usize,
                            c["maxPasses"].as_u64().unwrap() as usize,
                            c["all"].as_i64().unwrap() != 0,
                        ) as i64
                    }),
                    _ => run_common("enforce", c, &mut sc, w, h, |ctx, ps, m, _ms| {
                        assert_eq!(
                            max_dry_lowland_patch_size(m, ctx.hexes) as i64,
                            c["maxBefore"].as_i64().unwrap(),
                            "enforce: max patch before"
                        );
                        enforce_max_dry_lowland_patches(
                            m,
                            ctx,
                            ps,
                            profile_of(c["profile"].as_str().unwrap()),
                        );
                        assert_eq!(
                            max_dry_lowland_patch_size(m, ctx.hexes) as i64,
                            c["maxAfter"].as_i64().unwrap(),
                            "enforce: max patch after"
                        );
                        0
                    }),
                };
                assert_eq!(ret, c["ret"].as_i64().unwrap(), "{f}: return value");
            }
            other => panic!("unknown fn {other}"),
        }
    }

    eprintln!("cases: {counts:?}");
    let st = |k: &str| root["stats"][k].as_u64().unwrap_or(0);
    eprintln!("web stats: {}", root["stats"]);
    // vector-quality gates (the vectors must exercise every branch listed here)
    assert!(
        st("patches_mx_pos") >= 150 && st("patches_mx_big") >= 80 && st("patches_over_multi") >= 70
    );
    assert!(st("patches_largest") >= 150 && st("patches_unknown_keys") >= 20);
    assert!(st("bfsl_found") >= 60 && st("bfsl_empty") >= 100 && st("bfsl_trunc") >= 2);
    assert!(st("bfsl_same") >= 30 && st("bfsl_allow") >= 5);
    assert!(st("force_ok") >= 100 && st("force_no") >= 100 && st("force_rand") >= 200);
    assert!(
        st("force_try_medium") >= 60 && st("force_try_short") >= 60 && st("force_try_trib") >= 60
    );
    assert!(st("force_try_main") >= 30 && st("force_multi") >= 50);
    assert!(st("force_relief_false") >= 60 && st("force_relief_undef") >= 60);
    assert!(st("drain_ok") >= 100 && st("drain_no") >= 30 && st("drain_rand") >= 150);
    assert!(st("drain_ok_main") >= 100 && st("drain_ok_medium") >= 10);
    assert!(st("through_ok") >= 100 && st("through_no") >= 15 && st("through_multi") >= 50);
    assert!(st("through_try_medium") >= 50 && st("through_try_short") >= 30);
    assert!(st("fill_placed") >= 100 && st("fill_multi") >= 50 && st("fill_rejected") >= 10);
    assert!(st("enforce_oversized_before") >= 100 && st("enforce_reduced") >= 80);
    assert!(
        st("enforce_push_acc") >= 80
            && st("enforce_many") >= 80
            && st("enforce_oversized_after") >= 2
    );
}
