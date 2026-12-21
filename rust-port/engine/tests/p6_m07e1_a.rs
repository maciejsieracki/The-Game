//! P6.M07E1-A - `rivers_e1::{place, perf}` + helpery komorek wzgledem wektorow z URUCHOMIONEGO weba
//! (pin `07d2fbd72`). Temat wlasciciel: R-RUSTPORT-P6-M07E1-RZEKI-E1-UZUPELNIENIA-Q1
//! (realizacja R-CLAUDE-MAPGEN-M07E1-A-20261221). Zakres: gen-helpers.ts :9715-:10194 + :10473.
//! Wektory: `p6_m07e1_vectors/web-rivers-e1-a.json` (generator w repo: `gen_e1_a_vectors.mjs`; 3 ziarna:
//! mapy 9x9 + "kontynenty" 30x22 na ziarno, dodatkowo mapy 168x120, 76x52 i 230x165 (large-map perf)).
//! Format jak w M07D-B: `maps[m] = {w, h, h_, rz}`, `scenes[i]` = mapa + diff rzek + sciezki/rodzaje,
//! `cases[]` z polem `fn`; klucze "q,r" w wynikach to indeksy na liscie heksow mapy albo tekst;
//! `mass = null` = caly lad w kolejnosci mapy. `rand()` = mulberry32 z ziarna przypadku; licznik
//! wywolan (`rc`) musi sie zgadzac z webem. Domkniecia `ctx.push*` weba to deterministyczne funkcje
//! testowe (po obu stronach te same).

use std::cell::{Cell, RefCell};
use std::collections::HashSet;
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
use civ_engine::domain::mapgen::rivers_d::coast_gap::{add_path_keys_to_set, PushMainFn};
use civ_engine::domain::mapgen::rivers_d::grid::{
    is_path_too_close_to_river_hexes, GridPlaceMode, GridSeaBufferOpts, GridSourcePlaceCtx,
    GridTraceBase,
};
use civ_engine::domain::mapgen::rivers_d::RiverPathKind;
use civ_engine::domain::mapgen::rivers_e1::perf::{
    build_river_perf_ctx, effective_feeder_passes, effective_top_up_passes, idle_break_limit,
    mass_river_coverage_passes, pangea_bootstrap_max_consecutive_fails,
    pangea_bootstrap_mouth_min_sep, pangea_bootstrap_river_target, pangea_coast_river_growth_cap,
    pangea_max_grid_cells_to_process, river_aggressive_perf, river_proximity_max_rounds,
    river_round_profile, RiverRoundProfile,
};
use civ_engine::domain::mapgen::rivers_e1::place::{
    collect_coast_mouth_candidates, expand_river_source_candidates,
    refill_main_river_coast_mouth_gaps_on_map, set_mass_river_targets, try_place_grid_source,
    try_place_main_river_from_coast, GridPushers,
};
use civ_engine::domain::mapgen::rivers_e1::{
    cell_has_main_river, cell_has_main_river_source, cell_has_river_source,
    land_mass_has_main_river, min_land_hexes_for_river_cell, river_proximity_enforce_target,
    river_proximity_max_dist,
};
use civ_engine::domain::mapgen::terrain_class::{HexRecord, TerrainHex};
use serde_json::{json, Value};

const WEB: &str = include_str!("p6_m07e1_vectors/web-rivers-e1-a.json");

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

