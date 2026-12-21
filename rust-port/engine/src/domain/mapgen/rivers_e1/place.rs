//! P6.M07E1-A: stawianie zrodel/ujsc rzek (gen-helpers.ts, pin `07d2fbd72`, :9715-:9953 oraz
//! `expandRiverSourceCandidates` :10473-:10493): `refillMainRiverCoastMouthGapsOnMap` (:9715),
//! `setMassRiverTargets` (:9796), `collectCoastMouthCandidates` (:9806),
//! `tryPlaceMainRiverFromCoast` (:9874), `tryPlaceGridSource` (:9909).
//! Temat wlasciciel: R-RUSTPORT-P6-M07E1-RZEKI-E1-UZUPELNIENIA-Q1 (realizacja R-CLAUDE-MAPGEN-M07E1-A-20261221).
//!
//! `tryPlaceMainRiverAtMouth` (:9824) jest w `rivers_d::coast_gap` (M07D-B). Domkniecia `ctx.push*`
//! weba sa tu jawnymi callbackami: [`GridPushers`] (`tryPlaceGridSource`) oraz
//! `PushMainFn` (`tryPlaceMainRiverFromCoast`, jak w `try_place_main_river_at_mouth`).
//! Kolejnosc wywolan `rand()` jak w webie (w tym komparator sortowania ujsc - TimSort V8).

use std::collections::{HashMap, HashSet};

use crate::domain::mapgen::cluster_mass::js_array_sort_by;
use crate::domain::mapgen::params::RiverMapParams;
use crate::domain::mapgen::prims::{hex_key, HEX_DIRECTIONS};
use crate::domain::mapgen::relief::{
    compute_land_mass_centroid, continent_center_square, group_land_mass_keys,
    ContinentCenterSquare,
};
use crate::domain::mapgen::rivers_a::fields::build_river_field_cache;
use crate::domain::mapgen::rivers_a::grow::nearest_river_hex_distance;
use crate::domain::mapgen::rivers_a::{
    is_river_land_terrain, main_river_coast_mouth_max_gap_for_dims, RiverCoord,
};
use crate::domain::mapgen::rivers_c::trib_trace::is_too_close_to_river_source;
use crate::domain::mapgen::rivers_d::coast_gap::{
    top_up_main_river_coast_mouth_gaps, try_place_main_river_at_mouth, OrderedKeySet, PushMainFn,
};
use crate::domain::mapgen::rivers_d::grid::{
    build_grid_route_candidates, pick_geographic_longest_route, pick_phase2_route, GridPlaceMode,
    GridRouteCandidate, GridRouteKind, GridSeaBufferOpts, GridSourcePlaceCtx, GridTraceBase,
};
use crate::domain::mapgen::rivers_d::{
    collect_path_hex_keys_for_kinds, collect_river_path_hex_keys, RiverPathKind,
    SHORT_RIVER_MAX_DIST_FROM_MEDIUM,
};
use crate::domain::mapgen::rivers_e1::perf::build_river_perf_ctx;
use crate::domain::mapgen::terrain_class::HexRecord;

/// Web `ctx.pushMain/pushMedium/pushShort/pushTributary(path, sq, sr)`: callback dopisujacy trase
/// do stanu generatora; dostaje kontekst (jak domkniecie weba widzace stan).
pub type GridPushFn<'p> =
    dyn FnMut(&mut GridSourcePlaceCtx<'_>, &[RiverCoord], i64, i64) -> bool + 'p;

/// Callbacki `push*` kontekstu `GridSourcePlaceCtx` weba (`pushMedium`/`pushShort` opcjonalne).
pub struct GridPushers<'a, 'p> {
    pub main: &'a mut GridPushFn<'p>,
    pub tributary: &'a mut GridPushFn<'p>,
    pub medium: Option<&'a mut GridPushFn<'p>>,
    pub short: Option<&'a mut GridPushFn<'p>>,
}

/// Web `{ q, r, d }` z `collectCoastMouthCandidates` (:9806).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct CoastMouthCandidate {
    pub q: i64,
    pub r: i64,
    pub d: i64,
}

/// Wynik web `setMassRiverTargets` (:9796): `ctx.massCentroid` i `ctx.massCenterSquare`.
#[derive(Debug, Clone, PartialEq)]
pub struct MassRiverTargets {
    pub centroid: Option<(f64, f64)>,
    pub center_square: Option<ContinentCenterSquare>,
}

