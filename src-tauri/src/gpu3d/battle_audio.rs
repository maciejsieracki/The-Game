//! Battle sounds for `main` (R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231, round 3).
//!
//! The web plays a battle sound where it makes the scene call (`gra/src/battle/battleScene.ts`
//! @07d2fbd72, synthesized in `frontend-v2/src/battlePanels/battleAudio.ts`). The playback of the
//! port records the same moments as [`SceneCall`]s, in order. This module turns the calls that
//! are new since the last look into [`BattleAudioEvent`]s; the loop sends them to `main`
//! ([`BATTLE_AUDIO_EVENT`]), which owns the AudioContext of the battle
//! (`frontend-v2/src/controller/battleAudio.ts`).
//!
//! The mapping, by call (web line in brackets):
//! - [`SceneCall::LungeStart`]: melee clash `_sfxMelee` (`:8812`, a blow that is not ranged).
//! - [`SceneCall::UnitProjectile`], [`SceneCall::TowerProjectile`]: `_sfxShot` at the launch
//!   (`:9220`, `:4260`).
//! - [`SceneCall::KillUnit`] with `removed: true`: `_sfxDeath` in `_startFade` (`:9933`). A call
//!   with `removed: false` is the guard `ru.removed` of `_startFade` (`:9928`): no sound.
//! - [`SceneCall::RoutSfx`]: `_sfxRout` in `_startRout` (`:9801`), outside clone planning in the
//!   web; the port has no clone planning, so every rout plays it.
//! - [`SceneCall::RamStart`]: `_sfxRamImpact` when the ram swings (`:7324`).
//! - [`SceneCall::WallHit`]: `_sfxCatapultImpact` when the stone lands (`:7598`).
//! - [`SceneCall::Finished`]: `_sfxVictory` in `_showEndScreen` (`:10673`).
//!
//! A launch of a boulder ([`SceneCall::BoulderLaunch`]) has no sound in the web.

use civ_renderer::battle::playback::SceneCall;
use serde::Serialize;

/// Event for the `main` window; payload [`BattleAudioEvent`].
pub const BATTLE_AUDIO_EVENT: &str = "map3d://battle-audio";

/// One sound of the battle, by the name the front uses.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Sound {
    Melee,
    Shot,
    Death,
    Rout,
    Victory,
    RamImpact,
    CatapultImpact,
}

/// A sound of the battle; `speed_mul` is the speed of the battle at the call (the web thins the
/// sounds at speed 16 and more).
#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SoundPlay {
    pub sound: Sound,
    pub speed_mul: f64,
}

/// What `main` hears from the battle: a sound, or the M key of the map window
/// (`battleScene.ts:10936`; the M key of `main` is read there).
#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
#[serde(rename_all = "camelCase", tag = "kind")]
pub enum BattleAudioEvent {
    Sound(SoundPlay),
    Mute,
}

/// The sound of a scene call, if the web plays one for it.
#[must_use]
pub const fn sound_of(call: &SceneCall) -> Option<Sound> {
    match call {
        SceneCall::LungeStart { .. } => Some(Sound::Melee),
        SceneCall::UnitProjectile { .. } | SceneCall::TowerProjectile { .. } => Some(Sound::Shot),
        SceneCall::KillUnit { removed: true, .. } => Some(Sound::Death),
        SceneCall::RoutSfx { .. } => Some(Sound::Rout),
        SceneCall::RamStart { .. } => Some(Sound::RamImpact),
        SceneCall::WallHit { .. } => Some(Sound::CatapultImpact),
        SceneCall::Finished { .. } => Some(Sound::Victory),
        _ => None,
    }
}

/// The sounds of the calls after `*seen`, in order; `*seen` then counts all the calls as heard.
#[must_use]
pub fn take_new(calls: &[SceneCall], seen: &mut usize, speed_mul: f64) -> Vec<BattleAudioEvent> {
    let fresh = calls.get(*seen..).unwrap_or(&[]);
    *seen = calls.len();
    fresh
        .iter()
        .filter_map(sound_of)
        .map(|sound| BattleAudioEvent::Sound(SoundPlay { sound, speed_mul }))
        .collect()
}

/// The M key of a battle that arrives from the map window (`battleScene.ts:10937`): the key
/// alone; Ctrl, Meta and Alt are dropped by `input.js`, and a key repeat by it as well.
#[must_use]
pub fn is_mute_key(input: &super::camera::WindowInput) -> bool {
    matches!(
        input,
        super::camera::WindowInput::BattleKey { key, .. } if key == "m" || key == "M"
    )
}

#[cfg(test)]
mod tests {
    use super::super::camera::WindowInput;
    use super::*;
    use civ_renderer::battle::dynamics::ProjectileKind;
    use civ_view_model::ids::UnitId;

    fn fin() -> SceneCall {
        SceneCall::Finished { t0: 0.0 }
    }

    #[test]
    fn each_web_sound_has_its_call() {
        let id = UnitId::try_new(7).expect("unit id");
        let calls = [
            (
                SceneCall::LungeStart {
                    attacker: id,
                    target: id,
                    t0: 0.0,
                },
                Some(Sound::Melee),
            ),
            (
                SceneCall::UnitProjectile {
                    attacker: id,
                    target: id,
                    kind: ProjectileKind::Arrow,
                    t0: 0.0,
                },
                Some(Sound::Shot),
            ),
            (
                SceneCall::KillUnit { id, removed: true },
                Some(Sound::Death),
            ),
            (SceneCall::KillUnit { id, removed: false }, None),
            (SceneCall::RoutSfx { id }, Some(Sound::Rout)),
            (SceneCall::RamStart { id, t0: 0.0 }, Some(Sound::RamImpact)),
            (fin(), Some(Sound::Victory)),
            (SceneCall::Ui { t0: 0.0 }, None),
        ];
        for (call, want) in calls {
            assert_eq!(sound_of(&call), want, "{call:?}");
        }
    }

    #[test]
    fn new_calls_are_heard_once_and_in_order() {
        let calls = vec![SceneCall::Ui { t0: 0.0 }, fin()];
        let mut seen = 0;
        let first = take_new(&calls, &mut seen, 4.0);
        assert_eq!(
            first,
            [BattleAudioEvent::Sound(SoundPlay {
                sound: Sound::Victory,
                speed_mul: 4.0,
            })]
        );
        assert_eq!(seen, 2);
        assert!(take_new(&calls, &mut seen, 4.0).is_empty());
    }

    #[test]
    fn mute_is_the_key_m_of_either_case_only() {
        let key = |k: &str| WindowInput::BattleKey {
            key: k.into(),
            code: String::new(),
        };
        assert!(is_mute_key(&key("m")));
        assert!(is_mute_key(&key("M")));
        assert!(!is_mute_key(&key("v")));
        assert!(!is_mute_key(&WindowInput::KeyDown { key: "m".into() }));
    }
}
