//! P6.M07E1-B - `rivers_e1::{proximity, interior}` wzgledem wektorow z URUCHOMIONEGO weba (pin
//! `07d2fbd72`). Temat wlasciciel: R-RUSTPORT-P6-M07E1-RZEKI-E1-UZUPELNIENIA-Q1
//! (realizacja R-CLAUDE-MAPGEN-M07E1-B-20261221). Zakres: gen-helpers.ts :10196-:10530 (bez
//! `expandRiverSourceCandidates` :10473 - w A).
//! Wektory: `p6_m07e1_vectors/web-rivers-e1-b.json` (generator w repo: `gen_e1_b_vectors.mjs`; 3 ziarna: mapy 9x9 +
//! "kontynenty" 30x22 na ziarno, mapy z wyspami 5-10 heksow (granica filtra mas >= 5 w refill), duze mapy
//! 168x120 / 120x90 / 100x70 / 90x60 / 76x52 dla `ensurePangeaInteriorMainRivers`).
//! Format jak w A: `maps[m] = {w, h, h_, rz}`, `scenes[i]` = mapa + diff rzek + sciezki/rodzaje, `cases[]` z polem
//! `fn`; klucze "q,r" w wynikach to indeksy na liscie heksow mapy albo tekst; `mass = null` = caly lad w kolejnosci
//! mapy. `rand()` = mulberry32 z ziarna przypadku; licznik wywolan (`rc`) musi sie zgadzac z webem. Domkniecia
//! `ctx.push*` oraz `tryForceCellRiverConnection` (E2, wstrzykiwany callback) to deterministyczne funkcje testowe.

use std::cell::{Cell, RefCell};
use std::collections::{HashMap, HashSet};
use std::rc::Rc;

use civ_engine::domain::map_generator::Terrain;
use civ_engine::domain::mapgen::landsea::ocean_connected_water_keys;
use civ_engine::domain::mapgen::params::{resolve_river_map_params, DensityTier, RiverMapParams};
use civ_engine::domain::mapgen::prims::hex_key;
use civ_engine::domain::mapgen::relief::{compute_land_mass_centroid, continent_center_square};
use civ_engine::domain::mapgen::rivers_a::{
    build_open_ocean_distance_field, build_sea_distance_field, RiverCoord, MAIN_RIVER_MIN_PATH_SEP,
};
use civ_engine::domain::mapgen::rivers_c::path::{finalize_main_river_path, mark_river_path};
use civ_engine::domain::mapgen::rivers_d::coast_gap::add_path_keys_to_set;
use civ_engine::domain::mapgen::rivers_d::grid::{
    is_path_too_close_to_river_hexes, GridPlaceMode, GridSeaBufferOpts, GridSourcePlaceCtx,
    GridTraceBase,
};
use civ_engine::domain::mapgen::rivers_d::RiverPathKind;
use civ_engine::domain::mapgen::rivers_e1::interior::{
    ensure_pangea_interior_main_rivers, try_subdivide_dry_patch,
};
use civ_engine::domain::mapgen::rivers_e1::perf::RiverRoundProfile;
use civ_engine::domain::mapgen::rivers_e1::place::{
    refill_main_river_coast_mouth_gaps_on_map, GridPushFn, GridPushers,
};
use civ_engine::domain::mapgen::rivers_e1::proximity::{
    assert_river_grid_coverage, bfs_nearest_river_hex_on_lowland,
    cell_eligible_for_river_placement, compute_river_proximity_stats,
    count_river_grid_cells_needed, dry_patch_enforce_max_rounds, find_farthest_land_from_river,
    max_land_hex_distance_to_river, proximity_mop_rounds, river_grid_cell_avg_sea_dist,
    river_grid_coverage_ratio,
};
use civ_engine::domain::mapgen::terrain_class::{HexRecord, TerrainHex};
use serde_json::{json, Value};

const WEB: &str = include_str!("p6_m07e1_vectors/web-rivers-e1-b.json");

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

