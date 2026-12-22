//! P6.M07E2-A: dry lowland patches and forced river connections (gen-helpers.ts, pin `07d2fbd72`).
//! Temat wlasciciel: R-RUSTPORT-P6-M07E2-RZEKI-E2-GENERATE-RIVERS-Q1 (realisation R-CLAUDE-MAPGEN-M07E2-A-20261221).
//!
//! Ported 1:1 (pin line in each doc comment): `bfsLowlandRiverPath` (:10532), `tryForceCellRiverConnection`
//! (:10581), `isDryLandWithoutRiver` (:10674), `isDryLowlandPatchHex` (:10679), `maxDryLowlandPatchSize`
//! (:10686), `tryDrainDryPatchFromRelief` (:10716), `tryForceRiverThroughDryPatch` (:10787),
//! `fillDryLowlandPatches` (:10834), `enforceMaxDryLowlandPatches` (:10895), `findAllOversizedDryLandPatches`
//! (:10923), `findLargestDryLowlandPatch` (:10953).
//!
//! Conventions (same as M07E1):
//! - web `massSet` (a JS `Set`, iteration = insertion order) is `mass: &[String]` (unique keys, in order) plus,
//!   where only membership is needed, `&HashSet<String>`;
//! - web `ctx.pushMain/pushTributary/pushMedium/pushShort` closures are [`GridPushers`];
//! - web `forceCtx = {...ctx, acceptLen, sourceSep, ...}` (a shallow copy sharing all objects) is modelled by
//!   temporarily overriding the scalar fields of the one `GridSourcePlaceCtx` and restoring them afterwards
//!   (`apply_overrides`); nothing the callees do depends on the copy being a distinct object;
//! - profiler counters (`RIVER_PROFILE_ON`, `forceFillCalls`) are not ported (no effect on results).

pub mod generate;
pub mod topup;

use std::cell::RefCell;
use std::collections::{HashMap, HashSet};

use crate::domain::mapgen::prims::{hex_key, HEX_DIRECTIONS};
use crate::domain::mapgen::rivers_a::grow::TraceRiverOpts;
use crate::domain::mapgen::rivers_a::walk::is_relief_river_source;
use crate::domain::mapgen::rivers_a::{
    hex_axial_distance, is_relief_terrain, is_river_land_terrain, RiverCoord,
};
use crate::domain::mapgen::rivers_b::trace::trace_river_for_grid_fill;
use crate::domain::mapgen::rivers_c::path::tributary_touches_ocean_reachable;
use crate::domain::mapgen::rivers_c::trib_trace::{a_star_river_to_target, trace_tributary};
use crate::domain::mapgen::rivers_d::coast_gap::river_trace_budget_for_sea_dist;
use crate::domain::mapgen::rivers_d::grid::{path_has_valid_river_outlet, GridSourcePlaceCtx};
use crate::domain::mapgen::rivers_d::{
    build_ocean_reachable_river_hex_keys, cell_has_river_hex, collect_river_path_hex_keys,
};
use crate::domain::mapgen::rivers_e1::interior::try_subdivide_dry_patch;
use crate::domain::mapgen::rivers_e1::perf::RiverRoundProfile;
use crate::domain::mapgen::rivers_e1::place::{try_place_grid_source, GridPushFn, GridPushers};
use crate::domain::mapgen::rivers_e1::proximity::{
    bfs_nearest_river_hex_on_lowland, dry_patch_enforce_max_rounds,
};
use crate::domain::mapgen::terrain_class::{HexRecord, TerrainHex};

/// Web `MAX_DRY_LOWLAND_PATCH_HEXES` (:10671): max connected dry patch without a river (5x5 hexes).
pub const MAX_DRY_LOWLAND_PATCH_HEXES: usize = 25;

type Cell = (i64, i64);

/// Web `parseHexKey` for keys produced by `hexKey` (`"q,r"`).
fn parse_key(k: &str) -> Cell {
    let (a, b) = k.split_once(',').expect("hex key q,r");
    (a.parse().expect("q"), b.parse().expect("r"))
}

/// Web `new Set(iterable)`: unique keys, order of first occurrence.
fn unique_keys(keys: &[String]) -> Vec<String> {
    let mut seen: HashSet<&str> = HashSet::with_capacity(keys.len());
    let mut out = Vec::with_capacity(keys.len());
    for k in keys {
        if seen.insert(k.as_str()) {
            out.push(k.clone());
        }
    }
    out
}

