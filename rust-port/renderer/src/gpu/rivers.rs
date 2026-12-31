//! River ribbons on the GPU (R-CLAUDE-R3D-RZEKI-GPU-20261222): the river
//! meshes of [`crate::rivers::build_river_ribbons`] (pin `07d2fbd72`,
//! `gra/src/render/scene.ts:2860-2995`) drawn through the shared mesh
//! pipeline of [`super::draw`].
//!
//! Web behaviour reproduced here:
//! - one `THREE.Mesh` per river entry (`flushRiverBucket`, `riverLod.ts:100-130`)
//!   with `castShadow = receiveShadow = false` and the entry `renderOrder`
//!   (land 55, mouths 58, estuary funnels 50); one [`MeshBatch`] per entry;
//! - materials (`scene.ts:2005-2029`): `riverWaterMat` Lambert
//!   `palette.river`, `emissive 0x2288dd × emissiveIntensity 0.65`,
//!   `DoubleSide`, `polygonOffset 2/2`, `fog: false`; `coastDeltaMat` Lambert
//!   `styleTerrainColor(PlytkieMorze)`, `DoubleSide`, `fog: false`
//!   ([`crate::rivers::river_material`]); three multiplies `emissive` by
//!   `emissiveIntensity` in the shader, so the batch emissive is the product;
//!   the `river:` label prefix is in [`super::effects::NO_FOG_LABELS`] and in
//!   [`super::effects::WEB_SHADOW_FLAGS`] (no cast, no receive);
//! - the fog of war of `applyZoomLodDecor` (`scene.ts:3431-3508`): with the
//!   fog inactive every ribbon is full; otherwise single ribbons
//!   (`pointHex`) and merged land batches (`segPointHex`) get their index
//!   rebuilt without the quads touching a hidden hex
//!   (`buildRiverRibbonFogIndex` / `buildMergedRiverFogIndex`), mouths and
//!   deltas are shown or hidden whole (`mergedRiverVisibleInFog`); an entry
//!   left without quads is not drawn (`hasVisibleQuads`).
//!
//! Not here: the zoom LOD flag `zoomFlags.rivers` (rivers hidden from LOD
//! level 3, [`crate::decor::river_lod::rivers_visible_at_lod`]) — the caller
//! drops the batches when its zoom level hides rivers; the river reveal keys
//! of `setFog` are passed in by the caller.

use std::collections::HashSet;

use super::draw::{geometry_bounds_center, BatchTopology, MeshBatch};
use super::objects::batch_material;
use crate::decor::river_lod::{
    build_merged_river_fog_index, build_river_ribbon_fog_index, merged_river_visible_in_fog,
};
use crate::pick::hex::HexCoord;
use crate::rivers::{river_material, RiverEntry, RiverMaterialKind, RiverRibbons};
use crate::view::{FogSets, MapScene};

/// Label prefix of every river batch.
pub const RIVER_LABEL: &str = "river:";

/// Identity world matrix (river geometry is in world space).
const IDENTITY: [f32; 16] = [
    1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0,
];

/// Fog state of the river pass (`setFog` → `applyZoomLodDecor`).
#[derive(Clone, Debug, Default)]
pub struct RiverFog<'a> {
    /// `lastAnyHidden`: the fog is on and at least one hex is hidden.
    pub active: bool,
    /// `isHidden(k)` inputs: visible and explored hexes as `"q,r"`.
    pub visible: HashSet<String>,
    /// Explored (or visible) hexes as `"q,r"`.
    pub explored: HashSet<String>,
    /// `lastRiverRevealKeys` (`opts.riverRevealKeys` of `setFog`).
    pub reveal: Option<&'a HashSet<String>>,
}

impl<'a> RiverFog<'a> {
    /// No fog: every ribbon drawn in full.
    #[must_use]
    pub fn off() -> Self {
        Self::default()
    }

    /// River fog of the session [`FogSets`] over the map hexes `all_hexes`
    /// (`lastAnyHidden = anyHidden && !landReveal`, `scene.ts:3654`).
    #[must_use]
    pub fn from_sets(
        fog: &FogSets,
        all_hexes: impl IntoIterator<Item = HexCoord>,
        land_reveal: bool,
        reveal: Option<&'a HashSet<String>>,
    ) -> Self {
        let key = |h: &HexCoord| format!("{},{}", h.q, h.r);
        let visible: HashSet<String> = fog.visible.iter().map(key).collect();
        let explored: HashSet<String> = fog.explored.iter().map(key).collect();
        let any_hidden = fog.fog_on
            && all_hexes
                .into_iter()
                .any(|h| !fog.visible.contains(&h) && !fog.explored.contains(&h));
        Self {
            active: any_hidden && !land_reveal,
            visible,
            explored,
            reveal,
        }
    }

    /// `isHidden(k)` (`scene.ts:3256`).
    #[must_use]
    pub fn is_hidden(&self, k: &str) -> bool {
        self.active && !self.visible.contains(k) && !self.explored.contains(k)
    }

