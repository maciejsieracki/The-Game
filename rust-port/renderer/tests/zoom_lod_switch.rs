//! R-CLAUDE-R3D-D1-ZOOM-POZIOMY-SCENA-20261230: the four thresholds of the
//! zoom-out ladder switch shadows, resolution and decor at the same camera
//! distances as the web (pin `07d2fbd72`, `zoomLod.ts:42-115`,
//! `applyZoomGpuSettings` / `applyZoomLodDecor`, `scene.ts:3241-3525`), in the
//! renderer's own draw path. No GPU adapter needed (draw lists only).
//!
//! `WEB_SWITCH` are the distances measured on the web scene: the `zoom_*`
//! scenes of `gpu_web_compare` bisect them with `getZoomLodLevel` of
//! `buildScene` and compare every side with the Rust draw lists on every run
//! (`tools/web_compare/entry.ts` `runZoomStep`). This test keeps the same
//! distances guarded in a plain `cargo test`.
#![cfg(feature = "gpu")]
#![allow(clippy::float_cmp)]

#[path = "fixtures/session_map/mod.rs"]
mod fixture;

use civ_renderer::camera::CameraController;
use civ_renderer::core::zoom_lod::{zoom_lod_for_camera, ZoomLodFlags};
use civ_renderer::gpu::{
    retain_terrain_at_zoom, session_map_batches, session_object_batches_with, MeshBatch,
    QualityEffects, SessionDraw, RIVER_LABEL,
};
use civ_renderer::improvements::sync::ExternalInputs;
use civ_renderer::pick::hex::ClientRect;
use civ_renderer::session_map::objects::{SessionObjects, SessionObjectsFrame};
use civ_renderer::session_map::{build_session_terrain, session_fog_sets};
use civ_renderer::terrain::MapDetailQuality;
use civ_view_model as vm;

/// First distance of levels 1..=4 on a map with `maxDist` 320 (24 x 16 and
/// 40 x 24), as the web scene switches.
const WEB_SWITCH: [f64; 4] = [
    66.133_333_333_333_34,
    129.600_000_000_000_02,
    193.066_666_666_666_63,
    256.533_333_333_333_36,
];

/// Largest `f64` below a positive `x`.
fn below(x: f64) -> f64 {
    f64::from_bits(x.to_bits() - 1)
}

fn flags(dist: f64, map: (u32, u32)) -> (u8, ZoomLodFlags) {
    let rect = ClientRect {
        left: 0.0,
        top: 0.0,
        width: 960.0,
        height: 600.0,
    };
    let (lo, hi) = CameraController::for_world_map(map.0, map.1, rect).dist_limits();
    let z = zoom_lod_for_camera(dist, lo, hi, true);
    (z.level.as_u8(), z.flags)
}

/// Every level starts exactly where the web starts it: the double before is
/// still the level below.
#[test]
fn levels_start_at_the_web_distances() {
    for map in [(24, 16), (40, 24)] {
        for (k, first) in (1..=4u8).zip(WEB_SWITCH) {
            assert_eq!(flags(below(first), map).0, k - 1, "{map:?} below {first}");
            assert_eq!(flags(first, map).0, k, "{map:?} at {first}");
        }
    }
}

/// What one side of a threshold shows.
#[derive(Debug, PartialEq)]
struct Shown {
    /// Shadows at render quality medium / high.
    shadows: [bool; 2],
    /// Pixel ratio of quality high at device pixel ratio 1 and 2.
    pixel_ratio: [f64; 2],
    /// Instances of relief solids, coast pieces, forest clumps, desert
    /// overlay parts and river ribbons drawn.
    solids: usize,
    coast: usize,
    forest: usize,
    desert: usize,
    rivers: usize,
}

fn count(batches: &[MeshBatch], kinds: &[&str]) -> usize {
    (batches.iter())
        .filter(|b| kinds.iter().any(|k| b.label.starts_with(k)))
        .map(|b| b.matrices.len())
        .sum()
}

/// Both sides of every threshold: shadows off from level 1, a lower pixel
/// ratio at every level, solids, coast, forest and desert gone from level 2,
/// rivers gone at level 4.
#[test]
fn every_threshold_switches_shadows_resolution_and_decor() {
    let mut full = fixture::full_map(24, 16);
    for (i, d) in full.hex_state.iter_mut().enumerate() {
        if full.terrain[i] == vm::Terrain::Laka {
            d.nakladka = vm::Nakladka::Las;
        }
    }
    let compact = fixture::compact(&full).compact;
    let terrain = build_session_terrain(&compact, MapDetailQuality::High).expect("compact map");
    let fog = session_fog_sets(&compact, false).expect("fog off");
    let mut objects = SessionObjects::new(&compact).expect("session objects");
    let frame = SessionObjectsFrame {
        hex_state: full.hex_state.clone(),
        ..SessionObjectsFrame::default()
    };
    let ext = ExternalInputs {
        show_resource_deposit_overlay: true,
        lama_deposit_visible: true,
        zloze_hidden: std::collections::HashSet::new(),
        deposit_overlay_suppressed: std::collections::HashSet::new(),
        preserves_hill_relief: std::collections::HashSet::new(),
    };
    objects.sync(&frame, &ext, &fog).expect("sync");
    let quality = [MapDetailQuality::Medium, MapDetailQuality::High]
        .map(|q| QualityEffects::new(q, MapDetailQuality::High, 24, 16));
    let shown = |dist: f64| {
        let z = flags(dist, (24, 16)).1;
        let (mut batches, _) = session_map_batches(&terrain);
        retain_terrain_at_zoom(&mut batches, z.styled_decor);
        batches.extend(session_object_batches_with(
            &objects,
            &fog,
            &SessionDraw::from_zoom(&z),
        ));
        Shown {
            shadows: quality.map(|q| q.frame_effects(z.shadows, true).shadow.is_some()),
            pixel_ratio: [1.0, 2.0].map(|dpr| quality[1].zoom_pixel_ratio(dpr, z.pixel_ratio_mul)),
            solids: count(&batches, &["solid:"]),
            coast: count(&batches, &["coast:"]),
            forest: count(&batches, &["las:", "djungla:"]),
            desert: count(&batches, &["dune#", "oasis#"]),
            rivers: count(&batches, &[RIVER_LABEL]),
        }
    };
    let all = shown(0.0);
    assert!(
        [all.solids, all.coast, all.forest, all.desert, all.rivers]
            .iter()
            .all(|n| *n > 0),
        "every switched family on the map: {all:?}"
    );
    // Level: medium / high shadows, ratio at dpr 1 / 2, styled decor, rivers.
    let levels = [
        ([false, true], [1.0, 2.0], true, true),
        ([false, false], [1.0, 1.7], true, true),
        ([false, false], [1.0, 1.3], false, true),
        ([false, false], [1.0, 1.0], false, true),
        ([false, false], [0.75, 0.75], false, false),
    ];
    let want = |level: usize| {
        let (shadows, pixel_ratio, decor, rivers) = levels[level];
        let kept = |n: usize, on: bool| if on { n } else { 0 };
        Shown {
            shadows,
            pixel_ratio,
            solids: kept(all.solids, decor),
            coast: kept(all.coast, decor),
            forest: kept(all.forest, decor),
            desert: kept(all.desert, decor),
            rivers: kept(all.rivers, rivers),
        }
    };
    for (k, first) in (1..=4).zip(WEB_SWITCH) {
        assert_eq!(shown(below(first)), want(k - 1), "before threshold {k}");
        assert_eq!(shown(first), want(k), "after threshold {k}");
    }
}