/// Web `collectRiverPathHexKeys(ctx.riverPaths)` as an ordered `Set` (insertion order), filtered by
/// `massSet.has` (the web code spreads it into an array and filters, so order matters for `for..of`).
fn ordered_river_keys_in_mass(
    paths: &[Vec<RiverCoord>],
    mass_set: &HashSet<String>,
) -> Vec<String> {
    let mut seen: HashSet<String> = HashSet::new();
    let mut out = Vec::new();
    for path in paths {
        for p in path {
            let k = hex_key(p.q, p.r);
            if mass_set.contains(&k) && seen.insert(k.clone()) {
                out.push(k);
            }
        }
    }
    out
}

/// Web `bfsLowlandRiverPath(hexes, sq, sr, tq, tr, massSet, maxLen, allowReliefTraversal = false)`
/// (:10532): plain BFS over dry land (fallback when A* does not break through relief). Empty = no route.
#[allow(clippy::too_many_arguments)]
pub fn bfs_lowland_river_path(
    hexes: &HexRecord,
    sq: i64,
    sr: i64,
    tq: i64,
    tr: i64,
    mass_set: &HashSet<String>,
    max_len: usize,
    allow_relief_traversal: bool,
) -> Vec<RiverCoord> {
    let start_k = hex_key(sq, sr);
    let target_k = hex_key(tq, tr);
    if start_k == target_k {
        return vec![RiverCoord::new(sq, sr)];
    }
    let mut came_from: HashMap<String, String> = HashMap::new();
    let mut queue: Vec<String> = vec![start_k.clone()];
    let mut visited: HashSet<String> = HashSet::from([start_k]);
    let mut head = 0usize;
    while head < queue.len() {
        let current = queue[head].clone();
        head += 1;
        if current == target_k {
            let mut path: Vec<RiverCoord> = Vec::new();
            let mut cur: Option<&String> = Some(&current);
            while let Some(k) = cur {
                let (q, r) = parse_key(k);
                path.push(RiverCoord::new(q, r));
                cur = came_from.get(k);
            }
            path.reverse();
            if path.len() > max_len {
                path.truncate(max_len);
            }
            return path;
        }
        if visited.len() > max_len + 4 {
            break;
        }
        let (q, r) = parse_key(&current);
        for &(dq, dr) in HEX_DIRECTIONS.iter() {
            let nk = hex_key(q + i64::from(dq), r + i64::from(dr));
            if visited.contains(&nk) || !mass_set.contains(&nk) {
                continue;
            }
            let Some(nh) = hexes.get(&nk) else {
                continue;
            };
            if !is_river_land_terrain(nh.terrain) {
                continue;
            }
            if !allow_relief_traversal && is_relief_terrain(nh.terrain) && nk != target_k {
                continue;
            }
            visited.insert(nk.clone());
            came_from.insert(nk.clone(), current.clone());
            queue.push(nk);
        }
    }
    Vec::new()
}

/// Web `isDryLandWithoutRiver(hex)` (:10674): river land terrain (relief included) without a river.
pub fn is_dry_land_without_river(hex: Option<&TerrainHex>) -> bool {
    hex.is_some_and(|h| is_river_land_terrain(h.terrain) && !h.river_present)
}

/// Web `isDryLowlandPatchHex(hex)` (:10679): dry lowland metric hex (no hills/mountains).
pub fn is_dry_lowland_patch_hex(hex: Option<&TerrainHex>) -> bool {
    hex.is_some_and(|h| {
        is_river_land_terrain(h.terrain) && !is_relief_terrain(h.terrain) && !h.river_present
    })
}

