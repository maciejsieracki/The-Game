//! The interface state of the map: `main` owns it, this window draws the map
//! from it (R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224; web pin `07d2fbd72`).
//!
//! `frontend-v2/src/controller/mapUiState.ts` sends the whole [`MapUi`] with
//! the command `gpu3d_input` after every change. A new session starts from
//! the web values in both windows (`resetMapOverlayToggleDefaults`,
//! `main.ts:15451-15457`), so nothing is sent for them. The hovered badge is
//! known only here, so it is not in the message.

use civ_renderer::view::MapUiState;
use civ_view_model::CityId;
use serde::{Deserialize, Deserializer};

use super::scene::SessionScene;

/// Payload of [`super::camera::WindowInput::MapUi`]; every field is required.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct MapUi {
    /// The session the state belongs to.
    pub session_generation: u64,
    /// `territoryBorderVisible` (`main.ts:15338`).
    pub borders: bool,
    /// `showTradeRoutesOverlay` (`main.ts:15358`).
    pub trade_routes: bool,
    /// `showWorkerOverlay` (`main.ts:15419`).
    pub workers: bool,
    /// The city of the open city panel (`cityPanelViewCityId`,
    /// `main.ts:6575`), `null` = no panel.
    #[serde(deserialize_with = "Option::deserialize")]
    pub city_panel: Option<CityId>,
    pub build_mode: BuildMode,
}

/// The build mode of the map: `buildModeOpen`, `foundCityMode`,
/// `activeImprovementKey` and `activeWonderId` (`main.ts:3044`,
/// `:15328-15330`) as one value.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
#[serde(tag = "kind", deny_unknown_fields, rename_all = "camelCase")]
pub enum BuildMode {
    /// `buildModeOpen = false`.
    Off {},
    /// The build panel is open, nothing is chosen.
    Open {},
    /// `foundCityMode`.
    City {},
    /// `activeImprovementKey`, e.g. `droga`.
    Improvement {
        #[serde(deserialize_with = "key")]
        key: String,
    },
    /// `activeWonderId`.
    Wonder {
        #[serde(deserialize_with = "key")]
        key: String,
    },
}

impl Default for BuildMode {
    fn default() -> Self {
        Self::Off {}
    }
}

/// In the web an empty key means that nothing is chosen.
fn key<'de, D: Deserializer<'de>>(from: D) -> Result<String, D::Error> {
    let key = String::deserialize(from)?;
    if key.is_empty() {
        return Err(serde::de::Error::custom("empty key"));
    }
    Ok(key)
}

impl MapUi {
    /// Whether `scene` shows the session of this state.
    #[must_use]
    pub const fn is_for(&self, scene: &SessionScene) -> bool {
        self.session_generation == scene.generation()
    }

    /// The gates of the renderer.
    #[must_use]
    pub fn renderer(&self) -> MapUiState {
        MapUiState {
            territory_border_visible: self.borders,
            show_trade_routes_overlay: self.trade_routes,
            show_worker_overlay: self.workers,
            is_city_panel_open: self.city_panel.is_some(),
            city_panel_view_city_id: self.city_panel,
            ..MapUiState::WEB_INITIAL
        }
    }
}
