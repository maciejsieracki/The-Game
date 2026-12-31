//! The view frame on the minimap of `main`
//! (R-CLAUDE-R3D-D2-MINIMAPA-KAMERA-20261230).
//!
//! The web page draws the minimap and the map together, so every frame it asks
//! its own camera for the rectangle of hexes in view (`renderLoop`,
//! `main.ts:44321-44324` @07d2fbd72). Here the camera lives in the 3D window
//! and the minimap in `main`:
//!
//! `CameraRig::take_minimap_view` -> [`MainEvent::Minimap`] ->
//! event [`VIEWPORT_EVENT`] -> `frontend-v2/src/controller/mapStateEvents.ts`
//! (`listenMinimapView`) -> the frame of `ui/minimapHud.ts`.
//!
//! The rectangle is computed here, as the web computes it from the same camera
//! values, and it goes out only when it (or the game) changes: a camera that
//! stands still or moves inside the same hexes sends nothing.
//!
//! [`MainEvent::Minimap`]: super::state_event::MainEvent::Minimap

use civ_renderer::camera::FocusState;
use civ_renderer::jsmath::js_tan;
use civ_renderer::pick::camera::{deg2rad, FOV_DEG};
use civ_renderer::pick::hex::{world_to_axial_hexutil, ClientRect, HEX_R};
use serde::Serialize;

/// Event for the `main` window; payload [`MinimapView`].
pub const VIEWPORT_EVENT: &str = "map3d://minimap-view";

/// `MinimapData.viewport`: a rectangle of hexes in axial `q`, `r`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
pub struct Viewport {
    pub x: i32,
    pub y: i32,
    pub w: i32,
    pub h: i32,
}

/// What the camera of the game `session_generation` sees; `viewport` is `None`
/// when the web draws no frame.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MinimapView {
    pub session_generation: u64,
    pub viewport: Option<Viewport>,
}

/// Web `computeViewport` (`map/minimap.ts` @07d2fbd72) for a camera that looks
/// at `focus` from `focus.dist` over a canvas of `rect` (`camera.aspect`), on a
/// map of `map_w` x `map_h` hexes. The tilt of the camera is not part of the
/// web formula.
#[must_use]
pub fn compute_viewport(
    (map_w, map_h): (u32, u32),
    focus: FocusState,
    rect: &ClientRect,
) -> Option<Viewport> {
    let aspect = rect.width / rect.height;
    let fov = FOV_DEG * deg2rad();
    let half_w = focus.dist * js_tan(fov / 2.0) * aspect;
    let half_h = focus.dist * js_tan(fov / 2.0);
    let top_left = world_to_axial_hexutil(focus.x - half_w, focus.z - half_h, HEX_R);
    let bottom_right = world_to_axial_hexutil(focus.x + half_w, focus.z + half_h, HEX_R);

    let last = |size: u32| i32::try_from(size).unwrap_or(i32::MAX) - 1;
    let min_q = top_left.q.min(bottom_right.q).max(0);
    let min_r = top_left.r.min(bottom_right.r).max(0);
    let max_q = top_left.q.max(bottom_right.q).min(last(map_w));
    let max_r = top_left.r.max(bottom_right.r).min(last(map_h));

    (max_q > min_q && max_r > min_r).then(|| Viewport {
        x: min_q,
        y: min_r,
        w: max_q - min_q + 1,
        h: max_r - min_r + 1,
    })
}
