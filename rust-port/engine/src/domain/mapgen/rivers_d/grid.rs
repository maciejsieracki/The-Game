//! P6.M07D-B: kandydaci tras przy siatkowym stawianiu zrodel - gen-helpers.ts (pin `07d2fbd72`)
//! :9097-:9126 (`rankNetworkJunctionCandidates`), :9214-:9253 (`isPathTooCloseToRiverHexes`,
//! `cellHasRiverSourceInCell`), :9254-:9308 (`pathHasValidRiverOutlet`, `GridSourcePlaceCtx`),
//! :9310-:9415 (`buildGridRouteCandidates`, `pickPhase2Route`, `pickGeographicLongestRoute`).
//! `RiverHexSpatialIndex` (:9127-:9195) i `nearestRiverHexDistance` (:9196) sa w `rivers_a::grow` (M07A).
//!
//! Funkcje `rand()`-owe biora `&mut dyn FnMut() -> f64`; kolejnosc wywolan `rand()` jak w webie.

use std::collections::{HashMap, HashSet};

use crate::domain::mapgen::landsea::{key_qr, ocean_connected_water_keys};
use crate::domain::mapgen::prims::hex_key;
use crate::domain::mapgen::relief::ContinentCenterSquare;
use crate::domain::mapgen::rivers_a::grow::{RiverHexSpatialIndex, TraceRiverOpts};
use crate::domain::mapgen::rivers_a::{
    hex_axial_distance, path_ends_at_sea, river_path_respects_sea_buffer, RiverCoord,
    RIVER_MIN_INLAND_FROM_SEA,
};
use crate::domain::mapgen::rivers_b::trace::trace_river_for_grid_fill;
use crate::domain::mapgen::rivers_c::medium::{build_medium_route_target_keys, trace_medium_river};
use crate::domain::mapgen::rivers_c::path::tributary_touches_ocean_reachable;
use crate::domain::mapgen::rivers_c::trib_trace::trace_tributary;
use crate::domain::mapgen::rivers_d::coast_gap::river_trace_budget_for_sea_dist;
use crate::domain::mapgen::rivers_d::{
    build_ocean_reachable_river_hex_keys, collect_path_hex_keys_for_kinds,
    collect_river_path_hex_keys, RiverPathKind,
};
use crate::domain::mapgen::terrain_class::HexRecord;

/// Kandydat zlaczenia z siecia: web `{ q, r, dist, score }`.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct JunctionCandidate {
    pub q: i64,
    pub r: i64,
    pub dist: i64,
    pub score: f64,
}

/// Web `rankNetworkJunctionCandidates(sq, sr, junctionKeys, seaDist, maxLen, rand, junctionCap = 16)`
/// (:9097-:9125): heksy sieci w pierscieniach od zrodla (od 3 do `maxLen + 6`), w glebi ladu
/// (`seaDist >= RIVER_MIN_INLAND_FROM_SEA`), z wynikiem `dist + rand()*2 - (sd > 12 ? 4 : 0)`;
/// sortowanie stabilne rosnaco, obciecie do `junctionCap`. `rand()` jest wolane dla kazdego
/// heksa przechodzacego filtry.
pub fn rank_network_junction_candidates(
    sq: i64,
    sr: i64,
    junction_keys: &HashSet<String>,
    sea_dist: &HashMap<String, i64>,
    max_len: usize,
    rand: &mut dyn FnMut() -> f64,
    junction_cap: usize,
) -> Vec<JunctionCandidate> {
    let mut out: Vec<JunctionCandidate> = Vec::new();
    let max_d = max_len as i64 + 6;
    let mut dist = 3i64;
    while dist <= max_d && out.len() < junction_cap {
        for dq in -dist..=dist {
            for dr in -dist..=dist {
                if hex_axial_distance(0, 0, dq, dr) != dist {
                    continue;
                }
                let q = sq + dq;
                let r = sr + dr;
                let k = hex_key(q, r);
                if !junction_keys.contains(&k) {
                    continue;
                }
                let sd = sea_dist.get(&k).copied().unwrap_or(0);
                if sd < RIVER_MIN_INLAND_FROM_SEA {
                    continue;
                }
                let score = dist as f64 + rand() * 2.0 - if sd > 12 { 4.0 } else { 0.0 };
                out.push(JunctionCandidate { q, r, dist, score });
            }
        }
        dist += 1;
    }
    out.sort_by(|a, b| {
        a.score
            .partial_cmp(&b.score)
            .unwrap_or(std::cmp::Ordering::Equal)
    });
    out.truncate(junction_cap);
    out
}

