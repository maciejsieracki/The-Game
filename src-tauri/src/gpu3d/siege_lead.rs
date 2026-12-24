//! The 3D window runs the siege battle of the engine
//! (R-CLAUDE-R3D-D2-BITWA-F-20261223).
//!
//! `StartSiegeStorm` comes from the UI through `engine_command` (`lib.rs`).
//! From then on this module, on the render thread, is the only one that sends
//! `StepSiegeBattle`: once per window frame, with the wall time the web counts
//! (`_advanceVClock`, `battleScene.ts:9500-9515` @07d2fbd72). After the end of
//! the fight it applies the result (`FinishSiegeBattle`) and gives the map back.
//!
//! Order of the answers: every siege answer, whoever sent the command, is put
//! into the [`SiegeInbox`] while the engine is still locked, and the window
//! sends nothing while an answer waits there. So the answers are read once, in
//! the order of the engine.
//!
//! End of the fight: as in the web, the end screen comes up over the field and
//! the result is applied when the player closes it (`_showEndScreen`
//! `onFinish`, `:10718-10733`). The screen is in `main` ([`super::siege_end`],
//! also for a `main` that does not show it).
//!
//! `main` hears of the result only when this window has applied it
//! ([`SiegeLead::take_saved`] -> [`super::state_event`]): only that command
//! changes the state of the game. Start, step, speed, skip and abort leave it
//! as it was, and `main` refreshes itself after its own commands.

use std::collections::VecDeque;
use std::sync::{Arc, Mutex, PoisonError};

use civ_client::{SiegeBattlePayload, SiegeBattlePhaseDto};
use civ_renderer::battle::clock::{BATTLE_FRAME_MAX_WALL_DELTA_MS, BATTLE_FRAME_WALL_MS};

use super::battle::BattleOverlay;
use super::battle_panels::{BattlePanels, SiegeHud};
use super::camera::WindowInput;
use super::pacing::{LoopCmd, LoopState};
use super::siege_end::{Ending, SiegeEndDesk, ToMain};
use crate::bridge::{BridgeRequest, BridgeResponse, CivEngineAdapter, EngineBridge, EngineCommand};

type SharedEngine = Arc<Mutex<EngineBridge<CivEngineAdapter>>>;

/// One answer of a siege command.
#[derive(Debug, Clone, PartialEq)]
pub struct SiegeAnswer {
    /// Session of the answer.
    pub generation: u64,
    /// The command was `SkipSiegeBattle`.
    pub skip: bool,
    pub battle: SiegeBattlePayload,
}

/// Siege answers on the way to the render thread, in the order of the engine.
#[derive(Debug, Clone, Default)]
pub struct SiegeInbox {
    queue: Arc<Mutex<VecDeque<SiegeAnswer>>>,
    /// Every answer accepted so far.
    #[cfg(test)]
    pub(super) seen: Arc<Mutex<Vec<SiegeAnswer>>>,
}

impl SiegeInbox {
    /// Takes the siege part of `response`, if there is one. Call it while the
    /// engine is locked (see the module docs).
    pub fn accept(&self, skip: bool, response: &BridgeResponse) {
        let (Some(battle), Some(generation)) =
            (response.siege_battle.clone(), response.session_generation)
        else {
            return;
        };
        let mut queue = self.queue.lock().unwrap_or_else(PoisonError::into_inner);
        if battle.setup.is_some() {
            // A new battle: nothing older matters (no reader in the 2D view).
            queue.clear();
        }
        let answer = SiegeAnswer {
            generation,
            skip,
            battle,
        };
        #[cfg(test)]
        self.seen.lock().expect("seen").push(answer.clone());
        queue.push_back(answer);
    }

    fn pop(&self) -> Option<SiegeAnswer> {
        let mut queue = self.queue.lock().unwrap_or_else(PoisonError::into_inner);
        queue.pop_front()
    }

    fn is_empty(&self) -> bool {
        let queue = self.queue.lock().unwrap_or_else(PoisonError::into_inner);
        queue.is_empty()
    }