/// BFS components of `mass` (iteration order of the web `Set`) whose hexes satisfy `pred`; component
/// cells in BFS order. Shared body of the web loops (:10686, :10834, :10923, :10953).
fn dry_components(
    mass: &[String],
    mass_set: &HashSet<String>,
    hexes: &HexRecord,
    pred: fn(Option<&TerrainHex>) -> bool,
) -> Vec<Vec<Cell>> {
    let mut visited: HashSet<String> = HashSet::new();
    let mut out: Vec<Vec<Cell>> = Vec::new();
    for k in mass {
        if visited.contains(k) || !pred(hexes.get(k)) {
            continue;
        }
        let mut component: Vec<Cell> = Vec::new();
        let mut queue: Vec<String> = vec![k.clone()];
        visited.insert(k.clone());
        let mut head = 0usize;
        while head < queue.len() {
            let cur = queue[head].clone();
            head += 1;
            let (q, r) = parse_key(&cur);
            component.push((q, r));
            for &(dq, dr) in HEX_DIRECTIONS.iter() {
                let nk = hex_key(q + i64::from(dq), r + i64::from(dr));
                if !mass_set.contains(&nk) || visited.contains(&nk) || !pred(hexes.get(&nk)) {
                    continue;
                }
                visited.insert(nk.clone());
                queue.push(nk);
            }
        }
        out.push(component);
    }
    out
}

/// Web `maxDryLowlandPatchSize(massLandKeys, hexes)` (:10686): largest connected dry lowland patch.
pub fn max_dry_lowland_patch_size(mass_land_keys: &[String], hexes: &HexRecord) -> usize {
    let mass = unique_keys(mass_land_keys);
    let set: HashSet<String> = mass.iter().cloned().collect();
    max_dry_lowland_patch_size_inner(&mass, &set, hexes)
}

fn max_dry_lowland_patch_size_inner(
    mass: &[String],
    mass_set: &HashSet<String>,
    hexes: &HexRecord,
) -> usize {
    dry_components(mass, mass_set, hexes, is_dry_lowland_patch_hex)
        .iter()
        .map(Vec::len)
        .max()
        .unwrap_or(0)
}

/// Web `findAllOversizedDryLandPatches(massSet, hexes, maxHex)` (:10923): components larger than
/// `max_hex`, sorted by size descending (stable).
pub fn find_all_oversized_dry_land_patches(
    mass: &[String],
    hexes: &HexRecord,
    max_hex: usize,
) -> Vec<Vec<Cell>> {
    let mass = unique_keys(mass);
    let set: HashSet<String> = mass.iter().cloned().collect();
    find_oversized_inner(&mass, &set, hexes, max_hex)
}

fn find_oversized_inner(
    mass: &[String],
    mass_set: &HashSet<String>,
    hexes: &HexRecord,
    max_hex: usize,
) -> Vec<Vec<Cell>> {
    let mut out: Vec<Vec<Cell>> = dry_components(mass, mass_set, hexes, is_dry_lowland_patch_hex)
        .into_iter()
        .filter(|c| c.len() > max_hex)
        .collect();
    // web: `out.sort((a, b) => b.length - a.length)` (stable)
    out.sort_by_key(|c| std::cmp::Reverse(c.len()));
    out
}

/// Web `findLargestDryLowlandPatch(massSet, hexes)` (:10953): the largest dry lowland component (the
/// first one wins ties), `None` when there is none.
pub fn find_largest_dry_lowland_patch(mass: &[String], hexes: &HexRecord) -> Option<Vec<Cell>> {
    let mass = unique_keys(mass);
    let set: HashSet<String> = mass.iter().cloned().collect();
    let mut best: Option<Vec<Cell>> = None;
    for comp in dry_components(&mass, &set, hexes, is_dry_lowland_patch_hex) {
        if best.as_ref().is_none_or(|b| comp.len() > b.len()) {
            best = Some(comp);
        }
    }
    best
}

/// Scalar fields of the web `{...ctx, ...}` copies that this module overrides.
struct CtxOverrides {
    accept_len: usize,
    source_sep: f64,
    relax_sea_buffer: Option<bool>,
    allow_relief_traversal: Option<bool>,
}

/// Models `{...ctx, acceptLen: 3, sourceSep: 0, [relaxSeaBuffer: true,] allowReliefTraversal}`: applies
/// the overrides to `ctx` and returns the previous values for `restore_overrides`.
fn apply_overrides(
    ctx: &mut GridSourcePlaceCtx<'_>,
    relax_sea_buffer: Option<bool>,
    allow_relief_traversal: bool,
) -> CtxOverrides {
    let saved = CtxOverrides {
        accept_len: ctx.accept_len,
        source_sep: ctx.source_sep,
        relax_sea_buffer: ctx.relax_sea_buffer,
        allow_relief_traversal: ctx.allow_relief_traversal,
    };
    ctx.accept_len = 3;
    ctx.source_sep = 0.0;
    if relax_sea_buffer.is_some() {
        ctx.relax_sea_buffer = relax_sea_buffer;
    }
    ctx.allow_relief_traversal = Some(allow_relief_traversal);
    saved
}

