//! P6.M07E2-B: river generation driver (gen-helpers.ts, pin `07d2fbd72`, :10981-:11928).
//! Temat wlasciciel: R-RUSTPORT-P6-M07E2-RZEKI-E2-GENERATE-RIVERS-Q1 (realisation R-CLAUDE-MAPGEN-M07E2-B-20261221).
//!
//! Ported 1:1 (pin line in each doc comment): `enforceHardRiverGridStarts` (:10981), `listUnfilledRiverGridCells`
//! (:11148), `ensureRiverGridAndProximity` (:11172), `bootstrapMainRiversFromCoast` (:11271),
//! `generatePhase1MainRivers` (:11362), `generatePhase3ShortRivers` (:11498), `ensureMassRiverGridCoverage`
//! (:11547) and `generateRivers` (:11683-:11928).
//!
//! Conventions (as in M07E1/M07E2-A):
//! - web `massSet` is `mass: &[String]` (unique keys in JS `Set` insertion order) plus a membership `HashSet`;
//! - the generator closures `pushMain/pushTributary/pushMedium/pushShort` (:11738-:11795) are the free functions
//!   [`push_main`], [`push_tributary`], [`push_medium`], [`push_short`]: everything they close over in the web
//!   (`hexes`, `riverPaths`, `riverKinds`, `usedSources`, `mainKeysCache`, `mainSepIndex`, dims, `oceanConnected`)
//!   is reachable through [`GridSourcePlaceCtx`] (`main_keys_cache` / `river_sep_index` carry the generator's
//!   `mainKeysCache` / `mainSepIndex`);
//! - web `{...ctx, field: v}` copies are modelled by overriding the scalar field and restoring it afterwards;
//! - `opts.onProgress` / `RIVER_PROFILE_ON` only report progress / timings (no effect on results): not ported;
//! - `isRiverGenMainOnly()` / `isRiverGenFull()` (riverGenSwitch.ts, URL/localStorage) are the explicit
//!   [`GenerateRiversOpts::phase`] (web default `'main+medium'`).

use std::collections::{HashMap, HashSet};

use super::{
    enforce_max_dry_lowland_patches, find_largest_dry_lowland_patch, max_dry_lowland_patch_size,
    parse_key, try_force_cell_river_connection, try_force_river_through_dry_patch, unique_keys,
    with_shared_pushers, Cell, MAX_DRY_LOWLAND_PATCH_HEXES,
};
use crate::domain::map_gen_progress::report_rivers_main_local;
use crate::domain::mapgen::cluster_mass::js_array_sort_by;
use crate::domain::mapgen::params::{
    resolve_river_map_params, river_map_area_scale, DensityTier, RiverGenPhase, RiverMapParams,
};
use crate::domain::mapgen::prims::{hex_distance_axial, hex_key};
use crate::domain::mapgen::relief::group_land_mass_keys;
use crate::domain::mapgen::rivers_a::fields::{build_river_field_cache, RiverFieldCache};
use crate::domain::mapgen::rivers_a::grow::{
    nearest_river_hex_distance, RiverHexSpatialIndex, TraceRiverOpts,
};
use crate::domain::mapgen::rivers_a::walk::is_relief_river_source;
use crate::domain::mapgen::rivers_a::RIVER_MIN_INLAND_FROM_SEA;
use crate::domain::mapgen::rivers_a::{
    is_river_land_terrain, main_river_coast_mouth_max_gap_for_dims, RiverCoord,
    MAIN_RIVER_MIN_PATH_SEP,
};
use crate::domain::mapgen::rivers_b::trace_coast::trace_river_from_coast;
use crate::domain::mapgen::rivers_c::medium::{
    finalize_medium_path, finalize_short_path, generate_medium_tributaries_from_main_rivers,
    MediumGenCtx,
};
use crate::domain::mapgen::rivers_c::path::{
    finalize_main_river_path, mark_river_path, sync_river_edge_bonus_hexes_default,
};
use crate::domain::mapgen::rivers_c::trib_trace::add_tributaries_for_main_river;
use crate::domain::mapgen::rivers_c::tributary::finalize_tributary_path;
use crate::domain::mapgen::rivers_d::coast_gap::{
    add_path_keys_to_set, river_trace_budget_for_sea_dist, top_up_main_river_coast_mouth_gaps,
    OrderedKeySet,
};
use crate::domain::mapgen::rivers_d::grid::{
    is_path_too_close_to_river_hexes, GridPlaceMode, GridSeaBufferOpts, GridSourcePlaceCtx,
    GridTraceBase,
};
use crate::domain::mapgen::rivers_d::prune::prune_invalid_medium_river_paths;
use crate::domain::mapgen::rivers_d::{
    cell_has_river_hex, collect_path_hex_keys_for_kinds, is_sparse_main_coverage_cell,
    land_hexes_by_coverage_cell, RiverPathKind, MAIN_RIVER_GRID_STRIDE,
    SHORT_RIVER_MAX_DIST_FROM_MEDIUM,
};
use crate::domain::mapgen::rivers_e1::interior::{
    ensure_pangea_interior_main_rivers, try_subdivide_dry_patch,
};
use crate::domain::mapgen::rivers_e1::perf::{
    build_river_perf_ctx, effective_feeder_passes, mass_river_coverage_passes,
    pangea_bootstrap_max_consecutive_fails, pangea_bootstrap_mouth_min_sep,
    pangea_coast_river_growth_cap, river_proximity_max_rounds, river_round_profile, RiverPerfCtx,
    RiverRoundProfile,
};
use crate::domain::mapgen::rivers_e1::place::{
    collect_coast_mouth_candidates, expand_river_source_candidates, set_mass_river_targets,
    try_place_grid_source, try_place_main_river_from_coast, CoastMouthCandidate, GridPushFn,
    GridPushers, MassRiverTargets,
};
use crate::domain::mapgen::rivers_e1::proximity::{
    cell_eligible_for_river_placement, compute_river_proximity_stats, proximity_mop_rounds,
};
use crate::domain::mapgen::rivers_e1::{
    cell_has_main_river_source, land_mass_has_main_river, min_land_hexes_for_river_cell,
    RIVER_PROXIMITY_MAX_DIST,
};
use crate::domain::mapgen::terrain_class::HexRecord;

// ---------------------------------------------------------------------------------------------
// Generator push callbacks (web closures in `generateRivers`, :11738-:11795)
// ---------------------------------------------------------------------------------------------

/// Web `pushMain` (:11738): rejects paths too close to `mainKeysCache` (via `mainSepIndex`), finalizes, appends a
/// `main` path, marks the river and updates `mainKeysCache` / `mainSepIndex`.
pub fn push_main(ctx: &mut GridSourcePlaceCtx<'_>, path: &[RiverCoord], sq: i64, sr: i64) -> bool {
    let empty = HashSet::new();
    if is_path_too_close_to_river_hexes(
        path,
        ctx.main_keys_cache.as_ref().unwrap_or(&empty),
        MAIN_RIVER_MIN_PATH_SEP,
        ctx.river_sep_index.as_ref(),
    ) {
        return false;
    }
    let Some(finalized) =
        finalize_main_river_path(ctx.hexes, path, ctx.width, ctx.height, ctx.ocean_connected)
    else {
        return false;
    };
    ctx.river_paths.push(finalized.clone());
    ctx.river_kinds.push(RiverPathKind::Main);
    ctx.used_sources.insert(hex_key(sq, sr));
    mark_river_path(ctx.hexes, &finalized);
    if let Some(cache) = ctx.main_keys_cache.as_mut() {
        add_path_keys_to_set(&finalized, cache);
    }
    if let Some(idx) = ctx.river_sep_index.as_mut() {
        idx.add_path(&finalized);
    }
    true
}

/// Web `pushTributary` (:11751).
pub fn push_tributary(
    ctx: &mut GridSourcePlaceCtx<'_>,
    path: &[RiverCoord],
    sq: i64,
    sr: i64,
) -> bool {
    let Some(out) = finalize_tributary_path(
        ctx.hexes,
        path,
        ctx.river_paths,
        ctx.river_kinds,
        ctx.width,
        ctx.height,
        ctx.ocean_connected,
    ) else {
        return false;
    };
    ctx.river_paths.push(out.clone());
    ctx.river_kinds.push(RiverPathKind::Tributary);
    ctx.used_sources.insert(hex_key(sq, sr));
    mark_river_path(ctx.hexes, &out);
    true
}

/// Web `pushMedium` (:11764).
pub fn push_medium(
    ctx: &mut GridSourcePlaceCtx<'_>,
    path: &[RiverCoord],
    sq: i64,
    sr: i64,
) -> bool {
    let Some(out) = finalize_medium_path(
        ctx.hexes,
        path,
        ctx.river_paths,
        ctx.river_kinds,
        ctx.width,
        ctx.height,
        ctx.ocean_connected,
    ) else {
        return false;
    };
    ctx.river_paths.push(out.clone());
    ctx.river_kinds.push(RiverPathKind::Medium);
    ctx.used_sources.insert(hex_key(sq, sr));
    mark_river_path(ctx.hexes, &out);
    true
}

