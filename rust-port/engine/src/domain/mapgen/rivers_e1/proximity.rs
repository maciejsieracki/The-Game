//! P6.M07E1-B: bliskosc rzek, pokrycie komorek siatki, BFS po nizinie (gen-helpers.ts, pin
//! `07d2fbd72`, :10196-:10209, :10284-:10464 oraz `bfsNearestRiverHexOnLowland` :10495-:10530).
//! Temat wlasciciel: R-RUSTPORT-P6-M07E1-RZEKI-E1-UZUPELNIENIA-Q1 (realizacja R-CLAUDE-MAPGEN-M07E1-B-20261221).
//!
//! Funkcje czyste po stanie `hexes`/`seaDist`; kolejnosc iteracji JS `Set` odtwarzana przez
//! wejscie jako `&[String]` (kolejnosc wstawiania). `riverGridCoverageRatio` i `assertRiverGridCoverage`
//! maja w webie nieuzywane parametry (`maxRiverLen`, w `assert` takze `kinds`) - w Rust pominiete.
//! Profiler rzek (`RIVER_PROFILE_ON`) nie wplywa na wynik - pominiety.

use std::collections::{HashMap, HashSet};

use crate::domain::map_generator::Terrain;
use crate::domain::mapgen::prims::{hex_key, HEX_DIRECTIONS};
use crate::domain::mapgen::rivers_a::{is_relief_terrain, is_river_land_terrain, RiverCoord};
use crate::domain::mapgen::rivers_d::grid::cell_has_river_source_in_cell;
use crate::domain::mapgen::rivers_d::{
    cell_has_river_hex, land_hexes_by_coverage_cell, RiverPathKind,
};
use crate::domain::mapgen::rivers_e1::perf::RiverRoundProfile;
use crate::domain::mapgen::rivers_e1::{cell_has_main_river_source, min_land_hexes_for_river_cell};
use crate::domain::mapgen::terrain_class::{parse_hex_key, HexRecord};

/// Web `riverGridCellAvgSeaDist(cells, seaDist)` (:10196): sredni `seaDist` komorki (brak wpisu = 0;
/// pusta komorka = 0).
pub fn river_grid_cell_avg_sea_dist(cells: &[(i64, i64)], sea_dist: &HashMap<String, i64>) -> f64 {
    if cells.is_empty() {
        return 0.0;
    }
    let mut s = 0.0_f64;
    for &(q, r) in cells {
        s += sea_dist.get(&hex_key(q, r)).copied().unwrap_or(0) as f64;
    }
    s / cells.len() as f64
}

/// Web `dryPatchEnforceMaxRounds(profile)` (:10284).
pub fn dry_patch_enforce_max_rounds(profile: RiverRoundProfile) -> i64 {
    match profile {
        RiverRoundProfile::Pangea => 4,
        RiverRoundProfile::HugeMass => 6,
        RiverRoundProfile::LargeMap => 8,
        RiverRoundProfile::Normal => 28,
    }
}

/// Web `proximityMopRounds(profile)` (:10291).
pub fn proximity_mop_rounds(profile: RiverRoundProfile) -> i64 {
    match profile {
        RiverRoundProfile::Pangea | RiverRoundProfile::HugeMass => 1,
        RiverRoundProfile::LargeMap => 3,
        RiverRoundProfile::Normal => 8,
    }
}

/// Web `cellEligibleForRiverPlacement(land, seaDist, minInland = 2)` (:10299): komorka ma heks
/// z `seaDist >= minInland` (brak wpisu = 0). `min_inland = None` = domyslne 2.
pub fn cell_eligible_for_river_placement(
    land: &[(i64, i64)],
    sea_dist: &HashMap<String, i64>,
    min_inland: Option<i64>,
) -> bool {
    let min_inland = min_inland.unwrap_or(2);
    land.iter()
        .any(|&(q, r)| sea_dist.get(&hex_key(q, r)).copied().unwrap_or(0) >= min_inland)
}

/// Web `isRiverProximityWalkTerrain(t)` (:10308): niziny rzeczne + plytkie morze.
pub fn is_river_proximity_walk_terrain(t: Terrain) -> bool {
    is_river_land_terrain(t) || t == Terrain::ShallowSea
}

/// Web `{ q, r, dist }` najdalszego heksu od rzeki.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct RiverFarthest {
    pub q: i64,
    pub r: i64,
    pub dist: i64,
}

/// Wynik web `computeRiverProximityStats`: `{ maxDist, farthest }`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct RiverProximityStats {
    pub max_dist: i64,
    pub farthest: Option<RiverFarthest>,
}

fn key_coords(key: &str) -> (i64, i64) {
    let (q, r) = parse_hex_key(key);
    (q as i64, r as i64)
}

