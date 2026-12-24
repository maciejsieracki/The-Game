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

use civ_renderer::gpu::draw::{draw_order, sort_view_proj};
use civ_renderer::gpu::{
    unit_overlay_batches, MeshBatch, Shading, HIGHLIGHT_LABEL, ROUTE_LABEL, SELECTION_LABEL,
};
use civ_renderer::map_units::consts::{HIGHLIGHT_OPACITY, ROUTE_OPACITY, SELECTION_HEX_OPACITY};
use civ_renderer::map_units::{MapUnitRenderer, PathRouteOptions, TurnStop};
use civ_renderer::pick::hex::{axial_to_world, HexCoord, HEX_R};
use civ_renderer::pick::terrain::Terrain;
use civ_renderer::pick::three::{Mat4, Quat, Vec3};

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

/// On flat land the selection ring and the route tube are 3.3e-9 apart in
/// view depth, less than an `f32` ulp of their world matrices
/// (R-CLAUDE-R3D-D1-PODSWIETLENIE-ZASIEGU-HIGH-20261224). Web values: the
/// sort keys `z` of `renderer.renderLists` for the ring on `(8, 11)`, the
/// route 3 hexes east and the camera of the `rivers` scene of web_compare
/// (`WEB_COMPARE_RIVER_OVERLAY=1`). three draws the tube first, then ring,
/// dots and destination torus, which have equal keys, in scene order.
#[test]
fn ring_and_route_draw_in_the_web_order_on_flat_land() {
    const WEB_TUBE_Z: f64 = 12.142_720_132_008_144;
    const WEB_RING_Z: f64 = 12.142_720_128_712_65;
    let hexes = (0..12).flat_map(|q| (0..12).map(move |r| (HexCoord::new(q, r), Terrain::Laka)));
    let mut units = MapUnitRenderer::new(hexes);
    units.set_selection_hex(HexCoord::new(8, 11), 0);
    let route: Vec<HexCoord> = (8..12).map(|q| HexCoord::new(q, 11)).collect();
    units.set_path_route(&route, &PathRouteOptions::default());
    let batches = unit_overlay_batches(&units);

    // `buildScene` pose (`scene.ts:3088-3090`), `camDist` of a 24-hex map x 0.3.
    let (tx, tz) = axial_to_world(HexCoord::new(8, 11), HEX_R);
    let dist = 24.0 * HEX_R * 1.65 * 0.3;
    let eye = Vec3::new(tx, dist * 0.9, tz + dist * 0.7);
    let rot = Mat4::look_at(eye, Vec3::new(tx, 0.0, tz), Vec3::new(0.0, 1.0, 0.0));
    let world = Mat4::compose(
        eye,
        Quat::from_rotation_matrix(&rot),
        Vec3::new(1.0, 1.0, 1.0),
    );
    // Only the depth row of the projection matters (near 0.5, far 1600).
    let top = 0.5 * 25.0_f64.to_radians().tan();
    let vp = sort_view_proj(
        &world,
        &Mat4::make_perspective(-top, top, top, -top, 0.5, 1600.0),
    );

    let z = |label: &str| {
        let b = batches.iter().find(|b| b.label.starts_with(label)).unwrap();
        let p = b.sort_point.expect("f64 sort point");
        vp[2] * p[0] + vp[6] * p[1] + vp[10] * p[2] + vp[14]
    };
    let tube = format!("{ROUTE_LABEL}#1");
    assert!((z(&tube) - WEB_TUBE_Z).abs() < 1e-12, "tube {}", z(&tube));
    assert!((z(SELECTION_LABEL) - WEB_RING_Z).abs() < 1e-12, "ring");

    let order: Vec<&str> = draw_order(&batches, &vp)
        .into_iter()
        .map(|i| batches[i].label.as_str())
        .collect();
    assert_eq!(
        order,
        ["route#1", "selection#0", "route#2", "route#3", "route#4"]
    );

    // The f32 matrices alone give the wrong order, so the points decide.
    let mut rounded = batches.clone();
    for b in &mut rounded {
        b.sort_point = None;
    }
    assert_eq!(draw_order(&rounded, &vp)[0], 0, "ring first from f32");
}
