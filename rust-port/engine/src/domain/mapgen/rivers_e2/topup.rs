//! P6.M08-B: hard top-up of river grid starts on the final terrain (gen-helpers.ts, pin `07d2fbd72`, :11932-:12079).
//! Temat wlasciciel: R-RUSTPORT-P6-M08-ZLOZA-LAS-FAIRPLAY-Q1 (realisation R-CLAUDE-MAPGEN-M08-B-20261221).
//!
//! Ported 1:1: `topUpRiverGridCoverage` (:11935).
//!
//! Conventions (as in M07E2-A/B):
//! - the web `gridCtx` is one object shared by every call in the pass loop; here its owned parts (`mainKeysCache`,
//!   `usedMediumSpawnKeys`, and `riverSepIndex`, which starts `undefined` and is set by the first
//!   `generateMediumTributariesFromMainRivers` call) live in [`TopUpState`] and are moved into the per-mass
//!   `GridSourcePlaceCtx` / `MediumGenCtx` and back, so every later call sees what earlier calls left behind;
//! - `setMassRiverTargets` writes `massCentroid` / `massCenterSquare` into `gridCtx`; here the targets of the current
//!   mass are passed to the contexts built for that mass (each mass sets them before any use);
//! - the local closure `pushMain` (:11998) rejects paths against a fresh `collectPathHexKeysForKinds(.., ['main'])`
//!   with the private `topUpSepIndex` (NOT `gridCtx.riverSepIndex`); `pushTributary` / `pushMedium` are identical to
//!   the generator ones ([`push_tributary`], [`push_medium`]); there is no `pushShort` (`gridCtx` has none);
//! - the `minLen` parameter is unused by the web body (`gridCtx.minLen = params.minLen`): not ported;
//! - `onProgress` / `RIVER_PROFILE_ON` only report progress / timings: not ported.

use std::collections::HashSet;

use super::enforce_max_dry_lowland_patches;
use super::generate::{push_medium, push_tributary};
use crate::domain::map_gen_progress::report_rivers_fill_local;
use crate::domain::mapgen::params::{resolve_river_map_params, DensityTier, RiverMapParams};
use crate::domain::mapgen::prims::hex_key;
use crate::domain::mapgen::relief::group_land_mass_keys;
use crate::domain::mapgen::rivers_a::fields::build_river_field_cache;
use crate::domain::mapgen::rivers_a::grow::RiverHexSpatialIndex;
use crate::domain::mapgen::rivers_a::{RiverCoord, MAIN_RIVER_MIN_PATH_SEP};
use crate::domain::mapgen::rivers_c::medium::{
    finalize_medium_path, generate_medium_tributaries_from_main_rivers, MediumGenCtx,
};
use crate::domain::mapgen::rivers_c::path::{finalize_main_river_path, mark_river_path};
use crate::domain::mapgen::rivers_d::coast_gap::add_path_keys_to_set;
use crate::domain::mapgen::rivers_d::grid::{
    is_path_too_close_to_river_hexes, GridPlaceMode, GridSeaBufferOpts, GridSourcePlaceCtx,
    GridTraceBase,
};
use crate::domain::mapgen::rivers_d::{collect_path_hex_keys_for_kinds, RiverPathKind};
use crate::domain::mapgen::rivers_e1::perf::{
    build_river_perf_ctx, effective_top_up_passes, river_round_profile, RiverRoundProfile,
};
use crate::domain::mapgen::rivers_e1::place::{set_mass_river_targets, GridPushers};
use crate::domain::mapgen::rivers_e1::river_proximity_enforce_target;
use crate::domain::mapgen::terrain_class::HexRecord;

use super::generate::ensure_river_grid_and_proximity;

/// Web default of the `maxLen` parameter of `topUpRiverGridCoverage`.
pub const TOP_UP_DEFAULT_MAX_LEN: i64 = 40;

/// Optional parameters of web `topUpRiverGridCoverage` (`riversTier = 'medium'`, `maxLen = 40`, `riverParams`).
#[derive(Debug, Clone, Copy, Default)]
pub struct TopUpOpts {
    pub rivers_tier: Option<DensityTier>,
    pub max_len: Option<i64>,
    pub river_params: Option<RiverMapParams>,
}

/// Owned parts of the web `gridCtx` that persist across the pass loop.
#[derive(Default)]
struct TopUpState {
    used_sources: HashSet<String>,
    main_keys_cache: HashSet<String>,
    used_medium_spawn_keys: HashSet<String>,
    river_sep_index: Option<RiverHexSpatialIndex>,
}

