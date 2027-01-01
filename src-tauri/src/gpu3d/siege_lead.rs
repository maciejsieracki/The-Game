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
use std::sync::{Arc, Mutex, MutexGuard, PoisonError};

use civ_client::{SiegeBattlePayload, SiegeBattlePhaseDto};
use civ_renderer::battle::clock::{
    BATTLE_FRAME_MAX_WALL_DELTA_MS, BATTLE_FRAME_WALL_MS, SPEED_STEPS,
};
use civ_renderer::battle::view::Canvas;

use super::battle::BattleOverlay;
use super::battle_camera::MinimapMove;
use super::battle_panels::{BattlePanels, PanelInbox, Panels};
use super::camera::WindowInput;
use super::pacing::{LoopCmd, LoopState};
use super::panel_window::PanelInput;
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
    shared: Arc<Shared>,
    /// Every answer accepted so far.
    #[cfg(test)]
    pub(super) seen: Arc<Mutex<Vec<SiegeAnswer>>>,
}

#[derive(Debug, Default)]
struct Shared {
    queue: Mutex<VecDeque<SiegeAnswer>>,
    panels: PanelInbox,
}

impl SiegeInbox {
    /// Inputs of the panels over the battle.
    #[must_use]
    pub fn panels(&self) -> &PanelInbox {
        &self.shared.panels
    }

    fn lock(&self) -> MutexGuard<'_, VecDeque<SiegeAnswer>> {
        let queue = self.shared.queue.lock();
        queue.unwrap_or_else(PoisonError::into_inner)
    }

    /// Takes the siege part of `response`, if there is one. Call it while the
    /// engine is locked (see the module docs).
    pub fn accept(&self, skip: bool, response: &BridgeResponse) {
        let (Some(battle), Some(generation)) =
            (response.siege_battle.clone(), response.session_generation)
        else {
            return;
        };
        let mut queue = self.lock();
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
        let mut queue = self.lock();
        queue.pop_front()
    }

    fn is_empty(&self) -> bool {
        let queue = self.lock();
        queue.is_empty()
    }

    /// Drops the waiting answers unless one of them starts a new battle;
    /// `true` when dropped.
    fn clear_old_battle(&self) -> bool {
        let mut queue = self.lock();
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

/// One change of the speed.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum SpeedPress {
    /// Key V (`_cycleSpeed`, `:9535`): the last speed is followed by the first.
    Next,
    /// Buttons "-" and "+" (`_adjustSpeedIdx`, `:9531`): held at the ends.
    By(i64),
}

impl SpeedPress {
    fn from(self, idx: i64) -> i64 {
        let n = i64::try_from(SPEED_STEPS.len()).unwrap_or(1);
        match self {
            Self::Next => (idx + 1).rem_euclid(n),
            Self::By(delta) => (idx + delta).clamp(0, n - 1),
        }
    }
}

/// Runs the siege battle for the window loop.
pub struct SiegeLead {
    engine: SharedEngine,
    inbox: SiegeInbox,
    led: Option<Led>,
    /// Changes of the speed the engine has not got yet, in their order.
    speed: Vec<SpeedPress>,
    ending: Ending,
    /// The panels over the field.
    panels: BattlePanels,
    /// The next map refresh shows the result of a battle.
    applied: bool,
    /// Session of a result this window has applied, `main` not told yet.
    saved: Option<u64>,
    /// An engine command of the siege went out since the last
    /// [`Self::take_engine_touched`]: the engine may have changed under the
    /// map without a reload.
    engine_touched: bool,
    /// The panels were pressed, `main` not told yet.
    gesture: bool,
}

impl SiegeLead {
    #[must_use]
    pub fn new(engine: SharedEngine, inbox: SiegeInbox, desk: SiegeEndDesk) -> Self {
        let panels = BattlePanels::new(inbox.panels().clone());
        Self {
            engine,
            inbox,
            led: None,
            speed: Vec::new(),
            ending: Ending::new(desk),
            panels,
            applied: false,
            saved: None,
            engine_touched: false,
            gesture: false,
        }
    }

