//! LOD of the small model parts by camera distance: `render/smallPartLod.ts`
//! (`SmallPartLod.apply`, pin `07d2fbd72`), called every frame for unit tokens
//! and city models (`main.ts:44291`, `:44294`).
//!
//! A mesh of a token / city model whose projected diameter is below
//! [`MIN_PX`] is hidden. The cut-off uses the world size of a pixel rounded
//! to buckets of 12 % ([`BUCKET_BASE`]). Labels are never touched: the stat
//! plate is skipped by name (`smallPartLod.ts:103`), sprites and line loops
//! are not meshes (`:105`) and nodes with a `renderOrder` are left out
//! (`:106`). So at the far zoom limit the web shows the city badges and unit
//! plates without the models below them.
//!
//! The web keeps the result between frames (`appliedKey`) only as a cache;
//! the hidden set is a function of the inputs, so this port is stateless.

use super::draw::{BatchTopology, MeshBatch};
use super::objects::{city_batches, unit_batches};
use crate::jsmath::{js_log, js_pow, js_tan};
use crate::map_units::MapUnitRenderer;
use crate::models::cities::renderer::{CityRenderer, SceneObject};
use crate::pick::hex::js_round;
use crate::scene::Scene;
use std::collections::{HashMap, HashSet};

/// `BUCKET_BASE` (`smallPartLod.ts:19`).
pub const BUCKET_BASE: f64 = 1.12;
/// Default `minPx` of `applySmallPartLod` (`units.ts:5778`, `cities.ts:443`).
pub const MIN_PX: f64 = 3.0;

/// Smallest drawn part diameter in world units (`cutoff`,
/// `smallPartLod.ts:82-83`, `:99`) at camera distance `cam_dist`, vertical
/// field of view `fov_deg` and a viewport `viewport_h` CSS px tall.
#[must_use]
pub fn small_part_cutoff(cam_dist: f64, fov_deg: f64, viewport_h: f64) -> f64 {
    let world_per_px = (2.0 * cam_dist * js_tan((fov_deg * std::f64::consts::PI / 180.0) / 2.0))
        / viewport_h.max(1.0);
    let bucket = js_round(js_log(world_per_px.max(1e-6)) / js_log(BUCKET_BASE));
    MIN_PX * js_pow(BUCKET_BASE, bucket)
}

/// Radius of `geometry.boundingSphere` (three `computeBoundingSphere`: centre
/// of the bounding box, largest vertex distance).
pub(super) fn bounding_radius(positions: &[f32]) -> f64 {
    let mut lo = [f64::INFINITY; 3];
    let mut hi = [f64::NEG_INFINITY; 3];
    for p in positions.chunks_exact(3) {
        for k in 0..3 {
            lo[k] = lo[k].min(f64::from(p[k]));
            hi[k] = hi[k].max(f64::from(p[k]));
        }
    }
    positions
        .chunks_exact(3)
        .map(|p| {
            (0..3)
                .map(|k| {
                    let d = f64::from(p[k]) - (lo[k] + hi[k]) * 0.5;
                    d * d
                })
                .sum::<f64>()
        })
        .fold(0.0, f64::max)
        .sqrt()
}

/// Node index of a `scene_batches` label (`<label>#<node>[/g<slot>][~tag]`).
fn label_node(label: &str) -> Option<usize> {
    let tail = label.rsplit_once('#')?.1;
    let end = tail
        .find(|c: char| !c.is_ascii_digit())
        .unwrap_or(tail.len());
    tail[..end].parse().ok()
}

/// Drops from `batches` (the batches of `scene`) every mesh part below
/// `cutoff`, with the sub-tree under it (three skips the children of an
/// invisible object).
fn retain_parts(batches: &mut Vec<MeshBatch>, scene: &Scene, cutoff: f64) {
    let mut hidden: HashSet<usize> = HashSet::new();
    for b in batches.iter_mut() {
        let Some(node) = label_node(&b.label) else {
            continue;
        };
        if b.topology != BatchTopology::Triangles || scene.nodes[node].render_order != 0 {
            continue;
        }
        let mut scale = 1.0;
        let mut at = Some(node);
        while let Some(i) = at {
            let s = scene.nodes[i].scale;
            scale *= s.x.abs().max(s.y.abs()).max(s.z.abs());
            at = scene.nodes[i].parent;
        }
        // A merged mesh draws the prefix of its parts that pass the cut-off
        // (`setMergedPartsDrawn`, the parts are sorted by diameter).
        let merged = scene.nodes[node].mesh().and_then(|m| m.geo.merged_lod());
        if let Some(lod) = merged {
            let keep = lod
                .diam
                .iter()
                .take_while(|&&d| d * scale >= cutoff)
                .count();
            if keep == 0 {
                hidden.insert(node);
            } else if keep < lod.diam.len() {
                b.indices.truncate(lod.ends[keep - 1] as usize);
            }
        } else if bounding_radius(&b.positions) * scale * 2.0 < cutoff {
            hidden.insert(node);
        }
    }
    batches.retain(|b| {
        let mut at = label_node(&b.label);
        while let Some(i) = at {
            if hidden.contains(&i) {
                return false;
            }
            at = scene.nodes[i].parent;
        }
        true
    });
}

/// Splits `batches` by their `<prefix><id>` label and applies the LOD to each
/// model of `models`.
fn retain_models<'a>(
    batches: Vec<MeshBatch>,
    models: impl Iterator<Item = (String, &'a Scene)>,
    cutoff: f64,
) -> Vec<MeshBatch> {
    let scenes: HashMap<String, &Scene> = models.collect();
    let mut out = Vec::with_capacity(batches.len());
    let mut rest = batches.into_iter().peekable();
    while let Some(first) = rest.next() {
        let owner = |b: &MeshBatch| b.label.rsplit_once('#').map(|(o, _)| o.to_owned());
        let id = owner(&first);
        let mut own = vec![first];
        while let Some(b) = rest.next_if(|b| owner(b) == id) {
            own.push(b);
        }
        if let Some(scene) = id.and_then(|id| scenes.get(&id)) {
            retain_parts(&mut own, scene, cutoff);
        }
        out.extend(own);
    }
    out
}

/// [`unit_batches`] after `unitRenderer.applySmallPartLod` with the cut-off
/// of [`small_part_cutoff`].
#[must_use]
pub fn unit_batches_lod(units: &MapUnitRenderer, cutoff: f64) -> Vec<MeshBatch> {
    retain_models(
        unit_batches(units),
        units.tokens().map(|t| (format!("unit:{}", t.id), &t.model)),
        cutoff,
    )
}

/// [`city_batches`] after `cityRenderer.applySmallPartLod` with the cut-off
/// of [`small_part_cutoff`].
#[must_use]
pub fn city_batches_lod(cities: &CityRenderer, cutoff: f64) -> Vec<MeshBatch> {
    retain_models(
        city_batches(cities),
        cities.scene().iter().filter_map(|o| match o {
            SceneObject::City(c) => Some((format!("city:{}", c.city_id), &c.model)),
            SceneObject::Outline(_) => None,
        }),
        cutoff,
    )
}
