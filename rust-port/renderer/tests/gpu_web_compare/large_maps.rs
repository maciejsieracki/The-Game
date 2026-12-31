//! Scenes of the large-map simplifications
//! (R-CLAUDE-R3D-D1-MAPA-DUZA-UPROSZCZENIA-20261230): one map on each side of
//! every hex-count threshold of the web pin `07d2fbd72`
//! (`mapRenderStyle.ts:50-54`), drawn close up on a river mouth.
//!
//! | scene | hexes | detail | expected |
//! |---|---|---|---|
//! | `lite_medium_at` | 3000 | medium | full (`> 3000` is lite) |
//! | `lite_medium_above` | 3002 | medium | lite |
//! | `lite_large_at` | 8000 | high | full (`> 8000` is lite) |
//! | `lite_large_above` | 8001 | high | lite |
//! | `river_fast_below` | 31992 | high | river meshes per river |
//! | `river_fast_at` | 32000 | high | river meshes batched (`>= 32000`) |
//!
//! (3001 is prime, so no rectangle has exactly 3001 hexes; the exact
//! neighbours of every threshold are compared in `tests/large_map_simplify.rs`.)
//!
//! `scene.json` `simplify` carries the drawn objects of the Rust frame: coast
//! layers (instances and strip height), cloud puffs, river meshes and river
//! triangles. `entry.ts` (`checkSimplify`) compares them with the scene graph
//! of the web `buildScene`, so a difference that no pixel shows (strip height,
//! river batching) still fails the scene.

use civ_renderer::gpu::{MeshBatch, RIVER_LABEL, SKY_LABEL};
use civ_renderer::terrain::coast::CoastLayerKind;
use civ_renderer::terrain::MapDetailQuality;

use super::{hex_box, roi_json, WebInitialCamera};

/// `camDist` of the close-up (world units): about 8 hexes across the frame.
pub const CAM_DIST: f64 = 9.0;

/// One large-map scene.
pub struct LargeScene {
    pub name: &'static str,
    pub width: u32,
    pub height: u32,
    pub detail: MapDetailQuality,
}

const fn scene(
    name: &'static str,
    width: u32,
    height: u32,
    detail: MapDetailQuality,
) -> LargeScene {
    LargeScene {
        name,
        width,
        height,
        detail,
    }
}

const SCENES: [LargeScene; 6] = [
    scene("lite_medium_at", 60, 50, MapDetailQuality::Medium),
    scene("lite_medium_above", 38, 79, MapDetailQuality::Medium),
    scene("lite_large_at", 100, 80, MapDetailQuality::High),
    scene("lite_large_above", 127, 63, MapDetailQuality::High),
    scene("river_fast_below", 248, 129, MapDetailQuality::High),
    scene("river_fast_at", 200, 160, MapDetailQuality::High),
];

/// The large-map scene called `name`.
pub fn find(name: &str) -> Option<&'static LargeScene> {
    SCENES.iter().find(|s| s.name == name)
}

/// Shallow hexes around the mouth of the first main river of the fixture
/// (column `width / 3`, row `height - 2`): pool, sea edges, delta lagoon and
/// tongue; plus the dry hex above with its sand strip.
pub fn focus(s: &LargeScene) -> Vec<(i32, i32)> {
    let q = i32::try_from(s.width).unwrap() / 3;
    let shore = i32::try_from(s.height).unwrap() - 2;
    vec![(q - 2, shore), (q, shore), (q + 2, shore), (q, shore - 1)]
}

/// Hex boxes around the focus: the same rectangles on both sides of a
/// threshold, covering the sea edges and the tongue of the full coast, so an
/// edge drawn (or missing) by one side only falls inside one of them.
pub fn rois(s: &LargeScene, cam: &WebInitialCamera) -> Vec<serde_json::Value> {
    let q = i32::try_from(s.width).unwrap() / 3;
    let shore = i32::try_from(s.height).unwrap() - 2;
    let mut hexes = focus(s);
    hexes.extend([
        (q - 1, shore),
        (q + 1, shore),
        (q, shore + 1),
        (q - 1, shore + 1),
    ]);
    hexes
        .into_iter()
        .map(|(q, r)| roi_json(&format!("large@{q},{r}"), hex_box((q, r), cam)))
        .collect()
}

/// Height of the geometry of one batch (all instances share it).
fn height(b: &MeshBatch) -> f64 {
    let ys = b.positions.iter().skip(1).step_by(3);
    let (lo, hi) = ys.fold((f32::MAX, f32::MIN), |(lo, hi), &y| (lo.min(y), hi.max(y)));
    f64::from(hi) - f64::from(lo)
}

/// The drawn objects that the thresholds switch, counted from the batches of
/// the Rust frame.
pub fn draw_counts(batches: &[MeshBatch]) -> serde_json::Value {
    let coast: Vec<serde_json::Value> = CoastLayerKind::ORDER
        .iter()
        .filter_map(|kind| {
            let label = format!("coast:{}", kind.web_name());
            let b = batches.iter().find(|b| b.label == label)?;
            Some(serde_json::json!({
                "coast": kind.web_name(),
                "instances": b.matrices.len(),
                "height": height(b),
            }))
        })
        .collect();
    let clouds: usize = batches
        .iter()
        .filter(|b| b.label.starts_with(SKY_LABEL))
        .map(|b| b.matrices.len())
        .sum();
    let rivers: Vec<&MeshBatch> = batches
        .iter()
        .filter(|b| b.label.starts_with(RIVER_LABEL))
        .collect();
    let river_triangles: usize = rivers.iter().map(|b| b.indices.len() / 3).sum();
    serde_json::json!({
        "coast": coast,
        "clouds": clouds,
        "riverMeshes": rivers.len(),
        "riverTriangles": river_triangles,
    })
}
