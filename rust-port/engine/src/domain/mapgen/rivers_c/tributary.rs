//! P6.M07C-B: finalizacja doplywu, junction, wzrost sredniego doplywu od main.
//! Port 1:1 z pinu `07d2fbd72` (`gra/src/map/gen-helpers.ts`), numery linii wg pinu.
//! Zbiory `mainKeys` to `HashSet<RiverCoord>` (konwencja A), zbiory `blockRiverKeys` /
//! `networkKeys` przekazywane do `riverGrowStepPassesSep` to `HashSet<String>` (klucze `"q,r"`).
//! Wektory: `tests/p6_m07c_vectors/web-rivers-c-b.json` (generator `gen_c_b_vectors.mjs`).

use std::collections::{HashMap, HashSet};

use crate::domain::map_generator::Terrain;
use crate::domain::mapgen::landsea::key_qr;
use crate::domain::mapgen::prims::{hex_key, HEX_DIRECTIONS};
use crate::domain::mapgen::relief::ContinentCenterSquare;
use crate::domain::mapgen::rivers_a::grow::{
    is_river_window_turn_allowed, nearest_river_hex_distance, river_grow_step_passes_sep,
    RiverHexSpatialIndex, RIVER_TURN_WINDOW_HEX, RIVER_TURN_WINDOW_MAX_SUM,
};
use crate::domain::mapgen::rivers_a::walk::estimate_land_centroid_from_seed;
use crate::domain::mapgen::rivers_a::{
    can_river_flow_through, hex_axial_distance, is_relief_terrain, is_river_land_terrain,
    path_ends_at_sea, repair_river_path_adjacency, river_step_dir, same_river_dir,
    score_river_step_toward_land_center, RiverCoord,
};
use crate::domain::mapgen::rivers_b::extend::extend_river_to_minimum_length;
use crate::domain::mapgen::rivers_b::turn::river_path_violates_turn_window;
use crate::domain::mapgen::rivers_c::path::{
    append_junction_downstream_hex, tributary_touches_ocean_reachable, trim_river_path_rings,
};
use crate::domain::mapgen::rivers_c::wrap::{
    is_hex_wrap_triplet, trim_medium_branch_hex_wrap, trim_medium_join_hex_wrap,
};
use crate::domain::mapgen::rivers_d::{build_ocean_reachable_river_hex_keys, RiverPathKind};
use crate::domain::mapgen::terrain_class::HexRecord;

/// Zbior kluczy `"q,r"` -> zbior wspolrzednych (bijekcja dla liczb calkowitych).
pub fn coords_from_keys(keys: &HashSet<String>) -> HashSet<RiverCoord> {
    keys.iter()
        .filter_map(|k| key_qr(k))
        .map(|(q, r)| RiverCoord::new(q, r))
        .collect()
}

/// Web `networkDownstreamNeighbor(hexes, junction, approach, riverPaths?)` (:8249-8294): sasiad
/// heksa-junction lezacy w sieci rzecznej (po oznakowanej krawedzi), rozny od heksa dojscia.
/// Preferuje sasiada lezacego na juz oznakowanej sciezce sieci.
pub fn network_downstream_neighbor(
    hexes: &HexRecord,
    junction: RiverCoord,
    approach: Option<RiverCoord>,
    river_paths: Option<&[Vec<RiverCoord>]>,
) -> Option<RiverCoord> {
    let jh = hexes.get(&hex_key(junction.q, junction.r))?;
    let edges = &jh.river_edges;
    if edges.is_empty() {
        return None;
    }
    let mut candidates: Vec<RiverCoord> = Vec::new();
    for &edge_idx in edges {
        let Some(&(dq, dr)) = HEX_DIRECTIONS.get(edge_idx as usize) else {
            continue;
        };
        let nq = junction.q + i64::from(dq);
        let nr = junction.r + i64::from(dr);
        if let Some(a) = approach {
            if nq == a.q && nr == a.r {
                continue;
            }
        }
        if let Some(nh) = hexes.get(&hex_key(nq, nr)) {
            if nh.river_present && nh.terrain != Terrain::Sea {
                candidates.push(RiverCoord::new(nq, nr));
            }
        }
    }
    if candidates.is_empty() {
        return None;
    }
    if let Some(paths) = river_paths {
        for path in paths {
            if path.len() < 2 {
                continue;
            }
            for i in 0..path.len() - 1 {
                let a = path[i];
                let b = path[i + 1];
                if a == junction {
                    if let Some(hit) = candidates.iter().find(|c| **c == b) {
                        return Some(*hit);
                    }
                }
                if b == junction {
                    if let Some(hit) = candidates.iter().find(|c| **c == a) {
                        return Some(*hit);
                    }
                }
            }
        }
    }
    Some(candidates[0])
}

