//! P6.M07E1-A: profil wydajnosci rzek (gen-helpers.ts, pin `07d2fbd72`, :10049-:10194):
//! `isPangeaSingleMass`, `RiverRoundProfile`, `RiverPerfCtx`, `buildRiverPerfCtx`, progi mas,
//! `riverRoundProfile`, limity rund/przebiegow, `riverAggressivePerf` oraz stale i progi Pangea.
//! Temat wlasciciel: R-RUSTPORT-P6-M07E1-RZEKI-E1-UZUPELNIENIA-Q1 (realizacja R-CLAUDE-MAPGEN-M07E1-A-20261221).
//!
//! Wszystkie funkcje czyste; liczby jak w webie (`Math.floor/ceil/round/sqrt` na f64).

use std::collections::HashSet;

use crate::domain::mapgen::params::river_map_area_scale;

/// JS `Math.round(x)` (polowka w kierunku `+inf`).
pub(crate) fn js_round(x: f64) -> f64 {
    if !x.is_finite() || x.fract() == 0.0 {
        return x;
    }
    let floor = x.floor();
    if x - floor >= 0.5 {
        floor + 1.0
    } else {
        floor
    }
}

/// Web `RiverRoundProfile` (:10053): `'normal' | 'large-map' | 'huge-mass' | 'pangea'`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum RiverRoundProfile {
    Normal,
    LargeMap,
    HugeMass,
    Pangea,
}

/// Web `RiverPerfCtx` (:10056): kontekst perf rzek.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct RiverPerfCtx {
    pub pangea_single_mass: bool,
    pub large_map_perf: bool,
    pub total_land_hexes: usize,
    pub max_mass_size: usize,
}

/// Web `HUGE_LAND_MASS_HEXES` (:10079): duzy kontynent na mapie Duzy.
pub const HUGE_LAND_MASS_HEXES: usize = 4800;
/// Web `LARGE_MAP_TOTAL_LAND_HEXES` (:10081): lacznie lad na mapie Duzy -> profil `huge-mass`.
pub const LARGE_MAP_TOTAL_LAND_HEXES: usize = 5000;
/// Web `LARGE_MAP_MASS_HEXES` (:10083): masa na mapie Duzy -> profil `large-map`.
pub const LARGE_MAP_MASS_HEXES: usize = 800;

/// Web `isPangeaSingleMass(masses)` (:10049): dokladnie jedna masa lądu.
pub fn is_pangea_single_mass(masses: &[Vec<String>]) -> bool {
    masses.len() == 1
}

/// Web `buildRiverPerfCtx(masses, areaScale)` (:10063).
pub fn build_river_perf_ctx(masses: &[Vec<String>], area_scale: f64) -> RiverPerfCtx {
    let mut total_land_hexes = 0usize;
    let mut max_mass_size = 0usize;
    for m in masses {
        total_land_hexes += m.len();
        if m.len() > max_mass_size {
            max_mass_size = m.len();
        }
    }
    RiverPerfCtx {
        pangea_single_mass: is_pangea_single_mass(masses),
        large_map_perf: area_scale >= 1.35,
        total_land_hexes,
        max_mass_size,
    }
}

/// Web `riverRoundProfile(massSize, perf)` (:10085). Galaz `massSize >= LARGE_MAP_MASS_HEXES` i
/// koncowa daja ten sam wynik `large-map` (jak w webie).
pub fn river_round_profile(mass_size: usize, perf: &RiverPerfCtx) -> RiverRoundProfile {
    if perf.pangea_single_mass {
        return RiverRoundProfile::Pangea;
    }
    if mass_size >= HUGE_LAND_MASS_HEXES {
        return RiverRoundProfile::HugeMass;
    }
    if perf.large_map_perf {
        if mass_size >= 2000 || perf.total_land_hexes >= LARGE_MAP_TOTAL_LAND_HEXES {
            return RiverRoundProfile::HugeMass;
        }
        return RiverRoundProfile::LargeMap;
    }
    RiverRoundProfile::Normal
}

/// Web `idleBreakLimit(profile, massSize)` (:10096).
pub fn idle_break_limit(profile: RiverRoundProfile, mass_size: usize) -> i64 {
    match profile {
        RiverRoundProfile::Pangea => 1,
        RiverRoundProfile::HugeMass => 2,
        RiverRoundProfile::LargeMap => 2,
        RiverRoundProfile::Normal => {
            if mass_size >= HUGE_LAND_MASS_HEXES {
                3
            } else {
                999
            }
        }
    }
}

fn sqrt_div(mass_size: usize, d: f64) -> i64 {
    (mass_size as f64 / d).sqrt().floor() as i64
}

