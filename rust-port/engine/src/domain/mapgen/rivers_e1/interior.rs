//! P6.M07E1-B: glebokie wnetrze Pangei i rozbijanie suchych platow (gen-helpers.ts, pin
//! `07d2fbd72`): `ensurePangeaInteriorMainRivers` (:10210), `trySubdivideDryPatch` (:10385).
//! Temat wlasciciel: R-RUSTPORT-P6-M07E1-RZEKI-E1-UZUPELNIENIA-Q1 (realizacja R-CLAUDE-MAPGEN-M07E1-B-20261221).
//!
//! DECYZJA (wstrzykniecie): `trySubdivideDryPatch` wola w webie `tryForceCellRiverConnection`
//! (:10581, zakres M07E2). Zamiast przenosic te funkcje wyprzedzajaco (jej zaleznosci - A*, BFS po
//! nizinie, `finalize` - naleza do E2), tu przyjmuje ona jawny callback [`ForceCellConnectionFn`];
//! E2 podaje wlasna implementacje. Kolejnosc wywolan i warunki jak w webie (`forceFillCalls++`
//! profilera pominiete). `ctx.pushMain` to jawny callback ([`GridPushFn`]), jak w `place`.

use std::collections::{HashMap, HashSet};

use crate::domain::mapgen::params::RiverMapParams;
use crate::domain::mapgen::prims::hex_key;
use crate::domain::mapgen::rivers_a::grow::TraceRiverOpts;
use crate::domain::mapgen::rivers_a::walk::is_relief_river_source;
use crate::domain::mapgen::rivers_a::{is_river_land_terrain, MAIN_RIVER_MIN_PATH_SEP};
use crate::domain::mapgen::rivers_b::trace::trace_river;
use crate::domain::mapgen::rivers_d::coast_gap::add_path_keys_to_set;
use crate::domain::mapgen::rivers_d::grid::GridSourcePlaceCtx;
use crate::domain::mapgen::rivers_d::{cell_has_river_hex, land_hexes_by_coverage_cell};
use crate::domain::mapgen::rivers_e1::min_land_hexes_for_river_cell;
use crate::domain::mapgen::rivers_e1::perf::{js_round, pangea_coast_river_growth_cap};
use crate::domain::mapgen::rivers_e1::place::{try_place_grid_source, GridPushFn, GridPushers};
use crate::domain::mapgen::rivers_e1::proximity::river_grid_cell_avg_sea_dist;