fn restore_overrides(ctx: &mut GridSourcePlaceCtx<'_>, saved: CtxOverrides) {
    ctx.accept_len = saved.accept_len;
    ctx.source_sep = saved.source_sep;
    ctx.relax_sea_buffer = saved.relax_sea_buffer;
    ctx.allow_relief_traversal = saved.allow_relief_traversal;
}

/// The recurring `traceRiverForGridFill(ctx.hexes, sq, sr, traceMax, ctx.minLen, 3, {seaDist, openOceanDist,
/// oceanConnected, mapWidth, mapHeight, rand, ...ctx.traceOptsBase, allowReliefTraversal, relaxSeaBuffer: true},
/// true)` call, with `traceMax = riverTraceBudgetForSeaDist(seaDist(start) ?? 0, minLen, maxLen, largeMapPerf)`.
fn trace_relaxed_to_sea(
    ctx: &mut GridSourcePlaceCtx<'_>,
    sq: i64,
    sr: i64,
    allow_relief_traversal: bool,
) -> Vec<RiverCoord> {
    let start_sea_dist = ctx.sea_dist.get(&hex_key(sq, sr)).copied().unwrap_or(0);
    let trace_max = river_trace_budget_for_sea_dist(
        start_sea_dist,
        ctx.min_len as i64,
        ctx.max_len as i64,
        ctx.large_map_perf,
    );
    let mut opts = TraceRiverOpts {
        sea_dist: Some(ctx.sea_dist),
        open_ocean_dist: Some(ctx.open_ocean_dist),
        ocean_connected: Some(ctx.ocean_connected),
        map_width: Some(ctx.width),
        map_height: Some(ctx.height),
        rand: Some(&mut *ctx.rand),
        hard_meander_len: Some(ctx.trace_opts_base.hard_meander_len),
        mouth_tail_len: Some(ctx.trace_opts_base.mouth_tail_len),
        allow_relief_traversal: Some(allow_relief_traversal),
        relax_sea_buffer: Some(true),
        ..TraceRiverOpts::default()
    };
    trace_river_for_grid_fill(
        &*ctx.hexes,
        sq,
        sr,
        trace_max.max(0) as usize,
        ctx.min_len,
        3,
        &mut opts,
        true,
        false,
    )
}

/// Calls an optional `push*` callback (web `ctx.pushMedium?.(path, sq, sr)`): absent = `false`.
fn push_opt(
    f: &mut Option<&mut GridPushFn<'_>>,
    ctx: &mut GridSourcePlaceCtx<'_>,
    path: &[RiverCoord],
    sq: i64,
    sr: i64,
) -> bool {
    match f.as_mut() {
        Some(push) => push(ctx, path, sq, sr),
        None => false,
    }
}

/// Web `tryForceCellRiverConnection(ctx, land, massSet)` (:10581): last resort - connect a cell without a
/// source with a tributary (BFS/A*) to the nearest river of the network, or trace a river to the sea.
/// `ctx.rand` consumption: one call per eligible hex of `land` (tie-breaker), then whatever the traces take.
pub fn try_force_cell_river_connection(
    ctx: &mut GridSourcePlaceCtx<'_>,
    pushers: &mut GridPushers<'_, '_>,
    land: &[(i64, i64)],
    mass_set: &HashSet<String>,
) -> bool {
    let allow_relief = ctx.allow_relief_traversal.unwrap_or(true);
    let saved = apply_overrides(ctx, None, allow_relief);
    let res = force_cell_inner(ctx, pushers, land, mass_set, allow_relief);
    restore_overrides(ctx, saved);
    res
}

