//! End screen of the siege battle (R-CLAUDE-R3D-D2-BITWA-PANELE-20261224; web
//! `_showEndScreen` and `_showEndDetails`, `battleScene.ts:10666-10737`,
//! `:10425` @07d2fbd72).
//!
//! The 3D window has no HTML panels, so `main` shows the screen:
//!
//! end of the fight in [`super::siege_lead`] -> [`ToMain::Open`] -> event
//! [`SIEGE_END_EVENT`] -> `frontend-v2/src/controller/siegeEnd.ts` -> command
//! `gpu3d_input` with [`FromMain`] -> [`answer`] -> [`SiegeEndDesk`] ->
//! `FinishSiegeBattle`.
//!
//! The battle never waits for a `main` that does not answer: `main` is asked
//! every [`ASK_MS`] whether the screen is still there ([`ToMain::Ask`]), and
//! after [`SILENCE_MS`] without an answer the window ends the battle itself.
//! A `main` that cannot show the screen says so ([`FromMain::Refused`]); then
//! the field stays for the last damage labels, as before this screen existed.
//!
//! Every value comes from the answers of the engine: the start scene, the last
//! frame and the action `End`. The sums are `side_end_stats` of the engine.

use std::sync::{Arc, Mutex, MutexGuard, PoisonError};

use civ_client::SiegeBattlePayload;
use civ_engine::data::civilizations::parse_civs;
use civ_engine::domain::battle_setup_units::{SetupUnit, Side};
use civ_engine::domain::city_view::civ_display_name;
use civ_engine::domain::playable::PlayableState;
use civ_engine::domain::siege_battle_adapter::{unit_def_index, RosterUnit};
use civ_engine::domain::siege_battle_adapter_unit::{
    roster_to_battle_units, OwnerContext, RosterBattleCtx,
};
use civ_engine::domain::siege_battle_apply::session_data;
use civ_engine::domain::siege_tactics_outcome::{side_end_stats, OutcomeUnit};
use civ_renderer::battle::dynamics::FLOAT_LABEL_MS;
use civ_view_model::battle::{
    BattleActionKindDto, BattleEndStatsDto, BattleFrameDto, BattleSetupDto, BattleSide,
    BattleUnitSpawnDto, BattleWinner,
};
use serde::{Deserialize, Serialize};

use super::{UI_WINDOW_LABEL, WINDOW_LABEL};
use crate::bridge::{CivEngineAdapter, EngineBridge};

type SharedEngine = Arc<Mutex<EngineBridge<CivEngineAdapter>>>;

/// Event for the `main` window; payload [`ToMain`].
pub const SIEGE_END_EVENT: &str = "map3d://siege-end";

/// Wall time between two questions to `main`.
pub const ASK_MS: f64 = 1000.0;

/// Wall time without an answer of `main` after which the window ends the
/// battle itself: longer than a redraw of the panels on the largest map, short
/// enough not to look like a frozen game.
pub const SILENCE_MS: f64 = 5000.0;

/// Web `EndDetailsUnitFate` (`_buildEndDetailsSide`, `:10408`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Fate {
    Destroyed,
    Routed,
    Survived,
}

/// Web `_unitBattleClass` (`:17486-17490`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum UnitClass {
    Mounted,
    Ranged,
    Melee,
}

/// Web `EndDetailsUnitRow`: HP rounded as in `_buildEndDetailsSide`.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UnitRow {
    pub name: String,
    pub kind: UnitClass,
    pub hp_before: f64,
    pub hp_after: f64,
    pub max_hp: f64,
    pub fate: Fate,
}

/// Web `EndDetailsSideData` without the texts of the panel.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SideDetails {
    /// `civLabelForOwner` (`main.ts:36576`); `None` = the engine has no name.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub civ_label: Option<String>,
    pub total_before: f64,
    pub total_after: f64,
    pub units: Vec<UnitRow>,
}

