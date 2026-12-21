//! P6.M07C-A: sync bonusu krawedzi, znakowanie sciezki, przycinanie pierscieni, finalizacja.
//! Port 1:1 z pinu `07d2fbd72` (`gra/src/map/gen-helpers.ts`), numery linii wg pinu.
//! Klucz heksa w webie to `"q,r"`; zbiory kluczy `mainKeys` to tu `HashSet<RiverCoord>`
//! (bijekcja dla liczb calkowitych, jak w `rivers_a::render_trim`).
//! Wektory: `tests/p6_m07c_vectors/web-rivers-c-a.json` (generator `gen_c_a_vectors.mjs`).

use std::collections::{HashMap, HashSet};

use crate::domain::map_generator::Terrain;
use crate::domain::mapgen::prims::{hex_key, HEX_DIRECTIONS};
use crate::domain::mapgen::rivers_a::grow::{
    neighbor_dir_index, RIVER_TURN_WINDOW_HEX, RIVER_TURN_WINDOW_MAX_SUM,
};
use crate::domain::mapgen::rivers_a::{
    hex_axial_distance, path_ends_at_sea, sanitize_river_path, RiverCoord, RIVER_MIN_MAIN_LEN,
};
use crate::domain::mapgen::rivers_b::edges::{
    can_receive_river_yield_mark, mark_river_edge_pair, mark_river_transit_edges_on_path,
};
use crate::domain::mapgen::rivers_b::turn::river_path_violates_turn_window;
use crate::domain::mapgen::rivers_b::window::sanitize_river_turn_window;
use crate::domain::mapgen::terrain_class::{parse_hex_key, HexRecord};

/// Web `syncRiverEdgeBonusHexes(hexes, maxPasses = 2)` (:7405-7417): dla kazdej oznakowanej
/// krawedzi woła `markRiverEdgePair`; do `max_passes` przebiegow (web: wczesny `return`, gdy
/// zadna krawedz nie jest oznakowana).
pub fn sync_river_edge_bonus_hexes(hexes: &mut HexRecord, max_passes: usize) {
    for _pass in 0..max_passes {
        let mut work: Vec<(i64, i64, i64)> = Vec::new();
        for (k, h) in hexes.iter() {
            if h.river_edges.is_empty() {
                continue;
            }
            let (q, r) = parse_hex_key(k);
            for &ei in &h.river_edges {
                work.push((q as i64, r as i64, i64::from(ei)));
            }
        }
        if work.is_empty() {
            return;
        }
        for (q, r, ei) in work {
            mark_river_edge_pair(hexes, q, r, ei);
        }
    }
}

/// Web domyslne `maxPasses = 2`.
pub fn sync_river_edge_bonus_hexes_default(hexes: &mut HexRecord) {
    sync_river_edge_bonus_hexes(hexes, 2);
}

/// Wspolna bramka wody z `markRiverPath` i `riverSegmentEdgeMarks` (:7425-7432 / :7451-7458):
/// zwraca `true`, gdy segment ma byc POMINIETY (oba morza albo morze bez plytkiego sasiada).
fn segment_skipped_by_sea(ta: Terrain, tb: Terrain) -> bool {
    if ta == Terrain::Sea && tb == Terrain::Sea {
        return true;
    }
    if ta == Terrain::Sea || tb == Terrain::Sea {
        let coastal = ta == Terrain::ShallowSea || tb == Terrain::ShallowSea;
        if !coastal {
            return true;
        }
    }
    false
}

/// Web `markRiverPath(hexes, path)` (:7419-7440): rzeka WYLACZNIE po krawedziach.
pub fn mark_river_path(hexes: &mut HexRecord, path: &[RiverCoord]) {
    if path.len() >= 2 {
        for i in 0..path.len() - 1 {
            let a = path[i];
            let b = path[i + 1];
            let (Some(ha), Some(hb)) = (
                hexes.get(&hex_key(a.q, a.r)).map(|h| h.terrain),
                hexes.get(&hex_key(b.q, b.r)).map(|h| h.terrain),
            ) else {
                continue;
            };
            if segment_skipped_by_sea(ha, hb) {
                continue;
            }
            let e_a = neighbor_dir_index(a.q, a.r, b.q, b.r);
            mark_river_edge_pair(hexes, a.q, a.r, e_a);
        }
    }
    mark_river_transit_edges_on_path(hexes, path);
}

/// Web `riverSegmentEdgeMarks(hexes, a, b)` (:7442-7466): lista `(klucz heksa, edgeIdx)`,
/// ktore `markRiverPath` BY POLOZYL dla pary a->b.
pub fn river_segment_edge_marks(
    hexes: &HexRecord,
    a: RiverCoord,
    b: RiverCoord,
) -> Vec<(String, i64)> {
    let (Some(ha), Some(hb)) = (hexes.get(&hex_key(a.q, a.r)), hexes.get(&hex_key(b.q, b.r)))
    else {
        return Vec::new();
    };
    if segment_skipped_by_sea(ha.terrain, hb.terrain) {
        return Vec::new();
    }
    let mut out = Vec::new();
    let e_a = neighbor_dir_index(a.q, a.r, b.q, b.r);
    let e_b = neighbor_dir_index(b.q, b.r, a.q, a.r);
    if e_a >= 0 && can_receive_river_yield_mark(Some(ha)) {
        out.push((hex_key(a.q, a.r), e_a));
    }
    if e_b >= 0 && can_receive_river_yield_mark(Some(hb)) {
        out.push((hex_key(b.q, b.r), e_b));
    }
    out
}

