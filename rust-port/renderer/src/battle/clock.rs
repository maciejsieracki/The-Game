//! The virtual battle clock of the web `BattleScene` (pin `07d2fbd72`,
//! `gra/src/battle/battleScene.ts`).
//!
//! - `SPEED_STEPS` / `BATTLE_FRAME_WALL_MS` / `BATTLE_FRAME_MAX_WALL_DELTA_MS`
//!   (`:2551-2553`), `speedMul`, `vNow`, `vLastWall`, `paused`
//!   (`:2554-2558`);
//! - `_advanceVClock(wall)` (`:9500-9509`): the first call only stores the
//!   wall reference (`vLastWall === 0`), a pause keeps the reference fresh but
//!   freezes `vNow`, a negative delta counts as 0;
//! - `_scaledWallDelta` (`:9512-9515`): the wall delta clamped to
//!   `[0, 100]` ms, times `speedMul`;
//! - `_setSpeedIdx` (`:9518-9523`): wrap-around index, or clamp.
//!
//! The caller advances the clock once per window frame and plays the
//! [`super::playback::BattlePlayback`] up to [`BattleClock::v_now`] with
//! [`BattleClock::v_last_wall`] as the wall clock of the damage labels.

/// `SPEED_STEPS` (`:2551`).
pub const SPEED_STEPS: [f64; 10] = [1.0, 2.0, 4.0, 8.0, 16.0, 32.0, 64.0, 128.0, 256.0, 512.0];
/// `BATTLE_FRAME_WALL_MS` (`:2552`).
pub const BATTLE_FRAME_WALL_MS: f64 = 16.0;
/// `BATTLE_FRAME_MAX_WALL_DELTA_MS` (`:2553`).
pub const BATTLE_FRAME_MAX_WALL_DELTA_MS: f64 = 100.0;

/// `vNow` / `vLastWall` / `speedIdx` / `speedMul` / `paused`.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct BattleClock {
    speed_idx: usize,
    speed_mul: f64,
    v_now: f64,
    v_last_wall: f64,
    paused: bool,
}

impl Default for BattleClock {
    fn default() -> Self {
        Self::new()
    }
}

impl BattleClock {
    /// The constructor state: 1x, `vNow = 0`, `vLastWall = 0`, not paused.
    #[must_use]
    pub const fn new() -> Self {
        Self {
            speed_idx: 0,
            speed_mul: 1.0,
            v_now: 0.0,
            v_last_wall: 0.0,
            paused: false,
        }
    }

    /// `_advanceVClock(wall)` (`:9500-9509`).
    pub fn advance(&mut self, wall: f64) {
        if self.v_last_wall == 0.0 {
            self.v_last_wall = wall;
            return;
        }
        let mut dw = wall - self.v_last_wall;
        self.v_last_wall = wall;
        if self.paused {
            return;
        }
        if dw < 0.0 {
            dw = 0.0;
        }
        self.v_now += self.scaled_wall_delta(dw);
    }

    /// `_scaledWallDelta` (`:9512-9515`).
    #[must_use]
    pub fn scaled_wall_delta(&self, wall_delta: f64) -> f64 {
        let clamped = wall_delta.clamp(0.0, BATTLE_FRAME_MAX_WALL_DELTA_MS);
        clamped * self.speed_mul
    }

    /// `_setSpeedIdx(idx, { clamp })` (`:9518-9523`).
    pub fn set_speed_idx(&mut self, idx: i64, clamp: bool) {
        let n = i64::try_from(SPEED_STEPS.len()).unwrap_or(1);
        let i = if clamp {
            idx.clamp(0, n - 1)
        } else {
            idx.rem_euclid(n)
        };
        self.speed_idx = usize::try_from(i).unwrap_or(0);
        self.speed_mul = SPEED_STEPS.get(self.speed_idx).copied().unwrap_or(1.0);
    }

    /// The session frame of the playback (`FF_STEP_MS = 16 * speedMul`,
    /// `:9419`; [`super::playback::BattlePlayback::set_frame_ms`]).
    #[must_use]
    pub fn frame_ms(&self) -> f64 {
        self.scaled_wall_delta(BATTLE_FRAME_WALL_MS)
    }

    /// P-key pause (`paused`).
    pub fn set_paused(&mut self, paused: bool) {
        self.paused = paused;
    }

    /// `paused`.
    #[must_use]
    pub const fn paused(&self) -> bool {
        self.paused
    }

    /// `speedIdx`.
    #[must_use]
    pub const fn speed_idx(&self) -> usize {
        self.speed_idx
    }

    /// `speedMul`.
    #[must_use]
    pub const fn speed_mul(&self) -> f64 {
        self.speed_mul
    }

    /// `vNow`.
    #[must_use]
    pub const fn v_now(&self) -> f64 {
        self.v_now
    }

    /// `vLastWall`.
    #[must_use]
    pub const fn v_last_wall(&self) -> f64 {
        self.v_last_wall
    }
}
