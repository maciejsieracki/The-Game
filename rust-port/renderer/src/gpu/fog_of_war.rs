//! Fog of war on the GPU (R-CLAUDE-R3D-MGLA-WOJNY-A): the three fog states of
//! the web world map applied to the terrain draw list.
//!
//! Pin `07d2fbd72`, `render/scene.ts`:
//! - prisms: `setFog` (`:3526-3637`), already ported as
//!   [`TerrainScene::set_fog`] — unknown → `ZERO_MATRIX`, explored →
//!   `baseColor × FOG_EXPLORED_BRIGHTNESS` (0.175), visible → base colour;
//!   roblox: water prisms hidden while the ocean backdrop is shown;
//! - mountain / hill solids and the instanced coast (water / sand):
//!   `applyZoomLodDecor` → `applyTerrainFog` (`:3283-3305, 3373-3386`):
//!   `fogBrightnessForHex` (`render/fogDim.ts:17-26`) `<= 0` →
//!   `ZERO_MATRIX`, otherwise the original matrix and
//!   `setColorAt(i, (bri, bri, bri))` (the instance colour is *replaced* by
//!   the brightness, the material colour stays);
//! - ocean plane and world frame visible only with `showOceanBackdrop`, and
//!   `scene.background = showOceanBackdrop ? palette.deepOcean :
//!   FOG_HIDDEN_COLOR` (`:3642-3650`).
//!
//! Water in the pin has no animation (no time uniform in `render/`): water is
//! the `Morze` / `PlytkieMorze` / `Wybrzeze` prisms, the coast layers
//! (`coastWaterMaterial` / `coastSandMaterial`) and the deep-ocean backdrop,
//! all built by [`crate::terrain::build_terrain`] with the pin colours; this
//! module only adds their fog. The atmospheric `scene.fog = null` while the
//! backdrop is hidden belongs to [`super::effects`] and is not drawn here
//! (the session map pass has no scene fog).

use std::collections::HashSet;

use super::effects::FrameEffects;
use super::terrain::{terrain_batches, TerrainBatch};
use crate::pick::hex::HexCoord;
use crate::terrain::{
    zero_matrix, TerrainScene, FOG_EXPLORED_BRIGHTNESS, FOG_HIDDEN_HEX, PALETTE_DEEP_OCEAN,
};
use crate::view::MapScene;

/// The fog of war of one frame (`setFog(visible, explored, { landReveal })`).
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct FogOfWar {
    /// `false`: no fog (`fogActive = false`, every hex at full brightness).
    pub active: bool,
    /// Visible hexes.
    pub visible: HashSet<HexCoord>,
    /// Explored hexes (contains the visible ones, `addExplored`).
    pub explored: HashSet<HexCoord>,
    /// `landReveal` (dev key `M`).
    pub land_reveal: bool,
}

impl FogOfWar {
    /// `fogBrightnessForHex` (`render/fogDim.ts:17-26`): 1 visible (or fog
    /// off), [`FOG_EXPLORED_BRIGHTNESS`] explored, 0 unknown.
    #[must_use]
    pub fn brightness(&self, h: HexCoord) -> f64 {
        if !self.active || self.visible.contains(&h) {
            1.0
        } else if self.explored.contains(&h) {
            FOG_EXPLORED_BRIGHTNESS
        } else {
            0.0
        }
    }
}

/// `FOG_HIDDEN_COLOR` (`0x0b0d12`) as an sRGB clear colour in `0..=1`
/// (`scene.background` while the ocean backdrop is hidden).
#[must_use]
pub fn fog_hidden_clear_color() -> [f64; 4] {
    hex_clear(FOG_HIDDEN_HEX)
}

/// `palette.deepOcean` (`0x487892`) as an sRGB clear colour in `0..=1`
/// (`scene.background` while the ocean backdrop is shown, `scene.ts:3649-3651`).
#[must_use]
pub fn deep_ocean_clear_color() -> [f64; 4] {
    hex_clear(PALETTE_DEEP_OCEAN)
}

fn hex_clear(c: u32) -> [f64; 4] {
    [
        f64::from((c >> 16) & 0xff) / 255.0,
        f64::from((c >> 8) & 0xff) / 255.0,
        f64::from(c & 0xff) / 255.0,
        1.0,
    ]
}

/// `scene.fog = showOceanBackdrop ? sceneFog : null` (`scene.ts:3652`): the
/// frame effects with the scene fog dropped while the backdrop is hidden.
#[must_use]
pub fn backdrop_scene_fog(effects: &FrameEffects, show_ocean_backdrop: bool) -> FrameEffects {
    let mut out = *effects;
    if !show_ocean_backdrop {
        out.fog = None;
    }
    out
}

/// Applies the prism fog ([`TerrainScene::set_fog`]) and returns
/// `showOceanBackdrop`.
pub fn apply_fog_of_war(scene: &mut TerrainScene, fog: &FogOfWar) -> bool {
    if fog.active {
        scene.set_fog(&fog.visible, &fog.explored, fog.land_reveal)
    } else {
        // Fog off: `ALL_KEYS` for both sets (`main.ts:13506-13513`).
        let all: HashSet<HexCoord> = scene.blended_hex.iter().map(|(h, _)| *h).collect();
        scene.set_fog(&all, &all, fog.land_reveal)
    }
}

#[allow(clippy::cast_possible_truncation)] // f64 → f32 for the GPU buffer
fn dim(base: [f64; 3], bri: f64) -> [f32; 3] {
    [
        (base[0] * bri) as f32,
        (base[1] * bri) as f32,
        (base[2] * bri) as f32,
    ]
}

