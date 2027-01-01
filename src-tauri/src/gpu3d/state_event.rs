//! An order given in the 3D window tells `main` that the game has changed
//! (R-CLAUDE-R3D-D2-ZDARZENIE-STANU-DO-MAIN-20261223; web `refreshFog` /
//! `refreshD1bHud` at the end of each order, `main.ts` @07d2fbd72).
//!
//! The window sends its orders straight to the engine, not through the
//! command `engine_command`, so nothing else tells `main` about them:
//!
//! accepted order -> [`MainEvent::state_changed`] in `World::to_main` ->
//! `runtime::send_to_main` -> event [`STATE_EVENT`] -> `frontend-v2/src/controller/mapStateEvents.ts`
//! -> `get_state` and `render_session`.
//!
//! One event per accepted order, for a march when it is over
//! ([`super::arrival`]). A refused order, hover, the camera and a reload after
//! a command of `main` give none, so the two windows cannot wake each other in
//! a circle. The camera has its own event for the minimap
//! ([`super::minimap_view`]). An order added to the window later gives the event to
//! `Arrival::order` right after the engine has accepted it, with the
//! generation of the answer; the loop sends the events after `handle_cmd` and
//! `tick_frame`.
//!
//! A mouse press on the map is told apart ([`PRESS_EVENT`],
//! R-CLAUDE-R3D-D2-ARMIA-LISTA-ZAMKNIECIE-20261224): it closes the side lists
//! of `main` (`controller/mapPress.ts`) and reads nothing, because it changes
//! no state. The order of the release, if any, follows as its own event.
//!
//! The end of a march has a second event ([`ARRIVED_EVENT`],
//! R-CLAUDE-R3D-D2-KAMERA-NASTEPNA-ARMIA-20261225), right after the state event
//! of its order: a state event alone does not tell a march from a refresh.
//! With it `main` goes on to the next army (`main.ts:44197-44204`).

use serde::Serialize;

use super::battle_audio::{BattleAudioEvent, BATTLE_AUDIO_EVENT};
use super::battle_panels::Panels;
use super::city_attack::{CityAttack, CITY_ATTACK_EVENT};
use super::city_panel::{CityPanelClick, CITY_PANEL_EVENT};
use super::city_pick::{ToMain, CITY_PICK_EVENT};
use super::foreign_city_pick::{self, FOREIGN_CITY_PICK_EVENT};
use super::march_audio::{MarchAudioEvent, MARCH_AUDIO_EVENT};
use super::minimap_view::{MinimapView, VIEWPORT_EVENT};
use super::panel_window;
use super::siege_end::{self, SIEGE_END_EVENT};

/// Event for the `main` window; payload [`StateChanged`].
pub const STATE_EVENT: &str = "map3d://state-changed";

/// Event for the `main` window; payload [`MapPressed`].
pub const PRESS_EVENT: &str = "map3d://map-press";

/// Event for the `main` window; payload [`UnitArrived`].
pub const ARRIVED_EVENT: &str = "map3d://unit-arrived";

/// The march of a unit is over. `main` reads from the engine whether the unit
/// is still selected, has moves left or a march for the next turns.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UnitArrived {
    pub session_generation: u64,
    /// The turn of the order.
    pub turn: u32,
    /// The unit that was selected for the order (`anim.id`).
    pub unit_id: u64,
}

/// The game whose map was pressed.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MapPressed {
    pub session_generation: u64,
}

/// Names the session only: `main` reads the values from the engine, so a
/// late or merged event never shows an old state.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StateChanged {
    pub session_generation: u64,
}

/// Everything the render loop sends to `main`; the panels of a battle go to
/// their own window instead ([`panel_window`]).
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(untagged)]
pub enum MainEvent {
    CityPick(ToMain),
    CityAttack(Box<CityAttack>),
    CityPanel(CityPanelClick),
    /// The choice "information or diplomacy?" of a foreign city
    /// ([`super::foreign_city_pick`]).
    ForeignCityPick(foreign_city_pick::ToMain),
    State(StateChanged),
    Arrived(UnitArrived),
    Press(MapPressed),
    /// The hexes the camera of the window sees, for the minimap of `main`.
    Minimap(MinimapView),
    SiegeEnd(siege_end::ToMain),
    /// `None` = no panels.
    BattlePanels(Option<Box<Panels>>),
    /// A sound of the battle, or the M key of the map window ([`super::battle_audio`]).
    BattleAudio(BattleAudioEvent),
    /// The march of the player or of another owner ([`super::march_audio`]).
    MarchAudio(MarchAudioEvent),
}