/// Web `pushShort` (:11777): only within `SHORT_RIVER_MAX_DIST_FROM_MEDIUM` of a medium river.
pub fn push_short(ctx: &mut GridSourcePlaceCtx<'_>, path: &[RiverCoord], sq: i64, sr: i64) -> bool {
    let medium_keys =
        collect_path_hex_keys_for_kinds(ctx.river_paths, ctx.river_kinds, &[RiverPathKind::Medium]);
    if medium_keys.is_empty() {
        return false;
    }
    if nearest_river_hex_distance(sq, sr, &medium_keys, None)
        > SHORT_RIVER_MAX_DIST_FROM_MEDIUM as f64
    {
        return false;
    }
    let Some(out) = finalize_short_path(
        ctx.hexes,
        path,
        ctx.river_paths,
        ctx.river_kinds,
        ctx.width,
        ctx.height,
        ctx.ocean_connected,
    ) else {
        return false;
    };
    ctx.river_paths.push(out.clone());
    ctx.river_kinds.push(RiverPathKind::Short);
    ctx.used_sources.insert(hex_key(sq, sr));
    mark_river_path(ctx.hexes, &out);
    true
}

/// Bridges `ctx.pushMain` to the `PushMainFn` form used by `tryPlaceMainRiverFromCoast`: when the callee has taken
/// `ctx.main_keys_cache` out of the context (`keys` IS that cache, web alias `mainKeys === ctx.mainKeysCache`), it
/// is put back for the duration of the push so the generator closure sees and updates the same set.
pub fn call_main_with_alias(
    main: &mut GridPushFn<'_>,
    ctx: &mut GridSourcePlaceCtx<'_>,
    keys: &mut HashSet<String>,
    path: &[RiverCoord],
    sq: i64,
    sr: i64,
) -> bool {
    if ctx.main_keys_cache.is_some() {
        return main(ctx, path, sq, sr);
    }
    ctx.main_keys_cache = Some(std::mem::take(keys));
    let ok = main(ctx, path, sq, sr);
    *keys = ctx.main_keys_cache.take().unwrap_or_default();
    ok
}

/// `tryPlaceMainRiverFromCoast(ctx, land, massSet, mainKeysCache, softAcceptLen)` with `ctx.pushMain`.
fn from_coast(
    ctx: &mut GridSourcePlaceCtx<'_>,
    pushers: &mut GridPushers<'_, '_>,
    land: &[Cell],
    mass_set: &HashSet<String>,
    main_keys_cache: Option<&mut HashSet<String>>,
    soft_accept_len: Option<usize>,
) -> bool {
    let main = &mut *pushers.main;
    let mut push = |c: &mut GridSourcePlaceCtx<'_>,
                    k: &mut HashSet<String>,
                    p: &[RiverCoord],
                    q: i64,
                    r: i64|
     -> bool { call_main_with_alias(main, c, k, p, q, r) };
    try_place_main_river_from_coast(
        ctx,
        land,
        mass_set,
        main_keys_cache,
        soft_accept_len,
        &mut push,
    )
}

// ---------------------------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------------------------

fn avg_sea_dist(cells: &[Cell], sea_dist: &HashMap<String, i64>) -> f64 {
    let mut s = 0.0;
    for &(q, r) in cells {
        s += sea_dist.get(&hex_key(q, r)).copied().unwrap_or(0) as f64;
    }
    if cells.is_empty() {
        0.0
    } else {
        s / cells.len() as f64
    }
}

/// Saved scalar fields of a web `{...ctx, ...}` copy.
#[derive(Clone)]
struct Saved {
    accept_len: usize,
    source_sep: f64,
    relax_sea_buffer: Option<bool>,
    allow_relief_traversal: Option<bool>,
    place_mode: Option<GridPlaceMode>,
    target_river_kinds: Option<Vec<RiverPathKind>>,
}

fn save(ctx: &GridSourcePlaceCtx<'_>) -> Saved {
    Saved {
        accept_len: ctx.accept_len,
        source_sep: ctx.source_sep,
        relax_sea_buffer: ctx.relax_sea_buffer,
        allow_relief_traversal: ctx.allow_relief_traversal,
        place_mode: ctx.place_mode,
        target_river_kinds: ctx.target_river_kinds.clone(),
    }
}

fn restore(ctx: &mut GridSourcePlaceCtx<'_>, s: Saved) {
    ctx.accept_len = s.accept_len;
    ctx.source_sep = s.source_sep;
    ctx.relax_sea_buffer = s.relax_sea_buffer;
    ctx.allow_relief_traversal = s.allow_relief_traversal;
    ctx.place_mode = s.place_mode;
    ctx.target_river_kinds = s.target_river_kinds;
}

/// `tryPlaceGridSource({...ctx, acceptLen, sourceSep, [relaxSeaBuffer]}, q, r, massSet)`.
#[allow(clippy::too_many_arguments)]
fn grid_source_with(
    ctx: &mut GridSourcePlaceCtx<'_>,
    pushers: &mut GridPushers<'_, '_>,
    q: i64,
    r: i64,
    mass_set: &HashSet<String>,
    accept_len: usize,
    source_sep: f64,
    relax_sea_buffer: Option<bool>,
) -> bool {
    let saved = save(ctx);
    ctx.accept_len = accept_len;
    ctx.source_sep = source_sep;
    if relax_sea_buffer.is_some() {
        ctx.relax_sea_buffer = relax_sea_buffer;
    }
    let ok = try_place_grid_source(ctx, pushers, q, r, Some(mass_set));
    restore(ctx, saved);
    ok
}

fn has_mass_river(paths: &[Vec<RiverCoord>], mass_set: &HashSet<String>) -> bool {
    paths
        .iter()
        .any(|p| p.iter().any(|c| mass_set.contains(&hex_key(c.q, c.r))))
}

/// Coverage cells of the mass (web `[...landHexesByCoverageCell(massSet, cellSize).values()]`).
fn coverage_cells(mass: &[String], cell_size: i64) -> Vec<Vec<Cell>> {
    land_hexes_by_coverage_cell(mass, cell_size)
        .into_iter()
        .map(|(_, v)| v)
        .collect()
}

// ---------------------------------------------------------------------------------------------
// listUnfilledRiverGridCells / enforceHardRiverGridStarts
// ---------------------------------------------------------------------------------------------

/// Web `listUnfilledRiverGridCells(massSet, hexes, cellSize, seaDist, minInland = 2)` (:11148): coverage cells
/// (>= `minLandHexesForRiverCell`, eligible, without a river hex) sorted by average sea distance descending.
pub fn list_unfilled_river_grid_cells(
    mass: &[String],
    hexes: &HexRecord,
    cell_size: i64,
    sea_dist: &HashMap<String, i64>,
    min_inland: Option<i64>,
) -> Vec<Vec<Cell>> {
    let mass = unique_keys(mass);
    let min_land = min_land_hexes_for_river_cell(cell_size);
    let min_inland = min_inland.unwrap_or(2);
    let mut cells: Vec<Vec<Cell>> = coverage_cells(&mass, cell_size)
        .into_iter()
        .filter(|land| land.len() as i64 >= min_land)
        .filter(|land| cell_eligible_for_river_placement(land, sea_dist, Some(min_inland)))
        .filter(|land| !cell_has_river_hex(land, hexes))
        .collect();
    // web: `.sort((a, b) => avg(b) - avg(a))` (stable)
    cells.sort_by(|a, b| {
        avg_sea_dist(b, sea_dist)
            .partial_cmp(&avg_sea_dist(a, sea_dist))
            .unwrap_or(std::cmp::Ordering::Equal)
    });
    cells
}

/// Scalar arguments of web `enforceHardRiverGridStarts` (:10981).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct HardGridStartArgs {
    pub cell_size: i64,
    pub max_len: i64,
    pub relief_source_bonus: f64,
    pub expand_source_radius: i64,
    pub min_inland_from_sea: i64,
    pub base_source_sep: f64,
    pub accept_len: usize,
}

#[derive(Debug, Clone, Copy)]
struct RetryPass {
    accept_len: usize,
    source_sep: f64,
    expand: i64,
    min_inland: i64,
}