fn force_cell_inner(
    ctx: &mut GridSourcePlaceCtx<'_>,
    pushers: &mut GridPushers<'_, '_>,
    land: &[(i64, i64)],
    mass_set: &HashSet<String>,
    allow_relief: bool,
) -> bool {
    let river_keys: HashSet<String> = collect_river_path_hex_keys(ctx.river_paths)
        .into_iter()
        .filter(|k| mass_set.contains(k))
        .collect();
    if river_keys.is_empty() {
        return false;
    }

    struct Low {
        q: i64,
        r: i64,
        d: i64,
        tie: f64,
    }
    let mut lowland: Vec<Low> = Vec::new();
    for &(q, r) in land {
        let k = hex_key(q, r);
        if ctx.used_sources.contains(&k) {
            continue;
        }
        if !is_dry_land_without_river(ctx.hexes.get(&k)) {
            continue;
        }
        let d = ctx.sea_dist.get(&k).copied().unwrap_or(0);
        let tie = (ctx.rand)();
        lowland.push(Low { q, r, d, tie });
    }
    // web: `.sort((a, b) => b.d - a.d || a.tie - b.tie)` (stable)
    lowland.sort_by(|a, b| {
        b.d.cmp(&a.d).then(
            a.tie
                .partial_cmp(&b.tie)
                .unwrap_or(std::cmp::Ordering::Equal),
        )
    });

    let mut best_src: Option<Cell> = None;
    let mut best_target: Option<Cell> = None;
    let mut best_dist = i64::MAX;
    let max_dist = 80_i64.max(ctx.max_len as i64 + 24);
    for c in lowland.iter().take(16) {
        let near = bfs_nearest_river_hex_on_lowland(
            &*ctx.hexes,
            c.q,
            c.r,
            &river_keys,
            mass_set,
            max_dist,
            allow_relief,
        );
        let Some(near) = near else {
            continue;
        };
        if near.dist >= best_dist {
            continue;
        }
        best_dist = near.dist;
        best_src = Some((c.q, c.r));
        best_target = Some((near.q, near.r));
    }

    // web: `Math.max(100, Math.ceil(Math.sqrt(land.length) * 4) + 16)`
    let max_bfs_dist = 100_i64.max(((land.len() as f64).sqrt() * 4.0).ceil() as i64 + 16);
    let (Some((sq, sr)), Some((tq, tr))) = (best_src, best_target) else {
        return false;
    };
    if best_dist > max_bfs_dist {
        return false;
    }
    let src_key = hex_key(sq, sr);
    let trace_budget =
        (ctx.max_len as i64).max((best_dist as f64 * 1.5).ceil() as i64 + 12) as usize;

    let mut path = a_star_river_to_target(
        &*ctx.hexes,
        sq,
        sr,
        tq,
        tr,
        trace_budget,
        &src_key,
        allow_relief,
    );
    if path.len() < 3 {
        path = bfs_lowland_river_path(
            &*ctx.hexes,
            sq,
            sr,
            tq,
            tr,
            mass_set,
            trace_budget,
            allow_relief,
        );
    }
    if path.len() < 3 {
        return false;
    }

    let reached = build_ocean_reachable_river_hex_keys(
        &*ctx.hexes,
        ctx.river_paths,
        ctx.river_kinds,
        ctx.width,
        ctx.height,
        Some(ctx.ocean_connected),
    );
    if tributary_touches_ocean_reachable(&path, &reached)
        && push_opt(&mut pushers.medium, ctx, &path, sq, sr)
    {
        return true;
    }
    if push_opt(&mut pushers.short, ctx, &path, sq, sr) {
        return true;
    }
    if (pushers.tributary)(ctx, &path, sq, sr) {
        return true;
    }

    let sea_path = trace_relaxed_to_sea(ctx, sq, sr, allow_relief);
    if sea_path.len() >= 3 && (pushers.main)(ctx, &sea_path, sq, sr) {
        return true;
    }
    if sea_path.len() >= 3
        && path_has_valid_river_outlet(
            &*ctx.hexes,
            &sea_path,
            ctx.river_paths,
            ctx.river_kinds,
            ctx.width,
            ctx.height,
        )
        && push_opt(&mut pushers.medium, ctx, &sea_path, sq, sr)
    {
        return true;
    }
    false
}