/// Web `computeRiverProximityStats(massSet, hexes, allowReliefTraversal = true)` (:10313):
/// multi-source BFS od heksow z rzeka po masie. `mass_keys` w kolejnosci iteracji `Set`
/// (wplywa na wybor `farthest` przy remisie - pierwszy z maksymalnych). Brak rzek: `999`/`None`.
pub fn compute_river_proximity_stats(
    mass_keys: &[String],
    hexes: &HexRecord,
    allow_relief_traversal: bool,
) -> RiverProximityStats {
    let mass_set: HashSet<&str> = mass_keys.iter().map(String::as_str).collect();
    let mut river_keys: HashSet<&str> = HashSet::new();
    let mut river_order: Vec<&str> = Vec::new();
    for k in mass_keys {
        if hexes.get(k).is_some_and(|h| h.river_present) && river_keys.insert(k.as_str()) {
            river_order.push(k.as_str());
        }
    }
    if river_keys.is_empty() {
        return RiverProximityStats {
            max_dist: 999,
            farthest: None,
        };
    }

    let mut dist_to_river: HashMap<String, i64> = HashMap::new();
    let mut queue: Vec<String> = Vec::new();
    for k in &river_order {
        dist_to_river.insert((*k).to_string(), 0);
        queue.push((*k).to_string());
    }
    let mut qi = 0usize;
    while qi < queue.len() {
        let k = queue[qi].clone();
        qi += 1;
        let d = dist_to_river[&k];
        let (q, r) = key_coords(&k);
        for &(dq, dr) in HEX_DIRECTIONS.iter() {
            let nk = hex_key(q + i64::from(dq), r + i64::from(dr));
            if dist_to_river.contains_key(&nk) {
                continue;
            }
            if !mass_set.contains(nk.as_str()) {
                continue;
            }
            let Some(nh) = hexes.get(&nk) else {
                continue;
            };
            if !is_river_proximity_walk_terrain(nh.terrain) {
                continue;
            }
            if !allow_relief_traversal && is_relief_terrain(nh.terrain) {
                continue;
            }
            dist_to_river.insert(nk.clone(), d + 1);
            queue.push(nk);
        }
    }

    let mut max_d = 0i64;
    let mut farthest: Option<RiverFarthest> = None;
    for k in mass_keys {
        let Some(h) = hexes.get(k) else {
            continue;
        };
        if !is_river_proximity_walk_terrain(h.terrain) {
            continue;
        }
        if is_relief_terrain(h.terrain) {
            continue;
        }
        let Some(&dist) = dist_to_river.get(k) else {
            continue;
        };
        let (q, r) = key_coords(k);
        let effective = if dist == 0 && river_keys.contains(k.as_str()) {
            1
        } else {
            dist
        };
        if effective > max_d {
            max_d = effective;
            farthest = Some(RiverFarthest {
                q,
                r,
                dist: effective,
            });
        }
    }
    RiverProximityStats {
        max_dist: max_d,
        farthest,
    }
}

/// Web `maxLandHexDistanceToRiver(massLandKeys, hexes, allowReliefTraversal = true)` (:10367).
pub fn max_land_hex_distance_to_river(
    mass_land_keys: &[String],
    hexes: &HexRecord,
    allow_relief_traversal: bool,
) -> i64 {
    compute_river_proximity_stats(mass_land_keys, hexes, allow_relief_traversal).max_dist
}

/// Web `findFarthestLandFromRiver(massSet, hexes)` (:10377): heks najdalej od sieci rzek.
pub fn find_farthest_land_from_river(
    mass_keys: &[String],
    hexes: &HexRecord,
) -> Option<RiverFarthest> {
    compute_river_proximity_stats(mass_keys, hexes, true).farthest
}

/// `new Set(keys)` - bez duplikatow, kolejnosc pierwszego wystapienia.
fn dedup_keys(keys: &[String]) -> Vec<String> {
    let mut seen: HashSet<&str> = HashSet::new();
    let mut out = Vec::with_capacity(keys.len());
    for k in keys {
        if seen.insert(k.as_str()) {
            out.push(k.clone());
        }
    }
    out
}

/// Web `assertRiverGridCoverage(massLandKeys, riverPaths, cellSize, seaDist?, maxRiverLen, kinds?,
/// hexes?)` (:10404): kazda komorka z wystarczajacym ladem ma heks z rzeka (`hexes`) albo zrodlo
/// rzeki (bez `hexes`). `maxRiverLen` i `kinds` web ignoruje.
pub fn assert_river_grid_coverage(
    mass_land_keys: &[String],
    river_paths: &[Vec<RiverCoord>],
    cell_size: i64,
    sea_dist: Option<&HashMap<String, i64>>,
    hexes: Option<&HexRecord>,
) -> bool {
    let mass = dedup_keys(mass_land_keys);
    let min_land = min_land_hexes_for_river_cell(cell_size);
    for (_, land) in land_hexes_by_coverage_cell(&mass, cell_size) {
        if (land.len() as i64) < min_land {
            continue;
        }
        if let Some(sd) = sea_dist {
            let reachable = land
                .iter()
                .any(|&(q, r)| sd.get(&hex_key(q, r)).copied().unwrap_or(0) >= 2);
            if !reachable {
                continue;
            }
        }
        if let Some(hx) = hexes {
            if !cell_has_river_hex(&land, hx) {
                return false;
            }
        } else if !cell_has_river_source_in_cell(&land, river_paths) {
            return false;
        }
    }
    true
}