/// Web `trimRiverPathRings(hexes, path)` (:7474-7512), B0.10 (Z3): zakaz pierscieni. Tnie bieg
/// PRZED krokiem, ktory polozylby zakazana krawedz (4. na nie-junction, 5. na dowolnym heksie).
/// Deterministyczne (bez rand). Zwraca skrocona sciezke albo oryginal.
pub fn trim_river_path_rings(hexes: &HexRecord, path: &[RiverCoord]) -> Vec<RiverCoord> {
    if path.len() < 3 {
        return path.to_vec();
    }
    let mut prior_count: HashMap<String, usize> = HashMap::new();
    let mut laid: HashMap<String, HashSet<i64>> = HashMap::new();

    // Web `totalOnHex(key)`: bazowa liczba krawedzi (cache) + krawedzie polozone przez ten bieg.
    fn total_on_hex(
        hexes: &HexRecord,
        prior_count: &mut HashMap<String, usize>,
        laid: &HashMap<String, HashSet<i64>>,
        key: &str,
    ) -> usize {
        let base = *prior_count
            .entry(key.to_string())
            .or_insert_with(|| hexes.get(key).map(|h| h.river_edges.len()).unwrap_or(0));
        base + laid.get(key).map(|s| s.len()).unwrap_or(0)
    }

    for i in 0..path.len() - 1 {
        let marks = river_segment_edge_marks(hexes, path[i], path[i + 1]);
        for (key, edge) in &marks {
            let already = laid.get(key).map(|s| s.contains(edge)).unwrap_or(false);
            if already {
                continue;
            }
            let cur = total_on_hex(hexes, &mut prior_count, &laid, key);
            // Web `hadPrior`: gwarantuje wpis w cache, potem prior > 0.
            let had_prior = prior_count.get(key).copied().unwrap_or(0) > 0;
            let limit = if had_prior { 4 } else { 3 };
            if cur >= limit {
                return path[..=i].to_vec();
            }
        }
        for (key, edge) in marks {
            laid.entry(key).or_default().insert(edge);
        }
    }
    path.to_vec()
}

/// Web `finalizeMainRiverPath(hexes, path, width, height, oceanConnected)` (:7515-7538):
/// sanitize petli, okno skretu, trim pierscieni, weryfikacja ujscia. `None` = web `null`.
pub fn finalize_main_river_path(
    hexes: &HexRecord,
    path: &[RiverCoord],
    width: i64,
    height: i64,
    ocean_connected: &HashSet<String>,
) -> Option<Vec<RiverCoord>> {
    if path.len() < 2 {
        return None;
    }
    let cleaned = sanitize_river_path(path);
    if cleaned.len() < RIVER_MIN_MAIN_LEN {
        return None;
    }
    let turn_safe = if river_path_violates_turn_window(
        &cleaned,
        RIVER_TURN_WINDOW_HEX,
        RIVER_TURN_WINDOW_MAX_SUM,
    ) {
        sanitize_river_turn_window(&cleaned, hexes, &hex_key(path[0].q, path[0].r))
    } else {
        cleaned
    };
    if turn_safe.len() < RIVER_MIN_MAIN_LEN {
        return None;
    }
    let trimmed = trim_river_path_rings(hexes, &turn_safe);
    if trimmed.len() < RIVER_MIN_MAIN_LEN {
        return None;
    }
    if !path_ends_at_sea(
        hexes,
        &trimmed,
        Some((width, height)),
        Some(ocean_connected),
    ) {
        return None;
    }
    Some(trimmed)
}

/// Web `appendJunctionDownstreamHex(path, down)` (:7541-7557), B0.8 I2: dokleja JEDEN heks sieci
/// za heksem-junction. `down = None` (web `undefined`) lub sciezka < 2 -> bez zmian.
pub fn append_junction_downstream_hex(
    path: &[RiverCoord],
    down: Option<RiverCoord>,
) -> Vec<RiverCoord> {
    let Some(down) = down else {
        return path.to_vec();
    };
    if path.len() < 2 {
        return path.to_vec();
    }
    let last = path[path.len() - 1];
    let prev = path[path.len() - 2];
    if hex_axial_distance(last.q, last.r, down.q, down.r) != 1 {
        return path.to_vec();
    }
    if down.q == prev.q && down.r == prev.r {
        return path.to_vec();
    }
    if path.iter().any(|p| p.q == down.q && p.r == down.r) {
        return path.to_vec();
    }
    let mut out = path.to_vec();
    out.push(RiverCoord::new(down.q, down.r));
    out
}

/// Web `tributaryTouchesOceanReachable(path, reached)` (:7560-7573): czy doplyw laczy sie z siecia
/// splywajaca do morza (heks sciezki albo sasiad konca w `reached`).
pub fn tributary_touches_ocean_reachable(path: &[RiverCoord], reached: &HashSet<String>) -> bool {
    for p in path {
        if reached.contains(&hex_key(p.q, p.r)) {
            return true;
        }
    }
    let Some(end) = path.last() else {
        return false;
    };
    for (dq, dr) in HEX_DIRECTIONS {
        let nk = hex_key(end.q + i64::from(dq), end.r + i64::from(dr));
        if reached.contains(&nk) {
            return true;
        }
    }
    false
}

/// Web `pathTouchesMainNetwork(path, mainKeys)` (:7606-7620): czy sciezka dotyka heksa glownego
/// nurtu (wlacznie z sasiedztwem konca).
pub fn path_touches_main_network(path: &[RiverCoord], main_keys: &HashSet<RiverCoord>) -> bool {
    if main_keys.is_empty() {
        return false;
    }
    for p in path {
        if main_keys.contains(p) {
            return true;
        }
    }
    let Some(end) = path.last() else {
        return false;
    };
    for (dq, dr) in HEX_DIRECTIONS {
        let n = RiverCoord::new(end.q + i64::from(dq), end.r + i64::from(dr));
        if main_keys.contains(&n) {
            return true;
        }
    }
    false
}
