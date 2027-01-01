//! Click on an own city with units: "city or unit?"
//! (R-CLAUDE-R3D-D2-OKNO-MIASTO-CZY-JEDNOSTKA-20261223; web
//! `main.ts:32606-32636` @07d2fbd72).
//!
//! The web shows `showCityUnitPick` over the map. Here the window with the
//! choice is in `main`, so the click goes there as an event:
//!
//! [`super::map_click::run_click`] -> [`ToMain::Open`] -> event
//! [`CITY_PICK_EVENT`] -> `frontend-v2/src/controller/cityPick.ts` ->
//! command `gpu3d_input` with [`FromMain`] -> [`answer`].
//!
//! From the click to [`FromMain::Closed`] the [`CityPickGate`] keeps the
//! mouse off the map, like the backdrop of the web window (`position: fixed;
//! inset: 0`). A click on that backdrop cancels: a click on the map sends
//! [`ToMain::Close`] and opens the gate itself, so the map never waits for a
//! `main` that does not answer.

use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;

use civ_engine::domain::playable::PlayableCity;
use civ_view_model::RenderLayersDto;
use serde::{Deserialize, Serialize};

use super::{UI_WINDOW_LABEL, WINDOW_LABEL};

/// Event for the `main` window; payload [`ToMain`].
pub const CITY_PICK_EVENT: &str = "map3d://city-pick";

/// What the web gives `showCityUnitPick`, and what `main` needs to refuse a
/// choice of another game or of a unit that is gone. An end of turn leaves the
/// choice open with these values, as in the web.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CityPick {
    /// Number of the click ([`CityPickGate`]).
    pub id: u64,
    pub session_generation: u64,
    pub city_id: u64,
    pub city_name: String,
    pub city_population: u32,
    /// `stackOnCity`.
    pub unit_ids: Vec<u64>,
    /// `rep.id`, the unit the choice selects.
    pub unit_id: u64,
    /// `rep.typeId`.
    pub unit_label: String,
    /// `stackHpSum / stackMaxHpSum * 100`; `None` when the maximum is 0 or
    /// the frame lacks the maximum of a unit.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub unit_health_percent: Option<f64>,
    /// `stackRuchLeft`: the least of the stack.
    pub unit_ruch_left: f64,
    /// `stackRuchMax`: the most of the stack.
    pub unit_ruch_max: f64,
}

impl CityPick {
    /// The values of the units `unit_ids` standing in `city`, read from a
    /// `frame` of the same state; `None` when the frame lacks one of them.
    #[must_use]
    pub fn new(
        (id, session_generation): (u64, u64),
        city: &PlayableCity,
        unit_ids: Vec<u64>,
        unit_id: u64,
        frame: &RenderLayersDto,
    ) -> Option<Self> {
        let view = |id: &u64| frame.units.iter().find(|u| u.id.get() == *id);
        let stack: Vec<_> = unit_ids.iter().map(view).collect::<Option<_>>()?;
        let hp: f64 = stack.iter().map(|u| u.hp).sum();
        let hp_max: Option<f64> = stack.iter().map(|u| u.hp_max).sum();
        let left = stack.iter().map(|u| u.ruch_left).reduce(f64::min)?;
        let max = stack.iter().map(|u| u.ruch_max).reduce(f64::max)?;
        Some(Self {
            id,
            session_generation,
            city_id: city.id.get(),
            city_name: city.name.clone(),
            city_population: city.population,
            unit_label: view(&unit_id)?.type_id.clone(),
            unit_ids,
            unit_id,
            unit_health_percent: hp_max.filter(|max| *max > 0.0).map(|max| hp / max * 100.0),
            unit_ruch_left: left,
            unit_ruch_max: max,
        })
    }
}

/// Payload of [`CITY_PICK_EVENT`].
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum ToMain {
    Open { pick: Box<CityPick> },
    Close { id: u64 },
}

/// The answer of `main`, sent with the command `gpu3d_input`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(tag = "kind", deny_unknown_fields)]
pub enum FromMain {
    /// The choice is on the screen of `main`.
    #[serde(rename = "cityPickShown")]
    Shown { id: u64 },
    /// It is closed or was refused. `focusMap`: the player goes on with the
    /// map (a cancel, a chosen unit), not with a panel of `main`.
    #[serde(rename = "cityPickClosed", rename_all = "camelCase")]
    Closed { id: u64, focus_map: bool },
    /// The choice "besiege or storm?" is on the screen
    /// ([`super::city_attack`]). It has no gate, so no number.
    #[serde(rename = "cityAttackShown")]
    AttackShown,
    /// The city panel that a click on the map asked for is on the screen
    /// ([`super::city_panel`]); no gate either.
    #[serde(rename = "cityPanelShown")]
    PanelShown,
    /// The list of saves asked for by Ctrl+L in the map window is about to be
    /// drawn in `main` (`controller/saveKeys.ts`); no gate either.
    #[serde(rename = "loadListShown")]
    LoadListShown,
    /// The window before a field battle is on the screen
    /// ([`super::field_battle`]); the state is its gate.
    #[serde(rename = "fieldBattleShown")]
    FieldBattleShown,
}

impl FromMain {
    /// The answer in one `gpu3d_input` call; only `main` gives one.
    #[must_use]
    pub fn from_payload(sender: &str, input: &serde_json::Value) -> Option<Self> {
        if sender != UI_WINDOW_LABEL {
            return None;
        }
        Self::deserialize(input).ok()
    }
}

/// `isCityUnitPickOpen()` for the map: number of the click whose choice is
/// open, 0 = none. Shared by the render thread and the command `gpu3d_input`
/// through `LoopStats`, whose clones share it too.
#[derive(Debug, Clone, Default)]
pub struct CityPickGate(Arc<AtomicU64>);

impl CityPickGate {
    #[must_use]
    pub fn is_open(&self) -> bool {
        self.0.load(Ordering::SeqCst) != 0
    }

    pub fn open(&self, id: u64) {
        self.0.store(id, Ordering::SeqCst);
    }

    /// Ends whatever is open and gives its number.
    pub fn take(&self) -> Option<u64> {
        Some(self.0.swap(0, Ordering::SeqCst)).filter(|id| *id != 0)
    }

    /// Ends the choice `id`; `false` = it is over, perhaps another is open.
    pub fn close(&self, id: u64) -> bool {
        id != 0
            && self
                .0
                .compare_exchange(id, 0, Ordering::SeqCst, Ordering::SeqCst)
                .is_ok()
    }
}

/// Takes the answer of `main` and names the window to bring to the front:
/// `main` for the choice, then the map again. A late answer moves no window.
#[must_use]
pub fn answer(gate: &CityPickGate, from_main: FromMain) -> Option<&'static str> {
    match from_main {
        FromMain::Shown { id } => {
            (id != 0 && gate.0.load(Ordering::SeqCst) == id).then_some(UI_WINDOW_LABEL)
        }
        FromMain::AttackShown
        | FromMain::PanelShown
        | FromMain::LoadListShown
        | FromMain::FieldBattleShown => Some(UI_WINDOW_LABEL),
        FromMain::Closed { id, focus_map } => (gate.close(id) && focus_map).then_some(WINDOW_LABEL),
    }
}
