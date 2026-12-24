//! `gpu::map_overlays`: the conversion of the map overlay groups into draw
//! data (R-CLAUDE-R3D-D1-OKNO-NAKLADKI-20261224). No GPU device is needed.
#![cfg(feature = "gpu")]

use civ_renderer::gpu::{
    map_overlay_batches, BatchTopology, MapOverlayCache, MapOverlays, Shading, TRADE_ROUTE_LABEL,
};
use civ_renderer::models::misc::trade::{
    build_trade_routes_overlay_group, TradeMedium, TradeRouteOverlayInput,
};
use civ_renderer::models::misc::{OverlayGroup, OverlayMap};

fn routes(n: i32) -> OverlayGroup {
    let inputs: Vec<TradeRouteOverlayInput> = (0..n)
        .map(|r| TradeRouteOverlayInput {
            from_q: 0,
            from_r: r,
            to_q: 4,
            to_r: r,
            medium: if r % 2 == 0 {
                TradeMedium::Lad
            } else {
                TradeMedium::Morze
            },
        })
        .collect();
    build_trade_routes_overlay_group(&OverlayMap::default(), &inputs)
}

fn trade(group: &OverlayGroup) -> MapOverlays<'_> {
    MapOverlays {
        trade_routes: Some(group),
        ..MapOverlays::default()
    }
}

/// `THREE.Line` (`tradeRoutesOverlay.ts:62-73`): a strip of 29 points = 28
/// segments, unlit, `renderOrder` 7, opacity 0.85, no depth write.
#[test]
fn trade_route_is_a_line_strip() {
    let group = routes(2);
    let batches = map_overlay_batches(&trade(&group));
    assert_eq!(batches.len(), 2);
    for (i, b) in batches.iter().enumerate() {
        assert_eq!(b.label, format!("{TRADE_ROUTE_LABEL}@{i}"));
        assert_eq!(b.topology, BatchTopology::Lines);
        assert_eq!(b.positions, group.objects[i].geometry.positions);
        let want: Vec<u32> = (0..28).flat_map(|k| [k, k + 1]).collect();
        assert_eq!(b.indices, want);
        assert_eq!(b.render_order, 7);
        assert_eq!(b.material.shading, Shading::Unlit);
        assert_eq!(b.material.opacity.to_bits(), 0.85_f32.to_bits());
        assert!(b.material.transparent && b.material.depth_test && !b.material.depth_write);
    }
    assert_ne!(batches[0].colors, batches[1].colors);
}

#[test]
fn no_overlay_gives_no_batch_and_no_rebuild() {
    let none = MapOverlays::default();
    assert!(map_overlay_batches(&none).is_empty());
    let mut cache = MapOverlayCache::default();
    assert!(cache.batches(&none).expect("batches").is_empty());
    assert_eq!(cache.rebuilds(), 0);
}

#[test]
fn cache_converts_a_group_again_only_when_it_changes() {
    let mut cache = MapOverlayCache::default();
    for _ in 0..3 {
        // An equal group of another frame, not the same object.
        assert_eq!(cache.batches(&trade(&routes(2))).expect("batches").len(), 2);
    }
    assert_eq!(cache.rebuilds(), 1);
    assert_eq!(cache.batches(&trade(&routes(3))).expect("batches").len(), 3);
    assert_eq!(cache.rebuilds(), 2);
    assert!(cache
        .batches(&MapOverlays::default())
        .expect("batches")
        .is_empty());
    assert_eq!(cache.rebuilds(), 3);
}
