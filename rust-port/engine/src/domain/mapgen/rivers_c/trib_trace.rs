//! P6.M07C-B: czyszczenie znacznikow rzek, A* do celu, zrodlo i slad doplywu, dolaczanie
//! doplywow do main. Port 1:1 z pinu `07d2fbd72` (`gra/src/map/gen-helpers.ts`), numery wg pinu.
//! Wektory: `tests/p6_m07c_vectors/web-rivers-c-b.json` (generator `gen_c_b_vectors.mjs`).

use std::collections::{HashMap, HashSet};

use crate::domain::map_generator::Terrain;
use crate::domain::mapgen::landsea::key_qr;
use crate::domain::mapgen::prims::{hex_key, HEX_DIRECTIONS};
use crate::domain::mapgen::rivers_a::walk::{is_relief_river_source, reconstruct_river_path};
use crate::domain::mapgen::rivers_a::{
    can_river_flow_through, hex_axial_distance, repair_river_path_adjacency, RiverCoord,
};
use crate::domain::mapgen::rivers_b::extend::{
    extend_river_to_minimum_length, inject_river_meanders,
};
use crate::domain::mapgen::rivers_c::path::mark_river_path;
use crate::domain::mapgen::rivers_c::tributary::finalize_tributary_path;
use crate::domain::mapgen::rivers_d::RiverPathKind;
use crate::domain::mapgen::terrain_class::HexRecord;

/// JS `Math.round` (polowki w gore).
fn js_round(x: f64) -> f64 {
    (x + 0.5).floor()
}

/// Web `stripRiverMarksFromOpenSea(hexes)` (:8296-8305): usuwa oznaczenia rzeki z otwartego
/// oceanu (bezpiecznik po generacji); zwraca liczbe wyczyszczonych heksow.
pub fn strip_river_marks_from_open_sea(hexes: &mut HexRecord) -> usize {
    let mut n = 0;
    for (_, hex) in hexes.iter_mut() {
        if hex.terrain != Terrain::Sea || !hex.river_present {
            continue;
        }
        hex.river_present = false;
        hex.river_edges.clear();
        n += 1;
    }
    n
}

/// Web `clearRiverMarks(hexes)` (:8307-8313): czysci wszystkie krawedzie rzeki (heksy z `obecna`).
pub fn clear_river_marks(hexes: &mut HexRecord) {
    for (_, hex) in hexes.iter_mut() {
        if hex.river_present {
            hex.river_present = false;
            hex.river_edges.clear();
        }
    }
}

/// Web `tributaryCountForLength(pathLen, areaScale = 1)` (:8317-8321).
pub fn tributary_count_for_length(path_len: usize, area_scale: f64) -> i64 {
    if path_len < 8 {
        return 0;
    }
    if path_len < 22 {
        return js_round(6.0 * area_scale).max(2.0) as i64;
    }
    ((path_len as f64 / 8.0 * 3.0 * area_scale).floor()).min(12.0) as i64
}

/// Web `isTooCloseToRiverSource(sq, sr, usedSources, minSep)` (:10003-10014; zakres M07E, tu
/// jako bezposredni pomocnik `addTributariesForMainRiver`).
pub fn is_too_close_to_river_source(
    sq: i64,
    sr: i64,
    used_sources: &HashSet<String>,
    min_sep: f64,
) -> bool {
    if min_sep <= 0.0 {
        return false;
    }
    for sk in used_sources {
        if let Some((q, r)) = key_qr(sk) {
            if (hex_axial_distance(q, r, sq, sr) as f64) < min_sep {
                return true;
            }
        }
    }
    false
}

