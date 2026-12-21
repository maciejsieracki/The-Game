//! P6.M07D-A: przycinanie rzek - gen-helpers.ts (pin `07d2fbd72`) :8660-:8795 i :8894-:9022.
//! Funkcje przyjmuja `&mut HexRecord` tam, gdzie web mutuje `hexes` (clearRiverMarks/markRiverPath).
//! Zwracane `(paths, kinds)` to wartosci (web zwraca te same tablice, gdy nic nie odpada).

use std::collections::{HashMap, HashSet};

use crate::domain::map_generator::Terrain;
use crate::domain::mapgen::landsea::ocean_connected_water_keys;
use crate::domain::mapgen::prims::{hex_key, HEX_DIRECTIONS};
use crate::domain::mapgen::rivers_a::grow::{
    nearest_river_hex_distance, RIVER_TURN_WINDOW_HEX, RIVER_TURN_WINDOW_MAX_SUM,
};
use crate::domain::mapgen::rivers_a::{
    count_medium_inland_land_hexes, infer_map_dims_from_hexes, medium_tributary_min_net_len,
    path_ends_at_sea, RiverCoord,
};
use crate::domain::mapgen::rivers_b::turn::river_path_violates_turn_window;
use crate::domain::mapgen::rivers_c::path::{
    mark_river_path, path_touches_main_network, sync_river_edge_bonus_hexes_default,
    tributary_touches_ocean_reachable,
};
use crate::domain::mapgen::rivers_c::trib_trace::clear_river_marks;
use crate::domain::mapgen::rivers_c::tributary::{
    coords_from_keys, medium_path_starts_on_main, medium_tributary_net_hex_count,
};
use crate::domain::mapgen::rivers_c::wrap::{
    trim_medium_branch_hex_wrap, trim_medium_join_hex_wrap,
};
use crate::domain::mapgen::rivers_d::{
    build_ocean_reachable_river_hex_keys, collect_path_hex_keys_for_kinds,
    collect_river_path_hex_keys, is_non_main_river_kind, RiverPathKind,
    SHORT_RIVER_MAX_DIST_FROM_MEDIUM,
};
use crate::domain::mapgen::terrain_class::HexRecord;

/// Wynik przycinania: `{ paths, kinds }`.
pub type PrunedRivers = (Vec<Vec<RiverCoord>>, Vec<RiverPathKind>);

/// Mapa `hex -> zbior indeksow sciezek` (web `hexToPaths`).
fn hex_to_paths(paths: &[Vec<RiverCoord>]) -> HashMap<String, HashSet<usize>> {
    let mut m: HashMap<String, HashSet<usize>> = HashMap::new();
    for (pi, path) in paths.iter().enumerate() {
        for c in path {
            m.entry(hex_key(c.q, c.r)).or_default().insert(pi);
        }
    }
    m
}

/// Wspolny fragment web (:8704-:8715, :9007-:9019): koniec sciezki dzieli oznakowana krawedz z
/// heksem NALEZACYM do innej sciezki (`closed`).
fn end_junction_closed(
    hexes: &HexRecord,
    path: &[RiverCoord],
    own: usize,
    owners_by_hex: &HashMap<String, HashSet<usize>>,
) -> bool {
    let Some(end) = path.last() else {
        return false;
    };
    let Some(eh) = hexes.get(&hex_key(end.q, end.r)) else {
        return false;
    };
    for &ei in &eh.river_edges {
        let Some(&(dq, dr)) = HEX_DIRECTIONS.get(usize::from(ei)) else {
            continue;
        };
        let nk = hex_key(end.q + i64::from(dq), end.r + i64::from(dr));
        if let Some(owners) = owners_by_hex.get(&nk) {
            if owners.iter().any(|&x| x != own) {
                return true;
            }
        }
    }
    false
}