/// Web `setMassRiverTargets(hexes, massSet, ctx)` (:9796): cele rzek dla masy lądu - centroid
/// (`computeLandMassCentroid`) i kwadrat centrum (`continentCenterSquare`, domyslny bok).
/// `mass` w kolejnosci iteracji JS `Set`. Web zapisuje wynik w `ctx`; tu jest zwracany.
pub fn set_mass_river_targets(hexes: &HexRecord, mass: &[String]) -> MassRiverTargets {
    MassRiverTargets {
        centroid: compute_land_mass_centroid(hexes, mass),
        center_square: continent_center_square(hexes, mass, None),
    }
}

/// Web `collectCoastMouthCandidates(cells, hexes, seaDist, maxSeaDist = 2)` (:9806): kandydaci
/// ujsc na brzegu komorki (`seaDist` 1..=`maxSeaDist`, lad rzeczny).
pub fn collect_coast_mouth_candidates(
    cells: &[(i64, i64)],
    hexes: &HexRecord,
    sea_dist: &HashMap<String, i64>,
    max_sea_dist: i64,
) -> Vec<CoastMouthCandidate> {
    let mut out = Vec::new();
    for &(q, r) in cells {
        let key = hex_key(q, r);
        let Some(h) = hexes.get(&key) else {
            continue;
        };
        if !is_river_land_terrain(h.terrain) {
            continue;
        }
        let d = sea_dist.get(&key).copied().unwrap_or(999);
        if d < 1 || d > max_sea_dist {
            continue;
        }
        out.push(CoastMouthCandidate { q, r, d });
    }
    out
}

/// Web `expandRiverSourceCandidates(land, massSet, radius = 2)` (:10473): komorka + heksy w
/// promieniu `radius` wzdluz 6 kierunkow (tylko z `massSet`), bez duplikatow; kolejnosc `Map`
/// (pierwsze wstawienie).
pub fn expand_river_source_candidates(
    land: &[(i64, i64)],
    mass_set: &HashSet<String>,
    radius: i64,
) -> Vec<(i64, i64)> {
    let mut order: Vec<(i64, i64)> = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();
    for &(q, r) in land {
        if seen.insert(hex_key(q, r)) {
            order.push((q, r));
        }
        for step in 1..=radius {
            for &(dq, dr) in HEX_DIRECTIONS.iter() {
                let nq = q + i64::from(dq) * step;
                let nr = r + i64::from(dr) * step;
                let k = hex_key(nq, nr);
                if !mass_set.contains(&k) {
                    continue;
                }
                if seen.insert(k) {
                    order.push((nq, nr));
                }
            }
        }
    }
    order
}

/// Wnetrze `tryPlaceMainRiverFromCoast` po ustaleniu zbioru `mainKeys`.
fn from_coast_inner(
    ctx: &mut GridSourcePlaceCtx<'_>,
    land: &[(i64, i64)],
    mass_set: &HashSet<String>,
    main_keys: &mut HashSet<String>,
    soft_accept_len: Option<usize>,
    push_main: &mut PushMainFn<'_>,
) -> bool {
    let mut mouths = collect_coast_mouth_candidates(land, &*ctx.hexes, ctx.sea_dist, 2);
    if !ctx.pangea_single_mass {
        for (q, r) in expand_river_source_candidates(land, mass_set, 2) {
            let key = hex_key(q, r);
            let Some(h) = ctx.hexes.get(&key) else {
                continue;
            };
            if !is_river_land_terrain(h.terrain) {
                continue;
            }
            let d = ctx.sea_dist.get(&key).copied().unwrap_or(999);
            if (1..=2).contains(&d) {
                mouths.push(CoastMouthCandidate { q, r, d });
            }
        }
    }
    {
        let rand = &mut *ctx.rand;
        js_array_sort_by(&mut mouths, |a, b| {
            let diff = (a.d - b.d) as f64;
            if diff != 0.0 {
                diff
            } else {
                rand() * 2.0 - 1.0
            }
        });
    }

    let mut seen: HashSet<String> = HashSet::new();
    let mouth_limit = if ctx.pangea_single_mass {
        if ctx.large_map_perf {
            24
        } else {
            12
        }
    } else if ctx.large_map_perf {
        8
    } else {
        mouths.len()
    };
    for mouth in mouths.iter().take(mouth_limit) {
        let mk = hex_key(mouth.q, mouth.r);
        if !seen.insert(mk) {
            continue;
        }
        if try_place_main_river_at_mouth(
            ctx,
            mouth.q,
            mouth.r,
            main_keys,
            soft_accept_len,
            None,
            push_main,
        ) {
            return true;
        }
    }
    false
}