/// Web `tryDrainDryPatchFromRelief(ctx, component, massSet)` (:10716): drains a large dry basin - from a
/// relief source to the sea (`pushMain`/`pushMedium`), else a tributary to the nearest river hex.
pub fn try_drain_dry_patch_from_relief(
    ctx: &mut GridSourcePlaceCtx<'_>,
    pushers: &mut GridPushers<'_, '_>,
    component: &[(i64, i64)],
    mass_set: &HashSet<String>,
) -> bool {
    let comp_set: HashSet<String> = component.iter().map(|&(q, r)| hex_key(q, r)).collect();

    struct Cand {
        q: i64,
        r: i64,
        score: f64,
    }
    let mut relief: Vec<Cand> = Vec::new();
    for &(q, r) in component {
        let k = hex_key(q, r);
        let is_src = ctx
            .hexes
            .get(&k)
            .is_some_and(|h| is_relief_river_source(h.terrain))
            && !ctx.used_sources.contains(&k);
        if is_src {
            let d = ctx.sea_dist.get(&k).copied().unwrap_or(0);
            let score = d as f64 + (ctx.rand)() * 2.0;
            relief.push(Cand { q, r, score });
        }
        for &(dq, dr) in HEX_DIRECTIONS.iter() {
            let nq = q + i64::from(dq);
            let nr = r + i64::from(dr);
            let nk = hex_key(nq, nr);
            if !mass_set.contains(&nk) || comp_set.contains(&nk) {
                continue;
            }
            let Some(nh) = ctx.hexes.get(&nk) else {
                continue;
            };
            if !is_relief_river_source(nh.terrain) || ctx.used_sources.contains(&nk) {
                continue;
            }
            let d = ctx.sea_dist.get(&nk).copied().unwrap_or(0);
            let score = d as f64 + (ctx.rand)() * 2.0;
            relief.push(Cand {
                q: nq,
                r: nr,
                score,
            });
        }
    }
    // web: `reliefCandidates.sort((a, b) => b.score - a.score)` (stable)
    relief.sort_by(|a, b| {
        b.score
            .partial_cmp(&a.score)
            .unwrap_or(std::cmp::Ordering::Equal)
    });

    for c in relief.iter().take(10) {
        let sea_path = trace_relaxed_to_sea(ctx, c.q, c.r, true);
        if sea_path.len() >= 3 && (pushers.main)(ctx, &sea_path, c.q, c.r) {
            return true;
        }
        if sea_path.len() >= 3 && push_opt(&mut pushers.medium, ctx, &sea_path, c.q, c.r) {
            return true;
        }
    }

    let river_keys = ordered_river_keys_in_mass(ctx.river_paths, mass_set);
    if river_keys.is_empty() {
        return false;
    }

    for c in relief.iter().take(8) {
        let mut best_j: Option<Cell> = None;
        let mut best_d = i64::MAX;
        for jk in &river_keys {
            let (jq, jr) = parse_key(jk);
            let d = hex_axial_distance(c.q, c.r, jq, jr);
            if d < best_d {
                best_d = d;
                best_j = Some((jq, jr));
            }
        }
        let Some((jq, jr)) = best_j else {
            continue;
        };
        if best_d > ctx.max_len as i64 {
            continue;
        }
        let trib_path = trace_tributary(
            &*ctx.hexes,
            c.q,
            c.r,
            jq,
            jr,
            ctx.max_len,
            ctx.sea_dist,
            &mut *ctx.rand,
            3,
        );
        if trib_path.len() >= 3 && push_opt(&mut pushers.medium, ctx, &trib_path, c.q, c.r) {
            return true;
        }
    }
    false
}

/// Web `tryForceRiverThroughDryPatch(ctx, component, massSet)` (:10787): forces a river from inside a dry
/// patch (grid source first, then a trace to the sea; accepted by medium/short/tributary).
pub fn try_force_river_through_dry_patch(
    ctx: &mut GridSourcePlaceCtx<'_>,
    pushers: &mut GridPushers<'_, '_>,
    component: &[(i64, i64)],
    mass_set: &HashSet<String>,
) -> bool {
    let saved = apply_overrides(ctx, Some(true), true);
    let res = force_through_inner(ctx, pushers, component, mass_set);
    restore_overrides(ctx, saved);
    res
}