/// Web `finalizeTributaryPath(hexes, path, riverPaths, riverKinds, width, height, oceanConnected)`
/// (:7580-7604): przycina pierscienie (Z3), domyka junction (I2) i odrzuca doplyw bez ujscia do
/// sieci lub morza. `None` = web `null`.
pub fn finalize_tributary_path(
    hexes: &HexRecord,
    path: &[RiverCoord],
    river_paths: &[Vec<RiverCoord>],
    river_kinds: &[RiverPathKind],
    width: i64,
    height: i64,
    ocean_connected: &HashSet<String>,
) -> Option<Vec<RiverCoord>> {
    let mut out = trim_river_path_rings(hexes, path);
    if out.len() < 3 {
        return None;
    }
    if out.len() >= 2 {
        let junction = out[out.len() - 1];
        let approach = out[out.len() - 2];
        let down = network_downstream_neighbor(hexes, junction, Some(approach), Some(river_paths));
        out = append_junction_downstream_hex(&out, down);
    }
    if path_ends_at_sea(hexes, &out, Some((width, height)), Some(ocean_connected)) {
        return Some(out);
    }
    let reached = build_ocean_reachable_river_hex_keys(
        hexes,
        river_paths,
        river_kinds,
        width,
        height,
        Some(ocean_connected),
    );
    if !tributary_touches_ocean_reachable(&out, &reached) {
        return None;
    }
    Some(out)
}

/// Web `mediumPathEndHasRiverJunction(end, pathIndex, hexToPaths, hexes)` (:7789-7804): czy heks
/// konca sredniej ma wspolna krawedz rzeki z heksem nalezacym do INNEJ sciezki.
pub fn medium_path_end_has_river_junction(
    end: RiverCoord,
    path_index: usize,
    hex_to_paths: &HashMap<String, HashSet<usize>>,
    hexes: &HexRecord,
) -> bool {
    let Some(eh) = hexes.get(&hex_key(end.q, end.r)) else {
        return false;
    };
    for &edge_idx in &eh.river_edges {
        let Some(&(dq, dr)) = HEX_DIRECTIONS.get(edge_idx as usize) else {
            continue;
        };
        let k = hex_key(end.q + i64::from(dq), end.r + i64::from(dr));
        if let Some(owners) = hex_to_paths.get(&k) {
            if owners.iter().any(|&x| x != path_index) {
                return true;
            }
        }
    }
    false
}

/// Web `mediumEndsOrphanOnFlatLand(hexes, end, pathIndex, hexToPaths, otherRiverKeys, minPathSep)`
/// (:7806-7843): koniec doplywu na plaskim ladzie bez junction z inna rzeka (FALA 181).
pub fn medium_ends_orphan_on_flat_land(
    hexes: &HexRecord,
    end: RiverCoord,
    path_index: usize,
    hex_to_paths: &HashMap<String, HashSet<usize>>,
    other_river_keys: &HashSet<String>,
    min_path_sep: i64,
) -> bool {
    let end_key = hex_key(end.q, end.r);
    let Some(h) = hexes.get(&end_key) else {
        return true;
    };
    if !is_river_land_terrain(h.terrain) {
        return true;
    }
    if is_relief_terrain(h.terrain) {
        return false;
    }
    if other_river_keys.contains(&end_key) {
        return false;
    }
    if medium_path_end_has_river_junction(end, path_index, hex_to_paths, hexes) {
        return false;
    }
    let dist = nearest_river_hex_distance(end.q, end.r, other_river_keys, None);
    // FALA 173 soft sep: stop na plaskim przy ~minPathSep od sieci jest OK.
    let sep = min_path_sep as f64;
    if dist >= sep && dist <= sep + 1.0 {
        return false;
    }
    true
}

/// Web `MediumTributaryGrowOpts` (:7824-7843).
pub struct MediumTributaryGrowOpts<'a> {
    pub hexes: &'a HexRecord,
    pub path: &'a [RiverCoord],
    pub cur: RiverCoord,
    pub start_key: &'a str,
    pub preferred_dir: (i64, i64),
    pub block_river_keys: &'a HashSet<String>,
    /// FALA 190: sep bez heksow rodzica main.
    pub sep_block_keys: &'a HashSet<String>,
    pub sep_index: Option<&'a RiverHexSpatialIndex>,
    pub min_path_sep: i64,
    pub main_keys: &'a HashSet<RiverCoord>,
    pub min_net_len: usize,
    pub land_centroid: Option<(f64, f64)>,
    pub land_center_square: Option<&'a ContinentCenterSquare>,
}

/// Kandydat kroku wzrostu sredniego doplywu (web `{ q, r, score, junction }`).
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct MediumGrowCandidate {
    pub q: i64,
    pub r: i64,
    pub score: f64,
    pub junction: bool,
}

