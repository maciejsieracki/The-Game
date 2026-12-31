//! River ribbons on the GPU (feature `gpu`, R-CLAUDE-R3D-RZEKI-GPU-20261222).
//!
//! Fixture: `fixture::river_map` (24 × 16, two main rivers running south into
//! the sea). Checks:
//! - the river batches carry the web materials (`scene.ts:2005-2029`):
//!   `fog: false`, no shadows, `DoubleSide`, the water emissive scaled by
//!   `emissiveIntensity 0.65`, `polygonOffset 2/2` on water only;
//! - the fog of war of `applyZoomLodDecor` (`scene.ts:3431-3508`): hidden
//!   hexes drop ribbon quads, a fully hidden map drops every river batch;
//! - offscreen (no adapter → PASS with a `SKIPPED` line): the frame with the
//!   rivers differs from the frame without them, deterministically, and the
//!   changed pixels are river-blue.
#![cfg(feature = "gpu")]

#[path = "fixtures/session_map/mod.rs"]
mod fixture;

use std::collections::HashSet;
use std::io::Write as _;

use civ_renderer::camera::CameraController;
use civ_renderer::gpu::lighting::SceneLights;
use civ_renderer::gpu::{
    receives_fog, receives_shadow, render_batches_with, river_batches, session_map_batches,
    FaceSide, FrameEffects, GpuContext, GpuError, QualityTier, RiverFog, RIVER_LABEL,
};
use civ_renderer::pick::camera::{far_clip_roblox, PickCamera};
use civ_renderer::pick::hex::{ClientRect, HexCoord};
use civ_renderer::rivers::{river_material, RiverMaterialKind, RIVER_WATER_EMISSIVE_INTENSITY};
use civ_renderer::session_map::build_session_terrain;
use civ_renderer::session_map::rivers::session_river_ribbons;
use civ_renderer::terrain::MapDetailQuality;
use civ_renderer::view::FogSets;

const W: u32 = 24;
const H: u32 = 16;
const FRAME_W: u32 = 640;
const FRAME_H: u32 = 400;

fn report(line: &str) {
    let mut err = std::io::stderr().lock();
    writeln!(err, "{line}").expect("stderr");
}

fn ribbons() -> civ_renderer::rivers::RiverRibbons {
    let full = fixture::river_map(W, H);
    session_river_ribbons(&fixture::compact(&full).compact).expect("ribbons")
}

fn all_hexes() -> Vec<HexCoord> {
    (0..i32::try_from(H).unwrap())
        .flat_map(|r| (0..i32::try_from(W).unwrap()).map(move |q| HexCoord::new(q, r)))
        .collect()
}

fn fog_with_visible(visible: &HashSet<HexCoord>) -> FogSets {
    FogSets {
        fog_on: true,
        visible: visible.clone(),
        explored: visible.clone(),
        visible_keys: HashSet::new(),
        visible_hex_keys: HashSet::new(),
        explored_hex_keys: HashSet::new(),
        prism_hidden: Vec::new(),
    }
}

fn index_total(b: &[civ_renderer::gpu::MeshBatch]) -> usize {
    b.iter().map(|x| x.indices.len()).sum()
}

#[test]
fn river_batches_carry_the_web_materials() {
    let r = ribbons();
    let batches = river_batches(&r, &RiverFog::off());
    assert_eq!(batches.len(), r.entries.len(), "one batch per river entry");
    for (b, e) in batches.iter().zip(&r.entries) {
        assert!(b.label.starts_with(RIVER_LABEL), "{}", b.label);
        assert!(!receives_fog(b), "{}: fog false", b.label);
        assert!(!receives_shadow(b), "{}: receiveShadow false", b.label);
        assert_eq!(b.material.side, FaceSide::Double);
        assert_eq!(b.render_order, e.render_order);
        assert_eq!(b.matrices.len(), 1);
        // three r169 sorts the ribbon mesh by geometry.boundingSphere.center.
        assert_eq!(
            b.sort_center,
            civ_renderer::gpu::geometry_bounds_center(&e.geometry.positions)
        );
        assert!(b.sort_center.is_some());
        let m = river_material(e.material);
        match e.material {
            RiverMaterialKind::Water => {
                assert_eq!(b.material.polygon_offset, Some((2.0, 2.0)));
                #[allow(clippy::cast_possible_truncation)]
                let want = m
                    .material
                    .emissive
                    .to_f32()
                    .map(|c| c * RIVER_WATER_EMISSIVE_INTENSITY as f32);
                assert_eq!(b.material.emissive, want);
            }
            RiverMaterialKind::CoastDelta => {
                assert_eq!(b.material.polygon_offset, None);
                assert_eq!(b.material.emissive, [0.0; 3]);
            }
        }
        assert_eq!(b.colors[0], m.material.linear_color().to_f32());
    }
}