/// Web `tryForceCellRiverConnection(ctx, land, massSet)` (:10581, E2): callback wstrzykiwany do
/// [`try_subdivide_dry_patch`].
pub type ForceCellConnectionFn<'p> =
    dyn FnMut(&mut GridSourcePlaceCtx<'_>, &[(i64, i64)], &HashSet<String>) -> bool + 'p;

/// Web `ensurePangeaInteriorMainRivers(hexes, massSet, seaDist, gridCtx, riverParams, baseMaxLen,
/// onAttempt?)` (:10210): zrodla inland->morze (`traceRiver`) w glebokim wnetrzu Pangei. Zwraca
/// liczbe postawionych rzek. `hexes` weba to `ctx.hexes` (ten sam obiekt); `mass` w kolejnosci
/// iteracji `Set`; `push_main` to `ctx.pushMain`.
pub fn ensure_pangea_interior_main_rivers(
    mass: &[String],
    sea_dist: &HashMap<String, i64>,
    ctx: &mut GridSourcePlaceCtx<'_>,
    river_params: &RiverMapParams,
    base_max_len: i64,
    mut on_attempt: Option<&mut dyn FnMut()>,
    push_main: &mut GridPushFn<'_>,
) -> usize {
    let interior_min_sea = 18_i64.max(js_round(river_params.min_dim as f64 * 0.14) as i64);
    let cell_size = river_params.main_cell;
    let min_land = min_land_hexes_for_river_cell(cell_size);
    let growth_cap = pangea_coast_river_growth_cap(base_max_len, river_params.min_dim);

    let mut cell_list: Vec<Vec<(i64, i64)>> = land_hexes_by_coverage_cell(mass, cell_size)
        .into_iter()
        .map(|(_, land)| land)
        .filter(|land| land.len() as i64 >= min_land)
        .filter(|land| !cell_has_river_hex(land, &*ctx.hexes))
        .filter(|land| river_grid_cell_avg_sea_dist(land, sea_dist) >= interior_min_sea as f64)
        .collect();
    // web: `.sort((a, b) => avg(b) - avg(a))` - komparator spojny, Array.sort stabilny.
    cell_list.sort_by(|a, b| {
        let da = river_grid_cell_avg_sea_dist(a, sea_dist);
        let db = river_grid_cell_avg_sea_dist(b, sea_dist);
        db.partial_cmp(&da).unwrap_or(std::cmp::Ordering::Equal)
    });

    let max_cells = 28_i64.max(160_i64.min(js_round(cell_list.len() as f64 * 0.42) as i64));
    let mut placed = 0usize;

    struct Cand {
        q: i64,
        r: i64,
        d: i64,
        score: f64,
    }

    for land in cell_list.iter().take(max_cells as usize) {
        if let Some(f) = on_attempt.as_mut() {
            f();
        }
        let mut ranked: Vec<Cand> = Vec::new();
        for &(q, r) in land {
            if ctx.used_sources.contains(&hex_key(q, r)) {
                continue;
            }
            let key = hex_key(q, r);
            let d = sea_dist.get(&key).copied().unwrap_or(0);
            let mut score = d as f64 + (ctx.rand)() * 3.0;
            if let Some(h) = ctx.hexes.get(&key) {
                if is_relief_river_source(h.terrain) {
                    score += 24.0;
                } else if is_river_land_terrain(h.terrain) {
                    score += 8.0;
                }
            }
            ranked.push(Cand { q, r, d, score });
        }
        let ranked: Vec<Cand> = {
            let mut v: Vec<Cand> = ranked
                .into_iter()
                .filter(|c| c.d >= interior_min_sea)
                .filter(|c| {
                    ctx.hexes
                        .get(&hex_key(c.q, c.r))
                        .is_some_and(|h| is_river_land_terrain(h.terrain))
                })
                .collect();
            v.sort_by(|a, b| {
                b.score
                    .partial_cmp(&a.score)
                    .unwrap_or(std::cmp::Ordering::Equal)
            });
            v
        };

        for c in ranked.iter().take(10) {
            let trace_max = (growth_cap + (c.d as f64 * 0.35).ceil() as i64)
                .min((river_params.min_dim as f64 * 0.72).floor() as i64);
            let path = {
                let mut opts = TraceRiverOpts {
                    sea_dist: Some(ctx.sea_dist),
                    open_ocean_dist: Some(ctx.open_ocean_dist),
                    ocean_connected: Some(ctx.ocean_connected),
                    map_width: Some(ctx.width),
                    map_height: Some(ctx.height),
                    rand: Some(&mut *ctx.rand),
                    min_len: Some(3_usize.max(ctx.trace_min_len.saturating_sub(1))),
                    block_river_keys: ctx.main_keys_cache.as_ref(),
                    min_path_sep: Some(MAIN_RIVER_MIN_PATH_SEP),
                    river_sep_index: ctx.river_sep_index.as_ref(),
                    land_centroid: ctx.mass_centroid,
                    land_center_square: ctx.mass_center_square,
                    allow_relief_traversal: Some(true),
                    hard_meander_len: Some(ctx.trace_opts_base.hard_meander_len),
                    mouth_tail_len: Some(ctx.trace_opts_base.mouth_tail_len),
                    ..TraceRiverOpts::default()
                };
                trace_river(&*ctx.hexes, c.q, c.r, trace_max.max(0) as usize, &mut opts)
            };
            if path.len() < ctx.trace_min_len {
                continue;
            }
            if push_main(ctx, &path, c.q, c.r) {
                placed += 1;
                if let Some(cache) = ctx.main_keys_cache.as_mut() {
                    add_path_keys_to_set(&path, cache);
                }
                break;
            }
        }
    }
    placed
}

/// Web `trySubdivideDryPatch(ctx, component, massSet)` (:10385): rozbija duzy suchy plat kilkoma
/// krotkimi doplywami - co `step`-ty heks (wg malejacego `seaDist`) najpierw
/// `tryForceCellRiverConnection` (callback), potem `tryPlaceGridSource`.
pub fn try_subdivide_dry_patch(
    ctx: &mut GridSourcePlaceCtx<'_>,
    pushers: &mut GridPushers<'_, '_>,
    component: &[(i64, i64)],
    mass_set: &HashSet<String>,
    force_cell_connection: &mut ForceCellConnectionFn<'_>,
) -> bool {
    let step = 3_usize.max(((component.len() as f64).sqrt() / 2.0).floor() as usize);
    let mut ranked: Vec<(i64, i64, i64)> = component
        .iter()
        .map(|&(q, r)| (q, r, ctx.sea_dist.get(&hex_key(q, r)).copied().unwrap_or(0)))
        .collect();
    // web: `.sort((a, b) => b.d - a.d)` - stabilny, malejaco po `d`.
    ranked.sort_by_key(|c| std::cmp::Reverse(c.2));
    let mut i = 0usize;
    while i < ranked.len() {
        let (q, r, _) = ranked[i];
        if force_cell_connection(ctx, &[(q, r)], mass_set) {
            return true;
        }
        if try_place_grid_source(ctx, pushers, q, r, Some(mass_set)) {
            return true;
        }
        i += step;
    }
    false
}
