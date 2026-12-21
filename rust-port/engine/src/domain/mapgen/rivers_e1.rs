//! P6.M07E1 (czesci A i B): rzeki E1 - uzupelnienia Q1.
//! Temat wlasciciel: R-RUSTPORT-P6-M07E1-RZEKI-E1-UZUPELNIENIA-Q1 (realizacja: R-CLAUDE-MAPGEN-M07E1-A-20261221 (A),
//! M07E1-B (reszta zakresu)).
//! Zakres web (P6-25 §6): gen-helpers.ts:9559-10530 (numery linii wg pinu `07d2fbd72`).
//!
//! PODZIAL A/B (odczytany z pinu, wg granic funkcji). Funkcje `:9559-:9714` (luki ujsc wzdluz
//! wybrzeza, top-up) oraz `tryPlaceMainRiverAtMouth` (:9824), `riverTraceBudgetForSeaDist`
//! (:10035), `addPathKeysToSet` (:10280) przeniosl wczesniej M07D-B (`rivers_d::coast_gap`) - NIE sa tu
//! duplikowane. Pozostale funkcje zakresu to `:9715-:10530`:
//! - A (to, co tu): `refillMainRiverCoastMouthGapsOnMap` (:9715) .. `pangeaCoastRiverGrowthCap`
//!   (:10188-:10194), czyli kolejnosc pliku od poczatku do konca bloku helperow perf/pangea,
//!   oraz `expandRiverSourceCandidates` (:10473-:10493) - dolaczone do A wyprzedzajaco, bo wola
//!   je `tryPlaceMainRiverFromCoast` (:9874). Podzial na pliki: `place` (:9715-:9953 + :10473),
//!   ten plik (:9955-:10033) i `perf` (:10049-:10194).
//! - B (M07E1-B, zrobione): `riverGridCellAvgSeaDist` (:10196) .. `bfsNearestRiverHexOnLowland`
//!   (:10495-:10530), bez `expandRiverSourceCandidates`. Podzial na pliki: `interior`
//!   (`ensurePangeaInteriorMainRivers` :10210, `trySubdivideDryPatch` :10385) i `proximity` (reszta:
//!   :10196, :10284-:10464, :10495). `trySubdivideDryPatch` wola `tryForceCellRiverConnection`
//!   (:10581, zakres M07E2): DECYZJA - wstrzykniety callback `interior::ForceCellConnectionFn`
//!   (E2 podaje wlasna implementacje), funkcja NIE jest przenoszona wyprzedzajaco.
//!
//! Pola `ctx.pushMain/pushTributary/pushMedium/pushShort` weba (domkniecia nad stanem generatora)
//! to w Rust jawne callbacki (`place::GridPushers`, `rivers_d::coast_gap::PushMainFn`).
//! Wektory: `tests/p6_m07e1_vectors/web-rivers-e1-a.json` (test `p6_m07e1_a`) i `web-rivers-e1-b.json` (test `p6_m07e1_b`).

/// B: `ensurePangeaInteriorMainRivers` (:10210), `trySubdivideDryPatch` (:10385).
pub mod interior;
/// Perf: profile rund, limity przebiegow, stale Pangea (:10049-:10194).
pub mod perf;
/// `refill`, cele masy, kandydaci ujsc, `tryPlace*` (:9715-:9953) oraz `expandRiverSourceCandidates`.
pub mod place;
/// B: bliskosc rzek, pokrycie komorek siatki, BFS po nizinie (:10196-:10209, :10284-:10464, :10495-:10530).
pub mod proximity;

use std::collections::HashSet;

use crate::domain::mapgen::prims::hex_key;
use crate::domain::mapgen::rivers_a::RiverCoord;
use crate::domain::mapgen::rivers_d::RiverPathKind;

/// Web `landMassHasMainRiver(massLandKeys, paths, kinds)` (:9955): czy masa lada ma choc jeden
/// heks trasy `main` (dowolny heks, nie tylko zrodlo).
pub fn land_mass_has_main_river(
    mass_land_keys: &[String],
    paths: &[Vec<RiverCoord>],
    kinds: &[RiverPathKind],
) -> bool {
    let mass: HashSet<&str> = mass_land_keys.iter().map(String::as_str).collect();
    for (i, path) in paths.iter().enumerate() {
        if kinds.get(i) != Some(&RiverPathKind::Main) {
            continue;
        }
        for p in path {
            if mass.contains(hex_key(p.q, p.r).as_str()) {
                return true;
            }
        }
    }
    false
}

/// Web `cellHasMainRiverSource(cellLand, paths, kinds)` (:9971): komorka obsluzona, gdy zrodlo
/// (`path[0]`) trasy `main` lezy w komorce (nie przelot).
pub fn cell_has_main_river_source(
    cell_land: &[(i64, i64)],
    paths: &[Vec<RiverCoord>],
    kinds: &[RiverPathKind],
) -> bool {
    let cell: HashSet<String> = cell_land.iter().map(|&(q, r)| hex_key(q, r)).collect();
    for (i, path) in paths.iter().enumerate() {
        if kinds.get(i) != Some(&RiverPathKind::Main) {
            continue;
        }
        if let Some(p0) = path.first() {
            if cell.contains(&hex_key(p0.q, p0.r)) {
                return true;
            }
        }
    }
    false
}

/// Web `cellHasMainRiver(cellLand, paths, kinds)` (:9986, `@deprecated`): alias
/// `cellHasMainRiverSource`.
pub fn cell_has_main_river(
    cell_land: &[(i64, i64)],
    paths: &[Vec<RiverCoord>],
    kinds: &[RiverPathKind],
) -> bool {
    cell_has_main_river_source(cell_land, paths, kinds)
}

/// Web `cellHasRiverSource(cellLand, riverPaths)` (:9995, `@deprecated`): wszystkie trasy
/// traktowane jako `main`.
pub fn cell_has_river_source(cell_land: &[(i64, i64)], river_paths: &[Vec<RiverCoord>]) -> bool {
    let kinds = vec![RiverPathKind::Main; river_paths.len()];
    cell_has_main_river_source(cell_land, river_paths, &kinds)
}

/// Web `minLandHexesForRiverCell(cellSize)` (:10017): `max(3, floor(cellSize * 0.2))`.
pub fn min_land_hexes_for_river_cell(cell_size: i64) -> i64 {
    3.max((cell_size as f64 * 0.2).floor() as i64)
}

/// Web `RIVER_PROXIMITY_MAX_DIST` (:10022): max odleglosc (hex BFS) lad -> rzeka.
pub const RIVER_PROXIMITY_MAX_DIST: i64 = 5;

/// Web `riverProximityMaxDist(cellSize)` (:10024): `max(5, ceil(cellSize / 2))`.
pub fn river_proximity_max_dist(cell_size: i64) -> i64 {
    RIVER_PROXIMITY_MAX_DIST.max((cell_size as f64 / 2.0).ceil() as i64)
}

/// Web `riverProximityEnforceTarget(cellSize)` (:10029): cel domykania proximity w top-upie.
pub fn river_proximity_enforce_target(cell_size: i64) -> i64 {
    let prox_limit = river_proximity_max_dist(cell_size);
    (prox_limit + 5).min(prox_limit.max((cell_size as f64 * 2.0).ceil() as i64))
}