#[test]
fn fog_of_war_drops_hidden_river_quads() {
    let r = ribbons();
    let full_idx = index_total(&river_batches(&r, &RiverFog::off()));
    // Everything visible with the fog on: nothing hidden → full ribbons.
    let all: HashSet<HexCoord> = all_hexes().into_iter().collect();
    let fog_all = fog_with_visible(&all);
    let rf = RiverFog::from_sets(&fog_all, all_hexes(), false, None);
    assert!(!rf.active);
    assert_eq!(index_total(&river_batches(&r, &rf)), full_idx);
    // Northern half visible: the southern river quads and the mouths go.
    let north: HashSet<HexCoord> = all_hexes().into_iter().filter(|h| h.r < 8).collect();
    let fog_north = fog_with_visible(&north);
    let rf = RiverFog::from_sets(&fog_north, all_hexes(), false, None);
    assert!(rf.active);
    let part = river_batches(&r, &rf);
    let part_idx = index_total(&part);
    assert!(
        part_idx > 0 && part_idx < full_idx,
        "{part_idx} / {full_idx}"
    );
    assert!(part.len() < r.entries.len(), "mouths hidden");
    // landReveal: lastAnyHidden = false → full ribbons again.
    let rf = RiverFog::from_sets(&fog_north, all_hexes(), true, None);
    assert_eq!(index_total(&river_batches(&r, &rf)), full_idx);
    // River reveal keys show the river hexes in the dark.
    let reveal: HashSet<String> = r.river_hex_keys.iter().map(str::to_owned).collect();
    let rf = RiverFog::from_sets(&fog_north, all_hexes(), false, Some(&reveal));
    assert!(index_total(&river_batches(&r, &rf)) > part_idx);
    // Nothing visible: no river batch.
    let fog_none = fog_with_visible(&HashSet::new());
    let rf = RiverFog::from_sets(&fog_none, all_hexes(), false, None);
    assert!(river_batches(&r, &rf).is_empty());
}

/// R-CLAUDE-R3D-RZEKI-OKNO-LOD: `session_object_batches_with` applies
/// `zoomFlags.rivers` (`zoomLod.ts`: on at levels 0-3, off at level 4) and
/// the `setFog` options `landReveal` / `riverRevealKeys` to the river pass.
#[test]
fn session_objects_apply_zoom_rivers_and_reveal_keys() {
    use civ_renderer::core::zoom_lod::{zoom_lod_flags, ZoomLodLevel};
    use civ_renderer::gpu::{session_object_batches, session_object_batches_with, SessionDraw};
    use civ_renderer::session_map::objects::SessionObjects;
    let full = fixture::river_map(W, H);
    let compact = fixture::compact(&full).compact;
    let objects = SessionObjects::new(&compact).expect("objects");
    let rivers = |b: &[civ_renderer::gpu::MeshBatch]| {
        let r: Vec<_> = b
            .iter()
            .filter(|x| x.label.starts_with(RIVER_LABEL))
            .cloned()
            .collect();
        (r.len(), index_total(&r))
    };
    let north: HashSet<HexCoord> = all_hexes().into_iter().filter(|h| h.r < 8).collect();
    let fog = fog_with_visible(&north);
    let base = rivers(&session_object_batches(&objects, &fog, true));
    assert!(base.0 > 0, "rivers of the visible north");
    for (level, on) in [
        (ZoomLodLevel::L0, true),
        (ZoomLodLevel::L1, true),
        (ZoomLodLevel::L2, true),
        (ZoomLodLevel::L3, true),
        (ZoomLodLevel::L4, false),
    ] {
        let flags = zoom_lod_flags(level, false);
        let got = rivers(&session_object_batches_with(
            &objects,
            &fog,
            &SessionDraw::from_zoom(&flags),
        ));
        assert_eq!(got, if on { base } else { (0, 0) }, "{level:?}");
    }
    let reveal: HashSet<String> = objects
        .rivers
        .river_hex_keys
        .iter()
        .map(str::to_owned)
        .collect();
    let draw = SessionDraw {
        river_reveal_keys: Some(&reveal),
        ..SessionDraw::styled(true)
    };
    let revealed = rivers(&session_object_batches_with(&objects, &fog, &draw));
    assert!(revealed.1 > base.1, "reveal keys show rivers in the dark");
    let draw = SessionDraw {
        land_reveal: true,
        ..SessionDraw::styled(true)
    };
    let full_idx = index_total(&river_batches(&objects.rivers, &RiverFog::off()));
    assert_eq!(
        rivers(&session_object_batches_with(&objects, &fog, &draw)).1,
        full_idx,
        "landReveal: lastAnyHidden = false"
    );
    report(&format!(
        "zoom rivers: base {base:?}, revealed {revealed:?}, full idx {full_idx}"
    ));
}

fn camera() -> PickCamera {
    let rect = ClientRect {
        left: 0.0,
        top: 0.0,
        width: f64::from(FRAME_W),
        height: f64::from(FRAME_H),
    };
    CameraController::for_world_map(W, H, rect).pick_camera(far_clip_roblox(W, H))
}

