//! Session map rivers, CPU part (R-CLAUDE-R3D-RZEKI-GPU-20261222): the compact
//! `render_session` rivers (`map.rivers` + `map.riverRenderPaths`) → river
//! ribbons of `buildScene` (pin `07d2fbd72`, `scene.ts:2860-2995`), without a
//! GPU.

#[path = "fixtures/session_map/mod.rs"]
mod fixture;

use civ_renderer::rivers::{
    RiverMaterialKind, RiverRibbonError, COAST_DELTA_RENDER_ORDER, LAND_RIVER_RENDER_ORDER,
    RIVER_MOUTH_RENDER_ORDER,
};
use civ_renderer::session_map::objects::{SessionObjects, SessionObjectsError};
use civ_renderer::session_map::rivers::{
    river_ribbons_of_view, session_river_ribbons, SessionRiversError,
};

const W: u32 = 24;
const H: u32 = 16;

#[test]
fn river_map_builds_land_ribbons_mouths_and_deltas() {
    let full = fixture::river_map(W, H);
    let compact = fixture::compact(&full);
    let ribbons = session_river_ribbons(&compact.compact).expect("ribbons");
    // Two main rivers into the sea: land ribbons (water, order 55), mouth
    // water / delta top (58) and estuary funnels (coastDeltaMat, 50).
    let orders: Vec<i32> = ribbons.entries.iter().map(|e| e.render_order).collect();
    assert!(orders.contains(&LAND_RIVER_RENDER_ORDER), "{orders:?}");
    assert!(orders.contains(&RIVER_MOUTH_RENDER_ORDER), "{orders:?}");
    assert!(orders.contains(&COAST_DELTA_RENDER_ORDER), "{orders:?}");
    assert!(ribbons
        .entries
        .iter()
        .any(|e| e.material == RiverMaterialKind::CoastDelta));
    for e in &ribbons.entries {
        let idx = e.geometry.indices.as_ref().expect("indexed");
        assert!(!idx.is_empty());
        let n = e.geometry.positions.len() / 3;
        assert!(idx.iter().all(|&i| (i as usize) < n));
    }
    // Land hexes of both rivers (the render paths) are the fog keys.
    for p in &full.view.river_render_paths {
        for c in p {
            let k = format!("{},{}", c.q, c.r);
            assert!(ribbons.river_hex_keys.iter().any(|x| x == k), "{k}");
        }
    }
    // Deterministic.
    assert_eq!(
        session_river_ribbons(&compact.compact).expect("again"),
        ribbons
    );
}

#[test]
fn stage_zero_draws_no_river() {
    let full = fixture::river_map(W, H);
    let r = river_ribbons_of_view(&full.view, 0).expect("stage 0");
    assert!(r.entries.is_empty());
}

#[test]
fn session_objects_carry_the_river_ribbons() {
    let full = fixture::river_map(W, H);
    let compact = fixture::compact(&full);
    let objects = SessionObjects::new(&compact.compact).expect("objects");
    assert_eq!(
        objects.rivers,
        session_river_ribbons(&compact.compact).expect("ribbons")
    );
    assert_eq!(objects.hexes().count(), (W * H) as usize);
}

#[test]
fn render_paths_not_parallel_to_rivers_are_rejected() {
    let full = fixture::river_map(W, H);
    let mut compact = fixture::compact(&full);
    compact.compact.river_render_paths.pop();
    let want = RiverRibbonError::RenderPathCount {
        rivers: 2,
        render_paths: 1,
    };
    assert_eq!(
        session_river_ribbons(&compact.compact),
        Err(SessionRiversError::Rivers(want.clone()))
    );
    assert_eq!(
        SessionObjects::new(&compact.compact).err(),
        Some(SessionObjectsError::Rivers(want))
    );
}
