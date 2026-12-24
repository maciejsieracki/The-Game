//! Clicks of the map that open, use or close the city panel
//! (R-CLAUDE-R3D-D2-PANEL-MIASTA-MONTAZ-20261224; web `main.ts:32423-32443`,
//! `:32634-32636` @07d2fbd72).
//!
//! The panel is an HTML panel of `main`, so the click goes there as an event:
//!
//! [`super::map_click::run_click`] -> [`CityPanelClick`] -> event
//! [`CITY_PANEL_EVENT`] -> `frontend-v2/src/controller/cityPanelMount.ts`,
//! which reads the city with `get_city_panel` and shows it.
//!
//! The other direction has no event of its own. `main` remembers and restores
//! the camera with [`super::camera::WindowInput::SaveFocus`] and
//! [`super::camera::WindowInput::RestoreFocus`], and between them
//! [`super::camera::CameraRig::city_panel_open`] is true.

use serde::Serialize;

/// Event for the `main` window; payload [`CityPanelClick`].
pub const CITY_PANEL_EVENT: &str = "map3d://city-panel";

/// It names the session, because `main` may show another one by then.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum CityPanelClick {
    /// An own city without units outside the garrison, nothing selected.
    Open {
        session_generation: u64,
        city_id: u64,
    },
    /// Any hex while the panel is open. `main` knows the city and its range:
    /// inside it the click is for a worker, outside it closes the panel.
    Hex {
        session_generation: u64,
        q: i32,
        r: i32,
    },
}