/// Web `enforceHardRiverGridStarts(hexes, massSet, cellSize, seaDist, riverPaths, gridCtx, maxLen, ...)` (:10981):
/// hard fill of grid cell starts (bootstrap river on a mass without rivers, retry passes with relaxed criteria,
/// force fill, BFS fallback). `hexes`/`riverPaths` are the context's (web passes the same objects). `max_len` is
/// unused in the web body. Returns the number of placed rivers.
pub fn enforce_hard_river_grid_starts(
    ctx: &mut GridSourcePlaceCtx<'_>,
    pushers: &mut GridPushers<'_, '_>,
    mass: &[String],
    sea_dist: &HashMap<String, i64>,
    args: HardGridStartArgs,
) -> usize {
    let mass = unique_keys(mass);
    let mass_set: HashSet<String> = mass.iter().cloned().collect();
    let min_land = min_land_hexes_for_river_cell(args.cell_size);
    let mut placed = 0usize;

    let list_eligible = |hexes: &HexRecord, prefer_inland: bool| -> Vec<Vec<Cell>> {
        let mut v: Vec<Vec<Cell>> = coverage_cells(&mass, args.cell_size)
            .into_iter()
            .filter(|land| land.len() as i64 >= min_land)
            .filter(|land| cell_eligible_for_river_placement(land, sea_dist, Some(2)))
            .filter(|land| !cell_has_river_hex(land, hexes))
            .collect();
        v.sort_by(|a, b| {
            let da = avg_sea_dist(a, sea_dist);
            let db = avg_sea_dist(b, sea_dist);
            let d = if prefer_inland { db - da } else { da - db };
            d.partial_cmp(&0.0).unwrap_or(std::cmp::Ordering::Equal)
        });
        v
    };

    let accept_len = args.accept_len;
    let base_sep = args.base_source_sep;
    let expand = args.expand_source_radius;
    let min_inland = args.min_inland_from_sea;
    let retry_passes: Vec<RetryPass> = if ctx.large_map_perf {
        vec![
            RetryPass {
                accept_len,
                source_sep: base_sep,
                expand,
                min_inland,
            },
            RetryPass {
                accept_len: 3,
                source_sep: 1.0_f64.max(base_sep - 2.0),
                expand: expand + 2,
                min_inland: 1,
            },
        ]
    } else {
        vec![
            RetryPass {
                accept_len,
                source_sep: base_sep,
                expand,
                min_inland,
            },
            RetryPass {
                accept_len: 3.max(accept_len.saturating_sub(1)),
                source_sep: 2.0_f64.max(base_sep - 2.0),
                expand: expand + 1,
                min_inland: 1.max(min_inland - 1),
            },
            RetryPass {
                accept_len: 3,
                source_sep: 2.0,
                expand: expand + 2,
                min_inland: 1,
            },
            RetryPass {
                accept_len: 3,
                source_sep: 1.0,
                expand: expand + 3,
                min_inland: 1,
            },
            RetryPass {
                accept_len: 3,
                source_sep: 0.0,
                expand: expand + 4,
                min_inland: 1,
            },
        ]
    };

    // Bootstrap: the first river ON this mass -> sea (network for tributaries).
    if !has_mass_river(ctx.river_paths, &mass_set) {
        let first = list_eligible(&*ctx.hexes, false).into_iter().next();
        if let Some(bootstrap_land) = first {
            if from_coast(ctx, pushers, &bootstrap_land, &mass_set, None, Some(3)) {
                placed += 1;
            } else {
                let mut ranked: Vec<(i64, i64, i64)> = bootstrap_land
                    .iter()
                    .map(|&(q, r)| (q, r, sea_dist.get(&hex_key(q, r)).copied().unwrap_or(0)))
                    .filter(|c| c.2 >= 1)
                    .collect();
                ranked.sort_by_key(|c| c.2);
                for &(cq, cr, cd) in ranked.iter().take(24) {
                    if matches!(
                        ctx.place_mode,
                        Some(GridPlaceMode::Medium | GridPlaceMode::Short)
                    ) {
                        if grid_source_with(ctx, pushers, cq, cr, &mass_set, 3, 0.0, None) {
                            placed += 1;
                            break;
                        }
                        continue;
                    }
                    let trace_max = river_trace_budget_for_sea_dist(
                        cd,
                        ctx.min_len as i64,
                        ctx.max_len as i64,
                        ctx.large_map_perf,
                    );
                    let sea_path = {
                        let opts = TraceRiverOpts {
                            sea_dist: Some(ctx.sea_dist),
                            open_ocean_dist: Some(ctx.open_ocean_dist),
                            ocean_connected: Some(ctx.ocean_connected),
                            map_width: Some(ctx.width),
                            map_height: Some(ctx.height),
                            rand: Some(&mut *ctx.rand),
                            min_len: Some(ctx.min_len),
                            land_centroid: ctx.mass_centroid,
                            land_center_square: ctx.mass_center_square,
                            hard_meander_len: Some(ctx.trace_opts_base.hard_meander_len),
                            mouth_tail_len: Some(ctx.trace_opts_base.mouth_tail_len),
                            ..TraceRiverOpts::default()
                        };
                        trace_river_from_coast(&*ctx.hexes, cq, cr, trace_max.max(0) as usize, opts)
                    };
                    if sea_path.len() >= ctx.trace_min_len {
                        let (sq, sr) = (sea_path[0].q, sea_path[0].r);
                        if (pushers.main)(ctx, &sea_path, sq, sr) {
                            placed += 1;
                            break;
                        }
                    }
                }
            }
        }
    }

    for pass in &retry_passes {
        let unfilled = list_eligible(&*ctx.hexes, true);
        if unfilled.is_empty() {
            break;
        }
        for land in &unfilled {
            if cell_has_river_hex(land, &*ctx.hexes) {
                continue;
            }
            // rankCandidates(land): one rand() per hex not in usedSources (before the filter).
            struct Cand {
                q: i64,
                r: i64,
                score: f64,
            }
            let mut ranked: Vec<Cand> = Vec::new();
            for &(q, r) in land {
                let k = hex_key(q, r);
                if ctx.used_sources.contains(&k) {
                    continue;
                }
                let d = sea_dist.get(&k).copied().unwrap_or(0);
                let mut score = d as f64 + (ctx.rand)() * 4.0;
                let t = ctx.hexes.get(&k).map(|h| h.terrain);
                if args.relief_source_bonus > 0.0 && t.is_some_and(is_relief_river_source) {
                    score += args.relief_source_bonus;
                } else if t.is_some_and(is_river_land_terrain) {
                    score += 12.0;
                }
                if d >= pass.min_inland && t.is_some_and(is_river_land_terrain) {
                    ranked.push(Cand { q, r, score });
                }
            }
            ranked.sort_by(|a, b| {
                b.score
                    .partial_cmp(&a.score)
                    .unwrap_or(std::cmp::Ordering::Equal)
            });
            let relax = Some(pass.accept_len <= 3);
            let mut ok = false;
            for c in &ranked {
                if grid_source_with(
                    ctx,
                    pushers,
                    c.q,
                    c.r,
                    &mass_set,
                    pass.accept_len,
                    pass.source_sep,
                    relax,
                ) {
                    placed += 1;
                    ok = true;
                    break;
                }
            }
            if ok || cell_has_river_hex(land, &*ctx.hexes) {
                continue;
            }
            for (q, r) in expand_river_source_candidates(land, &mass_set, pass.expand) {
                if grid_source_with(
                    ctx,
                    pushers,
                    q,
                    r,
                    &mass_set,
                    pass.accept_len,
                    pass.source_sep,
                    relax,
                ) {
                    placed += 1;
                    break;
                }
            }
            if cell_has_river_hex(land, &*ctx.hexes) {
                continue;
            }
            for &(q, r) in land {
                if grid_source_with(
                    ctx,
                    pushers,
                    q,
                    r,
                    &mass_set,
                    pass.accept_len,
                    pass.source_sep,
                    relax,
                ) {
                    placed += 1;
                    break;
                }
            }
        }
    }

    for land in list_eligible(&*ctx.hexes, true) {
        if cell_has_river_hex(&land, &*ctx.hexes) {
            continue;
        }
        for &(q, r) in &land {
            if grid_source_with(ctx, pushers, q, r, &mass_set, 3, 0.0, Some(true)) {
                placed += 1;
                break;
            }
        }
    }

    // BFS fallback: dry patch behind mountains - tributary to the nearest river over lowland.
    for land in list_eligible(&*ctx.hexes, true) {
        if cell_has_river_hex(&land, &*ctx.hexes) {
            continue;
        }
        if try_force_cell_river_connection(ctx, pushers, &land, &mass_set) {
            placed += 1;
        }
    }
    placed
}

// ---------------------------------------------------------------------------------------------
// ensureRiverGridAndProximity
// ---------------------------------------------------------------------------------------------