/// Web `aStarRiverToTarget(hexes, sq, sr, tq, tr, maxLen, sourceKey, allowReliefTraversal)`
/// (:8324-8378): A* do konkretnego heksa (doplyw -> glowna rzeka). Brak trasy = `[]`.
/// Zbior `open` jak JS `Set`: kolejnosc wstawiania decyduje o remisach `f` (pierwszy minimalny).
#[allow(clippy::too_many_arguments)]
pub fn a_star_river_to_target(
    hexes: &HexRecord,
    sq: i64,
    sr: i64,
    tq: i64,
    tr: i64,
    max_len: usize,
    source_key: &str,
    allow_relief_traversal: bool,
) -> Vec<RiverCoord> {
    let start_k = hex_key(sq, sr);
    let target_k = hex_key(tq, tr);
    if start_k == target_k {
        return vec![RiverCoord::new(sq, sr)];
    }
    let max_len = max_len as i64;

    let h0 = hex_axial_distance(sq, sr, tq, tr);
    let mut g_score: HashMap<String, i64> = HashMap::from([(start_k.clone(), 0)]);
    let mut came_from: HashMap<String, String> = HashMap::new();
    let mut open: Vec<String> = vec![start_k.clone()];
    let mut f_score: HashMap<String, i64> = HashMap::from([(start_k.clone(), h0)]);

    while !open.is_empty() {
        let mut current_idx = usize::MAX;
        let mut best_f = i64::MAX;
        for (i, k) in open.iter().enumerate() {
            let f = f_score.get(k).copied().unwrap_or(i64::MAX);
            if f < best_f {
                best_f = f;
                current_idx = i;
            }
        }
        if current_idx == usize::MAX {
            break;
        }
        let current = open[current_idx].clone();
        if current == target_k {
            return reconstruct_river_path(&came_from, &current);
        }

        open.remove(current_idx);
        let cur_g = g_score[&current];
        if cur_g >= max_len {
            continue;
        }

        let Some((q, r)) = key_qr(&current) else {
            continue;
        };
        for (dq, dr) in HEX_DIRECTIONS {
            let (nq, nr) = (q + i64::from(dq), r + i64::from(dr));
            let nk = hex_key(nq, nr);
            // blockExisting: nie przecinaj ZADNEJ innej, juz ulozonej rzeki po drodze - jedyny
            // dozwolony (juz-oznakowany) heks to sam cel `targetK` (zamierzona konfluencja).
            if !can_river_flow_through(
                hexes.get(&nk),
                &nk,
                source_key,
                true,
                Some(&target_k),
                allow_relief_traversal,
            ) {
                continue;
            }
            let tg = cur_g + 1;
            if tg > max_len {
                continue;
            }
            if tg >= g_score.get(&nk).copied().unwrap_or(i64::MAX) {
                continue;
            }
            came_from.insert(nk.clone(), current.clone());
            g_score.insert(nk.clone(), tg);
            f_score.insert(nk.clone(), tg + hex_axial_distance(nq, nr, tq, tr));
            if !open.contains(&nk) {
                open.push(nk);
            }
        }
    }
    Vec::new()
}

/// Web `findTributarySource(hexes, junction, mainPathKeys, usedSources, rand, searchMin = 3,
/// searchMax = 8)` (:8380-8406): zrodlo doplywu (heks reliefu) w pierscieniu wokol junction.
/// `rand()` wolane raz na kazdego kandydata (petla `dq` zewnetrzna, `dr` wewnetrzna).
pub fn find_tributary_source(
    hexes: &HexRecord,
    junction: RiverCoord,
    main_path_keys: &HashSet<String>,
    used_sources: &HashSet<String>,
    rand: &mut dyn FnMut() -> f64,
    search_min: i64,
    search_max: i64,
) -> Option<(i64, i64)> {
    let mut candidates: Vec<(i64, i64, f64)> = Vec::new();
    for dq in -search_max..=search_max {
        for dr in -search_max..=search_max {
            let dist = hex_axial_distance(junction.q, junction.r, junction.q + dq, junction.r + dr);
            if dist < search_min || dist > search_max {
                continue;
            }
            let q = junction.q + dq;
            let r = junction.r + dr;
            let k = hex_key(q, r);
            if main_path_keys.contains(&k) || used_sources.contains(&k) {
                continue;
            }
            let Some(hex) = hexes.get(&k) else {
                continue;
            };
            if !is_relief_river_source(hex.terrain) {
                continue;
            }
            candidates.push((q, r, dist as f64 * 0.4 + rand() * 2.0));
        }
    }
    if candidates.is_empty() {
        return None;
    }
    // Web `candidates.sort((a, b) => a.score - b.score)`: stabilne, rosnaco.
    candidates.sort_by(|a, b| a.2.partial_cmp(&b.2).unwrap_or(std::cmp::Ordering::Equal));
    Some((candidates[0].0, candidates[0].1))
}