/// Web `isPathTooCloseToRiverHexes(path, riverKeys, minSep, spatialIndex?)` (:9214): czy jakikolwiek
/// heks trasy jest blizej niz `minSep` od heksow rzeki. Indeks uzywany tylko gdy `size > 0`
/// (`earlyExitBelow` w webie nie zmienia wyniku logicznego).
pub fn is_path_too_close_to_river_hexes(
    path: &[RiverCoord],
    river_keys: &HashSet<String>,
    min_sep: i64,
    spatial_index: Option<&RiverHexSpatialIndex>,
) -> bool {
    if river_keys.is_empty() || min_sep <= 0 {
        return false;
    }
    if let Some(idx) = spatial_index {
        if idx.size() > 0 {
            return path
                .iter()
                .any(|p| idx.nearest_distance(p.q, p.r) < min_sep as f64);
        }
    }
    let coords: Vec<(i64, i64)> = river_keys.iter().filter_map(|k| key_qr(k)).collect();
    path.iter().any(|p| {
        coords
            .iter()
            .any(|&(q, r)| hex_axial_distance(p.q, p.r, q, r) < min_sep)
    })
}

/// Web `cellHasRiverSourceInCell(cellLand, paths)` (:9237): START (`path[0]`) dowolnej rzeki w komorce.
pub fn cell_has_river_source_in_cell(cell_land: &[(i64, i64)], paths: &[Vec<RiverCoord>]) -> bool {
    let cell: HashSet<String> = cell_land.iter().map(|&(q, r)| hex_key(q, r)).collect();
    paths.iter().any(|path| {
        path.first()
            .is_some_and(|p0| cell.contains(&hex_key(p0.q, p0.r)))
    })
}

/// Web `pathHasValidRiverOutlet(hexes, path, paths, kinds, width, height)` (:9254): ujscie do morza
/// albo styk z siecia splywajaca do morza.
pub fn path_has_valid_river_outlet(
    hexes: &HexRecord,
    path: &[RiverCoord],
    paths: &[Vec<RiverCoord>],
    kinds: &[RiverPathKind],
    width: i64,
    height: i64,
) -> bool {
    if path.is_empty() {
        return false;
    }
    let ocean = ocean_connected_water_keys(hexes, width, height);
    if path_ends_at_sea(hexes, path, Some((width, height)), Some(&ocean)) {
        return true;
    }
    let reached =
        build_ocean_reachable_river_hex_keys(hexes, paths, kinds, width, height, Some(&ocean));
    tributary_touches_ocean_reachable(path, &reached)
}

/// Web `GridPlaceMode` (:9267).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum GridPlaceMode {
    Auto,
    MainOnly,
    Medium,
    Short,
}

/// Web `traceOptsBase` z `GridSourcePlaceCtx`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct GridTraceBase {
    pub hard_meander_len: usize,
    pub mouth_tail_len: usize,
}

/// Web `seaBufferOpts` z `GridSourcePlaceCtx`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct GridSeaBufferOpts {
    pub min_inland: i64,
    pub mouth_tail: usize,
}

/// Podzbior web `GridSourcePlaceCtx` (:9269-:9309) uzywany w M07D-B (pola `push*` - domkniecia
/// nad stanem generatora - przekazywane jawnie przez `push_main` w `try_place_main_river_at_mouth`;
/// `pushTributary/pushMedium/pushShort` nalezy do M07E). Pola mutowane (`hexes`, `riverPaths`,
/// `riverKinds`, `usedSources`, `rand`) sa pozyczone, jak obiekty wspoldzielone w webie.
pub struct GridSourcePlaceCtx<'a> {
    pub hexes: &'a mut HexRecord,
    pub width: i64,
    pub height: i64,
    pub river_paths: &'a mut Vec<Vec<RiverCoord>>,
    pub river_kinds: &'a mut Vec<RiverPathKind>,
    pub used_sources: &'a mut HashSet<String>,
    pub sea_dist: &'a HashMap<String, i64>,
    pub open_ocean_dist: &'a HashMap<String, i64>,
    pub ocean_connected: &'a HashSet<String>,
    pub rand: &'a mut dyn FnMut() -> f64,
    pub min_len: usize,
    pub max_len: usize,
    pub accept_len: usize,
    pub source_sep: f64,
    pub trace_min_len: usize,
    pub trace_opts_base: GridTraceBase,
    pub sea_buffer_opts: GridSeaBufferOpts,
    pub relax_sea_buffer: Option<bool>,
    pub allow_relief_traversal: Option<bool>,
    pub place_mode: Option<GridPlaceMode>,
    pub target_river_kinds: Option<Vec<RiverPathKind>>,
    pub used_medium_spawn_keys: Option<HashSet<String>>,
    pub pangea_single_mass: bool,
    pub large_map_perf: bool,
    pub main_keys_cache: Option<HashSet<String>>,
    pub river_sep_index: Option<RiverHexSpatialIndex>,
    pub mass_centroid: Option<(f64, f64)>,
    pub mass_center_square: Option<&'a ContinentCenterSquare>,
}