/// Wynik przebiegu przypadku z kontekstem `GridSourcePlaceCtx`.
struct CtxRun<R> {
    ret: R,
    paths: Vec<Vec<RiverCoord>>,
    kinds: Vec<RiverPathKind>,
    used: HashSet<String>,
    cache_out: Option<HashSet<String>>,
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
    let cache_out = ctx.main_keys_cache.take();
    drop(ctx);
    CtxRun {
        ret,
        paths,
        kinds,
        used,
        cache_out,
        rand_calls: n.get(),
    }
}

/// Odpowiednik testowego domkniecia `ctx.pushMain` z generatora (`installMainPusher`): odrzuca zbyt
/// bliskie (gdy jest cache), finalizuje, dopisuje `main`, znakuje, uzupelnia cache. Cache to
/// `ctx.main_keys_cache` albo (alias: cache wyjety z `ctx`) `main_keys`.
fn push_main_like_web(
    has_cache: bool,
    ctx: &mut GridSourcePlaceCtx<'_>,
    main_keys: &mut HashSet<String>,
    path: &[RiverCoord],
    sq: i64,
    sr: i64,
) -> bool {
    let alias = has_cache && ctx.main_keys_cache.is_none();
    if has_cache {
        let too_close = if alias {
            is_path_too_close_to_river_hexes(path, main_keys, MAIN_RIVER_MIN_PATH_SEP, None)
        } else {
            is_path_too_close_to_river_hexes(
                path,
                ctx.main_keys_cache.as_ref().unwrap(),
                MAIN_RIVER_MIN_PATH_SEP,
                None,
            )
        };
        if too_close {
            return false;
        }
    }
    let Some(fin) =
        finalize_main_river_path(ctx.hexes, path, ctx.width, ctx.height, ctx.ocean_connected)
    else {
        return false;
    };
    ctx.river_paths.push(fin.clone());
    ctx.river_kinds.push(RiverPathKind::Main);
    ctx.used_sources.insert(hex_key(sq, sr));
    mark_river_path(ctx.hexes, &fin);
    if has_cache {
        if alias {
            add_path_keys_to_set(&fin, main_keys);
        } else {
            add_path_keys_to_set(&fin, ctx.main_keys_cache.as_mut().unwrap());
        }
    }
    true
}

type PushLog = Rc<RefCell<Vec<Value>>>;

/// Odpowiednik `makePusher` generatora: zapis wywolania, akceptacja `(len+sq+sr) % 3 != 0`,
/// dopisanie trasy z rodzajem `kind`.
fn make_pusher(
    kind: RiverPathKind,
    log: &PushLog,
) -> impl FnMut(&mut GridSourcePlaceCtx<'_>, &[RiverCoord], i64, i64) -> bool {
    let log = Rc::clone(log);
    move |ctx, path, sq, sr| {
        let ok = (path.len() as i64 + sq + sr) % 3 != 0;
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
        }
        ok
    }
}

fn params_of(j: &Value) -> RiverMapParams {
    let i = |k: &str| j[k].as_i64().unwrap_or_else(|| panic!("pole {k}"));
    let f = |k: &str| j[k].as_f64().unwrap_or_else(|| panic!("pole {k}"));
    RiverMapParams {
        area_scale: j["areaScale"]
            .as_str()
            .unwrap_or_else(|| panic!("pole areaScale (tekst)"))
            .parse()
            .unwrap(),
        min_dim: i("minDim"),
        main_cell: i("mainCell"),
        tributary_cell: i("tributaryCell"),
        main_grid_stride: i("mainGridStride"),
        min_len: i("minLen"),
        max_len: i("maxLen"),
        grid_trace_min_len: i("gridTraceMinLen"),
        feeder_min_len: i("feederMinLen"),
        hard_meander_len: i("hardMeanderLen"),
        mouth_tail_len: i("mouthTailLen"),
        min_inland_from_sea: i("minInlandFromSea"),
        relief_search_min: i("reliefSearchMin"),
        relief_search_max: i("reliefSearchMax"),
        relief_source_bonus: i("reliefSourceBonus"),
        feeder_passes: i("feederPasses"),
        top_up_passes: i("topUpPasses"),
        feeder_source_sep_mult: f("feederSourceSepMult"),
        expand_source_radius: i("expandSourceRadius"),
        min_inland_cell: i("minInlandCell"),
    }
}

