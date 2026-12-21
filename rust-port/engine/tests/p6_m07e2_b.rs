//! P6.M07E2-B - `rivers_e2::generate` (generateRivers and its stage functions) against vectors from the RUN web code
//! (pin `07d2fbd72`, gen-helpers.ts :10981-:11928). Owner topic: R-RUSTPORT-P6-M07E2-RZEKI-E2-GENERATE-RIVERS-Q1
//! (realisation R-CLAUDE-MAPGEN-M07E2-B-20261221).
//!
//! Vectors: `p6_m07e2_b_vectors/web-rivers-e2-b.json` (generator in repo: `gen_e2_b_vectors.mjs`; 2 seeds x 3 world
//! types (pangea / kontynenty / wyspy) x 40x30 and 64x44 synthetic maps) and `web-rivers-e2-b-big.json` (168x120 maps,
//! 4 world/seed cases). `maps[m] = {type, w, h, h_ = [q, r, terrain]...}`; each case has `fn`, the case seed (`rand()` =
//! mulberry32, call counter `rc` must match), the result paths / kinds and the river mark diff `d` (`[hexIndex,
//! present, edgeCode]`). Per-function cases start from `RiverGenSetup` (web: the verbatim setup slice of
//! `generateRivers`), optionally after a base `generateRivers` run (`basePhase`, seed `seed ^ 0x55aa`).

use std::cell::Cell;
use std::collections::HashSet;
use std::rc::Rc;
use std::time::Instant;

use civ_engine::domain::map_generator::Terrain;
use civ_engine::domain::mapgen::params::{resolve_river_map_params, DensityTier, RiverGenPhase};
use civ_engine::domain::mapgen::rivers_a::RiverCoord;
use civ_engine::domain::mapgen::rivers_c::path::mark_river_path;
use civ_engine::domain::mapgen::rivers_d::grid::{GridPlaceMode, GridSourcePlaceCtx};
use civ_engine::domain::mapgen::rivers_d::RiverPathKind;
use civ_engine::domain::mapgen::rivers_e1::perf::RiverRoundProfile;
use civ_engine::domain::mapgen::rivers_e1::place::{
    set_mass_river_targets, try_place_grid_source, GridPushers,
};
use civ_engine::domain::mapgen::rivers_e2::generate::{
    bootstrap_main_rivers_from_coast, enforce_hard_river_grid_starts,
    ensure_mass_river_grid_coverage, ensure_river_grid_and_proximity, generate_phase1_main_rivers,
    generate_phase3_short_rivers, generate_rivers, list_unfilled_river_grid_cells, EnsureMassOpts,
    GenerateRiversOpts, HardGridStartArgs, RiverGenSetup,
};
use civ_engine::domain::mapgen::rivers_e2::{
    enforce_max_dry_lowland_patches, max_dry_lowland_patch_size, try_drain_dry_patch_from_relief,
    try_force_cell_river_connection,
};
use civ_engine::domain::mapgen::terrain_class::{HexRecord, TerrainHex};
use serde_json::{json, Value};

const WEB: &str = include_str!("p6_m07e2_b_vectors/web-rivers-e2-b.json");
const WEB_BIG: &str = include_str!("p6_m07e2_b_vectors/web-rivers-e2-b-big.json");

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

