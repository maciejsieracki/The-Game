//! P6.M07D (stan czesciowy): zaleznosci M07C-B wprowadzone wczesniej - TYLKO nizej wymienione.
//! Temat wlasciciel: R-RUSTPORT-P6-M07D-RZEKI-D-WALIDACJA-PRZYCINANIE-Q1 (funkcje dopisane wczesniej w R-CLAUDE-MAPGEN-M07C-B-20261221); reszta zakresu
//! (gen-helpers.ts wg P6-25 §6: 8338-9558, wg pinu `07d2fbd72` od :8488) - M07D.
//!
//! Funkcje (numery linii wg pinu `07d2fbd72`): `RiverPathKind` (:8527), `collectRiverHexKeys`
//! (:8566), `collectPathHexKeysForKinds` (:8575), `buildOceanReachableRiverHexKeys` (:8594),
//! `collectRiverPathHexKeys` (:9089). Port 1:1; klucz heksa to `"q,r"` (`prims::hex_key`).
//! Wektory: `tests/p6_m07c_vectors/web-rivers-c-b.json` (test `p6_m07c_b`).
//!
//! P6.M07D-A (R-CLAUDE-MAPGEN-M07D-A-20261221): pierwsza polowa zakresu M07D (pin :8493-:9096):
//! pokrycie komorek siatki (ten plik, :8493-:8564, :8589), walidacja i przycinanie rzek
//! (`prune`, :8640-:8787 + :8894-:9022) oraz bramki/metryki (`checks`, :8797-:9087).
//! Druga polowa (M07D-B): `rankNetworkJunctionCandidates` (:9097) .. `topUpMainRiverCoastMouthGaps`
//! (:9680-:9714). Wektory A: `tests/p6_m07d_vectors/web-rivers-d-a.json` (test `p6_m07d_a`).
//!
//! P6.M07D-B (R-CLAUDE-MAPGEN-M07D-B-20261221): druga polowa (pin :9097-:9714): `grid` (kandydaci tras,
//! ranking skrzyzowan, `GridSourcePlaceCtx`) i `coast_gap` (luki ujsc wzdluz wybrzeza, top-up).
//! Wektory B: `tests/p6_m07d_vectors/web-rivers-d-b.json` (test `p6_m07d_b`).

/// Bramki walidacyjne i metryki sieci rzek (:8640, :8797-:8892, :9024-:9087).
pub mod checks;
/// Luki ujsc glownych rzek wzdluz wybrzeza (:9417-:9714) + `tryPlaceMainRiverAtMouth` (:9824).
pub mod coast_gap;
/// Kandydaci tras przy siatkowym stawianiu zrodel (:9097-:9125, :9214-:9415).
pub mod grid;
/// Przycinanie sierot, rzek bez ujscia, krotkich i srednich (:8660-:8787, :8894-:9022).
pub mod prune;

use std::collections::{HashMap, HashSet};

use crate::domain::mapgen::landsea::{key_qr, ocean_connected_water_keys};
use crate::domain::mapgen::params::{resolve_river_map_params, DensityTier};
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

/// Web `SHORT_RIVER_MAX_DIST_FROM_MEDIUM` (:8530): etap 3, max odleglosc zrodla od sredniej (hex).
pub const SHORT_RIVER_MAX_DIST_FROM_MEDIUM: i64 = 5;

/// Web `MAIN_RIVER_GRID_STRIDE` (:8538): glowny nurt w kazdej komorce siatki (stride = 1).
pub const MAIN_RIVER_GRID_STRIDE: i64 = 1;

/// Web `riverCoverageCellSize(tier, w?, h?)` (:8493): bok komorki pokrycia glownego nurtu.
/// `dims = Some((w, h))` gdy web dostal oba wymiary (`w != null && h != null`).
pub fn river_coverage_cell_size(tier: DensityTier, dims: Option<(i64, i64)>) -> i64 {
    if let Some((w, h)) = dims {
        return resolve_river_map_params(tier, w, h).main_cell;
    }
    match tier {
        DensityTier::High => 5,
        DensityTier::Low => 15,
        DensityTier::Medium => 10,
    }
}

/// Web `riverTributaryCellSize(tier, w?, h?)` (:8504): bok komorki dla doplywow / top-upu.
pub fn river_tributary_cell_size(tier: DensityTier, dims: Option<(i64, i64)>) -> i64 {
    if let Some((w, h)) = dims {
        return resolve_river_map_params(tier, w, h).tributary_cell;
    }
    match tier {
        DensityTier::High => 2,
        DensityTier::Low => 6,
        DensityTier::Medium => 4,
    }
}

/// Web `landHexesByCoverageCell(massSet, cellSize)` (:8511): ladowe heksy pogrupowane w komorki
/// `floor(q/cellSize),floor(r/cellSize)`. `mass_keys` to kolejnosc iteracji JS `Set`; wynik zachowuje
/// kolejnosc wstawiania JS `Map` (komorki wg pierwszego wystapienia, heksy wg kolejnosci wejscia).
pub fn land_hexes_by_coverage_cell(
    mass_keys: &[String],
    cell_size: i64,
) -> Vec<(String, Vec<(i64, i64)>)> {
    let mut cells: Vec<(String, Vec<(i64, i64)>)> = Vec::new();
    let mut index: HashMap<String, usize> = HashMap::new();
    let cs = cell_size as f64;
    for key in mass_keys {
        let Some((q, r)) = key_qr(key) else {
            continue;
        };
        let ck = format!("{},{}", (q as f64 / cs).floor(), (r as f64 / cs).floor());
        let i = *index.entry(ck.clone()).or_insert_with(|| {
            cells.push((ck, Vec::new()));
            cells.len() - 1
        });
        cells[i].1.push((q, r));
    }
    cells
}

/// Web `cellHasRiverHex(cellLand, hexes)` (:8541): komorka ma dowolny heks z `rzeka.obecna`.
pub fn cell_has_river_hex(cell_land: &[(i64, i64)], hexes: &HexRecord) -> bool {
    cell_land
        .iter()
        .any(|&(q, r)| hexes.get(&hex_key(q, r)).is_some_and(|h| h.river_present))
}

/// Web `coverageCellIndex(q, r, cellSize)` (:8552): `[floor(q/cell), floor(r/cell)]`.
pub fn coverage_cell_index(q: i64, r: i64, cell_size: i64) -> (i64, i64) {
    let cs = cell_size as f64;
    (
        (q as f64 / cs).floor() as i64,
        (r as f64 / cs).floor() as i64,
    )
}

/// Web `isSparseMainCoverageCell(land, cellSize, stride)` (:8556): pierwsza komorka siatki wg
/// `stride` (JS `%`: znak dzielnej; `stride = 0` daje NaN, czyli `false`).
pub fn is_sparse_main_coverage_cell(land: &[(i64, i64)], cell_size: i64, stride: i64) -> bool {
    let Some(&(q0, r0)) = land.first() else {
        return false;
    };
    if stride == 0 {
        return false;
    }
    let (cq, cr) = coverage_cell_index(q0, r0, cell_size);
    cq % stride == 0 && cr % stride == 0
}

/// Web `isNonMainRiverKind(kind)` (:8589): `medium | short | tributary` (brak wpisu -> false).
pub fn is_non_main_river_kind(kind: Option<RiverPathKind>) -> bool {
    matches!(
        kind,
        Some(RiverPathKind::Medium | RiverPathKind::Short | RiverPathKind::Tributary)
    )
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