/// Web `tryPlaceMainRiverFromCoast(ctx, land, massSet, mainKeysCache?, softAcceptLen?)`
/// (:9874): etap 1 - glowny nurt od ujscia przy brzegu w glab ladu.
///
/// `mainKeys = mainKeysCache ?? ctx.mainKeysCache ?? collect(...)`. Gdy `main_keys_cache = None` i
/// `ctx.main_keys_cache` istnieje, jest to ten sam obiekt co `mainKeys` (alias): cache jest na czas
/// wywolania wyjmowany z `ctx` (jak w `top_up_main_river_coast_mouth_gaps_once`) i wraca na koniec.
pub fn try_place_main_river_from_coast(
    ctx: &mut GridSourcePlaceCtx<'_>,
    land: &[(i64, i64)],
    mass_set: &HashSet<String>,
    main_keys_cache: Option<&mut HashSet<String>>,
    soft_accept_len: Option<usize>,
    push_main: &mut PushMainFn<'_>,
) -> bool {
    if let Some(mk) = main_keys_cache {
        return from_coast_inner(ctx, land, mass_set, mk, soft_accept_len, push_main);
    }
    if let Some(mut cache) = ctx.main_keys_cache.take() {
        let ok = from_coast_inner(ctx, land, mass_set, &mut cache, soft_accept_len, push_main);
        ctx.main_keys_cache = Some(cache);
        return ok;
    }
    let mut own =
        collect_path_hex_keys_for_kinds(ctx.river_paths, ctx.river_kinds, &[RiverPathKind::Main]);
    from_coast_inner(ctx, land, mass_set, &mut own, soft_accept_len, push_main)
}

/// Web `tryPlaceGridSource(ctx, sq, sr, massSet?)` (:9909): probuje postawic rzeke ze zrodla
/// siatki; wybor trasy wg `placeMode`, dopisanie przez odpowiedni callback `push*`.
pub fn try_place_grid_source(
    ctx: &mut GridSourcePlaceCtx<'_>,
    pushers: &mut GridPushers<'_, '_>,
    sq: i64,
    sr: i64,
    mass_set: Option<&HashSet<String>>,
) -> bool {
    let src_key = hex_key(sq, sr);
    if ctx.used_sources.contains(&src_key) {
        return false;
    }
    if is_too_close_to_river_source(sq, sr, ctx.used_sources, ctx.source_sep) {
        return false;
    }

    let Some(h) = ctx.hexes.get(&src_key) else {
        return false;
    };
    if !is_river_land_terrain(h.terrain) {
        return false;
    }

    let mode = ctx.place_mode.unwrap_or(GridPlaceMode::Auto);
    if mode == GridPlaceMode::Short {
        let medium_keys = collect_path_hex_keys_for_kinds(
            ctx.river_paths,
            ctx.river_kinds,
            &[RiverPathKind::Medium],
        );
        if medium_keys.is_empty() {
            return false;
        }
        let dist = nearest_river_hex_distance(sq, sr, &medium_keys, None);
        if dist > SHORT_RIVER_MAX_DIST_FROM_MEDIUM as f64 {
            return false;
        }
    }

    let start_sea_dist = ctx.sea_dist.get(&src_key).copied().unwrap_or(999);
    let river_keys: HashSet<String> = collect_river_path_hex_keys(ctx.river_paths)
        .into_iter()
        .filter(|k| mass_set.is_none_or(|m| m.contains(k)))
        .collect();
    let nearest_river_dist = nearest_river_hex_distance(sq, sr, &river_keys, None);
    let candidates = build_grid_route_candidates(ctx, sq, sr, mass_set);

    let longest_of = |kind: GridRouteKind| -> Option<&GridRouteCandidate> {
        candidates
            .iter()
            .filter(|c| c.kind == kind)
            .reduce(|a, b| if a.len >= b.len { a } else { b })
    };
    let chosen: Option<&GridRouteCandidate> = match mode {
        GridPlaceMode::MainOnly => longest_of(GridRouteKind::Main),
        GridPlaceMode::Medium => pick_phase2_route(&candidates),
        GridPlaceMode::Short => longest_of(GridRouteKind::Tributary),
        GridPlaceMode::Auto => {
            pick_geographic_longest_route(&candidates, start_sea_dist as f64, nearest_river_dist)
        }
    };
    let Some(chosen) = chosen else {
        return false;
    };

    if chosen.kind == GridRouteKind::Main {
        return (pushers.main)(ctx, &chosen.path, sq, sr);
    }
    if mode == GridPlaceMode::Medium {
        if let Some(push_medium) = pushers.medium.as_mut() {
            return push_medium(ctx, &chosen.path, sq, sr);
        }
    }
    if mode == GridPlaceMode::Short {
        if let Some(push_short) = pushers.short.as_mut() {
            return push_short(ctx, &chosen.path, sq, sr);
        }
    }
    (pushers.tributary)(ctx, &chosen.path, sq, sr)
}

