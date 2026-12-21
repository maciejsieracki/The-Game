//! P6.M07D (stan czesciowy): zaleznosci M07C-B wprowadzone wczesniej - TYLKO nizej wymienione.
//! Temat wlasciciel dopisanych funkcji: R-CLAUDE-MAPGEN-M07C-B-20261221; reszta zakresu
//! (gen-helpers.ts wg P6-25 §6: 8338-9558, wg pinu `07d2fbd72` od :8488) - M07D.
//!
//! Funkcje (numery linii wg pinu `07d2fbd72`): `RiverPathKind` (:8527), `collectRiverHexKeys`
//! (:8566), `collectPathHexKeysForKinds` (:8575), `buildOceanReachableRiverHexKeys` (:8594),
//! `collectRiverPathHexKeys` (:9089). Port 1:1; klucz heksa to `"q,r"` (`prims::hex_key`).
//! Wektory: `tests/p6_m07c_vectors/web-rivers-c-b.json` (test `p6_m07c_b`).

use std::collections::HashSet;

use crate::domain::mapgen::landsea::{key_qr, ocean_connected_water_keys};
use crate::domain::mapgen::prims::{hex_key, HEX_DIRECTIONS};
use crate::domain::mapgen::rivers_a::{path_ends_at_sea, RiverCoord};
use crate::domain::mapgen::terrain_class::HexRecord;

/// Web `RiverPathKind` (:8527): `'main' | 'medium' | 'short' | 'tributary'`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum RiverPathKind {
    Main,
    Medium,
    Short,
    Tributary,
}

/// Web `collectRiverHexKeys(hexes)` (:8566): klucze heksow z `rzeka.obecna`.
pub fn collect_river_hex_keys(hexes: &HexRecord) -> HashSet<String> {
    hexes
        .iter()
        .filter(|(_, h)| h.river_present)
        .map(|(k, _)| k.clone())
        .collect()
}

/// Web `collectPathHexKeysForKinds(paths, kinds, allowed)` (:8575): heksy sciezek wybranych
/// typow; brak wpisu w `kinds` traktowany jak `'main'` (`kinds[i] ?? 'main'`).
pub fn collect_path_hex_keys_for_kinds(
    paths: &[Vec<RiverCoord>],
    kinds: &[RiverPathKind],
    allowed: &[RiverPathKind],
) -> HashSet<String> {
    let mut keys = HashSet::new();
    for (i, path) in paths.iter().enumerate() {
        let kind = kinds.get(i).copied().unwrap_or(RiverPathKind::Main);
        if !allowed.contains(&kind) {
            continue;
        }
        for p in path {
            keys.insert(hex_key(p.q, p.r));
        }
    }
    keys
}

/// Web `collectRiverPathHexKeys(paths)` (:9089): wszystkie heksy wszystkich sciezek.
pub fn collect_river_path_hex_keys(paths: &[Vec<RiverCoord>]) -> HashSet<String> {
    let mut keys = HashSet::new();
    for path in paths {
        for p in path {
            keys.insert(hex_key(p.q, p.r));
        }
    }
    keys
}

/// Web `buildOceanReachableRiverHexKeys(hexes, paths, kinds, width, height, oceanConnected?)`
/// (:8594): BFS po krawedziach rzek od sciezek `main` konczacych sie na morzu - heksy sieci
/// splywajacej do oceanu. `ocean_connected = None` -> liczone z wymiarow mapy.
pub fn build_ocean_reachable_river_hex_keys(
    hexes: &HexRecord,
    paths: &[Vec<RiverCoord>],
    kinds: &[RiverPathKind],
    width: i64,
    height: i64,
    ocean_connected: Option<&HashSet<String>>,
) -> HashSet<String> {
    let owned;
    let ocean: &HashSet<String> = match ocean_connected {
        Some(o) => o,
        None => {
            owned = ocean_connected_water_keys(hexes, width, height);
            &owned
        }
    };
    let river_hexes = collect_river_hex_keys(hexes);
    let mut reached: HashSet<String> = HashSet::new();
    let mut queue: Vec<String> = Vec::new();

    let seed = |k: String, reached: &mut HashSet<String>, queue: &mut Vec<String>| {
        if !river_hexes.contains(&k) || reached.contains(&k) {
            return;
        }
        reached.insert(k.clone());
        queue.push(k);
    };

    for (i, path) in paths.iter().enumerate() {
        if kinds.get(i) != Some(&RiverPathKind::Main) {
            continue;
        }
        if path.is_empty() || !path_ends_at_sea(hexes, path, Some((width, height)), Some(ocean)) {
            continue;
        }
        for p in path {
            seed(hex_key(p.q, p.r), &mut reached, &mut queue);
        }
    }

    let mut head = 0usize;
    while head < queue.len() {
        let k = queue[head].clone();
        head += 1;
        let Some((q, r)) = key_qr(&k) else {
            continue;
        };
        let Some(h) = hexes.get(&k) else {
            continue;
        };
        if h.river_edges.is_empty() {
            continue;
        }
        for &edge_idx in &h.river_edges {
            let Some(&(dq, dr)) = HEX_DIRECTIONS.get(edge_idx as usize) else {
                continue;
            };
            let nk = hex_key(q + i64::from(dq), r + i64::from(dr));
            if river_hexes.contains(&nk) && !reached.contains(&nk) {
                reached.insert(nk.clone());
                queue.push(nk);
            }
        }
    }
    reached
}