/// Web `riverGridCoverageRatio(massLandKeys, riverPaths, cellSize, seaDist?, maxRiverLen, kinds?,
/// minRiverLen = 4, hexes?, minInlandCell?)` (:10433): ulamek komorek z heksem/zrodlem rzeki (0-1).
/// `kinds = None` = wszystkie trasy `main`; `min_river_len = None` = 4; `min_inland_cell = None` =
/// `max(8, floor(minRiverLen * 0.45))`.
#[allow(clippy::too_many_arguments)]
pub fn river_grid_coverage_ratio(
    mass_land_keys: &[String],
    river_paths: &[Vec<RiverCoord>],
    cell_size: i64,
    sea_dist: Option<&HashMap<String, i64>>,
    kinds: Option<&[RiverPathKind]>,
    min_river_len: Option<i64>,
    hexes: Option<&HexRecord>,
    min_inland_cell: Option<i64>,
) -> f64 {
    let default_kinds: Vec<RiverPathKind>;
    let path_kinds: &[RiverPathKind] = match kinds {
        Some(k) => k,
        None => {
            default_kinds = vec![RiverPathKind::Main; river_paths.len()];
            &default_kinds
        }
    };
    let mass = dedup_keys(mass_land_keys);
    let min_land = min_land_hexes_for_river_cell(cell_size);
    let min_river_len = min_river_len.unwrap_or(4);
    let min_inland =
        min_inland_cell.unwrap_or_else(|| 8.max((min_river_len as f64 * 0.45).floor() as i64));
    let mut need = 0i64;
    let mut hit = 0i64;
    for (_, land) in land_hexes_by_coverage_cell(&mass, cell_size) {
        if (land.len() as i64) < min_land {
            continue;
        }
        if let Some(sd) = sea_dist {
            let inland = land
                .iter()
                .any(|&(q, r)| sd.get(&hex_key(q, r)).copied().unwrap_or(0) >= min_inland);
            if !inland {
                continue;
            }
        }
        need += 1;
        if hexes.is_some_and(|hx| cell_has_river_hex(&land, hx))
            || cell_has_river_source_in_cell(&land, river_paths)
            || cell_has_main_river_source(&land, river_paths, path_kinds)
        {
            hit += 1;
        }
    }
    if need > 0 {
        hit as f64 / need as f64
    } else {
        1.0
    }
}

/// Web `countRiverGridCellsNeeded(massSet, cellSize)` (:10464): liczba komorek z min. ladem.
pub fn count_river_grid_cells_needed(mass_keys: &[String], cell_size: i64) -> i64 {
    let mass = dedup_keys(mass_keys);
    let min_land = min_land_hexes_for_river_cell(cell_size);
    let mut n = 0i64;
    for (_, land) in land_hexes_by_coverage_cell(&mass, cell_size) {
        if land.len() as i64 >= min_land {
            n += 1;
        }
    }
    n
}

/// Web `bfsNearestRiverHexOnLowland(hexes, sq, sr, riverKeys, massSet, maxDist,
/// allowReliefTraversal = false)` (:10495): najblizszy heks istniejacej rzeki w masie (BFS po
/// nizinie; z `allowReliefTraversal` takze plytkie morze i wzgorza/gory). `dist > 0`.
pub fn bfs_nearest_river_hex_on_lowland(
    hexes: &HexRecord,
    sq: i64,
    sr: i64,
    river_keys: &HashSet<String>,
    mass_set: &HashSet<String>,
    max_dist: i64,
    allow_relief_traversal: bool,
) -> Option<RiverFarthest> {
    let mut queue: Vec<(i64, i64, i64)> = vec![(sq, sr, 0)];
    let mut visited: HashSet<String> = HashSet::new();
    visited.insert(hex_key(sq, sr));
    let mut head = 0usize;
    while head < queue.len() {
        let (q, r, d) = queue[head];
        head += 1;
        let k = hex_key(q, r);
        if river_keys.contains(&k) && d > 0 {
            return Some(RiverFarthest { q, r, dist: d });
        }
        if d >= max_dist {
            continue;
        }
        for &(dq, dr) in HEX_DIRECTIONS.iter() {
            let nq = q + i64::from(dq);
            let nr = r + i64::from(dr);
            let nk = hex_key(nq, nr);
            if visited.contains(&nk) || !mass_set.contains(&nk) {
                continue;
            }
            let Some(nh) = hexes.get(&nk) else {
                continue;
            };
            let walkable = is_river_land_terrain(nh.terrain)
                || (allow_relief_traversal && nh.terrain == Terrain::ShallowSea);
            if !walkable {
                continue;
            }
            if !allow_relief_traversal && is_relief_terrain(nh.terrain) {
                continue;
            }
            visited.insert(nk);
            queue.push((nq, nr, d + 1));
        }
    }
    None
}