/// Web `collectMediumTributaryGrowCandidates(o)` (:7845-7915). `rand` wolane raz na kandydata,
/// ktory przechodzi wszystkie filtry (kolejnosc `HEX_DIRECTIONS`), jak web.
pub fn collect_medium_tributary_grow_candidates(
    o: &MediumTributaryGrowOpts<'_>,
    rand: &mut dyn FnMut() -> f64,
) -> Vec<MediumGrowCandidate> {
    let mut out: Vec<MediumGrowCandidate> = Vec::new();
    let in_dir: Option<(i64, i64)> = if o.path.len() >= 2 {
        Some(river_step_dir(o.path[o.path.len() - 2], o.cur))
    } else {
        None
    };

    for (dq, dr) in HEX_DIRECTIONS {
        let (dq, dr) = (i64::from(dq), i64::from(dr));
        let nq = o.cur.q + dq;
        let nr = o.cur.r + dr;
        let nk = hex_key(nq, nr);
        if !is_river_window_turn_allowed(o.path, nq, nr) {
            continue;
        }

        let on_river = o.block_river_keys.contains(&nk);
        let is_junction = on_river && nk != o.start_key && o.path.len() >= 2;
        if on_river && !is_junction {
            continue;
        }

        let net_so_far = medium_tributary_net_hex_count(o.path, o.main_keys);
        // FALA 183: junction dopiero po sensownym odcinku w glab.
        if is_junction && net_so_far < o.min_net_len {
            continue;
        }

        let nh = o.hexes.get(&nk);
        if !is_junction && !can_river_flow_through(nh, &nk, o.start_key, true, None, false) {
            continue;
        }
        // FALA 192: pierwszy krok od main moze byc Wybrzeze; dalej - tylko suchy lad.
        if !is_junction
            && net_so_far < o.min_net_len
            && nh.map(|h| h.terrain) == Some(Terrain::ShallowSea)
            && o.path.len() > 1
        {
            continue;
        }
        if !is_junction {
            // FALA 192: luzniejszy sep przy starcie - effectiveSep=1, nie 2.
            let effective_sep = if net_so_far < o.min_net_len {
                1
            } else {
                o.min_path_sep
            };
            let sep_keys = if net_so_far < o.min_net_len {
                o.sep_block_keys
            } else {
                o.block_river_keys
            };
            if o.path.len() > 1
                && !river_grow_step_passes_sep(nq, nr, Some(sep_keys), effective_sep, o.sep_index)
            {
                continue;
            }
            if o.path.len() <= 1 && o.block_river_keys.contains(&nk) && nk != o.start_key {
                continue;
            }
        }

        let inland_steps = net_so_far;
        let mut score: f64 = 0.0;
        if let Some(d) = in_dir {
            if same_river_dir(d, (dq, dr)) {
                score += if inland_steps <= 2 { 30.0 } else { 16.0 };
            }
        }
        // Preferred (bok L/R): silny na 1. kroku; potem centrum prowadzi.
        if dq == o.preferred_dir.0 && dr == o.preferred_dir.1 {
            score += if inland_steps == 0 {
                48.0
            } else if inland_steps <= 1 {
                16.0
            } else {
                3.0
            };
        }
        let center_bias = score_river_step_toward_land_center(
            o.cur.q,
            o.cur.r,
            nq,
            nr,
            o.land_center_square,
            o.land_centroid,
        ) as f64;
        score += if inland_steps <= 1 {
            center_bias * 3.2
        } else {
            center_bias * 5.0
        };
        if center_bias < 0.0 && inland_steps > 1 {
            score -= 28.0;
        }
        if nh.map(|h| h.terrain) == Some(Terrain::ShallowSea) && inland_steps > 0 {
            score -= 90.0;
        }
        score += rand() * if inland_steps <= 1 { 0.25 } else { 0.12 };
        if is_junction {
            score += 55.0;
            if o.main_keys.contains(&RiverCoord::new(nq, nr)) {
                score += 45.0;
            }
            if o.path.len() >= 2 {
                let prev = o.path[o.path.len() - 2];
                // Zawijanie prev->cur->junction gdy prev sasiaduje z junction = odrzuc.
                if is_hex_wrap_triplet(prev, o.cur, RiverCoord::new(nq, nr)) {
                    score -= 120.0;
                } else if hex_axial_distance(prev.q, prev.r, nq, nr) == 1 {
                    score += 30.0;
                }
            }
        }
        out.push(MediumGrowCandidate {
            q: nq,
            r: nr,
            score,
            junction: is_junction,
        });
    }
    out
}