    /// Drops the waiting answers unless one of them starts a new battle;
    /// `true` when dropped.
    fn clear_old_battle(&self) -> bool {
        let mut queue = self.queue.lock().unwrap_or_else(PoisonError::into_inner);
        let old = queue.iter().all(|a| a.battle.setup.is_none());
        if old {
            queue.clear();
        }
        old
    }
}

/// What a battle key does in the web (`battleScene.ts:10869-10919`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BattleKey {
    /// V: the next speed (`_onKeySpeed`).
    Speed,
    /// H: the bars above the units (`_onKeyToggleBars`).
    Bars,
    /// P: pause (`_onKeyPause`).
    Pause,
}

impl BattleKey {
    /// What `input` does. V is also read from the physical key, so a key there
    /// that types `p` (Neo) changes the speed and pauses: each web listener
    /// decides for itself.
    pub fn of(input: &WindowInput) -> impl Iterator<Item = Self> {
        let (key, code) = match input {
            WindowInput::BattleKey { key, code } => (key.as_str(), code.as_str()),
            _ => ("", ""),
        };
        let speed = code == "KeyV" || matches!(key, "v" | "V");
        [
            speed.then_some(Self::Speed),
            matches!(key, "h" | "H").then_some(Self::Bars),
            matches!(key, "p" | "P").then_some(Self::Pause),
        ]
        .into_iter()
        .flatten()
    }
}

/// The battle the window runs.
#[derive(Debug, Clone, Copy)]
struct Led {
    generation: u64,
    phase: SiegeBattlePhaseDto,
    /// Wall time the engine has not got yet (it steps whole 16 ms frames).
    wall_acc: f64,
    /// Presses of V not sent yet.
    speed_presses: i64,
    /// A playback error of this battle was reported.
    reported: bool,
}

impl Led {
    /// The engine is in a newer session (new or loaded game) than this battle.
    /// `engine_command` unlocks the engine before the window gets its
    /// `SessionChanged`, so a window frame can come in between. Copies the
    /// state: only for the end of a battle, not for every step.
    fn replaced(self, engine: &mut EngineBridge<CivEngineAdapter>) -> bool {
        let request = BridgeRequest::new("gpu3d-siege-battle", EngineCommand::GetState);
        let now = engine.handle(request).ok();
        let now = now.and_then(|d| d.response.session_generation);
        now.is_some_and(|now| now > self.generation)
    }
}

/// Runs the siege battle for the window loop.
pub struct SiegeLead {
    engine: SharedEngine,
    inbox: SiegeInbox,
    led: Option<Led>,
    ending: Ending,
    /// The panels over the field.
    panels: BattlePanels,
    /// The next map refresh shows the result of a battle.
    applied: bool,
    /// Session of a result this window has applied, `main` not told yet.
    saved: Option<u64>,
}

impl SiegeLead {
    #[must_use]
    pub fn new(engine: SharedEngine, inbox: SiegeInbox, desk: SiegeEndDesk) -> Self {
        Self {
            engine,
            inbox,
            led: None,
            ending: Ending::new(desk),
            panels: BattlePanels::default(),
            applied: false,
            saved: None,
        }
    }