/// Web `massRiverCoveragePasses(massSize, profile = 'normal')` (:10104). Koncowy `return` weba
/// (`max(2, min(4, ...))`) jest nieosiagalny - unia profili jest wyczerpana.
pub fn mass_river_coverage_passes(mass_size: usize, profile: RiverRoundProfile) -> i64 {
    match profile {
        RiverRoundProfile::Normal => 6.max(24.min(6 + sqrt_div(mass_size, 300.0))),
        RiverRoundProfile::LargeMap => 3.max(8.min(3 + sqrt_div(mass_size, 700.0))),
        RiverRoundProfile::HugeMass => 2.max(5.min(2 + sqrt_div(mass_size, 1200.0))),
        RiverRoundProfile::Pangea => 3.max(8.min(3 + sqrt_div(mass_size, 6000.0))),
    }
}

/// Web `riverProximityMaxRounds(massSize, profile = 'normal')` (:10120).
pub fn river_proximity_max_rounds(mass_size: usize, profile: RiverRoundProfile) -> i64 {
    let ms = mass_size as i64;
    match profile {
        RiverRoundProfile::Normal => {
            let base = 16.max(48.min(12 + ms.div_euclid(350)));
            52.min(base + 6)
        }
        RiverRoundProfile::LargeMap => {
            6.max(14.min(6 + (mass_size as f64 / 1200.0).floor() as i64))
        }
        RiverRoundProfile::HugeMass => {
            6.max(12.min(6 + (mass_size as f64 / 2000.0).floor() as i64))
        }
        RiverRoundProfile::Pangea => 3.max(6.min(3 + (mass_size as f64 / 4000.0).floor() as i64)),
    }
}

/// Web `effectiveTopUpPasses(basePasses, perf)` (:10132).
pub fn effective_top_up_passes(base_passes: i64, perf: &RiverPerfCtx) -> i64 {
    if perf.pangea_single_mass {
        return 3.max(base_passes.min(8));
    }
    if perf.large_map_perf {
        return 2.max(base_passes.min(6));
    }
    base_passes
}

/// Web `effectiveFeederPasses(basePasses, perf)` (:10141).
pub fn effective_feeder_passes(base_passes: i64, perf: &RiverPerfCtx) -> i64 {
    if perf.pangea_single_mass {
        return 2.min(base_passes);
    }
    if perf.large_map_perf {
        return 3.min(base_passes);
    }
    base_passes
}

/// Web `riverAggressivePerf(perf)` (:10151): Pangea lub mapa Duzy.
pub fn river_aggressive_perf(perf: &RiverPerfCtx) -> bool {
    perf.pangea_single_mass || perf.large_map_perf
}

/// Web `pangeaBootstrapRiverTarget(areaScale, landHexCount = 0)` (:10156).
pub fn pangea_bootstrap_river_target(area_scale: f64, land_hex_count: usize) -> i64 {
    let from_area = js_round(18.0 + area_scale * 18.0);
    let land_divisor = 450.0_f64.max(js_round(650.0 - area_scale * 40.0));
    let from_land = if land_hex_count > 0 {
        js_round(land_hex_count as f64 / land_divisor)
    } else {
        0.0
    };
    22.0_f64.max(from_area.max(from_land)) as i64
}

/// Web `pangeaMaxGridCellsToProcess(_massSet, _cellSize, _gridStride, _areaScale)` (:10165):
/// bez limitu (`Number.POSITIVE_INFINITY`).
pub fn pangea_max_grid_cells_to_process(
    _mass_set: &HashSet<String>,
    _cell_size: i64,
    _grid_stride: i64,
    _area_scale: f64,
) -> f64 {
    f64::INFINITY
}

/// Web `pangeaBootstrapMaxConsecutiveFails(areaScale)` (:10175).
pub fn pangea_bootstrap_max_consecutive_fails(area_scale: f64) -> i64 {
    10.0_f64.max(40.0_f64.min(js_round(10.0 + area_scale * 6.0))) as i64
}

/// Web `pangeaBootstrapMouthMinSep(width, height)` (:10180).
pub fn pangea_bootstrap_mouth_min_sep(width: i64, height: i64) -> i64 {
    let area_scale = river_map_area_scale(width, height);
    if area_scale >= 3.5 {
        return 5;
    }
    if area_scale >= 2.0 {
        return 6;
    }
    8
}

/// Web `pangeaCoastRiverGrowthCap(baseMaxLen, minDim)` (:10188).
pub fn pangea_coast_river_growth_cap(base_max_len: i64, min_dim: i64) -> i64 {
    let a = (min_dim as f64 * 0.62).floor();
    let b = (base_max_len as f64).max(js_round(base_max_len as f64 * 1.85));
    a.min(b) as i64
}
