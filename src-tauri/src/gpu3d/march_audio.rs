//! March sounds for `main` (topic D2-96, web pin `07d2fbd72`).
//!
//! The web plays the march on the map (`gra/src/audio/muzyka-antyczna.ts`, the unit sounds part), synthesized
//! in `frontend-v2/src/controller/marchSfx.ts`. The 3D window only says when:
//! - [`MarchAudioEvent::Start`]: a glide of the player starts (`startMarch(stack.length)` in `startAnimatedMove`,
//!   `gra/src/main.ts:31422`);
//! - [`MarchAudioEvent::Stop`]: the glide is over, for whatever reason (finished `:44114`, cut by the end of the
//!   turn `:43665`, reset `:9699`, a new game or a closed loop);
//! - [`MarchAudioEvent::Accent`]: the end of a turn moved a unit of another owner onto a hex the player sees
//!   (`playMarchAccent(1)`, `gra/src/main.ts:42545`, `:43354`, `:43372`).
//!
//! The engine of the port applies the turn of the other owners at once and does not list their moves, so the moves
//! are read from the positions of the units before and after the turn ([`UnitsSeen::marched_to`]). Whether the
//! player may hear them (the unit sounds switch, the volume, the mute of a battle) is decided in `main`.

use std::collections::HashMap;

use civ_engine::domain::playable::PlayableState;
use serde::Serialize;

/// Event for the `main` window; payload [`MarchAudioEvent`].
pub const MARCH_AUDIO_EVENT: &str = "map3d://march-audio";

/// What `main` hears of the marches; `voices` = units of the marching stack.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase", tag = "kind")]
pub enum MarchAudioEvent {
    /// The glide of the player starts (a glide that takes the place of another only changes `voices`).
    Start { voices: usize },
    /// No glide is in flight any more.
    Stop,
    /// A single march of a unit of another owner, without an animation.
    Accent { voices: usize },
}

/// Owner and hex of every unit at a load of the window, to see what the end of a turn moved.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct UnitsSeen {
    generation: u64,
    turn: u32,
    viewer: u64,
    units: HashMap<u64, (u64, (i32, i32))>,
}

impl UnitsSeen {
    /// The units of `state` of the session `generation`; `viewer` = the seat of the player.
    #[must_use]
    pub fn of(generation: u64, viewer: u64, state: &PlayableState) -> Self {
        let units = state
            .units
            .iter()
            .map(|u| {
                let hex = (i32::from(u.position.x()), i32::from(u.position.y()));
                (u.id.get(), (u.owner_id.get(), hex))
            })
            .collect();
        Self {
            generation,
            turn: state.turn,
            viewer,
            units,
        }
    }

    /// Hexes onto which a unit of another owner marched between `self` and `later`: the same game, a later turn,
    /// the unit was already there and stands elsewhere. A unit that took the place of a unit of another owner has
    /// won a fight (the web plays no march for an attack order). In ascending order of the unit id.
    #[must_use]
    pub fn marched_to(&self, later: &Self) -> Vec<(i32, i32)> {
        if later.generation != self.generation || later.turn <= self.turn {
            return Vec::new();
        }
        let mut moved: Vec<(u64, (i32, i32))> = later
            .units
            .iter()
            .filter_map(|(id, &(owner, hex))| {
                let &(before_owner, before_hex) = self.units.get(id)?;
                let stood_there = self
                    .units
                    .values()
                    .any(|&(other, at)| other != owner && at == hex);
                (owner != later.viewer
                    && owner == before_owner
                    && hex != before_hex
                    && !stood_there)
                    .then_some((*id, hex))
            })
            .collect();
        moved.sort_unstable();
        moved.into_iter().map(|(_, hex)| hex).collect()
    }
}