/// Web `ensureRiverGridAndProximity(hexes, massSet, cellSize, seaDist, gridCtx, maxProximityDist =
/// RIVER_PROXIMITY_MAX_DIST, roundProfile = 'normal')` (:11172): final hard pass - every N x N cell has a river hex
/// and the max land->river distance is <= `maxProximityDist` (rounds of force fill, then mop-up rounds).
/// Everything runs on `forceCtx = {...gridCtx, acceptLen: 3, sourceSep: 0, relaxSeaBuffer: true,
/// allowReliefTraversal: true, placeMode: gridCtx.placeMode ?? 'medium'}`.
pub fn ensure_river_grid_and_proximity(
    ctx: &mut GridSourcePlaceCtx<'_>,
    pushers: &mut GridPushers<'_, '_>,
    mass: &[String],
    cell_size: i64,
    sea_dist: &HashMap<String, i64>,
    max_proximity_dist: Option<i64>,
    round_profile: Option<RiverRoundProfile>,
) -> usize {
    let saved = save(ctx);
    ctx.accept_len = 3;
    ctx.source_sep = 0.0;
    ctx.relax_sea_buffer = Some(true);
    ctx.allow_relief_traversal = Some(true);
    ctx.place_mode = Some(ctx.place_mode.unwrap_or(GridPlaceMode::Medium));
    let placed = ensure_prox_inner(
        ctx,
        pushers,
        mass,
        cell_size,
        sea_dist,
        max_proximity_dist.unwrap_or(RIVER_PROXIMITY_MAX_DIST),
        round_profile.unwrap_or(RiverRoundProfile::Normal),
    );
    restore(ctx, saved);
    placed
}

fn subdivide(
    ctx: &mut GridSourcePlaceCtx<'_>,
    pushers: &mut GridPushers<'_, '_>,
    patch: &[Cell],
    mass_set: &HashSet<String>,
) -> bool {
    with_shared_pushers(pushers, |pa, pb| {
        let mut force =
            |c: &mut GridSourcePlaceCtx<'_>, land: &[(i64, i64)], m: &HashSet<String>| {
                try_force_cell_river_connection(c, pb, land, m)
            };
        try_subdivide_dry_patch(ctx, pa, patch, mass_set, &mut force)
    })
}

fn ensure_prox_inner(
    ctx: &mut GridSourcePlaceCtx<'_>,
    pushers: &mut GridPushers<'_, '_>,
    mass: &[String],
    cell_size: i64,
    sea_dist: &HashMap<String, i64>,
    max_prox: i64,
    profile: RiverRoundProfile,
) -> usize {
    let mass = unique_keys(mass);
    let mass_set: HashSet<String> = mass.iter().cloned().collect();
    let max_rounds = river_proximity_max_rounds(mass.len(), profile);
    let dry_limit = MAX_DRY_LOWLAND_PATCH_HEXES + 5;
    let mut placed = 0usize;

    for _round in 0..max_rounds {
        let prox_stats = compute_river_proximity_stats(&mass, &*ctx.hexes, true);
        let prox_gap = prox_stats.max_dist;
        let dry_gap_early = max_dry_lowland_patch_size(&mass, &*ctx.hexes);
        let unfilled =
            list_unfilled_river_grid_cells(&mass, &*ctx.hexes, cell_size, sea_dist, None);
        if prox_gap <= max_prox && dry_gap_early <= dry_limit && unfilled.is_empty() {
            break;
        }

        let mut round_placed = 0usize;
        for land in &unfilled {
            if cell_has_river_hex(land, &*ctx.hexes) {
                continue;
            }
            if try_force_cell_river_connection(ctx, pushers, land, &mass_set) {
                round_placed += 1;
                continue;
            }
            if try_force_river_through_dry_patch(ctx, pushers, land, &mass_set) {
                round_placed += 1;
                continue;
            }
            for &(q, r) in land.iter().take(10) {
                if try_place_grid_source(ctx, pushers, q, r, Some(&mass_set)) {
                    round_placed += 1;
                    break;
                }
            }
        }

        if round_placed == 0 && prox_gap > max_prox {
            if let Some(far) = prox_stats.farthest.filter(|f| f.dist > max_prox) {
                if try_force_cell_river_connection(ctx, pushers, &[(far.q, far.r)], &mass_set)
                    || try_place_grid_source(ctx, pushers, far.q, far.r, Some(&mass_set))
                {
                    round_placed += 1;
                }
            }
            let dry = find_largest_dry_lowland_patch(&mass, &*ctx.hexes);
            if round_placed == 0 {
                if let Some(dry) = dry.filter(|d| d.len() >= 4) {
                    if try_force_cell_river_connection(ctx, pushers, &dry, &mass_set)
                        || try_force_river_through_dry_patch(ctx, pushers, &dry, &mass_set)
                        || (dry.len() > MAX_DRY_LOWLAND_PATCH_HEXES
                            && subdivide(ctx, pushers, &dry, &mass_set))
                    {
                        round_placed += 1;
                    }
                }
            }
        }

        if max_dry_lowland_patch_size(&mass, &*ctx.hexes) > MAX_DRY_LOWLAND_PATCH_HEXES {
            enforce_max_dry_lowland_patches(&mass, ctx, pushers, profile);
        }

        placed += round_placed;
        let dry_gap = max_dry_lowland_patch_size(&mass, &*ctx.hexes);
        if round_placed == 0 && unfilled.is_empty() && prox_gap <= max_prox && dry_gap <= dry_limit
        {
            break;
        }
    }

    for _mop in 0..proximity_mop_rounds(profile) {
        let final_prox = compute_river_proximity_stats(&mass, &*ctx.hexes, true);
        if final_prox.max_dist <= max_prox {
            break;
        }
        let Some(far) = final_prox.farthest else {
            break;
        };
        let cell = [(far.q, far.r)];
        let fixed = try_force_cell_river_connection(ctx, pushers, &cell, &mass_set)
            || try_place_grid_source(ctx, pushers, far.q, far.r, Some(&mass_set))
            || try_force_river_through_dry_patch(ctx, pushers, &cell, &mass_set);
        if fixed {
            placed += 1;
        } else {
            break;
        }
    }
    placed
}

// ---------------------------------------------------------------------------------------------
// bootstrapMainRiversFromCoast
// ---------------------------------------------------------------------------------------------

/// Web `bootstrapMainRiversFromCoast(massSet, seaDist, gridCtx, maxRivers, onAttempt?, softAcceptLen?)` (:11271):
/// Pangea stage 1 - main rivers traced from spread coast mouths inland. `max_rivers = None` is `Infinity`.
pub fn bootstrap_main_rivers_from_coast(
    ctx: &mut GridSourcePlaceCtx<'_>,
    pushers: &mut GridPushers<'_, '_>,
    mass: &[String],
    sea_dist: &HashMap<String, i64>,
    max_rivers: Option<usize>,
    mut on_attempt: Option<&mut dyn FnMut()>,
    soft_accept_len: Option<usize>,
) -> usize {
    let mass = unique_keys(mass);
    let mass_set: HashSet<String> = mass.iter().cloned().collect();
    let mut placed = 0usize;
    let target_len = ctx.min_len;
    let accept_threshold = match soft_accept_len {
        Some(s) if s < target_len => s,
        _ => target_len,
    };
    let land: Vec<Cell> = mass.iter().map(|k| parse_key(k)).collect();
    let mut mouths = collect_coast_mouth_candidates(&land, &*ctx.hexes, sea_dist, 2);
    {
        let rand = &mut *ctx.rand;
        // web: `mouths.sort((a, b) => a.d - b.d || gridCtx.rand() * 2 - 1)` (V8 TimSort)
        js_array_sort_by(&mut mouths, |a, b| {
            let diff = (a.d - b.d) as f64;
            if diff != 0.0 {
                diff
            } else {
                rand() * 2.0 - 1.0
            }
        });
    }

    let min_sep = pangea_bootstrap_mouth_min_sep(ctx.width, ctx.height);
    let unlimited = max_rivers.is_none();
    let mouth_pool_cap = match max_rivers {
        None => mouths.len(),
        Some(m) => m + 12,
    };
    let mut picked: Vec<CoastMouthCandidate> = Vec::new();
    for m in &mouths {
        if picked.len() >= mouth_pool_cap {
            break;
        }
        if picked
            .iter()
            .all(|p| hex_distance_axial(p.q, p.r, m.q, m.r) as i64 >= min_sep)
        {
            picked.push(*m);
        }
    }
    let candidates: Vec<CoastMouthCandidate> = if picked.is_empty() {
        mouths.iter().take(mouth_pool_cap.max(1)).copied().collect()
    } else {
        picked
    };

    // web: `mainKeys = gridCtx.mainKeysCache ?? collect(...)` - an alias of the cache when it exists.
    let aliased = ctx.main_keys_cache.is_some();
    let mut own: HashSet<String> = if aliased {
        HashSet::new()
    } else {
        collect_path_hex_keys_for_kinds(ctx.river_paths, ctx.river_kinds, &[RiverPathKind::Main])
    };
    let mut consecutive_fails: i64 = 0;
    let max_consecutive_fails = if unlimited {
        (candidates.len() as i64).max(1)
    } else {
        pangea_bootstrap_max_consecutive_fails(river_map_area_scale(ctx.width, ctx.height))
    };
    let growth_cap = pangea_coast_river_growth_cap(ctx.max_len as i64, ctx.width.min(ctx.height));

    for mouth in &candidates {
        if max_rivers.is_some_and(|m| placed >= m) {
            break;
        }
        if consecutive_fails >= max_consecutive_fails {
            break;
        }
        if let Some(f) = reb(&mut on_attempt) {
            f();
        }
        let trace_max = river_trace_budget_for_sea_dist(
            mouth.d,
            target_len as i64,
            growth_cap,
            ctx.large_map_perf,
        );
        let keys: HashSet<String> = if aliased {
            ctx.main_keys_cache.take().unwrap_or_default()
        } else {
            std::mem::take(&mut own)
        };
        let path = {
            let opts = TraceRiverOpts {
                sea_dist: Some(ctx.sea_dist),
                open_ocean_dist: Some(ctx.open_ocean_dist),
                ocean_connected: Some(ctx.ocean_connected),
                map_width: Some(ctx.width),
                map_height: Some(ctx.height),
                rand: Some(&mut *ctx.rand),
                min_len: Some(target_len),
                block_river_keys: Some(&keys),
                min_path_sep: Some(MAIN_RIVER_MIN_PATH_SEP),
                river_sep_index: ctx.river_sep_index.as_ref(),
                land_centroid: ctx.mass_centroid,
                land_center_square: ctx.mass_center_square,
                hard_meander_len: Some(ctx.trace_opts_base.hard_meander_len),
                mouth_tail_len: Some(ctx.trace_opts_base.mouth_tail_len),
                allow_relief_traversal: ctx.allow_relief_traversal,
                ..TraceRiverOpts::default()
            };
            trace_river_from_coast(
                &*ctx.hexes,
                mouth.q,
                mouth.r,
                trace_max.max(0) as usize,
                opts,
            )
        };
        let too_close = path.len() < accept_threshold
            || is_path_too_close_to_river_hexes(
                &path,
                &keys,
                MAIN_RIVER_MIN_PATH_SEP,
                ctx.river_sep_index.as_ref(),
            );
        if aliased {
            ctx.main_keys_cache = Some(keys);
        } else {
            own = keys;
        }
        if too_close {
            consecutive_fails += 1;
            continue;
        }
        let (sq, sr) = (path[0].q, path[0].r);
        if (pushers.main)(ctx, &path, sq, sr) {
            placed += 1;
            consecutive_fails = 0;
            if aliased {
                if let Some(c) = ctx.main_keys_cache.as_mut() {
                    add_path_keys_to_set(&path, c);
                }
            } else {
                add_path_keys_to_set(&path, &mut own);
            }
        } else {
            consecutive_fails += 1;
        }
    }

    if !land_mass_has_main_river(&mass, ctx.river_paths, ctx.river_kinds) && !land.is_empty() {
        if let Some(f) = reb(&mut on_attempt) {
            f();
        }
        let explicit = if aliased { None } else { Some(&mut own) };
        if from_coast(ctx, pushers, &land, &mass_set, explicit, soft_accept_len) {
            placed += 1;
        }
    }
    placed
}