fn tier_of(s: &str) -> DensityTier {
    match s {
        "low" => DensityTier::Low,
        "medium" => DensityTier::Medium,
        "high" => DensityTier::High,
        other => panic!("tier {other}"),
    }
}

fn paths_json(paths: &[Vec<RiverCoord>]) -> Vec<Value> {
    paths.iter().map(|p| flat_out(p)).collect()
}

fn kinds_of(v: &Value) -> Vec<RiverPathKind> {
    v.as_array()
        .unwrap()
        .iter()
        .map(|k| kind_of(k.as_str().unwrap()))
        .collect()
}

fn triple(f: Option<(i64, i64, i64)>) -> Value {
    match f {
        Some((q, r, d)) => json!([q, r, d]),
        None => Value::Null,
    }
}

#[test]
fn rivers_e1_b_vectors_match_web() {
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
    // nadpisania `seaDist` zapisane w wektorach jako [klucz, wartosc]
    let with_over = |sd: &HashMap<String, i64>, keys: &[String], over: &Value| {
        let mut out = sd.clone();
        for o in over.as_array().unwrap() {
            out.insert(dk(keys, &o[0]), o[1].as_i64().unwrap());
        }
        out
    };

    let mut nontrivial: std::collections::BTreeMap<String, usize> = Default::default();
    let mut bump = |k: &str| *nontrivial.entry(k.to_string()).or_default() += 1;
    let mut counts: std::collections::BTreeMap<String, usize> = Default::default();

    for c in root["cases"].as_array().unwrap() {
        let f = c["fn"].as_str().unwrap().to_string();
        *counts.entry(f.clone()).or_default() += 1;
        match f.as_str() {
            "rounds" => {
                let dry: Vec<i64> = PROFILES
                    .iter()
                    .map(|&p| dry_patch_enforce_max_rounds(p))
                    .collect();
                let mop: Vec<i64> = PROFILES.iter().map(|&p| proximity_mop_rounds(p)).collect();
                assert_eq!(dry, i64s(&c["dry"]), "dryPatchEnforceMaxRounds");
                assert_eq!(mop, i64s(&c["mop"]), "proximityMopRounds");
            }
            "avg" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let sd = with_over(
                    &build_sea_distance_field(&sc.def.rec),
                    &sc.def.keys,
                    &c["over"],
                );
                let cells = cell_pairs(&c["cells"]);
                let v = river_grid_cell_avg_sea_dist(&cells, &sd);
                assert_eq!(
                    v.to_bits(),
                    c["v"].as_str().unwrap().parse::<f64>().unwrap().to_bits(),
                    "riverGridCellAvgSeaDist"
                );
                if cells.is_empty() {
                    bump("avg_empty");
                }
                if v > 0.0 {
                    bump("avg_pos");
                }
            }
            "eligible" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let sd = with_over(
                    &build_sea_distance_field(&sc.def.rec),
                    &sc.def.keys,
                    &c["over"],
                );
                let land = cell_pairs(&c["land"]);
                let ok = cell_eligible_for_river_placement(&land, &sd, c["minInland"].as_i64());
                assert_eq!(
                    i64::from(ok),
                    c["ok"].as_i64().unwrap(),
                    "cellEligibleForRiverPlacement"
                );
                bump(if ok {
                    "eligible_true"
                } else {
                    "eligible_false"
                });
            }
            "prox" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let mass = mass_of(&sc.def, &c["mass"]);
                let allow = c["allow"].as_bool().unwrap_or(true);
                let st = compute_river_proximity_stats(&mass, &sc.def.rec, allow);
                assert_eq!(st.max_dist, c["maxDist"].as_i64().unwrap(), "maxDist");
                assert_eq!(
                    triple(st.farthest.map(|f| (f.q, f.r, f.dist))),
                    c["far"],
                    "farthest"
                );
                assert_eq!(
                    max_land_hex_distance_to_river(&mass, &sc.def.rec, allow),
                    c["mx"].as_i64().unwrap(),
                    "maxLandHexDistanceToRiver"
                );
                assert_eq!(
                    triple(
                        find_farthest_land_from_river(&mass, &sc.def.rec)
                            .map(|f| (f.q, f.r, f.dist))
                    ),
                    c["far2"],
                    "findFarthestLandFromRiver"
                );
                if st.max_dist == 999 {
                    bump("prox_norivers");
                } else if st.max_dist > 3 {
                    bump("prox_big");
                }
                bump(match c["allow"].as_bool() {
                    Some(true) => "prox_allow_true",
                    Some(false) => "prox_allow_false",
                    None => "prox_allow_undef",
                });
            }
            "coverage" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let mass = mass_of(&sc.def, &c["mass"]);
                let cs = c["cs"].as_i64().unwrap();
                let sd = (c["useSd"].as_i64().unwrap() != 0).then(|| {
                    with_over(
                        &build_sea_distance_field(&sc.def.rec),
                        &sc.def.keys,
                        &c["over"],
                    )
                });
                let hx = (c["useHx"].as_i64().unwrap() != 0).then_some(&sc.def.rec);
                let kinds: Option<Vec<RiverPathKind>> =
                    c["kinds"].is_array().then(|| kinds_of(&c["kinds"]));
                let a = assert_river_grid_coverage(&mass, &sc.paths, cs, sd.as_ref(), hx);
                assert_eq!(
                    i64::from(a),
                    c["assert"].as_i64().unwrap(),
                    "assertRiverGridCoverage"
                );
                let ratio = river_grid_coverage_ratio(
                    &mass,
                    &sc.paths,
                    cs,
                    sd.as_ref(),
                    kinds.as_deref(),
                    c["minRiverLen"].as_i64(),
                    hx,
                    c["minInlandCell"].as_i64(),
                );
                assert_eq!(
                    ratio.to_bits(),
                    c["ratio"]
                        .as_str()
                        .unwrap()
                        .parse::<f64>()
                        .unwrap()
                        .to_bits(),
                    "riverGridCoverageRatio"
                );
                assert_eq!(
                    count_river_grid_cells_needed(&mass, cs),
                    c["need"].as_i64().unwrap(),
                    "countRiverGridCellsNeeded"
                );
                bump(if a {
                    "coverage_assert_true"
                } else {
                    "coverage_assert_false"
                });
                if ratio > 0.0 && ratio < 1.0 {
                    bump("coverage_ratio_frac");
                }
            }
            "bfs" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let mass: HashSet<String> = mass_of(&sc.def, &c["mass"]).into_iter().collect();
                let rk: HashSet<String> = dks(&sc.def.keys, &c["rk"]).into_iter().collect();
                let s = i64s(&c["s"]);
                let res = bfs_nearest_river_hex_on_lowland(
                    &sc.def.rec,
                    s[0],
                    s[1],
                    &rk,
                    &mass,
                    c["maxDist"].as_i64().unwrap(),
                    c["allow"].as_bool().unwrap_or(false),
                );
                assert_eq!(
                    triple(res.map(|f| (f.q, f.r, f.dist))),
                    c["res"],
                    "bfsNearestRiverHexOnLowland"
                );
                if res.is_some() {
                    bump("bfs_found");
                    if c["allow"].as_bool() == Some(true) {
                        bump("bfs_found_allow");
                    }
                } else {
                    bump("bfs_null");
                }
            }
            "subdivide" => {
                let mut sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let (w, h) = dims(sc.m);
                let o = &c["o"];
                let keys = sc.def.keys.clone();
                let mass_keys = mass_of(&sc.def, &c["mass"]);
                let mass_set: HashSet<String> = mass_keys.iter().cloned().collect();
                let cache: Option<HashSet<String>> = c["cache"]
                    .is_array()
                    .then(|| dks(&keys, &c["cache"]).into_iter().collect());
                let used0: HashSet<String> = dks(&keys, &c["used0"]).into_iter().collect();
                let comp = cell_pairs(&c["comp"]);
                let has_medium = c["hasMedium"].as_i64().unwrap() != 0;
                let has_short = c["hasShort"].as_i64().unwrap() != 0;
                let fs = &c["f"];
                let use_rand = fs["useRand"].as_bool().unwrap();
                let fmod = fs["mod"].as_i64().unwrap();
                let foff = fs["off"].as_i64().unwrap();
                let log: PushLog = Rc::new(RefCell::new(Vec::new()));
                let before = snapshot(&sc.def);
                let run = run_ctx(&mut sc, w, h, o, &mass_keys, cache, used0, |ctx| {
                    let mut p_main = make_pusher(RiverPathKind::Main, &log);
                    let mut p_trib = make_pusher(RiverPathKind::Tributary, &log);
                    let mut p_med = make_pusher(RiverPathKind::Medium, &log);
                    let mut p_short = make_pusher(RiverPathKind::Short, &log);
                    let mut pushers = GridPushers {
                        main: &mut p_main,
                        tributary: &mut p_trib,
                        medium: if has_medium { Some(&mut p_med) } else { None },
                        short: if has_short { Some(&mut p_short) } else { None },
                    };
                    let mut n = 0i64;
                    let flog = Rc::clone(&log);
                    let mut force = |ctx: &mut GridSourcePlaceCtx<'_>,
                                     land: &[(i64, i64)],
                                     mass: &HashSet<String>|
                     -> bool {
                        let idx = n;
                        n += 1;
                        if use_rand {
                            (ctx.rand)();
                        }
                        let (lq, lr) = land.first().copied().unwrap_or((0, 0));
                        let ok = fmod > 0 && (idx * 5 + lq + lr + foff) % fmod == 0;
                        let flat: Vec<Value> = land
                            .iter()
                            .flat_map(|&(q, r)| [json!(q), json!(r)])
                            .collect();
                        flog.borrow_mut()
                            .push(json!(["force", flat, mass.len(), i64::from(ok)]));
                        ok
                    };
                    try_subdivide_dry_patch(ctx, &mut pushers, &comp, &mass_set, &mut force)
                });
                assert_eq!(
                    i64::from(run.ret),
                    c["ret"].as_i64().unwrap(),
                    "trySubdivideDryPatch"
                );
                assert_eq!(
                    run.rand_calls as u64,
                    c["rc"].as_u64().unwrap(),
                    "subdivide: rand()"
                );
                assert_eq!(
                    Value::Array(log.borrow().clone()),
                    c["log"],
                    "subdivide: log wywolan"
                );
                assert_eq!(
                    paths_json(&run.paths),
                    *c["paths"].as_array().unwrap(),
                    "subdivide: sciezki"
                );
                let got_kinds: Vec<&str> = run.kinds.iter().map(|k| kind_str(*k)).collect();
                let exp_kinds: Vec<&str> = c["kinds"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .map(|k| k.as_str().unwrap())
                    .collect();
                assert_eq!(got_kinds, exp_kinds, "subdivide: rodzaje");
                assert_eq!(
                    sorted_set(&run.used),
                    dks(&keys, &c["used"]),
                    "subdivide: used"
                );
                let after = snapshot(&sc.def);
                assert_eq!(pack_diff(&before, &after), c["d"], "subdivide: diff rzek");
                if run.ret {
                    bump("subdivide_ok");
                }
                let nforce = log
                    .borrow()
                    .iter()
                    .filter(|l| l[0].as_str() == Some("force"))
                    .count();
                if nforce > 1 {
                    bump("subdivide_multi_force");
                }
                if log
                    .borrow()
                    .iter()
                    .any(|l| l[0].as_str() == Some("force") && l[3].as_i64() == Some(1))
                {
                    bump("subdivide_force_ok");
                }
                if log
                    .borrow()
                    .iter()
                    .any(|l| l[0].as_str() != Some("force") && l[4].as_i64() == Some(1))
                {
                    bump("subdivide_push_acc");
                }
                if comp.len() >= 6 {
                    bump("subdivide_comp_big");
                }
            }
            "interior" => {
                let mut sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let (w, h) = dims(sc.m);
                let o = &c["o"];
                let keys = sc.def.keys.clone();
                let mass_keys = mass_of(&sc.def, &c["mass"]);
                let cache: Option<HashSet<String>> = c["cache"]
                    .is_array()
                    .then(|| dks(&keys, &c["cache"]).into_iter().collect());
                let used0: HashSet<String> = dks(&keys, &c["used0"]).into_iter().collect();
                let params = params_of(&c["params"]);
                assert_eq!(
                    params,
                    resolve_river_map_params(tier_of(c["tier"].as_str().unwrap()), w, h),
                    "resolveRiverMapParams"
                );
                let pv = c["pv"].as_str().unwrap().to_string();
                let has_cache = c["hasCache"].as_i64().unwrap() != 0;
                let base_max_len = c["baseMaxLen"].as_i64().unwrap();
                let with_cb = c["withCb"].as_i64().unwrap() != 0;
                let log: PushLog = Rc::new(RefCell::new(Vec::new()));
                let mut attempts = 0usize;
                let before = snapshot(&sc.def);
                let run = run_ctx(&mut sc, w, h, o, &mass_keys, cache, used0, |ctx| {
                    let sd = ctx.sea_dist;
                    let mut cb = || attempts += 1;
                    let cbref: Option<&mut dyn FnMut()> =
                        if with_cb { Some(&mut cb) } else { None };
                    let mut dummy: HashSet<String> = HashSet::new();
                    let mut test_push = make_pusher(RiverPathKind::Main, &log);
                    let rej_log = Rc::clone(&log);
                    let mut rej_push = move |_: &mut GridSourcePlaceCtx<'_>,
                                             path: &[RiverCoord],
                                             sq: i64,
                                             sr: i64|
                          -> bool {
                        rej_log
                            .borrow_mut()
                            .push(json!(["main", flat_out(path), sq, sr, 0]));
                        false
                    };
                    let mut real_push = |ctx: &mut GridSourcePlaceCtx<'_>,
                                         path: &[RiverCoord],
                                         sq: i64,
                                         sr: i64|
                     -> bool {
                        push_main_like_web(has_cache, ctx, &mut dummy, path, sq, sr)
                    };
                    let push: &mut GridPushFn<'_> = match pv.as_str() {
                        "test" => &mut test_push,
                        "rej" => &mut rej_push,
                        "real" => &mut real_push,
                        other => panic!("pusher {other}"),
                    };
                    ensure_pangea_interior_main_rivers(
                        &mass_keys,
                        sd,
                        ctx,
                        &params,
                        base_max_len,
                        cbref,
                        push,
                    )
                });
                assert_eq!(
                    run.ret as u64,
                    c["placed"].as_u64().unwrap(),
                    "ensurePangeaInteriorMainRivers: placed"
                );
                if with_cb {
                    assert_eq!(
                        attempts as u64,
                        c["attempts"].as_u64().unwrap(),
                        "interior: onAttempt"
                    );
                }
                assert_eq!(
                    run.rand_calls as u64,
                    c["rc"].as_u64().unwrap(),
                    "interior: rand()"
                );
                assert_eq!(
                    Value::Array(log.borrow().clone()),
                    c["log"],
                    "interior: wywolania pushMain"
                );
                assert_eq!(
                    paths_json(&run.paths),
                    *c["paths"].as_array().unwrap(),
                    "interior: sciezki"
                );
                let got_kinds: Vec<&str> = run.kinds.iter().map(|k| kind_str(*k)).collect();
                let exp_kinds: Vec<&str> = c["kinds"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .map(|k| k.as_str().unwrap())
                    .collect();
                assert_eq!(got_kinds, exp_kinds, "interior: rodzaje");
                assert_eq!(
                    sorted_set(&run.used),
                    dks(&keys, &c["used"]),
                    "interior: used"
                );
                let cache_out = run.cache_out.as_ref().map(sorted_set);
                let exp_cache = c["cacheOut"].is_array().then(|| dks(&keys, &c["cacheOut"]));
                assert_eq!(cache_out, exp_cache, "interior: mainKeysCache");
                let after = snapshot(&sc.def);
                assert_eq!(pack_diff(&before, &after), c["d"], "interior: diff rzek");
                if run.ret > 0 {
                    bump("interior_some");
                }
                if run.ret > 1 {
                    bump("interior_multi");
                }
                if with_cb {
                    bump("interior_cb");
                }
                bump(&format!("interior_pv_{pv}"));
                if attempts > 0 && pv == "rej" {
                    bump("interior_rej_attempts");
                }
            }
            "refill" => {
                let mut sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let (w, h) = dims(sc.m);
                let params = params_of(&c["params"]);
                assert_eq!(
                    params,
                    resolve_river_map_params(tier_of(c["tier"].as_str().unwrap()), w, h),
                    "resolveRiverMapParams"
                );
                let (mut rand, n) = counted(c["seed"].as_u64().unwrap() as u32);
                let before = snapshot(&sc.def);
                let mut paths = sc.paths.clone();
                let mut kinds = sc.kinds.clone();
                let placed = refill_main_river_coast_mouth_gaps_on_map(
                    &mut sc.def.rec,
                    w,
                    h,
                    &mut paths,
                    &mut kinds,
                    &mut rand,
                    &params,
                    c["minLen"].as_i64(),
                );
                assert_eq!(
                    placed as u64,
                    c["placed"].as_u64().unwrap(),
                    "refill: placed"
                );
                assert_eq!(n.get() as u64, c["rc"].as_u64().unwrap(), "refill: rand()");
                assert_eq!(
                    paths_json(&paths),
                    *c["paths"].as_array().unwrap(),
                    "refill: sciezki"
                );
                let got_kinds: Vec<&str> = kinds.iter().map(|k| kind_str(*k)).collect();
                let exp_kinds: Vec<&str> = c["kinds"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .map(|k| k.as_str().unwrap())
                    .collect();
                assert_eq!(got_kinds, exp_kinds, "refill: rodzaje");
                let after = snapshot(&sc.def);
                assert_eq!(pack_diff(&before, &after), c["d"], "refill: diff rzek");
                if n.get() > 0 {
                    bump("refill_isle_rand_used");
                }
                if placed > 0 {
                    bump("refill_isle_placed");
                }
            }
            other => panic!("nieznana funkcja {other}"),
        }
    }

    eprintln!("przypadki: {counts:?}");
    eprintln!("nietrywialne: {nontrivial:?}");
    let nt = |k: &str| nontrivial.get(k).copied().unwrap_or(0);
    assert!(nt("avg_empty") >= 5 && nt("avg_pos") >= 100);
    assert!(nt("eligible_true") >= 50 && nt("eligible_false") >= 50);
    assert!(nt("prox_norivers") >= 5 && nt("prox_big") >= 100);
    assert!(
        nt("prox_allow_true") >= 30 && nt("prox_allow_false") >= 30 && nt("prox_allow_undef") >= 30
    );
    assert!(nt("coverage_assert_true") >= 50 && nt("coverage_assert_false") >= 50);
    assert!(nt("coverage_ratio_frac") >= 100);
    assert!(nt("bfs_found") >= 100 && nt("bfs_null") >= 50 && nt("bfs_found_allow") >= 20);
    assert!(nt("subdivide_ok") >= 50 && nt("subdivide_multi_force") >= 20);
    assert!(nt("subdivide_force_ok") >= 20 && nt("subdivide_push_acc") >= 20);
    assert!(nt("subdivide_comp_big") >= 50);
    assert!(nt("interior_some") >= 5 && nt("interior_multi") >= 3);
    for pv in ["test", "real", "rej"] {
        assert!(nt(&format!("interior_pv_{pv}")) >= 3, "interior_pv_{pv}");
    }
    assert!(nt("interior_cb") >= 5 && nt("interior_rej_attempts") >= 1);
    assert!(nt("refill_isle_rand_used") >= 10);
}