/// Web `pruneOrphanRiverPaths(hexes, paths, kinds, width, height)` (:8660): usuwa osierocone
/// sciezki (do 10 iteracji) i przemapowuje krawedzie wylacznie dla zachowanych. Bez `rand()`.
pub fn prune_orphan_river_paths(
    hexes: &mut HexRecord,
    paths: &[Vec<RiverCoord>],
    kinds: &[RiverPathKind],
    width: i64,
    height: i64,
) -> PrunedRivers {
    let mut cur_paths: Vec<Vec<RiverCoord>> = paths.to_vec();
    let mut cur_kinds: Vec<RiverPathKind> = kinds.to_vec();
    for _iter in 0..10 {
        let reached = build_ocean_reachable_river_hex_keys(
            hexes, &cur_paths, &cur_kinds, width, height, None,
        );
        let ocean = ocean_connected_water_keys(hexes, width, height);
        let owners_by_hex = hex_to_paths(&cur_paths);
        let mut kept_paths: Vec<Vec<RiverCoord>> = Vec::new();
        let mut kept_kinds: Vec<RiverPathKind> = Vec::new();
        let mut dropped = false;
        for (i, p) in cur_paths.iter().enumerate() {
            if p.is_empty() {
                dropped = true;
                continue;
            }
            let connected = p.iter().all(|c| {
                let k = hex_key(c.q, c.r);
                if hexes.get(&k).is_some_and(|h| h.terrain == Terrain::Sea) {
                    return true;
                }
                reached.contains(&k)
            });
            if !connected {
                dropped = true;
                continue;
            }
            if is_non_main_river_kind(cur_kinds.get(i).copied())
                && !path_ends_at_sea(hexes, p, Some((width, height)), Some(&ocean))
                && !end_junction_closed(hexes, p, i, &owners_by_hex)
            {
                dropped = true;
                continue;
            }
            kept_paths.push(p.clone());
            kept_kinds.push(cur_kinds.get(i).copied().unwrap_or(RiverPathKind::Main));
        }
        clear_river_marks(hexes);
        for p in &kept_paths {
            mark_river_path(hexes, p);
        }
        cur_paths = kept_paths;
        cur_kinds = kept_kinds;
        if !dropped {
            break;
        }
    }
    (cur_paths, cur_kinds)
}

/// Web `pathReachesRealSea(hexes, path, width?, height?, goalKeys?)` (:8725): dzis tozsame z
/// `pathEndsAtSea`. `dims = Some((w, h))` gdy web dostal oba wymiary, inaczej `inferMapDims`.
pub fn path_reaches_real_sea(
    hexes: &HexRecord,
    path: &[RiverCoord],
    dims: Option<(i64, i64)>,
    goal_keys: Option<&HashSet<String>>,
) -> bool {
    let (w, h) = dims.unwrap_or_else(|| infer_map_dims_from_hexes(hexes));
    let owned;
    let goal: &HashSet<String> = match goal_keys {
        Some(g) => g,
        None => {
            owned = ocean_connected_water_keys(hexes, w, h);
            &owned
        }
    };
    path_ends_at_sea(hexes, path, Some((w, h)), Some(goal))
}

/// Web `pruneRiversNotReachingRealSea(hexes, paths, kinds, width, height)` (:8745): usuwa trasy
/// `main` bez ujscia, potem kaskadowo `pruneOrphanRiverPaths`.
pub fn prune_rivers_not_reaching_real_sea(
    hexes: &mut HexRecord,
    paths: &[Vec<RiverCoord>],
    kinds: &[RiverPathKind],
    width: i64,
    height: i64,
) -> PrunedRivers {
    let goal = ocean_connected_water_keys(hexes, width, height);
    let mut drop: HashSet<usize> = HashSet::new();
    for (i, path) in paths.iter().enumerate() {
        if kinds.get(i) != Some(&RiverPathKind::Main) {
            continue;
        }
        if !path_reaches_real_sea(hexes, path, Some((width, height)), Some(&goal)) {
            drop.insert(i);
        }
    }
    if drop.is_empty() {
        return (paths.to_vec(), kinds.to_vec());
    }
    let kept_paths: Vec<Vec<RiverCoord>> = paths
        .iter()
        .enumerate()
        .filter(|(i, _)| !drop.contains(i))
        .map(|(_, p)| p.clone())
        .collect();
    let kept_kinds: Vec<RiverPathKind> = kinds
        .iter()
        .enumerate()
        .filter(|(i, _)| !drop.contains(i))
        .map(|(_, k)| *k)
        .collect();
    clear_river_marks(hexes);
    for p in &kept_paths {
        mark_river_path(hexes, p);
    }
    prune_orphan_river_paths(hexes, &kept_paths, &kept_kinds, width, height)
}