// ---------------------------------------------------------------------------------------------
// ensureMassRiverGridCoverage
// ---------------------------------------------------------------------------------------------

/// Web `opts` of `ensureMassRiverGridCoverage` (:11547). `grid_ctx` = `opts.gridCtx` given (it is the passed
/// context itself); `None` numbers = web defaults.
#[derive(Debug, Clone, Copy, Default, PartialEq)]
pub struct EnsureMassOpts {
    pub sparse_main_only: bool,
    pub require_river_hex: bool,
    pub grid_stride: Option<i64>,
    pub relief_source_bonus: Option<f64>,
    pub expand_source_radius: Option<i64>,
    pub min_inland_from_sea: Option<i64>,
    pub grid_ctx: bool,
    pub accept_len: Option<usize>,
    pub max_cells_to_process: Option<usize>,
    pub skip_heavy_fallback: bool,
    pub coast_only_main: bool,
}

/// Web `tryPlace(sq, sr)` callback of `ensureMassRiverGridCoverage`.
pub type TryPlaceFn<'p> =
    dyn FnMut(&mut GridSourcePlaceCtx<'_>, &mut GridPushers<'_, '_>, i64, i64) -> bool + 'p;

/// Web `ensureMassRiverGridCoverage(hexes, massSet, cellSize, seaDist, riverPaths, riverKinds, usedSources, tryPlace,
/// rand, maxLen, opts)` (:11547): every (sparse) coverage cell gets a main river source / river hex. `hexes`,
/// `riverPaths`, `riverKinds`, `usedSources`, `rand` are the context's (the web callers pass the same objects);
/// `maxLen` is unused in the web body.
pub fn ensure_mass_river_grid_coverage(
    ctx: &mut GridSourcePlaceCtx<'_>,
    pushers: &mut GridPushers<'_, '_>,
    mass: &[String],
    cell_size: i64,
    sea_dist: &HashMap<String, i64>,
    try_place: &mut TryPlaceFn<'_>,
    opts: EnsureMassOpts,
) -> usize {
    let mass = unique_keys(mass);
    let mass_set: HashSet<String> = mass.iter().cloned().collect();
    let min_land = min_land_hexes_for_river_cell(cell_size);
    let grid_stride = opts.grid_stride.unwrap_or(MAIN_RIVER_GRID_STRIDE);
    let relief_bonus = opts.relief_source_bonus.unwrap_or(0.0);
    let expand_radius = opts.expand_source_radius.unwrap_or(2);
    let min_inland = opts
        .min_inland_from_sea
        .unwrap_or(RIVER_MIN_INLAND_FROM_SEA);
    let max_cells = opts.max_cells_to_process.unwrap_or(usize::MAX);
    let skip_heavy = opts.skip_heavy_fallback;
    let coast_only_main = opts.coast_only_main;
    let mut placed = 0usize;

    let mut cell_list: Vec<Vec<Cell>> = coverage_cells(&mass, cell_size)
        .into_iter()
        .filter(|land| land.len() as i64 >= min_land)
        .filter(|land| {
            !opts.sparse_main_only || is_sparse_main_coverage_cell(land, cell_size, grid_stride)
        })
        .filter(|land| cell_eligible_for_river_placement(land, sea_dist, Some(min_inland)))
        .collect();
    cell_list.sort_by(|a, b| {
        avg_sea_dist(a, sea_dist)
            .partial_cmp(&avg_sea_dist(b, sea_dist))
            .unwrap_or(std::cmp::Ordering::Equal)
    });

    let cell_satisfied = |ctx: &GridSourcePlaceCtx<'_>, land: &[Cell]| -> bool {
        if opts.require_river_hex {
            cell_has_river_hex(land, &*ctx.hexes)
        } else {
            cell_has_main_river_source(land, ctx.river_paths, ctx.river_kinds)
        }
    };

    // web: a fresh snapshot (not the generator cache), never refreshed.
    let mut main_keys_cache: Option<HashSet<String>> = if opts.grid_ctx {
        Some(collect_path_hex_keys_for_kinds(
            ctx.river_paths,
            ctx.river_kinds,
            &[RiverPathKind::Main],
        ))
    } else {
        None
    };

    for (cells_processed, land) in cell_list.iter().enumerate() {
        if cells_processed >= max_cells {
            break;
        }
        if cell_satisfied(ctx, land) {
            continue;
        }

        if opts.sparse_main_only && opts.grid_ctx {
            let accept_len = opts.accept_len.unwrap_or(ctx.min_len);
            let soft = if accept_len < ctx.min_len {
                Some(accept_len)
            } else {
                None
            };
            if from_coast(
                ctx,
                pushers,
                land,
                &mass_set,
                main_keys_cache.as_mut(),
                soft,
            ) {
                placed += 1;
                continue;
            }
            if coast_only_main {
                let soft2 = 3.max(accept_len);
                if from_coast(
                    ctx,
                    pushers,
                    land,
                    &mass_set,
                    main_keys_cache.as_mut(),
                    Some(soft2),
                ) {
                    placed += 1;
                }
                continue;
            }
        }

        if coast_only_main {
            continue;
        }

        struct Cand {
            q: i64,
            r: i64,
            score: f64,
        }
        let mut ranked: Vec<Cand> = Vec::new();
        for &(q, r) in land {
            let k = hex_key(q, r);
            if ctx.used_sources.contains(&k) {
                continue;
            }
            let d = sea_dist.get(&k).copied().unwrap_or(0);
            let mut score = d as f64 + (ctx.rand)() * 4.0;
            let t = ctx.hexes.get(&k).map(|h| h.terrain);
            if relief_bonus > 0.0 && t.is_some_and(is_relief_river_source) {
                score += relief_bonus;
            } else if t.is_some_and(is_river_land_terrain) {
                score += 12.0;
            }
            if d >= min_inland {
                ranked.push(Cand { q, r, score });
            }
        }
        ranked.sort_by(|a, b| {
            b.score
                .partial_cmp(&a.score)
                .unwrap_or(std::cmp::Ordering::Equal)
        });

        let ranked_limit = if skip_heavy { 3 } else { ranked.len() };
        let mut ok = false;
        for c in ranked.iter().take(ranked_limit) {
            if try_place(ctx, pushers, c.q, c.r) {
                placed += 1;
                ok = true;
                break;
            }
        }
        if ok || cell_satisfied(ctx, land) {
            continue;
        }
        if skip_heavy {
            continue;
        }

        for (q, r) in expand_river_source_candidates(land, &mass_set, expand_radius) {
            if try_place(ctx, pushers, q, r) {
                placed += 1;
                break;
            }
        }
        if cell_satisfied(ctx, land) {
            continue;
        }

        let fallback: Vec<Cell> = land
            .iter()
            .copied()
            .filter(|&(q, r)| !ctx.used_sources.contains(&hex_key(q, r)))
            .filter(|&(q, r)| sea_dist.get(&hex_key(q, r)).copied().unwrap_or(0) >= min_inland)
            .take(6)
            .collect();
        let list: Vec<Cell> = if fallback.is_empty() {
            land.iter().copied().take(4).collect()
        } else {
            fallback
        };
        for (q, r) in list {
            if try_place(ctx, pushers, q, r) {
                placed += 1;
                break;
            }
        }
    }
    placed
}

