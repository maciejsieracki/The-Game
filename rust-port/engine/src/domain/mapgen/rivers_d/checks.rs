//! P6.M07D-A: bramki i metryki sieci rzek - gen-helpers.ts (pin `07d2fbd72`) :8640-:8658,
//! :8797-:8892, :9024-:9087. Funkcje tylko do odczytu (bez mutacji `hexes`, bez `rand()`).

use std::collections::{HashMap, HashSet};

use crate::domain::map_generator::Terrain;
use crate::domain::mapgen::landsea::ocean_connected_water_keys;
use crate::domain::mapgen::prims::{hex_key, HEX_DIRECTIONS};
use crate::domain::mapgen::rivers_a::grow::neighbor_dir_index;
use crate::domain::mapgen::rivers_a::{
    hex_axial_distance, infer_map_dims_from_hexes, path_ends_at_sea, RiverCoord,
};
use crate::domain::mapgen::rivers_d::{
    build_ocean_reachable_river_hex_keys, collect_river_hex_keys, is_non_main_river_kind,
    RiverPathKind,
};
use crate::domain::mapgen::terrain_class::HexRecord;

/// Wynik bramek `{ ok, violations, firstFail }`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CheckResult {
    pub ok: bool,
    pub violations: usize,
    pub first_fail: Option<String>,
}

/// Web `{ connected, orphanCount, riverHexCount }` z `verifyRiverNetworkConnectivity`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct NetworkConnectivity {
    pub connected: bool,
    pub orphan_count: usize,
    pub river_hex_count: usize,
}

/// Web `verifyRiverNetworkConnectivity(hexes, paths, kinds, width, height)` (:8640): bramka
/// BATCH 4 - 100% heksow rzecznych w sieci z ujsciem do morza.
pub fn verify_river_network_connectivity(
    hexes: &HexRecord,
    paths: &[Vec<RiverCoord>],
    kinds: &[RiverPathKind],
    width: i64,
    height: i64,
) -> NetworkConnectivity {
    let river_hexes = collect_river_hex_keys(hexes);
    let reached = build_ocean_reachable_river_hex_keys(hexes, paths, kinds, width, height, None);
    let orphan_count = river_hexes.iter().filter(|k| !reached.contains(*k)).count();
    NetworkConnectivity {
        connected: orphan_count == 0,
        orphan_count,
        river_hex_count: river_hexes.len(),
    }
}

/// Web `riverEdgeMarkedBoth(hexes, a, b)` (:8797): krawedz a-b oznakowana po OBU stronach (I1).
pub fn river_edge_marked_both(hexes: &HexRecord, a: RiverCoord, b: RiverCoord) -> bool {
    let e_a = neighbor_dir_index(a.q, a.r, b.q, b.r);
    let e_b = neighbor_dir_index(b.q, b.r, a.q, a.r);
    if e_a < 0 || e_b < 0 {
        return false;
    }
    let has = |c: RiverCoord, e: i64| {
        hexes
            .get(&hex_key(c.q, c.r))
            .is_some_and(|h| h.river_edges.iter().any(|&x| i64::from(x) == e))
    };
    has(a, e_a) && has(b, e_b)
}

/// Web `checkRiverEdgeContinuity(paths, hexes)` (:8813): B0.8 I1 - ciaglosc biegu na poziomie danych.
pub fn check_river_edge_continuity(paths: &[Vec<RiverCoord>], hexes: &HexRecord) -> CheckResult {
    let mut violations = 0usize;
    let mut first_fail: Option<String> = None;
    for (pi, path) in paths.iter().enumerate() {
        if path.len() < 2 {
            continue;
        }
        for i in 1..path.len() {
            let a = path[i - 1];
            let b = path[i];
            let is_sea = |c: RiverCoord| {
                hexes
                    .get(&hex_key(c.q, c.r))
                    .is_some_and(|h| h.terrain == Terrain::Sea)
            };
            // pary dotykajace Morza pomijamy (ujscie = I3, nie krawedziowe)
            if is_sea(a) || is_sea(b) {
                continue;
            }
            let adj = hex_axial_distance(a.q, a.r, b.q, b.r) == 1;
            if !adj || !river_edge_marked_both(hexes, a, b) {
                violations += 1;
                if first_fail.is_none() {
                    first_fail = Some(format!(
                        "path#{pi} idx={i} {},{} -> {},{} (adj={adj})",
                        a.q, a.r, b.q, b.r
                    ));
                }
            }
        }
    }
    CheckResult {
        ok: violations == 0,
        violations,
        first_fail,
    }
}