    /// `riverHidden(k)` (`scene.ts:3432-3433`).
    #[must_use]
    pub fn river_hidden(&self, k: &str) -> bool {
        self.is_hidden(k) && !self.reveal.is_some_and(|r| r.contains(k))
    }
}

/// Index of `entry` under `fog` (`applyZoomLodDecor`), `None` when the entry
/// is not drawn.
pub(super) fn entry_index(entry: &RiverEntry, fog: &RiverFog<'_>) -> Option<Vec<u32>> {
    let g = &entry.geometry;
    let full = g.indices.clone().unwrap_or_else(|| {
        let n = u32::try_from(g.positions.len() / 3).unwrap_or(0);
        (0..n).collect()
    });
    if !fog.active {
        return (!full.is_empty()).then_some(full);
    }
    let hidden = |k: &str| fog.river_hidden(k);
    let idx = if let Some(ph) = entry.point_hex.as_ref().filter(|p| p.len() >= 2) {
        let ph: Vec<&str> = ph.iter().map(String::as_str).collect();
        build_river_ribbon_fog_index(&ph, &hidden)
    } else if let (None, Some(segs)) = (&entry.point_hex, &entry.seg_point_hex) {
        let segs: Vec<Vec<&str>> = segs
            .iter()
            .map(|s| s.iter().map(String::as_str).collect())
            .collect();
        build_merged_river_fog_index(&segs, &hidden)
    } else {
        let is_hidden = |k: &str| fog.is_hidden(k);
        if !merged_river_visible_in_fog(true, fog.reveal, &is_hidden, entry.hex_keys.iter()) {
            return None;
        }
        full
    };
    (!idx.is_empty()).then_some(idx)
}

/// Label of the river batch `i` (`"river:water#3"`, `"river:delta#7"`).
#[must_use]
pub fn river_label(i: usize, kind: RiverMaterialKind) -> String {
    let k = match kind {
        RiverMaterialKind::Water => "water",
        RiverMaterialKind::CoastDelta => "delta",
    };
    format!("{RIVER_LABEL}{k}#{i}")
}

/// Draw batches of the river ribbons under `fog`, in the web scene insertion
/// order (land ribbons, then mouths).
#[must_use]
pub fn river_batches(ribbons: &RiverRibbons, fog: &RiverFog<'_>) -> Vec<MeshBatch> {
    let entries = ribbons.entries.iter().enumerate();
    entries
        .filter_map(|(i, entry)| entry_batch(i, entry, entry_index(entry, fog)?))
        .collect()
}

/// The draw batch of ribbon `i` with the fogged index `indices`.
#[allow(clippy::cast_possible_truncation)] // emissive intensity f64 → f32 GPU colour
pub(super) fn entry_batch(i: usize, entry: &RiverEntry, indices: Vec<u32>) -> Option<MeshBatch> {
    let rm = river_material(entry.material);
    let mut material = batch_material(&rm.material)?;
    let k = rm.emissive_intensity as f32;
    material.emissive = material.emissive.map(|c| c * k);
    let g = &entry.geometry;
    let n = g.positions.len() / 3;
    Some(MeshBatch {
        label: river_label(i, entry.material),
        positions: g.positions.clone(),
        vertex_colors: vec![1.0; n * 3],
        normals: if g.normals.len() == g.positions.len() {
            g.normals.clone()
        } else {
            Vec::new()
        },
        uvs: Vec::new(),
        indices,
        topology: BatchTopology::Triangles,
        texture: None,
        matrices: vec![IDENTITY],
        colors: vec![rm.material.linear_color().to_f32()],
        material,
        render_order: entry.render_order,
        group_order: 0,
        sort_center: geometry_bounds_center(&g.positions),
        sort_point: None,
    })
}

/// River batches of a `RenderClient` [`MapScene`] (the 3D window path,
/// R-CLAUDE-R3D-RZEKI-OKNO-LOD): `ribbons` of the static map under the fog
/// of the last applied frame (`landReveal`, `riverRevealKeys`), over the map
/// hexes `all_hexes` (`lastAnyHidden`). Empty while `zoom_rivers`
/// (`zoomFlags.rivers`) is off; before the first frame the ribbons are drawn
/// in full (`lastAnyHidden = false`).
#[must_use]
pub fn map_scene_river_batches(
    ribbons: &RiverRibbons,
    scene: &MapScene,
    all_hexes: &[HexCoord],
    zoom_rivers: bool,
) -> Vec<MeshBatch> {
    if !zoom_rivers {
        return Vec::new();
    }
    river_batches(ribbons, &map_scene_river_fog(scene, all_hexes))
}

/// The river fog of the last frame applied to `scene` over the map hexes
/// `all_hexes`; none before the first frame.
pub(super) fn map_scene_river_fog<'a>(scene: &'a MapScene, all_hexes: &[HexCoord]) -> RiverFog<'a> {
    match scene.last_fog() {
        Some((sets, land_reveal)) => RiverFog::from_sets(
            sets,
            all_hexes.iter().copied(),
            land_reveal,
            scene.last_river_reveal_keys(),
        ),
        None => RiverFog::off(),
    }
}