/// `applyTerrainFog` on one batch: per instance hex `hexes[i]`, material
/// colour `material`.
fn terrain_fog(batch: &mut TerrainBatch, hexes: &[HexCoord], material: [f64; 3], fog: &FogOfWar) {
    let zero = zero_matrix();
    for (i, h) in hexes.iter().enumerate() {
        let bri = fog.brightness(*h);
        if bri <= 0.0 {
            if let Some(m) = batch.matrices.get_mut(i) {
                *m = zero;
            }
        } else if let Some(c) = batch.colors.get_mut(i) {
            *c = dim(material, bri);
        }
    }
}

/// Draw list of a terrain scene under the fog of war. `scene` must already
/// carry the prism fog ([`apply_fog_of_war`]); `show_ocean_backdrop` is its
/// result. Solids and coast layers get `applyTerrainFog`, the backdrop is
/// dropped while hidden.
#[must_use]
pub fn fog_of_war_batches(
    scene: &TerrainScene,
    fog: &FogOfWar,
    show_ocean_backdrop: bool,
) -> Vec<TerrainBatch> {
    let mut out = terrain_batches(scene);
    if !show_ocean_backdrop {
        out.retain(|b| !b.label.starts_with("backdrop:"));
    }
    for b in &mut out {
        if let Some(v) = b.label.strip_prefix("solid:gora") {
            if let Some(l) = scene.gora.iter().find(|l| v == l.variant.to_string()) {
                terrain_fog(b, &l.hexes, [1.0; 3], fog);
            }
        } else if let Some(v) = b.label.strip_prefix("solid:wzgorze") {
            if let Some(l) = scene.wzgorze.iter().find(|l| v == l.variant.to_string()) {
                terrain_fog(b, &l.hexes, [1.0; 3], fog);
            }
        } else if let Some(name) = b.label.strip_prefix("coast:") {
            if let Some((_, l)) = scene.coast.iter().find(|(k, _)| k.web_name() == name) {
                terrain_fog(b, &l.hexes, l.material_color, fog);
            }
        }
    }
    out
}

/// Terrain draw list of a [`MapScene`] (the `RenderClient` scene of the
/// native 3D window, R-CLAUDE-R3D-TEREN-NATYWNY): the prisms already carry
/// `setFog` from [`MapScene::apply`]; this adds `applyTerrainFog` to the
/// solids and coast and drops the backdrop while `showOceanBackdrop` is
/// `false` (`scene.ts:3283-3305, 3373-3386, 3642-3650`). Before the first
/// frame (no fog yet) it is the plain [`terrain_batches`].
#[must_use]
pub fn map_scene_terrain_batches(scene: &MapScene) -> Vec<TerrainBatch> {
    match scene.last_fog() {
        Some((sets, land_reveal)) => {
            let fog = FogOfWar {
                active: sets.fog_on,
                visible: sets.visible.clone(),
                explored: sets.explored.clone(),
                land_reveal,
            };
            fog_of_war_batches(scene.terrain(), &fog, scene.show_ocean_backdrop())
        }
        None => terrain_batches(scene.terrain()),
    }
}

/// `scene.background` of a [`MapScene`] frame: `backdrop_clear` while the
/// ocean backdrop is shown, else [`fog_hidden_clear_color`]
/// (`scene.ts:3642-3650`).
#[must_use]
pub fn map_scene_clear_color(scene: &MapScene, backdrop_clear: [f64; 4]) -> [f64; 4] {
    if scene.show_ocean_backdrop() {
        backdrop_clear
    } else {
        fog_hidden_clear_color()
    }
}

/// `scene.background` of a [`MapScene`] frame as in the web:
/// `palette.deepOcean` while the ocean backdrop is shown, else
/// `FOG_HIDDEN_COLOR` (`scene.ts:3649-3651`).
#[must_use]
pub fn map_scene_background(scene: &MapScene) -> [f64; 4] {
    map_scene_clear_color(scene, deep_ocean_clear_color())
}

/// Number of instances drawn (non-zero matrices) over `batches`.
#[must_use]
pub fn drawn_instances(batches: &[TerrainBatch]) -> usize {
    let zero = zero_matrix();
    batches
        .iter()
        .map(|b| b.matrices.iter().filter(|m| **m != zero).count())
        .sum()
}

#[cfg(test)]
mod background_tests {
    use super::*;
    use crate::gpu::effects::{QualityTier, SceneFog};

    #[test]
    fn deep_ocean_clear_is_palette_deep_ocean() {
        let c = deep_ocean_clear_color();
        let px = c.map(|v| (v * 255.0).round() as u32);
        assert_eq!(px, [0x48, 0x78, 0x92, 0xff]);
        assert_ne!(c, fog_hidden_clear_color());
    }

    #[test]
    fn scene_fog_follows_the_ocean_backdrop() {
        let fx = FrameEffects::web_roblox(QualityTier::Medium, 24, 16);
        assert_eq!(fx.fog, Some(SceneFog::web_roblox(24, 16)));
        assert_eq!(backdrop_scene_fog(&fx, true), fx);
        let hidden = backdrop_scene_fog(&fx, false);
        assert_eq!(hidden.fog, None, "scene.fog = null (scene.ts:3652)");
        assert_eq!(hidden.shadow, fx.shadow);
        assert_eq!(hidden.aces_exposure, fx.aces_exposure);
    }
}