/// What the web gives `showEndScreen1E` and `showEndDetails1E`. No loot: the
/// engine does not count it (web `computeBattleLoot`).
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SiegeEnd {
    /// Number of the screen ([`SiegeEndDesk`]).
    pub id: u64,
    pub session_generation: u64,
    pub winner: BattleWinner,
    pub player_side: BattleSide,
    pub round_no: i64,
    /// `vNow - _battleStartVNow`.
    pub elapsed_ms: f64,
    pub stats: BattleEndStatsDto,
    pub atk: SideDetails,
    pub def: SideDetails,
}

/// Payload of [`SIEGE_END_EVENT`].
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum ToMain {
    Open {
        end: Box<SiegeEnd>,
    },
    /// "Is the screen still there?"
    Ask {
        id: u64,
    },
    /// The battle is over without the player: aborted, finished or replaced.
    Close {
        id: u64,
    },
}

/// The answer of `main`, sent with the command `gpu3d_input`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(tag = "kind", deny_unknown_fields)]
pub enum FromMain {
    /// The screen is there.
    #[serde(rename = "siegeEndShown")]
    Shown { id: u64 },
    /// The player closed it. `focusMap`: the 3D map is the view in use.
    #[serde(rename = "siegeEndClosed", rename_all = "camelCase")]
    Closed { id: u64, focus_map: bool },
    /// There is no such screen: another game, an error, a reloaded page.
    #[serde(rename = "siegeEndRefused")]
    Refused { id: u64 },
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

#[derive(Debug, Clone, Copy, Default)]
struct Desk {
    /// Number of the open screen, 0 = none.
    open: u64,
    shown: bool,
    /// An answer came since the last look of the window.
    heard: bool,
    refused: bool,
    closed: bool,
}

/// The open end screen, shared by the render thread and the command
/// `gpu3d_input` through `LoopStats`, whose clones share it too.
#[derive(Debug, Clone, Default)]
pub struct SiegeEndDesk(Arc<Mutex<Desk>>);

impl SiegeEndDesk {
    fn lock(&self) -> MutexGuard<'_, Desk> {
        self.0.lock().unwrap_or_else(PoisonError::into_inner)
    }

    fn open(&self, id: u64) {
        *self.lock() = Desk {
            open: id,
            ..Desk::default()
        };
    }

    fn end(&self) -> Desk {
        std::mem::take(&mut *self.lock())
    }

    /// Nobody shows the screen.
    fn refuse(&self) {
        self.lock().refused = true;
    }
}

/// Takes the answer of `main` and names the window to bring to the front:
/// `main` when the screen appears, the map when it is closed. A repeated or
/// late answer moves no window.
#[must_use]
pub fn answer(desk: &SiegeEndDesk, from_main: FromMain) -> Option<&'static str> {
    let (FromMain::Shown { id } | FromMain::Closed { id, .. } | FromMain::Refused { id }) =
        from_main;
    let mut desk = desk.lock();
    if id == 0 || desk.open != id || desk.closed {
        return None;
    }
    desk.heard = true;
    match from_main {
        FromMain::Shown { .. } => {
            (!std::mem::replace(&mut desk.shown, true)).then_some(UI_WINDOW_LABEL)
        }
        FromMain::Closed { focus_map, .. } => {
            desk.closed = true;
            focus_map.then_some(WINDOW_LABEL)
        }
        FromMain::Refused { .. } => {
            desk.refused = true;
            None
        }
    }
}

/// What the answers of one battle say about its end.
#[derive(Debug, Clone, Default)]
struct Record {
    setup: Option<BattleSetupDto>,
    city_id: u64,
    /// `atkRoster[0].id`: its owner is the attacker.
    anchor: Option<u64>,
    /// `_battleStartVNow`.
    started_at: f64,
    last: Option<BattleFrameDto>,
    winner: Option<BattleWinner>,
}