/// Web `checkTributaryJunctions(paths, kinds, hexes, width?, height?)` (:8846): B0.8 I2.
/// UWAGA (1:1 z webem): `isNonMainRiverKind(kinds[pi])` jest POMIJANE, wiec sprawdzane sa tylko
/// trasy `main` (lub bez wpisu w `kinds`).
pub fn check_tributary_junctions(
    paths: &[Vec<RiverCoord>],
    kinds: &[RiverPathKind],
    hexes: &HexRecord,
    dims: Option<(i64, i64)>,
) -> CheckResult {
    let (w, h) = dims.unwrap_or_else(|| infer_map_dims_from_hexes(hexes));
    let ocean = ocean_connected_water_keys(hexes, w, h);
    let mut owners_by_hex: HashMap<String, HashSet<usize>> = HashMap::new();
    for (pi, path) in paths.iter().enumerate() {
        for p in path {
            owners_by_hex
                .entry(hex_key(p.q, p.r))
                .or_default()
                .insert(pi);
        }
    }
    let mut violations = 0usize;
    let mut first_fail: Option<String> = None;
    for (pi, path) in paths.iter().enumerate() {
        if is_non_main_river_kind(kinds.get(pi).copied()) {
            continue;
        }
        if path.len() < 2 {
            continue;
        }
        if path_ends_at_sea(hexes, path, Some((w, h)), Some(&ocean)) {
            continue;
        }
        let end = path[path.len() - 1];
        let mut closed = false;
        if let Some(eh) = hexes.get(&hex_key(end.q, end.r)) {
            for &edge_idx in &eh.river_edges {
                let Some(&(dq, dr)) = HEX_DIRECTIONS.get(usize::from(edge_idx)) else {
                    continue;
                };
                let nk = hex_key(end.q + i64::from(dq), end.r + i64::from(dr));
                let Some(owners) = owners_by_hex.get(&nk) else {
                    continue;
                };
                if owners.iter().any(|&idx| idx != pi) {
                    closed = true;
                    break;
                }
            }
        }
        if !closed {
            violations += 1;
            if first_fail.is_none() {
                first_fail = Some(format!(
                    "tributary#{pi} end={},{} (brak wspólnej krawędzi z inną ścieżką)",
                    end.q, end.r
                ));
            }
        }
    }
    CheckResult {
        ok: violations == 0,
        violations,
        first_fail,
    }
}

/// Web `checkNoRiverRings(hexes, paths)` (:9024): B0.10 (Z3) - zakaz pierscieni rzecznych
/// (>= 4 krawedzie tylko na junctionie >= 2 sciezek, i wtedy dokladnie 4).
pub fn check_no_river_rings(hexes: &HexRecord, paths: &[Vec<RiverCoord>]) -> CheckResult {
    let mut paths_on_hex: HashMap<String, usize> = HashMap::new();
    for path in paths {
        let mut seen: HashSet<String> = HashSet::new();
        for p in path {
            let k = hex_key(p.q, p.r);
            if !seen.insert(k.clone()) {
                continue;
            }
            *paths_on_hex.entry(k).or_insert(0) += 1;
        }
    }
    let mut violations = 0usize;
    let mut first_fail: Option<String> = None;
    for (key, hex) in hexes.iter() {
        let edges = hex.river_edges.len();
        if edges < 4 {
            continue;
        }
        let is_junction = paths_on_hex.get(key).copied().unwrap_or(0) >= 2;
        if edges >= 5 || !is_junction {
            violations += 1;
            if first_fail.is_none() {
                first_fail = Some(format!(
                    "hex {key}: {edges} krawędzi rzeki (junction={is_junction})"
                ));
            }
        }
    }
    CheckResult {
        ok: violations == 0,
        violations,
        first_fail,
    }
}

/// Web `countRiverOutletsToSea(hexes, paths, kinds, width, height)` (:9056): liczba tras `main`
/// konczacych sie na wodzie.
pub fn count_river_outlets_to_sea(
    hexes: &HexRecord,
    paths: &[Vec<RiverCoord>],
    kinds: &[RiverPathKind],
    width: i64,
    height: i64,
) -> usize {
    let ocean = ocean_connected_water_keys(hexes, width, height);
    let mut n = 0;
    for (i, path) in paths.iter().enumerate() {
        if kinds.get(i) != Some(&RiverPathKind::Main) {
            continue;
        }
        if path_ends_at_sea(hexes, path, Some((width, height)), Some(&ocean)) {
            n += 1;
        }
    }
    n
}

/// Web `medianRiverPathLength(paths, kinds?, mainsOnly = false)` (:9072): mediana dlugosci tras
/// o dlugosci >= 3 (0 gdy brak).
pub fn median_river_path_length(
    paths: &[Vec<RiverCoord>],
    kinds: Option<&[RiverPathKind]>,
    mains_only: bool,
) -> f64 {
    let mut lens: Vec<usize> = Vec::new();
    for (i, path) in paths.iter().enumerate() {
        if mains_only {
            let k = kinds.and_then(|ks| ks.get(i)).copied();
            if k != Some(RiverPathKind::Main) {
                continue;
            }
        }
        if path.len() >= 3 {
            lens.push(path.len());
        }
    }
    lens.sort_unstable();
    if lens.is_empty() {
        return 0.0;
    }
    let mid = lens.len() / 2;
    if lens.len() % 2 == 1 {
        lens[mid] as f64
    } else {
        (lens[mid - 1] + lens[mid]) as f64 / 2.0
    }
}