/// Web `refillMainRiverCoastMouthGapsOnMap(hexes, width, height, riverPaths, riverKinds, rand,
/// riverParams, minLen?)` (:9715): uzupelnia luki ujsc glownych rzek wzdluz wybrzeza po generacji
/// (top-up na kazdej masie >= 5 heksow, od najwiekszej). Zwraca liczbe postawionych rzek `main`.
///
/// `ctx.pushMain` weba jest nadpisywany w `topUpMainRiverCoastMouthGapsOnce` (`gapPushMain`), wiec
/// domkniecie `pushMain` z tej funkcji nigdy nie jest wolane (tu pominiete); `pushTributary` to
/// `() => false`.
#[allow(clippy::too_many_arguments)]
pub fn refill_main_river_coast_mouth_gaps_on_map(
    hexes: &mut HexRecord,
    width: i64,
    height: i64,
    river_paths: &mut Vec<Vec<RiverCoord>>,
    river_kinds: &mut Vec<RiverPathKind>,
    rand: &mut dyn FnMut() -> f64,
    river_params: &RiverMapParams,
    min_len: Option<i64>,
) -> usize {
    let fields = build_river_field_cache(hexes, width, height);
    let mut masses: Vec<Vec<String>> = group_land_mass_keys(hexes)
        .into_iter()
        .filter(|m| m.len() >= 5)
        .collect();
    masses.sort_by_key(|m| std::cmp::Reverse(m.len()));
    let river_perf = build_river_perf_ctx(&masses, river_params.area_scale);
    let catalog_min_len = min_len.unwrap_or(river_params.min_len);
    let max_len = river_params.max_len;
    let mut used_sources: HashSet<String> = HashSet::new();
    let mut main_keys_cache: Option<HashSet<String>> = Some(collect_path_hex_keys_for_kinds(
        river_paths,
        river_kinds,
        &[RiverPathKind::Main],
    ));
    let source_sep = 2.0_f64.max((river_params.main_cell as f64 * 0.25).floor());
    let max_gap = main_river_coast_mouth_max_gap_for_dims(width, height);

    let mut placed = 0usize;
    for mass in &masses {
        let mass_set = OrderedKeySet::from_keys(mass.iter().cloned());
        let targets = set_mass_river_targets(hexes, mass);
        let mut ctx = GridSourcePlaceCtx {
            hexes: &mut *hexes,
            width,
            height,
            river_paths: &mut *river_paths,
            river_kinds: &mut *river_kinds,
            used_sources: &mut used_sources,
            sea_dist: &fields.sea_dist,
            open_ocean_dist: &fields.open_ocean_dist,
            ocean_connected: &fields.ocean_connected,
            rand: &mut *rand,
            min_len: catalog_min_len.max(0) as usize,
            max_len: max_len.max(0) as usize,
            accept_len: river_params.grid_trace_min_len.max(0) as usize,
            source_sep,
            trace_min_len: river_params.grid_trace_min_len.max(0) as usize,
            trace_opts_base: GridTraceBase {
                hard_meander_len: river_params.hard_meander_len.max(0) as usize,
                mouth_tail_len: river_params.mouth_tail_len.max(0) as usize,
            },
            sea_buffer_opts: GridSeaBufferOpts {
                min_inland: river_params.min_inland_from_sea,
                mouth_tail: river_params.mouth_tail_len.max(0) as usize,
            },
            relax_sea_buffer: None,
            allow_relief_traversal: Some(true),
            place_mode: Some(GridPlaceMode::MainOnly),
            target_river_kinds: None,
            used_medium_spawn_keys: None,
            pangea_single_mass: river_perf.pangea_single_mass,
            large_map_perf: river_perf.large_map_perf,
            main_keys_cache: main_keys_cache.take(),
            river_sep_index: None,
            mass_centroid: targets.centroid,
            mass_center_square: targets.center_square.as_ref(),
        };
        placed += top_up_main_river_coast_mouth_gaps(
            &mass_set,
            &fields.sea_dist,
            &mut ctx,
            max_gap,
            Some(2),
        );
        main_keys_cache = ctx.main_keys_cache.take();
    }
    placed
}