/// Web `growMediumTributaryFromMain(...)` (:7917-7980, eksportowana): FALA 181 - doplyw sredni
/// od heksa main prostopadle do nurtu, max dystans az przeszkoda/sep/junction.
#[allow(clippy::too_many_arguments)]
pub fn grow_medium_tributary_from_main(
    hexes: &HexRecord,
    spawn_q: i64,
    spawn_r: i64,
    perp_dir: (i64, i64),
    max_len: usize,
    block_river_keys: &HashSet<String>,
    min_path_sep: i64,
    rand: &mut dyn FnMut() -> f64,
    main_keys: &HashSet<RiverCoord>,
    sea_dist: Option<&HashMap<String, i64>>,
    min_net_len: usize,
    land_center_square: Option<&ContinentCenterSquare>,
    parent_main_keys: Option<&HashSet<RiverCoord>>,
    sep_index: Option<&RiverHexSpatialIndex>,
) -> Vec<RiverCoord> {
    let start_key = hex_key(spawn_q, spawn_r);
    let mut path: Vec<RiverCoord> = vec![RiverCoord::new(spawn_q, spawn_r)];
    let mut visited: HashSet<String> = HashSet::from([start_key.clone()]);
    let land_centroid = match land_center_square {
        Some(sq) => Some(sq.centroid),
        None => estimate_land_centroid_from_seed(hexes, spawn_q, spawn_r, false, 4000),
    };
    let parent = parent_main_keys.unwrap_or(main_keys);
    let mut sep_block_keys: HashSet<String> = HashSet::new();
    for k in block_river_keys {
        let in_parent = key_qr(k)
            .map(|(q, r)| parent.contains(&RiverCoord::new(q, r)))
            .unwrap_or(false);
        if !in_parent {
            sep_block_keys.insert(k.clone());
        }
    }

    while path.len() < max_len {
        let cur = path[path.len() - 1];
        let mut candidates = {
            let opts = MediumTributaryGrowOpts {
                hexes,
                path: &path,
                cur,
                start_key: &start_key,
                preferred_dir: perp_dir,
                block_river_keys,
                sep_block_keys: &sep_block_keys,
                sep_index,
                min_path_sep,
                main_keys,
                min_net_len,
                land_centroid,
                land_center_square,
            };
            collect_medium_tributary_grow_candidates(&opts, rand)
        };
        candidates.retain(|c| !visited.contains(&hex_key(c.q, c.r)));
        if candidates.is_empty() {
            break;
        }

        let net_now = medium_tributary_net_hex_count(&path, main_keys);
        let junction_ready: Vec<MediumGrowCandidate> = candidates
            .iter()
            .copied()
            .filter(|c| c.junction && net_now >= min_net_len)
            .collect();
        let mut pool = if junction_ready.is_empty() {
            candidates
        } else {
            junction_ready
        };
        // Web `pool.sort((a, b) => b.score - a.score)`: stabilne, malejaco.
        pool.sort_by(|a, b| {
            b.score
                .partial_cmp(&a.score)
                .unwrap_or(std::cmp::Ordering::Equal)
        });
        let pick = pool[0];
        path.push(RiverCoord::new(pick.q, pick.r));
        visited.insert(hex_key(pick.q, pick.r));
        if pick.junction && net_now >= min_net_len {
            break;
        }
    }

    let block_coords = coords_from_keys(block_river_keys);
    let mut out = trim_medium_branch_hex_wrap(&path, main_keys);
    out = trim_medium_join_hex_wrap(&out, main_keys, &block_coords);

    if let Some(sd) = sea_dist {
        if out.len() >= 3 && medium_tributary_net_hex_count(&out, main_keys) < min_net_len {
            let target_len = max_len.min(out.len() + min_net_len);
            let extended =
                extend_river_to_minimum_length(&out, hexes, sd, rand, target_len, max_len);
            let extended = repair_river_path_adjacency(&extended, hexes, &start_key);
            if !river_path_violates_turn_window(
                &extended,
                RIVER_TURN_WINDOW_HEX,
                RIVER_TURN_WINDOW_MAX_SUM,
            ) {
                out = extended;
            }
        }
    }
    out = trim_medium_branch_hex_wrap(&out, main_keys);
    out = trim_medium_join_hex_wrap(&out, main_keys, &block_coords);
    out
}

/// Web `mediumPathStartsOnMain(path, mainKeys)` (:7982-7987).
pub fn medium_path_starts_on_main(path: &[RiverCoord], main_keys: &HashSet<RiverCoord>) -> bool {
    match path.first() {
        Some(p0) => main_keys.contains(p0),
        None => false,
    }
}

/// Web `mediumTributaryNetHexCount(path, mainKeys)` (:7989-7997): liczba heksow poza main.
pub fn medium_tributary_net_hex_count(
    path: &[RiverCoord],
    main_keys: &HashSet<RiverCoord>,
) -> usize {
    path.iter().filter(|p| !main_keys.contains(p)).count()
}