/// Web `scrubStrayRiverHexMarks(hexes, paths)` (:8788): przebudowa znacznikow z zachowanych tras.
pub fn scrub_stray_river_hex_marks(hexes: &mut HexRecord, paths: &[Vec<RiverCoord>]) {
    clear_river_marks(hexes);
    for path in paths {
        if !path.is_empty() {
            mark_river_path(hexes, path);
        }
    }
    sync_river_edge_bonus_hexes_default(hexes);
}

/// Web `ensureRiverOutlets(hexes, paths, kinds, width, height)` (:8771): bramka koncowa generatora.
pub fn ensure_river_outlets(
    hexes: &mut HexRecord,
    paths: &[Vec<RiverCoord>],
    kinds: &[RiverPathKind],
    width: i64,
    height: i64,
) -> PrunedRivers {
    let mut result = prune_orphan_river_paths(hexes, paths, kinds, width, height);
    result = prune_rivers_not_reaching_real_sea(hexes, &result.0, &result.1, width, height);
    let ocean = ocean_connected_water_keys(hexes, width, height);
    result = prune_invalid_short_river_paths(hexes, &result.0, &result.1, width, height, &ocean);
    scrub_stray_river_hex_marks(hexes, &result.0);
    sync_river_edge_bonus_hexes_default(hexes);
    result
}

/// Web `pruneInvalidShortRiverPaths(...)` (:8894): usuwa krotkie trasy bez polaczenia ze srednia
/// rzeka lub ze zrodlem > 5 hex od sredniej.
pub fn prune_invalid_short_river_paths(
    hexes: &mut HexRecord,
    paths: &[Vec<RiverCoord>],
    kinds: &[RiverPathKind],
    width: i64,
    height: i64,
    ocean_connected: &HashSet<String>,
) -> PrunedRivers {
    let medium_keys = collect_path_hex_keys_for_kinds(paths, kinds, &[RiverPathKind::Medium]);
    if medium_keys.is_empty() {
        return (paths.to_vec(), kinds.to_vec());
    }
    let mut drop: HashSet<usize> = HashSet::new();
    for (i, p) in paths.iter().enumerate() {
        if kinds.get(i) != Some(&RiverPathKind::Short) {
            continue;
        }
        let Some(p0) = p.first() else {
            drop.insert(i);
            continue;
        };
        if nearest_river_hex_distance(p0.q, p0.r, &medium_keys, None)
            > SHORT_RIVER_MAX_DIST_FROM_MEDIUM as f64
        {
            drop.insert(i);
            continue;
        }
        if path_ends_at_sea(hexes, p, Some((width, height)), Some(ocean_connected)) {
            drop.insert(i);
            continue;
        }
        let end = p[p.len() - 1];
        let mut on_medium = medium_keys.contains(&hex_key(end.q, end.r));
        if !on_medium {
            for (dq, dr) in HEX_DIRECTIONS {
                if medium_keys.contains(&hex_key(end.q + i64::from(dq), end.r + i64::from(dr))) {
                    on_medium = true;
                    break;
                }
            }
        }
        if !on_medium {
            drop.insert(i);
        }
    }
    if drop.is_empty() {
        return (paths.to_vec(), kinds.to_vec());
    }
    let kept_paths = filter_paths(paths, &drop);
    let kept_kinds = filter_kinds(kinds, &drop);
    clear_river_marks(hexes);
    for p in &kept_paths {
        mark_river_path(hexes, p);
    }
    (kept_paths, kept_kinds)
}

fn filter_paths(paths: &[Vec<RiverCoord>], drop: &HashSet<usize>) -> Vec<Vec<RiverCoord>> {
    paths
        .iter()
        .enumerate()
        .filter(|(i, _)| !drop.contains(i))
        .map(|(_, p)| p.clone())
        .collect()
}