fn force_through_inner(
    ctx: &mut GridSourcePlaceCtx<'_>,
    pushers: &mut GridPushers<'_, '_>,
    component: &[(i64, i64)],
    mass_set: &HashSet<String>,
) -> bool {
    struct Cand {
        q: i64,
        r: i64,
        d: i64,
        tie: f64,
    }
    let mut candidates: Vec<Cand> = Vec::new();
    for &(q, r) in component {
        let k = hex_key(q, r);
        if ctx.used_sources.contains(&k) {
            continue;
        }
        let d = ctx.sea_dist.get(&k).copied().unwrap_or(0);
        let tie = (ctx.rand)();
        candidates.push(Cand { q, r, d, tie });
    }
    candidates.sort_by(|a, b| {
        b.d.cmp(&a.d).then(
            a.tie
                .partial_cmp(&b.tie)
                .unwrap_or(std::cmp::Ordering::Equal),
        )
    });

    let take = if ctx.large_map_perf { 12 } else { 40 };
    for c in candidates.iter().take(take) {
        if try_place_grid_source(ctx, pushers, c.q, c.r, Some(mass_set)) {
            return true;
        }
        let sea_path = trace_relaxed_to_sea(ctx, c.q, c.r, true);
        if sea_path.len() >= 3 && push_opt(&mut pushers.medium, ctx, &sea_path, c.q, c.r) {
            return true;
        }
        if sea_path.len() >= 3 && push_opt(&mut pushers.short, ctx, &sea_path, c.q, c.r) {
            return true;
        }
        if sea_path.len() >= 3 && (pushers.tributary)(ctx, &sea_path, c.q, c.r) {
            return true;
        }
    }
    false
}

/// Web `fillDryLowlandPatches(massSet, gridCtx, minPatchSize, maxPasses, processAllOversized = false)`
/// (:10834): per pass, patches (>= `min_patch_size`, size descending) are drained from relief, forced to
/// connect, or (oversized) forced through. Returns the number of placed rivers.
pub fn fill_dry_lowland_patches(
    mass: &[String],
    ctx: &mut GridSourcePlaceCtx<'_>,
    pushers: &mut GridPushers<'_, '_>,
    min_patch_size: usize,
    max_passes: usize,
    process_all_oversized: bool,
) -> usize {
    let mass = unique_keys(mass);
    let mass_set: HashSet<String> = mass.iter().cloned().collect();
    fill_inner(
        &mass,
        &mass_set,
        ctx,
        pushers,
        min_patch_size,
        max_passes,
        process_all_oversized,
    )
}

fn fill_inner(
    mass: &[String],
    mass_set: &HashSet<String>,
    ctx: &mut GridSourcePlaceCtx<'_>,
    pushers: &mut GridPushers<'_, '_>,
    min_patch_size: usize,
    max_passes: usize,
    process_all_oversized: bool,
) -> usize {
    let mut placed = 0usize;
    for _pass in 0..max_passes {
        let mut pass_placed = 0usize;
        let mut patches: Vec<Vec<Cell>> =
            dry_components(mass, mass_set, &*ctx.hexes, is_dry_land_without_river)
                .into_iter()
                .filter(|c| c.len() >= min_patch_size)
                .collect();
        // web: `patches.sort((a, b) => b.size - a.size)` (stable)
        patches.sort_by_key(|c| std::cmp::Reverse(c.len()));
        let batch_limit = if process_all_oversized {
            patches.len()
        } else {
            12.max(
                patches
                    .iter()
                    .filter(|p| p.len() > MAX_DRY_LOWLAND_PATCH_HEXES)
                    .count(),
            )
        };
        for land in patches.iter().take(batch_limit) {
            let size = land.len();
            if cell_has_river_hex(land, &*ctx.hexes) {
                continue;
            }
            let saved = apply_overrides(ctx, Some(true), true);
            let ok = try_drain_dry_patch_from_relief(ctx, pushers, land, mass_set)
                || try_force_cell_river_connection(ctx, pushers, land, mass_set)
                || (size > MAX_DRY_LOWLAND_PATCH_HEXES
                    && try_force_river_through_dry_patch(ctx, pushers, land, mass_set));
            restore_overrides(ctx, saved);
            if ok {
                pass_placed += 1;
                placed += 1;
            }
        }
        if pass_placed == 0 {
            break;
        }
    }
    placed
}