    /// One window frame, `wall_ms` after the last one. As in the web, the
    /// first frame of a battle counts no time (`vLastWall === 0`), any other at
    /// most 100 ms, and the battle stands still in a pause.
    pub fn frame(
        &mut self,
        state: &mut LoopState,
        battle: &mut BattleOverlay,
        wall_ms: f64,
        report: &mut impl FnMut(String),
    ) {
        let wall_ms = if self.led.is_some() {
            wall_ms.clamp(0.0, BATTLE_FRAME_MAX_WALL_DELTA_MS)
        } else {
            0.0
        };
        self.receive(state, battle, report);
        let Some(led) = self.led.as_mut() else {
            return;
        };
        let paused = battle.active().is_some_and(|a| a.clock.paused());
        let mut speed = None;
        if led.speed_presses > 0 {
            // `_cycleSpeed`: `idx + 1`, wrapped.
            let idx = battle.active().map_or(0, |a| a.clock.speed_idx());
            speed = Some(i64::try_from(idx).unwrap_or(0) + led.speed_presses);
        }
        let mut step = None;
        let mut end = false;
        if led.phase == SiegeBattlePhaseDto::Running {
            if !paused {
                led.wall_acc += wall_ms;
            }
            // Every command copies the whole state: none without a new frame.
            if led.wall_acc >= BATTLE_FRAME_WALL_MS {
                step = Some(led.wall_acc);
            }
        } else {
            end = self.ending.frame(&self.engine, led.generation, wall_ms);
        }
        if let Some(idx) = speed {
            let clamp = false;
            if self.command(
                EngineCommand::SetSiegeBattleSpeed { idx, clamp },
                state,
                battle,
                report,
            ) {
                self.with_led(|led| led.speed_presses = 0);
            }
        }
        if let Some(wall) = step {
            let wall_ms = civ_engine::domain::siege_battle_apply::WallMs(wall);
            if self.command(
                EngineCommand::StepSiegeBattle { wall_ms },
                state,
                battle,
                report,
            ) {
                self.with_led(|led| led.wall_acc = 0.0);
            }
        } else if end {
            self.command(EngineCommand::FinishSiegeBattle, state, battle, report);
        }
    }

    fn with_led(&mut self, f: impl FnOnce(&mut Led)) {
        if let Some(led) = self.led.as_mut() {
            f(led);
        }
    }

    /// Sends one command and shows its answer. `false`: not sent, because
    /// another answer has to be read first or no battle is left. An error ends
    /// the battle.
    fn command(
        &mut self,
        command: EngineCommand,
        state: &mut LoopState,
        battle: &mut BattleOverlay,
        report: &mut impl FnMut(String),
    ) -> bool {
        if self.led.is_none() {
            return false;
        }
        match self.send(command) {
            Ok(true) => {
                self.receive(state, battle, report);
                true
            }
            Ok(false) => false,
            Err(e) => {
                self.give_up(state, battle, report, e);
                false
            }
        }
    }

    fn send(&mut self, command: EngineCommand) -> Result<bool, String> {
        let skip = matches!(command, EngineCommand::SkipSiegeBattle);
        let finish = matches!(command, EngineCommand::FinishSiegeBattle);
        let mut engine = self.engine.lock().map_err(|_| "engine lock poisoned")?;
        if !self.inbox.is_empty() {
            return Ok(false);
        }
        let request = BridgeRequest::new("gpu3d-siege-battle", command);
        let dispatch = engine
            .handle(request)
            .map_err(|e| format!("siege battle: {}", e.message))?;
        self.inbox.accept(skip, &dispatch.response);
        if finish {
            self.saved = dispatch.response.session_generation;
        }
        Ok(true)
    }

    /// Shows the waiting answers.
    fn receive(
        &mut self,
        state: &mut LoopState,
        battle: &mut BattleOverlay,
        report: &mut impl FnMut(String),
    ) {
        while let Some(answer) = self.inbox.pop() {
            state.camera_changed();
            self.ending.note(&answer.battle);
            let engine = &self.engine;
            self.panels
                .note(&answer.battle, || city_name(engine, answer.battle.city_id));
            if answer.battle.setup.is_some() {
                self.led = Some(Led {
                    generation: answer.generation,
                    phase: answer.battle.phase,
                    wall_acc: 0.0,
                    speed_presses: 0,
                    reported: false,
                });
                if let Err(e) = battle.open_siege(&answer.battle) {
                    self.give_up(state, battle, report, e);
                    continue;
                }
            }
            let Some(led) = self.led.as_mut() else {
                continue; // The end of a battle this window gave up.
            };
            led.phase = answer.battle.phase;
            if let Err(e) = battle.feed(&answer.battle, answer.skip) {
                if !std::mem::replace(&mut led.reported, true) {
                    report(format!("{e} (the battle goes on)"));
                }
            }
            match answer.battle.phase {
                SiegeBattlePhaseDto::Running | SiegeBattlePhaseDto::Finished => {}
                SiegeBattlePhaseDto::Applied | SiegeBattlePhaseDto::Aborted => {
                    self.close(state, battle);
                }
            }
        }
    }

