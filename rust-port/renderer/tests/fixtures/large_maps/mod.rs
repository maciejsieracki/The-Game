//! Maps of the large-map simplification checks
//! (R-CLAUDE-R3D-D1-MAPA-DUZA-UPROSZCZENIA-20261230): the hex counts at and
//! next to the web thresholds (`mapRenderStyle.ts:50-54`, pin `07d2fbd72`:
//! 3000 and 8000 for `robloxLite`, 32000 for the fast river path). Shared by
//! `tests/gpu_web_compare.rs` (scenes) and `tests/large_map_simplify.rs`
//! (data compared bit for bit with the web).
//!
//! The map is `fixture::river_map` (deep sea border, shallow ring, dry land,
//! two main rivers running into the sea, so every coast layer exists) with
//! non-main side rivers added. Their kinds are chosen by the caller, because
//! the default river stage 2 draws only `main` and `medium`:
//! - the data test takes `medium`: more than 32 of them merge into one land
//!   batch, so it sees the batch size of the fast river path (128, else 32);
//! - the scenes take `tributary` / `short`, which neither side draws: their
//!   river meshes are the two main rivers and the mouths, and they do not
//!   check the land batch size. (`render_paths` of the fixture only imitates
//!   the web trail of `main` rivers, not the one of `medium` rivers.)
//!
//! Nothing here makes the decimation of the fast path drop a point: on the hex
//! grid consecutive ribbon points are at least `0.26 R` apart, its distance is
//! at most `0.10 R` (see README.md). Fewer than 80 paths: `isDenseLandmassMap`
//! stays false, only the hex count can switch the fast path on.

use super::fixture;
use civ_renderer::terrain::hash2d;
use civ_view_model as vm;

/// Non-main rivers added to the two main ones.
const SIDE_RIVERS: i32 = 40;
/// Steps of a side river (shorter when it reaches water or the map edge).
const SIDE_RIVER_STEPS: i32 = 30;

/// `width × height` map of the large-map checks; the side rivers alternate
/// between the two `side_kinds`.
#[must_use]
pub fn large_map(width: u32, height: u32, side_kinds: [vm::RiverKind; 2]) -> fixture::FullMap {
    let mut full = fixture::river_map(width, height);
    let (w, h) = (
        i32::try_from(width).unwrap(),
        i32::try_from(height).unwrap(),
    );
    let water = |q: i32, r: i32| {
        let t = full.terrain[usize::try_from(r * w + q).unwrap()];
        matches!(t, vm::Terrain::Morze | vm::Terrain::PlytkieMorze)
    };
    // The main river of column `2 * width / 3` starts further south, so its
    // mesh is nearer the camera. Both engines draw these opaque, same-material
    // ribbons: the web front to back, the port in insertion order. Listing the
    // nearer one first keeps the two orders equal (the pixels do not depend on
    // the order; `checkDrawOrder` of the web compare does).
    full.view.rivers.reverse();
    let mut side = Vec::new();
    for n in 0..SIDE_RIVERS {
        #[allow(clippy::cast_possible_truncation)]
        let pick = |salt: i32, span: i32| (hash2d(n, salt, 7, 11) * f64::from(span)) as i32;
        let mut q = 2 + pick(1, w - 4);
        let mut r = 2 + pick(2, h - 4);
        let mut hexes = vec![vm::HexCoord { q, r }];
        for step in 0..SIDE_RIVER_STEPS {
            // South-east, south-west or east: adjacent, never a U-turn.
            #[allow(clippy::cast_possible_truncation)]
            let way = (hash2d(n, step, 7, 12) * 3.0) as i32;
            let (dq, dr) = [(0, 1), (-1, 1), (1, 0)][usize::try_from(way.min(2)).unwrap()];
            let (nq, nr) = (q + dq, r + dr);
            if nq < 0 || nq >= w || nr >= h {
                break;
            }
            (q, r) = (nq, nr);
            hexes.push(vm::HexCoord { q, r });
            if water(q, r) {
                break;
            }
        }
        if hexes.len() >= 2 {
            let kind = side_kinds[usize::from(n % 2 != 0)];
            side.push(vm::RiverPathDto {
                hexes,
                kind: Some(kind),
            });
        }
    }
    full.view.rivers.extend(side);
    assert!(full.view.rivers.len() < 80, "not a dense landmass");
    full.view.river_render_paths = fixture::render_paths(&full.view.hexes, &full.view.rivers);
    full
}