/// Two views of the same push callbacks (the web closures are shared): the callees never use both at once.
fn with_shared_pushers<R>(
    pushers: &mut GridPushers<'_, '_>,
    f: impl FnOnce(&mut GridPushers<'_, '_>, &mut GridPushers<'_, '_>) -> R,
) -> R {
    let has_medium = pushers.medium.is_some();
    let has_short = pushers.short.is_some();
    let cell = RefCell::new(pushers);
    macro_rules! view {
        () => {{
            let main = |c: &mut GridSourcePlaceCtx<'_>, p: &[RiverCoord], q: i64, r: i64| -> bool {
                (cell.borrow_mut().main)(c, p, q, r)
            };
            let trib = |c: &mut GridSourcePlaceCtx<'_>, p: &[RiverCoord], q: i64, r: i64| -> bool {
                (cell.borrow_mut().tributary)(c, p, q, r)
            };
            let med = |c: &mut GridSourcePlaceCtx<'_>, p: &[RiverCoord], q: i64, r: i64| -> bool {
                push_opt(&mut cell.borrow_mut().medium, c, p, q, r)
            };
            let short =
                |c: &mut GridSourcePlaceCtx<'_>, p: &[RiverCoord], q: i64, r: i64| -> bool {
                    push_opt(&mut cell.borrow_mut().short, c, p, q, r)
                };
            (main, trib, med, short)
        }};
    }
    let (mut a_main, mut a_trib, mut a_med, mut a_short) = view!();
    let (mut b_main, mut b_trib, mut b_med, mut b_short) = view!();
    let mut va = GridPushers {
        main: &mut a_main,
        tributary: &mut a_trib,
        medium: if has_medium { Some(&mut a_med) } else { None },
        short: if has_short { Some(&mut a_short) } else { None },
    };
    let mut vb = GridPushers {
        main: &mut b_main,
        tributary: &mut b_trib,
        medium: if has_medium { Some(&mut b_med) } else { None },
        short: if has_short { Some(&mut b_short) } else { None },
    };
    f(&mut va, &mut vb)
}

/// Web `enforceMaxDryLowlandPatches(massSet, gridCtx, roundProfile = 'normal')` (:10895): closes dry
/// patches down to [`MAX_DRY_LOWLAND_PATCH_HEXES`] (fill passes, then rounds of force/through/subdivide).
pub fn enforce_max_dry_lowland_patches(
    mass: &[String],
    ctx: &mut GridSourcePlaceCtx<'_>,
    pushers: &mut GridPushers<'_, '_>,
    round_profile: RiverRoundProfile,
) {
    let mass = unique_keys(mass);
    let mass_set: HashSet<String> = mass.iter().cloned().collect();
    let max_hex = MAX_DRY_LOWLAND_PATCH_HEXES;
    fill_inner(&mass, &mass_set, ctx, pushers, 4, 10, false);
    if max_dry_lowland_patch_size_inner(&mass, &mass_set, &*ctx.hexes) <= max_hex {
        return;
    }
    let max_rounds = dry_patch_enforce_max_rounds(round_profile);
    for _round in 0..max_rounds {
        if max_dry_lowland_patch_size_inner(&mass, &mass_set, &*ctx.hexes) <= max_hex {
            return;
        }
        let n = fill_inner(&mass, &mass_set, ctx, pushers, max_hex + 1, 6, true);
        if n > 0 {
            continue;
        }
        let oversized = find_oversized_inner(&mass, &mass_set, &*ctx.hexes, max_hex);
        if oversized.is_empty() {
            break;
        }
        let mut any_success = false;
        for patch in &oversized {
            let saved = apply_overrides(ctx, Some(true), true);
            let ok = with_shared_pushers(pushers, |pa, pb| {
                if try_force_cell_river_connection(ctx, pa, patch, &mass_set)
                    || try_force_river_through_dry_patch(ctx, pa, patch, &mass_set)
                {
                    return true;
                }
                let mut force =
                    |c: &mut GridSourcePlaceCtx<'_>, land: &[(i64, i64)], m: &HashSet<String>| {
                        try_force_cell_river_connection(c, pb, land, m)
                    };
                try_subdivide_dry_patch(ctx, pa, patch, &mass_set, &mut force)
            });
            restore_overrides(ctx, saved);
            if ok {
                any_success = true;
            }
        }
        if !any_success {
            break;
        }
    }
}
