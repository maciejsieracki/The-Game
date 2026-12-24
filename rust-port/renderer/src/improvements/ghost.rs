//! Build-mode ghost of the world map (R-CLAUDE-R3D-D1-SCENY-NAKLADKI-20261224):
//! the translucent building under the cursor. Pin `07d2fbd72`, `gra/src/main.ts`:
//! - `applyGhostMaterial` (`:15712-15725`) → [`apply_ghost_material`];
//! - `showGhostImprovement` (`:15816-15844`) → [`improvement_ghost`], only on a
//!   hex the improvement may stand on (the caller checks `ok`, `:15827-15828`);
//! - `showGhostCity` (`:15846-15863`) → [`city_ghost`], on every hex of the
//!   start reveal, in another colour where the city may not be founded.
//!
//! A wonder has no ghost model (`:15888-15894`, only the HTML chip).

use super::sync::{
    build_improvement_visual, improvement_mesh_placement, improvement_relief_sampler,
    merged_improvement_layers, ExternalInputs, HexObjectsInput, IMPROVEMENT_OWNER_COL,
    SURFACE_LIFT,
};
use crate::core::bronze::BronzeCiv;
use crate::models::cities::renderer::terrain_top_y;
use crate::models::cities::settlement::build_settlement_model;
use crate::models::improvements::registry::{SectorRelief, SECTOR_R_ELEVATED};
use crate::pick::hex::{axial_to_world, HexCoord, HEX_R};
use crate::pick::terrain::Terrain;
use crate::scene::{MaterialKind, Scene};
use crate::terrain::color::Color;

/// `c.opacity = valid ? 0.52 : 0.32` (`main.ts:15715`).
pub const GHOST_OPACITY: [f64; 2] = [0.32, 0.52];
/// `emissive.set(valid ? 0x224422 : 0x552222)` (`main.ts:15717`).
pub const GHOST_EMISSIVE: [u32; 2] = [0x55_2222, 0x22_4422];

/// `applyGhostMaterial(g, valid)`: every material translucent, without depth
/// writes, tinted by its emissive colour; no mesh casts a shadow.
/// `receiveShadow` stays as the builder set it.
pub fn apply_ghost_material(ghost: &mut Scene, valid: bool) {
    let k = usize::from(valid);
    for m in &mut ghost.materials {
        m.transparent = true;
        m.opacity = GHOST_OPACITY[k];
        m.depth_write = false;
        // `'emissive' in c`
        if matches!(
            m.kind,
            MaterialKind::Lambert
                | MaterialKind::Toon
                | MaterialKind::Phong
                | MaterialKind::Standard
                | MaterialKind::Physical
        ) {
            m.emissive = Color::from_hex(GHOST_EMISSIVE[k]);
        }
    }
    for n in &mut ghost.nodes {
        n.cast_shadow = false;
    }
}

/// The group of `showGhostImprovement(q, r)` for the improvement `key` on
/// `hex`: the layers already there plus `key`, on the relief, with the road
/// mask `hex.road_mask`; not merged (`collapseToMergedMesh` is not called).
/// `ext.preserves_hill_relief` must speak of these preview layers.
#[must_use]
pub fn improvement_ghost(
    hex: &HexObjectsInput,
    key: &str,
    seed: i32,
    ext: &ExternalInputs,
) -> Scene {
    let mut preview = merged_improvement_layers(hex);
    if !preview.iter().any(|k| k == key) {
        preview.push(key.to_owned());
    }
    let sampler = improvement_relief_sampler(hex, &preview, seed, ext);
    let surface = sampler.map(|s| move |x: f64, z: f64| s.sample(x, z));
    let relief = match &surface {
        Some(f) => SectorRelief {
            sector_r: Some(SECTOR_R_ELEVATED),
            surface_y: Some(f as &dyn Fn(f64, f64) -> f64),
        },
        None => SectorRelief::default(),
    };
    let layers: Vec<&str> = preview.iter().map(String::as_str).collect();
    let mut g = build_improvement_visual(&layers, &relief, hex.road_mask);
    let (x, z) = axial_to_world(hex.coord, HEX_R);
    let y = improvement_mesh_placement(hex, &preview);
    g.root_mut().set_pos(x, y, z);
    apply_ghost_material(&mut g, true);
    g
}

/// The group of `showGhostCity(q, r)`: `buildSettlementModel(era, civ, 1,
/// 0xffd54a, false)` at `topYAt(q, r) + 0.01`; `valid` =
/// `canFoundPlayerCityAt(q, r).ok`.
#[must_use]
pub fn city_ghost(era: f64, civ: BronzeCiv, at: HexCoord, terrain: Terrain, valid: bool) -> Scene {
    let mut g = build_settlement_model(era, civ, 1.0, IMPROVEMENT_OWNER_COL, false);
    let (x, z) = axial_to_world(at, HEX_R);
    g.root_mut()
        .set_pos(x, terrain_top_y(terrain) + SURFACE_LIFT, z);
    apply_ghost_material(&mut g, valid);
    g
}
