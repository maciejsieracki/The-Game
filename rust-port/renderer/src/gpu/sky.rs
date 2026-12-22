//! Sky clouds of the world map (R-CLAUDE-R3D-CHMURY-20261222).
//!
//! Web (pin `07d2fbd72`): `buildScene` in the `roblox` style calls
//! `addRobloxSkyDecor(scene, center.x, center.z, mapSpan, robloxLite)`
//! (`render/scene.ts:3071-3075`) with `center = mapCenter(...)` and
//! `mapSpan = mapMaxDim * R * 1.85` (`:3001-3002`). The clouds
//! (`render/robloxCity.ts:270-294`) are static: no animation, no movement,
//! the only quality switch is `robloxLite` (14 instead of 36 clouds). They are
//! added straight to the scene, so they are not hidden by the fog of war and
//! they do not follow the zoom LOD.
//!
//! Cloud shadows: none in the pin. The puff meshes keep three's default
//! `castShadow = false` (the only `castShadow = true` assignments in
//! `scene.ts` target terrain / decor instanced meshes) and their material is
//! transparent; [`super::effects::casts_shadow`] already excludes
//! transparent batches, so nothing is added to the shadow map here.
//!
//! The cloud model itself is [`crate::models::misc::add_roblox_sky_decor`];
//! this module only places it for a map and exports it as draw batches (one
//! single-instance transparent batch per puff, like the web meshes, so the
//! back-to-front sort of [`super::draw`] sees each puff).

use super::draw::MeshBatch;
use super::objects::scene_batches;
use crate::models::misc::add_roblox_sky_decor;
use crate::pick::hex::{map_center, HEX_R};

/// Label prefix of the cloud batches.
pub const SKY_LABEL: &str = "sky:cloud";

/// `mapSpan` of `buildScene` (`scene.ts:3001-3002`, `mapSpanForCam`).
#[must_use]
pub fn sky_map_span(width: u32, height: u32) -> f64 {
    f64::from(width.max(height)) * HEX_R * 1.85
}

/// Draw batches of `addRobloxSkyDecor` for a `width × height` map with
/// `robloxLite = lite`.
#[must_use]
pub fn sky_decor_batches(width: u32, height: u32, lite: bool) -> Vec<MeshBatch> {
    let (cx, cz) = map_center(width, height, HEX_R);
    let model = add_roblox_sky_decor(cx, cz, sky_map_span(width, height), lite);
    scene_batches(&model, SKY_LABEL)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cloud_batches_follow_the_web_counts() {
        let full = sky_decor_batches(24, 16, false);
        let lite = sky_decor_batches(24, 16, true);
        assert_eq!(full.len(), 36 * 5);
        assert_eq!(lite.len(), 14 * 5);
        for b in &full {
            assert!(b.label.starts_with(SKY_LABEL));
            assert!(b.material.transparent);
            assert!((b.material.opacity - 0.9).abs() < 1e-6);
            assert!(b.material.flat);
            assert_eq!(b.matrices.len(), 1);
            assert!(!super::super::effects::casts_shadow(b));
        }
    }

    #[test]
    fn clouds_sit_above_the_map_centre() {
        let span = sky_map_span(24, 16);
        assert!((span - 44.4).abs() < 1e-9);
        let (cx, cz) = map_center(24, 16, HEX_R);
        for b in sky_decor_batches(24, 16, false) {
            let m = b.matrices[0];
            let (x, y, z) = (f64::from(m[12]), f64::from(m[13]), f64::from(m[14]));
            assert!(y > 2.5 + span * 0.08 - 0.5, "cloud height {y}");
            assert!((x - cx).abs() < span, "x {x}");
            assert!((z - cz).abs() < span, "z {z}");
        }
    }
}