/// Rodzaj kandydata: web `'main' | 'tributary'`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum GridRouteKind {
    Main,
    Tributary,
}

/// Web `GridRouteCandidate` (:9262).
#[derive(Debug, Clone, PartialEq)]
pub struct GridRouteCandidate {
    pub path: Vec<RiverCoord>,
    pub kind: GridRouteKind,
    pub len: usize,
}

/// Web `buildGridRouteCandidates(ctx, sq, sr, massSet?)` (:9310-:9386): kandydaci tras ze zrodla
/// (sq,sr): do morza (`main`) i/lub do sieci (`tributary`, najkrotsza z prob po rankingu skrzyzowan).
pub fn build_grid_route_candidates(
    ctx: &mut GridSourcePlaceCtx<'_>,
    sq: i64,
    sr: i64,
    mass_set: Option<&HashSet<String>>,
) -> Vec<GridRouteCandidate> {
    let src_key = hex_key(sq, sr);
    let start_sea_dist = ctx.sea_dist.get(&src_key).copied().unwrap_or(999);
    let trace_max = river_trace_budget_for_sea_dist(
        start_sea_dist,
        ctx.min_len as i64,
        ctx.max_len as i64,
        ctx.large_map_perf,
    )
    .max(0) as usize;
    let mut out: Vec<GridRouteCandidate> = Vec::new();
    let mode = ctx.place_mode.unwrap_or(GridPlaceMode::Auto);
    let junction_cap = if ctx.large_map_perf { 6 } else { 16 };

    if mode != GridPlaceMode::Short {
        let fast_trace = ctx.pangea_single_mass || ctx.large_map_perf;
        let mut opts = TraceRiverOpts {
            sea_dist: Some(ctx.sea_dist),
            open_ocean_dist: Some(ctx.open_ocean_dist),
            ocean_connected: Some(ctx.ocean_connected),
            map_width: Some(ctx.width),
            map_height: Some(ctx.height),
            rand: Some(&mut *ctx.rand),
            hard_meander_len: Some(ctx.trace_opts_base.hard_meander_len),
            mouth_tail_len: Some(ctx.trace_opts_base.mouth_tail_len),
            allow_relief_traversal: ctx.allow_relief_traversal,
            relax_sea_buffer: ctx.relax_sea_buffer,
            ..TraceRiverOpts::default()
        };
        let sea_path = trace_river_for_grid_fill(
            &*ctx.hexes,
            sq,
            sr,
            trace_max,
            ctx.min_len,
            ctx.accept_len,
            &mut opts,
            ctx.relax_sea_buffer.unwrap_or(false),
            fast_trace,
        );
        if sea_path.len() >= ctx.accept_len
            && path_ends_at_sea(
                &*ctx.hexes,
                &sea_path,
                Some((ctx.width, ctx.height)),
                Some(ctx.ocean_connected),
            )
            && (ctx.relax_sea_buffer.unwrap_or(false)
                || river_path_respects_sea_buffer(
                    &*ctx.hexes,
                    &sea_path,
                    ctx.sea_dist,
                    ctx.sea_buffer_opts.min_inland,
                    ctx.sea_buffer_opts.mouth_tail,
                ))
        {
            let len = sea_path.len();
            out.push(GridRouteCandidate {
                path: sea_path,
                kind: GridRouteKind::Main,
                len,
            });
        }
    }

    if mode == GridPlaceMode::MainOnly {
        return out;
    }

    let river_keys: HashSet<String> = collect_river_path_hex_keys(ctx.river_paths)
        .into_iter()
        .filter(|k| mass_set.is_none_or(|m| m.contains(k)))
        .collect();
    let trib_target_kinds: Option<Vec<RiverPathKind>> =
        ctx.target_river_kinds.clone().or_else(|| {
            if mode == GridPlaceMode::Short {
                Some(vec![RiverPathKind::Medium])
            } else {
                None
            }
        });
    let trib_keys_for_trace: HashSet<String> = if mode == GridPlaceMode::Medium {
        build_medium_route_target_keys(
            &*ctx.hexes,
            ctx.river_paths,
            ctx.river_kinds,
            ctx.width,
            ctx.height,
            ctx.ocean_connected,
        )
    } else {
        let trib_river_keys = match &trib_target_kinds {
            Some(kinds) => collect_path_hex_keys_for_kinds(ctx.river_paths, ctx.river_kinds, kinds),
            None => river_keys.clone(),
        };
        if !trib_river_keys.is_empty() {
            trib_river_keys
        } else {
            river_keys
        }
    };

    if !trib_keys_for_trace.is_empty() {
        let mut best_trib: Vec<RiverCoord> = Vec::new();
        let mut best_trib_len = usize::MAX;
        let junctions = rank_network_junction_candidates(
            sq,
            sr,
            &trib_keys_for_trace,
            ctx.sea_dist,
            trace_max,
            &mut *ctx.rand,
            junction_cap,
        );
        for j in junctions {
            let p = if mode == GridPlaceMode::Medium {
                trace_medium_river(
                    &*ctx.hexes,
                    sq,
                    sr,
                    j.q,
                    j.r,
                    trace_max,
                    ctx.sea_dist,
                    &mut *ctx.rand,
                    ctx.min_len,
                )
            } else {
                trace_tributary(
                    &*ctx.hexes,
                    sq,
                    sr,
                    j.q,
                    j.r,
                    trace_max,
                    ctx.sea_dist,
                    &mut *ctx.rand,
                    ctx.min_len,
                )
            };
            if p.len() >= ctx.accept_len && p.len() < best_trib_len {
                best_trib_len = p.len();
                best_trib = p;
            }
        }
        if best_trib.len() >= ctx.accept_len {
            let len = best_trib.len();
            out.push(GridRouteCandidate {
                path: best_trib,
                kind: GridRouteKind::Tributary,
                len,
            });
        }
    }

    out
}

