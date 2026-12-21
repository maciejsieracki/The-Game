//! Wioski ze skarbami (P6.M13, czesc B). Temat wlasciciel: R-RUSTPORT-P6-M13-STARTY-WIOSKI-Q1
//! (realizacja czesci B: R-CLAUDE-MAPGEN-M13-B-20261221).
//! Zakres web (P6-25 §6): `gra/src/map/villages.ts` :1-214 (pin `07d2fbd72`):
//! `expectedStartCityCount` :40, `villageHutsPerCityMultiplier` :46, `targetVillageHutCount` :51,
//! `placeVillages` :143-214.
//!
//! ZALOZENIA:
//! - Liczby webu (`number`) sa tu `f64` tam, gdzie moga byc nieskonczone/NaN/ulamkowe i wynik zalezy
//!   od semantyki JS (`Math.max/floor/round`, porownania z NaN) - wektory pokrywaja te przypadki.
//! - `hexes` (web `Record<string, Hex>`) to lista [`VillageHex`] w kolejnosci wstawiania
//!   (`Object.keys`; klucze `"q,r"` nie sa indeksami tablicy, wiec kolejnosc = kolejnosc wstawiania).
//!   Z `Hex` czytane sa tylko `coords`, `terenBazowy` i `wlasciciel !== null` (tu `owned`).
//! - PRNG: lokalny LCG (Numerical Recipes), NIE mulberry32. Stan `u32`; `state * 1664525 +
//!   1013904223` w JS to `f64` < 2^53 (dokladne), wiec `wrapping` na `u32` daje ten sam wynik po `>>> 0`.
//!   `seed >>> 0` = `ToUint32` (przez `js_to_int32`). Liczba wywolan LCG = `n - 1` dla `n > 1`
//!   kandydatow (0 w przeciwnym razie) - zgodnosc potwierdzona wektorami `p6_m13_b_vectors`.

use crate::domain::map_generator::Terrain;
use crate::domain::mapgen::params::Difficulty;
use crate::domain::mapgen::prims::{hex_distance_axial, js_to_int32};

/// Web `VILLAGE_HUTS_PER_CITY` (:30-34): chat na miasto wg trudnosci (hard 1, normal 2, easy 3).
pub const fn village_huts_per_city(difficulty: Difficulty) -> f64 {
    match difficulty {
        Difficulty::Hard => 1.0,
        Difficulty::Normal => 2.0,
        Difficulty::Easy => 3.0,
    }
}

/// Web `VILLAGE_LAND_HEX_PER_VILLAGE` (:37, deprecated): stara formula `ladu / 140`.
pub const VILLAGE_LAND_HEX_PER_VILLAGE: f64 = 140.0;
/// Web `VILLAGE_MIN_DIST_FROM_CITY` (:63).
pub const VILLAGE_MIN_DIST_FROM_CITY: f64 = 3.0;
/// Web `VILLAGE_MIN_SPACING` (:69).
pub const VILLAGE_MIN_SPACING: f64 = 3.0;

/// JS `Math.max(a, b)`: NaN jest zaraźliwe (`f64::max` ignoruje NaN, wiec nie nadaje sie).
fn js_max(a: f64, b: f64) -> f64 {
    if a.is_nan() || b.is_nan() {
        f64::NAN
    } else {
        a.max(b)
    }
}

/// JS `Math.round` (zaokraglenie polowek w gore: `floor(x + 0.5)`; zachowuje NaN/Infinity).
fn js_round(x: f64) -> f64 {
    if !x.is_finite() || x.fract() == 0.0 {
        return x;
    }
    let f = x.floor();
    let r = if x - f >= 0.5 { f + 1.0 } else { f };
    if r == 0.0 && x < 0.0 {
        -0.0
    } else {
        r
    }
}

/// Web `expectedStartCityCount` (:40): `max(1, floor(typy)) * (1 + max(0, floor(panstwa)))`.
pub fn expected_start_city_count(civ_types_count: f64, city_states_count: f64) -> f64 {
    let types = js_max(1.0, civ_types_count.floor());
    let states = js_max(0.0, city_states_count.floor());
    types * (1.0 + states)
}

/// Web `villageHutsPerCityMultiplier` (:46); `None` = `undefined` (domyslnie `normal`).
pub fn village_huts_per_city_multiplier(difficulty: Option<Difficulty>) -> f64 {
    village_huts_per_city(difficulty.unwrap_or(Difficulty::Normal))
}

/// Web `targetVillageHutCount` (:51): `max(0, floor(miasta)) * mnoznik`; `None` = `normal`.
pub fn target_village_hut_count(city_count: f64, difficulty: Option<Difficulty>) -> f64 {
    let cities = js_max(0.0, city_count.floor());
    cities * village_huts_per_city_multiplier(difficulty)
}

/// Web `VillageSite` (:76): pozycja wioski wybrana przez `placeVillages`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub struct VillageSite {
    pub q: i64,
    pub r: i64,
}

/// Web `QRLike` (:82): miasto / pozycja startowa / oboz barbarzyncow (wykluczenia).
pub type QrLike = VillageSite;