/// The end of the battle the window runs, from the last blow to the command
/// `FinishSiegeBattle`.
#[derive(Debug, Default)]
pub struct Ending {
    desk: SiegeEndDesk,
    record: Record,
    /// Number of the last screen.
    seq: u64,
    /// Number of the open screen.
    open: Option<u64>,
    /// Wall time since the end of the fight.
    ended_for: f64,
    silent_for: f64,
    asked_ago: f64,
    events: Vec<ToMain>,
}

impl Ending {
    #[must_use]
    pub fn new(desk: SiegeEndDesk) -> Self {
        Self {
            desk,
            ..Self::default()
        }
    }

    /// Reads one answer of the engine.
    pub fn note(&mut self, battle: &SiegeBattlePayload) {
        if let Some(setup) = &battle.setup {
            self.cancel();
            self.record = Record {
                setup: Some(setup.clone()),
                city_id: battle.city_id,
                anchor: battle.units.first().and_then(|u| u.unit_id.parse().ok()),
                started_at: battle.frame.as_ref().map_or(0.0, |f| f.v_now),
                ..Record::default()
            };
        }
        if let Some(frame) = &battle.frame {
            self.record.last = Some(frame.clone());
        }
        for a in &battle.actions {
            if let BattleActionKindDto::End { winner } = &a.action {
                self.record.winner = Some(*winner);
            }
        }
    }

    /// One window frame after the end of the fight, `wall_ms` after the last
    /// one. `true` = apply the result now.
    pub fn frame(&mut self, engine: &SharedEngine, generation: u64, wall_ms: f64) -> bool {
        self.ended_for += wall_ms;
        let Some(id) = self.open else {
            self.seq += 1;
            self.open = Some(self.seq);
            self.desk.open(self.seq);
            self.silent_for = 0.0;
            self.asked_ago = 0.0;
            let end = engine.lock().ok().and_then(|engine| {
                let state = engine.adapter().state();
                self.record.end(self.seq, generation, state)
            });
            match end {
                Some(end) => self.events.push(ToMain::Open { end: Box::new(end) }),
                None => self.desk.refuse(),
            }
            return false;
        };
        let desk = {
            let mut desk = self.desk.lock();
            let now = *desk;
            desk.heard = false;
            now
        };
        if desk.closed {
            return true;
        }
        if desk.refused {
            return self.ended_for >= FLOAT_LABEL_MS;
        }
        self.silent_for = if desk.heard {
            0.0
        } else {
            self.silent_for + wall_ms
        };
        self.asked_ago += wall_ms;
        if self.asked_ago >= ASK_MS {
            self.asked_ago = 0.0;
            self.events.push(ToMain::Ask { id });
        }
        self.silent_for >= SILENCE_MS
    }

    /// The battle is closed; `main` takes the screen away unless the player
    /// has done it.
    pub fn cancel(&mut self) {
        if let Some(id) = self.open.take() {
            let desk = self.desk.end();
            if !desk.closed && !desk.refused {
                self.events.push(ToMain::Close { id });
            }
        }
        self.record = Record::default();
        self.ended_for = 0.0;
    }

    /// An event was not sent: nobody shows the screen.
    pub fn main_is_gone(&self) {
        self.desk.refuse();
    }

    /// Events for `main` since the last call.
    pub fn take_events(&mut self) -> Vec<ToMain> {
        std::mem::take(&mut self.events)
    }
}