    /// Whether an engine command of the siege went out since the last call.
    pub fn take_engine_touched(&mut self) -> bool {
        std::mem::take(&mut self.engine_touched)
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
        self.panels.follow_cursor(battle.active());
        self.receive(state, battle, report);
        self.use_panels(battle);
        let Some(led) = self.led.as_mut() else {
            return;
        };
        let paused = battle.active().is_some_and(|a| a.clock.paused());
        let mut speed = None;
        if !self.speed.is_empty() {
            let idx = battle.active().map_or(0, |a| a.clock.speed_idx());
            let idx = i64::try_from(idx).unwrap_or(0);
            speed = Some(self.speed.iter().fold(idx, |idx, press| press.from(idx)));
        }
        let mut step = None;
        let mut end = false;
        if led.phase == SiegeBattlePhaseDto::Running {
            if !paused {
                led.wall_acc += wall_ms;
            }
            // Every command copies the whole state: none without a new frame.
            // A frame without time (a minimised window) steps nothing, not
            // even a step kept from an earlier failed command.
            if led.wall_acc >= BATTLE_FRAME_WALL_MS && wall_ms > 0.0 {
                step = Some(led.wall_acc);
            }
        } else {
            end = self.ending.frame(&self.engine, led.generation, wall_ms);
        }
        if let Some(idx) = speed {
            let clamp = true;
            if self.command(
                EngineCommand::SetSiegeBattleSpeed { idx, clamp },
                state,
                battle,
                report,
            ) {
                self.speed.clear();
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

    /// What the player has done with the panels: the pause of the key P, the
    /// speed of the key V, the camera of the keys and the mouse.
    fn use_panels(&mut self, battle: &mut BattleOverlay) {
        for input in self.inbox.panels().take() {
            let to_camera = match input {
                PanelInput::Gesture {} => {
                    self.gesture = true;
                    continue;
                }
                PanelInput::Pause {} => {
                    battle.toggle_pause();
                    continue;
                }
                PanelInput::Slower {} => {
                    self.speed.push(SpeedPress::By(-1));
                    continue;
                }
                PanelInput::Faster {} => {
                    self.speed.push(SpeedPress::By(1));
                    continue;
                }
                PanelInput::Grab {} => MinimapMove::Grab,
                PanelInput::Drag { dx, dy } => MinimapMove::Drag { dx, dy },
                PanelInput::Go { col, row } => MinimapMove::Go {
                    col: f64::from(col),
                    row: f64::from(row),
                },
            };
            if let Some(active) = battle.active() {
                active.camera_control.minimap_move(to_camera);
            }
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
        self.engine_touched = true;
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
                self.speed.clear();
                self.led = Some(Led {
                    generation: answer.generation,
                    phase: answer.battle.phase,
                    wall_acc: 0.0,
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
            self.engine_touched = true;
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

    /// A press on the panels since the last call ([`super::battle_audio`]).
    pub fn take_gesture(&mut self) -> bool {
        std::mem::take(&mut self.gesture)
    }

    /// Events of the end screen for `main` since the last call.
    pub fn take_events(&mut self) -> Vec<ToMain> {
        self.ending.take_events()
    }

    /// The panels of the battle as this frame shows it on `canvas`, once after
    /// each change; `Some(None)` = none.
    pub fn take_panels(
        &mut self,
        battle: &BattleOverlay,
        canvas: &Canvas,
    ) -> Option<Option<Panels>> {
        self.panels.look(battle.active(), canvas);
        self.panels.take_change()
    }

    /// The loop ends: nobody would take the panels away later. `true` when
    /// there were some.
    pub fn close_panels(&mut self) -> bool {
        self.panels.close();
        self.panels.take_change().is_some()
    }

    /// An event of the end screen was not sent.
    pub fn main_is_gone(&self) {
        self.ending.main_is_gone();
    }

    /// A press of V (`_cycleSpeed`); the engine gets it in the next frame.
    pub fn next_speed(&mut self) {
        if self.led.is_some() {
            self.speed.push(SpeedPress::Next);
        }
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