/// Wycinek web `Hex` czytany przez `placeVillages` (`coords`, `terenBazowy`, `wlasciciel`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct VillageHex {
    pub q: i64,
    pub r: i64,
    pub terrain: Terrain,
    /// Web `wlasciciel !== null`.
    pub owned: bool,
}

/// Web `opts` z `placeVillages` (:149-157); `None` = pole nieobecne (`??` / `!= null`).
#[derive(Debug, Clone, Copy, PartialEq, Default)]
pub struct VillageOpts {
    /// Domyslnie 3 ([`VILLAGE_MIN_DIST_FROM_CITY`]).
    pub min_dist_from_city: Option<f64>,
    /// Domyslnie 3 ([`VILLAGE_MIN_SPACING`]).
    pub spacing: Option<f64>,
    /// Kanon: docelowa liczba chat (miasta x trudnosc).
    pub target_count: Option<f64>,
    /// Deprecated fallback gdy brak `target_count`; domyslnie 140.
    pub land_hex_per_village: Option<f64>,
}

/// Web `lcgNext` (:92): Numerical Recipes 32-bit LCG; zwraca `(nowy stan, stan / 2^32)`.
fn lcg_next(state: u32) -> (u32, f64) {
    let next = state.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
    (next, f64::from(next) / 4_294_967_296.0)
}

/// Web `isVillageExcludedTerrain` (:108): woda, gory, pustynia, polarny.
fn is_village_excluded_terrain(t: Terrain) -> bool {
    t.is_water() || matches!(t, Terrain::Mountains | Terrain::Desert | Terrain::Polar)
}

/// Web `placeVillages` (:143-214): pozycje NOWYCH wiosek (nie mutuje `hexes`). Wynik zalezy od
/// kolejnosci `hexes`, `cities`, `existing_camps` i od `seed`.
pub fn place_villages(
    hexes: &[VillageHex],
    cities: &[QrLike],
    existing_camps: &[QrLike],
    seed: f64,
    opts: VillageOpts,
) -> Vec<VillageSite> {
    place_villages_counted(hexes, cities, existing_camps, seed, opts).0
}

/// To samo co [`place_villages`] (bez odpowiednika w webie), ale zwraca tez liczbe wywolan LCG
/// (`lcgNext`) - do testow zgodnosci z webem.
pub fn place_villages_counted(
    hexes: &[VillageHex],
    cities: &[QrLike],
    existing_camps: &[QrLike],
    seed: f64,
    opts: VillageOpts,
) -> (Vec<VillageSite>, u64) {
    let min_dist_from_city = opts
        .min_dist_from_city
        .unwrap_or(VILLAGE_MIN_DIST_FROM_CITY);
    let spacing = opts.spacing.unwrap_or(VILLAGE_MIN_SPACING);
    let land_hex_per_village = opts
        .land_hex_per_village
        .unwrap_or(VILLAGE_LAND_HEX_PER_VILLAGE);

    // :161-175 kandydaci (kolejnosc wstawiania) i liczba heksow ladowych (nie-morze).
    let mut land_hex_count = 0_u64;
    let mut candidates: Vec<VillageSite> = Vec::new();
    for hex in hexes {
        if !hex.terrain.is_water() {
            land_hex_count += 1;
        }
        if hex.owned {
            continue;
        }
        if is_village_excluded_terrain(hex.terrain) {
            continue;
        }
        candidates.push(VillageSite { q: hex.q, r: hex.r });
    }

    // :177-180 docelowa liczba: kanon `targetCount` albo legacy `round(lad / 140)`.
    let target_count = match opts.target_count {
        Some(t) if t.is_finite() => js_max(0.0, t.floor()),
        _ => js_max(1.0, js_round(land_hex_count as f64 / land_hex_per_village)),
    };
    if candidates.is_empty() {
        return (Vec::new(), 0);
    }

    // :183-193 Fisher-Yates seedowany LCG (`seed >>> 0`).
    let mut lcg = js_to_int32(seed) as u32;
    let mut calls = 0_u64;
    let mut i = candidates.len();
    while i > 1 {
        i -= 1;
        let (next, rnd) = lcg_next(lcg);
        lcg = next;
        calls += 1;
        let j = (rnd * (i + 1) as f64).floor() as usize;
        candidates.swap(i, j);
    }

    // :195-213 zachlanny dobor.
    let mut placed: Vec<QrLike> = existing_camps.to_vec();
    let mut result: Vec<VillageSite> = Vec::new();
    for cand in candidates {
        if (result.len() as f64) >= target_count {
            break;
        }
        let too_close_to_city = cities
            .iter()
            .any(|c| (hex_distance_axial(cand.q, cand.r, c.q, c.r) as f64) < min_dist_from_city);
        if too_close_to_city {
            continue;
        }
        let too_close_to_other = placed
            .iter()
            .any(|p| (hex_distance_axial(cand.q, cand.r, p.q, p.r) as f64) < spacing);
        if too_close_to_other {
            continue;
        }
        placed.push(cand);
        result.push(cand);
    }
    (result, calls)
}