// ---------------------------------------------------------------------------------------------
// generatePhase1MainRivers / generatePhase3ShortRivers
// ---------------------------------------------------------------------------------------------

/// Reborrows an optional `onAttempt` callback for a nested call.
fn reb<'s>(o: &'s mut Option<&mut dyn FnMut()>) -> Option<&'s mut dyn FnMut()> {
    match o {
        Some(f) => Some(&mut **f),
        None => None,
    }
}

fn no_place(_: &mut GridSourcePlaceCtx<'_>, _: &mut GridPushers<'_, '_>, _: i64, _: i64) -> bool {
    false
}

/// Web `generatePhase1MainRivers(hexes, massSet, seaDist, riverPaths, riverKinds, usedSources, gridCtx, maxLen,
/// riverParams, riverPerf, onAttempt?)` (:11362): stage 1 - main rivers, sparse grid, ocean -> inland (on
/// `ctx = {...gridCtx, placeMode: 'main-only'}`).
#[allow(clippy::too_many_arguments)]
pub fn generate_phase1_main_rivers(
    ctx: &mut GridSourcePlaceCtx<'_>,
    pushers: &mut GridPushers<'_, '_>,
    mass: &[String],
    sea_dist: &HashMap<String, i64>,
    max_len: i64,
    river_params: &RiverMapParams,
    river_perf: &RiverPerfCtx,
    on_attempt: Option<&mut dyn FnMut()>,
) -> usize {
    let saved = save(ctx);
    ctx.place_mode = Some(GridPlaceMode::MainOnly);
    let placed = phase1_inner(
        ctx,
        pushers,
        mass,
        sea_dist,
        max_len,
        river_params,
        river_perf,
        on_attempt,
    );
    restore(ctx, saved);
    placed
}

#[allow(clippy::too_many_arguments)]
fn phase1_inner(
    ctx: &mut GridSourcePlaceCtx<'_>,
    pushers: &mut GridPushers<'_, '_>,
    mass: &[String],
    sea_dist: &HashMap<String, i64>,
    max_len: i64,
    river_params: &RiverMapParams,
    river_perf: &RiverPerfCtx,
    mut on_attempt: Option<&mut dyn FnMut()>,
) -> usize {
    let mass = unique_keys(mass);
    let mass_set: HashSet<String> = mass.iter().cloned().collect();
    let max_gap = main_river_coast_mouth_max_gap_for_dims(ctx.width, ctx.height);

    if river_perf.pangea_single_mass {
        let grid_stride = if river_params.area_scale >= 3.0 { 2 } else { 3 };
        let mut placed = bootstrap_main_rivers_from_coast(
            ctx,
            pushers,
            &mass,
            sea_dist,
            None,
            reb(&mut on_attempt),
            None,
        );
        let min_len = ctx.min_len;
        placed += ensure_mass_river_grid_coverage(
            ctx,
            pushers,
            &mass,
            river_params.main_cell,
            sea_dist,
            &mut no_place,
            EnsureMassOpts {
                sparse_main_only: true,
                grid_stride: Some(grid_stride),
                relief_source_bonus: Some(0.0),
                expand_source_radius: Some(1),
                min_inland_from_sea: Some(1),
                grid_ctx: true,
                accept_len: Some(min_len),
                max_cells_to_process: None,
                skip_heavy_fallback: false,
                coast_only_main: false,
                require_river_hex: false,
            },
        );
        let ordered = OrderedKeySet::from_keys(mass.iter().cloned());
        placed += top_up_main_river_coast_mouth_gaps(&ordered, sea_dist, ctx, max_gap, Some(2));
        placed += ensure_pangea_interior_main_rivers(
            &mass,
            sea_dist,
            ctx,
            river_params,
            max_len,
            reb(&mut on_attempt),
            &mut *pushers.main,
        );
        return placed;
    }

    let grid_stride = if river_perf.large_map_perf {
        2.max(river_params.main_grid_stride)
    } else {
        river_params.main_grid_stride
    };
    let min_land = min_land_hexes_for_river_cell(river_params.main_cell);
    let cell_list: Vec<Vec<Cell>> = coverage_cells(&mass, river_params.main_cell)
        .into_iter()
        .filter(|land| land.len() as i64 >= min_land)
        .filter(|land| is_sparse_main_coverage_cell(land, river_params.main_cell, grid_stride))
        .filter(|land| cell_eligible_for_river_placement(land, sea_dist, Some(1)))
        .collect();

    let mut placed = 0usize;
    let mut cell_idx = 0usize;
    let soft_len = 3.max(ctx.trace_min_len);
    for land in &cell_list {
        cell_idx += 1;
        if let Some(f) = reb(&mut on_attempt) {
            f();
        }
        if from_coast(ctx, pushers, land, &mass_set, None, None)
            || from_coast(ctx, pushers, land, &mass_set, None, Some(soft_len))
        {
            placed += 1;
        }
        if cell_idx.is_multiple_of(4) {
            if let Some(f) = reb(&mut on_attempt) {
                f();
            }
        }
    }

    if !river_perf.large_map_perf {
        let min_len = ctx.min_len;
        placed += ensure_mass_river_grid_coverage(
            ctx,
            pushers,
            &mass,
            river_params.main_cell,
            sea_dist,
            &mut no_place,
            EnsureMassOpts {
                sparse_main_only: true,
                grid_stride: Some(grid_stride),
                relief_source_bonus: Some(0.0),
                expand_source_radius: Some(river_params.expand_source_radius),
                min_inland_from_sea: Some(1),
                grid_ctx: true,
                accept_len: Some(min_len),
                coast_only_main: true,
                ..EnsureMassOpts::default()
            },
        );
    }

    if !land_mass_has_main_river(&mass, ctx.river_paths, ctx.river_kinds) {
        for land in coverage_cells(&mass, river_params.main_cell) {
            if (land.len() as i64) < min_land {
                continue;
            }
            if let Some(f) = reb(&mut on_attempt) {
                f();
            }
            if from_coast(ctx, pushers, &land, &mass_set, None, Some(soft_len)) {
                placed += 1;
                break;
            }
            if land_mass_has_main_river(&mass, ctx.river_paths, ctx.river_kinds) {
                break;
            }
        }
    }

    let ordered = OrderedKeySet::from_keys(mass.iter().cloned());
    placed += top_up_main_river_coast_mouth_gaps(&ordered, sea_dist, ctx, max_gap, Some(2));
    placed
}

