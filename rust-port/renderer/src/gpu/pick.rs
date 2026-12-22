//! Picking on the GPU frame (R-CLAUDE-R3D-ETYKIETY-B): pixel of an
//! offscreen render → unit / city / hex / empty background.
//!
//! How the web picks (pin `07d2fbd72`, `gra/src/main.ts:2175-2192`):
//! `pickMapTarget(clientX, clientY)` raycasts the unit token models first
//! (`unitRenderer.pickUnitIdAt`, three `Raycaster.intersectObjects(roots,
//! true)` over the visible tokens, nearest hit wins) and returns the hex of
//! that unit; otherwise `pickHexAt` → `pixelToHex` (`input/picker.ts`) over
//! the terrain pick meshes, with the plane `y = 0` / `y = topYAt` fallback.
//! There is no separate city raycast: a city is found through its hex.
//! Sprites (labels, badges) are not pickable. No pixel tolerance: an exact
//! ray / triangle test.
//!
//! The port already has that chain on the CPU ([`crate::pick`], MAPA-KLIK-A:
//! [`pick_map_target`]). This module only maps a pixel of a `width × height`
//! GPU frame to the client coordinates of the same camera
//! ([`PickCamera::matrices`], the matrices the GPU pipeline is fed with via
//! [`super::camera_view_proj_wgpu`]) — pixel centre `(x + 0.5, y + 0.5)` in a
//! client rect `(0, 0, width, height)` — and classifies the web result:
//! - `Unit` when a token model is hit (priority 1, as the web);
//! - `City` when the picked hex holds a city (priority 2: the web selects a
//!   city through its hex);
//! - `Hex` for any other hex of the map;
//! - `Background` when the ray misses the map: no ray (empty rect), or the
//!   plane fallback lands on a hex that is not on the map (`topYAt = 0`,
//!   [`PickVia::PlaneCoarse`]). The web still returns that off-map hex; the
//!   port reports it as background so the caller does not select a
//!   non-existent tile.
//!
//! No window, no IPC: everything is a pure function of the camera, the
//! frame size and the pick scene.

use crate::pick::camera::PickCamera;
use crate::pick::hex::{ClientRect, HexCoord};
use crate::pick::terrain::TerrainPickScene;
use crate::pick::three::{Mat4, Vec3};
use crate::pick::{pick_map_target, HexPick, MapPick, PickVia, UnitPickModel};

/// What can be picked on the map.
#[derive(Clone, Copy, Debug)]
pub struct PickTargets<'a> {
    /// Pickable unit models ([`crate::map_units::MapUnitRenderer::pick_models`]).
    pub units: &'a [UnitPickModel],
    /// Hexes of the cities on the map (index = city index of the caller).
    pub city_hexes: &'a [HexCoord],
    /// Terrain pick scene ([`crate::pick::terrain::build_terrain_pick_scene`]).
    pub terrain: &'a TerrainPickScene,
}

/// Result of [`pick`].
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum GpuPick {
    /// A unit model is under the pixel.
    Unit {
        /// Index into [`PickTargets::units`].
        index: usize,
        /// Hex of that unit.
        hex: HexCoord,
    },
    /// The picked hex holds a city.
    City {
        /// Index into [`PickTargets::city_hexes`].
        index: usize,
        /// Its hex.
        hex: HexCoord,
    },
    /// A hex of the map without a city.
    Hex(HexPick),
    /// Nothing of the map under the pixel.
    Background,
}

impl GpuPick {
    /// The hex the web `pickMapTarget` would select (`None` for the
    /// background).
    #[must_use]
    pub fn hex(&self) -> Option<HexCoord> {
        match self {
            Self::Unit { hex, .. } | Self::City { hex, .. } => Some(*hex),
            Self::Hex(p) => Some(p.hex),
            Self::Background => None,
        }
    }
}

fn frame_rect(width: u32, height: u32) -> ClientRect {
    ClientRect {
        left: 0.0,
        top: 0.0,
        width: f64::from(width),
        height: f64::from(height),
    }
}

/// Pick at `screen_xy` (pixel coordinates of the frame, `(0, 0)` = top-left
/// corner of the top-left pixel; pass `x + 0.5` for a pixel centre) for the
/// camera the frame was rendered with.
#[must_use]
pub fn pick(
    screen_xy: [f64; 2],
    camera: &PickCamera,
    width: u32,
    height: u32,
    targets: &PickTargets<'_>,
) -> GpuPick {
    let m = camera.matrices(f64::from(width), f64::from(height));
    let Some(hit) = pick_map_target(
        &m,
        &frame_rect(width, height),
        screen_xy[0],
        screen_xy[1],
        targets.units,
        targets.terrain,
    ) else {
        return GpuPick::Background;
    };
    match hit {
        MapPick::Unit { index, hex } => GpuPick::Unit { index, hex },
        MapPick::Terrain(p) => {
            if p.via == PickVia::PlaneCoarse && targets.terrain.top_y_at(p.hex) <= 0.0 {
                return GpuPick::Background;
            }
            match targets.city_hexes.iter().position(|&h| h == p.hex) {
                Some(index) => GpuPick::City { index, hex: p.hex },
                None => GpuPick::Hex(p),
            }
        }
    }
}

/// World point → pixel coordinates of the frame (same projection as the
/// GPU pipeline); `None` behind the camera or outside the clip volume.
#[must_use]
pub fn project_to_pixel(
    world: Vec3,
    camera: &(impl super::draw::DrawCamera + ?Sized),
    width: u32,
    height: u32,
) -> Option<[f64; 2]> {
    let (cam_world, projection) = camera.view_matrices(width, height);
    let view_proj = Mat4::multiply(&projection, &cam_world.invert());
    let e = &view_proj.e;
    let (x, y, z) = (world.x, world.y, world.z);
    let cw = e[3] * x + e[7] * y + e[11] * z + e[15];
    if cw <= 0.0 {
        return None;
    }
    let nx = (e[0] * x + e[4] * y + e[8] * z + e[12]) / cw;
    let ny = (e[1] * x + e[5] * y + e[9] * z + e[13]) / cw;
    let nz = (e[2] * x + e[6] * y + e[10] * z + e[14]) / cw;
    if !(-1.0..=1.0).contains(&nz) {
        return None;
    }
    Some([
        (nx + 1.0) * 0.5 * f64::from(width),
        (1.0 - ny) * 0.5 * f64::from(height),
    ])
}
