//! R-CLAUDE-MAPGEN-M08-C-20261221 - deposit / forest grid coverage and final cleanup helpers.
//! Temat wlasciciel: R-RUSTPORT-P6-M08-ZLOZA-LAS-FAIRPLAY-Q1 (part C closes the gap found in M13-A).
//! Web scope (pin `07d2fbd72`, `gra/src/map/gen-helpers.ts:12479-12680`):
//! `ensureDepositGridCoverage` (:12479), `forestGridCoverageRatio` (:12541), `ensureForestGridCoverage` (:12559),
//! `stripDepositsFromWater` (:12603), `relocateForestHorses` (:12626), `countDepositsOnWater` (:12672).
//!
//! DATA MODEL. Same as `deposits.rs` (M08-A): the web `hex.zloze` / `hex.zlozeMinEra` live in a separate
//! [`DepositMeta`] keyed by `"q,r"`, `TerrainHex.has_deposit` mirrors truthiness of `hex.zloze`. Every function
//! here that sets or deletes `zloze` keeps that invariant.
//!
//! PRNG. The functions take the caller's `rand` (`&mut dyn FnMut() -> f64`) and call it in exactly the order and
//! count of the web code (verified with the `rc` counter in `tests/p6_m08_c_vectors/web-coverage-c.json`).
//!
//! DROPPED PARAMETERS. The web signatures carry unused `_typ`, `_continentOf`, `_nContinents` arguments in
//! `ensureDepositGridCoverage` / `ensureForestGridCoverage`; they are not ported (never read in the web body).
//!
//! `capMountainRangeClusterSize` with an EMPTY scratch map (web `new Map()`): done through
//! `relief::cap_relief_cluster_size_safety_net`, which runs the same two calls (Mountains, Hills -> Plains) with the
//! data-driven limit (`maks_skupisko_gor_wzgorz`, web const `MAX_MOUNTAIN_RANGE_CLUSTER_SIZE = 10`). The Rust
//! relief helper cannot see [`DepositMeta`], so an empty-string `zloze` (falsy in web, not protected, deleted by web)
//! is cleaned up here after the call.

use std::collections::{HashMap, HashSet};

use crate::domain::map_generator::Terrain;
use crate::domain::mapgen::deposits::{
    cell_carries_deposit_type, cell_has_forest, deposit_rule_by_id, force_deposit_in_cell,
    DepositId, DepositMeta, MissingDepositRule, FAIR_PLAY_DEPOSIT_IDS,
};
use crate::domain::mapgen::params::DensityTier;
use crate::domain::mapgen::prims::{hex_distance_axial, hex_key, is_water_terrain_local};
use crate::domain::mapgen::relief::{
    cap_relief_cluster_size_safety_net, cell_can_host_deposit_package, eligible_forest_land_count,
    fair_play_resource_cell_size, forest_coverage_cell_size, group_land_mass_keys,
    is_forest_eligible_terrain, land_hexes_by_coverage_cell, min_land_hexes_for_fair_play_cell,
};
use crate::domain::mapgen::terrain_class::{HexRecord, Nakladka, TerrainScratch};

/// Web `new Set(keys)`: duplicates vanish, order of first occurrence stays.
fn unique_in_order(keys: &[String]) -> Vec<String> {
    let mut seen: HashSet<&str> = HashSet::new();
    keys.iter()
        .filter(|k| seen.insert(k.as_str()))
        .cloned()
        .collect()
}