fn filter_kinds(kinds: &[RiverPathKind], drop: &HashSet<usize>) -> Vec<RiverPathKind> {
    kinds
        .iter()
        .enumerate()
        .filter(|(i, _)| !drop.contains(i))
        .map(|(_, k)| *k)
        .collect()
}

/// Web `pruneInvalidMediumRiverPaths(hexes, paths, kinds, width, height, oceanConnected?)` (:8937):
/// FALA 175 - usuwa srednie bez styku z main/siecia, z lamanym oknem skretu lub dead-end na ladzie.
/// UWAGA: web mutuje `paths[i]` w miejscu (przyciecie oxbow) - tu `paths: &mut`.
pub fn prune_invalid_medium_river_paths(
    hexes: &mut HexRecord,
    paths: &mut [Vec<RiverCoord>],
    kinds: &[RiverPathKind],
    width: i64,
    height: i64,
    ocean_connected: Option<&HashSet<String>>,
) -> PrunedRivers {
    let owned;
    let ocean: &HashSet<String> = match ocean_connected {
        Some(o) => o,
        None => {
            owned = ocean_connected_water_keys(hexes, width, height);
            &owned
        }
    };
    let main_keys = coords_from_keys(&collect_path_hex_keys_for_kinds(
        paths,
        kinds,
        &[RiverPathKind::Main],
    ));
    let network_keys = coords_from_keys(&collect_river_path_hex_keys(paths));
    let mut join_repaired = false;
    for (i, path) in paths.iter_mut().enumerate() {
        if kinds.get(i) != Some(&RiverPathKind::Medium) {
            continue;
        }
        let mut trimmed = trim_medium_branch_hex_wrap(path, &main_keys);
        trimmed = trim_medium_join_hex_wrap(&trimmed, &main_keys, &network_keys);
        if trimmed.len() != path.len() {
            *path = trimmed;
            join_repaired = true;
        }
    }
    if join_repaired {
        clear_river_marks(hexes);
        for p in paths.iter() {
            mark_river_path(hexes, p);
        }
    }

    let reached =
        build_ocean_reachable_river_hex_keys(hexes, paths, kinds, width, height, Some(ocean));
    let owners_by_hex = hex_to_paths(paths);

    let min_net = medium_tributary_min_net_len(width, height);
    let mut drop: HashSet<usize> = HashSet::new();
    for (i, p) in paths.iter().enumerate() {
        if kinds.get(i) != Some(&RiverPathKind::Medium) {
            continue;
        }
        if p.len() < 2 {
            drop.insert(i);
            continue;
        }
        if p.len() < 3 && !medium_path_starts_on_main(p, &main_keys) {
            drop.insert(i);
            continue;
        }
        if medium_tributary_net_hex_count(p, &main_keys) < min_net {
            drop.insert(i);
            continue;
        }
        if river_path_violates_turn_window(p, RIVER_TURN_WINDOW_HEX, RIVER_TURN_WINDOW_MAX_SUM) {
            drop.insert(i);
            continue;
        }
        if count_medium_inland_land_hexes(hexes, p) < 3 {
            drop.insert(i);
            continue;
        }

        let ends_sea = path_ends_at_sea(hexes, p, Some((width, height)), Some(ocean));
        let on_network = tributary_touches_ocean_reachable(p, &reached);
        let touches_main = path_touches_main_network(p, &main_keys);

        if !on_network && !ends_sea {
            drop.insert(i);
            continue;
        }
        if !touches_main && !on_network && ends_sea {
            // samotna srednia do oceanu bez styku z main - odrzuc
            drop.insert(i);
            continue;
        }

        let starts_on_main = medium_path_starts_on_main(p, &main_keys);
        if !ends_sea && !starts_on_main && !end_junction_closed(hexes, p, i, &owners_by_hex) {
            drop.insert(i);
        }
    }

    if drop.is_empty() {
        return (paths.to_vec(), kinds.to_vec());
    }
    let kept_paths = filter_paths(paths, &drop);
    let kept_kinds = filter_kinds(kinds, &drop);
    clear_river_marks(hexes);
    for p in &kept_paths {
        mark_river_path(hexes, p);
    }
    (kept_paths, kept_kinds)
}