impl Record {
    /// `None`: the engine has not told the end of this battle.
    fn end(&self, id: u64, session_generation: u64, state: &PlayableState) -> Option<SiegeEnd> {
        let (setup, last, winner) = (self.setup.as_ref()?, self.last.as_ref()?, self.winner?);
        if !last.finished {
            return None;
        }
        let side = |side: BattleSide| -> Option<_> {
            let mut roster = Vec::new();
            let mut rows = Vec::new();
            for spawn in setup.units.iter().filter(|u| u.side == side) {
                let now = last.units.iter().find(|u| u.id == spawn.id)?;
                roster.push(OutcomeUnit {
                    id: spawn.id.get(),
                    hp: now.hp,
                    max_hp: spawn.max_hp,
                    dead: now.dead,
                    routed: now.routed,
                });
                rows.push(UnitRow {
                    name: spawn.model_name.clone(),
                    kind: unit_class(spawn)?,
                    hp_before: whole(spawn.hp),
                    hp_after: if now.dead { 0.0 } else { whole(now.hp) },
                    max_hp: whole(spawn.max_hp),
                    fate: match (now.dead, now.routed) {
                        (true, _) => Fate::Destroyed,
                        (false, true) => Fate::Routed,
                        (false, false) => Fate::Survived,
                    },
                });
            }
            let details = SideDetails {
                civ_label: self.civ_label(state, side),
                total_before: rows.iter().map(|u| u.hp_before).sum(),
                total_after: rows.iter().map(|u| u.hp_after).sum(),
                units: rows,
            };
            Some((side_end_stats(&roster).ok()?, details))
        };
        let (atk_stats, atk) = side(BattleSide::Atk)?;
        let (def_stats, def) = side(BattleSide::Def)?;
        Some(SiegeEnd {
            id,
            session_generation,
            winner,
            player_side: setup.player_side,
            round_no: last.round_no,
            elapsed_ms: (last.v_now - self.started_at).max(0.0),
            stats: BattleEndStatsDto {
                atk: atk_stats,
                def: def_stats,
            },
            atk,
            def,
        })
    }

    /// `civLabelForOwner` of the attacker and of the city.
    fn civ_label(&self, state: &PlayableState, side: BattleSide) -> Option<String> {
        let owner = match side {
            BattleSide::Atk => state
                .units
                .iter()
                .find(|u| Some(u.id.get()) == self.anchor)
                .map(|u| u.owner_id),
            BattleSide::Def => state
                .cities
                .iter()
                .find(|c| c.id.get() == self.city_id)
                .map(|c| c.owner_id),
        }?;
        let player = state.players.iter().find(|p| p.id == owner);
        if player.is_some_and(|p| p.is_human) {
            return civ_display_name(&parse_civs().ok()?, &state.params.civ_id);
        }
        let label = state.owner_labels.iter().find(|l| l.owner_id == owner)?;
        Some(label.label.clone())
    }
}

/// `Math.max(0, Math.round(x))`.
fn whole(hp: f64) -> f64 {
    (hp + 0.5).floor().max(0.0)
}

/// The unit as the engine classifies it (`isMounted`, `isSiegeUnit`, ...);
/// `None` when the engine refuses it.
pub(super) fn setup_unit(unit: &BattleUnitSpawnDto) -> Option<SetupUnit> {
    let data = session_data().ok()?;
    let id = unit.id.to_string();
    let roster = [RosterUnit::new(
        &id,
        0,
        &unit.model_name,
        &unit.category,
        0,
        0,
    )];
    // The class does not depend on the owner.
    let owner = OwnerContext {
        built_ids: Vec::new(),
        civ_bonusy: Vec::new(),
        army_hungry: false,
        gold_deficit: false,
        difficulty_combat_mult: 1.0,
    };
    let ctx = RosterBattleCtx {
        rows: &data.unit_rows,
        index: &unit_def_index(&data.unit_rows),
        militia_defs: &[],
        owners: &std::iter::once((0, owner)).collect(),
        fallback: data.fallback,
    };
    let units = roster_to_battle_units(&roster, Side::Atk, &ctx).ok()?;
    Some(units.first()?.setup_unit())
}

/// `_unitBattleClass`; `None` when the engine refuses the unit.
fn unit_class(unit: &BattleUnitSpawnDto) -> Option<UnitClass> {
    let unit = setup_unit(unit)?;
    Some(if unit.is_mounted() {
        UnitClass::Mounted
    } else if unit.ranged || unit.is_primary_ranged() {
        UnitClass::Ranged
    } else {
        UnitClass::Melee
    })
}