    /// The battle cannot go on in this window: it is reported, closed in the
    /// engine (nobody else runs it) and the map comes back. A finished battle
    /// cannot be aborted, its result is applied. In a newer session the battle
    /// is simply over: no report, no command.
    fn give_up(
        &mut self,
        state: &mut LoopState,
        battle: &mut BattleOverlay,
        report: &mut impl FnMut(String),
        why: String,
    ) {
        let mut replaced = false;
        if let Ok(mut engine) = self.engine.lock() {
            replaced = self.led.is_some_and(|led| led.replaced(&mut engine));
            // A battle started since then has its own answer in the inbox.
            if !replaced && self.inbox.clear_old_battle() {
                let mut close = |command| {
                    engine
                        .handle(BridgeRequest::new("gpu3d-siege-battle", command))
                        .ok()
                };
                // Two errors = no battle in the engine (`FinishSiegeBattle`
                // closes it also when it fails).
                if close(EngineCommand::AbortSiegeBattle).is_none() {
                    let finished = close(EngineCommand::FinishSiegeBattle);
                    self.saved = finished.and_then(|d| d.response.session_generation);
                }
            }
        }
        if !replaced {
            report(format!("{why} (back to the map)"));
        }
        self.close(state, battle);
    }

    /// Back to the map, with the state after the battle. A newer session
    /// brings its own `SessionChanged`; a reload of the old one would fail.
    fn close(&mut self, state: &mut LoopState, battle: &mut BattleOverlay) {
        battle.close_siege();
        self.ending.cancel();
        self.panels.close();
        if let Some(led) = self.led.take() {
            let engine = self.engine.lock();
            if engine.is_ok_and(|mut engine| led.replaced(&mut engine)) {
                state.camera_changed();
                return;
            }
            self.applied = true;
            state.apply(LoopCmd::SessionChanged {
                generation: led.generation,
            });
        }
    }

    /// The engine is in session `generation`: a battle of an older one is over
    /// (new or loaded game).
    pub fn session_changed(&mut self, generation: u64, battle: &mut BattleOverlay) {
        if self.led.is_some_and(|led| led.generation < generation) {
            self.led = None;
            self.ending.cancel();
            self.panels.close();
            battle.close_siege();
        }
    }

    /// `true` once after a battle: the map refresh that shows its result.
    pub fn take_applied(&mut self) -> bool {
        std::mem::take(&mut self.applied)
    }

    /// Session of a result this window has applied since the last call.
    pub fn take_saved(&mut self) -> Option<u64> {
        self.saved.take()
    }

    /// Events of the end screen for `main` since the last call.
    pub fn take_events(&mut self) -> Vec<ToMain> {
        self.ending.take_events()
    }

    /// The panels of the battle, once after each change; `Some(None)` = none.
    pub fn take_panels(&mut self) -> Option<Option<SiegeHud>> {
        self.panels.take_change()
    }

    /// The loop ends: nobody would take the panels away later.
    pub fn close_panels(&mut self) {
        self.panels.close();
    }

    /// An event of the end screen was not sent.
    pub fn main_is_gone(&self) {
        self.ending.main_is_gone();
    }

    /// A press of V (`_cycleSpeed`); the engine gets it in the next frame.
    pub fn next_speed(&mut self) {
        self.with_led(|led| led.speed_presses += 1);
    }
}

/// `cityName` of the battle.
fn city_name(engine: &SharedEngine, city_id: u64) -> Option<String> {
    let engine = engine.lock().ok()?;
    let mut cities = engine.adapter().state().cities.iter();
    cities
        .find(|c| c.id.get() == city_id)
        .map(|c| c.name.clone())
}