#[test]
fn offscreen_frame_draws_the_rivers() {
    let ctx = match GpuContext::new_headless() {
        Ok(ctx) => ctx,
        Err(err @ GpuError::NoAdapter(_)) => {
            report(&format!("SKIPPED [gpu_rivers]: no GPU adapter ({err})"));
            return;
        }
        Err(other) => panic!("GPU RIVERS: unexpected error (not a skip): {other}"),
    };
    let full = fixture::river_map(W, H);
    let compact = fixture::compact(&full);
    let terrain = build_session_terrain(&compact.compact, MapDetailQuality::High).expect("map");
    let (base, _) = session_map_batches(&terrain);
    let mut with = base.clone();
    with.extend(river_batches(&ribbons(), &RiverFog::off()));
    let effects = FrameEffects::web_roblox(QualityTier::Medium, W, H);
    let lights = SceneLights::web_roblox();
    let clear = [0.83, 0.88, 0.91, 1.0];
    let draw = |b: &[civ_renderer::gpu::MeshBatch]| {
        render_batches_with(
            &ctx,
            FRAME_W,
            FRAME_H,
            b,
            &camera(),
            &lights,
            clear,
            &effects,
        )
        .expect("render")
    };
    let before = draw(&base);
    let after = draw(&with);
    assert_eq!(after.data, draw(&with).data, "deterministic");
    let mut changed = 0usize;
    let mut bluish = 0usize;
    for (a, b) in before
        .data
        .as_chunks::<4>()
        .0
        .iter()
        .zip(after.data.as_chunks::<4>().0.iter())
    {
        if a != b {
            changed += 1;
            // River water / delta: blue dominates red.
            if b[2] > b[0] {
                bluish += 1;
            }
        }
    }
    report(&format!(
        "GPU RIVERS: adapter {}, changed px {changed}, bluish {bluish}",
        ctx.describe()
    ));
    // At this zoom the web shows the land ribbons barely (≈ 1 px wide, mostly
    // inside the hex tops) and the mouths clearly; 81 px on llvmpipe
    // (R-CLAUDE-R3D-RZEKI-GPU measurement).
    assert!(changed > 40, "rivers visible: {changed} px");
    assert!(
        bluish * 10 >= changed * 8,
        "river colour: {bluish} / {changed}"
    );
}

/// Rivers are opaque in the web (`riverWaterMat`, `coastDeltaMat`:
/// `scene.ts:2005-2029`, no `transparent`), so three r169 draws them before
/// every transparent object, whatever its `renderOrder` or depth: highlight
/// discs and selection ring (0), plates (11-13). R-CLAUDE-R3D-D1-RZEKI-SORT-HIGH.
#[test]
fn rivers_are_drawn_before_the_transparent_objects_over_them() {
    use civ_renderer::gpu::draw::draw_order;
    use civ_renderer::gpu::offscreen::camera_view_proj_wgpu;
    use civ_renderer::gpu::{unit_overlay_batches, HIGHLIGHT_LABEL, SELECTION_LABEL};
    use civ_renderer::session_map::objects::SessionObjects;
    let full = fixture::river_map(W, H);
    let compact = fixture::compact(&full);
    let mut objects = SessionObjects::new(&compact.compact).expect("objects");
    // Discs on the river hexes (column 8) and the hexes across the river.
    let river_hexes: Vec<HexCoord> = (9..14)
        .flat_map(|r| [HexCoord::new(8, r), HexCoord::new(9, r)])
        .collect();
    objects.units.set_selection_hex(HexCoord::new(8, 12), 0);
    objects.units.set_highlight_default(&river_hexes);
    let overlays = unit_overlay_batches(&objects.units);
    assert!(overlays.iter().all(|b| b.material.transparent));
    for l in [HIGHLIGHT_LABEL, SELECTION_LABEL] {
        assert!(overlays.iter().any(|b| b.label.starts_with(l)), "{l}");
    }
    let rivers = river_batches(&objects.rivers, &RiverFog::off());
    assert!(!rivers.is_empty() && rivers.iter().all(|b| !b.material.transparent));
    // Transparent batches first in the list: the order must come from the sort.
    let mut batches = overlays.clone();
    batches.extend(rivers.iter().cloned());
    let order = draw_order(
        &batches,
        &camera_view_proj_wgpu(&camera(), FRAME_W, FRAME_H),
    );
    let (first, last): (Vec<_>, Vec<_>) = order
        .iter()
        .enumerate()
        .partition(|(_, &i)| batches[i].label.starts_with(RIVER_LABEL));
    assert_eq!(first.len(), rivers.len());
    assert!(
        first.iter().map(|x| x.0).max() < last.iter().map(|x| x.0).min(),
        "a river is drawn after a transparent object: {order:?}"
    );
    // Funnel (50) before land (55) before mouth (58).
    let orders: Vec<i32> = first
        .iter()
        .map(|&(_, &i)| batches[i].render_order)
        .collect();
    assert!(orders.is_sorted(), "{orders:?}");
}