/// Web `generatePhase3ShortRivers(massSet, tributaryCell, seaDist, gridCtx, feederMinLen, feederSourceSep,
/// feederPasses)` (:11498): stage 3 - short tributaries at most `SHORT_RIVER_MAX_DIST_FROM_MEDIUM` hexes from a
/// medium river (medium keys are collected once, before the passes, as in the web).
#[allow(clippy::too_many_arguments)]
pub fn generate_phase3_short_rivers(
    ctx: &mut GridSourcePlaceCtx<'_>,
    pushers: &mut GridPushers<'_, '_>,
    mass: &[String],
    tributary_cell: i64,
    sea_dist: &HashMap<String, i64>,
    feeder_min_len: usize,
    feeder_source_sep: f64,
    feeder_passes: i64,
) -> usize {
    let medium_keys =
        collect_path_hex_keys_for_kinds(ctx.river_paths, ctx.river_kinds, &[RiverPathKind::Medium]);
    if medium_keys.is_empty() {
        return 0;
    }
    let mass = unique_keys(mass);
    let mass_set: HashSet<String> = mass.iter().cloned().collect();
    let saved = save(ctx);
    ctx.place_mode = Some(GridPlaceMode::Short);
    ctx.target_river_kinds = Some(vec![RiverPathKind::Medium]);
    ctx.accept_len = feeder_min_len;
    ctx.source_sep = feeder_source_sep;

    let mut placed = 0usize;
    let min_land = min_land_hexes_for_river_cell(tributary_cell);
    for _pass in 0..feeder_passes {
        let mut pass_placed = 0usize;
        for land in coverage_cells(&mass, tributary_cell) {
            if (land.len() as i64) < min_land {
                continue;
            }
            struct Cand {
                q: i64,
                r: i64,
                river_d: f64,
                inland: i64,
            }
            let mut ranked: Vec<Cand> = land
                .iter()
                .filter(|&&(q, r)| !ctx.used_sources.contains(&hex_key(q, r)))
                .map(|&(q, r)| Cand {
                    q,
                    r,
                    river_d: nearest_river_hex_distance(q, r, &medium_keys, None),
                    inland: sea_dist.get(&hex_key(q, r)).copied().unwrap_or(0),
                })
                .filter(|c| c.river_d > 0.0 && c.river_d <= SHORT_RIVER_MAX_DIST_FROM_MEDIUM as f64)
                .collect();
            ranked.sort_by(|a, b| {
                a.river_d
                    .partial_cmp(&b.river_d)
                    .unwrap_or(std::cmp::Ordering::Equal)
                    .then(b.inland.cmp(&a.inland))
            });
            for c in ranked.iter().take(6) {
                if try_place_grid_source(ctx, pushers, c.q, c.r, Some(&mass_set)) {
                    pass_placed += 1;
                    placed += 1;
                    break;
                }
            }
        }
        if pass_placed == 0 {
            break;
        }
    }
    restore(ctx, saved);
    placed
}

// ---------------------------------------------------------------------------------------------
// generateRivers
// ---------------------------------------------------------------------------------------------

/// Web `opts` of `generateRivers` (:11683). `world_typ` / `onProgress` have no effect on results (not ported).
#[derive(Debug, Clone, Default)]
pub struct GenerateRiversOpts {
    pub min_len: Option<i64>,
    pub max_len: Option<i64>,
    pub rivers_tier: Option<DensityTier>,
    pub river_params: Option<RiverMapParams>,
    /// riverGenSwitch.ts `getRiverGenPhase()`; `None` = web default `'main+medium'`.
    pub phase: Option<RiverGenPhase>,
}

/// Web `GenerateRiversResult`: `{ paths, kinds }`.
#[derive(Debug, Clone, PartialEq)]
pub struct GenerateRiversResult {
    pub paths: Vec<Vec<RiverCoord>>,
    pub kinds: Vec<RiverPathKind>,
}

/// Generator state set up at the start of web `generateRivers` (:11712-:11809): field cache, path lists,
/// `usedSources`, masses (>= 5 hexes, largest first), perf context, separations, `mainKeysCache`, `mainSepIndex`,
/// `usedMediumSpawnKeys`. [`RiverGenSetup::with_ctx`] builds the web `gridCtx` over it.
pub struct RiverGenSetup {
    pub width: i64,
    pub height: i64,
    pub fields: RiverFieldCache,
    pub river_paths: Vec<Vec<RiverCoord>>,
    pub river_kinds: Vec<RiverPathKind>,
    pub used_sources: HashSet<String>,
    pub masses: Vec<Vec<String>>,
    pub river_perf: RiverPerfCtx,
    pub river_params: RiverMapParams,
    pub min_len: i64,
    pub max_len: i64,
    pub min_source_sep: f64,
    pub feeder_min_source_sep: f64,
    pub main_keys_cache: HashSet<String>,
    pub main_sep_index: RiverHexSpatialIndex,
    pub used_medium_spawn_keys: HashSet<String>,
}

impl RiverGenSetup {
    /// The setup part of web `generateRivers` (:11712-:11809), with `minLen`/`maxLen` already resolved.
    pub fn new(
        hexes: &HexRecord,
        width: i64,
        height: i64,
        river_params: RiverMapParams,
        min_len: i64,
        max_len: i64,
    ) -> Self {
        let fields = build_river_field_cache(hexes, width, height);
        let mut masses: Vec<Vec<String>> = group_land_mass_keys(hexes)
            .into_iter()
            .filter(|m| m.len() >= 5)
            .collect();
        masses.sort_by_key(|m| std::cmp::Reverse(m.len()));
        let river_perf = build_river_perf_ctx(&masses, river_params.area_scale);
        let min_source_sep = 2.0_f64.max((river_params.main_cell as f64 * 0.25).floor());
        let feeder_min_source_sep =
            2.0_f64.max((river_params.tributary_cell as f64 * 0.35).floor());
        Self {
            width,
            height,
            fields,
            river_paths: Vec::new(),
            river_kinds: Vec::new(),
            used_sources: HashSet::new(),
            masses,
            river_perf,
            river_params,
            min_len,
            max_len,
            min_source_sep,
            feeder_min_source_sep,
            main_keys_cache: HashSet::new(),
            main_sep_index: RiverHexSpatialIndex::default(),
            used_medium_spawn_keys: HashSet::new(),
        }
    }