fn kind_of(s: &str) -> RiverPathKind {
    match s {
        "main" => RiverPathKind::Main,
        "medium" => RiverPathKind::Medium,
        "short" => RiverPathKind::Short,
        "tributary" => RiverPathKind::Tributary,
        other => panic!("unknown kind {other}"),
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

fn mode_of(v: &Value) -> Option<GridPlaceMode> {
    match v.as_str() {
        None => None,
        Some("main-only") => Some(GridPlaceMode::MainOnly),
        Some("medium") => Some(GridPlaceMode::Medium),
        Some("short") => Some(GridPlaceMode::Short),
        Some(other) => panic!("unknown placeMode {other}"),
    }
}

fn profile_of(v: &Value) -> Option<RiverRoundProfile> {
    match v.as_str() {
        None => None,
        Some("normal") => Some(RiverRoundProfile::Normal),
        Some("large-map") => Some(RiverRoundProfile::LargeMap),
        Some("huge-mass") => Some(RiverRoundProfile::HugeMass),
        Some("pangea") => Some(RiverRoundProfile::Pangea),
        Some(other) => panic!("unknown profile {other}"),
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

fn pairs(v: &Value) -> Vec<RiverCoord> {
    let flat: Vec<i64> = v
        .as_array()
        .unwrap()
        .iter()
        .map(|x| x.as_i64().unwrap())
        .collect();
    flat.chunks(2)
        .map(|c| RiverCoord::new(c[0], c[1]))
        .collect()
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

/// Result state of a case (paths, kinds, river diff, rand count) as JSON comparable with the web.
fn state_json(
    map: &MapDef,
    base: &Snap,
    paths: &[Vec<RiverCoord>],
    kinds: &[RiverPathKind],
    rc: usize,
) -> Value {
    json!({
        "paths": paths.iter().map(|p| flat_out(p)).collect::<Vec<_>>(),
        "kinds": kinds.iter().map(|k| kind_str(*k)).collect::<Vec<_>>(),
        "d": pack_diff(base, &snapshot(&map.keys, &map.rec)),
        "rc": rc,
    })
}

fn web_state(c: &Value) -> Value {
    json!({ "paths": c["paths"], "kinds": c["kinds"], "d": c["d"], "rc": c["rc"] })
}

/// Per-function setup (web `setupFor`): optional base `generateRivers`, then a fresh `RiverGenSetup` with the base
/// paths appended; returns the map (mutated by the base run), the snapshot before the tested call and the setup.
fn setup_for(map_def: &Value, c: &Value) -> (MapDef, Snap, RiverGenSetup) {
    let mut map = build_map(map_def);
    let tier = tier_of(c["tier"].as_str().unwrap());
    let seed = seed_of(c);
    let mut base_paths = Vec::new();
    let mut base_kinds = Vec::new();
    // web: phase3 cases always start after `generateRivers` in phase 'main+medium' (not recorded in the case).
    let base_phase = if c["fn"] == "phase3" {
        Some("main+medium")
    } else {
        c["basePhase"].as_str()
    };
    if let Some(bp) = base_phase {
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
        base_paths = res.paths;
        base_kinds = res.kinds;
    }
    let base = snapshot(&map.keys, &map.rec);
    let params = resolve_river_map_params(tier, map.w, map.h);
    let (min_len, max_len) = (params.min_len, params.max_len);
    let mut s = RiverGenSetup::new(&map.rec, map.w, map.h, params, min_len, max_len);
    s.river_paths.extend(base_paths);
    s.river_kinds.extend(base_kinds);
    (map, base, s)
}

/// Targeted case (web `tgtSetup`/`runTgt`): like [`setup_for`], plus `pre` main paths (marked with `markRiverPath`
/// before the snapshot and appended to the setup as `main`) and `preMark` paths (marked only, not in `riverPaths`).
fn tgt_setup(map_def: &Value, c: &Value) -> (MapDef, Snap, RiverGenSetup) {
    let mut map = build_map(map_def);
    let tier = tier_of(c["tier"].as_str().unwrap());
    let seed = seed_of(c);
    let mut base_paths = Vec::new();
    let mut base_kinds = Vec::new();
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
        base_paths = res.paths;
        base_kinds = res.kinds;
    }
    let list = |k: &str| -> Vec<Vec<RiverCoord>> {
        c[k].as_array()
            .map(|a| a.iter().map(pairs).collect())
            .unwrap_or_default()
    };
    let pre = list("pre");
    for p in &pre {
        mark_river_path(&mut map.rec, p);
    }
    for p in &list("preMark") {
        mark_river_path(&mut map.rec, p);
    }
    let base = snapshot(&map.keys, &map.rec);
    let params = resolve_river_map_params(tier, map.w, map.h);
    let (min_len, max_len) = (params.min_len, params.max_len);
    let mut s = RiverGenSetup::new(&map.rec, map.w, map.h, params, min_len, max_len);
    s.river_paths.extend(base_paths);
    s.river_kinds.extend(base_kinds);
    for p in pre {
        s.river_paths.push(p);
        s.river_kinds.push(RiverPathKind::Main);
    }
    (map, base, s)
}

/// Runs a targeted case (`fn: "tgt"`): `op` = force / drain / enforce_dry / ensure_prox with ctx overrides
/// (`maxLen`, `allowRelief`, `mode`).
fn run_tgt(map_def: &Value, c: &Value) -> (Value, Value) {
    let (mut map, base, mut s) = tgt_setup(map_def, c);
    let (mut rand, n) = counted(seed_of(c));
    let mi = c["mi"].as_u64().unwrap_or(0) as usize;
    let mass = s.masses[mi].clone();
    let mass_set: HashSet<String> = mass.iter().cloned().collect();
    let targets = set_mass_river_targets(&map.rec, &mass);
    let land: Vec<(i64, i64)> = c["land"]
        .as_array()
        .map(|a| {
            a.chunks(2)
                .map(|p| (p[0].as_i64().unwrap(), p[1].as_i64().unwrap()))
                .collect()
        })
        .unwrap_or_default();
    let mode = mode_of(&c["mode"]);
    let op = c["op"].as_str().unwrap();
    let sea = s.fields.sea_dist.clone();
    let ret: i64 = s.with_ctx(&mut map.rec, &mut rand, Some(&targets), |ctx, p| {
        ctx.place_mode = mode;
        if let Some(ml) = c["maxLen"].as_u64() {
            ctx.max_len = ml as usize;
        }
        if let Some(ar) = c["allowRelief"].as_bool() {
            ctx.allow_relief_traversal = Some(ar);
        }
        match op {
            "force" => i64::from(try_force_cell_river_connection(ctx, p, &land, &mass_set)),
            "drain" => i64::from(try_drain_dry_patch_from_relief(ctx, p, &land, &mass_set)),
            "enforce_dry" => {
                let prof = profile_of(&c["prof"]).unwrap_or(RiverRoundProfile::Normal);
                enforce_max_dry_lowland_patches(&mass, ctx, p, prof);
                max_dry_lowland_patch_size(&mass, &*ctx.hexes) as i64
            }
            "ensure_prox" => ensure_river_grid_and_proximity(
                ctx,
                p,
                &mass,
                c["cell"].as_i64().unwrap(),
                &sea,
                opt_i64(&c["prox"]),
                profile_of(&c["prof"]),
            ) as i64,
            other => panic!("unknown tgt op {other}"),
        }
    });
    let mut st = state_json(&map, &base, &s.river_paths, &s.river_kinds, n.get());
    st["ret"] = json!(ret);
    let mut w = web_state(c);
    w["ret"] = c["ret"].clone();
    (st, w)
}

fn opt_i64(v: &Value) -> Option<i64> {
    v.as_i64()
}

/// Runs one case; returns (rust json, web json).
fn run_case(maps: &[Value], c: &Value) -> (Value, Value) {
    let f = c["fn"].as_str().unwrap();
    let map_def = &maps[c["m"].as_u64().unwrap() as usize];
    match f {
        "generate" => {
            let mut map = build_map(map_def);
            let base = snapshot(&map.keys, &map.rec);
            let (mut rand, n) = counted(seed_of(c));
            let res = generate_rivers(
                &mut map.rec,
                map.w,
                map.h,
                &mut rand,
                &GenerateRiversOpts {
                    rivers_tier: Some(tier_of(c["tier"].as_str().unwrap())),
                    phase: Some(phase_of(c["phase"].as_str().unwrap())),
                    ..GenerateRiversOpts::default()
                },
            );
            (
                state_json(&map, &base, &res.paths, &res.kinds, n.get()),
                web_state(c),
            )
        }
        "unfilled" => {
            let (map, _, s) = setup_for(map_def, c);
            let mi = c["mi"].as_u64().unwrap() as usize;
            let cells = list_unfilled_river_grid_cells(
                &s.masses[mi],
                &map.rec,
                c["cellSize"].as_i64().unwrap(),
                &s.fields.sea_dist,
                opt_i64(&c["minInland"]),
            );
            let out: Vec<Value> = cells
                .iter()
                .map(|cell| {
                    Value::Array(
                        cell.iter()
                            .flat_map(|&(q, r)| [json!(q), json!(r)])
                            .collect(),
                    )
                })
                .collect();
            (json!({ "cells": out }), json!({ "cells": c["cells"] }))
        }
        "bootstrap" => {
            let (mut map, base, mut s) = setup_for(map_def, c);
            let (mut rand, n) = counted(seed_of(c));
            let Some(mass) = s.masses.first().cloned() else {
                panic!("no mass");
            };
            let targets = set_mass_river_targets(&map.rec, &mass);
            let max_rivers = c["maxRivers"].as_u64().map(|x| x as usize);
            let soft = c["soft"].as_u64().map(|x| x as usize);
            let mut attempts = 0usize;
            let sea = s.fields.sea_dist.clone();
            let placed = s.with_ctx(&mut map.rec, &mut rand, Some(&targets), |ctx, p| {
                ctx.place_mode = Some(GridPlaceMode::MainOnly);
                let mut on = || attempts += 1;
                bootstrap_main_rivers_from_coast(
                    ctx,
                    p,
                    &mass,
                    &sea,
                    max_rivers,
                    Some(&mut on),
                    soft,
                )
            });
            let mut st = state_json(&map, &base, &s.river_paths, &s.river_kinds, n.get());
            st["placed"] = json!(placed);
            st["attempts"] = json!(attempts);
            let mut w = web_state(c);
            w["placed"] = c["placed"].clone();
            w["attempts"] = c["attempts"].clone();
            (st, w)
        }
        "phase1" => {
            let (mut map, base, mut s) = setup_for(map_def, c);
            let (mut rand, n) = counted(seed_of(c));
            let masses: Vec<Vec<String>> = s.masses.iter().take(2).cloned().collect();
            let sea = s.fields.sea_dist.clone();
            let params = s.river_params;
            let perf = s.river_perf;
            let mut attempts = 0usize;
            let mut placed = Vec::new();
            for mass in &masses {
                let targets = set_mass_river_targets(&map.rec, mass);
                let mut on = || attempts += 1;
                placed.push(
                    s.with_ctx(&mut map.rec, &mut rand, Some(&targets), |ctx, p| {
                        generate_phase1_main_rivers(
                            ctx,
                            p,
                            mass,
                            &sea,
                            params.max_len,
                            &params,
                            &perf,
                            Some(&mut on),
                        )
                    }),
                );
            }
            let mut st = state_json(&map, &base, &s.river_paths, &s.river_kinds, n.get());
            st["placed"] = json!(placed);
            st["attempts"] = json!(attempts);
            let mut w = web_state(c);
            w["placed"] = c["placed"].clone();
            w["attempts"] = c["attempts"].clone();
            (st, w)
        }
        "ensure_mass" => {
            let (mut map, base, mut s) = setup_for(map_def, c);
            let (mut rand, n) = counted(seed_of(c));
            let mass = s.masses[0].clone();
            let mass_set: HashSet<String> = mass.iter().cloned().collect();
            let targets = set_mass_river_targets(&map.rec, &mass);
            let o = &c["o"];
            let opts = EnsureMassOpts {
                sparse_main_only: o["sparseMainOnly"].as_bool().unwrap_or(false),
                require_river_hex: o["requireRiverHex"].as_bool().unwrap_or(false),
                grid_stride: opt_i64(&o["gridStride"]),
                relief_source_bonus: o["reliefSourceBonus"].as_f64(),
                expand_source_radius: opt_i64(&o["expandSourceRadius"]),
                min_inland_from_sea: opt_i64(&o["minInlandFromSea"]),
                grid_ctx: o["gridCtx"].as_i64() == Some(1),
                accept_len: o["acceptLen"].as_u64().map(|x| x as usize),
                max_cells_to_process: o["maxCellsToProcess"].as_u64().map(|x| x as usize),
                skip_heavy_fallback: o["skipHeavyFallback"].as_bool().unwrap_or(false),
                coast_only_main: o["coastOnlyMain"].as_bool().unwrap_or(false),
            };
            let mode = mode_of(&c["mode"]);
            let cell = c["cell"].as_i64().unwrap();
            let sea = s.fields.sea_dist.clone();
            let placed = s.with_ctx(&mut map.rec, &mut rand, Some(&targets), |ctx, p| {
                ctx.place_mode = mode;
                let mut try_place = |cx: &mut GridSourcePlaceCtx<'_>,
                                     pp: &mut GridPushers<'_, '_>,
                                     q: i64,
                                     r: i64| {
                    try_place_grid_source(cx, pp, q, r, Some(&mass_set))
                };
                ensure_mass_river_grid_coverage(ctx, p, &mass, cell, &sea, &mut try_place, opts)
            });
            let mut st = state_json(&map, &base, &s.river_paths, &s.river_kinds, n.get());
            st["placed"] = json!(placed);
            let mut w = web_state(c);
            w["placed"] = c["placed"].clone();
            (st, w)
        }
        "phase3" => {
            let (mut map, base, mut s) = setup_for(map_def, c);
            let (mut rand, n) = counted(seed_of(c));
            let masses: Vec<Vec<String>> = s.masses.iter().take(2).cloned().collect();
            let sea = s.fields.sea_dist.clone();
            let params = s.river_params;
            let feeder_sep = s.feeder_min_source_sep;
            let passes = c["passes"].as_i64().unwrap();
            let mut placed = Vec::new();
            for mass in &masses {
                placed.push(s.with_ctx(&mut map.rec, &mut rand, None, |ctx, p| {
                    generate_phase3_short_rivers(
                        ctx,
                        p,
                        mass,
                        params.tributary_cell,
                        &sea,
                        params.feeder_min_len as usize,
                        feeder_sep,
                        passes,
                    )
                }));
            }
            let mut st = state_json(&map, &base, &s.river_paths, &s.river_kinds, n.get());
            st["placed"] = json!(placed);
            let mut w = web_state(c);
            w["placed"] = c["placed"].clone();
            (st, w)
        }
        "enforce_hard" => {
            let (mut map, base, mut s) = setup_for(map_def, c);
            let (mut rand, n) = counted(seed_of(c));
            let mi = c["mi"].as_u64().unwrap() as usize;
            let mass = s.masses[mi].clone();
            let targets = set_mass_river_targets(&map.rec, &mass);
            let a = &c["a"];
            let args = HardGridStartArgs {
                cell_size: a["cell"].as_i64().unwrap(),
                max_len: s.river_params.max_len,
                relief_source_bonus: a["relief"].as_f64().unwrap(),
                expand_source_radius: a["expand"].as_i64().unwrap(),
                min_inland_from_sea: a["minInland"].as_i64().unwrap(),
                base_source_sep: a["sep"].as_f64().unwrap(),
                accept_len: a["accept"].as_u64().unwrap() as usize,
            };
            let mode = mode_of(&c["mode"]);
            let large = c["large"].as_i64() == Some(1);
            let sea = s.fields.sea_dist.clone();
            let placed = s.with_ctx(&mut map.rec, &mut rand, Some(&targets), |ctx, p| {
                ctx.place_mode = mode;
                ctx.large_map_perf = large;
                enforce_hard_river_grid_starts(ctx, p, &mass, &sea, args)
            });
            let mut st = state_json(&map, &base, &s.river_paths, &s.river_kinds, n.get());
            st["placed"] = json!(placed);
            let mut w = web_state(c);
            w["placed"] = c["placed"].clone();
            (st, w)
        }
        "ensure_prox" => {
            let (mut map, base, mut s) = setup_for(map_def, c);
            let (mut rand, n) = counted(seed_of(c));
            let mass = s.masses[0].clone();
            let targets = set_mass_river_targets(&map.rec, &mass);
            let mode = mode_of(&c["mode"]);
            let cell = c["cell"].as_i64().unwrap();
            let prox = opt_i64(&c["prox"]);
            let prof = profile_of(&c["prof"]);
            let sea = s.fields.sea_dist.clone();
            let placed = s.with_ctx(&mut map.rec, &mut rand, Some(&targets), |ctx, p| {
                ctx.place_mode = mode;
                ensure_river_grid_and_proximity(ctx, p, &mass, cell, &sea, prox, prof)
            });
            let mut st = state_json(&map, &base, &s.river_paths, &s.river_kinds, n.get());
            st["placed"] = json!(placed);
            let mut w = web_state(c);
            w["placed"] = c["placed"].clone();
            (st, w)
        }
        "tgt" => run_tgt(map_def, c),
        other => panic!("unknown fn {other}"),
    }
}

fn check_doc(doc: &Value, label: &str, keep: &dyn Fn(usize, &Value) -> bool) -> usize {
    let maps = doc["maps"].as_array().unwrap();
    let cases = doc["cases"].as_array().unwrap();
    let mut fails = Vec::new();
    let mut per_fn: std::collections::BTreeMap<String, f64> = std::collections::BTreeMap::new();
    let t0 = Instant::now();
    let mut n = 0usize;
    for (i, c) in cases.iter().enumerate() {
        if !keep(i, c) {
            continue;
        }
        n += 1;
        let tc = Instant::now();
        let (got, want) = run_case(maps, c);
        let fname = c["fn"].as_str().unwrap().to_string();
        let secs = tc.elapsed().as_secs_f64();
        if secs > 5.0 {
            eprintln!("{label}: slow case {i} fn={fname} {secs:.1}s");
        }
        *per_fn.entry(fname).or_insert(0.0) += secs;
        if got != want {
            let short = |v: &Value| {
                let s = v.to_string();
                s.chars().take(600).collect::<String>()
            };
            fails.push(format!(
                "{label} case {i} fn={} m={} seed={}\n  rust={}\n  web ={}",
                c["fn"],
                c["m"],
                c["seed"],
                short(&got),
                short(&want)
            ));
        }
    }
    eprintln!(
        "{label}: {n} cases in {:?}; per fn (s): {per_fn:?}",
        t0.elapsed()
    );
    assert!(
        fails.is_empty(),
        "{} / {n} cases differ:\n{}",
        fails.len(),
        fails.join("\n")
    );
    n
}

/// Small-map cases that take > 40 s each in debug (enforce_hard 64x44 pangea, ensure_prox, ensure_mass); they run
/// with the 168x120 set under `P6_M07E2_BIG=1` so the default run stays within the time budget.
const HEAVY: [usize; 3] = [65, 77, 133];

/// Labels of the targeted mutation-killing vectors (see [`p6_m07e2_b_targeted_mutants_match_web`]).
const TARGETED: [&str; 10] = ["A1", "A2", "A3", "A4", "A5", "B1", "B3", "B4", "B5", "B10"];

fn small_doc() -> Value {
    let doc: Value = serde_json::from_str(WEB).unwrap();
    assert_eq!(doc["pin"], "07d2fbd72");
    doc
}

/// Runs the small-map cases of the given functions (split into several tests so they run in parallel).
fn check_fns(label: &str, fns: &[&str], part: Option<(usize, usize)>) {
    let doc = small_doc();
    let n = check_doc(&doc, label, &|i, c| {
        !HEAVY.contains(&i)
            && c["tg"].is_null()
            && fns.contains(&c["fn"].as_str().unwrap())
            && part.is_none_or(|(k, of)| i % of == k)
    });
    assert!(n > 0, "{label}: no cases");
}

#[test]
fn p6_m07e2_b_vector_coverage() {
    // Coverage of the vector set (fails if the generator stops producing a scenario).
    let doc = small_doc();
    let stats = &doc["stats"];
    for k in [
        "generate_pangea",
        "generate_kontynenty",
        "generate_wyspy",
        "generate_main",
        "generate_main+medium",
        "generate_all",
        "generate_medium",
        "generate_short",
        "generate_tributary",
        "bootstrap_placed",
        "ensure_mass_placed",
        "phase3_placed",
        "enforce_hard_placed",
        "enforce_hard_bootstrap",
        "ensure_prox_placed",
        "unfilled_nonempty",
    ] {
        assert!(stats[k].as_u64().unwrap_or(0) > 0, "missing scenario {k}");
    }
}

#[test]
fn p6_m07e2_b_generate_rivers_match_web() {
    check_fns("generate", &["generate"], None);
}

#[test]
fn p6_m07e2_b_enforce_hard_a_match_web() {
    check_fns("enforce_hard/0", &["enforce_hard"], Some((0, 2)));
}

#[test]
fn p6_m07e2_b_enforce_hard_b_match_web() {
    check_fns("enforce_hard/1", &["enforce_hard"], Some((1, 2)));
}

#[test]
fn p6_m07e2_b_ensure_proximity_match_web() {
    check_fns("ensure_prox", &["ensure_prox"], None);
}

#[test]
fn p6_m07e2_b_ensure_mass_phase3_match_web() {
    check_fns("ensure_mass+phase3", &["ensure_mass", "phase3"], None);
}

#[test]
fn p6_m07e2_b_bootstrap_phase1_unfilled_match_web() {
    check_fns(
        "bootstrap+phase1+unfilled",
        &["bootstrap", "phase1", "unfilled"],
        None,
    );
}

/// 168x120 maps (4 cases: 2 seeds x 2 world types) and the [`HEAVY`] small-map cases. In debug this takes minutes,
/// so it runs only with `P6_M07E2_BIG=1` (CI-sized runs use the small set above); results recorded in the topic report.
#[test]
fn p6_m07e2_b_big_maps_match_web() {
    if std::env::var("P6_M07E2_BIG").as_deref() != Ok("1") {
        eprintln!("P6_M07E2_BIG!=1: 168x120 vectors skipped");
        return;
    }
    let small = small_doc();
    assert_eq!(
        check_doc(&small, "heavy", &|i, _| HEAVY.contains(&i)),
        HEAVY.len()
    );
    let doc: Value = serde_json::from_str(WEB_BIG).unwrap();
    assert_eq!(check_doc(&doc, "big", &|_, _| true), 4);
}

/// Targeted vectors (`tg` label) that kill the constant mutations that survived the generic sets: A1-A5 from M07E2-A
/// (`tryForceCellRiverConnection` BFS/trace limits, `tryDrainDryPatchFromRelief` distance cap,
/// `enforceMaxDryLowlandPatches` fill passes) and B1/B3/B4/B5/B10 of `generate.rs`. Each case was selected so that the
/// web code with the mutated constant gives a different result than the pin (search in the topic report).
#[test]
fn p6_m07e2_b_targeted_mutants_match_web() {
    let doc = small_doc();
    let labels: std::collections::BTreeSet<&str> = doc["cases"]
        .as_array()
        .unwrap()
        .iter()
        .filter_map(|c| c["tg"].as_str())
        .collect();
    for l in TARGETED {
        assert!(labels.contains(l), "missing targeted vector {l}");
    }
    let n = check_doc(&doc, "targeted", &|_, c| !c["tg"].is_null());
    assert!(n >= TARGETED.len());
}

#[test]
fn p6_m07e2_b_kinds_roundtrip() {
    for k in ["main", "medium", "short", "tributary"] {
        assert_eq!(kind_str(kind_of(k)), k);
    }
    let p = pairs(&json!([1, 2, 3, 4]));
    assert_eq!(p, vec![RiverCoord::new(1, 2), RiverCoord::new(3, 4)]);
}