impl MainEvent {
    /// The engine has accepted an order of the window in this session.
    #[must_use]
    pub const fn state_changed(session_generation: u64) -> Self {
        Self::State(StateChanged { session_generation })
    }

    /// A mouse button went down on the map of this session.
    #[must_use]
    pub const fn map_pressed(session_generation: u64) -> Self {
        Self::Press(MapPressed { session_generation })
    }

    /// Name of the Tauri event.
    #[must_use]
    pub const fn name(&self) -> &'static str {
        match self {
            Self::CityPick(_) => CITY_PICK_EVENT,
            Self::CityAttack(_) => CITY_ATTACK_EVENT,
            Self::CityPanel(_) => CITY_PANEL_EVENT,
            Self::ForeignCityPick(_) => FOREIGN_CITY_PICK_EVENT,
            Self::State(_) => STATE_EVENT,
            Self::Arrived(_) => ARRIVED_EVENT,
            Self::Press(_) => PRESS_EVENT,
            Self::Minimap(_) => VIEWPORT_EVENT,
            Self::SiegeEnd(_) => SIEGE_END_EVENT,
            Self::BattlePanels(_) => panel_window::STATE_EVENT,
            Self::BattleAudio(_) => BATTLE_AUDIO_EVENT,
            Self::MarchAudio(_) => MARCH_AUDIO_EVENT,
        }
    }
}

#[cfg(test)]
mod tests {
    use std::sync::{Arc, Mutex};
    use std::time::Instant;

    use crate::bridge::{BridgeRequest, CivEngineAdapter, EngineBridge, EngineCommand};

    /// What one event costs on the engine side: `get_state` and
    /// `render_session` as JSON text on the standard and the largest map. Run
    /// with `--ignored --nocapture`. With `CIV_STATE_EVENT_DUMP` = a folder,
    /// it leaves the texts there for the measurement of the panels
    /// (`frontend-v2/src/main.mapState.test.mjs`).
    #[test]
    #[ignore = "measurement, run on demand"]
    fn perf_refresh_reads_on_the_largest_map() {
        for size in ["Standardowy", "Super Huge"] {
            measure(size);
        }
    }

    fn measure(size: &str) {
        let engine = Arc::new(Mutex::new(EngineBridge::new(CivEngineAdapter::default())));
        let send = |command: serde_json::Value| {
            let command: EngineCommand = serde_json::from_value(command).expect("command");
            let mut engine = engine.lock().expect("engine lock");
            let dispatch = engine.handle(BridgeRequest::new("perf", command));
            dispatch.expect("accepted").response
        };
        let created = send(serde_json::json!({ "kind": "create_session", "params": {
            "civId": "rzymianie", "civName": "Rzymianie", "epoch": "Epoka Kamienia",
            "epochId": "kamien", "difficulty": "Normalny", "mapSize": size,
            "speed": "Standardowa", "worldType": "Kontynenty", "typSwiata": "kontynenty",
            "seed": 13732, "mapQuality": "medium", "renderQuality": "medium",
            "mapDetailQuality": "medium", "civTypesCount": 7, "cityStatesCount": 6,
            "landFractionPercent": 30
        }}));
        let generation = created.session_generation.expect("generation");
        send(serde_json::json!({ "kind": "found_first_city" }));
        let mut texts = [String::new(), String::new()];
        for _ in 0..5 {
            let t0 = Instant::now();
            let state = send(serde_json::json!({ "kind": "get_state" }));
            texts[0] = serde_json::to_string(&state).expect("json");
            let t1 = Instant::now();
            let view = crate::render_session_response(Arc::clone(&engine), generation, Some(2))
                .expect("view");
            texts[1] = serde_json::to_string(&view).expect("json");
            println!(
                "{size}: get_state {:.1} ms, {} B; render_session {:.1} ms, {} B",
                (t1 - t0).as_secs_f64() * 1e3,
                texts[0].len(),
                t1.elapsed().as_secs_f64() * 1e3,
                texts[1].len(),
            );
        }
        if let Some(folder) = std::env::var_os("CIV_STATE_EVENT_DUMP") {
            for (name, text) in ["state.json", "render.json"].iter().zip(&texts) {
                std::fs::write(std::path::Path::new(&folder).join(name), text).expect("dump");
            }
        }
    }
}