    /// Runs `f` on the web `gridCtx` (`acceptLen = traceMinLen = gridTraceMinLen`, `sourceSep = minSourceSep`, no
    /// `placeMode`) with the generator push callbacks and the given mass targets (web `setMassRiverTargets`).
    pub fn with_ctx<R>(
        &mut self,
        hexes: &mut HexRecord,
        rand: &mut dyn FnMut() -> f64,
        targets: Option<&MassRiverTargets>,
        f: impl FnOnce(&mut GridSourcePlaceCtx<'_>, &mut GridPushers<'_, '_>) -> R,
    ) -> R {
        let p = &self.river_params;
        let trace_min = p.grid_trace_min_len.max(0) as usize;
        let mut ctx = GridSourcePlaceCtx {
            hexes,
            width: self.width,
            height: self.height,
            river_paths: &mut self.river_paths,
            river_kinds: &mut self.river_kinds,
            used_sources: &mut self.used_sources,
            sea_dist: &self.fields.sea_dist,
            open_ocean_dist: &self.fields.open_ocean_dist,
            ocean_connected: &self.fields.ocean_connected,
            rand,
            min_len: self.min_len.max(0) as usize,
            max_len: self.max_len.max(0) as usize,
            accept_len: trace_min,
            source_sep: self.min_source_sep,
            trace_min_len: trace_min,
            trace_opts_base: GridTraceBase {
                hard_meander_len: p.hard_meander_len.max(0) as usize,
                mouth_tail_len: p.mouth_tail_len.max(0) as usize,
            },
            sea_buffer_opts: GridSeaBufferOpts {
                min_inland: p.min_inland_from_sea,
                mouth_tail: p.mouth_tail_len.max(0) as usize,
            },
            relax_sea_buffer: None,
            allow_relief_traversal: None,
            place_mode: None,
            target_river_kinds: None,
            used_medium_spawn_keys: Some(std::mem::take(&mut self.used_medium_spawn_keys)),
            pangea_single_mass: self.river_perf.pangea_single_mass,
            large_map_perf: self.river_perf.large_map_perf,
            main_keys_cache: Some(std::mem::take(&mut self.main_keys_cache)),
            river_sep_index: Some(std::mem::take(&mut self.main_sep_index)),
            mass_centroid: targets.and_then(|t| t.centroid),
            mass_center_square: targets.and_then(|t| t.center_square.as_ref()),
        };
        let mut pm = push_main;
        let mut pt = push_tributary;
        let mut pmd = push_medium;
        let mut ps = push_short;
        let mut pushers = GridPushers {
            main: &mut pm,
            tributary: &mut pt,
            medium: Some(&mut pmd),
            short: Some(&mut ps),
        };
        let out = f(&mut ctx, &mut pushers);
        let cache = ctx.main_keys_cache.take().unwrap_or_default();
        let idx = ctx.river_sep_index.take().unwrap_or_default();
        let spawn = ctx.used_medium_spawn_keys.take().unwrap_or_default();
        drop(ctx);
        self.main_keys_cache = cache;
        self.main_sep_index = idx;
        self.used_medium_spawn_keys = spawn;
        out
    }

    /// Stage 2 for one mass: web `setMassRiverTargets(hexes, massSet, mediumCtx)` +
    /// `generateMediumTributariesFromMainRivers(mediumCtx, massSet, maxLen)` with `mediumCtx = {...gridCtx,
    /// placeMode: 'medium'}` (shares `mainKeysCache`, `riverSepIndex` = `mainSepIndex`, `usedMediumSpawnKeys`).
    pub fn medium_for_mass(
        &mut self,
        hexes: &mut HexRecord,
        rand: &mut dyn FnMut() -> f64,
        mass: &[String],
    ) -> usize {
        let targets = set_mass_river_targets(hexes, mass);
        let mass_set: HashSet<String> = mass.iter().cloned().collect();
        let (w, h) = (self.width, self.height);
        let oc = &self.fields.ocean_connected;
        let used = &mut self.used_sources;
        let mut push = |hx: &mut HexRecord,
                        paths: &mut Vec<Vec<RiverCoord>>,
                        kinds: &mut Vec<RiverPathKind>,
                        path: &[RiverCoord],
                        sq: i64,
                        sr: i64|
         -> bool {
            let Some(out) = finalize_medium_path(hx, path, paths, kinds, w, h, oc) else {
                return false;
            };
            paths.push(out.clone());
            kinds.push(RiverPathKind::Medium);
            used.insert(hex_key(sq, sr));
            mark_river_path(hx, &out);
            true
        };
        let mut mctx = MediumGenCtx {
            hexes,
            width: w,
            height: h,
            river_paths: &mut self.river_paths,
            river_kinds: &mut self.river_kinds,
            sea_dist: &self.fields.sea_dist,
            rand,
            push_medium: Some(&mut push),
            large_map_perf: self.river_perf.large_map_perf,
            main_keys_cache: Some(std::mem::take(&mut self.main_keys_cache)),
            river_sep_index: Some(std::mem::take(&mut self.main_sep_index)),
            used_medium_spawn_keys: Some(std::mem::take(&mut self.used_medium_spawn_keys)),
            mass_center_square: targets.center_square.as_ref(),
        };
        let max_len = self.max_len.max(0) as usize;
        let n = generate_medium_tributaries_from_main_rivers(
            &mut mctx,
            &mass_set,
            max_len,
            MAIN_RIVER_MIN_PATH_SEP,
        );
        let cache = mctx.main_keys_cache.take().unwrap_or_default();
        let idx = mctx.river_sep_index.take().unwrap_or_default();
        let spawn = mctx.used_medium_spawn_keys.take().unwrap_or_default();
        drop(mctx);
        self.main_keys_cache = cache;
        self.main_sep_index = idx;
        self.used_medium_spawn_keys = spawn;
        n
    }
}

/// Web `generateRivers(hexes, width, height, rand, opts)` (:11683-:11928): rivers in 3 stages - 1) main rivers
/// ocean -> inland, 2) medium tributaries from main rivers (+ prune), 3) short tributaries, decorative tributaries
/// and dry patch closing (stage 3+ only with phase `all`; phase `main` stops after stage 1). Mutates `hexes`
/// (river marks) and returns the paths with their kinds.
pub fn generate_rivers(
    hexes: &mut HexRecord,
    width: i64,
    height: i64,
    rand: &mut dyn FnMut() -> f64,
    opts: &GenerateRiversOpts,
) -> GenerateRiversResult {
    // Terrain is fixed for the whole pass (only river marks change): memoise land centroids.
    let _centroid_memo = crate::domain::mapgen::rivers_a::walk::CentroidMemoScope::enter(hexes);
    let phase = opts.phase.unwrap_or(RiverGenPhase::MainMedium);
    let tier = opts.rivers_tier.unwrap_or(DensityTier::Medium);
    let river_params = opts
        .river_params
        .unwrap_or_else(|| resolve_river_map_params(tier, width, height));
    let min_len = opts.min_len.unwrap_or(river_params.min_len);
    let max_len = opts.max_len.unwrap_or(river_params.max_len);
    let mut s = RiverGenSetup::new(hexes, width, height, river_params, min_len, max_len);
    let masses = s.masses.clone();
    let perf = s.river_perf;
    let params = s.river_params;
    let sea_dist = s.fields.sea_dist.clone();

    // STAGE 1 - main rivers (gridCtx keeps the targets of the last mass: web mutates the shared gridCtx).
    // Web `stage1Attempts` / `stage1Budget` / `nMasses` (gen-helpers.ts:11813-11831): progress of stage 1.
    let aggressive = perf.pangea_single_mass || perf.large_map_perf;
    let n_masses = masses.len().max(1);
    let stage1_budget = if aggressive {
        (masses.first().map_or(100, Vec::len) / 400).clamp(24, 120)
    } else {
        n_masses
    };
    let mut stage1_attempts = 0usize;
    let mut grid_targets: Option<MassRiverTargets> = None;
    for (mi, mass) in masses.iter().enumerate() {
        let targets = set_mass_river_targets(hexes, mass);
        let mut on_attempt = || {
            stage1_attempts += 1;
            if aggressive {
                report_rivers_main_local(stage1_attempts as f64 / stage1_budget as f64 * 28.0);
            }
        };
        s.with_ctx(hexes, rand, Some(&targets), |ctx, pushers| {
            generate_phase1_main_rivers(
                ctx,
                pushers,
                mass,
                &sea_dist,
                max_len,
                &params,
                &perf,
                Some(&mut on_attempt),
            )
        });
        grid_targets = Some(targets);
        if !aggressive {
            report_rivers_main_local((mi + 1) as f64 / n_masses as f64 * 28.0);
        }
    }
    if aggressive {
        report_rivers_main_local(28.0);
    }
    if phase == RiverGenPhase::Main {
        // Web `if (mainOnly) report(100)`.
        report_rivers_main_local(100.0);
        return GenerateRiversResult {
            paths: s.river_paths,
            kinds: s.river_kinds,
        };
    }

    // STAGE 2 - medium tributaries from main rivers.
    let stage2_total = masses
        .iter()
        .map(|m| mass_river_coverage_passes(m.len(), river_round_profile(m.len(), &perf)))
        .sum::<i64>()
        .max(1);
    let mut stage2_steps = 0i64;
    for mass in &masses {
        s.medium_for_mass(hexes, rand, mass);
        stage2_steps += 1;
        report_rivers_main_local(28.0 + stage2_steps as f64 / stage2_total as f64 * 42.0);
    }
    {
        let (paths, kinds) = prune_invalid_medium_river_paths(
            hexes,
            &mut s.river_paths,
            &s.river_kinds,
            width,
            height,
            Some(&s.fields.ocean_connected),
        );
        s.river_paths = paths;
        s.river_kinds = kinds;
    }
    if phase != RiverGenPhase::All {
        // Web `if (!isRiverGenFull()) report(100)`.
        report_rivers_main_local(100.0);
        return GenerateRiversResult {
            paths: s.river_paths,
            kinds: s.river_kinds,
        };
    }

    // STAGE 3 - short tributaries (gridCtx: last stage-1 mass targets).
    let feeder_passes = effective_feeder_passes(params.feeder_passes, &perf);
    if feeder_passes > 0 {
        let feeder_min_len = params.feeder_min_len.max(0) as usize;
        let feeder_sep = s.feeder_min_source_sep;
        for (mi, mass) in masses.iter().enumerate() {
            s.with_ctx(hexes, rand, grid_targets.as_ref(), |ctx, pushers| {
                generate_phase3_short_rivers(
                    ctx,
                    pushers,
                    mass,
                    params.tributary_cell,
                    &sea_dist,
                    feeder_min_len,
                    feeder_sep,
                    feeder_passes,
                )
            });
            report_rivers_main_local(70.0 + (mi + 1) as f64 / n_masses as f64 * 18.0);
        }
    } else {
        report_rivers_main_local(88.0);
    }

    // Decorative tributaries - skipped on Pangea and large maps.
    if !perf.pangea_single_mass && !perf.large_map_perf {
        let count = s.river_paths.len();
        for i in 0..count {
            if s.river_kinds[i] != RiverPathKind::Main {
                continue;
            }
            let path = s.river_paths[i].clone();
            if path.len() < 10 {
                continue;
            }
            add_tributaries_for_main_river(
                hexes,
                &path,
                &sea_dist,
                rand,
                max_len.max(0) as usize,
                &mut s.river_paths,
                &mut s.river_kinds,
                &mut s.used_sources,
                s.min_source_sep,
                width,
                height,
                &s.fields.ocean_connected,
                params.area_scale,
                params.relief_search_min,
                params.relief_search_max,
            );
            if i % 3 == 0 {
                report_rivers_main_local(88.0 + i as f64 / std::cmp::max(1, count) as f64 * 8.0);
            }
        }
    } else {
        report_rivers_main_local(96.0);
    }

    // Light dry patch closing - also Pangea / large maps.
    for (mi, mass) in masses.iter().enumerate() {
        let profile = river_round_profile(mass.len(), &perf);
        s.with_ctx(hexes, rand, grid_targets.as_ref(), |ctx, pushers| {
            enforce_max_dry_lowland_patches(mass, ctx, pushers, profile);
        });
        report_rivers_main_local(96.0 + (mi + 1) as f64 / n_masses as f64 * 4.0);
    }

    report_rivers_main_local(100.0);
    sync_river_edge_bonus_hexes_default(hexes);
    GenerateRiversResult {
        paths: s.river_paths,
        kinds: s.river_kinds,
    }
}