/// Web `pickPhase2Route(candidates)` (:9388): priorytet doplywu (najkrotszy, remis = pierwszy),
/// ocean tylko jako fallback.
pub fn pick_phase2_route(candidates: &[GridRouteCandidate]) -> Option<&GridRouteCandidate> {
    let tribs = candidates
        .iter()
        .filter(|c| c.kind == GridRouteKind::Tributary);
    if let Some(best) = tribs.reduce(|a, b| if a.len <= b.len { a } else { b }) {
        return Some(best);
    }
    candidates
        .iter()
        .filter(|c| c.kind == GridRouteKind::Main)
        .reduce(|a, b| if a.len <= b.len { a } else { b })
}

/// Web `pickGeographicLongestRoute(candidates, startSeaDist, nearestRiverDist)` (:9399): morze vs
/// rzeka wg odleglosci; w puli - najdluzsza (remis = pierwszy). `nearest_river_dist` moze byc
/// `f64::INFINITY` (web `Infinity`).
pub fn pick_geographic_longest_route(
    candidates: &[GridRouteCandidate],
    start_sea_dist: f64,
    nearest_river_dist: f64,
) -> Option<&GridRouteCandidate> {
    if candidates.is_empty() {
        return None;
    }
    let tribs: Vec<&GridRouteCandidate> = candidates
        .iter()
        .filter(|c| c.kind == GridRouteKind::Tributary)
        .collect();
    let seas: Vec<&GridRouteCandidate> = candidates
        .iter()
        .filter(|c| c.kind == GridRouteKind::Main)
        .collect();
    let pool: Vec<&GridRouteCandidate> = if tribs.is_empty() {
        seas
    } else if seas.is_empty() || nearest_river_dist < start_sea_dist {
        tribs
    } else if nearest_river_dist > start_sea_dist {
        seas
    } else {
        candidates.iter().collect()
    };
    pool.into_iter()
        .reduce(|a, b| if a.len >= b.len { a } else { b })
}
