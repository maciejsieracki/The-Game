//! P6.M07C-A: kierunki prostopadle do nurtu main i lokalny kierunek nurtu.
//! Port 1:1 z pinu `07d2fbd72` (`gra/src/map/gen-helpers.ts`), numery linii wg pinu.
//! Kierunki `[dq, dr]` webu to `(i64, i64)` (jak `river_step_dir`).
//! Wektory: `tests/p6_m07c_vectors/web-rivers-c-a.json`.

use crate::domain::mapgen::prims::HEX_DIRECTIONS;
use crate::domain::mapgen::relief::ContinentCenterSquare;
use crate::domain::mapgen::rivers_a::{
    river_step_dir, score_river_step_toward_land_center, RiverCoord,
};

fn hex_dir(i: usize) -> (i64, i64) {
    let (dq, dr) = HEX_DIRECTIONS[i];
    (i64::from(dq), i64::from(dr))
}

/// Web `pickPerpDirTowardLandCenter(perpDirs, spawnQ, spawnR, square, centroid, sideToggle)`
/// (:7739-7759): wybor boku L/R ku centrum masy, gdy roznica wyrazna (>= 10), inaczej naprzemiennie.
/// `side_toggle` = nieujemny licznik (web `sideToggle % perpDirs.length`).
pub fn pick_perp_dir_toward_land_center(
    perp_dirs: &[(i64, i64)],
    spawn_q: i64,
    spawn_r: i64,
    square: Option<&ContinentCenterSquare>,
    centroid: Option<(f64, f64)>,
    side_toggle: usize,
) -> (i64, i64) {
    if perp_dirs.is_empty() {
        return (0, 0);
    }
    if perp_dirs.len() == 1 {
        return perp_dirs[0];
    }
    let mut scored: Vec<((i64, i64), i64)> = perp_dirs
        .iter()
        .map(|&d| {
            (
                d,
                score_river_step_toward_land_center(
                    spawn_q,
                    spawn_r,
                    spawn_q + d.0,
                    spawn_r + d.1,
                    square,
                    centroid,
                ),
            )
        })
        .collect();
    // Web `scored.sort((a, b) => b.s - a.s)`: stabilne, malejaco.
    scored.sort_by_key(|b| std::cmp::Reverse(b.1));
    if scored[0].1 >= scored[1].1 + 10 {
        return scored[0].0;
    }
    perp_dirs[side_toggle % perp_dirs.len()]
}

/// Web `mainFlowDirIndex(flowDir)` (:7761-7768): indeks kierunku nurtu w `HEX_DIRECTIONS` (-1 gdy nieznany).
pub fn main_flow_dir_index(flow_dir: (i64, i64)) -> i64 {
    for i in 0..HEX_DIRECTIONS.len() {
        if hex_dir(i) == flow_dir {
            return i as i64;
        }
    }
    -1
}

/// Web `perpendicularHexDirections(flowDir)` (:7770-7777): dwa kierunki prostopadle (+-2 indeksy).
pub fn perpendicular_hex_directions(flow_dir: (i64, i64)) -> Vec<(i64, i64)> {
    let idx = main_flow_dir_index(flow_dir);
    if idx < 0 {
        return Vec::new();
    }
    let idx = idx as usize;
    vec![hex_dir((idx + 2) % 6), hex_dir((idx + 4) % 6)]
}

/// Web `localMainFlowDirAt(path, index)` (:7779-7787): lokalny kierunek nurtu main w punkcie sciezki.
/// `None` = web `null`.
pub fn local_main_flow_dir_at(path: &[RiverCoord], index: usize) -> Option<(i64, i64)> {
    if path.len() < 2 {
        return None;
    }
    if index > 0 && index < path.len() {
        return Some(river_step_dir(path[index - 1], path[index]));
    }
    if index == 0 {
        return Some(river_step_dir(path[0], path[1]));
    }
    Some(river_step_dir(path[path.len() - 2], path[path.len() - 1]))
}
