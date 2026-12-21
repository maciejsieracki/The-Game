//! P6.M07C-A: zawijanie (oxbow 1-heks) przy ujsciu i odgalezieniu sredniej rzeki.
//! Port 1:1 z pinu `07d2fbd72` (`gra/src/map/gen-helpers.ts`), numery linii wg pinu.
//! Zbiory `mainKeys`/`networkKeys` (web `Set<string>` kluczy `"q,r"`) to `HashSet<RiverCoord>`.
//! Wektory: `tests/p6_m07c_vectors/web-rivers-c-a.json`.

use std::collections::HashSet;

use crate::domain::mapgen::prims::HEX_DIRECTIONS;
use crate::domain::mapgen::rivers_a::grow::{neighbor_dir_index, signed_river_dir_delta};
use crate::domain::mapgen::rivers_a::{hex_axial_distance, RiverCoord};

/// Web `isMediumJoinTargetHex(q, r, mainKeys, networkKeys)` (:7639-7653), FALA 187: heks jest
/// celem joinu doplywu (na sieci lub bezposrednio przy niej).
pub fn is_medium_join_target_hex(
    q: i64,
    r: i64,
    main_keys: &HashSet<RiverCoord>,
    network_keys: &HashSet<RiverCoord>,
) -> bool {
    let k = RiverCoord::new(q, r);
    if main_keys.contains(&k) || network_keys.contains(&k) {
        return true;
    }
    for (dq, dr) in HEX_DIRECTIONS {
        let n = RiverCoord::new(q + i64::from(dq), r + i64::from(dr));
        if main_keys.contains(&n) || network_keys.contains(&n) {
            return true;
        }
    }
    false
}

/// Web `isHexWrapTriplet(a, b, c)` (:7655-7665): a->b->c owija jeden heks (skret +-2 i a sasiaduje z c).
pub fn is_hex_wrap_triplet(a: RiverCoord, b: RiverCoord, c: RiverCoord) -> bool {
    let d_ab = neighbor_dir_index(a.q, a.r, b.q, b.r);
    let d_bc = neighbor_dir_index(b.q, b.r, c.q, c.r);
    if d_ab < 0 || d_bc < 0 {
        return false;
    }
    if signed_river_dir_delta(d_ab, d_bc).abs() != 2 {
        return false;
    }
    hex_axial_distance(a.q, a.r, c.q, c.r) == 1
}

/// Web `riverPathHasJoinHexWrap(path, mainKeys, networkKeys)` (:7667-7682): zawijanie przy ujsciu.
pub fn river_path_has_join_hex_wrap(
    path: &[RiverCoord],
    main_keys: &HashSet<RiverCoord>,
    network_keys: &HashSet<RiverCoord>,
) -> bool {
    if path.len() < 3 {
        return false;
    }
    let a = path[path.len() - 3];
    let b = path[path.len() - 2];
    let c = path[path.len() - 1];
    if main_keys.contains(&b) {
        return false;
    }
    if !is_medium_join_target_hex(c.q, c.r, main_keys, network_keys) {
        return false;
    }
    is_hex_wrap_triplet(a, b, c)
}

/// Web `riverPathHasBranchHexWrap(path, mainKeys)` (:7684-7698): zawijanie przy odgalezieniu od main.
pub fn river_path_has_branch_hex_wrap(
    path: &[RiverCoord],
    main_keys: &HashSet<RiverCoord>,
) -> bool {
    if path.len() < 3 {
        return false;
    }
    let (a, b, c) = (path[0], path[1], path[2]);
    if !main_keys.contains(&a) {
        return false;
    }
    if main_keys.contains(&b) {
        return false;
    }
    is_hex_wrap_triplet(a, b, c)
}

/// Web `trimMediumJoinHexWrap(path, mainKeys, networkKeys)` (:7700-7719): usuwa 1-heks oxbow przy
/// ujsciu doplywu (do 8 obrotow).
pub fn trim_medium_join_hex_wrap(
    path: &[RiverCoord],
    main_keys: &HashSet<RiverCoord>,
    network_keys: &HashSet<RiverCoord>,
) -> Vec<RiverCoord> {
    let mut out = path.to_vec();
    let mut guard = 0;
    while guard < 8 && out.len() >= 3 {
        let a = out[out.len() - 3];
        let b = out[out.len() - 2];
        let c = out[out.len() - 1];
        if main_keys.contains(&b) {
            break;
        }
        if !is_medium_join_target_hex(c.q, c.r, main_keys, network_keys) {
            break;
        }
        if !is_hex_wrap_triplet(a, b, c) {
            break;
        }
        let at = out.len() - 2;
        out.remove(at);
        guard += 1;
    }
    out
}

/// Web `trimMediumBranchHexWrap(path, mainKeys)` (:7721-7737): usuwa 1-heks oxbow tuz po zejsciu z main.
pub fn trim_medium_branch_hex_wrap(
    path: &[RiverCoord],
    main_keys: &HashSet<RiverCoord>,
) -> Vec<RiverCoord> {
    let mut out = path.to_vec();
    let mut guard = 0;
    while guard < 8 && out.len() >= 3 {
        let (a, b, c) = (out[0], out[1], out[2]);
        if !main_keys.contains(&a) {
            break;
        }
        if main_keys.contains(&b) {
            break;
        }
        if !is_hex_wrap_triplet(a, b, c) {
            break;
        }
        out.remove(1);
        guard += 1;
    }
    out
}