/// Web `traceTributary(hexes, sq, sr, tq, tr, maxLen, seaDist, rand, minLen = 3)` (:8408-8428).
#[allow(clippy::too_many_arguments)]
pub fn trace_tributary(
    hexes: &HexRecord,
    sq: i64,
    sr: i64,
    tq: i64,
    tr: i64,
    max_len: usize,
    sea_dist: &HashMap<String, i64>,
    rand: &mut dyn FnMut() -> f64,
    min_len: usize,
) -> Vec<RiverCoord> {
    let src_key = hex_key(sq, sr);
    let mut path = a_star_river_to_target(hexes, sq, sr, tq, tr, max_len, &src_key, false);
    if path.len() < 3 {
        return Vec::new();
    }
    path = extend_river_to_minimum_length(&path, hexes, sea_dist, rand, min_len, max_len);
    let max_meander = (max_len as i64 - path.len() as i64).clamp(2, 10);
    path = inject_river_meanders(&path, hexes, sea_dist, rand, max_meander);
    path = repair_river_path_adjacency(&path, hexes, &src_key);
    if path.len() > max_len {
        path.truncate(max_len);
    }
    path
}

/// Web `addTributariesForMainRiver(hexes, mainPath, seaDist, rand, maxLen, riverPaths,
/// riverKinds, usedSources, minSourceSep, width, height, oceanConnected, areaScale = 1,
/// reliefSearchMin = 3, reliefSearchMax = 8)` (:8430-8484): dekoracyjne doplywy dlugich rzek.
#[allow(clippy::too_many_arguments)]
pub fn add_tributaries_for_main_river(
    hexes: &mut HexRecord,
    main_path: &[RiverCoord],
    sea_dist: &HashMap<String, i64>,
    rand: &mut dyn FnMut() -> f64,
    max_len: usize,
    river_paths: &mut Vec<Vec<RiverCoord>>,
    river_kinds: &mut Vec<RiverPathKind>,
    used_sources: &mut HashSet<String>,
    min_source_sep: f64,
    width: i64,
    height: i64,
    ocean_connected: &HashSet<String>,
    area_scale: f64,
    relief_search_min: i64,
    relief_search_max: i64,
) {
    let n = tributary_count_for_length(main_path.len(), area_scale);
    if n <= 0 {
        return;
    }

    let main_keys: HashSet<String> = main_path.iter().map(|p| hex_key(p.q, p.r)).collect();
    let len = main_path.len() as f64;
    let j_start = ((len * 0.18).floor()).max(1.0) as i64;
    let j_end = (main_path.len() as i64 - 2).min((len * 0.82).floor() as i64);
    let span = j_end - j_start;
    if span < 2 {
        return;
    }

    for ti in 0..n {
        let j_idx = j_start + (((ti as f64 + 0.5) / n as f64) * span as f64).floor() as i64;
        let Some(junction) = usize::try_from(j_idx).ok().and_then(|i| main_path.get(i)) else {
            continue;
        };
        let junction = *junction;

        let Some(src) = find_tributary_source(
            hexes,
            junction,
            &main_keys,
            used_sources,
            rand,
            relief_search_min,
            relief_search_max,
        ) else {
            continue;
        };
        if is_too_close_to_river_source(
            src.0,
            src.1,
            used_sources,
            ((min_source_sep * 0.5).floor()).max(2.0),
        ) {
            continue;
        }

        let src_key = hex_key(src.0, src.1);
        let trib_len = ((max_len as f64).min(((len * 0.4).floor()).max(5.0))) as usize;
        let path = trace_tributary(
            hexes, src.0, src.1, junction.q, junction.r, trib_len, sea_dist, rand, 3,
        );
        if path.len() < 3 {
            continue;
        }

        let Some(finalized) = finalize_tributary_path(
            hexes,
            &path,
            river_paths,
            river_kinds,
            width,
            height,
            ocean_connected,
        ) else {
            continue;
        };
        river_paths.push(finalized.clone());
        river_kinds.push(RiverPathKind::Tributary);
        used_sources.insert(src_key);
        mark_river_path(hexes, &finalized);
    }
}