/// Web `ensureDepositGridCoverage` (:12479): after `placeDeposits`, forces the minimum deposit package
/// (iron, copper, clay, ...) into every fair-play grid cell of each land mass (>= 8 hexes), then re-applies the
/// mountain / hills cluster cap. Returns the number of forced deposits (web `fixed`).
pub fn ensure_deposit_grid_coverage(
    hexes: &mut HexRecord,
    meta: &mut DepositMeta,
    tier: DensityTier,
    rand: &mut dyn FnMut() -> f64,
) -> Result<i64, MissingDepositRule> {
    let cell_size = fair_play_resource_cell_size(tier);
    let min_land = min_land_hexes_for_fair_play_cell(cell_size);
    let partitions: Vec<Vec<String>> = group_land_mass_keys(hexes)
        .into_iter()
        .filter(|m| m.len() >= 8)
        .collect();
    let mut fixed = 0_i64;

    for part in &partitions {
        let mass_set = unique_in_order(part);
        for _pass in 0..10 {
            let mut pass_fixed = 0_i64;
            for (_, land) in land_hexes_by_coverage_cell(&mass_set, cell_size) {
                if !cell_can_host_deposit_package(&land, hexes, min_land) {
                    continue;
                }
                for id in FAIR_PLAY_DEPOSIT_IDS {
                    if force_deposit_in_cell(&land, hexes, meta, id, rand)? {
                        pass_fixed += 1;
                    }
                }
            }
            fixed += pass_fixed;
            if pass_fixed == 0 {
                break;
            }
        }
        // Fair-play closing pass: cells still without a full package.
        for (_, land) in land_hexes_by_coverage_cell(&mass_set, cell_size) {
            if !cell_can_host_deposit_package(&land, hexes, min_land) {
                continue;
            }
            for id in FAIR_PLAY_DEPOSIT_IDS {
                if !cell_carries_deposit_type(&land, hexes, meta, id)? {
                    force_deposit_in_cell(&land, hexes, meta, id, rand)?;
                }
            }
        }
    }

    // Hard cluster limit safety net (web PYTANIE 63): Mountains and Hills clusters back to the cap, empty scratch.
    let before: Vec<(String, Terrain)> = hexes
        .iter()
        .filter(|(_, h)| h.terrain == Terrain::Mountains || h.terrain == Terrain::Hills)
        .map(|(k, h)| (k.clone(), h.terrain))
        .collect();
    cap_relief_cluster_size_safety_net(hexes, &HashMap::new());
    for (key, terrain) in before {
        let reverted = hexes.get(&key).is_some_and(|h| h.terrain != terrain);
        if reverted {
            // Web `delete hex.zloze` on the reverted hex (only reachable for an empty-string zloze).
            meta.delete_zloze(&key);
        }
    }

    Ok(fixed)
}

/// Web `forestGridCoverageRatio` (:12541): fraction of forest-eligible grid cells that hold a forest.
/// `cell_size = None` is the web default `forestCoverageCellSize('medium')`.
pub fn forest_grid_coverage_ratio(
    mass_land_keys: &[String],
    hexes: &HexRecord,
    cell_size: Option<f64>,
) -> f64 {
    let cell_size = cell_size.unwrap_or_else(|| forest_coverage_cell_size(DensityTier::Medium));
    let mass_set = unique_in_order(mass_land_keys);
    let min_land = min_land_hexes_for_fair_play_cell(cell_size);
    let mut need = 0_i64;
    let mut hit = 0_i64;
    for (_, land) in land_hexes_by_coverage_cell(&mass_set, cell_size) {
        if eligible_forest_land_count(&land, hexes) < min_land {
            continue;
        }
        need += 1;
        if cell_has_forest(&land, hexes) {
            hit += 1;
        }
    }
    if need > 0 {
        hit as f64 / need as f64
    } else {
        1.0
    }
}

/// Web `ensureForestGridCoverage` (:12559): at least one forest per grid cell that could hold one (up to 6 outer
/// passes over the land masses, largest first). Returns the number of placed forests (web `fixed`).
pub fn ensure_forest_grid_coverage(
    hexes: &mut HexRecord,
    scratch: &HashMap<String, TerrainScratch>,
    forest_tier: DensityTier,
    rand: &mut dyn FnMut() -> f64,
) -> i64 {
    let cell_size = forest_coverage_cell_size(forest_tier);
    let min_land = min_land_hexes_for_fair_play_cell(cell_size);
    let mut masses: Vec<Vec<String>> = group_land_mass_keys(hexes)
        .into_iter()
        .filter(|m| m.len() >= 8)
        .collect();
    // V8 sort is stable, comparator is a consistent total preorder -> Rust stable sort gives the same order.
    masses.sort_by_key(|m| std::cmp::Reverse(m.len()));
    let mut fixed = 0_i64;

    for _outer in 0..6 {
        let mut pass_fixed = 0_i64;
        for mass in &masses {
            let mass_set = unique_in_order(mass);
            for (_, land) in land_hexes_by_coverage_cell(&mass_set, cell_size) {
                if eligible_forest_land_count(&land, hexes) < min_land
                    || cell_has_forest(&land, hexes)
                {
                    continue;
                }
                let mut eligible: Vec<(i64, i64, f64)> = Vec::new();
                for &(q, r) in &land {
                    let key = hex_key(q, r);
                    let ok = hexes.get(&key).is_some_and(|h| {
                        is_forest_eligible_terrain(h.terrain) && h.overlay == Nakladka::Brak
                    });
                    if !ok {
                        continue;
                    }
                    let noise = scratch.get(&key).map_or(0.0, |s| s.for_noise);
                    eligible.push((q, r, noise + rand() * 0.15));
                }
                eligible.sort_by(|a, b| b.2.partial_cmp(&a.2).unwrap_or(std::cmp::Ordering::Equal));
                let Some(&(q, r, _)) = eligible.first() else {
                    continue;
                };
                if let Some(h) = hexes.get_mut(&hex_key(q, r)) {
                    h.overlay = Nakladka::Las;
                }
                pass_fixed += 1;
            }
        }
        fixed += pass_fixed;
        if pass_fixed == 0 {
            break;
        }
    }
    fixed
}