fn prof_of(s: &str) -> RiverRoundProfile {
    match s {
        "normal" => RiverRoundProfile::Normal,
        "large-map" => RiverRoundProfile::LargeMap,
        "huge-mass" => RiverRoundProfile::HugeMass,
        "pangea" => RiverRoundProfile::Pangea,
        other => panic!("profil {other}"),
    }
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

fn f64_str(v: &Value) -> f64 {
    v.as_str().unwrap().parse().unwrap()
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
        area_scale: f("areaScale"),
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

#[test]
fn rivers_e1_a_vectors_match_web() {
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

    let mut nontrivial: std::collections::BTreeMap<String, usize> = Default::default();
    let mut bump = |k: &str| *nontrivial.entry(k.to_string()).or_default() += 1;
    let mut counts: std::collections::BTreeMap<String, usize> = Default::default();

    for c in root["cases"].as_array().unwrap() {
        let f = c["fn"].as_str().unwrap().to_string();
        *counts.entry(f.clone()).or_default() += 1;
        match f.as_str() {
            "perf" => {
                let masses: Vec<Vec<String>> = i64s(&c["masses"])
                    .iter()
                    .map(|&n| vec![String::new(); n as usize])
                    .collect();
                let area = c["area"].as_f64().unwrap();
                let perf = build_river_perf_ctx(&masses, area);
                let ec = i64s(&c["ctx"]);
                assert_eq!(
                    i64::from(perf.pangea_single_mass),
                    ec[0],
                    "pangeaSingleMass"
                );
                assert_eq!(i64::from(perf.large_map_perf), ec[1], "largeMapPerf");
                assert_eq!(perf.total_land_hexes as i64, ec[2], "totalLandHexes");
                assert_eq!(perf.max_mass_size as i64, ec[3], "maxMassSize");
                let size = c["size"].as_u64().unwrap() as usize;
                let base = c["base"].as_i64().unwrap();
                let prof = river_round_profile(size, &perf);
                assert_eq!(
                    prof,
                    prof_of(c["prof"].as_str().unwrap()),
                    "riverRoundProfile"
                );
                let idle: Vec<i64> = PROFILES
                    .iter()
                    .map(|&p| idle_break_limit(p, size))
                    .collect();
                assert_eq!(idle, i64s(&c["idle"]), "idleBreakLimit");
                assert_eq!(
                    idle_break_limit(prof, size),
                    c["idleProf"].as_i64().unwrap()
                );
                let passes: Vec<i64> = PROFILES
                    .iter()
                    .map(|&p| mass_river_coverage_passes(size, p))
                    .collect();
                assert_eq!(passes, i64s(&c["passes"]), "massRiverCoveragePasses");
                assert_eq!(
                    mass_river_coverage_passes(size, RiverRoundProfile::Normal),
                    c["passesDef"].as_i64().unwrap()
                );
                assert_eq!(
                    mass_river_coverage_passes(size, prof),
                    c["passesProf"].as_i64().unwrap()
                );
                let rounds: Vec<i64> = PROFILES
                    .iter()
                    .map(|&p| river_proximity_max_rounds(size, p))
                    .collect();
                assert_eq!(rounds, i64s(&c["rounds"]), "riverProximityMaxRounds");
                assert_eq!(
                    river_proximity_max_rounds(size, RiverRoundProfile::Normal),
                    c["roundsDef"].as_i64().unwrap()
                );
                assert_eq!(
                    river_proximity_max_rounds(size, prof),
                    c["roundsProf"].as_i64().unwrap()
                );
                assert_eq!(
                    effective_top_up_passes(base, &perf),
                    c["topUp"].as_i64().unwrap()
                );
                assert_eq!(
                    effective_feeder_passes(base, &perf),
                    c["feeder"].as_i64().unwrap()
                );
                assert_eq!(
                    i64::from(river_aggressive_perf(&perf)),
                    c["aggr"].as_i64().unwrap()
                );
                bump(&format!("perf_prof_{}", c["prof"].as_str().unwrap()));
            }
            "pangea" => {
                let area = c["area"].as_f64().unwrap();
                let land = c["land"].as_u64().unwrap_or(0) as usize;
                assert_eq!(
                    pangea_bootstrap_river_target(area, land),
                    c["target"].as_i64().unwrap(),
                    "pangeaBootstrapRiverTarget"
                );
                let cell = c["cell"].as_i64().unwrap();
                let grid = pangea_max_grid_cells_to_process(&HashSet::new(), cell, 1, area);
                assert!(grid.is_infinite() && c["grid"].as_str() == Some("Infinity"));
                assert_eq!(
                    pangea_bootstrap_max_consecutive_fails(area),
                    c["fails"].as_i64().unwrap()
                );
                let sep = pangea_bootstrap_mouth_min_sep(
                    c["w"].as_i64().unwrap(),
                    c["h"].as_i64().unwrap(),
                );
                assert_eq!(
                    sep,
                    c["sep"].as_i64().unwrap(),
                    "pangeaBootstrapMouthMinSep"
                );
                bump(&format!("pangea_sep_{sep}"));
                assert_eq!(
                    pangea_coast_river_growth_cap(
                        c["baseMaxLen"].as_i64().unwrap(),
                        c["minDim"].as_i64().unwrap()
                    ),
                    c["cap"].as_i64().unwrap(),
                    "pangeaCoastRiverGrowthCap"
                );
                assert_eq!(
                    min_land_hexes_for_river_cell(cell),
                    c["minLand"].as_i64().unwrap()
                );
                assert_eq!(river_proximity_max_dist(cell), c["prox"].as_i64().unwrap());
                assert_eq!(
                    river_proximity_enforce_target(cell),
                    c["enforce"].as_i64().unwrap()
                );
            }
            "cells" => {
                let sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let cell = cell_pairs(&c["cell"]);
                let mass = dks(&sc.def.keys, &c["massArg"]);
                let o = &c["out"];
                let got_mass = land_mass_has_main_river(&mass, &sc.paths, &sc.kinds);
                assert_eq!(
                    i64::from(got_mass),
                    o["mass"].as_i64().unwrap(),
                    "landMassHasMainRiver"
                );
                let got_src = cell_has_main_river_source(&cell, &sc.paths, &sc.kinds);
                assert_eq!(
                    i64::from(got_src),
                    o["src"].as_i64().unwrap(),
                    "cellHasMainRiverSource"
                );
                assert_eq!(
                    i64::from(cell_has_main_river(&cell, &sc.paths, &sc.kinds)),
                    o["dep"].as_i64().unwrap(),
                    "cellHasMainRiver"
                );
                let any = cell_has_river_source(&cell, &sc.paths);
                assert_eq!(
                    i64::from(any),
                    o["anyMain"].as_i64().unwrap(),
                    "cellHasRiverSource"
                );
                bump(if got_mass {
                    "cells_mass_true"
                } else {
                    "cells_mass_false"
                });
                bump(if got_src {
                    "cells_src_true"
                } else {
                    "cells_src_false"
                });
                if any {
                    bump("cells_any_true");
                }
            }
            "expand" => {
                let m = c["m"].as_u64().unwrap() as usize;
                let def = build_map(&map_defs[m]);
                let mass: HashSet<String> = mass_of(&def, &c["mass"]).into_iter().collect();
                let land = cell_pairs(&c["land"]);
                let radius = c["radius"].as_i64().unwrap_or(2);
                let out = expand_river_source_candidates(&land, &mass, radius);
                assert_eq!(out, cell_pairs(&c["out"]), "expandRiverSourceCandidates");
                if out.len() > land.len() {
                    bump("expand_grew");
                }
            }
            "mouths" => {
                let m = c["m"].as_u64().unwrap() as usize;
                let def = build_map(&map_defs[m]);
                let mut sea = build_sea_distance_field(&def.rec);
                for k in dks(&def.keys, &c["drop"]) {
                    sea.remove(&k);
                }
                let cells = cell_pairs(&c["cells"]);
                let max_sea = c["maxSea"].as_i64().unwrap_or(2);
                let out = collect_coast_mouth_candidates(&cells, &def.rec, &sea, max_sea);
                let got: Vec<Vec<i64>> = out.iter().map(|x| vec![x.q, x.r, x.d]).collect();
                let exp: Vec<Vec<i64>> = c["out"].as_array().unwrap().iter().map(i64s).collect();
                assert_eq!(got, exp, "collectCoastMouthCandidates");
                if !got.is_empty() {
                    bump("mouths_nonempty");
                }
            }
            "targets" => {
                let m = c["m"].as_u64().unwrap() as usize;
                let def = build_map(&map_defs[m]);
                let mass = mass_of(&def, &c["mass"]);
                let t = set_mass_river_targets(&def.rec, &mass);
                match (&t.centroid, c["centroid"].as_array()) {
                    (None, None) => bump("targets_null"),
                    (Some((q, r)), Some(e)) => {
                        assert_eq!(q.to_bits(), f64_str(&e[0]).to_bits(), "centroid.q");
                        assert_eq!(r.to_bits(), f64_str(&e[1]).to_bits(), "centroid.r");
                        bump("targets_some");
                    }
                    other => panic!("centroid: {other:?}"),
                }
                match (&t.center_square, c["square"].is_null()) {
                    (None, true) => {}
                    (Some(sq), false) => {
                        let e = &c["square"];
                        assert_eq!(
                            sq.keys().to_vec(),
                            dks(&def.keys, &e["keys"]),
                            "square.keys"
                        );
                        let bb = i64s(&e["bbox"]);
                        assert_eq!(
                            (sq.bbox.q_min, sq.bbox.q_max, sq.bbox.r_min, sq.bbox.r_max),
                            (bb[0] as f64, bb[1] as f64, bb[2] as f64, bb[3] as f64),
                            "square.bbox"
                        );
                        let ce = e["centroid"].as_array().unwrap();
                        assert_eq!(sq.centroid.0.to_bits(), f64_str(&ce[0]).to_bits());
                        assert_eq!(sq.centroid.1.to_bits(), f64_str(&ce[1]).to_bits());
                        bump("targets_square");
                    }
                    other => panic!("square: {other:?}"),
                }
            }
            "from_coast" => {
                let mut sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let (w, h) = dims(sc.m);
                let o = &c["o"];
                let keys = sc.def.keys.clone();
                let mass_keys: Vec<String> = mass_of(&sc.def, &c["mass"]);
                let variant = c["variant"].as_str().unwrap().to_string();
                let has_cache = variant == "alias" || variant == "sep";
                let cache: Option<HashSet<String>> = c["cache"]
                    .is_array()
                    .then(|| dks(&keys, &c["cache"]).into_iter().collect());
                let mut arg: Option<HashSet<String>> = c["arg"]
                    .is_array()
                    .then(|| dks(&keys, &c["arg"]).into_iter().collect());
                let land = cell_pairs(&c["land"]);
                let mass_set: HashSet<String> = mass_keys.iter().cloned().collect();
                let soft = c["soft"].as_u64().map(|v| v as usize);
                let before = snapshot(&sc.def);
                let run = run_ctx(&mut sc, w, h, o, &mass_keys, cache, HashSet::new(), |ctx| {
                    let mut push = |ctx: &mut GridSourcePlaceCtx<'_>,
                                    mk: &mut HashSet<String>,
                                    path: &[RiverCoord],
                                    sq: i64,
                                    sr: i64| {
                        push_main_like_web(has_cache, ctx, mk, path, sq, sr)
                    };
                    let push_ref: &mut PushMainFn<'_> = &mut push;
                    try_place_main_river_from_coast(
                        ctx,
                        &land,
                        &mass_set,
                        arg.as_mut(),
                        soft,
                        push_ref,
                    )
                });
                assert_eq!(
                    i64::from(run.ret),
                    c["ok"].as_i64().unwrap(),
                    "{variant}: ok"
                );
                assert_eq!(
                    run.rand_calls as u64,
                    c["rc"].as_u64().unwrap(),
                    "{variant}: rand()"
                );
                assert_eq!(
                    paths_json(&run.paths),
                    *c["paths"].as_array().unwrap(),
                    "{variant}: sciezki"
                );
                let got_kinds: Vec<&str> = run.kinds.iter().map(|k| kind_str(*k)).collect();
                let exp_kinds: Vec<&str> = c["kinds"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .map(|k| k.as_str().unwrap())
                    .collect();
                assert_eq!(got_kinds, exp_kinds, "{variant}: rodzaje");
                assert_eq!(
                    sorted_set(&run.used),
                    dks(&keys, &c["used"]),
                    "{variant}: used"
                );
                let exp_cache = c["cacheOut"].is_array().then(|| dks(&keys, &c["cacheOut"]));
                assert_eq!(
                    run.cache_out.as_ref().map(sorted_set),
                    exp_cache,
                    "{variant}: cache"
                );
                let exp_arg = c["argOut"].is_array().then(|| dks(&keys, &c["argOut"]));
                assert_eq!(arg.as_ref().map(sorted_set), exp_arg, "{variant}: arg");
                let after = snapshot(&sc.def);
                assert_eq!(pack_diff(&before, &after), c["d"], "{variant}: diff rzek");
                if run.ret {
                    bump("from_coast_ok");
                    bump(&format!("from_coast_ok_{variant}"));
                    if o["pangea"].as_bool().unwrap() {
                        bump("from_coast_pangea_ok");
                    }
                }
            }
            "grid_src" => {
                let mut sc = make_scene(c["sc"].as_u64().unwrap() as usize);
                let (w, h) = dims(sc.m);
                let o = &c["o"];
                let keys = sc.def.keys.clone();
                let mass_keys: Vec<String> = match &c["mass"] {
                    Value::Array(_) => dks(&keys, &c["mass"]),
                    _ => default_land(&sc.def),
                };
                let mass_set: Option<HashSet<String>> = if c["mass"].is_null() {
                    None
                } else {
                    Some(mass_keys.iter().cloned().collect())
                };
                let cache: Option<HashSet<String>> = c["cache"]
                    .is_array()
                    .then(|| dks(&keys, &c["cache"]).into_iter().collect());
                let used0: HashSet<String> = dks(&keys, &c["used0"]).into_iter().collect();
                let s = i64s(&c["s"]);
                let has_medium = c["hasMedium"].as_i64().unwrap() != 0;
                let has_short = c["hasShort"].as_i64().unwrap() != 0;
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
                    try_place_grid_source(ctx, &mut pushers, s[0], s[1], mass_set.as_ref())
                });
                assert_eq!(
                    i64::from(run.ret),
                    c["ret"].as_i64().unwrap(),
                    "tryPlaceGridSource"
                );
                assert_eq!(
                    run.rand_calls as u64,
                    c["rc"].as_u64().unwrap(),
                    "grid_src: rand()"
                );
                assert_eq!(
                    Value::Array(log.borrow().clone()),
                    c["log"],
                    "grid_src: wywolania push*"
                );
                assert_eq!(
                    paths_json(&run.paths),
                    *c["paths"].as_array().unwrap(),
                    "grid_src: sciezki"
                );
                let got_kinds: Vec<&str> = run.kinds.iter().map(|k| kind_str(*k)).collect();
                let exp_kinds: Vec<&str> = c["kinds"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .map(|k| k.as_str().unwrap())
                    .collect();
                assert_eq!(got_kinds, exp_kinds, "grid_src: rodzaje");
                assert_eq!(
                    sorted_set(&run.used),
                    dks(&keys, &c["used"]),
                    "grid_src: used"
                );
                let after = snapshot(&sc.def);
                assert_eq!(pack_diff(&before, &after), c["d"], "grid_src: diff rzek");
                if run.ret {
                    bump("grid_src_ok");
                    bump(&format!(
                        "grid_src_ok_{}",
                        o["mode"].as_str().unwrap_or("undef")
                    ));
                }
                for l in log.borrow().iter() {
                    bump(&format!(
                        "grid_src_push_{}_{}",
                        l[0].as_str().unwrap(),
                        if l[4].as_i64().unwrap() != 0 {
                            "acc"
                        } else {
                            "rej"
                        }
                    ));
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
                if placed > 0 {
                    bump("refill_some");
                }
                if placed > 1 {
                    bump("refill_multi");
                }
            }
            other => panic!("nieznana funkcja {other}"),
        }
    }

    eprintln!("przypadki: {counts:?}");
    eprintln!("nietrywialne: {nontrivial:?}");
    let nt = |k: &str| nontrivial.get(k).copied().unwrap_or(0);
    for p in ["pangea", "huge-mass", "normal", "large-map"] {
        assert!(nt(&format!("perf_prof_{p}")) >= 50, "profil {p}");
    }
    assert!(nt("pangea_sep_5") >= 30 && nt("pangea_sep_6") >= 30 && nt("pangea_sep_8") >= 30);
    assert!(nt("cells_mass_true") >= 50 && nt("cells_mass_false") >= 30);
    assert!(nt("cells_src_true") >= 50 && nt("cells_src_false") >= 50);
    assert!(nt("cells_any_true") >= 50);
    assert!(nt("expand_grew") >= 100);
    assert!(nt("mouths_nonempty") >= 100);
    assert!(nt("targets_some") >= 50 && nt("targets_null") >= 5 && nt("targets_square") >= 50);
    for v in ["alias", "sep", "none", "sepnocache"] {
        assert!(nt(&format!("from_coast_ok_{v}")) >= 20, "from_coast_ok_{v}");
    }
    assert!(nt("from_coast_pangea_ok") >= 20);
    assert!(nt("grid_src_ok") >= 100);
    for m in ["auto", "main-only", "medium", "short", "undef"] {
        assert!(nt(&format!("grid_src_ok_{m}")) >= 5, "grid_src_ok_{m}");
    }
    for k in [
        "main_acc",
        "main_rej",
        "tributary_acc",
        "tributary_rej",
        "medium_acc",
        "short_acc",
    ] {
        assert!(nt(&format!("grid_src_push_{k}")) >= 1, "push {k}");
    }
    assert!(nt("refill_some") >= 100 && nt("refill_multi") >= 100);
}