/// Web `topUpRiverGridCoverage(hexes, width, height, riverPaths, riverKinds, rand, riversTier, minLen, maxLen,
/// riverParams, onProgress)` (:11935-:12079): after the final terrain, re-runs medium tributaries, dry patch
/// closing and the hard grid/proximity pass on every land mass (>= 5 hexes, largest first) for up to
/// `effectiveTopUpPasses` passes (stops after a pass that placed nothing). Mutates `hexes`, `river_paths` and
/// `river_kinds`; returns the number of placed rivers.
pub fn top_up_river_grid_coverage(
    hexes: &mut HexRecord,
    width: i64,
    height: i64,
    river_paths: &mut Vec<Vec<RiverCoord>>,
    river_kinds: &mut Vec<RiverPathKind>,
    rand: &mut dyn FnMut() -> f64,
    opts: &TopUpOpts,
) -> usize {
    // Terrain is fixed for the whole pass (only river marks change): memoise land centroids.
    let _centroid_memo = crate::domain::mapgen::rivers_a::walk::CentroidMemoScope::enter(hexes);
    let tier = opts.rivers_tier.unwrap_or(DensityTier::Medium);
    let max_len = opts.max_len.unwrap_or(TOP_UP_DEFAULT_MAX_LEN);
    let params = opts
        .river_params
        .unwrap_or_else(|| resolve_river_map_params(tier, width, height));

    let mut masses: Vec<Vec<String>> = group_land_mass_keys(hexes)
        .into_iter()
        .filter(|m| m.len() >= 5)
        .collect();
    masses.sort_by_key(|m| std::cmp::Reverse(m.len()));
    let river_perf = build_river_perf_ctx(&masses, params.area_scale);
    let top_up_passes = effective_top_up_passes(params.top_up_passes, &river_perf);
    if top_up_passes == 0 {
        report_rivers_fill_local(100.0);
        return 0;
    }

    let fields = build_river_field_cache(hexes, width, height);
    let mut st = TopUpState::default();
    for p in river_paths.iter() {
        if let Some(p0) = p.first() {
            st.used_sources.insert(hex_key(p0.q, p0.r));
        }
    }

    let cell_size = params.main_cell;
    let min_source_sep = 2.0_f64.max((cell_size as f64 * 0.25).floor());
    let trace_opts_base = GridTraceBase {
        hard_meander_len: params.hard_meander_len.max(0) as usize,
        mouth_tail_len: params.mouth_tail_len.max(0) as usize,
    };
    let sea_buffer_opts = GridSeaBufferOpts {
        min_inland: params.min_inland_from_sea,
        mouth_tail: params.mouth_tail_len.max(0) as usize,
    };

    for (i, p) in river_paths.iter().enumerate() {
        if river_kinds.get(i) != Some(&RiverPathKind::Main) {
            continue;
        }
        add_path_keys_to_set(p, &mut st.main_keys_cache);
    }
    let mut top_up_sep_index =
        RiverHexSpatialIndex::from_keys(st.main_keys_cache.iter().map(String::as_str));
    for (i, p) in river_paths.iter().enumerate() {
        if river_kinds.get(i) != Some(&RiverPathKind::Medium) {
            continue;
        }
        if let Some(p0) = p.first() {
            let k = hex_key(p0.q, p0.r);
            if st.main_keys_cache.contains(&k) {
                st.used_medium_spawn_keys.insert(k);
            }
        }
    }

    // Web `pushMain` (:11998): separation against a fresh main key set with the private `topUpSepIndex`.
    let mut pm = |ctx: &mut GridSourcePlaceCtx<'_>,
                  path: &[RiverCoord],
                  sq: i64,
                  sr: i64|
     -> bool {
        let main_keys = collect_path_hex_keys_for_kinds(
            ctx.river_paths,
            ctx.river_kinds,
            &[RiverPathKind::Main],
        );
        if is_path_too_close_to_river_hexes(
            path,
            &main_keys,
            MAIN_RIVER_MIN_PATH_SEP,
            Some(&top_up_sep_index),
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
        top_up_sep_index.add_path(&finalized);
        true
    };
    let mut pt = push_tributary;
    let mut pmd = push_medium;
    let mut pushers = GridPushers {
        main: &mut pm,
        tributary: &mut pt,
        medium: Some(&mut pmd),
        short: None,
    };

    let grid_trace_min = params.grid_trace_min_len.max(0) as usize;
    let mut placed = 0usize;
    // Web `totalSteps = max(1, topUpPasses * masses.length)`; one step per (pass, mass) (gen-helpers.ts:12072).
    let total_steps = std::cmp::max(1, top_up_passes * masses.len() as i64);
    let mut step = 0i64;
    for pass in 0..top_up_passes {
        let mut pass_placed = 0usize;
        let is_last_pass = pass == top_up_passes - 1;
        for mass in &masses {
            let mass_set: HashSet<String> = mass.iter().cloned().collect();
            let targets = set_mass_river_targets(hexes, mass);
            let mass_profile = river_round_profile(mass.len(), &river_perf);
            if mass_profile == RiverRoundProfile::Normal || pass == 0 || is_last_pass {
                // Web passes `gridCtx` itself; `ctx.pushMedium` is the top-up `pushMedium`.
                let used = &mut st.used_sources;
                let oc = &fields.ocean_connected;
                let mut push = |hx: &mut HexRecord,
                                paths: &mut Vec<Vec<RiverCoord>>,
                                kinds: &mut Vec<RiverPathKind>,
                                path: &[RiverCoord],
                                sq: i64,
                                sr: i64|
                 -> bool {
                    let Some(out) = finalize_medium_path(hx, path, paths, kinds, width, height, oc)
                    else {
                        return false;
                    };
                    paths.push(out.clone());
                    kinds.push(RiverPathKind::Medium);
                    used.insert(hex_key(sq, sr));
                    mark_river_path(hx, &out);
                    true
                };
                let mut mctx = MediumGenCtx {
                    hexes: &mut *hexes,
                    width,
                    height,
                    river_paths: &mut *river_paths,
                    river_kinds: &mut *river_kinds,
                    sea_dist: &fields.sea_dist,
                    rand: &mut *rand,
                    push_medium: Some(&mut push),
                    large_map_perf: river_perf.large_map_perf,
                    main_keys_cache: Some(std::mem::take(&mut st.main_keys_cache)),
                    river_sep_index: st.river_sep_index.take(),
                    used_medium_spawn_keys: Some(std::mem::take(&mut st.used_medium_spawn_keys)),
                    mass_center_square: targets.center_square.as_ref(),
                };
                pass_placed += generate_medium_tributaries_from_main_rivers(
                    &mut mctx,
                    &mass_set,
                    max_len.max(0) as usize,
                    MAIN_RIVER_MIN_PATH_SEP,
                );
                st.main_keys_cache = mctx.main_keys_cache.take().unwrap_or_default();
                st.river_sep_index = mctx.river_sep_index.take();
                st.used_medium_spawn_keys = mctx.used_medium_spawn_keys.take().unwrap_or_default();
            }
            if mass_profile == RiverRoundProfile::Normal || is_last_pass {
                let mut ctx = GridSourcePlaceCtx {
                    hexes: &mut *hexes,
                    width,
                    height,
                    river_paths: &mut *river_paths,
                    river_kinds: &mut *river_kinds,
                    used_sources: &mut st.used_sources,
                    sea_dist: &fields.sea_dist,
                    open_ocean_dist: &fields.open_ocean_dist,
                    ocean_connected: &fields.ocean_connected,
                    rand: &mut *rand,
                    min_len: params.min_len.max(0) as usize,
                    max_len: max_len.max(0) as usize,
                    accept_len: grid_trace_min,
                    source_sep: min_source_sep,
                    trace_min_len: grid_trace_min,
                    trace_opts_base,
                    sea_buffer_opts,
                    relax_sea_buffer: None,
                    allow_relief_traversal: None,
                    place_mode: Some(GridPlaceMode::Medium),
                    target_river_kinds: None,
                    used_medium_spawn_keys: Some(std::mem::take(&mut st.used_medium_spawn_keys)),
                    pangea_single_mass: river_perf.pangea_single_mass,
                    large_map_perf: river_perf.large_map_perf,
                    main_keys_cache: Some(std::mem::take(&mut st.main_keys_cache)),
                    river_sep_index: st.river_sep_index.take(),
                    mass_centroid: targets.centroid,
                    mass_center_square: targets.center_square.as_ref(),
                };
                enforce_max_dry_lowland_patches(mass, &mut ctx, &mut pushers, mass_profile);
                pass_placed += ensure_river_grid_and_proximity(
                    &mut ctx,
                    &mut pushers,
                    mass,
                    cell_size,
                    &fields.sea_dist,
                    Some(river_proximity_enforce_target(cell_size)),
                    Some(mass_profile),
                );
                st.main_keys_cache = ctx.main_keys_cache.take().unwrap_or_default();
                st.river_sep_index = ctx.river_sep_index.take();
                st.used_medium_spawn_keys = ctx.used_medium_spawn_keys.take().unwrap_or_default();
            }
            step += 1;
            report_rivers_fill_local(f64::min(100.0, step as f64 / total_steps as f64 * 100.0));
        }
        placed += pass_placed;
        if pass_placed == 0 {
            break;
        }
    }
    report_rivers_fill_local(100.0);
    placed
}