/// Web `stripDepositsFromWater` (:12603): water (sea and coast) is always cleared of every deposit/overlay.
/// Returns the number of hexes that had anything to clear.
pub fn strip_deposits_from_water(hexes: &mut HexRecord, meta: &mut DepositMeta) -> i64 {
    let mut n = 0_i64;
    for (key, hex) in hexes.iter_mut() {
        if !is_water_terrain_local(hex.terrain) {
            continue;
        }
        let had = hex.overlay != Nakladka::Brak || meta.has_zloze(key);
        hex.overlay = Nakladka::Brak;
        meta.delete_zloze(key);
        hex.has_deposit = false;
        if had {
            n += 1;
        }
    }
    n
}

/// Parses `"q,r"` like the web `key.split(',').map(Number)` for the integer keys the generator produces.
fn key_qr(key: &str) -> (i64, i64) {
    let mut it = key.split(',');
    let q = it
        .next()
        .and_then(|s| s.trim().parse::<i64>().ok())
        .unwrap_or(0);
    let r = it
        .next()
        .and_then(|s| s.trim().parse::<i64>().ok())
        .unwrap_or(0);
    (q, r)
}

/// Web `relocateForestHorses` (:12626): a horse deposit (`zloze == 'konie'`) never stays on a forest; it moves to
/// the nearest free dry Plains hex (ties: first in numeric `q`, then `r` key order). No free hex: the horse stays.
/// Zero PRNG. Returns the number of moved horses.
pub fn relocate_forest_horses(hexes: &mut HexRecord, meta: &mut DepositMeta) -> i64 {
    let mut keys: Vec<String> = hexes.keys().cloned().collect();
    keys.sort_by(|a, b| {
        let (aq, ar) = key_qr(a);
        let (bq, br) = key_qr(b);
        if aq != bq {
            aq.cmp(&bq)
        } else {
            ar.cmp(&br)
        }
    });
    let Ok(horse_rule) = deposit_rule_by_id(DepositId::Konie) else {
        return 0;
    };
    let mut displaced: Vec<String> = Vec::new();
    // (key, q, r); an empty key marks a spot already taken by a moved horse.
    let mut free: Vec<(String, i64, i64)> = Vec::new();
    for k in &keys {
        let h = hexes.get(k).expect("key from the same record");
        if h.overlay == Nakladka::Las && meta.zloze(k) == Some(DepositId::Konie.key()) {
            displaced.push(k.clone());
            continue;
        }
        if h.overlay != Nakladka::Brak || meta.has_zloze(k) {
            continue;
        }
        if is_water_terrain_local(h.terrain) || !(horse_rule.allowed_on)(h) {
            continue;
        }
        let (q, r) = key_qr(k);
        free.push((k.clone(), q, r));
    }
    let mut moved = 0_i64;
    for from in &displaced {
        let (fq, fr) = key_qr(from);
        let mut best: Option<usize> = None;
        let mut best_d = u64::MAX;
        for (i, f) in free.iter().enumerate() {
            if f.0.is_empty() {
                continue;
            }
            let d = hex_distance_axial(fq, fr, f.1, f.2);
            if d < best_d {
                best_d = d;
                best = Some(i);
            }
        }
        let Some(best) = best else { continue };
        meta.delete_zloze(from);
        if let Some(h) = hexes.get_mut(from) {
            h.has_deposit = false;
        }
        let target = std::mem::take(&mut free[best].0);
        if let Some(h) = hexes.get_mut(&target) {
            h.overlay = Nakladka::ZlozeKonia;
        }
        moved += 1;
    }
    moved
}

/// Web `countDepositsOnWater` (:12672): deposits/overlays on sea or coast (0 = OK).
pub fn count_deposits_on_water(hexes: &HexRecord, meta: &DepositMeta) -> i64 {
    let mut n = 0_i64;
    for (key, hex) in hexes.iter() {
        if !is_water_terrain_local(hex.terrain) {
            continue;
        }
        if hex.overlay != Nakladka::Brak || meta.has_zloze(key) {
            n += 1;
        }
    }
    n
}
