//! Animated unit move on the strategic map (topic
//! `R-CLAUDE-R3D-BITWA-A-20261221`).
//!
//! Port of the player-move glide of `gra/src/main.ts` at pin `07d2fbd72`:
//! - `ANIM_SEG_DUR = 0.14` (`:31001`): seconds per hex segment;
//! - `startAnimatedMove` (`:31373-31420`): waypoints are
//!   `getTokenPlacement(q, r)` of the start hex followed by every path hex,
//!   and the whole stack (`movingStackIds`) glides with the moving unit;
//! - `renderLoop` (`:44060`, `:44073-44225`): `dt = min(now - prev, 0.1)`,
//!   `t += dt / ANIM_SEG_DUR`, fully elapsed segments are skipped
//!   (`while (t >= 1 && seg < points.length - 2)`), the animation ends when
//!   `seg >= points.length - 2 && t >= 1`, otherwise every stack token is put
//!   at `p0 + (p1 - p0) * clamp(t, 0, 1)` (linear, no easing).
//!
//! The web has no attack animation on the strategic map: an attack opens the
//! battle scene (`preBattle` / `battleScene.ts`), ported under
//! [`crate::battle`]. AI moves are not animated in the web either (they snap
//! via `sync`), so this module only covers the player glide.
//!
//! Pure time logic: no GPU, no window loop. What happens when the glide ends
//! (moving the units in the game state, fog, hints) belongs to the caller.

use super::MapUnitRenderer;
use crate::pick::hex::HexCoord;

/// `ANIM_SEG_DUR` (`main.ts:31001`): duration of one hex segment in seconds.
pub const ANIM_SEG_DUR: f64 = 0.14;

/// Frame delta cap of the web render loop (`main.ts:44060`), in seconds.
pub const MAX_FRAME_DT: f64 = 0.1;

/// `Math.min(now - prevTime, 0.1)` (`main.ts:44060`), times in seconds.
#[must_use]
pub fn frame_dt(prev: f64, now: f64) -> f64 {
    (now - prev).min(MAX_FRAME_DT)
}

/// World position `(x, y, z)` of a token.
pub type Waypoint = (f64, f64, f64);

/// Receiver of token positions (`unitRenderer.setTokenWorldPosition`).
pub trait TokenPositionSink {
    /// Puts the token `id` at the world position `(x, y, z)`.
    fn set_token_world_position(&mut self, id: &str, x: f64, y: f64, z: f64);
}

impl TokenPositionSink for MapUnitRenderer {
    fn set_token_world_position(&mut self, id: &str, x: f64, y: f64, z: f64) {
        MapUnitRenderer::set_token_world_position(self, id, x, y, z);
    }
}

/// Result of one [`MoveAnimation::advance`] call.
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum MoveAnimStep {
    /// The glide goes on; the stack is at this position.
    Moving(Waypoint),
    /// The last segment has elapsed (`ANIM_FINISH`); positions are not set
    /// in this frame, the caller re-syncs the tokens on the destination.
    Finished,
}

/// The web `anim` record (`main.ts:31400-31413`) reduced to what drives the
/// tokens.
#[derive(Debug, Clone, PartialEq)]
pub struct MoveAnimation {
    id: String,
    moving_stack_ids: Vec<String>,
    points: Vec<Waypoint>,
    seg: usize,
    t: f64,
}

impl MoveAnimation {
    /// Animation over explicit waypoints (`points = [startWP, ...stepWPs]`).
    #[must_use]
    pub fn new(
        id: impl Into<String>,
        moving_stack_ids: Vec<String>,
        points: Vec<Waypoint>,
    ) -> Self {
        Self {
            id: id.into(),
            moving_stack_ids,
            points,
            seg: 0,
            t: 0.0,
        }
    }

    /// `startAnimatedMove` waypoints: the token placement of `start` and of
    /// every hex of `path` (`main.ts:31387-31398`).
    #[must_use]
    pub fn from_path(
        units: &MapUnitRenderer,
        id: impl Into<String>,
        moving_stack_ids: Vec<String>,
        start: HexCoord,
        path: &[HexCoord],
    ) -> Self {
        let points = std::iter::once(start)
            .chain(path.iter().copied())
            .map(|h| units.token_placement(h))
            .collect();
        Self::new(id, moving_stack_ids, points)
    }

    /// Id of the moving unit (`anim.id`).
    #[must_use]
    pub fn id(&self) -> &str {
        &self.id
    }

    /// Ids of the whole moving stack (`anim.movingStackIds`).
    #[must_use]
    pub fn moving_stack_ids(&self) -> &[String] {
        &self.moving_stack_ids
    }

    /// Waypoints (`anim.points`).
    #[must_use]
    pub fn points(&self) -> &[Waypoint] {
        &self.points
    }

    /// Current segment index (`anim.seg`).
    #[must_use]
    pub fn seg(&self) -> usize {
        self.seg
    }

    /// Progress in the current segment (`anim.t`, may exceed 1 at the end).
    #[must_use]
    pub fn t(&self) -> f64 {
        self.t
    }

    /// One frame of the render loop with an already capped `dt`
    /// ([`frame_dt`]), `main.ts:44074-44212`.
    pub fn advance(&mut self, dt: f64) -> MoveAnimStep {
        self.t += dt / ANIM_SEG_DUR;
        // `points.length - 2` may be -1 in JS; keep it signed.
        let last_seg = self.points.len() as i64 - 2;
        while self.t >= 1.0 && (self.seg as i64) < last_seg {
            self.t -= 1.0;
            self.seg += 1;
        }
        if self.seg as i64 >= last_seg && self.t >= 1.0 {
            return MoveAnimStep::Finished;
        }
        MoveAnimStep::Moving(self.position())
    }

    /// `p0 + (p1 - p0) * clamp(t, 0, 1)` of the current segment. With fewer
    /// than two waypoints (the web would read `undefined`) the first point,
    /// or the origin, is returned.
    #[must_use]
    pub fn position(&self) -> Waypoint {
        let tc = self.t.clamp(0.0, 1.0);
        let (Some(p0), Some(p1)) = (self.points.get(self.seg), self.points.get(self.seg + 1))
        else {
            return self.points.first().copied().unwrap_or((0.0, 0.0, 0.0));
        };
        (
            p0.0 + (p1.0 - p0.0) * tc,
            p0.1 + (p1.1 - p0.1) * tc,
            p0.2 + (p1.2 - p0.2) * tc,
        )
    }

    /// Puts the moving unit and the rest of its stack at `pos`
    /// (`main.ts:44210-44224`, the moving id first, then the others).
    pub fn apply(&self, sink: &mut impl TokenPositionSink, pos: Waypoint) {
        sink.set_token_world_position(&self.id, pos.0, pos.1, pos.2);
        for sid in &self.moving_stack_ids {
            if *sid == self.id {
                continue;
            }
            sink.set_token_world_position(sid, pos.0, pos.1, pos.2);
        }
    }

    /// [`Self::advance`] followed by [`Self::apply`] while moving; returns
    /// `true` once the glide has finished.
    pub fn advance_and_apply(&mut self, sink: &mut impl TokenPositionSink, dt: f64) -> bool {
        match self.advance(dt) {
            MoveAnimStep::Moving(pos) => {
                self.apply(sink, pos);
                false
            }
            MoveAnimStep::Finished => true,
        }
    }
}
