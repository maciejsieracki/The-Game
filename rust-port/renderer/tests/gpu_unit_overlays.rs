//! Hex highlight, selection ring and movement route as draw batches
//! (feature `gpu` only, R-CLAUDE-R3D-ZAZNACZENIE-3D).
//!
//! The trees come from `MapUnitRenderer::set_highlight` /
//! `set_selection_hex` / `set_path_route` (`units.ts` @ `07d2fbd72`
//! `:6524-6684`, web parity tested in `map_units`); this test checks that
//! [`unit_overlay_batches`] turns them into draws: one disc instance per
//! highlighted hex, the ring, the route tube + dots + destination torus,
//! all unlit, blended and without depth writes (`MeshBasicMaterial`,
//! `transparent`, `depthWrite = false`), in the pin order ring, highlight,
//! route; nothing when the overlays are cleared.
#![cfg(feature = "gpu")]

use civ_renderer::gpu::{
    unit_overlay_batches, MeshBatch, Shading, HIGHLIGHT_LABEL, ROUTE_LABEL, SELECTION_LABEL,
};
use civ_renderer::map_units::consts::{HIGHLIGHT_OPACITY, ROUTE_OPACITY, SELECTION_HEX_OPACITY};
use civ_renderer::map_units::{MapUnitRenderer, PathRouteOptions, TurnStop};
use civ_renderer::pick::hex::HexCoord;
use civ_renderer::pick::terrain::Terrain;

fn renderer() -> MapUnitRenderer {
    let hexes = (0..6).flat_map(|q| (0..6).map(move |r| (HexCoord::new(q, r), Terrain::Laka)));
    MapUnitRenderer::new(hexes)
}

fn instances(batches: &[MeshBatch], prefix: &str) -> usize {
    batches
        .iter()
        .filter(|b| b.label.starts_with(prefix))
        .map(|b| b.matrices.len().max(1))
        .sum()
}

#[test]
fn no_overlay_no_batch() {
    let r = renderer();
    assert!(unit_overlay_batches(&r).is_empty());
}

#[test]
fn highlight_ring_and_route_become_blended_unlit_draws() {
    let mut r = renderer();
    let reach = [
        HexCoord::new(1, 1),
        HexCoord::new(2, 1),
        HexCoord::new(1, 2),
        HexCoord::new(2, 1),
    ];
    r.set_selection_hex(HexCoord::new(1, 1), 0);
    r.set_highlight(&reach, HIGHLIGHT_OPACITY);
    r.set_path_route(
        &[
            HexCoord::new(1, 1),
            HexCoord::new(2, 1),
            HexCoord::new(3, 1),
        ],
        &PathRouteOptions {
            turn_label: None,
            turn_stops: vec![TurnStop {
                hex: HexCoord::new(3, 1),
                turn: 1,
            }],
        },
    );
    let batches = unit_overlay_batches(&r);
    // One disc per unique hex (the `Set` of `setHighlight`).
    assert_eq!(instances(&batches, HIGHLIGHT_LABEL), 3);
    assert_eq!(instances(&batches, SELECTION_LABEL), 1);
    let route = r.path_route().expect("route");
    // tube + one dot per inner point + destination torus.
    assert_eq!(instances(&batches, ROUTE_LABEL), 1 + route.dots.len() + 1);
    assert_eq!(route.dots.len(), 1);

    // Pin order: ring, highlight, route.
    let first = |p: &str| batches.iter().position(|b| b.label.starts_with(p)).unwrap();
    assert!(first(SELECTION_LABEL) < first(HIGHLIGHT_LABEL));
    assert!(first(HIGHLIGHT_LABEL) < first(ROUTE_LABEL));

    for b in &batches {
        assert_eq!(b.material.shading, Shading::Unlit, "{}", b.label);
        assert!(b.material.transparent, "{}", b.label);
        assert!(!b.material.depth_write, "{}", b.label);
        let want = if b.label.starts_with(HIGHLIGHT_LABEL) {
            HIGHLIGHT_OPACITY
        } else if b.label.starts_with(SELECTION_LABEL) {
            SELECTION_HEX_OPACITY
        } else {
            ROUTE_OPACITY
        };
        assert!(
            (f64::from(b.material.opacity) - want).abs() < 1e-6,
            "{} opacity",
            b.label
        );
        assert!(!b.positions.is_empty(), "{} geometry", b.label);
    }

    r.clear_highlight();
    r.clear_selection_hex();
    r.clear_path_route();
    assert!(unit_overlay_batches(&r).is_empty());
}
