//! Pozycje startowe (P6.M13, czesc A). Temat wlasciciel: R-RUSTPORT-P6-M13-STARTY-WIOSKI-Q1
//! (realizacja czesci A: R-CLAUDE-MAPGEN-M13-A-20261221).
//! Zakres web (P6-25 §6): gen-helpers.ts:12475-12561 - NUMERY Z TABELI SA NIEAKTUALNE wzgledem pinu
//! `07d2fbd72` (tam leza `ensureDepositGridCoverage`/`forestGridCoverageRatio`, patrz raport tematu);
//! sekcja "7. Pozycje startowe" (`StartPosition`, `computeStartPositions`) lezy w pinie w
//! gen-helpers.ts:12681-12771 i to ona jest tu przeniesiona 1:1.
//!
//! ZALOZENIA (takie same jak w pozostalych modulach mapgen):
//! - Klucze `HexRecord` sa kanoniczne (`"q,r"` z calkowitymi), web sortuje je liczbowo (`split(',').map(Number)`),
//!   po czym czyta wspolrzedne z `hex.coords` (tu `TerrainHex::q/r`), nie z klucza.
//! - `seed` jest liczba JS (`f64`): `(seed ^ 0x85ebca6b) >>> 0` liczone przez `ToInt32` (`js_to_int32`).
//! - Opcje `minCount/minDist/absMinDist` to liczby calkowite (web: `number`, uzywane tylko do porownan
//!   i krokow `d--`); `None` = `undefined` (operator `??`).
//! - PRNG: osobny strumien `mulberry32((seed ^ 0x85ebca6b) >>> 0)`; tasowanie Fishera-Yatesa od `i = n-1`
//!   w dol, `j = floor(rand() * (i + 1))`; liczba wywolan `rand()` = `n - 1` (n = liczba heksow ladowych,
//!   0 dla `n <= 1`) - zgodnosc potwierdzona wektorami `p6_m13_vectors`.

use std::collections::HashSet;

use crate::domain::mapgen::landsea::{is_land_terrain, key_qr};
use crate::domain::mapgen::prims::{
    hex_distance_axial, hex_key, js_to_int32, mulberry32_step, mulberry32_unit,
};
use crate::domain::mapgen::terrain_class::HexRecord;

/// Web `StartPosition` (:12687): pojedyncza pozycja startowa na ladzie.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct StartPosition {
    pub q: i64,
    pub r: i64,
}

/// Web `opts` z `computeStartPositions` (:12708); `None` = `undefined` (domyslne przez `??`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub struct StartOpts {
    /// Domyslnie 5.
    pub min_count: Option<i64>,
    /// Domyslnie 5.
    pub min_dist: Option<i64>,
    /// Domyslnie 2.
    pub abs_min_dist: Option<i64>,
}

/// Web `computeStartPositions(hexes, seed, opts)` (:12705-:12771): >= `min_count` pozycji na ladzie
/// (`isLandTerrain`), parami oddalonych o co najmniej `min_dist` (rozluzniane do `abs_min_dist`),
/// deterministycznie dla danego ziarna. Wynik posortowany wg `q`, potem `r`.
pub fn compute_start_positions(
    hexes: &HexRecord,
    seed: f64,
    opts: StartOpts,
) -> Vec<StartPosition> {
    compute_start_positions_counted(hexes, seed, opts).0
}

/// To samo co [`compute_start_positions`] (nie ma odpowiednika w webie), ale zwraca tez liczbe
/// wywolan `rand()` strumienia tasowania - do testow zgodnosci z webem.
pub fn compute_start_positions_counted(
    hexes: &HexRecord,
    seed: f64,
    opts: StartOpts,
) -> (Vec<StartPosition>, u64) {
    let min_count = opts.min_count.unwrap_or(5);
    let min_dist = opts.min_dist.unwrap_or(5);
    let abs_min_dist = opts.abs_min_dist.unwrap_or(2);

    // 1. Ladowe heksy w deterministycznej kolejnosci (klucze sortowane liczbowo, sort stabilny jak w JS).
    let mut keys: Vec<(&String, (i64, i64))> = hexes
        .keys()
        .map(|k| (k, key_qr(k).unwrap_or((0, 0))))
        .collect();
    keys.sort_by_key(|a| a.1);
    let mut land: Vec<StartPosition> = Vec::new();
    for (key, _) in &keys {
        if let Some(hex) = hexes.get(key) {
            if is_land_terrain(hex.terrain) {
                land.push(StartPosition { q: hex.q, r: hex.r });
            }
        }
    }
    if land.is_empty() {
        return (Vec::new(), 0);
    }

    // 2. Seedowane tasowanie (oddzielny strumien losowy).
    let mut state = (js_to_int32(seed) ^ (0x85eb_ca6b_u32 as i32)) as u32;
    let mut calls = 0_u64;
    let mut rand = || {
        calls += 1;
        let (next, out) = mulberry32_step(state);
        state = next;
        mulberry32_unit(out)
    };
    let mut shuffled = land.clone();
    let mut i = shuffled.len();
    while i > 1 {
        i -= 1;
        let j = (rand() * (i + 1) as f64).floor() as usize;
        shuffled.swap(i, j);
    }

    // 3/4. Zachlanny dobor z luzowaniem minDist az do minCount.
    let greedy_pick = |dist: i64| -> Vec<StartPosition> {
        let mut picked: Vec<StartPosition> = Vec::new();
        for c in &shuffled {
            let too_close = picked
                .iter()
                .any(|p| (hex_distance_axial(c.q, c.r, p.q, p.r) as i64) < dist);
            if !too_close {
                picked.push(*c);
            }
        }
        picked
    };

    let mut result: Vec<StartPosition> = Vec::new();
    let mut d = min_dist;
    while d >= abs_min_dist {
        result = greedy_pick(d);
        if result.len() as i64 >= min_count {
            break;
        }
        d -= 1;
    }

    // Nawet przy absMinDist za malo: dolacz pozostale ladowe heksy (maksymalny mozliwy rozrzut).
    if (result.len() as i64) < min_count {
        let mut have: HashSet<String> = result.iter().map(|p| hex_key(p.q, p.r)).collect();
        for c in &shuffled {
            if result.len() as i64 >= min_count {
                break;
            }
            let k = hex_key(c.q, c.r);
            if !have.contains(&k) {
                result.push(*c);
                have.insert(k);
            }
        }
    }

    // Stabilna kolejnosc wyjscia: sortuj wg q,r.
    result.sort_by_key(|a| (a.q, a.r));
    (result, calls)
}
